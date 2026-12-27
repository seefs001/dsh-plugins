package main

import (
	"container/list"
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"sync"
	"sync/atomic"
	"time"

	js "github.com/MoeForge/moejs"
)

//go:embed runtime.js
var runtimeSource string

const (
	maxInstances          = 64
	maxPendingPerInstance = 4
	execTimeout           = 250 * time.Millisecond
	memoryLimit           = 16 << 20
)

var emptyResetResult = json.RawMessage(`{"tree":null,"stateCount":0,"dirty":false,"warnings":[],"intents":[]}`)

type requestFrame struct {
	ID          int64           `json:"id"`
	Op          string          `json:"op"`
	InstanceID  string          `json:"instanceId"`
	InstanceIDs []string        `json:"instanceIds,omitempty"`
	TargetID    int64           `json:"targetId,omitempty"`
	Code        string          `json:"code"`
	HandlerID   string          `json:"handlerId"`
	Value       json.RawMessage `json:"value"`
	Seq         *int64          `json:"seq,omitempty"`
	Repaired    bool            `json:"repaired,omitempty"`
}

type responseFrame struct {
	ID         int64           `json:"id"`
	OK         bool            `json:"ok"`
	InstanceID string          `json:"instanceId,omitempty"`
	Seq        *int64          `json:"seq,omitempty"`
	Result     json.RawMessage `json:"result,omitempty"`
	Error      string          `json:"error,omitempty"`
	Active     *int            `json:"active,omitempty"`
}

type opControl struct {
	mu       sync.Mutex
	canceled bool
	cancelFn context.CancelFunc
}

func (c *opControl) setCancel(fn context.CancelFunc) bool {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.canceled {
		if fn != nil {
			fn()
		}
		return false
	}
	c.cancelFn = fn
	return true
}

func (c *opControl) clearCancel() {
	c.mu.Lock()
	c.cancelFn = nil
	c.mu.Unlock()
}

func (c *opControl) cancel() {
	c.mu.Lock()
	c.canceled = true
	fn := c.cancelFn
	c.mu.Unlock()
	if fn != nil {
		fn()
	}
}

func (c *opControl) isCanceled() bool {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.canceled
}

type liveInst struct {
	id         string
	mu         sync.Mutex
	rtMu       sync.Mutex
	rt         *js.Runtime
	apiObj     js.Value
	updateFn   js.Value
	dispatchFn js.Value
	resetFn    js.Value
	lruElem    *list.Element
	tail       chan struct{}
	pending    int
	disposed   atomic.Bool
}

func (inst *liveInst) interrupt(reason any) {
	inst.rtMu.Lock()
	rt := inst.rt
	inst.rtMu.Unlock()
	if rt != nil {
		rt.Interrupt(reason)
	}
}

func (inst *liveInst) ensureRuntime(ctx context.Context, runtimeScript *js.Script) error {
	if inst.rt != nil {
		return nil
	}
	rt := js.NewRuntime(js.Options{
		MutableIntrinsics:  false,
		DisableDynamicCode: true,
		MemoryLimit:        memoryLimit,
	})
	var apiObj, updateFn, dispatchFn, resetFn js.Value
	err := rt.RunContext(ctx, func(rt *js.Runtime) error {
		factory, err := rt.RunScript(runtimeScript)
		if err != nil {
			return err
		}
		apiObj, err = rt.CallFunction(factory, js.Undefined())
		if err != nil {
			return err
		}
		updateFn, err = rt.Get(apiObj, "update")
		if err != nil {
			return err
		}
		dispatchFn, err = rt.Get(apiObj, "dispatch")
		if err != nil {
			return err
		}
		resetFn, err = rt.Get(apiObj, "reset")
		return err
	})
	if err != nil {
		return err
	}
	rt.AddLiveRoots(func(add func(js.Value)) {
		add(apiObj)
		add(updateFn)
		add(dispatchFn)
		add(resetFn)
	})
	rt.ReleaseCallData()
	inst.rtMu.Lock()
	inst.rt = rt
	inst.rtMu.Unlock()
	inst.apiObj = apiObj
	inst.updateFn = updateFn
	inst.dispatchFn = dispatchFn
	inst.resetFn = resetFn
	return nil
}

type manager struct {
	mu            sync.Mutex
	instances     map[string]*liveInst
	lru           *list.List
	runtimeScript *js.Script
	opMu          sync.Mutex
	ops           map[int64]*opControl
}

func newManager(runtimeScript *js.Script) *manager {
	return &manager{
		instances:     make(map[string]*liveInst),
		lru:           list.New(),
		runtimeScript: runtimeScript,
		ops:           make(map[int64]*opControl),
	}
}

func (m *manager) registerOp(id int64) *opControl {
	ctrl := &opControl{}
	if id == 0 {
		return ctrl
	}
	m.opMu.Lock()
	m.ops[id] = ctrl
	m.opMu.Unlock()
	return ctrl
}

func (m *manager) unregisterOp(id int64) {
	if id == 0 {
		return
	}
	m.opMu.Lock()
	delete(m.ops, id)
	m.opMu.Unlock()
}

func (m *manager) cancelOp(id int64) {
	if id == 0 {
		return
	}
	m.opMu.Lock()
	ctrl := m.ops[id]
	m.opMu.Unlock()
	if ctrl != nil {
		ctrl.cancel()
	}
}

func (m *manager) releasePending(inst *liveInst) {
	m.mu.Lock()
	if inst.pending > 0 {
		inst.pending--
	}
	m.mu.Unlock()
}

func (m *manager) get(id string) (*liveInst, chan struct{}, chan struct{}, bool) {
	m.mu.Lock()
	defer m.mu.Unlock()
	inst, ok := m.instances[id]
	if !ok {
		return nil, nil, nil, false
	}
	if inst.pending >= maxPendingPerInstance {
		return nil, nil, nil, true
	}
	inst.pending++
	m.lru.MoveToFront(inst.lruElem)
	prev := inst.tail
	done := make(chan struct{})
	inst.tail = done
	return inst, prev, done, false
}

func (m *manager) getOrCreate(id string) (*liveInst, chan struct{}, chan struct{}, bool) {
	m.mu.Lock()
	defer m.mu.Unlock()
	inst, ok := m.instances[id]
	if ok {
		if inst.pending >= maxPendingPerInstance {
			return nil, nil, nil, true
		}
		m.lru.MoveToFront(inst.lruElem)
	} else {
		for m.lru.Len() >= maxInstances {
			oldest := m.lru.Back()
			if oldest == nil {
				break
			}
			victim := oldest.Value.(*liveInst)
			m.lru.Remove(oldest)
			delete(m.instances, victim.id)
			victim.disposed.Store(true)
			victim.interrupt(context.Canceled)
		}
		inst = &liveInst{id: id}
		inst.lruElem = m.lru.PushFront(inst)
		m.instances[id] = inst
	}
	inst.pending++
	prev := inst.tail
	done := make(chan struct{})
	inst.tail = done
	return inst, prev, done, false
}

func (m *manager) evict(id string, inst *liveInst) {
	inst.disposed.Store(true)
	m.mu.Lock()
	defer m.mu.Unlock()
	if cur, ok := m.instances[id]; ok && cur == inst {
		delete(m.instances, id)
		if inst.lruElem != nil {
			m.lru.Remove(inst.lruElem)
			inst.lruElem = nil
		}
	}
}

func (m *manager) dispose(id string) {
	m.mu.Lock()
	inst, ok := m.instances[id]
	if ok {
		delete(m.instances, id)
		if inst.lruElem != nil {
			m.lru.Remove(inst.lruElem)
			inst.lruElem = nil
		}
		inst.disposed.Store(true)
	}
	m.mu.Unlock()
	if ok {
		inst.interrupt(context.Canceled)
	}
}

func (m *manager) count() int {
	m.mu.Lock()
	defer m.mu.Unlock()
	return len(m.instances)
}

func formatJSError(rt *js.Runtime, err error) string {
	rt.ClearInterrupt()
	v, ok := rt.ThrownValue(err)
	if !ok {
		return err.Error()
	}
	var nameStr, msgStr, directStr string
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	_ = rt.RunContext(ctx, func(rt *js.Runtime) error {
		if raw, e := rt.ToGo(v); e == nil {
			if s, ok := raw.(string); ok {
				directStr = s
				return nil
			}
		}
		if nv, e := rt.Get(v, "name"); e == nil {
			if raw, e := rt.ToGo(nv); e == nil {
				if s, ok := raw.(string); ok {
					nameStr = s
				}
			}
		}
		if mv, e := rt.Get(v, "message"); e == nil {
			if raw, e := rt.ToGo(mv); e == nil {
				if s, ok := raw.(string); ok {
					msgStr = s
				}
			}
		}
		return nil
	})
	rt.ClearInterrupt()
	rt.ReleaseCallData()
	if directStr != "" {
		return directStr
	}
	if msgStr != "" {
		if nameStr != "" && nameStr != "Error" {
			return nameStr + ": " + msgStr
		}
		return msgStr
	}
	if nameStr != "" {
		return nameStr
	}
	return err.Error()
}

func (m *manager) runOp(inst *liveInst, req requestFrame, ctrl *opControl) responseFrame {
	if inst.disposed.Load() {
		return responseFrame{
			ID:         req.ID,
			OK:         false,
			InstanceID: req.InstanceID,
			Seq:        req.Seq,
			Error:      "Sandbox instance disposed",
		}
	}
	if ctrl != nil && ctrl.isCanceled() {
		return responseFrame{
			ID:         req.ID,
			OK:         false,
			InstanceID: req.InstanceID,
			Seq:        req.Seq,
			Error:      "Sandbox request canceled",
		}
	}

	inst.mu.Lock()
	defer inst.mu.Unlock()

	if inst.disposed.Load() {
		return responseFrame{
			ID:         req.ID,
			OK:         false,
			InstanceID: req.InstanceID,
			Seq:        req.Seq,
			Error:      "Sandbox instance disposed",
		}
	}
	if ctrl != nil && ctrl.isCanceled() {
		return responseFrame{
			ID:         req.ID,
			OK:         false,
			InstanceID: req.InstanceID,
			Seq:        req.Seq,
			Error:      "Sandbox request canceled",
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), execTimeout)
	defer cancel()
	if ctrl != nil {
		if !ctrl.setCancel(cancel) {
			return responseFrame{
				ID:         req.ID,
				OK:         false,
				InstanceID: req.InstanceID,
				Seq:        req.Seq,
				Error:      "Sandbox request canceled",
			}
		}
		defer ctrl.clearCancel()
	}

	if err := inst.ensureRuntime(ctx, m.runtimeScript); err != nil {
		m.evict(req.InstanceID, inst)
		return responseFrame{
			ID:         req.ID,
			OK:         false,
			InstanceID: req.InstanceID,
			Seq:        req.Seq,
			Error:      "Sandbox initialization failed",
		}
	}

	var encoded []byte
	var syntaxErr *js.SyntaxError

	err := inst.rt.RunContext(ctx, func(rt *js.Runtime) error {
		var res js.Value
		var callErr error
		switch req.Op {
		case "update":
			wrapped := "(function(__rt) {\n\"use strict\";\n" + req.Code + "\n})"
			script, err := js.CompileScriptWith("live-ui.js", wrapped, js.CompileOptions{Context: ctx})
			if err != nil {
				if errors.As(err, &syntaxErr) {
					return err
				}
				return err
			}
			fn, err := rt.RunScript(script)
			if err != nil {
				return err
			}
			res, callErr = rt.CallFunction(inst.updateFn, inst.apiObj, fn, js.Bool(req.Repaired))
		case "event":
			val := js.Undefined()
			if len(req.Value) > 0 && string(req.Value) != "undefined" {
				parsed, err := rt.ParseJSON(req.Value)
				if err != nil {
					return err
				}
				val = parsed
			}
			res, callErr = rt.CallFunction(inst.dispatchFn, inst.apiObj, js.String(req.HandlerID), val)
		case "reset":
			res, callErr = rt.CallFunction(inst.resetFn, inst.apiObj)
		default:
			return fmt.Errorf("unknown op: %s", req.Op)
		}
		if callErr != nil {
			return callErr
		}
		out, err := rt.AppendJSON(nil, res)
		if err != nil {
			return err
		}
		encoded = out
		return nil
	})

	if err != nil {
		if syntaxErr != nil {
			inst.rt.ClearInterrupt()
			inst.rt.ReleaseCallData()
			return responseFrame{
				ID:         req.ID,
				OK:         false,
				InstanceID: req.InstanceID,
				Seq:        req.Seq,
				Error:      fmt.Sprintf("L%d: %s", syntaxErr.Line, syntaxErr.Message),
			}
		}
		if errors.Is(err, js.ErrMemoryLimit) {
			m.evict(req.InstanceID, inst)
			return responseFrame{
				ID:         req.ID,
				OK:         false,
				InstanceID: req.InstanceID,
				Seq:        req.Seq,
				Error:      "Memory limit exceeded",
			}
		}
		if errors.Is(err, context.DeadlineExceeded) || errors.Is(err, context.Canceled) || ctx.Err() != nil {
			if inst.disposed.Load() {
				return responseFrame{
					ID:         req.ID,
					OK:         false,
					InstanceID: req.InstanceID,
					Seq:        req.Seq,
					Error:      "Sandbox instance disposed",
				}
			}
			m.evict(req.InstanceID, inst)
			errMsg := "Sandbox execution timed out"
			if ctrl != nil && ctrl.isCanceled() {
				errMsg = "Sandbox request canceled"
			}
			return responseFrame{
				ID:         req.ID,
				OK:         false,
				InstanceID: req.InstanceID,
				Seq:        req.Seq,
				Error:      errMsg,
			}
		}
		msg := formatJSError(inst.rt, err)
		return responseFrame{
			ID:         req.ID,
			OK:         false,
			InstanceID: req.InstanceID,
			Seq:        req.Seq,
			Error:      msg,
		}
	}

	inst.rt.ReleaseCallData()
	return responseFrame{
		ID:         req.ID,
		OK:         true,
		InstanceID: req.InstanceID,
		Seq:        req.Seq,
		Result:     json.RawMessage(encoded),
	}
}

func main() {
	runtimeScript, err := js.CompileScript("live-ui-runtime.js", runtimeSource)
	if err != nil {
		panic(err)
	}

	mgr := newManager(runtimeScript)
	input := json.NewDecoder(os.Stdin)
	output := json.NewEncoder(os.Stdout)
	output.SetEscapeHTML(false)
	var outMu sync.Mutex

	writeResp := func(resp responseFrame) {
		outMu.Lock()
		defer outMu.Unlock()
		if err := output.Encode(resp); err != nil {
			os.Exit(1)
		}
	}

	var wg sync.WaitGroup
	for {
		var req requestFrame
		if err := input.Decode(&req); err != nil {
			break
		}

		switch req.Op {
		case "ping":
			writeResp(responseFrame{
				ID: req.ID,
				OK: true,
			})
		case "cancel":
			if req.TargetID > 0 {
				mgr.cancelOp(req.TargetID)
			}
			if req.ID != 0 {
				writeResp(responseFrame{
					ID: req.ID,
					OK: true,
				})
			}
		case "stats":
			active := mgr.count()
			writeResp(responseFrame{
				ID:     req.ID,
				OK:     true,
				Active: &active,
			})
		case "dispose":
			if req.InstanceID != "" {
				mgr.dispose(req.InstanceID)
			}
			writeResp(responseFrame{
				ID:         req.ID,
				OK:         true,
				InstanceID: req.InstanceID,
			})
		case "batchDispose":
			for _, id := range req.InstanceIDs {
				if id != "" {
					mgr.dispose(id)
				}
			}
			writeResp(responseFrame{
				ID: req.ID,
				OK: true,
			})
		case "update":
			if req.InstanceID == "" {
				writeResp(responseFrame{ID: req.ID, OK: false, Error: "instanceId is required"})
				continue
			}
			inst, prev, done, busy := mgr.getOrCreate(req.InstanceID)
			if busy {
				writeResp(responseFrame{
					ID:         req.ID,
					OK:         false,
					InstanceID: req.InstanceID,
					Seq:        req.Seq,
					Error:      "Sandbox instance is busy",
				})
				continue
			}
			ctrl := mgr.registerOp(req.ID)
			wg.Add(1)
			go func(r requestFrame, target *liveInst, waitPrev, signalDone chan struct{}, c *opControl) {
				defer wg.Done()
				defer mgr.unregisterOp(r.ID)
				defer close(signalDone)
				defer mgr.releasePending(target)
				if waitPrev != nil {
					<-waitPrev
				}
				writeResp(mgr.runOp(target, r, c))
			}(req, inst, prev, done, ctrl)
		case "event":
			if req.InstanceID == "" {
				writeResp(responseFrame{ID: req.ID, OK: false, Error: "instanceId is required"})
				continue
			}
			inst, prev, done, busy := mgr.get(req.InstanceID)
			if busy {
				writeResp(responseFrame{
					ID:         req.ID,
					OK:         false,
					InstanceID: req.InstanceID,
					Seq:        req.Seq,
					Error:      "Sandbox instance is busy",
				})
				continue
			}
			if inst == nil {
				writeResp(responseFrame{
					ID:         req.ID,
					OK:         false,
					InstanceID: req.InstanceID,
					Seq:        req.Seq,
					Error:      "Sandbox instance not initialized",
				})
				continue
			}
			ctrl := mgr.registerOp(req.ID)
			wg.Add(1)
			go func(r requestFrame, target *liveInst, waitPrev, signalDone chan struct{}, c *opControl) {
				defer wg.Done()
				defer mgr.unregisterOp(r.ID)
				defer close(signalDone)
				defer mgr.releasePending(target)
				if waitPrev != nil {
					<-waitPrev
				}
				writeResp(mgr.runOp(target, r, c))
			}(req, inst, prev, done, ctrl)
		case "reset":
			if req.InstanceID == "" {
				writeResp(responseFrame{ID: req.ID, OK: false, Error: "instanceId is required"})
				continue
			}
			inst, prev, done, busy := mgr.get(req.InstanceID)
			if busy {
				writeResp(responseFrame{
					ID:         req.ID,
					OK:         false,
					InstanceID: req.InstanceID,
					Seq:        req.Seq,
					Error:      "Sandbox instance is busy",
				})
				continue
			}
			if inst == nil {
				writeResp(responseFrame{
					ID:         req.ID,
					OK:         true,
					InstanceID: req.InstanceID,
					Seq:        req.Seq,
					Result:     emptyResetResult,
				})
				continue
			}
			ctrl := mgr.registerOp(req.ID)
			wg.Add(1)
			go func(r requestFrame, target *liveInst, waitPrev, signalDone chan struct{}, c *opControl) {
				defer wg.Done()
				defer mgr.unregisterOp(r.ID)
				defer close(signalDone)
				defer mgr.releasePending(target)
				if waitPrev != nil {
					<-waitPrev
				}
				writeResp(mgr.runOp(target, r, c))
			}(req, inst, prev, done, ctrl)
		default:
			writeResp(responseFrame{
				ID:    req.ID,
				OK:    false,
				Error: fmt.Sprintf("unknown op: %s", req.Op),
			})
		}
	}
	wg.Wait()
}
