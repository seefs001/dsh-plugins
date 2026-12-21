window.__ModuleLoader__.load({
  id: 'dsh-artifacts',
  chunk: 'client.viewer.js',
  factory(require) {
    const React = require('react')
    const { createElement: h, useState, useRef, useEffect } = React
    const { Button, Modal, Checkbox } = require('@deepseek-ai/dsh-client-ui-primitives')

    const protocol = "seefs-artifacts/v1";
    const isTheme = value => value === "light" || value === "dark";
    const isName = value => typeof value === "string" && value.trim().length > 0;

    function mountArtifact(container, options) {
      const { id, mode = "compact", origin = location.origin, theme, title = "叠作 · 作品", onEvent, onClose } = options;
      if (typeof container?.append !== "function") throw new TypeError("请选择作品容器");
      const app = new URL(origin);
      if (origin !== app.origin || !/^https?:\/\/(?:[a-z0-9._-]+|\[[a-f0-9:]+\])(?::\d+)?$/.test(origin) || location.origin === "null") {
        throw new TypeError("请使用完整的 HTTP 或 HTTPS 来源，不含路径");
      }
      if (!isName(id) || id === "." || id === ".." || /[\\/]/.test(id)) throw new TypeError("请输入作品 ID，而非链接");
      if (!["compact", "full", "run"].includes(mode)) throw new TypeError("未知的嵌入模式");
      if (theme !== undefined && !isTheme(theme)) throw new TypeError("未知的主题");
      const { revision, readOnly = revision !== undefined } = options;
      if (typeof readOnly !== "boolean" || (revision !== undefined && (!readOnly || !Number.isSafeInteger(revision) || revision < 1))) {
        throw new TypeError("交付版本必须是正整数，且只能以只读模式打开");
      }
      const freshness = new Map();
      const data = new Map(Object.entries(structuredClone(options.data ?? {})));
      const actions = new Map(Object.entries(options.actions ?? {}));
      const targets = (options.targets ?? []).map(target => ({ id: target.id, label: target.label }));
      if (![...data.keys(), ...actions.keys()].every(isName) || [...actions.values()].some(fn => typeof fn !== "function")) {
        throw new TypeError("请检查数据名称与动作处理函数");
      }
      if (targets.some(target => !isName(target.id) || !isName(target.label)) || new Set(targets.map(item => item.id)).size !== targets.length) {
        throw new TypeError("每个接收目标都需要唯一 ID 和名称");
      }
      const capabilities = { data: [...data.keys()], actions: [...actions.keys()], targets };
      const frame = document.createElement("iframe");
      frame.allowFullscreen = true;
      frame.title = title;
      frame.referrerPolicy = "no-referrer";
      frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox");
      frame.style.cssText = "display:block;width:100%;height:100%;border:0";
      app.pathname = `/a/${encodeURIComponent(id)}`;
      app.search = new URLSearchParams({ embed: mode, hostOrigin: location.origin }).toString();
      if (readOnly) app.searchParams.set("revision", String(revision ?? "latest"));
      frame.src = app.href;

      const controller = new AbortController();
      const { signal } = controller;
      const subscribed = new Set();
      let port;
      let connected = false;
      let resolveReady, rejectReady;
      const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
      const timeout = window.setTimeout(() => disconnect("嵌入超时，请检查作品地址和允许的宿主来源"), 15000);

      function disconnect(reason) {
        if (signal.aborted) return;
        window.clearTimeout(timeout);
        controller.abort();
        port?.postMessage({ type: "close" });
        port?.close();
        subscribed.clear();
        data.clear();
        actions.clear();
        frame.remove();
        if (!connected) rejectReady(new Error(reason));
        onClose?.(reason);
      }

      async function invoke({ name, id: requestId, payload }) {
        const handle = actions.get(name);
        const reply = { type: "result", id: requestId };
        try {
          if (!handle) throw new Error("宿主未授权此操作");
          const value = await handle(payload, { signal, artifactId: id });
          if (!signal.aborted) port.postMessage({ ...reply, ok: true, value });
        } catch (error) {
          if (!signal.aborted) port.postMessage({ ...reply, ok: false, error: error instanceof Error ? error.message : "宿主未能完成操作" });
        }
      }

      function receive({ data: message }) {
        if (signal.aborted || !message) return;
        if (message.type === "close") return disconnect("作品已断开连接");
        if (!connected) {
          if (message.type !== "connected") return;
          connected = true;
          window.clearTimeout(timeout);
          resolveReady();
          return;
        }
        const { key } = message;
        switch (message.type) {
          case "subscribe":
            if (data.has(key)) {
              subscribed.add(key);
              port.postMessage({ type: "data", key, value: data.get(key), ...freshness.get(key) });
            }
            break;
          case "unsubscribe":
            subscribed.delete(key);
            break;
          case "action":
            if (Number.isSafeInteger(message.id)) void invoke(message);
            break;
          case "event":
            if (isName(message.name)) onEvent?.(message.name, message.payload);
            break;
        }
      }

      function handshake(event) {
        if (event.source !== frame.contentWindow || event.origin !== origin || port) return;
        const msg = event.data;
        if (msg?.protocol !== protocol || msg.type !== "hello" || msg.id !== id || msg.mode !== mode || (readOnly && msg.revision !== String(revision ?? "latest"))) return;
        window.removeEventListener("message", handshake);
        const channel = new MessageChannel();
        port = channel.port1;
        port.addEventListener("message", receive);
        port.addEventListener("messageerror", () => disconnect("无法读取作品消息"));
        port.start();
        frame.contentWindow.postMessage({ protocol, type: "connect", id, mode, theme, capabilities }, origin, [channel.port2]);
      }

      function send(message) {
        if (!connected || signal.aborted) throw new Error("作品尚未连接或已关闭");
        port.postMessage(message);
      }

      function destroy() { disconnect("已移除作品"); }
      window.addEventListener("message", handshake, { signal });
      window.addEventListener("pagehide", destroy, { signal });
      try {
        container.append(frame);
      } catch (error) {
        window.clearTimeout(timeout);
        controller.abort();
        throw error;
      }
      return {
        frame, ready, destroy,
        publish(key, value, { expiresAt } = {}) {
          if (expiresAt !== undefined && !Number.isFinite(Date.parse(expiresAt))) throw new TypeError("无效的过期时间");
          if (!data.has(key)) throw new Error("数据未声明或连接已关闭");
          data.set(key, structuredClone(value));
          freshness.set(key, { updatedAt: new Date().toISOString(), expiresAt });
          if (subscribed.has(key)) send({ type: "data", key, value: data.get(key), ...freshness.get(key) });
        },
        setTheme(value) {
          if (!isTheme(value)) throw new TypeError("未知的主题");
          send({ type: "theme", value });
        },
        select(ids) {
          if (!Array.isArray(ids) || !ids.every(isName)) throw new TypeError("请选择有效的卡片 ID");
          send({ type: "select", ids: [...new Set(ids)] });
        },
      };
    }

    const zh = {
      title: "叠作 · 作品", close: "关闭", cancel: "取消", once: "允许这一次", open: "打开作品",
      current: "当前会话", tasks: "当前会话的任务清单", sessions: "同一目录的会话标题、状态与接收目标",
      schedules: "发往当前会话的日程标题和时间", git: "Git 分支和变更文件名（相对分支基点）",
      share: "选择本次共享的快照", shareNote: "默认只提供当前会话的接收编号。勾选后可在发送前检查内容。每次生成、派发或执行仍需单独确认。",
      preview: "检查要共享的内容", loading: "正在加载作品…", ready: "作品已加载", rendered: "已显示",
      "auth-required": "请在作品网站登录后重试。", "load-error": "作品加载失败，请检查访问权限和版本。",
      "render-error": "作品未能完整显示。",
      collect: "读取当前会话最近的助手答复、计划和交付物说明？不会打开文件。", pick: "选择要发给作品的材料",
      assistant: "助手答复", plan: "会话计划", files: "交付物清单", code: "代码片段", diff: "变更片段",
      send: "发送到会话", steer: "立即引导会话", feedback: "派发作品反馈", run: "立即运行日程",
      draft: "用当前会话模型生成草稿？仅把下方提示发送给模型。草稿会记入会话并返回作品。",
      invalid: "请求内容或目标不在本次授权范围内。", denied: "已取消或请求已过期。", busy: "请先处理上一项请求。",
      failed: "DSH 操作未完成，请检查会话权限和服务状态。", connect: "作品未连接，请检查作品地址和嵌入来源设置。",
      noGit: "无法读取 Git 摘要。请检查 DSH Forge 服务和分支基点，或取消勾选。", noData: "没有可分享的材料。",
      noModel: "草稿生成失败。请留空模型名称，确认会话模型支持生成。", stale: "日程内容已变更，请重新打开作品并确认。",
    };
    const en = {
      title: "Foldwork", close: "Close", cancel: "Cancel", once: "Allow once", open: "Open artifact",
      current: "Current session", tasks: "Current session tasks", sessions: "Session titles, status and recipients in this directory",
      schedules: "Schedule titles and times for this session", git: "Git branch and files changed since the branch base",
      share: "Choose snapshots to share", shareNote: "Only the current session ID is shared by default. Review snapshots before sharing. Generation, delivery and execution each require confirmation.",
      preview: "Review before sharing", loading: "Loading artifact…", ready: "Artifact loaded", rendered: "Rendered",
      "auth-required": "Sign in on the artifact site and retry.", "load-error": "Cannot load the artifact. Check access and version.",
      "render-error": "The artifact could not render completely.",
      collect: "Read recent assistant replies, plans and deliverable descriptions in this session? Files will not be opened.", pick: "Select excerpts to share",
      assistant: "Assistant reply", plan: "Session plan", files: "Deliverables", code: "Code", diff: "Changes",
      send: "Send to session", steer: "Steer session now", feedback: "Deliver feedback", run: "Run schedule now",
      draft: "Use the session model? Only this prompt goes to the model. The draft is logged in the session and returned to the artifact.",
      invalid: "Invalid request or unauthorized target.", denied: "Canceled or expired.", busy: "Finish the previous request first.",
      failed: "DSH could not complete this action. Check session permissions and services.", connect: "Cannot connect. Check the artifact URL and allowed embed origins.",
      noGit: "Cannot read the Git summary. Check Forge and the branch base, or deselect Git.", noData: "No excerpts to share.",
      noModel: "Cannot generate a draft. Leave the model name empty and check the session model.", stale: "The schedule changed. Reopen the artifact and review it again.",
    };

    class Refusal extends Error {}
    function check(condition, message) {
      if (!condition) throw new Refusal(message);
    }
    async function unwrap(call, t) {
      const response = await call;
      check(response.ok, t("failed"));
      return response.value;
    }

    async function projectSessions(remote, sessionId, signal, t) {
      const { items } = await unwrap(remote.sessionApi.list({}, signal), t);
      const cwd = items.find(item => item.sessionId === sessionId)?.cwd;
      check(cwd, t("failed"));
      return items.filter(item => item.cwd === cwd && !item.blank && item.formatStatus !== "migration-required").map(item => ({
        id: item.sessionId, title: item.projections?.values?.title || item.sessionId, cwd: "",
        status: item.running ? "running" : "idle", updatedAt: item.updatedAt,
      }));
    }

    async function schedules(remote, sessionId, signal, t) {
      signal.throwIfAborted();
      const rows = await unwrap(remote.schedule.catalog(), t);
      return rows.filter(row => row.target.kind === "session" && row.target.sessionId === sessionId);
    }

    async function gitSnapshot(remote, sessionId, signal, t) {
      const stop = new AbortController();
      const stream = remote.forgePanel.follow(sessionId, AbortSignal.any([signal, stop.signal, AbortSignal.timeout(10000)]));
      try {
        for await (const panel of stream) {
          const { state, checkout } = panel.checkout;
          if (state === "pending") continue;
          check(state === "none" || (state === "ready" && panel.local), t("noGit"));
          const files = (panel.local?.files ?? []).map(({ path }) => ({ status: "changed", path }));
          return {
            isGit: state === "ready", branch: checkout?.branch ?? "",
            dirtyCount: files.length, files, worktrees: [],
          };
        }
      } finally {
        stop.abort();
        stream.dispose?.();
      }
      throw new Refusal(t("noGit"));
    }

    async function snapshot(remote, sessionId, selected, signal, t) {
      const data = {};
      if (selected.tasks) {
        const projection = await unwrap(remote.sessionApi.projections({ sessionId }, signal), t);
        const { timeline, todos } = projection?.values ?? {};
        const tree = timeline?.trees.find(row => row.id === timeline.activeTreeId);
        const statuses = { pending: "todo", active: "in_progress", paused: "blocked", completed: "done" };
        const tasks = (tree?.tasks ?? todos ?? []).filter(task => task.status !== "retired");
        check(tasks.length, t("noData"));
        data["project.tasks"] = tasks.map((task, i) => ({
          id: task.id ?? String(i + 1), title: task.title ?? task.content,
          status: statuses[task.status] ?? task.status,
        }));
      }
      if (selected.sessions) data["project.sessions"] = await projectSessions(remote, sessionId, signal, t);
      if (selected.schedules) {
        const rows = await schedules(remote, sessionId, signal, t);
        data["project.schedules"] = rows.map(({ id, title, status, scheduledAt }) => ({
          id, title, status, scheduledAt, scheduledAtLocal: new Date(scheduledAt).toLocaleString(),
          targetKind: "session", targetSessionId: sessionId,
        }));
      }
      if (selected.git) {
        try { data["project.git"] = await gitSnapshot(remote, sessionId, signal, t); }
        catch { throw new Refusal(t("noGit")); }
      }
      return data;
    }

    function excerpts(records, t) {
      const items = [];
      function add(key, kind, text) {
        if (typeof text !== "string" || !text.trim() || text.length > 32000 || items.some(i => i.text === text)) return;
        items.push({ title: t(key), kind, text });
      }
      for (const { event } of records.toReversed()) {
        if (items.length >= 12) break;
        const { type, data } = event;
        if (type === "plugin:timeline/tree" && !items.some(item => item.title === t("plan"))) {
          const tasks = data.tree.tasks.filter(task => task.status !== "retired");
          add("plan", "plan", [data.tree.title, ...tasks.map(task =>
            "- [" + (task.status === "done" ? "x" : " ") + "] " + task.title)].join("\n"));
        } else if (type === "todo/write" && !items.some(item => item.title === t("tasks"))) {
          add("tasks", "plan", data.todos.map(todo =>
            "- [" + (todo.status === "completed" ? "x" : " ") + "] " + todo.content).join("\n"));
        } else if (type === "tool/call" && data.name === "exit_plan_mode") {
          try { add("plan", "plan", JSON.parse(data.arguments).plan); } catch {  }
        } else if (type === "deliverables/presented") {
          add("files", "text", data.files.map(file => {
            const name = file.path.split(/[\\/]/).pop();
            return "- " + name + (file.description ? " · " + file.description : "");
          }).join("\n"));
        } else if (type === "assistant/message" && !data.interrupted) {
          const body = data.message.content.filter(b => b.type === "text").map(b => b.text).join("\n").trim();
          const fence = /^```([\w+-]*)[^\n]*\n([\s\S]*?)\n```$/u.exec(body);
          if (!fence) add("assistant", "text", body);
          else if (/^(diff|patch)$/i.test(fence[1])) add("diff", "diff", fence[2]);
          else add("code", "code", fence[2]);
        }
      }
      return items;
    }

    function bindings(remote, sessionId, url, data, review, t) {
      const id = url.pathname.slice(3);
      const targets = [{ id: sessionId, label: t("current") }];
      for (const row of data["project.sessions"] ?? []) {
        if (row.id !== sessionId) targets.push({ id: row.id, label: row.title });
      }
      const recipient = target => {
        const match = targets.find(item => item.id === target);
        check(match, t("invalid"));
        return match.label + " · " + target;
      };
      async function send(signal, title, target, prompt, mode) {
        check(isName(prompt) && prompt.length <= 16000 && ["steer", "queue"].includes(mode), t("invalid"));
        await review(signal, title, recipient(target) + "\n\n" + prompt);
        signal.throwIfAborted();
        const result = await unwrap(remote.sessionApi.prompt({
          requestId: globalThis.crypto?.randomUUID?.() ?? 'artifacts:' + Date.now() + ':' + Math.random().toString(36).slice(2), sessionId: target, mode, content: [{ type: "text", text: prompt }],
        }, signal), t);
        check(result.accepted, t("failed"));
        return { ok: true, mode };
      }
      const actions = {
        "session.ask": ({ prompt }, signal) => send(signal, t("send"), sessionId, prompt, "queue"),
        "session.send": ({ sessionId: target, prompt, mode = "queue" }, signal) =>
          send(signal, t(mode === "steer" ? "steer" : "send"), target, prompt, mode),
        "session.feedback": (input, signal) => {
          const { spaceId, target, mode, text, url: link, id: dispatchId } = input;
          check(spaceId === id && ["ask", "side", "revise"].includes(mode) && isName(text)
            && isName(dispatchId) && isName(link), t("invalid"));
          const destination = new URL(link);
          check(destination.origin === url.origin && destination.pathname === url.pathname &&
            !destination.username && !destination.password && destination.searchParams.get("dispatch") === dispatchId,
          t("invalid"));
          const params = JSON.stringify({ spaceId, dispatchId, target });
          const instruction = mode === "revise" ? "修改作品后关联新 resultRev" :
            mode === "side" ? "仅在侧聊回传 reply，不改作品" : "仅回答并回传 reply，不改作品";
          const message = [
            "叠作反馈通知 · " + instruction,
            "通过 MCP anchor_thread 处理：" + params,
            "自行生成 UUID claimToken。先 claim 领取，再用同一令牌 consume。仅首次确认成功后处理，最后用同一令牌 complete 回写。",
            "作品提供的领取说明：", text,
          ].join("\n");
          return send(signal, t("feedback"), target, message, "queue");
        },
        async "session.collect"(_, signal) {
          await review(signal, t("collect"));
          const { records } = await unwrap(remote.sessionApi.events({
            address: { kind: "session", sessionId }, maxMessages: 24,
          }, signal), t);
          const items = excerpts(records, t);
          check(items.length, t("noData"));
          return review(signal, t("pick"), null, items);
        },
      };
      if (data["project.schedules"]) {
        actions["schedule.run"] = async ({ scheduleId }, signal) => {
          check(data["project.schedules"].some(s => s.id === scheduleId), t("invalid"));
          const current = async () => {
            const row = (await schedules(remote, sessionId, signal, t)).find(s => s.id === scheduleId);
            check(row, t("stale"));
            return row;
          };
          const before = await current();
          await review(signal, t("run"), [
            before.title, scheduleId, before.status, recipient(sessionId), "", before.prompt,
          ].join("\n"));
          const after = await current();
          check(["title", "status", "updatedAt", "prompt"].every(key => before[key] === after[key]), t("stale"));
          signal.throwIfAborted();
          const result = await unwrap(remote.schedule.run({ id: scheduleId }, signal), t);
          check(!result.code, t("failed"));
          return { ok: true };
        };
      }

      for (const [key, fn] of Object.entries(actions)) {
        actions[key] = async (input, context) => {
          const signal = AbortSignal.any([context.signal, AbortSignal.timeout(56000)]);
          try {
            check(input?.spaceId === undefined || input.spaceId === id, t("invalid"));
            return await fn(input ?? {}, signal);
          } catch (error) {
            if (error instanceof Refusal) throw error;
            throw new Error(t(signal.aborted ? "denied" : "failed"), { cause: error });
          }
        };
      }
      return { id, origin: url.origin, mode: "full", data, targets, actions };
    }

    function Approval({ source, question, t }) {
      const [selected, choose] = useState([])
      const { title, items, body, finish } = question
      return h(Modal, {
        open: true, title, onClose: () => finish(null), closeLabel: t('close'),
        footer: h(React.Fragment, null,
          h(Button, { onClick: () => finish(null) }, t('cancel')),
          h(Button, { variant: 'primary', disabled: items && !selected.length, onClick: () => finish(selected) }, t('once'))),
      }, h('div', { className: 'sfa-review' }, source, body && h('pre', null, body),
        items?.map(item => h('div', { key: item.text },
          h(Checkbox, { label: item.title, checked: selected.includes(item),
            onChange: checked => choose(checked ? [...selected, item] : selected.filter(x => x !== item)) }),
          h('pre', null, item.text)))))
    }

    async function filesFor(key, chosen, t) {
      const entries = []
      const glob = key.startsWith('glob:')
      const name = key.split('://')[1]
      check(chosen?.length && chosen.length <= 12 && (glob || chosen.length === 1), t('invalid'))
      for (const handle of chosen) {
        const file = handle.getFile ? await handle.getFile() : handle
        const path = file.name
        check(file.size <= 524288 && !path.startsWith('.') && (glob ? path.endsWith(name.slice(1)) : path === name), t('invalid'))
        const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
        check(!content.includes('\0'), t('invalid'))
        entries.push({ uri: 'workspace://' + path, relativePath: path, path, content, size: file.size,
          data: path.endsWith('.json') ? JSON.parse(content) : content, frontmatter: null,
          mtimeMs: file.lastModified, exists: true, error: '' })
      }
      return glob ? entries : entries[0]
    }

    const projection = key => key.startsWith('file:workspace://dsh/')
    const filePicker = key => !key.startsWith('project.') && !projection(key)
    const labels = {
      'agents.json': ['本会话的子代理编号和运行状态', 'Child agent IDs and status in this session'],
      'github.json': ['关联仓库的 PR、检查和议题摘要（可能访问 GitHub）', 'Repository PRs, checks and issues (may fetch from GitHub)'],
      'pulse.json': ['所有参谋桌的名称和统计、全局路由状态', 'All desk names, counts and global router status'],
      'board.json': ['当前项目名称和任务板清单', 'Current project and board tasks'],
    }
    async function github(sessionId, signal, t) {
      const reply = await fetch('github-panel/overview?sessionId=' + encodeURIComponent(sessionId), { signal })
      const state = reply.ok && (await reply.json()).value
      check(state?.repo && state.linked, t('noData'))
      const summary = ({ number, title, state: status, checksState, updatedAt }) =>
        ({ number, title, status, checksState: checksState ?? null, updatedAt })
      return { repo: state.remote.fullName, issues: state.issues.map(summary), pullRequests: state.pullRequests.map(summary) }
    }
    function Connection({ item, remote, request, sessionId, source, t, chinese, cancel, grant }) {
      const [busy, wait] = useState(false)
      const [preview, show] = useState(null)
      const [error, report] = useState('')
      const [live, follow] = useState(false)
      const [board, chooseBoard] = useState(false)
      const [selected, select] = useState([])
      const [files, pick] = useState({})
      const scope = useRef(null)
      useEffect(() => {
        const controller = new AbortController()
        scope.current = controller
        return () => controller.abort()
      }, [])
      const keys = [...new Set([...(item.sources || []), 'project.tasks', 'project.sessions',
        ...(remote.forgePanel ? ['project.git'] : []), ...(remote.schedule ? ['project.schedules'] : [])])]
      const canFollow = selected.every(key => !filePicker(key) || files[key]?.every(f => f.getFile))
      async function read(signal) {
        const native = {}
        const data = {}
        for (const key of selected) {
          if (projection(key)) {
            const path = key.slice('file:workspace://'.length)
            const value = path === 'dsh/github.json' ? await github(sessionId, signal, t) :
              await request('snapshot', { id: item.id, sessionId, key }, signal)
            const content = JSON.stringify(value)
            data[key] = { uri: 'workspace://' + path, path, relativePath: path, content, data: value,
              frontmatter: null, mtimeMs: Date.now(), size: new TextEncoder().encode(content).length, exists: true, error: '' }
          } else if (board && key === 'project.tasks') data[key] = await request('snapshot', { id: item.id, sessionId, key }, signal)
          else if (key.startsWith('project.')) native[key.slice(8)] = true
          else data[key] = await filesFor(key, files[key], t)
        }
        return { ...data, ...await snapshot(remote, sessionId, native, signal, t) }
      }
      async function inspect() {
        const { signal } = scope.current
        wait(true)
        report('')
        try {
          const value = await read(signal)
          if (!signal.aborted) show(value)
        } catch (err) { if (!signal.aborted) report(err.message) }
        finally { if (!signal.aborted) wait(false) }
      }
      return h(Modal, {
        open: true, title: preview ? t('preview') : t('share'), closeLabel: t('close'), onClose: cancel,
        footer: h(React.Fragment, null,
          h(Button, { onClick: cancel }, t('cancel')),
          preview ? h(Button, { variant: 'primary', onClick: () => grant({ data: preview, follow: live && canFollow ? read : null }) },
            live && canFollow ? (chinese ? '开始同步' : 'Start syncing') : t('once')) :
            h(Button, { variant: 'primary', disabled: busy || !selected.length, onClick: inspect }, chinese ? '预览' : 'Preview')),
      }, h('div', { className: 'sfa-review' }, source,
        preview ? h(React.Fragment, null, h('pre', null, JSON.stringify(preview, null, 2)),
          canFollow && h(Checkbox, { checked: live, onChange: follow, label: chinese ? '持续共享所选来源的新内容，直到关闭或断开' : 'Share subsequent changes until disconnected' })) :
          h(React.Fragment, null,
            chinese ? '勾选后先预览，确认前不发送。文件只读取你选中的那几份。' : 'Preview before sharing. Only files you pick will be read.',
            keys.map(key => {
              const enabled = selected.includes(key)
              const requested = item.sources?.includes(key)
              const available = (key !== 'project.git' || remote.forgePanel) && (key !== 'project.schedules' || remote.schedule)
              const label = key.startsWith('project.') ? t(key.slice(8)) :
                projection(key) ? labels[key.split('/').at(-1)][chinese ? 0 : 1] : key
              const multiple = key.startsWith('glob:')
              return h('div', { key },
                h(Checkbox, { label: label + (requested ? (chinese ? ' · 作品请求' : ' · Requested') : ''), disabled: busy || !available,
                  checked: enabled, onChange: on => select(on ? [...selected, key] : selected.filter(v => v !== key)) }),
                enabled && requested && key === 'project.tasks' && h(Checkbox, {
                  label: chinese ? '改用当前项目任务板的任务' : 'Use project Task Board instead', checked: board, disabled: busy, onChange: chooseBoard,
                }),
                enabled && filePicker(key) && (window.showOpenFilePicker
                  ? h(Button, { disabled: busy, onClick: async () => {
                    try { pick({ ...files, [key]: await window.showOpenFilePicker({ multiple }) }) }
                    catch (err) { if (err.name !== 'AbortError') report(t('failed')) }
                  } }, files[key]?.map(f => f.name).join(', ') || (chinese ? '选择文件' : 'Choose files'))
                  : h('input', { type: 'file', disabled: busy, multiple, onChange: e => pick({ ...files, [key]: Array.from(e.target.files) }) })))
            })),
        error && h('div', { role: 'alert' }, error)))
    }

    function Viewer({ ctx, url, sessionId, item, revision, mode: initialMode, zh: chinese, request }) {
      const canShare = sessionId && revision === undefined
      const container = useRef(null)
      const pending = useRef(null)
      const [question, ask] = useState(null)
      const [mode, change] = useState(initialMode)
      const [choosing, choose] = useState(false)
      const [grant, setGrant] = useState(null)
      const [{ phase, rev }, setStatus] = useState({ phase: 'loading' })
      const error = ['connect', 'auth-required', 'load-error', 'render-error'].includes(phase)
      const [retry, reload] = useState(0)
      const [syncError, setSyncError] = useState('')
      const t = key => (chinese ? zh : en)[key]
      const remote = React.useMemo(() => ({
        sessionApi: ctx.remote.session, schedule: ctx.get('remote.schedule'), forgePanel: ctx.get('remote.forgePanel'),
      }), [ctx])
      const source = url + ' · ' + sessionId
      function review(signal, title, body, items) {
        check(!signal.aborted && !pending.current, t('busy'))
        return new Promise((resolve, reject) => {
          const abort = () => finish(null)
          function finish(result) {
            if (pending.current !== finish) return
            pending.current = null
            signal.removeEventListener('abort', abort)
            ask(null)
            if (signal.aborted || !result) reject(new Refusal(t('denied')))
            else resolve(result)
          }
          pending.current = finish
          signal.addEventListener('abort', abort, { once: true })
          ask({ title, body, items, finish })
        })
      }
      useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        let stop, timer
        const theme = () => ctx.theme.getTheme().active.colorScheme
        const link = new URL(url)
        const opts = canShare ? bindings(remote, sessionId, link, grant?.data || {}, review, t)
          : { id: item.id, origin: link.origin, revision, readOnly: revision !== undefined }
        setStatus({ phase: 'loading' })
        const app = mountArtifact(container.current, {
          ...opts, mode, theme: theme(), title: item.title || item.id,
          onEvent(name, payload) {
            if (signal.aborted || payload?.id !== item.id) return
            if (!['loading', 'ready', 'rendered', 'auth-required', 'load-error', 'render-error'].includes(name)) return
            setStatus({ phase: name, rev: payload.rev })
            if (name === 'ready' && item.entityId) app.select([item.entityId])
          },
          onClose: () => {
            if (!signal.aborted) setStatus({ phase: 'connect' })
            controller.abort()
          },
        })
        const current = { ...grant?.data }
        async function refresh() {
          if (signal.aborted) return
          try {
            if (!document.hidden && app.frame.getClientRects().length) {
              const data = await grant.follow(signal)
              if (signal.aborted) return
              for (const [key, value] of Object.entries(data)) {
                const previous = current[key]
                if (projection(key) ? value.content === previous.content : JSON.stringify(value) === JSON.stringify(previous)) continue
                app.publish(key, value)
                current[key] = value
              }
            }
            timer = setTimeout(refresh, 5000)
          } catch {
            if (!signal.aborted) {
              setGrant(null)
              setSyncError(t('failed'))
            }
          }
        }
        app.ready.then(() => {
          if (signal.aborted) return
          app.setTheme(theme())
          stop = ctx.on('theme/change', () => { if (!signal.aborted) app.setTheme(theme()) })
          if (grant?.follow) timer = setTimeout(refresh, 5000)
        }).catch(() => { if (!signal.aborted) setStatus({ phase: 'connect' }) })
        return () => {
          controller.abort()
          clearTimeout(timer)
          stop?.()
          app.destroy()
        }
      }, [url, sessionId, revision, mode, grant, retry])
      const version = revision ? (chinese ? '只读' : 'Read only') : (chinese ? '实时最新版' : 'Live version')
      return h(React.Fragment, null,
        h('div', { className: 'sfa-bar' },
          h('span', { role: 'status' }, [version, (rev || revision) && 'v' + (rev || revision), !error && t(phase)].filter(Boolean).join(' · ')),
          ['compact', 'full', 'run'].map((value, i) => h(Button, {
            key: value, size: 'sm', variant: mode === value ? 'outline' : 'ghost',
            onClick: () => change(value),
          }, (chinese ? ['紧凑', '完整', '运行'] : ['Compact', 'Full', 'Run'])[i])),
          canShare && (grant ? h(Button, { size: 'sm', onClick: () => setGrant(null) },
            grant.follow ? (chinese ? '停止同步' : 'Stop sync') : (chinese ? '断开数据' : 'Disconnect data')) :
            h(Button, { size: 'sm', disabled: Boolean(question), onClick: () => choose(true) },
              (chinese ? '连接数据' : 'Connect data') + (item.sources?.length ? ' · ' + item.sources.length : ''))),
          revision && item.sources?.length > 0 && (chinese ? '要连接数据，请先切换到实时最新版。' : 'Switch to the live version to connect data.'),
          grant && (chinese ? '微应用还需在「连接与收集 → 应用权限」授权当前版本。' : 'Allow this app version under Connections → App permissions.')),
        syncError && h('div', { role: 'alert', className: 'sfa-empty' }, syncError,
          h(Button, { onClick: () => setSyncError('') }, t('close'))),
        error && h('div', { role: 'alert', className: 'sfa-empty' }, t(phase),
          h(Button, { onClick: () => reload(x => x + 1) }, chinese ? '重试' : 'Retry')),
        h('div', { ref: container, className: 'sfa-frame' }),
        canShare && choosing && h(Connection, { item, remote, request, sessionId, t, source, chinese, cancel: () => choose(false),
          grant(value) { choose(false); change('compact'); setSyncError(''); setGrant(value) } }),
        question && h(Approval, { source, question, t }))
    }
    return { Viewer }
  },
})
