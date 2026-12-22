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
	"time"

	js "github.com/MoeForge/moejs"
)

//go:embed runtime.js
var runtimeSource string

const (
	maxInstances = 64
	execTimeout  = 250 * time.Millisecond
	memoryLimit  = 16 << 20
)

var emptyResetResult = json.RawMessage(`{"tree":null,"stateCount":0,"dirty":false,"warnings":[],"intents":[]}`)

type requestFrame struct {
	ID         int64           `json:"id"`
	Op         string          `json:"op"`
	InstanceID string          `json:"instanceId"`
	Code       string          `json:"code"`
	HandlerID  string          `json:"handlerId"`
	Value      json.RawMessage `json:"value"`
	Seq        *int64          `json:"seq,omitempty"`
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
}

func newManager(runtimeScript *js.Script) *manager {
	return &manager{
		instances:     make(map[string]*liveInst),
		lru:           list.New(),
		runtimeScript: runtimeScript,
	}
}

func (m *manager) get(id string) (*liveInst, chan struct{}, chan struct{}) {
	m.mu.Lock()
	defer m.mu.Unlock()
	inst, ok := m.instances[id]
	if !ok {
		return nil, nil, nil
	}
	m.lru.MoveToFront(inst.lruElem)
	prev := inst.tail
	done := make(chan struct{})
	inst.tail = done
	return inst, prev, done
}

func (m *manager) getOrCreate(id string) (*liveInst, chan struct{}, chan struct{}) {
	m.mu.Lock()
	defer m.mu.Unlock()
	inst, ok := m.instances[id]
	if ok {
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
			victim.interrupt(context.Canceled)
		}
		inst = &liveInst{id: id}
		inst.lruElem = m.lru.PushFront(inst)
		m.instances[id] = inst
	}
	prev := inst.tail
	done := make(chan struct{})
	inst.tail = done
	return inst, prev, done
}

func (m *manager) evict(id string, inst *liveInst) {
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

func (m *manager) runOp(inst *liveInst, req requestFrame) responseFrame {
	inst.mu.Lock()
	defer inst.mu.Unlock()

	ctx, cancel := context.WithTimeout(context.Background(), execTimeout)
	defer cancel()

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
			res, callErr = rt.CallFunction(inst.updateFn, inst.apiObj, fn)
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
			m.evict(req.InstanceID, inst)
			return responseFrame{
				ID:         req.ID,
				OK:         false,
				InstanceID: req.InstanceID,
				Seq:        req.Seq,
				Error:      "Sandbox execution timed out",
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
		case "update":
			if req.InstanceID == "" {
				writeResp(responseFrame{ID: req.ID, OK: false, Error: "instanceId is required"})
				continue
			}
			inst, prev, done := mgr.getOrCreate(req.InstanceID)
			wg.Add(1)
			go func(r requestFrame, target *liveInst, waitPrev, signalDone chan struct{}) {
				defer wg.Done()
				defer close(signalDone)
				if waitPrev != nil {
					<-waitPrev
				}
				writeResp(mgr.runOp(target, r))
			}(req, inst, prev, done)
		case "event":
			if req.InstanceID == "" {
				writeResp(responseFrame{ID: req.ID, OK: false, Error: "instanceId is required"})
				continue
			}
			inst, prev, done := mgr.get(req.InstanceID)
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
			wg.Add(1)
			go func(r requestFrame, target *liveInst, waitPrev, signalDone chan struct{}) {
				defer wg.Done()
				defer close(signalDone)
				if waitPrev != nil {
					<-waitPrev
				}
				writeResp(mgr.runOp(target, r))
			}(req, inst, prev, done)
		case "reset":
			if req.InstanceID == "" {
				writeResp(responseFrame{ID: req.ID, OK: false, Error: "instanceId is required"})
				continue
			}
			inst, prev, done := mgr.get(req.InstanceID)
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
			wg.Add(1)
			go func(r requestFrame, target *liveInst, waitPrev, signalDone chan struct{}) {
				defer wg.Done()
				defer close(signalDone)
				if waitPrev != nil {
					<-waitPrev
				}
				writeResp(mgr.runOp(target, r))
			}(req, inst, prev, done)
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
