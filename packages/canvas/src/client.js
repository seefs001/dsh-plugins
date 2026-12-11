window.__ModuleLoader__.load({
  id: 'dsh-canvas',
  factory(require) {
    const React = require('react')
    let primitives = null
    try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch {}
    const h = React.createElement
    const copyToClipboard = text => primitives.writeClipboard(text)
    const KEY = 'dsh-canvas'
    const NS = 'canvas'
    const VIEWS = ['preview', 'source', 'history', 'inspect']

    const DICTS = {
      en: {
        title: 'Canvas',
        subtitle: 'Live sandboxed preview for pages, diagrams, and interactive content',
        on: 'AI on',
        off: 'AI off',
        aiHint: 'Allow the agent to create and edit canvases in this session',
        newCanvas: 'New',
        newTitle: 'New Canvas',
        create: 'Create',
        cancel: 'Cancel',
        more: 'More actions',
        manageAll: 'Manage all canvases ({n})',
        rename: 'Rename',
        renamed: 'Renamed',
        duplicate: 'Duplicate',
        duplicated: 'Duplicated',
        select: 'Select',
        selectAll: 'Select all',
        clearSel: 'Clear',
        selectedCount: '{n} selected',
        deleteSelected: 'Delete selected ({n})',
        done: 'Done',
        search: 'Filter canvases',
        noMatch: 'No matches.',
        justNow: 'just now',
        format: 'Format',
        tplStarter: 'React Starter',
        tplRadar: 'Repo Radar',
        tplHtml: 'HTML Prototype',
        tplSvg: 'SVG Diagram',
        nameLabel: 'Name',
        nameTaken: 'Name already exists.',
        confirmDeleteN: 'Delete {n} canvases from disk?',
        moreN: '+{n} more',
        deletedN: 'Deleted {n} canvas(es)',
        undo: 'Undo',
        restored: 'Restored',
        discard: 'Discard',
        discardTitle: 'Discard unsaved edits?',
        discardBody: 'Your edits have not been saved.',
        discardGo: 'Discard & Continue',
        diskChanged: 'File changed on disk.',
        compareDisk: 'Compare with disk',
        reload: 'Reload',
        stateReset: 'State reset',
        refresh: 'Refresh',
        openFile: 'Open file',
        splitView: 'Split view',
        exitSplit: 'Single view',
        fullscreen: 'Fullscreen',
        exportHtml: 'Export',
        exported: 'Exported standalone file',
        close: 'Close',
        preview: 'Preview',
        source: 'Source',
        history: 'History',
        inspect: 'Diagnostics',
        save: 'Save changes',
        saving: 'Saving…',
        copy: 'Copy',
        delete: 'Delete',
        deleteTitle: 'Delete Canvas',
        confirmDelete: 'Delete {name} from disk?',
        deleteWarning: 'This permanently removes the file from disk.',
        restore: 'Restore',
        restoreTitle: 'Restore Rev {n}?',
        restoreBody: 'Overwrites the canvas file on disk with revision {n}.',
        restoreBodyDirty: 'Overwrites the canvas file on disk with revision {n} and discards unsaved edits.',
        resetState: 'Reset state',
        resetStateTitle: 'Reset canvas state?',
        resetStateBody: 'Permanently clears saved interaction state.',
        patchDataTitle: 'Modify local data?',
        patchDataBody: 'Canvas wants to modify local workspace/bot data on disk.',
        patchDataGo: 'Modify',
        sendSessionTitle: 'Send to session?',
        sendSessionBody: 'Canvas wants to send a message and run this session.',
        sendSessionGo: 'Send',
        triggerSchedTitle: 'Run scheduled task?',
        triggerSchedBody: 'Canvas wants to run this scheduled job immediately.',
        triggerSchedGo: 'Run now',
        askFix: 'Draft a fix request',
        noWorkspace: 'This session has no workspace directory yet.',
        emptyTitle: 'No canvases yet',
        emptyBody: 'Turn on AI to let the agent build views, or start from a template.',
        enableSession: 'Enable Canvas for this session',
        disableSession: 'Disable Canvas for this session',
        loadingRuntime: 'Loading preview…',
        compileBlocked: 'Preview paused until blocking syntax or policy errors are fixed.',
        runtimeError: 'Runtime error',
        tsErrors: '{n} errors',
        typeWarnings: '{n} type warnings',
        lastPreview: 'Showing runnable revision {n}.',
        noDiagnostics: 'No problems found.',
        persistedState: 'Saved interactions',
        noState: 'No saved interactions yet.',
        revLabel: 'Rev {n}',
        activeCount: '{n} canvases',
        dockOpen: 'Open Canvas panel',
        unsaved: 'Unsaved edits',
        diff: 'Diff',
        actionNotice: 'Copied to clipboard',
        dataPatched: 'Updated data file',
        sessionSent: 'Message sent to session',
        scheduleTriggered: 'Triggered scheduled task',
        iteratePlaceholder: 'What would you like to change?',
        insertedToChat: 'Inserted into chat draft',
        draftUnavailable: 'The chat draft cannot be edited right now.',
        iterateSend: 'Add to chat draft',
        openInCanvas: 'Open canvas',
        artifactBuilding: 'Building canvas…',
        tvStopped: 'Stopped',
        tvInspect: 'Inspect',
        tvOutput: 'OUT',
        fixPrompt: 'Please fix the following errors in `{path}`:\n\n{errors}',
        iteratePrompt: 'Update the canvas `{path}` ({title}):\n{request}',
      },
      zh: {
        title: '画布',
        subtitle: '实时预览网页、图表与交互内容',
        on: 'AI 已开',
        off: 'AI 已关',
        aiHint: '允许智能体在当前会话创建和修改画布',
        newCanvas: '新建',
        newTitle: '新建画布',
        create: '创建',
        cancel: '取消',
        more: '更多操作',
        manageAll: '管理画布（{n}）',
        rename: '重命名',
        renamed: '已重命名',
        duplicate: '创建副本',
        duplicated: '已复制',
        select: '批量管理',
        selectAll: '全选',
        clearSel: '清空',
        selectedCount: '已选 {n} 个',
        deleteSelected: '删除所选（{n}）',
        done: '完成',
        search: '筛选画布',
        noMatch: '无匹配画布',
        justNow: '刚刚',
        format: '格式',
        tplStarter: 'React 入门',
        tplRadar: '仓库雷达',
        tplHtml: 'HTML 原型',
        tplSvg: 'SVG 图示',
        nameLabel: '名称',
        nameTaken: '名称已存在',
        confirmDeleteN: '从磁盘删除 {n} 个画布？',
        moreN: '另有 {n} 个',
        deletedN: '已删除 {n} 个画布',
        undo: '撤销',
        restored: '已恢复',
        discard: '放弃改动',
        discardTitle: '放弃未保存改动？',
        discardBody: '改动尚未保存。',
        discardGo: '放弃并继续',
        diskChanged: '文件已在磁盘上变更',
        compareDisk: '对比磁盘最新版',
        reload: '重新加载',
        stateReset: '状态已重置',
        refresh: '刷新',
        openFile: '打开文件',
        splitView: '分屏布局',
        exitSplit: '单窗格视图',
        fullscreen: '全屏预览',
        exportHtml: '导出',
        exported: '已导出独立文件',
        close: '关闭',
        preview: '预览',
        source: '源码',
        history: '历史',
        inspect: '诊断',
        save: '保存改动',
        saving: '保存中…',
        copy: '复制',
        delete: '删除',
        deleteTitle: '删除画布',
        confirmDelete: '确定从磁盘删除 {name}？',
        deleteWarning: '将从磁盘移除该文件。',
        restore: '恢复此版本',
        restoreTitle: '恢复版本 {n}？',
        restoreBody: '用版本 {n} 覆盖磁盘画布文件。',
        restoreBodyDirty: '用版本 {n} 覆盖磁盘文件并丢弃未保存改动。',
        resetState: '重置状态',
        resetStateTitle: '重置画布状态？',
        resetStateBody: '永久清除已保存的交互状态。',
        patchDataTitle: '修改本地数据？',
        patchDataBody: '画布请求修改本地磁盘数据。',
        patchDataGo: '允许修改',
        sendSessionTitle: '发送到会话？',
        sendSessionBody: '画布请求向此会话发消息并运行。',
        sendSessionGo: '发送',
        triggerSchedTitle: '运行定时任务？',
        triggerSchedBody: '画布请求立即运行此定时任务。',
        triggerSchedGo: '立即运行',
        askFix: '起草修复请求',
        noWorkspace: '当前会话还没有关联工作区目录。',
        emptyTitle: '暂无画布',
        emptyBody: '开启后智能体可编写视图，或从模板新建。',
        enableSession: '在当前会话开启画布',
        disableSession: '在当前会话关闭画布',
        loadingRuntime: '正在加载预览…',
        compileBlocked: '存在语法或安全策略错误，修复后恢复预览。',
        runtimeError: '运行时错误',
        tsErrors: '{n} 处错误',
        typeWarnings: '{n} 条类型警告',
        lastPreview: '当前显示可运行的修订 {n}。',
        noDiagnostics: '没有发现问题。',
        persistedState: '已保存的交互状态',
        noState: '尚无已保存的交互状态。',
        revLabel: '版本 {n}',
        activeCount: '{n} 个画布',
        dockOpen: '打开画布面板',
        unsaved: '有未保存改动',
        diff: '对比改动',
        actionNotice: '已复制到剪贴板',
        dataPatched: '已更新数据文件',
        sessionSent: '已发送消息到目标会话',
        scheduleTriggered: '已触发定时任务',
        iteratePlaceholder: '希望怎样调整这张画布？',
        insertedToChat: '已填入聊天草稿',
        draftUnavailable: '暂时无法编辑聊天草稿。',
        iterateSend: '填入聊天草稿',
        openInCanvas: '打开画布',
        artifactBuilding: '正在编写画布…',
        tvStopped: '已中止',
        tvInspect: '查看',
        tvOutput: '输出',
        fixPrompt: '请修复 `{path}` 中的以下错误：\n\n{errors}',
        iteratePrompt: '请调整画布 `{path}`（{title}）：\n{request}',
      },
    }

    const SANDBOX_UTILITY_CSS = 'html,body{margin:0;padding:0;min-height:100%;width:100%;max-width:100%;overflow-x:clip}*{box-sizing:border-box}:is(input,select,textarea,button):not(.cv-fi):focus-visible,.cv-f:focus-within{outline:2px solid var(--cv-accent,#4f8ff7);outline-offset:-1px}.cv-fi:focus{outline:none}@media (pointer:coarse){:is(input,select,textarea){font-size:16px!important}.cv-cb{min-width:34px!important;min-height:34px!important}}'
      + '.flex{display:flex}.inline-flex{display:inline-flex}.grid{display:grid}.block{display:block}.hidden{display:none}'
      + '.flex-col{flex-direction:column}.flex-wrap{flex-wrap:wrap}.flex-1{flex:1 1 0%}.shrink-0{flex-shrink:0}'
      + [['center', 'center'], ['start', 'flex-start'], ['end', 'flex-end']].map(([k, v]) => `.items-${k}{align-items:${v}}.justify-${k === 'start' ? 'between' : k}{justify-content:${k === 'start' ? 'space-between' : v}}`).join('')
      + [2, 3, 4].map(n => `.grid-cols-${n}{grid-template-columns:repeat(${n},minmax(0,1fr))}.px-${n}{padding-inline:${n * 4}px}.space-y-${n}>*+*{margin-top:${n * 4}px}`).join('')
      + [1, 2, 3, 4, 6].map(n => `.gap-${n}{gap:${n * 4}px}.p-${n}{padding:${n * 4}px}`).join('')
      + [1, 2, 3].map(n => `.py-${n}{padding-block:${n * 4}px}`).join('')
      + [2, 4].map(n => `.mt-${n}{margin-top:${n * 4}px}.mb-${n}{margin-bottom:${n * 4}px}`).join('')
      + '.m-0{margin:0}.w-full{width:100%}.h-full{height:100%}.min-w-0{min-width:0}'
      + [['', 6], ['-md', 8], ['-lg', 12], ['-full', 999]].map(([k, r]) => `.rounded${k}{border-radius:${r}px}`).join('')
      + '.border{border:1px solid var(--cv-border,rgba(128,128,128,.2))}'
      + '.bg-surface{background:var(--cv-surface,rgba(128,128,128,.08))}.bg-elevated{background:var(--cv-elevated,rgba(128,128,128,.12))}'
      + [['xs', 11, 16], ['sm', 12.5, 18], ['base', 13.5, 20], ['lg', 16, 24], ['xl', 20, 28]].map(([k, s, l]) => `.text-${k}{font-size:${s}px;line-height:${l}px}`).join('')
      + '.text-muted{color:var(--cv-text-secondary,inherit)}'
      + [['medium', 500], ['semibold', 600], ['bold', 700]].map(([k, w]) => `.font-${k}{font-weight:${w}}`).join('')
      + '.font-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace}'
      + '.truncate{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.overflow-auto{overflow:auto}'



    function CanvasIcon({ size = 14, className }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className,
      },
      h('rect', { x: 2, y: 2.25, width: 12, height: 11.5, rx: 2 }),
      h('path', { d: 'M2 5.75h12M6.25 5.75v8M8.75 8.75h2.75M8.75 11.25h1.75' }))
    }

    const KIND = { react: 'TSX', html: 'HTML', svg: 'SVG' }
    const TEMPLATES = [
      { id: 'starter', key: 'tplStarter' },
      { id: 'repo-radar', key: 'tplRadar' },
      { id: 'html-prototype', key: 'tplHtml' },
      { id: 'svg-starter', key: 'tplSvg' },
    ]
    const stripExt = name => String(name ?? '').trim().replace(/\.canvas\.(?:tsx|html|svg)$/i, '')
    const kindLabel = c => KIND[c.kind] ?? KIND.react
    const ic = (name, fallback, size = 14) => {
      const C = primitives?.[`Icon${name}OutlineRegular`]
      return C ? h(C, { size, 'aria-hidden': 'true' }) : h('span', { 'aria-hidden': 'true' }, fallback)
    }
    const withTip = (label, el, opts) => {
      const TooltipComp = primitives?.Tooltip
      if (TooltipComp && label && React.isValidElement(el)) {
        return h(TooltipComp, { label, side: opts?.side ?? 'bottom', disabled: Boolean(opts?.disabled), portal: true }, el)
      }
      return el
    }

    const encode = s => encodeURIComponent(s).replace(/%3A/gi, ':')
    const fileAddress = (sessionId, path) => `dsh-resource://file/session/${encode(sessionId)}/${path.replace(/\\/g, '/').split('/').map(encode).join('/')}`

    function resolveTargetPath(cwd, target) {
      if (typeof target !== 'string' || !target.trim()) return ''
      const clean = target.trim()
      if (clean.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(clean)) return clean
      if (!cwd) return clean
      return `${cwd.replace(/\/+$/, '')}/${clean.replace(/^\/+/, '')}`
    }

    const THEME_TOKENS = 'bgEditor:bg-base bgChrome:bg-layer-1 bgElevated:bg-layer-2 mask:bg-mask-1 thumb:switch-thumb textPrimary:label-primary textSecondary:label-secondary textTertiary:label-tertiary accentPrimary:state-business-primary accentControl:button-primary-fill textOnAccent:label-primary-foreground textOnColor:label-on-color textQuaternary:label-tertiary textLink:link fillPrimary:interactive-bg-active fillSecondary:interactive-bg-hover fillTertiary:card-fill fillQuaternary:card-tile-fill strokePrimary:border-l3 strokeSecondary:border-l2 strokeTertiary:border-l1 chartBlue:chart-messages chartViolet:chart-tools chartNeutral:chart-system info:state-business-primary diffAddedBg:code-diff-added diffRemovedBg:code-diff-deleted diffAddedText:file-diff-added-marker diffRemovedText:file-diff-deleted-marker success:state-success-primary warn:state-warn-label error:state-error-primary'
    function readHostTheme(scheme) {
      const overrides = {}
      if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
        const cs = getComputedStyle(document.body)
        for (const pair of THEME_TOKENS.split(' ')) {
          const [k, v] = pair.split(':')
          const val = cs.getPropertyValue(`--dsw-alias-${v}`).trim()
          if (val) overrides[k] = val
        }
      }
      const resolvedScheme = scheme?.colorScheme ?? scheme
      const kind = resolvedScheme == null
        ? (typeof document !== 'undefined' && document.body?.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light')
        : (resolvedScheme === 'light' ? 'light' : 'dark')
      return { kind, overrides }
    }

    function sandboxBootstrap() {
      const nonce = document.currentScript.nonce
      let activeScript = null
      let activeKind = 'react'
      let activePort = null
      const rt = () => window.__DSH_CANVAS_RUNTIME__
      const post = m => activePort?.postMessage(m, [])
      const mk = (tag, text, useNonce) => {
        const node = document.createElement(tag)
        if (useNonce) node.nonce = nonce
        if (text != null) node.textContent = text
        return node
      }
      const fail = msg => (rt() ? rt().reportError(msg) : post({ type: 'runtime/error', message: msg, stack: '' }))
      const resetRoot = () => {
        const root = document.getElementById('dsh-canvas-root')
        root.innerHTML = ''
        return root
      }

      function applySimpleTheme(theme) {
        if (!theme || typeof theme !== 'object') return
        const isLight = theme.kind === 'light'
        const o = theme.overrides || {}
        const r = document.documentElement.style
        r.colorScheme = isLight ? 'light' : 'dark'
        for (const [k, ok, l, d] of [
          ['bg', 'bgEditor', '#ffffff', '#111318'],
          ['surface', 'bgChrome', '#f6f7f9', '#171a21'],
          ['elevated', 'bgElevated', '#ffffff', '#1e222b'],
          ['border', 'strokeSecondary', 'rgba(17,24,39,0.12)', 'rgba(255,255,255,0.12)'],
          ['text', 'textPrimary', '#111827', '#eceff4'],
          ['text-secondary', 'textSecondary', '#4b5563', '#b2bac9'],
          ['accent', 'accentPrimary', '#2563eb', '#4f8ff7'],
        ]) r.setProperty(`--cv-${k}`, o[ok] || (isLight ? l : d))
      }

      function runReactCode(code, revisionKey) {
        if (activeScript) activeScript.remove()
        activeScript = mk('script', `window.__DSH_CANVAS_RUNTIME__.mountCanvas(function(require, module, exports, React) {\n${code}\n}, ${JSON.stringify(revisionKey)});`, true)
        document.body.append(activeScript)
      }

      function runHtmlArtifact(htmlSource, theme) {
        applySimpleTheme(theme)
        const doc = new DOMParser().parseFromString(htmlSource, 'text/html')
        const root = resetRoot()
        for (const el of document.head.querySelectorAll('[data-cv-html-style]')) el.remove()
        for (const styleEl of doc.querySelectorAll('style')) {
          const clone = mk('style', styleEl.textContent)
          clone.setAttribute('data-cv-html-style', '1')
          document.head.append(clone)
        }
        const scripts = []
        for (const node of Array.from(doc.body.childNodes)) {
          if (node.nodeName === 'SCRIPT') {
            if (!node.getAttribute('src')) scripts.push(node.textContent || '')
          } else {
            root.append(document.importNode(node, true))
          }
        }
        for (const inlineCode of scripts) root.append(mk('script', inlineCode, true))
        post({ type: 'runtime/ready' })
      }

      function runSvgArtifact(svgSource, theme) {
        applySimpleTheme(theme)
        const root = resetRoot()
        const wrap = mk('div')
        wrap.style.cssText = 'min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--cv-bg);overflow:auto;'
        wrap.innerHTML = svgSource
        const svg = wrap.querySelector('svg')
        if (svg) svg.style.maxWidth = '100%'
        root.append(wrap)
        post({ type: 'runtime/ready' })
      }

      window.addEventListener('error', event => fail(event.message || 'Unhandled canvas error'))
      window.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229 && !document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]')) {
          post({ type: 'runtime/escape' })
        }
      })
      window.addEventListener('unhandledrejection', event => fail(String(event.reason?.message ?? event.reason ?? 'Unhandled promise rejection')))
      window.addEventListener('message', function receive(event) {
        if (event.source !== window.parent || !event.ports[0]) return
        window.removeEventListener('message', receive)
        const port = event.ports[0]
        activePort = port
        const { runtime, theme, state, stateVersion, data, code, kind, revisionKey, frameless } = event.data
        activeKind = kind || 'react'
        if (frameless) document.documentElement.style.background = document.body.style.background = 'transparent'
        const runCode = (c, th, rev) => (activeKind === 'html' ? runHtmlArtifact(c, th) : activeKind === 'svg' ? runSvgArtifact(c, th) : runReactCode(c, rev))
        try {
          if (activeKind !== 'react') {
            runCode(code, theme, revisionKey)
            const r = frameless && typeof ResizeObserver !== 'undefined' && document.getElementById('dsh-canvas-root')
            if (r) {
              let lh = 0
              new ResizeObserver(() => {
                const nh = Math.ceil(r.getBoundingClientRect().height)
                if (nh > 0 && nh !== lh) post({ type: 'runtime/height', height: (lh = nh) })
              }).observe(r)
            }
          } else {
            document.head.append(mk('script', runtime, true))
            rt().init(port, theme, state, data, stateVersion, frameless)
            if (typeof code === 'string') runReactCode(code, revisionKey)
          }
        } catch (err) {
          port.postMessage({ type: 'runtime/error', message: String(err?.message ?? err), stack: '' })
        }
        port.addEventListener('message', ({ data: msg }) => {
          if (!msg || typeof msg !== 'object') return
          if (msg.type === 'host/theme') {
            if (activeKind === 'react') rt()?.setTheme(msg.theme)
            else applySimpleTheme(msg.theme)
          } else if (msg.type === 'host/state') {
            rt()?.patchState(msg.changes, msg.removed, msg.version)
          } else if (msg.type === 'host/ack') {
            rt()?.acknowledgeState(msg.id, msg.version)
          } else if (msg.type === 'host/data') {
            rt()?.replaceData(msg.data)
          } else if (msg.type === 'host/confirmResult') {
            rt()?.resolveConfirm(msg.id, msg.confirmed)
          } else if (msg.type === 'host/code') {
            runCode(msg.code, msg.theme, msg.revisionKey)
          }
        })
        port.start()
      })
    }

    function buildSrcDoc(nonce) {
      const policy = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`
      return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${SANDBOX_UTILITY_CSS}</style></head><body><div id="dsh-canvas-root"></div><script nonce="${nonce}">(${sandboxBootstrap.toString()})();</script></body></html>`
    }

    let runtimePromise = null
    const loadRuntime = () => {
      if (!runtimePromise) runtimePromise = require.async('./client.runtime.js')
      return runtimePromise
    }

    function makeChunkLoader(spec, unavailableMsg) {
      let mod = null
      let promise = null
      return {
        get: () => mod,
        load: () => {
          if (mod) return Promise.resolve(mod)
          if (typeof require.syncChunk === 'function') {
            try {
              mod = require.syncChunk(spec)
              return Promise.resolve(mod)
            } catch {}
          }
          if (!promise && typeof require.async === 'function') {
            promise = require.async(spec).then(m => { mod = m; return m }, err => { promise = null; throw err })
          }
          return promise ?? Promise.reject(new Error(unavailableMsg))
        },
      }
    }
    const diffChunk = makeChunkLoader('./client.diff.js', 'Diff view unavailable')
    const dockChunk = makeChunkLoader('./client.dock.js', 'Canvas extensions unavailable')

    function useDockModule(needed) {
      const [mod, setMod] = React.useState(dockChunk.get)
      React.useEffect(() => {
        if (!needed || mod) return
        let alive = true
        dockChunk.load().then(m => { if (alive) setMod(m) }, () => {})
        return () => { alive = false }
      }, [needed, mod])
      return mod
    }

    function HistoryDiffHost(props) {
      const [mod, setMod] = React.useState(diffChunk.get)
      const [err, setErr] = React.useState('')
      const load = React.useCallback(() => {
        setErr('')
        diffChunk.load().then(m => setMod(m), e => setErr(e?.message || 'Failed to load diff'))
      }, [])
      React.useEffect(() => {
        if (!mod) load()
      }, [mod, load])
      if (mod?.HistoryDiffView) return h(mod.HistoryDiffView, props)
      if (err) {
        const Btn = primitives?.Button
        return h('div', { className: 'cv-empty', role: 'alert' },
          h('p', null, err),
          Btn
            ? h(Btn, { variant: 'outline', size: 'sm', onClick: load }, props.t('reload'))
            : h('button', { type: 'button', className: 'cv-fallback-btn', onClick: load }, props.t('reload')))
      }
      return h('div', { className: 'cv-empty', role: 'status' }, props.t('loadingRuntime'))
    }

    async function readJsonResponse(response) {
      let data = null
      try { data = await response.json() } catch {}
      if (!response.ok) throw new Error(data?.message ?? `HTTP ${response.status}`)
      if (!data || typeof data !== 'object') throw new Error(`HTTP ${response.status}`)
      return data
    }

    const postOp = body => fetch('/canvas/op', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).then(readJsonResponse)
    const noopSetState = () => Promise.resolve({ stateVersion: 0 })

    const MAX_SESSION_STORES = 16
    const EMPTY_SNAPSHOT = Object.freeze({
      status: 'idle',
      sessionId: '',
      enabled: false,
      cwd: '',
      activePath: '',
      canvases: [],
      dataTick: 0,
      error: '',
    })
    const noopSubscribe = () => () => {}
    const getEmptySnapshot = () => EMPTY_SNAPSHOT
    const noopOp = async () => ({})

    const sessionStores = new Map()

    function createSessionStore(sessionId, initialCwd) {
      let cwd = initialCwd || ''
      let state = {
        status: 'loading',
        sessionId,
        enabled: false,
        cwd,
        activePath: '',
        canvases: [],
        dataTick: 0,
        error: '',
      }
      const listeners = new Set()
      let es = null
      let cursor = 0
      let snapshotCursor = 0
      let generation = 0
      let fetching = null
      let lastWake = 0
      let needsSync = false
      const visible = () => typeof document === 'undefined' || !document.hidden

      const emit = () => { for (const fn of listeners) fn() }
      const shouldStream = snap => Boolean(snap?.enabled) || (Array.isArray(snap?.canvases) && snap.canvases.length > 0)
      const applySnapshot = data => {
        if (!data || typeof data !== 'object' || data.cursor < snapshotCursor) return
        snapshotCursor = data.cursor ?? 0
        cursor = Math.max(cursor, snapshotCursor)
        const previous = new Map(state.canvases.map(c => [c.path, c]))
        state = {
          status: 'ready',
          sessionId: data.sessionId ?? sessionId,
          enabled: Boolean(data.enabled),
          cwd: data.cwd ?? cwd,
          activePath: data.activePath ?? '',
          canvases: (data.canvases ?? []).map(c => {
            const old = previous.get(c.path)
            return old && old.stateVersion > c.stateVersion ? { ...c, state: old.state, stateVersion: old.stateVersion } : c
          }),
          dataTick: Math.max(data.dataTick ?? 0, state.dataTick),
          error: '',
        }
        if (listeners.size > 0) {
          if (shouldStream(state)) connect()
          else disconnect()
        }
        emit()
      }

      const queryString = () => {
        const params = new URLSearchParams({ sessionId })
        if (cwd) params.set('cwd', cwd)
        return params.toString()
      }

      const applyPatch = patch => {
        const target = state.canvases.find(c => c.path === patch.path)
        if (!target || target.stateVersion >= patch.stateVersion) return
        const next = { ...target, state: patch.reset ? {} : { ...target.state, ...patch.changes }, stateVersion: patch.stateVersion }
        state = { ...state, canvases: state.canvases.map(c => c === target ? next : c) }
        emit()
      }

      const fetchState = async (again = false) => {
        if (!visible() || !listeners.size) return
        const owner = generation
        if (fetching?.owner === owner) {
          fetching.again ||= again
          return
        }
        const request = { owner, again: false }
        fetching = request
        try {
          const res = await fetch(`/canvas/state?${queryString()}`, { cache: 'no-store' })
          const data = await readJsonResponse(res)
          if (owner === generation) applySnapshot(data)
        } catch (err) {
          if (owner !== generation) return
          state = { ...state, status: 'error', error: err.message }
          emit()
        } finally {
          if (fetching === request) {
            fetching = null
            if (request.again) void fetchState()
          }
        }
      }

      const connect = () => {
        if (es || !visible() || listeners.size === 0 || !shouldStream(state)) return
        const stream = new EventSource(`/canvas/events?${queryString()}`)
        es = stream
        const listen = (event, handle) => stream.addEventListener(event, e => {
          if (es !== stream) return
          try {
            const payload = JSON.parse(e.data)
            handle(payload)
            cursor = Math.max(cursor, payload.cursor ?? 0)
          } catch {}
        })
        listen('sync', data => {
          if (needsSync || data.cursor !== cursor) void fetchState(true)
          needsSync = false
        })
        listen('invalidate', () => { void fetchState(true) })
        listen('state', applyPatch)
        listen('data', data => {
          state = { ...state, dataTick: data.dataTick }
          emit()
        })
        stream.addEventListener('error', () => {
          if (es !== stream) return
          needsSync = true
          if (stream.readyState === EventSource.CLOSED) es = null
        })
      }

      const disconnect = () => {
        if (es) {
          es.close()
          es = null
          needsSync = true
        }
      }

      const subscribe = fn => {
        listeners.add(fn)
        if (listeners.size === 1) {
          if (shouldStream(state)) connect()
          else void fetchState()
        }
        return () => {
          listeners.delete(fn)
          if (listeners.size === 0) disconnect()
        }
      }

      const getSnapshot = () => state

      return {
        getSnapshot,
        subscribe,
        disconnect,
        hasListeners: () => listeners.size > 0,
        wake() {
          if (!visible()) {
            disconnect()
            lastWake = 0
            return
          }
          if (!listeners.size || es) return
          if (shouldStream(state)) connect()
          else if (Date.now() - lastWake > 1000) {
            lastWake = Date.now()
            void fetchState()
          }
        },
        setCwd(nextCwd) {
          if (!nextCwd || nextCwd === cwd) return
          generation++
          cwd = nextCwd
          cursor = snapshotCursor = 0
          disconnect()
          state = { ...EMPTY_SNAPSHOT, status: 'loading', sessionId, cwd }
          emit()
          if (listeners.size > 0) void fetchState()
        },
        async op(payload) {
          const owner = generation
          const data = await postOp({
            sessionId,
            ...(cwd ? { cwd } : {}),
            ...payload,
          })
          if (owner === generation && (payload.cwd === undefined || payload.cwd === cwd)) {
            if (Array.isArray(data.canvases)) applySnapshot(data)
            else if (data.changes && (!es || es.readyState !== EventSource.OPEN)) applyPatch(data)
          }
          return data
        },
      }
    }

    function getSessionStore(sessionId, cwd) {
      let store = sessionStores.get(sessionId)
      if (!store) {
        store = createSessionStore(sessionId, cwd)
        sessionStores.set(sessionId, store)
        if (sessionStores.size > MAX_SESSION_STORES) {
          for (const [id, candidate] of sessionStores) {
            if (id === sessionId || candidate.hasListeners()) continue
            candidate.disconnect()
            sessionStores.delete(id)
            if (sessionStores.size <= MAX_SESSION_STORES) break
          }
        }
      } else {
        sessionStores.delete(sessionId)
        sessionStores.set(sessionId, store)
        if (cwd) store.setCwd(cwd)
      }
      return store
    }

    function useCanvasStore(sessionId, cwd) {
      const store = React.useMemo(() => (sessionId ? getSessionStore(sessionId, cwd) : null), [sessionId])
      React.useEffect(() => {
        if (store && cwd) store.setCwd(cwd)
      }, [store, cwd])
      return store
    }

    function useCanvasSession(sessionId, cwd, visible) {
      const store = useCanvasStore(visible ? sessionId : null, cwd)
      const retained = React.useRef(null)
      const snapshot = React.useSyncExternalStore(
        store ? store.subscribe : noopSubscribe,
        store ? store.getSnapshot : getEmptySnapshot,
      )
      React.useEffect(() => {
        if (store && snapshot.status === 'ready') retained.current = { sessionId, cwd, snapshot, op: store.op }
      }, [store, snapshot, sessionId, cwd])
      const last = retained.current
      if (last && last.sessionId === sessionId && last.cwd === cwd && snapshot.status !== 'ready') {
        return { snapshot: snapshot.error ? { ...last.snapshot, error: snapshot.error } : last.snapshot, op: store?.op ?? last.op }
      }
      return { snapshot, op: store?.op ?? noopOp }
    }

    return {
      name: KEY,
      inject: ['slots', 'locale', 'theme', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS), 'canvas: locale')
        ctx.effect(() => {
          const wakeAll = () => {
            for (const store of sessionStores.values()) store.wake()
          }
          if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('focus', wakeAll)
          if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', wakeAll)
          return () => {
            if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('focus', wakeAll)
            if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') document.removeEventListener('visibilitychange', wakeAll)
            for (const store of sessionStores.values()) store.disconnect()
            sessionStores.clear()
          }
        }, 'canvas: stores')

        const translate = ctx.locale.bind(NS)
        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const localeSnapshot = () => ctx.locale.getSnapshot()
        const useLocale = () => {
          React.useSyncExternalStore(subscribeLocale, localeSnapshot)
          return translate
        }
        const openSidebar = params => ctx.sidebarRight.openTab(KEY, params ? { params } : undefined)

        function SandboxFrame({ canvas, scheme, dataTick, visible = true, frameless = false, queryData, onSetState, onAction, onRuntimeError, onLiveData, onEscape, onHeight, portOutRef, t }) {
          const hostRef = React.useRef(null)
          const portRef = React.useRef(null)
          const sentRef = React.useRef(null)
          const readyRef = React.useRef(false)
          const subsRef = React.useRef(null)
          const requestRef = React.useRef(0)
          const [loading, setLoading] = React.useState(true)
          const callbacksRef = React.useRef(null)
          callbacksRef.current = { onSetState, onAction, onRuntimeError, queryData, onLiveData, onEscape, onHeight, portOutRef }
          const tr = t || translate

          const { compiled, path, state = {}, stateVersion = 0, previewRevision } = canvas
          const kind = canvas.kind || 'react'
          const revisionKey = `${path}:${previewRevision}`
          const latestRef = React.useRef(null)
          latestRef.current = { compiled, path, revisionKey, scheme, state, stateVersion, visible }

          const syncFrame = React.useCallback(() => {
            const port = portRef.current
            const sent = sentRef.current
            const next = latestRef.current
            if (!next.visible || !port || !readyRef.current || !sent || next.path !== sent.path) return
            sentRef.current = next
            if (next.compiled && next.revisionKey !== sent.revisionKey) {
              port.postMessage({ type: 'host/code', code: next.compiled, theme: readHostTheme(next.scheme), revisionKey: next.revisionKey })
            }
            if (next.scheme !== sent.scheme) port.postMessage({ type: 'host/theme', theme: readHostTheme(next.scheme) })
            if (kind === 'react' && next.stateVersion !== sent.stateVersion) {
              const changes = Object.fromEntries(Object.entries(next.state).filter(([k, v]) => !Object.is(sent.state[k], v)))
              const removed = Object.keys(sent.state).filter(k => !Object.hasOwn(next.state, k))
              port.postMessage({ type: 'host/state', changes, removed, version: next.stateVersion })
            }
          }, [kind])

          const fetchAndPushData = React.useCallback(async () => {
            const port = portRef.current
            const subs = subsRef.current
            if (!latestRef.current.visible || !port || !subs || !callbacksRef.current.queryData) return
            const id = ++requestRef.current
            try {
              const data = await callbacksRef.current.queryData(subs)
              if (!latestRef.current.visible || port !== portRef.current || id !== requestRef.current) return
              callbacksRef.current.onLiveData?.(data)
              port.postMessage({ type: 'host/data', data })
            } catch {}
          }, [])

          React.useEffect(() => {
            if (compiled == null) return undefined
            let canceled = false
            let frame = null
            let port1 = null
            let closeTimer = null
            let initialized = false
            let writes = Promise.resolve()
            const persist = onSetState || noopSetState
            setLoading(true)
            const closePort = () => {
              clearTimeout(closeTimer)
              port1?.close()
            }

            const runtimeTask = kind === 'react' ? loadRuntime() : Promise.resolve('')
            runtimeTask.then(runtime => {
              if (canceled || !hostRef.current) return
              const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
              frame = document.createElement('iframe')
              frame.className = 'cv-frame'
              frame.sandbox = 'allow-scripts'
              frame.title = canvas.title || ''
              frame.srcdoc = buildSrcDoc(nonce)
              const channel = new MessageChannel()
              port1 = channel.port1
              portRef.current = port1
              if (callbacksRef.current.portOutRef) callbacksRef.current.portOutRef.current = port1

              port1.addEventListener('message', ({ data }) => {
                if (!data || typeof data !== 'object') return
                if (data.type === 'state/closed') return closePort()
                if (data.type === 'state/set') {
                  writes = writes.then(() => persist(data.changes)).then(result => {
                    if (!canceled) port1.postMessage({ type: 'host/ack', id: data.id, version: result?.stateVersion ?? 0 })
                  }).catch(err => {
                    if (canceled) return
                    port1.postMessage({ type: 'host/ack', id: data.id, version: 0 })
                    callbacksRef.current.onRuntimeError?.(err.message)
                  })
                  return
                }
                if (canceled || latestRef.current.path !== path) return
                if (data.type === 'runtime/ready') {
                  readyRef.current = true
                  setLoading(false)
                  callbacksRef.current.onRuntimeError?.('')
                  syncFrame()
                } else if (data.type === 'runtime/error') {
                  readyRef.current = true
                  setLoading(false)
                  callbacksRef.current.onRuntimeError?.(data.message || 'Canvas runtime error')
                  syncFrame()
                } else if (data.type === 'runtime/escape') {
                  callbacksRef.current.onEscape?.()
                } else if (data.type === 'runtime/height') {
                  callbacksRef.current.onHeight?.(data.height)
                } else if (data.type === 'action') {
                  callbacksRef.current.onAction?.(data.action)
                } else if (data.type === 'data/subscribe') {
                  subsRef.current = data.subscriptions
                  fetchAndPushData()
                } else if (data.type === 'data/refresh') {
                  fetchAndPushData()
                }
              })
              port1.start()

              // external: sandboxed srcdoc iframe has opaque origin, so transfer a private MessagePort with '*'
              frame.addEventListener('load', () => {
                const next = latestRef.current
                if (canceled || next.path !== path) return
                try {
                  frame.contentWindow.postMessage({
                    runtime, kind, theme: readHostTheme(next.scheme), state: next.state, stateVersion: next.stateVersion,
                    code: next.compiled, revisionKey: next.revisionKey, frameless: !!frameless,
                  }, '*', [channel.port2])
                  sentRef.current = next
                  initialized = true
                } catch (err) {
                  setLoading(false)
                  callbacksRef.current.onRuntimeError?.(err.message)
                }
              }, { once: true })
              hostRef.current.replaceChildren(frame)
            }).catch(err => {
              if (canceled) return
              setLoading(false)
              callbacksRef.current.onRuntimeError?.(err.message)
            })

            return () => {
              canceled = true
              readyRef.current = false
              if (callbacksRef.current.portOutRef?.current === port1) callbacksRef.current.portOutRef.current = null
              portRef.current = null
              sentRef.current = null
              subsRef.current = null
              if (frame) frame.remove()
              if (initialized && kind === 'react') closeTimer = setTimeout(closePort, 500)
              else closePort()
            }
          }, [path, kind, compiled != null])

          React.useEffect(syncFrame, [visible, revisionKey, scheme, stateVersion, syncFrame])
          React.useEffect(() => { void fetchAndPushData() }, [visible, dataTick, fetchAndPushData])

          if (compiled == null) return h('div', { className: 'cv cv-empty' }, h('p', null, tr('compileBlocked')))
          return h('div', { className: 'cv cv-frame-wrap' },
            loading && h('div', { className: 'cv-notice', role: 'status' }, tr('loadingRuntime')),
            h('div', { ref: hostRef, className: 'cv-frame-wrap' }))
        }

        const useCwd = (useSessions, sessionId) => {
          const useReadSessions = typeof useSessions === 'function' ? useSessions : () => ''
          return useReadSessions(s => s.byId?.[sessionId]?.cwd ?? '') ?? ''
        }
        const useScheme = useTheme => {
          const useReadTheme = typeof useTheme === 'function' ? useTheme : () => ctx.theme.getTheme()?.active
          return useReadTheme(s => s.active)
        }

        function ComposerTrigger({ sessionId, useSessions }) {
          const t = useLocale()
          const cwd = useCwd(useSessions, sessionId)
          const store = useCanvasStore(sessionId, cwd)
          const getControls = React.useMemo(() => {
            let last
            return () => {
              const state = store?.getSnapshot()
              const enabled = state?.status === 'loading' ? null : Boolean(state?.enabled)
              const count = state?.canvases.length ?? 0
              if (!last || enabled !== last.enabled || count !== last.count) last = { enabled, count }
              return last
            }
          }, [store])
          const { enabled, count } = React.useSyncExternalStore(store?.subscribe ?? noopSubscribe, getControls)
          const [busy, setBusy] = React.useState(false)
          const [error, setError] = React.useState('')
          const wrapRef = React.useRef(null)
          const [dockTier, setDockTier] = React.useState(0)
          React.useEffect(() => {
            const el = wrapRef.current
            const target = el && typeof ResizeObserver === 'function' && (el.closest?.('[data-composer-dock]')?.parentElement || el.parentElement)
            if (!target) return undefined
            const update = w => { if (w > 0) setDockTier(w <= 600 ? 2 : w <= 920 ? 1 : 0) }
            update(target.clientWidth)
            const ro = new ResizeObserver(e => update(e[0]?.contentRect?.width ?? target.clientWidth))
            ro.observe(target)
            return () => ro.disconnect()
          }, [Boolean(store)])
          if (!store) return null
          const toggle = async () => {
            setBusy(true)
            setError('')
            try { await store.op({ action: 'toggle', enabled: !enabled }) }
            catch (err) { setError(err.message) }
            finally { setBusy(false) }
          }
          const active = Boolean(enabled) || count > 0
          const tip = t(enabled ? 'disableSession' : 'enableSession')
          const panelLabel = count ? `${t('dockOpen')} · ${t('activeCount', { n: count })}` : t('dockOpen')
          return h('span', {
            ref: wrapRef,
            className: 'cv-anchor-wrap',
            'data-canvas': '',
            'data-dock-narrow': dockTier >= 1 ? '' : undefined,
            'data-dock-tight': dockTier >= 2 ? '' : undefined,
          },
            h('span', { className: 'cv-anchor' },
              withTip(tip, h('button', {
                type: 'button', className: 'cv-trigger', 'data-compact': active ? undefined : '',
                'aria-label': tip, 'aria-pressed': Boolean(enabled),
                title: primitives?.Tooltip ? undefined : tip, disabled: busy || enabled === null, onClick: toggle,
              },
              h(CanvasIcon, { size: 14 }),
              active && h('span', { className: 'cv-trigger-label' }, t('title')),
              count > 0 && h('span', { className: 'cv-mode' }, t(enabled ? 'on' : 'off'))), { side: 'top' }),
              active && withTip(panelLabel, h('button', {
                type: 'button', className: 'cv-trigger cv-open-panel', 'aria-label': panelLabel,
                title: primitives?.Tooltip ? undefined : panelLabel, onClick: () => openSidebar(),
              }, count > 0 ? count : null, ic('ChevronRight', '›')), { side: 'top' })),
            error && h('span', { className: 'cv-err', role: 'alert' }, error))
        }

        function TabTitle() {
          const t = useLocale()
          return h(React.Fragment, null, h(CanvasIcon, { size: 15, className: 'cv-tab-icon' }), t('title'))
        }

        function CanvasToolCard({ phase, block, inspect, useDisclosure }) {
          const t = useLocale()
          const [localExpanded, setLocalExpanded] = React.useState(false)
          const useReadDisclosure = typeof useDisclosure === 'function' ? useDisclosure : () => null
          const disclosure = useReadDisclosure()
          const expanded = disclosure ? disclosure.expanded : localExpanded
          const toggle = disclosure ? disclosure.toggle : () => setLocalExpanded(v => !v)
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try {
            const parsed = JSON.parse(call?.argsRaw ?? '{}')
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
          } catch {}
          const text = settled && Array.isArray(block.content)
            ? block.content.filter(item => item.type === 'text').map(item => item.text).join('\n')
            : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }

          const errCount = Number(payload?.errorCount ?? 0)
          const state = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block?.error?.code === 'interrupted' ? 'stopped'
                : (block?.isError || errCount > 0) ? 'error' : 'ok'
          const running = state === 'preparing' || state === 'running'
          const title = payload?.title || ''
          const rel = payload?.relativePath || args.path || ''
          const kind = (payload?.kind || (String(rel).endsWith('.canvas.html') ? 'html' : String(rel).endsWith('.canvas.svg') ? 'svg' : 'react')).toUpperCase()
          const settledWithCue = state === 'error' || state === 'stopped'

          let summary = ''
          if (state === 'stopped') summary = t('tvStopped')
          else if (state === 'error') summary = (block?.isError && text ? text.split('\n')[0] : '') || t('tsErrors', { n: errCount || 1 })
          else if (title && rel && title !== rel) summary = `${title} · ${rel}`
          else summary = rel || title || (running ? t('artifactBuilding') : '')

          const suffix = settledWithCue ? '' : [
            kind,
            !running && payload?.revision ? t('revLabel', { n: payload.revision }) : '',
          ].filter(Boolean).join(' · ')

          const formattedOutput = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = state !== 'preparing' && Boolean(formattedOutput)
          const open = expanded && expandable

          const hasDiff = !running && payload?.revision > 1 && payload?.prevRevision != null
          const ds = payload?.diffStats
          const openCard = event => {
            event?.stopPropagation?.()
            openSidebar(payload?.path ? { path: payload.path } : undefined)
          }
          const openDiffCard = event => {
            event?.stopPropagation?.()
            openSidebar({
              ...(payload?.path ? { path: payload.path } : {}),
              compare: { fromRev: payload.prevRevision, toRev: payload.revision },
            })
          }

          const DisclosureRow = primitives?.DisclosureRow
          const TextShimmer = primitives?.TextShimmer
          const InspectButton = primitives?.InspectButton
          const shimmer = (content, props) => (TextShimmer ? h(TextShimmer, props ?? null, content) : h('span', props ?? null, content))
          const openBtn = !running && h('div', { className: DisclosureRow ? 'cv-toolcard-actions is-acc' : 'cv-toolcard-actions' },
            h('button', { type: 'button', className: 'cv-tv-open', onClick: openCard }, t('openInCanvas')),
            hasDiff && h('button', { type: 'button', className: 'cv-tv-open', onClick: openDiffCard }, t('diff')))

          const row = DisclosureRow
            ? h(DisclosureRow, {
              rowClassName: 'cv-tv-row',
              icon: h(CanvasIcon, { size: 14 }),
              title: t('title'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              headerAccessory: openBtn || undefined,
              onToggle: toggle,
              collapsedContent: state === 'preparing' ? null : h(React.Fragment, null,
                summary ? h(React.Fragment, null,
                  h('span', { className: 'cv-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                  h('span', { className: `cv-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}` },
                    shimmer(summary))) : null,
                suffix ? shimmer(`· ${suffix}`, { className: 'cv-tv-suffix' }) : null,
                hasDiff && ds && h('span', { className: 'cv-tv-diff', 'aria-label': `+${ds.added ?? 0} -${ds.removed ?? 0}` },
                  h('span', { className: 'cv-stat-add' }, `+${ds.added ?? 0}`),
                  h('span', { className: 'cv-stat-del' }, `−${ds.removed ?? 0}`))),
            },
            open ? h('div', { className: 'cv-tv-body' },
              h('div', { className: 'cv-tv-io' },
                h('div', { className: 'cv-tv-io-sec' },
                  h('span', { className: 'cv-tv-io-label' }, t('tvOutput')),
                  h('span', { className: 'cv-tv-io-text', 'data-error': state === 'error' || undefined }, formattedOutput))),
              inspect && InspectButton ? h(InspectButton, { label: t('tvInspect'), onClick: inspect }) : null) : null)
            : h('div', { className: 'cv-tv-row' }, t('title'), summary ? ` · ${summary}` : '')

          return h('div', { className: 'cv-tv', 'data-inspect-scope': '', 'data-tool': 'canvas_write', 'data-state': state },
            row,
            !DisclosureRow ? openBtn : null)
        }

        function CanvasWorkspace({ sessionId, cwd, tab, inputActions, scheme }) {
          const t = useLocale()
          const visible = tab?.visible !== false
          const { snapshot, op } = useCanvasSession(sessionId, cwd, visible)
          const canvases = snapshot.canvases
          const n = canvases.length

          const [view, setView] = React.useState('preview')
          const [draft, setDraft] = React.useState('')
          const [dirty, setDirty] = React.useState(false)
          const [diskChanged, setDiskChanged] = React.useState(false)
          const [saving, setSaving] = React.useState(false)
          const [busy, setBusy] = React.useState(false)
          const [runtimeErr, setRuntimeErr] = React.useState('')
          const [toast, setToast] = React.useState(null)
          const [initialCompare, setInitialCompare] = React.useState(null)
          const [focusHistorySeq, setFocusHistorySeq] = React.useState(0)
          const [fullscreen, setFullscreen] = React.useState(false)
          const [dockMode, setDockMode] = React.useState(false)
          const [lightbox, setLightbox] = React.useState(null)
          const [jsonInspect, setJsonInspect] = React.useState(null)
          const [managing, setManaging] = React.useState(false)
          const [batchMode, setBatchMode] = React.useState(false)
          const [selected, setSelected] = React.useState(() => new Set())
          const [query, setQuery] = React.useState('')
          const [menuOpen, setMenuOpen] = React.useState(false)
          const [dialog, setDialog] = React.useState(null)
          const [actionQueue, setActionQueue] = React.useState([])
          const [undo, setUndo] = React.useState(null)
          const [iterateText, setIterateText] = React.useState('')
          const liveDataRef = React.useRef(null)
          const framePortRef = React.useRef(null)
          const toastSeqRef = React.useRef(0)
          const seenRef = React.useRef({ path: '', source: '' })
          const handledNavigation = React.useRef(null)

          const summary = canvases.find(c => c.path === snapshot.activePath) ?? canvases[0] ?? null
          const [detail, setDetail] = React.useState(null)
          const [detailError, setDetailError] = React.useState('')
          const owner = `${sessionId}:${snapshot.cwd}`
          const active = summary && detail?.path === summary.path && detail.owner === owner
            ? { ...detail, state: summary.state, stateVersion: summary.stateVersion }
            : null
          React.useEffect(() => {
            if (!visible || (active && active.revision === summary.revision && active.mtimeMs === summary.mtimeMs)) return
            let current = true
            setDetailError('')
            liveDataRef.current = null
            if (summary) {
              op({ action: 'detail', path: summary.path }).then(record => {
                if (!current) return
                setDetail(prev => {
                  const fallback = record.compiled == null && prev?.owner === owner && prev.path === record.path
                    ? { compiled: prev.compiled, previewRevision: prev.previewRevision } : {}
                  return { ...record, ...fallback, owner }
                })
              }).catch(err => { if (current) setDetailError(err.message) })
            } else setDetail(null)
            return () => { current = false }
          }, [visible, op, owner, summary?.path, summary?.revision, summary?.mtimeMs])
          const showManager = managing && n > 0
          const flash = React.useCallback((text, tone = 'success') => {
            if (!text) return
            setToast({ id: ++toastSeqRef.current, text: String(text), tone })
          }, [])
          const guard = fn => { if (dirty) setDialog({ type: 'discard', onConfirm: fn }); else fn() }
          const ago = ms => {
            const s = (Date.now() - Number(ms)) / 1000
            if (!ms || !(s >= 0)) return ''
            return s < 60 ? t('justNow') : s < 3600 ? `${s / 60 | 0}m` : s < 86400 ? `${s / 3600 | 0}h` : `${s / 86400 | 0}d`
          }

          React.useEffect(() => {
            if (!toast || primitives?.Toast) return undefined
            const id = setTimeout(() => setToast(null), 2600)
            return () => clearTimeout(id)
          }, [toast])

          React.useEffect(() => {
            if (!undo || primitives?.Toast) return undefined
            const id = setTimeout(() => setUndo(null), 10000)
            return () => clearTimeout(id)
          }, [undo])

          React.useEffect(() => {
            setSelected(prev => {
              if (prev.size === 0) return prev
              const next = new Set(canvases.filter(c => prev.has(c.path)).map(c => c.path))
              return next.size === prev.size ? prev : next
            })
          }, [canvases])

          const openDiff = (fromRev, toRev, targetPath = active?.path) => {
            const seq = ++toastSeqRef.current
            setInitialCompare({ path: targetPath, fromRev, toRev, seq })
            if (dockMode) setFocusHistorySeq(seq)
            else setView('history')
          }

          const select = path => {
            setRuntimeErr('')
            op({ action: 'select', path }).catch(err => flash(err.message))
          }
          const switchTo = (path, after) => {
            if (!path) {
              after?.()
              return
            }
            if (path === active?.path) {
              setManaging(false)
              after?.()
              return
            }
            guard(() => {
              setManaging(false)
              select(path)
              after?.()
            })
          }

          React.useEffect(() => {
            const navigation = tab?.navigation
            if (!visible || !navigation || handledNavigation.current === navigation.revision) return
            handledNavigation.current = navigation.revision
            const cmp = navigation.params?.compare
            const targetPath = navigation.params?.path
            switchTo(targetPath, cmp ? () => openDiff(cmp.fromRev, cmp.toRev, targetPath) : undefined)
          }, [visible, tab?.navigation?.revision])

          React.useEffect(() => {
            const seen = seenRef.current
            seenRef.current = { path: active?.path ?? '', source: active?.source ?? '' }
            if (!active) {
              setDraft('')
              setDirty(false)
              setDiskChanged(false)
              setInitialCompare(prev => (prev?.path ? prev : null))
              setRuntimeErr('')
              setActionQueue([])
              return
            }
            if (seen.path !== active.path) {
              setDraft(active.source)
              setDirty(false)
              setDiskChanged(false)
              setInitialCompare(prev => (prev?.path === active.path ? prev : null))
              setActionQueue([])
            } else if (!dirty) {
              setDraft(active.source)
            } else if (seen.source !== active.source && active.source !== draft) {
              setDiskChanged(true)
            }
          }, [active?.path, active?.revision, active?.mtimeMs])

          const run = async (fn, ok) => {
            setBusy(true)
            try {
              await fn()
              if (ok) flash(ok)
            } catch (err) {
              flash(err.message)
            } finally {
              setBusy(false)
            }
          }

          const discardEdits = () => {
            if (active) setDraft(active.source)
            setDirty(false)
            setDiskChanged(false)
          }

          const handleToggle = () => run(() => op({ action: 'toggle', enabled: !snapshot.enabled }))
          const quickCreate = template => run(async () => {
            await op({ action: 'create', template, unique: true })
            setView('preview')
          })
          const openCreate = () => guard(() => setDialog({ type: 'create', templateId: TEMPLATES[0].id, name: null, touched: false }))
          const openRename = c => {
            const go = () => setDialog({ type: 'rename', target: c, name: stripExt(c.name) })
            if (c.path === active?.path) guard(go)
            else go()
          }
          const duplicate = c => guard(() => run(() => op({ action: 'duplicate', path: c.path }), t('duplicated')))
          const askDelete = targets => setDialog({ type: 'delete', targets })
          const pick = c => switchTo(c.path)

          const doDelete = targets => run(async () => {
            const items = []
            for (const c of targets) {
              const file = await op({ action: 'detail', path: c.path })
              items.push({ path: file.path, source: file.source, state: file.state })
            }
            await op(items.length === 1 ? { action: 'delete', path: items[0].path } : { action: 'delete', paths: items.map(i => i.path) })
            if (items.some(i => i.path === active?.path)) {
              setDirty(false)
              setRuntimeErr('')
            }
            setDialog(null)
            setBatchMode(false)
            setSelected(new Set())
            setUndo({ id: ++toastSeqRef.current, items })
          })

          const handleUndo = () => {
            const items = undo?.items
            setUndo(null)
            if (items) run(async () => {
              await op({ action: 'restoreDeleted', items })
              setManaging(false)
            }, t('restored'))
          }

          const handleSave = async () => {
            if (!active) return
            setSaving(true)
            try {
              await op({ action: 'save', path: active.path, source: draft, reason: 'Edited in Canvas' })
              setDirty(false)
              setDiskChanged(false)
              setRuntimeErr('')
            } catch (err) {
              flash(err.message)
            } finally {
              setSaving(false)
            }
          }

          const handleRestore = revNumber => setDialog({ type: 'restore', revision: revNumber })

          const handleResetState = () => setDialog({ type: 'resetState' })

          const handleExport = async () => {
            if (!active) return
            try {
              const [dockMod, runtime] = await Promise.all([
                dockChunk.load(),
                active.kind === 'react' ? loadRuntime() : Promise.resolve(''),
              ])
              dockMod.exportCanvas(active, runtime, readHostTheme(scheme), liveDataRef.current, SANDBOX_UTILITY_CSS)
              flash(t('exported'))
            } catch (err) {
              flash(err.message)
            }
          }

          const insertPrompt = text => {
            if (!text || !inputActions) return
            try {
              const span = inputActions.captureInsertion?.() ?? { start: 0, end: 0 }
              if (inputActions.insertText(text, span) === false) { flash(t('draftUnavailable')); return false }
              flash(t('insertedToChat'))
              requestAnimationFrame(() => {
                const editor = document.querySelector('[data-composer-card] [contenteditable="true"]') ?? document.querySelector('[data-composer-card] textarea')
                editor?.focus({ preventScroll: true })
              })
              return true
            } catch { flash(t('draftUnavailable')); return false }
          }

          const handleAskFix = () => {
            if (!active) return
            const parts = []
            for (const d of active.diagnostics) {
              parts.push(`- L${d.line}:${d.column} [${d.code}] ${d.message}`)
            }
            if (runtimeErr) parts.push(`- Runtime: ${runtimeErr}`)
            if (parts.length === 0) return
            insertPrompt(t('fixPrompt', { path: active.relativePath, errors: parts.join('\n') }))
          }

          const handleIterate = e => {
            e.preventDefault()
            const req = iterateText.trim()
            if (!req || !active) return
            if (insertPrompt(t('iteratePrompt', { path: active.relativePath, title: active.title, request: req }))) setIterateText('')
          }

          const queryData = React.useCallback(subscriptions => op({ action: 'queryData', subscriptions }), [op])
          const compareRevisions = React.useCallback(({ path, fromRevision, toRevision, draftSource }) => op({
            action: 'compare',
            path,
            fromRevision,
            toRevision,
            ...(draftSource !== undefined ? { draftSource } : {}),
          }), [op])

          const handleAction = async action => {
            if (!action || typeof action !== 'object') return
            try {
              if ((action.type === 'openFile' || action.type === 'previewDocument') && typeof action.path === 'string') {
                const resolved = resolveTargetPath(snapshot.cwd || cwd, action.path)
                if (resolved) {
                  const openOpts = {}
                  if (action.destination === 'sidebar' || action.destination === 'float') openOpts.destination = action.destination
                  if (Number.isInteger(action.line)) {
                    openOpts.params = { line: action.line, ...(Number.isInteger(action.column) ? { column: action.column } : {}) }
                  }
                  ctx.sidebarRight.openResource(fileAddress(sessionId, resolved), Object.keys(openOpts).length ? openOpts : undefined)
                }
              } else if (action.type === 'previewImage' && typeof action.src === 'string') {
                const src = action.src.trim()
                if (/^(?:data:image\/|https?:\/\/)/i.test(src)) setLightbox({ src, alt: String(action.alt ?? '') })
              } else if (action.type === 'showToast' && typeof action.text === 'string') {
                flash(action.text.slice(0, 240), action.tone === 'warning' ? 'warning' : 'success')
              } else if (action.type === 'inspectJson') {
                setJsonInspect({ title: String(action.title ?? ''), data: action.data })
              } else if (action.type === 'askInChat' && typeof action.prompt === 'string') {
                if (inputActions) insertPrompt(action.prompt)
                else void copyToClipboard(action.prompt).then(ok => { if (ok) flash(t('actionNotice')) })
              } else if (action.type === 'copyText' && typeof action.text === 'string') {
                if (await copyToClipboard(action.text)) flash(t('actionNotice'))
              } else if (
                (action.type === 'patchData' && typeof action.uri === 'string')
                || (action.type === 'sendToSession' && typeof action.sessionId === 'string' && typeof action.prompt === 'string')
                || (action.type === 'triggerSchedule' && typeof action.taskId === 'string')
                || (action.type === 'confirmAction' && typeof action.title === 'string')
              ) {
                setFullscreen(false)
                setActionQueue(prev => (prev.length < 8 ? [...prev, action] : prev))
              } else if (action.type === 'openCanvas' && typeof action.path === 'string') {
                switchTo(action.path)
              }
            } catch (err) {
              flash(err.message, 'warning')
            }
          }

          const handleSetState = changes => op({ action: 'setState', cwd: snapshot.cwd, path: active.path, changes })

          const effectiveCwd = snapshot.cwd || cwd
          const hasErrors = Boolean(active && (active.errorCount > 0 || runtimeErr))
          const warningCount = active?.diagnostics.filter(d => d.severity === 'warning').length ?? 0

          const activeDialog = dialog ?? (actionQueue.length > 0 ? { type: 'action', action: actionQueue[0] } : null)
          const needsDockMod = Boolean(dockMode || fullscreen || view === 'inspect' || view === 'source' || lightbox || jsonInspect || activeDialog)
          const loadedDock = useDockModule(needsDockMod)

          const frameProps = {
            key: owner,
            canvas: active,
            scheme,
            dataTick: snapshot.dataTick,
            visible,
            queryData,
            onSetState: handleSetState,
            onAction: handleAction,
            onRuntimeError: setRuntimeErr,
            onLiveData: data => { liveDataRef.current = data },
            portOutRef: framePortRef,
            t,
          }
          const {
            Input: InputComp,
            Button: ButtonComp,
            Menu: MenuComp,
            Switch,
            SegmentedTabs: SegmentedTabsComp,
            Checkbox: CheckboxComp,
            Tag: TagComp,
            StateDot: StateDotComp,
            Toast: ToastComp,
            PathLabel: PathLabelComp,
            FileTypeIcon: FileTypeIconComp,
          } = primitives ?? {}

          const iconBtn = (label, icon, onClick, extra = {}) => {
            const { tipDisabled, side, className, ...rest } = extra
            const btnClass = ['cv-icon', className].filter(Boolean).join(' ')
            const el = ButtonComp
              ? h(ButtonComp, {
                variant: 'ghost',
                size: 'sm',
                icon,
                className: btnClass,
                'aria-label': label,
                title: primitives?.Tooltip ? undefined : label,
                onClick,
                ...rest,
              })
              : h('button', { type: 'button', className: btnClass, 'aria-label': label, title: label, onClick, ...rest }, icon)
            return withTip(label, el, { side, disabled: tipDisabled })
          }
          const textBtn = (label, onClick, extra = {}) => {
            const { primary, danger, icon, variant, className, ...rest } = extra
            const resolvedVariant = variant ?? (primary ? 'primary' : 'outline')
            const btnClass = ['cv-text-btn', danger && 'cv-btn-danger', className].filter(Boolean).join(' ')
            return ButtonComp
              ? h(ButtonComp, { variant: resolvedVariant, size: 'sm', icon, className: btnClass, onClick, ...rest }, label)
              : h('button', { type: rest.type ?? 'button', className: `cv-fallback-btn ${btnClass}`, onClick, ...rest }, icon, label)
          }
          const field = (props, icon) => (InputComp ? h(InputComp, { icon, ...props }) : h('input', props))

          const menuActions = {
            manage: () => setManaging(true),
            refresh: () => run(() => op({ action: 'refresh' })),
            split: () => setDockMode(v => !v),
            fullscreen: () => setFullscreen(true),
            rename: () => openRename(active),
            duplicate: () => duplicate(active),
            open: () => handleAction({ type: 'openFile', path: active.path }),
            export: handleExport,
            delete: () => askDelete([active]),
          }
          const menuItems = [
            n > 0 && { id: 'manage', label: t('manageAll', { n }), icon: ic('Layers', '') },
            { id: 'refresh', label: t('refresh'), icon: ic('Refresh', '') },
            ...(active && !showManager ? [
              { id: 'split', label: t(dockMode ? 'exitSplit' : 'splitView'), icon: ic('CompareSplit', '') },
              active.compiled && { id: 'fullscreen', label: t('fullscreen'), icon: ic('Fullscreen', '') },
            ] : []),
            ...(active ? [
              { type: 'separator', id: 's1' },
              { id: 'rename', label: `${t('rename')}…`, icon: ic('Edit', '') },
              { id: 'duplicate', label: t('duplicate'), icon: ic('Copy', '') },
              { id: 'open', label: t('openFile'), icon: ic('FolderOpen', '') },
              { id: 'export', label: t('exportHtml'), icon: ic('Download', '') },
              { type: 'separator', id: 's2' },
              { id: 'delete', label: `${t('delete')}…`, icon: ic('Trash', ''), danger: true },
            ] : []),
          ].filter(Boolean)
          const closeMenu = () => setMenuOpen(false)
          const onMenu = id => {
            closeMenu()
            menuActions[id]?.()
          }
          const moreBtn = iconBtn(t('more'), ic('Ellipsis', '⋯'), () => setMenuOpen(v => !v), {
            'aria-haspopup': 'menu',
            'aria-expanded': menuOpen,
            tipDisabled: menuOpen,
          })

          const header = h('header', { className: 'cv-head' },
            h('button', {
              type: 'button',
              className: 'cv-sw',
              disabled: n === 0,
              'aria-expanded': n > 0 ? showManager : undefined,
              title: active?.relativePath,
              onClick: () => {
                setManaging(v => !v)
                setBatchMode(false)
                setSelected(new Set())
              },
            },
            h('span', { className: 'cv-ellipsis' }, active ? active.title : t('title')),
            active && (active.errorCount > 0
              ? (StateDotComp
                ? h(StateDotComp, { state: 'error', size: 8 })
                : h('span', { className: 'cv-err-dot', title: t('tsErrors', { n: active.errorCount }) }))
              : (TagComp
                ? h(TagComp, { tone: 'neutral' }, kindLabel(active))
                : h('span', { className: 'cv-pill', 'data-tone': 'neutral' }, kindLabel(active)))),
            n > 1 && h('span', { className: 'cv-count' }, `${Math.max(0, canvases.indexOf(summary)) + 1}/${n}`),
            n > 0 && h('span', { className: 'cv-chev' }, ic('ChevronDown', '▾'))),
            h('div', { className: 'cv-tools' },
              Switch
                ? withTip(t('aiHint'), h('span', { className: 'cv-ai-toggle' },
                  h('span', { className: 'cv-ai-label' }, t(snapshot.enabled ? 'on' : 'off')),
                  h(Switch, {
                    checked: snapshot.enabled,
                    label: t('aiHint'),
                    disabled: busy || !sessionId,
                    onChange: next => run(() => op({ action: 'toggle', enabled: next })),
                  })))
                : h('button', {
                  type: 'button',
                  role: 'switch',
                  className: 'cv-fallback-btn',
                  'aria-checked': snapshot.enabled,
                  'aria-label': t('aiHint'),
                  title: t('aiHint'),
                  disabled: busy || !sessionId,
                  onClick: handleToggle,
                }, t(snapshot.enabled ? 'on' : 'off')),
              effectiveCwd && iconBtn(t('newTitle'), ic('Plus', '+'), openCreate, { disabled: busy }),
              active && !showManager && iconBtn(t(dockMode ? 'exitSplit' : 'splitView'), ic('CompareSplit', '◫'), () => setDockMode(v => !v), { 'aria-pressed': dockMode, className: dockMode ? 'cv-head-opt is-active' : 'cv-head-opt' }),
              active?.compiled && !showManager && iconBtn(t('fullscreen'), ic('Fullscreen', '⤢'), () => setFullscreen(true), { className: 'cv-head-opt' }),
              effectiveCwd && (MenuComp
                ? h(MenuComp, {
                  open: menuOpen,
                  anchor: moreBtn,
                  items: menuItems,
                  side: 'bottom',
                  align: 'end',
                  portal: true,
                  compact: true,
                  onSelect: onMenu,
                  onClose: closeMenu,
                })
                : moreBtn)))

          const renderManager = () => {
            const q = n >= 4 ? query.trim().toLowerCase() : ''
            const list = q ? canvases.filter(c => `${c.title} ${c.relativePath} ${c.kind}`.toLowerCase().includes(q)) : canvases
            const allOn = list.length > 0 && list.every(c => selected.has(c.path))
            const toggleSel = path => setSelected(prev => {
              const next = new Set(prev)
              if (!next.delete(path)) next.add(path)
              return next
            })
            const endBatch = () => {
              setBatchMode(false)
              setSelected(new Set())
            }
            return h('div', { className: 'cv-mgr' },
              h('div', { className: 'cv-mgr-bar' },
                batchMode
                  ? h(React.Fragment, null,
                    h('span', { className: 'cv-grow' }, t('selectedCount', { n: selected.size })),
                    textBtn(t(allOn ? 'clearSel' : 'selectAll'), () => setSelected(allOn ? new Set() : new Set(list.map(c => c.path))), { variant: 'ghost' }),
                    textBtn(t('deleteSelected', { n: selected.size }), () => askDelete(canvases.filter(c => selected.has(c.path))), { danger: true, disabled: busy || selected.size === 0 }),
                    textBtn(t('done'), endBatch, { variant: 'ghost' }))
                  : h(React.Fragment, null,
                    h('span', { className: 'cv-grow' }, t('activeCount', { n })),
                    textBtn(t('newCanvas'), openCreate, { icon: ic('Plus', '+'), disabled: busy }),
                    n > 1 && textBtn(t('select'), () => setBatchMode(true), { variant: 'ghost' }),
                    textBtn(t('done'), () => setManaging(false), { variant: 'ghost' }))),
              n >= 4 && h('div', { className: 'cv-search' },
                field({ className: 'cv-search-field', type: 'search', value: query, placeholder: t('search'), 'aria-label': t('search'), onChange: e => setQuery(e.target.value) }, ic('Search', ''))),
              list.length === 0
                ? h('div', { className: 'cv-scroll' }, h('p', { className: 'cv-muted' }, t('noMatch')))
                : h('ul', { className: 'cv-list' }, list.map(c => {
                  const on = selected.has(c.path)
                  const current = c.path === active?.path
                  return h('li', { key: c.path, className: 'cv-item', 'data-active': current || undefined, 'data-checked': (batchMode && on) || undefined },
                    batchMode && CheckboxComp && h('span', { className: 'cv-batch-check' },
                      h(CheckboxComp, {
                        checked: on,
                        label: c.title,
                        onChange: () => toggleSel(c.path),
                      })),
                    h('button', {
                      type: 'button',
                      className: 'cv-item-main',
                      'aria-current': !batchMode && current ? 'true' : undefined,
                      'aria-pressed': batchMode ? on : undefined,
                      onClick: () => (batchMode ? toggleSel(c.path) : pick(c)),
                    },
                    h('span', { className: 'cv-item-text' },
                      h('span', { className: 'cv-row' },
                        FileTypeIconComp && c.relativePath ? h(FileTypeIconComp, { path: c.relativePath, size: 15, className: 'cv-ft-icon' }) : null,
                        h('span', { className: 'cv-ellipsis' }, c.title)),
                      h('span', { className: 'cv-meta' },
                        PathLabelComp && c.relativePath
                          ? h(PathLabelComp, { path: c.relativePath, className: 'cv-path-lbl' })
                          : h('span', { className: 'cv-ellipsis' }, c.relativePath),
                        TagComp ? h(TagComp, { tone: 'neutral' }, kindLabel(c)) : h('span', { className: 'cv-meta-item' }, kindLabel(c)),
                        c.errorCount > 0 && h('span', { className: 'cv-err cv-meta-item' }, t('tsErrors', { n: c.errorCount })),
                        h('span', { className: 'cv-meta-item' }, t('revLabel', { n: c.revision })),
                        h('span', { className: 'cv-meta-item' }, ago(c.mtimeMs))))),
                    !batchMode && h('span', { className: 'cv-acts' },
                      iconBtn(t('rename'), ic('Edit', '✎'), () => openRename(c), { disabled: busy, side: 'top' }),
                      iconBtn(t('duplicate'), ic('Copy', '⧉'), () => duplicate(c), { disabled: busy, side: 'top' }),
                      iconBtn(t('delete'), ic('Trash', '×'), () => askDelete([c]), { disabled: busy, 'data-danger': true, side: 'top' })))
                })))
          }

          const renderModals = () => {
            if (!activeDialog || !loadedDock?.CanvasDialogs) return null
            const isAction = !dialog && activeDialog.type === 'action'
            const dismiss = () => {
              if (isAction) {
                const act = activeDialog.action
                if (act?.type === 'confirmAction' && act.id) {
                  framePortRef.current?.postMessage({ type: 'host/confirmResult', id: act.id, confirmed: false })
                }
                setActionQueue(prev => prev.slice(1))
              } else {
                setDialog(null)
              }
            }
            const close = () => { if (!busy) dismiss() }
            const runClose = (fn, ok) => () => run(async () => { await fn(); dismiss() }, ok)
            return h(loadedDock.CanvasDialogs, {
              activeDialog,
              active,
              canvases,
              dirty,
              busy,
              setDialog,
              onClose: close,
              onRunClose: runClose,
              onDiscardEdits: discardEdits,
              onDoDelete: doDelete,
              onConfirmAction: act => {
                if (act.id) framePortRef.current?.postMessage({ type: 'host/confirmResult', id: act.id, confirmed: true })
                setActionQueue(prev => prev.slice(1))
              },
              onCreated: () => {
                setView('preview')
                setManaging(false)
              },
              onRestored: () => {
                setDirty(false)
                setDiskChanged(false)
                setView('preview')
              },
              op,
              t,
            })
          }

          const renderPreviewPane = () => h(React.Fragment, null,
            h(SandboxFrame, frameProps),
            inputActions && h('form', { className: 'cv-iterate', onSubmit: handleIterate },
              field({
                type: 'text',
                className: 'cv-iterate-input',
                value: iterateText,
                placeholder: t('iteratePlaceholder'),
                'aria-label': t('iteratePlaceholder'),
                onChange: e => setIterateText(e.target.value),
              }),
              textBtn(t('iterateSend'), undefined, { type: 'submit', primary: Boolean(iterateText.trim()), className: 'cv-iter-btn', disabled: !iterateText.trim() })))

          const loadingEl = h('div', { className: 'cv-empty', role: 'status' }, t('loadingRuntime'))
          const errorBanner = hasErrors && h('div', { className: 'cv-banner', role: 'alert' },
            h('span', { className: 'cv-ellipsis' }, runtimeErr ? `${t('runtimeError')}: ${runtimeErr}` : t('tsErrors', { n: active.errorCount }),
              !runtimeErr && !active.ok && active.compiled != null && ` · ${t('lastPreview', { n: active.previewRevision })}`),
            inputActions && textBtn(t('askFix'), handleAskFix))

          const renderSourcePane = () => (loadedDock?.CanvasSourceView
            ? h(loadedDock.CanvasSourceView, {
              active,
              draft,
              dirty,
              saving,
              diskChanged,
              onChange: v => { setDraft(v); setDirty(true) },
              onSave: handleSave,
              onCopy: () => handleAction({ type: 'copyText', text: draft }),
              onDiff: () => openDiff(active.revision, 'draft'),
              onCompareDisk: () => openDiff(active.revision, 'draft'),
              onReload: () => guard(discardEdits),
              onDiscard: () => guard(discardEdits),
              t,
            })
            : loadingEl)

          const renderHistoryPane = () => h(HistoryDiffHost, {
            active,
            dirty,
            draft,
            busy,
            initialCompare,
            onClearInitialCompare: () => setInitialCompare(null),
            compareRevisions,
            onRestore: handleRestore,
            onFullscreen: () => setFullscreen(true),
            onCopyNotice: () => flash(t('actionNotice')),
            t,
            ago,
          })

          const renderInspectPane = () => (loadedDock?.CanvasInspectView
            ? h(loadedDock.CanvasInspectView, { active, runtimeErr, busy, onResetState: handleResetState, t })
            : loadingEl)

          const renderBody = () => {
            if (dockMode) {
              return h(React.Fragment, null,
                errorBanner,
                loadedDock?.CanvasDockWorkspace
                  ? h(loadedDock.CanvasDockWorkspace, {
                    active,
                    canvases,
                    focusHistorySeq,
                    renderPreview: renderPreviewPane,
                    renderSource: renderSourcePane,
                    renderHistory: renderHistoryPane,
                    renderInspect: renderInspectPane,
                    t,
                  })
                  : loadingEl)
            }
            const tabsPrefix = `cv-tab-${sessionId || 'panel'}`
            const tabItems = VIEWS.map(name => ({
              id: `${tabsPrefix}-${name}`,
              panelId: `${tabsPrefix}-${name}-panel`,
              value: name,
              label: name === 'inspect' && (hasErrors || warningCount)
                ? `${t(name)} (${active.diagnostics.length + (runtimeErr ? 1 : 0)})`
                : t(name),
            }))
            return h(React.Fragment, null,
              SegmentedTabsComp
                ? h(SegmentedTabsComp, {
                  size: 'sm',
                  className: 'cv-tabs-bar',
                  label: t('title'),
                  value: view,
                  onChange: setView,
                  items: tabItems,
                })
                : h('div', { className: 'cv-tabs-bar cv-tabs-fallback', role: 'tablist', 'aria-label': t('title') },
                  tabItems.map(item => h('button', {
                    key: item.value,
                    id: item.id,
                    type: 'button',
                    role: 'tab',
                    'aria-selected': item.value === view,
                    'aria-controls': item.panelId,
                    onClick: () => setView(item.value),
                  }, item.label))),

              errorBanner,
              !hasErrors && warningCount > 0 && h('div', { className: 'cv-notice', role: 'status' }, t('typeWarnings', { n: warningCount })),

              h('div', {
                id: `${tabsPrefix}-${view}-panel`,
                role: 'tabpanel',
                'aria-labelledby': `${tabsPrefix}-${view}`,
                className: 'cv-body',
              },
              h('div', { style: { display: view === 'preview' ? 'contents' : 'none' } }, renderPreviewPane()),
              view === 'source' && renderSourcePane(),
              view === 'history' && renderHistoryPane(),
              view === 'inspect' && renderInspectPane()))
          }

          return h('section', { className: 'cv cv-panel', 'aria-label': t('title') },
            header,
            toast && ToastComp && h(ToastComp, {
              key: `cv-toast-${toast.id}`,
              text: toast.text,
              tone: toast.tone === 'warning' ? undefined : 'success',
              icon: toast.tone === 'warning' ? ic('WarningTriangle', '!', 16) : undefined,
              onDone: () => setToast(null),
            }),
            toast && !ToastComp && h('div', { className: 'cv-notice', role: 'status' }, toast.text),
            undo && ToastComp && h(ToastComp, {
              key: `cv-undo-${undo.id}`,
              text: t('deletedN', { n: undo.items.length }),
              holdMs: 8000,
              actions: [{ prefix: ' · ', label: t('undo'), onClick: handleUndo }],
              onDone: () => setUndo(null),
            }),
            undo && !ToastComp && h('div', { className: 'cv-notice cv-inline', role: 'status' },
              h('span', { className: 'cv-ellipsis' }, t('deletedN', { n: undo.items.length })),
              textBtn(t('undo'), handleUndo, { disabled: busy })),
            snapshot.error && h('div', { className: 'cv-banner', role: 'alert' }, h('span', null, snapshot.error)),

            !effectiveCwd
              ? h('div', { className: 'cv-empty' }, h(CanvasIcon, { size: 28 }), h('p', null, t('noWorkspace')))
              : showManager
                ? renderManager()
                : summary && !active
                  ? h('div', { className: 'cv-empty', role: 'status' }, detailError || t('loadingRuntime'))
                : !active
                  ? h('div', { className: 'cv-empty' },
                    h(CanvasIcon, { size: 30 }),
                    h('h2', null, t('emptyTitle')),
                    h('p', null, t('emptyBody')),
                    h('div', { className: 'cv-row-wrap', style: { justifyContent: 'center' } },
                      !snapshot.enabled && textBtn(t('enableSession'), handleToggle, { primary: true, disabled: busy }),
                      TEMPLATES.map(x => h(React.Fragment, { key: x.id },
                        textBtn(t(x.key), () => quickCreate(x.id), { icon: ic('Plus', '+'), disabled: busy })))))
                  : renderBody(),

            fullscreen && active && loadedDock?.CanvasFullscreenModal && h(loadedDock.CanvasFullscreenModal, {
              canvas: active,
              renderFrame: onClose => h(SandboxFrame, { ...frameProps, onEscape: onClose }),
              onExport: handleExport,
              onFix: hasErrors && inputActions ? handleAskFix : undefined,
              onClose: () => setFullscreen(false),
              t,
            }),
            (lightbox || jsonInspect) && loadedDock?.CanvasBridgeModals && h(loadedDock.CanvasBridgeModals, {
              lightbox,
              jsonInspect,
              onCloseLightbox: () => setLightbox(null),
              onCloseJson: () => setJsonInspect(null),
              t,
            }),
            renderModals())
        }

        function CanvasPanel({ sessionId, useSessions, useTabInfo, useTheme, inputActions }) {
          const cwd = useCwd(useSessions, sessionId)
          const scheme = useScheme(useTheme)
          const { tab } = useTabInfo()
          return h(CanvasWorkspace, { sessionId, cwd, tab, inputActions, scheme })
        }

        const tTitle = () => translate('title')
        const tSub = () => translate('subtitle')

        ctx.inject(['commandUi'], scope => scope.effect(() => scope.commandUi.register({
          name: 'canvas',
          label: tTitle,
          description: tSub,
          available: () => true,
          ui: { kind: 'action', run: () => openSidebar() },
        })), 'canvas: command')

        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: KEY,
          kind: KEY,
          keepMounted: true,
          title: tTitle,
          guide: [{
            id: 'canvas',
            order: 35,
            icon: CanvasIcon,
            title: tTitle,
            description: tSub,
          }],
        }), 'canvas: sidebar tab')

        const previewBridge = {
          version: 1,
          Sandbox: SandboxFrame,
          fetchDetail: ({ cwd, path, sessionId } = {}) => postOp({ action: 'detail', cwd, path, ...(sessionId ? { sessionId } : {}) }),
          queryData: ({ cwd, path, subscriptions, sessionId } = {}) => postOp({ action: 'queryData', cwd, path, subscriptions, ...(sessionId ? { sessionId } : {}) }),
        }

        ctx.effect(() => {
          if (typeof window === 'undefined') return undefined
          window.__DSH_CANVAS_PREVIEW__ = previewBridge
          return () => { if (window.__DSH_CANVAS_PREVIEW__ === previewBridge) delete window.__DSH_CANVAS_PREVIEW__ }
        }, 'canvas: preview bridge')

        const themeSource = {
          getSnapshot: () => ctx.theme.getTheme(),
          subscribe: fn => ctx.on('theme/change', fn),
        }

        function CanvasFenceCard({ code, meta, streaming, children, sessionId, useSessions, useTheme }) {
          const t = useLocale()
          const dock = useDockModule(!streaming)
          const cwd = useCwd(useSessions, sessionId)
          const scheme = useScheme(useTheme)
          if (streaming || !dock?.CanvasInlineCard) return children
          return h(dock.CanvasInlineCard, {
            code,
            meta,
            children,
            sessionId,
            cwd,
            scheme,
            bridge: previewBridge,
            openSidebar: path => openSidebar({ path }),
            openResource: (path, opts) => {
              const resolved = resolveTargetPath(cwd, path)
              if (resolved) ctx.sidebarRight.openResource(fileAddress(sessionId, resolved), opts)
            },
            resolvePath: path => resolveTargetPath(cwd, path),
            t,
          })
        }

        const regSlot = (name, opts, fn) => ctx.slots.inject(name, () => ctx.slots.register({ name, ...opts }, fn))
        regSlot('sidebar.right.pane.tab', { key: KEY }, CanvasPanel)
        regSlot('sidebar.right.pane.tab.title', { key: KEY }, TabTitle)
        regSlot('conversation.composer.dock', { id: 'canvas', order: 15 }, ComposerTrigger)
        regSlot('tool.call.toolview', { key: 'canvas_write', locale: NS, priority: -10 }, CanvasToolCard)
        ctx.slots.inject('conversation.chat.markdown.fence', () => ['canvas-card', 'dsh-canvas'].map(key => ctx.slots.register({
          name: 'conversation.chat.markdown.fence',
          key,
          id: KEY,
          locale: NS,
          inject: () => ({ hooks: { theme: themeSource } }),
        }, CanvasFenceCard)))
      },
      _internal: { buildSrcDoc, resolveTargetPath, fileAddress, readHostTheme, readJsonResponse },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.cv-anchor-wrap,.cv-anchor,.cv,.cv-tv{--cv-l1:var(--dsw-alias-label-primary);--cv-l2:var(--dsw-alias-label-secondary);--cv-l3:var(--dsw-alias-label-tertiary);--cv-bg:var(--dsw-alias-bg-base);--cv-r:var(--dsw-radius-sm);--cv-b3:.5px solid var(--dsw-alias-border-l3);--cv-b2:.5px solid var(--dsw-alias-border-l2);--cv-b1:.5px solid var(--dsw-alias-border-l1);--cv-e:var(--dsw-alias-state-error-primary);--cv-h:var(--dsw-alias-interactive-bg-hover);--cv-ac:var(--dsw-alias-state-business-primary);--cv-sb:env(safe-area-inset-bottom)}.cv-panel,.cv-mgr,.cv-list,.cv-item-text,.cv-form,.cv-chip,.cv-body,.cv-frame-wrap,.cv-scroll,.cv-empty,.cv-diag-list,.cv-tv,.cv-tv-body{display:flex;flex-direction:column}.cv-head,.cv-row,.cv-row-wrap,.cv-sw,.cv-mgr-bar,.cv-item,.cv-item-main,.cv-inline,.cv-banner,.cv-iterate,.cv-editor-bar,.cv-diag-meta,.cv-dialog-head,.cv-meta{display:flex;align-items:center}.cv-anchor-wrap,.cv-anchor,.cv-trigger,.cv-pill,.cv-tools,.cv-ai-toggle,.cv-toolcard-actions,.cv-tv-open,.cv-fallback-btn,.cv-tv-diff,.cv-chev,.cv-acts{display:inline-flex;align-items:center}.cv-trigger svg,.cv-open-panel,.cv-tab-icon,.cv-ft-icon,.cv-meta-item,.cv-pill,.cv-head,.cv-chev,.cv-err-dot,.cv-tools,.cv-ai-toggle,.cv-icon.cv-icon,.cv-mgr-bar,.cv-search,.cv-batch-check,.cv-acts,.cv-tabs-bar,.cv-banner,.cv-notice,.cv-iterate,.cv-dialog-head,.cv-toolcard-actions,.cv-tv-sep,.cv-tv-suffix,.cv-tv-diff{flex:none}.cv-mgr,.cv-body,.cv-frame-wrap,.cv-list,.cv-scroll,.cv-item-main,.cv-item-text,.cv-sw,.cv-frame,.cv-iterate-input,.cv-empty,.cv-path-lbl{flex:1 1 0}.cv-mgr,.cv-body,.cv-frame-wrap,.cv-list,.cv-scroll,.cv-panel{min-height:0}.cv-anchor-wrap,.cv-anchor,.cv-trigger:not(.cv-open-panel),.cv-trigger-label,.cv-mode,.cv,.cv-frame-wrap,.cv-ellipsis,.cv-row,.cv-row-wrap,.cv-sw,.cv-item-main,.cv-item-text,.cv-meta,.cv-iterate-input,.cv-path-lbl,.cv-tv,.cv-tv-row,.cv-tv-body,.cv-tv-summary,.cv-tv-io-text{min-width:0}.cv-list,.cv-scroll,.cv-tv-io-sec{overflow-y:auto;overscroll-behavior:contain}.cv-anchor,.cv-trigger,.cv-sw,.cv-item,.cv-chip,.cv-banner,.cv-notice,.cv-textarea,.cv-diag,.cv-pre,.cv-fallback-btn,.cv-tabs-fallback button,.cv-tv-io-sec::-webkit-scrollbar-thumb{border-radius:var(--cv-r)}.cv-pill,.cv-tv-open{border-radius:999px}.cv-tv-io{border-radius:var(--dsw-radius-lg)}.cv-hint,.cv-editor-path,.cv-textarea,.cv-diag-meta,.cv-pre{font-family:var(--ds-font-family-code,ui-monospace,monospace)}.cv-pre,.cv-tv-io{border:var(--cv-b1)}.cv-textarea,.cv-diag,.cv-fallback-btn{border:var(--cv-b2)}.cv-chip,.cv-tv-open{border:var(--cv-b3)}.cv-head,.cv-dialog-head{border-bottom:var(--cv-b1)}.cv-panel,.cv-frame,.cv-tv-open{background:var(--cv-bg)}.cv-pill[data-tone=neutral],.cv-tabs-fallback{background:var(--cv-h)}.cv-iterate,.cv-diag,.cv-dialog-head,.cv-fallback-btn,.cv-notice{background:var(--dsw-alias-card-fill)}.cv-textarea,.cv-pre,.cv-tv-io{background:var(--dsw-alias-markdown-code-block)}.cv-pre,.cv-tv-io-text{white-space:pre-wrap;word-break:break-word}.cv-trigger,.cv-ellipsis,.cv-ai-label,.cv-text-btn,.cv-fallback-btn,.cv-tabs-bar [role=tab],.cv-meta,.cv-batch-check label>span:last-child,.cv-tv-summary,.cv-tv-suffix,.cv-tv-open{white-space:nowrap}.cv-ellipsis,.cv-trigger-label,.cv-mode,.cv-tabs-bar [role=tab],.cv-tv-summary{text-overflow:ellipsis}.cv-trigger,.cv-count,.cv-tv-diff{font-variant-numeric:tabular-nums}.cv-open-panel,.cv-empty{justify-content:center}.cv-anchor-wrap,.cv-anchor,.cv-trigger,.cv-frame{max-width:100%}.cv-head,.cv-sw,.cv-tabs-fallback button,.cv-tv-open{padding:0 8px}.cv-mgr-bar,.cv-chip,.cv-diag{padding:8px 10px}.cv-textarea,.cv-pre{padding:10px 12px}.cv-trigger,.cv-muted,.cv-scroll>.cv-notice,.cv-empty h2,.cv-empty p,.cv-pre{margin:0}.cv-grow,.cv-chip,.cv-warn,.cv-banner,.cv-notice,.cv-textarea,.cv-diag,.cv-fallback-btn{font-size:12px}.cv-count,.cv-pill,.cv-meta,.cv-diag-meta,.cv-tv-open,.cv-path-lbl{font-size:11px}.cv-ai-label,.cv-chip span,.cv-hint,.cv-editor-path,.cv-pre,.cv-tv-diff{font-size:11.5px}.cv-tabs-bar{margin:8px 14px}.cv-banner,.cv-notice{margin:0 14px 8px}.cv-trigger,.cv{box-sizing:border-box}.cv-anchor,.cv-trigger,.cv-trigger-label,.cv-mode,.cv-sw,.cv-ellipsis,.cv-meta,.cv-body,.cv-frame-wrap,.cv-tabs-bar [role=tab],.cv-tv-summary{overflow:hidden}.cv-inline,.cv-banner,.cv-editor-bar,.cv-dialog-head{justify-content:space-between}.cv-list,.cv-form :is(p,ul),.cv-diag-list{list-style:none;margin:0;padding:0}.cv-pill,.cv-sw,.cv-ai-label,.cv-item-text,.cv-empty h2,.cv-tv-diff,.cv-tabs-fallback button[aria-selected=true]{font-weight:500}.cv-trigger[aria-pressed=true],.cv,.cv-textarea,.cv-empty h2,.cv-fallback-btn,.cv-tabs-fallback button[aria-selected=true]{color:var(--cv-l1)}.cv-mode,.cv-pill[data-tone=neutral],.cv-ai-label,.cv-icon.cv-icon,.cv-grow,.cv-muted,.cv-notice,.cv-tabs-fallback button,.cv-tv-io-text,.cv-tv-open{color:var(--cv-l2)}.cv-trigger,.cv-count,.cv-tab-icon,.cv-chev,.cv-meta,.cv-chip span,.cv-hint,.cv-editor-path,.cv-empty,.cv-path-lbl{color:var(--cv-l3)}.cv-icon.cv-icon[data-danger],.cv-err,.cv-warn,.cv-btn-danger.cv-btn-danger,.cv-banner,.cv-diag-meta,.cv-tv-summary.is-err,.cv-tv-io-text[data-error]{color:var(--cv-e)}.cv-diag-meta[data-severity=warning],.cv-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label)}.cv-trigger,:where(.cv) button,.cv-tv-open{cursor:pointer}.cv-anchor-wrap{gap:6px}.cv-anchor{font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}.cv-trigger{gap:6px;padding:1px 8px;border:0;background:0 0;font:inherit;line-height:inherit}.cv-trigger:not(:last-child){border-radius:var(--cv-r) 0 0 var(--cv-r)}.cv-trigger svg{width:14px;height:14px}.cv-open-panel{min-width:26px;gap:3px;border-inline-start:1px solid var(--dsw-alias-border-l2);border-radius:0 var(--cv-r) var(--cv-r) 0;padding:1px 6px}.cv-mode{font-size:.92em}.cv-trigger[aria-pressed=true]{background:var(--dsw-alias-button-ghost-active-fill)}[data-sidebar-right-guide-entry="dsh-canvas"] svg{color:var(--dsw-alias-state-business-primary)}.cv-count{font-weight:400;line-height:14px;padding-left:6px;border-left:var(--cv-b2)}.cv,.cv-empty p{font-size:13px;line-height:20px}:where(.cv) *,:where(.cv) *::before,:where(.cv) *::after{box-sizing:border-box}:where(.cv) :is(button,select,input,textarea){font:inherit;color:inherit;margin:0}:where(.cv) button{background:0 0;border:0;padding:0;text-align:left}.cv-trigger:focus-visible,.cv :focus-visible,.cv-tv-open:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--cv-ac));outline-offset:-2px}.cv-tv-open:focus-visible{outline-offset:1px}.cv-pill{gap:4px;height:20px;padding:0 7px}.cv-panel{height:100%;container-type:inline-size}.cv-head{gap:6px;height:40px}.cv-row,.cv-inline,.cv-banner,.cv-editor-bar,.cv-diag-meta,.cv-form,.cv-foot,.cv-item-main{gap:8px}.cv-row-wrap,.cv-mgr-bar,.cv-chips,.cv-diag-list,.cv-iterate,.cv-sw,.cv-ai-toggle,.cv-meta{gap:6px}.cv-row-wrap,.cv-mgr-bar,.cv-editor-bar,.cv-dialog-head{flex-wrap:wrap}.cv-sw{height:28px}.cv-sw:disabled{cursor:default}.cv-sw[aria-expanded=true] .cv-chev{transform:rotate(180deg)}.cv-err-dot{width:7px;height:7px;border-radius:50%;background:var(--cv-e)}.cv-tools,.cv-list,.cv-toolcard-actions,.cv-tv-diff{gap:4px}.cv-icon.cv-icon{width:28px;height:28px;padding:0}.cv-icon.is-active{background:var(--dsw-alias-interactive-bg-active);color:var(--cv-l1)}.cv-fallback-btn{height:28px;padding:0 10px;gap:5px}.cv-iter-btn.cv-iter-btn{height:32px}.cv-tabs-fallback,.cv-chips,.cv-tv-io,.cv-tv-io-sec{display:grid}.cv-tabs-fallback{grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px;padding:2px;border-radius:var(--dsw-radius-md)}.cv-tabs-fallback button{height:30px;text-align:center;font-size:12.5px}.cv-tabs-fallback button[aria-selected=true]{background:var(--dsw-alias-bg-layer-1)}.cv-path-lbl span{color:inherit}.cv-grow{flex:1 1 auto}.cv-search{margin:0 10px 6px}.cv-search-field,.cv-textarea{width:100%}.cv-list{padding:0 10px calc(16px + var(--cv-sb))}.cv-item{border:.5px solid transparent}.cv-item[data-active]{border-color:var(--dsw-alias-border-l3);background:var(--dsw-specific-sidebar-nav-item-active)}.cv-batch-check{padding-left:8px}.cv-batch-check label{gap:0}.cv-batch-check label>span:last-child{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);border:0}.cv-item-main{padding:6px 8px}.cv-meta{font-weight:400}.cv-acts{gap:2px;padding-right:4px}.cv-tv:focus-within>.cv-toolcard-actions{opacity:1}.cv-chips{grid-template-columns:repeat(2,minmax(0,1fr))}.cv-chip[aria-checked=true]{border-color:var(--cv-ac)}.cv-hint{word-break:break-all}.cv-foot{display:flex;justify-content:flex-end}.cv-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.cv-banner{padding:7px 10px;background:var(--dsw-alias-interactive-bg-hover-danger);border:.5px solid color-mix(in srgb,var(--cv-e) 28%,transparent)}.cv-notice{padding:6px 10px}.cv-frame-wrap,.cv-tv{position:relative}.cv-frame{width:1px;min-width:100%;height:100%;border:0}.cv-scroll{padding:12px 14px calc(24px + var(--cv-sb));gap:12px}.cv-iterate{padding:8px 12px calc(8px + var(--cv-sb));border-top:var(--cv-b1)}.cv-textarea{flex:1 1 320px;min-height:280px;line-height:18px;resize:none;tab-size:2}.cv-empty{align-items:center;gap:10px;padding:48px 24px;text-align:center}.cv-empty h2{font-size:15px}.cv-empty p{max-width:360px}.cv-diag-meta{margin-bottom:3px}.cv-pre{line-height:17px;overflow-x:auto}.cv-dialog-head{gap:10px;padding:10px 14px}.cv-tv{--cv-c:var(--dsw-alias-label-caption);--cv-th:calc(24px + var(--dsh-content-font-delta,0px))}.cv-tv-sep{width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--cv-c)}.cv-tv-summary,.cv-tv-suffix{font-size:var(--dsh-content-font-size-secondary,13px);line-height:var(--cv-th)}.cv-tv-summary{flex:0 1 auto}.cv-tv-suffix{margin-left:4px}.cv-tv-diff{margin-left:6px}.cv-stat-add{color:var(--dsw-alias-file-diff-added-marker)}.cv-stat-del{color:var(--dsw-alias-file-diff-deleted-marker)}.cv-tv-io{grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;font:var(--dsw-font-markdown-code-block-small)}.cv-tv-io-sec{grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px}.cv-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box}.cv-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}.cv-tv-io-label{position:sticky;top:0;align-self:start;color:var(--cv-c)}.cv-toolcard-actions{position:absolute;top:0;right:0;height:var(--cv-th);padding-left:20px;background:linear-gradient(to right,transparent,var(--cv-bg) 18px);opacity:0;transition:opacity 100ms ease}.cv-toolcard-actions.is-acc{position:static;height:auto;padding-left:4px;background:none;opacity:1}.cv-tv-open{height:20px;corner-shape:round;font-family:inherit;line-height:16px}[data-dock-narrow] .cv-mode,[data-dock-tight] .cv-trigger-label{display:none}.cv-anchor-wrap[data-dock-narrow],[data-dock-narrow] .cv-anchor{flex:none}[data-dock-tight] .cv-trigger{gap:4px;padding:1px 5px}[data-dock-tight] .cv-open-panel{gap:2px;padding:1px 5px}@media (hover:hover){.cv-trigger:hover{background:var(--cv-h);color:var(--cv-l2)}:is(.cv-sw,.cv-chip,.cv-item,.cv-fallback-btn):hover:not(:disabled){background:var(--cv-h)}.cv-acts{opacity:0}.cv-item:hover .cv-acts,.cv-acts:focus-within,.cv-tv:hover>.cv-toolcard-actions{opacity:1}.cv-tv-open:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--cv-l1)}}@media (hover:none){.cv-toolcard-actions:not(.is-acc){position:static;align-self:flex-start;height:auto;margin:2px 0 2px 4px;padding-left:0;background:none;opacity:1}}@container (max-width:460px){.cv-ai-label,.cv-head-opt{display:none}.cv-tabs-bar{margin:8px 10px}.cv-tabs-bar [role=tab]{padding:0 6px;font-size:12.5px}}@media (max-width:600px){.cv-anchor-wrap,.cv-anchor{flex:none}.cv-trigger{min-height:26px;gap:4px;padding:1px 5px}.cv-open-panel{gap:2px;padding:1px 5px}.cv-trigger-label,.cv-mode{display:none}}.cv-trigger[data-compact]{padding:1px 4px}@media (pointer:coarse){.cv-textarea,.cv .cv-iterate-input,.cv input,.cv select{font-size:16px}.cv-icon.cv-icon{width:36px;height:36px}.cv-iter-btn.cv-iter-btn{height:36px}.cv-sw{min-height:36px}.cv-item-main{min-height:40px}.cv-trigger{min-height:30px}.cv-tv-open{min-height:28px;padding:0 10px}}@media (prefers-reduced-motion:reduce){.cv-toolcard-actions,.cv-trigger,.cv-chev{transition:none}}` },
    },
  }),
})
