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
        subtitle: 'Live sandboxed React, HTML, and SVG artifacts with reactive data binding',
        on: 'On',
        off: 'Off',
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
        reload: 'Reload',
        stateReset: 'State reset',
        refresh: 'Refresh',
        openFile: 'Open file',
        fullscreen: 'Fullscreen',
        exportHtml: 'Export',
        exported: 'Exported standalone artifact',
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
        resetState: 'Reset state',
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
        revisions: 'Revisions',
        noRevisions: 'No saved revisions yet.',
        revLabel: 'Rev {n}',
        activeCount: '{n} canvases',
        dockOpen: 'Open Canvas panel',
        unsaved: 'Unsaved edits',
        actionNotice: 'Copied to clipboard',
        dataPatched: 'Updated data file',
        sessionSent: 'Message sent to session',
        scheduleTriggered: 'Triggered scheduled task',
        iteratePlaceholder: 'What would you like to change?',
        insertedToChat: 'Inserted into chat draft',
        draftUnavailable: 'The chat draft cannot be edited right now.',
        iterateSend: 'Add to chat draft',
        openInCanvas: 'Open canvas',
        artifactBuilding: 'Writing artifact…',
        tvStopped: 'Stopped',
        tvInspect: 'Inspect',
        tvOutput: 'OUT',
        fixPrompt: 'Please fix the following errors in `{path}`:\n\n{errors}',
        iteratePrompt: 'Update the canvas `{path}` ({title}):\n{request}',
      },
      zh: {
        title: '画布',
        subtitle: '支持实时数据绑定的沙箱交互式 React / HTML / SVG 画布',
        on: '已开启',
        off: '已关闭',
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
        reload: '重新加载',
        stateReset: '状态已重置',
        refresh: '刷新',
        openFile: '打开文件',
        fullscreen: '全屏预览',
        exportHtml: '导出',
        exported: '已导出独立文件',
        close: '关闭',
        preview: '预览',
        source: '源码',
        history: '历史',
        inspect: '诊断与状态',
        save: '保存改动',
        saving: '保存中…',
        copy: '复制',
        delete: '删除',
        deleteTitle: '删除画布',
        confirmDelete: '确定从磁盘删除 {name}？',
        deleteWarning: '将从磁盘移除该文件。',
        restore: '恢复此版本',
        resetState: '重置状态',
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
        revisions: '修订记录',
        noRevisions: '暂无修订记录。',
        revLabel: '版本 {n}',
        activeCount: '{n} 个画布',
        dockOpen: '打开画布面板',
        unsaved: '有未保存改动',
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

    const SANDBOX_UTILITY_CSS = [
      'html,body{margin:0;padding:0;min-height:100%}*{box-sizing:border-box}',
      '.flex{display:flex}.inline-flex{display:inline-flex}.grid{display:grid}.block{display:block}.hidden{display:none}',
      '.flex-col{flex-direction:column}.flex-wrap{flex-wrap:wrap}.flex-1{flex:1 1 0%}.shrink-0{flex-shrink:0}',
      '.items-center{align-items:center}.items-start{align-items:flex-start}.items-end{align-items:flex-end}',
      '.justify-between{justify-content:space-between}.justify-center{justify-content:center}.justify-end{justify-content:flex-end}',
      '.grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.grid-cols-4{grid-template-columns:repeat(4,minmax(0,1fr))}',
      '.gap-1{gap:4px}.gap-2{gap:8px}.gap-3{gap:12px}.gap-4{gap:16px}.gap-6{gap:24px}',
      '.p-1{padding:4px}.p-2{padding:8px}.p-3{padding:12px}.p-4{padding:16px}.p-6{padding:24px}',
      '.px-2{padding-left:8px;padding-right:8px}.px-3{padding-left:12px;padding-right:12px}.px-4{padding-left:16px;padding-right:16px}',
      '.py-1{padding-top:4px;padding-bottom:4px}.py-2{padding-top:8px;padding-bottom:8px}.py-3{padding-top:12px;padding-bottom:12px}',
      '.m-0{margin:0}.mt-2{margin-top:8px}.mt-4{margin-top:16px}.mb-2{margin-bottom:8px}.mb-4{margin-bottom:16px}',
      '.w-full{width:100%}.h-full{height:100%}.min-w-0{min-width:0}',
      '.rounded{border-radius:6px}.rounded-md{border-radius:8px}.rounded-lg{border-radius:12px}.rounded-full{border-radius:999px}',
      '.border{border:1px solid var(--cv-border,rgba(128,128,128,.2))}',
      '.bg-surface{background:var(--cv-surface,rgba(128,128,128,.08))}.bg-elevated{background:var(--cv-elevated,rgba(128,128,128,.12))}',
      '.text-xs{font-size:11px;line-height:16px}.text-sm{font-size:12.5px;line-height:18px}.text-base{font-size:13.5px;line-height:20px}.text-lg{font-size:16px;line-height:24px}.text-xl{font-size:20px;line-height:28px}',
      '.text-muted{color:var(--cv-text-secondary,inherit)}.font-medium{font-weight:500}.font-semibold{font-weight:600}.font-bold{font-weight:700}',
      '.font-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace}',
      '.truncate{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.overflow-auto{overflow:auto}.space-y-2>*+*{margin-top:8px}.space-y-3>*+*{margin-top:12px}.space-y-4>*+*{margin-top:16px}',
    ].join('')



    function CanvasIcon({ size = 14, className }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className,
      },
      h('rect', { x: 2, y: 2.25, width: 12, height: 11.5, rx: 2 }),
      h('path', { d: 'M2 5.75h12' }),
      h('path', { d: 'M6.25 5.75v8' }),
      h('path', { d: 'M8.75 8.75h2.75' }),
      h('path', { d: 'M8.75 11.25h1.75' }))
    }

    const DIR = '.dsh/canvases'
    const EXT = { react: '.canvas.tsx', html: '.canvas.html', svg: '.canvas.svg' }
    const KIND = { react: 'TSX', html: 'HTML', svg: 'SVG' }
    const TEMPLATES = [
      { id: 'starter', kind: 'react', slug: 'overview', key: 'tplStarter' },
      { id: 'repo-radar', kind: 'react', slug: 'repo-radar', key: 'tplRadar' },
      { id: 'html-prototype', kind: 'html', slug: 'prototype', key: 'tplHtml' },
      { id: 'svg-starter', kind: 'svg', slug: 'diagram', key: 'tplSvg' },
    ]
    const EXT_RE = /\.canvas\.(?:tsx|html|svg)$/i
    const stripExt = name => String(name ?? '').trim().replace(EXT_RE, '')
    const slugify = name => stripExt(name).replace(/\.(?:tsx|html|svg)$/i, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 64)
    const kindLabel = c => KIND[c.kind] ?? KIND.react
    const extOf = c => String(c.name).match(EXT_RE)?.[0] ?? EXT[c.kind] ?? EXT.react
    const relOf = c => String(c.relativePath ?? '').replace(/\\/g, '/').toLowerCase()
    const isTaken = (canvases, rel) => canvases.some(c => relOf(c) === rel.toLowerCase())
    function pickAvailableName(base, kind, canvases) {
      for (let i = 1; ; i++) {
        const slug = i > 1 ? `${base}-${i}` : base
        if (!isTaken(canvases, `${DIR}/${slug}${EXT[kind] ?? EXT.react}`)) return slug
      }
    }
    const pickName = (tp, canvases) => pickAvailableName(tp.slug, tp.kind, canvases)
    const ic = (name, fallback) => {
      const C = primitives?.[`Icon${name}OutlineRegular`]
      return C ? h(C, { size: 14, 'aria-hidden': 'true' }) : h('span', { 'aria-hidden': 'true' }, fallback)
    }
    const withTip = (label, el, opts) => {
      const TooltipComp = primitives?.Tooltip
      if (TooltipComp && label && React.isValidElement(el)) {
        return h(TooltipComp, { label, side: opts?.side ?? 'bottom', disabled: Boolean(opts?.disabled), portal: true }, el)
      }
      return el
    }

    const encode = s => encodeURIComponent(s)
    const fileAddress = (sessionId, path) => `dsh-resource://file/session/${encode(sessionId)}/${path.replace(/\\/g, '/').split('/').map(encode).join('/')}`

    function resolveTargetPath(cwd, target) {
      if (typeof target !== 'string' || !target.trim()) return ''
      const clean = target.trim()
      if (clean.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(clean)) return clean
      if (!cwd) return clean
      return `${cwd.replace(/\/+$/, '')}/${clean.replace(/^\/+/, '')}`
    }

    function readHostTheme(scheme) {
      const overrides = {}
      if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
        const cs = getComputedStyle(document.body)
        for (const [k, v] of [
          ['bgEditor', 'bg-base'],
          ['bgChrome', 'bg-layer-1'],
          ['bgElevated', 'bg-layer-2'],
          ['mask', 'bg-mask-1'],
          ['thumb', 'switch-thumb'],
          ['textPrimary', 'label-primary'],
          ['textSecondary', 'label-secondary'],
          ['textTertiary', 'label-tertiary'],
          ['accentPrimary', 'state-business-primary'],
          ['accentControl', 'button-primary-fill'],
          ['textOnAccent', 'label-primary-foreground'],
          ['textQuaternary', 'label-tertiary'],
          ['textLink', 'link'],
          ['fillPrimary', 'interactive-bg-active'],
          ['fillSecondary', 'interactive-bg-hover'],
          ['fillTertiary', 'card-fill'],
          ['fillQuaternary', 'card-tile-fill'],
          ['strokePrimary', 'border-l3'],
          ['strokeSecondary', 'border-l2'],
          ['strokeTertiary', 'border-l1'],
          ['chartBlue', 'chart-messages'],
          ['chartViolet', 'chart-tools'],
          ['chartNeutral', 'chart-system'],
          ['info', 'state-business-primary'],
          ['diffAddedBg', 'code-diff-added'],
          ['diffRemovedBg', 'code-diff-deleted'],
          ['diffAddedText', 'file-diff-added-marker'],
          ['diffRemovedText', 'file-diff-deleted-marker'],
          ['success', 'state-success-primary'],
          ['warn', 'state-warn-label'],
          ['error', 'state-error-primary'],
        ]) {
          const val = cs.getPropertyValue(`--dsw-alias-${v}`).trim()
          if (val) overrides[k] = val
        }
      }
      return { kind: (scheme?.colorScheme ?? scheme) === 'light' ? 'light' : 'dark', overrides }
    }

    function sandboxBootstrap() {
      const nonce = document.currentScript.nonce
      let activeScript = null
      let activeKind = 'react'
      let activePort = null

      function applySimpleTheme(theme) {
        if (!theme || typeof theme !== 'object') return
        const isLight = theme.kind === 'light'
        const o = theme.overrides || {}
        const r = document.documentElement.style
        r.colorScheme = isLight ? 'light' : 'dark'
        r.setProperty('--cv-bg', o.bgEditor || (isLight ? '#ffffff' : '#111318'))
        r.setProperty('--cv-surface', o.bgChrome || (isLight ? '#f6f7f9' : '#171a21'))
        r.setProperty('--cv-elevated', o.bgElevated || (isLight ? '#ffffff' : '#1e222b'))
        r.setProperty('--cv-border', o.strokeSecondary || (isLight ? 'rgba(17,24,39,0.12)' : 'rgba(255,255,255,0.12)'))
        r.setProperty('--cv-text', o.textPrimary || (isLight ? '#111827' : '#eceff4'))
        r.setProperty('--cv-text-secondary', o.textSecondary || (isLight ? '#4b5563' : '#b2bac9'))
        r.setProperty('--cv-accent', o.accentPrimary || (isLight ? '#2563eb' : '#4f8ff7'))
      }

      function runReactCode(code, revisionKey) {
        if (activeScript) activeScript.remove()
        const script = document.createElement('script')
        script.nonce = nonce
        script.textContent = `window.__DSH_CANVAS_RUNTIME__.mountCanvas(function(require, module, exports, React) {\n${code}\n}, ${JSON.stringify(revisionKey)});`
        activeScript = script
        document.body.append(script)
      }

      function runHtmlArtifact(htmlSource, theme) {
        applySimpleTheme(theme)
        const doc = new DOMParser().parseFromString(htmlSource, 'text/html')
        const root = document.getElementById('dsh-canvas-root')
        root.innerHTML = ''
        for (const el of document.head.querySelectorAll('[data-cv-html-style]')) el.remove()
        for (const styleEl of doc.querySelectorAll('style')) {
          const clone = document.createElement('style')
          clone.setAttribute('data-cv-html-style', '1')
          clone.textContent = styleEl.textContent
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
        for (const inlineCode of scripts) {
          const s = document.createElement('script')
          s.nonce = nonce
          s.textContent = inlineCode
          root.append(s)
        }
        activePort?.postMessage({ type: 'runtime/ready' }, [])
      }

      function runSvgArtifact(svgSource, theme) {
        applySimpleTheme(theme)
        const root = document.getElementById('dsh-canvas-root')
        root.innerHTML = ''
        const wrap = document.createElement('div')
        wrap.style.cssText = 'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--cv-bg);overflow:auto;'
        wrap.innerHTML = svgSource
        const svg = wrap.querySelector('svg')
        if (svg) svg.style.maxWidth = '100%'
        root.append(wrap)
        activePort?.postMessage({ type: 'runtime/ready' }, [])
      }

      window.addEventListener('error', event => {
        if (window.__DSH_CANVAS_RUNTIME__) {
          window.__DSH_CANVAS_RUNTIME__.reportError(event.message || 'Unhandled canvas error')
        } else if (activePort) {
          activePort.postMessage({ type: 'runtime/error', message: event.message || 'Unhandled artifact error', stack: '' }, [])
        }
      })
      window.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229 && !document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) {
          activePort?.postMessage({ type: 'runtime/escape' }, [])
        }
      })
      window.addEventListener('unhandledrejection', event => {
        const msg = String(event.reason?.message ?? event.reason ?? 'Unhandled promise rejection')
        if (window.__DSH_CANVAS_RUNTIME__) window.__DSH_CANVAS_RUNTIME__.reportError(msg)
        else activePort?.postMessage({ type: 'runtime/error', message: msg, stack: '' }, [])
      })
      window.addEventListener('message', function receive(event) {
        if (event.source !== window.parent || !event.ports[0]) return
        window.removeEventListener('message', receive)
        const port = event.ports[0]
        activePort = port
        const { runtime, theme, state, stateVersion, data, code, kind, revisionKey } = event.data
        activeKind = kind || 'react'
        try {
          if (activeKind === 'html') {
            runHtmlArtifact(code, theme)
          } else if (activeKind === 'svg') {
            runSvgArtifact(code, theme)
          } else {
            const rtScript = document.createElement('script')
            rtScript.nonce = nonce
            rtScript.textContent = runtime
            document.head.append(rtScript)
            window.__DSH_CANVAS_RUNTIME__.init(port, theme, state, data, stateVersion)
            if (typeof code === 'string') runReactCode(code, revisionKey)
          }
        } catch (err) {
          port.postMessage({ type: 'runtime/error', message: String(err?.message ?? err), stack: '' })
        }
        port.addEventListener('message', ({ data: msg }) => {
          if (!msg || typeof msg !== 'object') return
          if (msg.type === 'host/theme') {
            if (activeKind === 'react') window.__DSH_CANVAS_RUNTIME__?.setTheme(msg.theme)
            else applySimpleTheme(msg.theme)
          } else if (msg.type === 'host/state') {
            window.__DSH_CANVAS_RUNTIME__?.patchState(msg.changes, msg.removed, msg.version)
          } else if (msg.type === 'host/ack') {
            window.__DSH_CANVAS_RUNTIME__?.acknowledgeState(msg.id, msg.version)
          } else if (msg.type === 'host/data') {
            window.__DSH_CANVAS_RUNTIME__?.replaceData(msg.data)
          } else if (msg.type === 'host/code') {
            if (activeKind === 'html') runHtmlArtifact(msg.code, msg.theme)
            else if (activeKind === 'svg') runSvgArtifact(msg.code, msg.theme)
            else runReactCode(msg.code, msg.revisionKey)
          }
        })
        port.start()
      })
    }

    function buildSrcDoc(nonce) {
      const policy = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`
      return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${SANDBOX_UTILITY_CSS}</style></head><body><div id="dsh-canvas-root"></div><script nonce="${nonce}">(${sandboxBootstrap.toString()})();</script></body></html>`
    }

    function triggerDownload(filename, content, mime) {
      const blob = new Blob([content], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    function buildStandaloneExport(canvas, runtime, theme, liveData) {
      if (canvas.kind === 'html' || canvas.kind === 'svg') return canvas.source
      const payload = JSON.stringify({
        theme,
        state: canvas.state ?? {},
        data: liveData ?? { files: {}, globs: {}, host: {} },
        code: canvas.compiled ?? '',
      }).replace(/</g, '\\u003c')
      const safeRuntime = String(runtime ?? '').replace(/<\/script/gi, '<\\/script')
      return `<!doctype html><html><head><meta charset="utf-8"><title>${canvas.title}</title><style>${SANDBOX_UTILITY_CSS}</style></head><body><div id="dsh-canvas-root"></div><script>${safeRuntime}</script><script>(function(){var p=${payload};var noopPort={localOnly:true,postMessage:function(){}};window.__DSH_CANVAS_RUNTIME__.init(noopPort,p.theme,p.state,p.data);var fn=new Function('require','module','exports','React',p.code);window.__DSH_CANVAS_RUNTIME__.mountCanvas(fn,'export');})();</script></body></html>`
    }

    let runtimePromise = null
    const loadRuntime = () => {
      if (!runtimePromise) runtimePromise = require.async('./client.runtime.js')
      return runtimePromise
    }

    async function readJsonResponse(response) {
      let data = null
      try { data = await response.json() } catch {}
      if (!response.ok) throw new Error(data?.message ?? `HTTP ${response.status}`)
      if (!data || typeof data !== 'object') throw new Error(`HTTP ${response.status}`)
      return data
    }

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
          const res = await fetch('/canvas/op', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              sessionId,
              ...(cwd ? { cwd } : {}),
              ...payload,
            }),
          })
          const data = await readJsonResponse(res)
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

        function SandboxFrame({ canvas, scheme, dataTick, visible, queryData, onSetState, onAction, onRuntimeError, onLiveData, onEscape, t }) {
          const hostRef = React.useRef(null)
          const portRef = React.useRef(null)
          const sentRef = React.useRef(null)
          const readyRef = React.useRef(false)
          const subsRef = React.useRef(null)
          const requestRef = React.useRef(0)
          const [loading, setLoading] = React.useState(true)
          const callbacksRef = React.useRef(null)
          callbacksRef.current = { onSetState, onAction, onRuntimeError, queryData, onLiveData, onEscape }

          const { compiled, path, state, stateVersion, previewRevision } = canvas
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
            const persist = onSetState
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
              frame.title = canvas.title
              frame.srcdoc = buildSrcDoc(nonce)
              const channel = new MessageChannel()
              port1 = channel.port1
              portRef.current = port1

              port1.addEventListener('message', ({ data }) => {
                if (!data || typeof data !== 'object') return
                if (data.type === 'state/closed') return closePort()
                if (data.type === 'state/set') {
                  writes = writes.then(() => persist(data.changes)).then(result => {
                    if (!canceled) port1.postMessage({ type: 'host/ack', id: data.id, version: result.stateVersion })
                  }).catch(err => {
                    if (canceled) return
                    port1.postMessage({ type: 'host/ack', id: data.id, version: 0 })
                    callbacksRef.current.onRuntimeError(err.message)
                  })
                  return
                }
                if (canceled || latestRef.current.path !== path) return
                if (data.type === 'runtime/ready') {
                  readyRef.current = true
                  setLoading(false)
                  callbacksRef.current.onRuntimeError('')
                  syncFrame()
                } else if (data.type === 'runtime/error') {
                  readyRef.current = true
                  setLoading(false)
                  callbacksRef.current.onRuntimeError(data.message || 'Canvas runtime error')
                  syncFrame()
                } else if (data.type === 'runtime/escape') {
                  callbacksRef.current.onEscape?.()
                } else if (data.type === 'action') {
                  callbacksRef.current.onAction(data.action)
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
                    code: next.compiled, revisionKey: next.revisionKey,
                  }, '*', [channel.port2])
                  sentRef.current = next
                  initialized = true
                } catch (err) {
                  setLoading(false)
                  callbacksRef.current.onRuntimeError(err.message)
                }
              }, { once: true })
              hostRef.current.replaceChildren(frame)
            }).catch(err => {
              if (canceled) return
              setLoading(false)
              callbacksRef.current.onRuntimeError(err.message)
            })

            return () => {
              canceled = true
              readyRef.current = false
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

          if (compiled == null) return h('div', { className: 'cv-empty' }, h('p', null, t('compileBlocked')))
          return h('div', { className: 'cv-frame-wrap' },
            loading && h('div', { className: 'cv-notice', role: 'status' }, t('loadingRuntime')),
            h('div', { ref: hostRef, className: 'cv-frame-wrap' }))
        }

        function FullscreenDialog({ canvas, scheme, dataTick, visible, queryData, onSetState, onAction, onRuntimeError, onLiveData, onExport, onFix, onClose, t }) {
          const dialogRef = React.useRef(null)
          const backdropPress = React.useRef(false)
          const ButtonComp = primitives?.Button
          React.useEffect(() => {
            const el = dialogRef.current
            el.showModal()
            return () => { if (el.open) el.close() }
          }, [])
          const dlgBtn = (label, icon, variant, onClick) => (ButtonComp
            ? h(ButtonComp, { variant, size: 'sm', icon, onClick }, label)
            : h('button', { type: 'button', onClick }, icon, label))
          return h('dialog', {
            ref: dialogRef,
            className: 'cv cv-dialog',
            'aria-label': canvas.title,
            onClose: e => { if (!e.currentTarget.open) onClose() },
            onPointerDown: e => { backdropPress.current = e.target === e.currentTarget },
            onClick: e => {
              if (backdropPress.current && e.target === e.currentTarget) e.currentTarget.close()
              backdropPress.current = false
            },
          },
          h('header', { className: 'cv-dialog-head' },
            h('div', { className: 'cv-row' },
              h('strong', { className: 'cv-ellipsis' }, canvas.title),
              h('span', { className: 'cv-pill', 'data-tone': 'neutral' }, (canvas.kind || 'react').toUpperCase())),
            h('div', { className: 'cv-row' },
              onFix && dlgBtn(t('askFix'), undefined, 'primary', () => { dialogRef.current?.close(); onFix() }),
              onExport && dlgBtn(t('exportHtml'), ic('Download', '↓'), 'outline', onExport),
              dlgBtn(t('close'), ic('Close', '×'), 'ghost', () => dialogRef.current?.close()))),
          h('div', { className: 'cv-body' },
            h(SandboxFrame, { canvas, scheme, dataTick, visible, queryData, onSetState, onAction, onRuntimeError, onLiveData, onEscape: () => dialogRef.current?.close(), t })))
        }

        function ComposerTrigger({ sessionId, useSessions }) {
          const t = useLocale()
          const cwd = useSessions ? (useSessions(s => s.byId?.[sessionId]?.cwd ?? '') ?? '') : ''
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
          if (!store) return null
          const toggle = async () => {
            setBusy(true)
            setError('')
            try { await store.op({ action: 'toggle', enabled: !enabled }) }
            catch (err) { setError(err.message) }
            finally { setBusy(false) }
          }
          const tip = t(enabled ? 'disableSession' : 'enableSession')
          const panelLabel = count ? `${t('dockOpen')} · ${t('activeCount', { n: count })}` : t('dockOpen')
          return h('span', { className: 'cv-anchor', 'data-canvas': '' },
            withTip(tip, h('button', {
              type: 'button', className: 'cv-trigger', 'aria-label': t('aiHint'), 'aria-pressed': Boolean(enabled),
              title: primitives?.Tooltip ? undefined : tip, disabled: busy || enabled === null, onClick: toggle,
            }, h(CanvasIcon, { size: 14 }), t('title'), h('span', { className: 'cv-mode' }, t(enabled ? 'on' : 'off'))), { side: 'top' }),
            withTip(panelLabel, h('button', {
              type: 'button', className: 'cv-trigger cv-open-panel', 'aria-label': panelLabel,
              title: primitives?.Tooltip ? undefined : panelLabel, onClick: () => openSidebar(),
            }, count > 0 ? count : null, ic('ChevronRight', '›')), { side: 'top' }),
            error && h('span', { className: 'cv-err', role: 'alert' }, error))
        }

        function TabTitle() {
          const t = useLocale()
          return h(React.Fragment, null, h(CanvasIcon, { size: 15, className: 'cv-tab-icon' }), t('title'))
        }

        function CanvasToolCard({ phase, block, inspect, useDisclosure }) {
          const t = useLocale()
          const [localExpanded, setLocalExpanded] = React.useState(false)
          const disclosure = typeof useDisclosure === 'function' ? useDisclosure() : null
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

          const openCard = event => {
            event?.stopPropagation?.()
            openSidebar(payload?.path ? { path: payload.path } : undefined)
          }

          const DisclosureRow = primitives?.DisclosureRow
          const TextShimmer = primitives?.TextShimmer
          const InspectButton = primitives?.InspectButton
          const shimmer = (content, props) => (TextShimmer ? h(TextShimmer, props ?? null, content) : h('span', props ?? null, content))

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
              onToggle: toggle,
              collapsedContent: state === 'preparing' ? null : h(React.Fragment, null,
                summary ? h(React.Fragment, null,
                  h('span', { className: 'cv-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                  h('span', { className: `cv-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}` },
                    shimmer(summary))) : null,
                suffix ? shimmer(`· ${suffix}`, { className: 'cv-tv-suffix' }) : null),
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
            !running && h('div', { className: 'cv-toolcard-actions' },
              h('button', { type: 'button', className: 'cv-tv-open', onClick: openCard }, t('openInCanvas'))))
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
          const [notice, setNotice] = React.useState('')
          const [selectedRev, setSelectedRev] = React.useState(null)
          const [fullscreen, setFullscreen] = React.useState(false)
          const [managing, setManaging] = React.useState(false)
          const [batchMode, setBatchMode] = React.useState(false)
          const [selected, setSelected] = React.useState(() => new Set())
          const [query, setQuery] = React.useState('')
          const [menuOpen, setMenuOpen] = React.useState(false)
          const [dialog, setDialog] = React.useState(null)
          const [undo, setUndo] = React.useState(null)
          const [iterateText, setIterateText] = React.useState('')
          const liveDataRef = React.useRef(null)
          const seenRef = React.useRef({ path: '', source: '' })
          const moreBtnRef = React.useRef(null)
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
          const flash = setNotice
          const guard = fn => { if (dirty) setDialog({ type: 'discard', onConfirm: fn }); else fn() }
          const ago = ms => {
            const s = (Date.now() - Number(ms)) / 1000
            if (!ms || !(s >= 0)) return ''
            return s < 60 ? t('justNow') : s < 3600 ? `${s / 60 | 0}m` : s < 86400 ? `${s / 3600 | 0}h` : `${s / 86400 | 0}d`
          }

          React.useEffect(() => {
            if (!notice) return undefined
            const id = setTimeout(() => setNotice(''), 2600)
            return () => clearTimeout(id)
          }, [notice])

          React.useEffect(() => {
            if (!undo) return undefined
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

          const select = path => {
            setRuntimeErr('')
            op({ action: 'select', path }).catch(err => flash(err.message))
          }
          const switchTo = path => {
            if (!path) return
            if (path === active?.path) {
              setManaging(false)
              return
            }
            guard(() => {
              setManaging(false)
              select(path)
            })
          }

          React.useEffect(() => {
            const navigation = tab?.navigation
            if (!visible || !navigation || handledNavigation.current === navigation.revision) return
            handledNavigation.current = navigation.revision
            switchTo(navigation.params?.path)
          }, [visible, tab?.navigation?.revision])

          React.useEffect(() => {
            const seen = seenRef.current
            seenRef.current = { path: active?.path ?? '', source: active?.source ?? '' }
            if (!active) {
              setDraft('')
              setDirty(false)
              setDiskChanged(false)
              setSelectedRev(null)
              setRuntimeErr('')
              return
            }
            setSelectedRev(active.revision)
            if (seen.path !== active.path) {
              setDraft(active.source)
              setDirty(false)
              setDiskChanged(false)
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
          const openCreate = () => guard(() => setDialog({ type: 'create', templateId: TEMPLATES[0].id, name: pickName(TEMPLATES[0], canvases), touched: false }))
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
            setUndo({ items })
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

          const handleRestore = revNumber => guard(() => run(async () => {
            await op({ action: 'restore', path: active.path, revision: revNumber })
            setDirty(false)
            setView('preview')
          }))

          const handleResetState = () => run(() => op({ action: 'resetState', path: active.path }), t('stateReset'))

          const handleExport = async () => {
            if (!active) return
            try {
              const runtime = active.kind === 'react' ? await loadRuntime() : ''
              const content = buildStandaloneExport(active, runtime, readHostTheme(scheme), liveDataRef.current)
              const ext = active.kind === 'svg' ? 'svg' : 'html'
              triggerDownload(
                `${stripExt(active.name)}.${ext}`,
                content,
                active.kind === 'svg' ? 'image/svg+xml;charset=utf-8' : 'text/html;charset=utf-8',
              )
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

          const handleAction = async action => {
            if (!action || typeof action !== 'object') return
            try {
              if (action.type === 'openFile' && typeof action.path === 'string') {
                const resolved = resolveTargetPath(snapshot.cwd || cwd, action.path)
                if (resolved) ctx.sidebarRight.openResource(fileAddress(sessionId, resolved))
              } else if (action.type === 'askInChat' && typeof action.prompt === 'string') {
                if (inputActions) insertPrompt(action.prompt)
                else void copyToClipboard(action.prompt).then(ok => { if (ok) flash(t('actionNotice')) })
              } else if (action.type === 'copyText' && typeof action.text === 'string') {
                if (await copyToClipboard(action.text)) flash(t('actionNotice'))
              } else if (action.type === 'patchData' && typeof action.uri === 'string') {
                await op({ action: 'patchData', ...action })
                flash(t('dataPatched'))
              } else if (action.type === 'sendToSession' && typeof action.sessionId === 'string' && typeof action.prompt === 'string') {
                await op({ action: 'sendToSession', targetSessionId: action.sessionId, prompt: action.prompt, mode: action.mode })
                flash(t('sessionSent'))
              } else if (action.type === 'triggerSchedule' && typeof action.taskId === 'string') {
                await op({ action: 'triggerSchedule', taskId: action.taskId })
                flash(t('scheduleTriggered'))
              } else if (action.type === 'openCanvas' && typeof action.path === 'string') {
                switchTo(action.path)
              }
            } catch (err) {
              flash(err.message)
            }
          }

          const handleSetState = changes => op({ action: 'setState', cwd: snapshot.cwd, path: active.path, changes })

          const effectiveCwd = snapshot.cwd || cwd
          const revRow = active?.revisions?.find(r => r.revision === selectedRev) ?? active?.revisions?.[active.revisions.length - 1] ?? null
          const hasErrors = Boolean(active && (active.errorCount > 0 || runtimeErr))
          const warningCount = active?.diagnostics.filter(d => d.severity === 'warning').length ?? 0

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
            t,
          }
          const ModalComp = primitives?.Modal
          const InputComp = primitives?.Input
          const ButtonComp = primitives?.Button
          const MenuComp = primitives?.Menu
          const Switch = primitives?.Switch
          const SegmentedTabsComp = primitives?.SegmentedTabs
          const CheckboxComp = primitives?.Checkbox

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
            const btnClass = [danger && 'cv-btn-danger', className].filter(Boolean).join(' ') || undefined
            return ButtonComp
              ? h(ButtonComp, { variant: resolvedVariant, size: 'sm', icon, className: btnClass, onClick, ...rest }, label)
              : h('button', { type: rest.type ?? 'button', className: btnClass, onClick, ...rest }, icon, label)
          }
          const field = (props, icon) => (InputComp ? h(InputComp, { icon, ...props }) : h('input', props))
          const btn = (label, onClick, tone, disabled) => h(ButtonComp ?? 'button', {
            ...(ButtonComp ? { variant: tone ? 'primary' : 'ghost', size: 'sm' } : { type: 'button' }),
            className: tone === 'danger' ? 'cv-danger-fill' : undefined,
            disabled: busy || disabled,
            onClick,
          }, label)

          const menuActions = {
            manage: () => setManaging(true),
            refresh: () => run(() => op({ action: 'refresh' })),
            rename: () => openRename(active),
            duplicate: () => duplicate(active),
            open: () => handleAction({ type: 'openFile', path: active.path }),
            export: handleExport,
            delete: () => askDelete([active]),
          }
          const menuItems = [
            n > 0 && { id: 'manage', label: t('manageAll', { n }), icon: ic('Layers', '') },
            { id: 'refresh', label: t('refresh'), icon: ic('Refresh', '') },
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
            ref: moreBtnRef,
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
              ? h('span', { className: 'cv-err-dot', title: t('tsErrors', { n: active.errorCount }) })
              : h('span', { className: 'cv-pill', 'data-tone': 'neutral' }, kindLabel(active))),
            n > 1 && h('span', { className: 'cv-count' }, n),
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
                  'aria-checked': snapshot.enabled,
                  'aria-label': t('aiHint'),
                  title: t('aiHint'),
                  disabled: busy || !sessionId,
                  onClick: handleToggle,
                }, t(snapshot.enabled ? 'on' : 'off')),
              effectiveCwd && iconBtn(t('newTitle'), ic('Plus', '+'), openCreate, { disabled: busy }),
              active?.compiled && !showManager && iconBtn(t('fullscreen'), ic('Fullscreen', '⤢'), () => setFullscreen(true)),
              effectiveCwd && moreBtn,
              effectiveCwd && MenuComp && h(MenuComp, {
                open: menuOpen,
                anchorRef: moreBtnRef,
                items: menuItems,
                side: 'bottom',
                align: 'end',
                portal: true,
                compact: true,
                onSelect: onMenu,
                onClose: closeMenu,
              })))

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
                        label: h('span', { className: 'cv-sr-only' }, c.title),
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
                      h('span', { className: 'cv-ellipsis' }, c.title),
                      h('span', { className: 'cv-meta' },
                        h('span', { className: 'cv-ellipsis' }, c.relativePath),
                        h('span', null, kindLabel(c)),
                        c.errorCount > 0 && h('span', { className: 'cv-err' }, t('tsErrors', { n: c.errorCount })),
                        h('span', null, t('revLabel', { n: c.revision })),
                        h('span', null, ago(c.mtimeMs))))),
                    !batchMode && h('span', { className: 'cv-acts' },
                      iconBtn(t('rename'), ic('Edit', '✎'), () => openRename(c), { disabled: busy, side: 'top' }),
                      iconBtn(t('duplicate'), ic('Copy', '⧉'), () => duplicate(c), { disabled: busy, side: 'top' }),
                      iconBtn(t('delete'), ic('Trash', '×'), () => askDelete([c]), { disabled: busy, 'data-danger': true, side: 'top' })))
                })))
          }

          const renderModals = () => {
            if (!dialog) return null
            const close = () => { if (!busy) setDialog(null) }
            const cancel = btn(t('cancel'), close)
            const nameField = (value, onChange) => field({
              value,
              'aria-label': t('nameLabel'),
              'data-modal-autofocus': true,
              disabled: busy,
              onChange: e => onChange(e.target.value),
            })
            const form = (submit, ...children) => h('form', { className: 'cv cv-form', onSubmit: e => { e.preventDefault(); submit() } }, ...children)
            let title = t('discardTitle')
            let body = h('div', { className: 'cv cv-form' }, h('p', { className: 'cv-muted' }, t('discardBody')))
            let action = btn(t('discardGo'), () => {
              const next = dialog.onConfirm
              discardEdits()
              setDialog(null)
              next?.()
            }, 'danger')
            if (dialog.type === 'create') {
              const tp = TEMPLATES.find(x => x.id === dialog.templateId) ?? TEMPLATES[0]
              const slug = slugify(dialog.name)
              const target = `${DIR}/${slug}${EXT[tp.kind]}`
              const clash = Boolean(slug) && isTaken(canvases, target)
              const ok = Boolean(slug) && !clash
              const submit = () => {
                if (ok) run(async () => {
                  await op({ action: 'create', name: slug, template: tp.id, kind: tp.kind })
                  setView('preview')
                  setManaging(false)
                  setDialog(null)
                })
              }
              title = t('newTitle')
              body = form(submit,
                h('div', { className: 'cv-chips', role: 'radiogroup', 'aria-label': t('format') }, TEMPLATES.map(x => h('button', {
                  key: x.id,
                  type: 'button',
                  role: 'radio',
                  className: 'cv-chip',
                  'aria-checked': x.id === tp.id,
                  onClick: () => setDialog({ ...dialog, templateId: x.id, name: dialog.touched ? dialog.name : pickName(x, canvases) }),
                }, h('strong', null, t(x.key)), h('span', null, KIND[x.kind])))),
                nameField(dialog.name, name => setDialog({ ...dialog, name, touched: true })),
                h('code', { className: 'cv-hint' }, `${DIR}/${slug || '…'}${EXT[tp.kind]}`),
                clash && h('p', { className: 'cv-warn', role: 'alert' }, t('nameTaken')))
              action = btn(t('create'), submit, 'primary', !ok)
            } else if (dialog.type === 'rename') {
              const c = dialog.target
              const ext = extOf(c)
              const slug = slugify(dialog.name)
              const rel = relOf(c)
              const next = `${rel.slice(0, rel.length - String(c.name).length)}${slug}${ext}`
              const clash = Boolean(slug) && next.toLowerCase() !== rel && isTaken(canvases, next)
              const ok = Boolean(slug) && !clash && `${slug}${ext}` !== c.name
              const submit = () => {
                if (ok) run(async () => {
                  await op({ action: 'rename', path: c.path, name: slug })
                  setDialog(null)
                }, t('renamed'))
              }
              title = t('rename')
              body = form(submit,
                nameField(dialog.name, name => setDialog({ ...dialog, name })),
                h('code', { className: 'cv-hint' }, `${slug || '…'}${ext}`),
                clash && h('p', { className: 'cv-warn', role: 'alert' }, t('nameTaken')))
              action = btn(t('rename'), submit, 'primary', !ok)
            } else if (dialog.type === 'delete') {
              const list = dialog.targets
              title = t('deleteTitle')
              body = h('div', { className: 'cv cv-form' },
                h('p', null, list.length === 1 ? t('confirmDelete', { name: list[0].name }) : t('confirmDeleteN', { n: list.length })),
                h('ul', { className: 'cv-hint' },
                  list.slice(0, 5).map(c => h('li', { key: c.path, className: 'cv-ellipsis' }, c.relativePath)),
                  list.length > 5 && h('li', null, t('moreN', { n: list.length - 5 }))),
                h('p', { className: 'cv-muted' }, t('deleteWarning')))
              action = btn(t('delete'), () => doDelete(list), 'danger')
            }
            const footer = h('div', { className: 'cv cv-foot' }, cancel, action)
            return h(ModalComp, { open: true, title, closeLabel: t('close'), tone: dialog.type === 'delete' || dialog.type === 'discard' ? 'warning' : undefined, onClose: close, footer }, body)
          }

          const renderBody = () => {
            const tabsPrefix = `cv-tab-${sessionId || 'panel'}`
            const tabItems = VIEWS.map(name => ({
              id: `${tabsPrefix}-${name}`,
              panelId: `${tabsPrefix}-${name}-panel`,
              value: name,
              label: name === 'inspect' && (hasErrors || warningCount) ? `${t(name)} (${active.diagnostics.length + (runtimeErr ? 1 : 0)})` : t(name),
            }))
            return h(React.Fragment, null,
              h(SegmentedTabsComp, {
                size: 'sm',
                className: 'cv-tabs-bar',
                label: t('title'),
                value: view,
                onChange: setView,
                items: tabItems,
              }),

              hasErrors && h('div', { className: 'cv-banner', role: 'alert' },
                h('span', { className: 'cv-ellipsis' }, runtimeErr ? `${t('runtimeError')}: ${runtimeErr}` : t('tsErrors', { n: active.errorCount }),
                  !runtimeErr && !active.ok && active.compiled != null && ` · ${t('lastPreview', { n: active.previewRevision })}`),
                inputActions && textBtn(t('askFix'), handleAskFix)),
              !hasErrors && warningCount > 0 && h('div', { className: 'cv-notice', role: 'status' }, t('typeWarnings', { n: warningCount })),

              h('div', {
                id: `${tabsPrefix}-${view}-panel`,
                role: 'tabpanel',
                'aria-labelledby': `${tabsPrefix}-${view}`,
                className: 'cv-body',
              },
              h('div', { style: { display: view === 'preview' ? 'contents' : 'none' } },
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
                  textBtn(t('iterateSend'), undefined, { type: 'submit', primary: true, disabled: !iterateText.trim() }))),

              view === 'source' && h('div', { className: 'cv-scroll' },
                diskChanged && h('div', { className: 'cv-notice cv-inline', role: 'status' },
                  h('span', null, t('diskChanged')),
                  textBtn(t('reload'), discardEdits, { icon: ic('Refresh', '') })),
                h('div', { className: 'cv-editor-bar' },
                  h('span', { className: 'cv-editor-path cv-ellipsis' }, active.relativePath),
                  h('div', { className: 'cv-row' },
                    dirty && h('span', { className: 'cv-pill', 'data-tone': 'neutral' }, t('unsaved')),
                    dirty && textBtn(t('discard'), discardEdits, { variant: 'ghost' }),
                    textBtn(t('copy'), () => handleAction({ type: 'copyText', text: draft }), { icon: ic('Copy', '') }),
                    textBtn(saving ? t('saving') : t('save'), handleSave, { primary: true, icon: ic('Save', ''), disabled: saving || !dirty }))),
                h('textarea', {
                  className: 'cv-textarea',
                  'aria-label': t('source'),
                  value: draft,
                  spellCheck: false,
                  onChange: e => { setDraft(e.target.value); setDirty(true) },
                  onKeyDown: e => {
                    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                      e.preventDefault()
                      if (dirty && !saving) handleSave()
                    }
                  },
                })),

              view === 'history' && h('div', { className: 'cv-scroll' },
                h('div', { className: 'cv-editor-bar' },
                  h('strong', null, t('revisions')),
                  h('span', { className: 'cv-editor-path' }, t('revLabel', { n: active.revision }))),
                active.revisions.length === 0
                  ? h('p', { className: 'cv-muted' }, t('noRevisions'))
                  : h(React.Fragment, null,
                    h('ul', { className: 'cv-rev-list' }, active.revisions.toReversed().map(r => h('li', { key: r.revision, className: 'cv-rev-row', 'data-active': revRow?.revision === r.revision ? 'true' : undefined },
                      h('button', {
                        type: 'button',
                        className: 'cv-rev-btn',
                        'aria-current': revRow?.revision === r.revision ? 'true' : undefined,
                        onClick: () => setSelectedRev(r.revision),
                      },
                      h('span', { className: 'cv-ellipsis' }, `${t('revLabel', { n: r.revision })} · ${r.reason}`),
                      h('span', { className: 'cv-row', style: { fontSize: 11 } },
                        h('span', { className: 'cv-hint' }, ago(r.time)),
                        h('span', { style: { color: 'var(--dsw-alias-state-success-primary)' } }, `+${r.diff?.added ?? 0}`),
                        h('span', { className: 'cv-err' }, `-${r.diff?.removed ?? 0}`))),
                      r.revision !== active.revision && textBtn(t('restore'), () => handleRestore(r.revision), { disabled: busy })))),
                    revRow?.diff?.lines?.length > 0 && h('div', { className: 'cv-diff' },
                      revRow.diff.lines.map((line, idx) => h('div', { key: idx, className: 'cv-diff-line', 'data-type': line.type },
                        h('span', { className: 'cv-diff-num' }, line.oldLine ?? ''),
                        h('span', { className: 'cv-diff-num' }, line.newLine ?? ''),
                        h('span', { className: 'cv-diff-mark' }, line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '),
                        h('span', null, line.content)))))),

              view === 'inspect' && h('div', { className: 'cv-scroll' },
                h('div', { className: 'cv-editor-bar' },
                  h('strong', null, t('inspect'))),
                active.diagnostics.length === 0 && !runtimeErr
                  ? h('p', { className: 'cv-muted' }, t('noDiagnostics'))
                  : h('ul', { className: 'cv-diag-list' },
                    runtimeErr && h('li', { className: 'cv-diag' },
                      h('div', { className: 'cv-diag-meta' }, t('runtimeError')),
                      h('div', null, runtimeErr)),
                    active.diagnostics.map((d, idx) => h('li', { key: idx, className: 'cv-diag' },
                      h('div', { className: 'cv-diag-meta' }, `L${d.line}:${d.column} · ${d.code}`),
                      h('div', null, d.message)))),
                h('div', { className: 'cv-editor-bar', style: { marginTop: 8 } },
                  h('strong', null, t('persistedState')),
                  Object.keys(active.state ?? {}).length > 0 && textBtn(t('resetState'), handleResetState, { disabled: busy })),
                Object.keys(active.state ?? {}).length === 0
                  ? h('p', { className: 'cv-muted' }, t('noState'))
                  : h('pre', { className: 'cv-pre' }, JSON.stringify(active.state, null, 2)))))
          }

          return h('section', { className: 'cv cv-panel', 'aria-label': t('title') },
            header,
            notice && h('div', { className: 'cv-notice', role: 'status' }, notice),
            undo && h('div', { className: 'cv-notice cv-inline', role: 'status' },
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

            fullscreen && active && h(FullscreenDialog, { ...frameProps, onExport: handleExport, onFix: hasErrors && inputActions ? handleAskFix : undefined, onClose: () => setFullscreen(false) }),
            renderModals())
        }

        function CanvasPanel({ sessionId, useSessions, useTabInfo, useTheme, inputActions }) {
          const cwd = useSessions ? (useSessions(s => s.byId?.[sessionId]?.cwd ?? '') ?? '') : ''
          const scheme = useTheme ? useTheme(s => s.active) : ctx.theme.getTheme()?.active
          const { tab } = useTabInfo()
          return h(CanvasWorkspace, { sessionId, cwd, tab, inputActions, scheme })
        }

        ctx.inject(['commandUi'], scope => scope.effect(() => scope.commandUi.register({
          name: 'canvas',
          label: () => translate('title'),
          description: () => translate('subtitle'),
          available: () => true,
          ui: { kind: 'action', run: () => openSidebar() },
        })), 'canvas: command')

        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: KEY,
          kind: KEY,
          keepMounted: true,
          title: () => translate('title'),
          guide: [{
            id: 'canvas',
            order: 35,
            icon: CanvasIcon,
            title: () => translate('title'),
            description: () => translate('subtitle'),
          }],
        }), 'canvas: sidebar tab')

        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: KEY }, CanvasPanel))
        ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: KEY }, TabTitle))
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({ name: 'conversation.composer.dock', id: 'canvas', order: 15 }, ComposerTrigger))
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({ name: 'tool.call.toolview', key: 'canvas_write', locale: NS, priority: -10 }, CanvasToolCard))
      },
      _internal: { buildSrcDoc, resolveTargetPath, fileAddress, readHostTheme, readJsonResponse },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.cv-anchor{display:inline-flex;min-width:0;max-width:100%;overflow:hidden;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}.cv-trigger{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;max-width:100%;overflow:hidden;margin:0;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap;cursor:pointer}.cv-trigger svg{flex:none;width:14px;height:14px}.cv-open-panel{min-width:26px;justify-content:center;border-inline-start:1px solid var(--dsw-alias-border-l2);border-radius:0;padding:1px 5px}.cv-mode{font-size:.92em;color:var(--dsw-alias-label-secondary)}@media (max-width:600px){.cv-anchor{flex:none}.cv-trigger{min-height:26px;gap:4px;padding:1px 5px}.cv-open-panel{padding:1px 4px}}@media (hover:hover){.cv-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}.cv-trigger[aria-pressed=true]{background:var(--dsw-alias-button-ghost-active-fill);color:var(--dsw-alias-label-primary)}.cv-count{color:var(--dsw-alias-label-tertiary);font-size:11px;font-weight:400;font-variant-numeric:tabular-nums}.cv-tab-icon{flex:none;color:var(--dsw-alias-label-tertiary)}
.cv{--cv-l1:var(--dsw-alias-label-primary);--cv-bg:var(--dsw-alias-bg-base);--cv-cf:var(--dsw-alias-card-fill);--cv-mp:var(--dsw-alias-bg-module-platform);--cv-rx:var(--dsw-radius-xs,6px);--cv-r:var(--dsw-radius-sm,8px);--cv-m:var(--ds-font-family-code,ui-monospace,monospace);--cv-b3:.5px solid var(--dsw-alias-border-l3);--cv-b2:.5px solid var(--dsw-alias-border-l2);--cv-b1:.5px solid var(--dsw-alias-border-l1);--cv-l3:var(--dsw-alias-label-tertiary);--cv-l2:var(--dsw-alias-label-secondary);--cv-e:var(--dsw-alias-state-error-primary);--cv-h:var(--dsw-alias-interactive-bg-hover);box-sizing:border-box;min-width:0;color:var(--cv-l1);font-size:13px;line-height:20px}:where(.cv) *,:where(.cv) *::before,:where(.cv) *::after{box-sizing:border-box}:where(.cv) :is(button,select,input,textarea){font:inherit;color:inherit;margin:0}:where(.cv) button{cursor:pointer;background:transparent;border:0;padding:0;text-align:left}.cv-trigger:focus-visible,.cv :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}.cv-ellipsis{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.cv-pill{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;font-size:11px;font-weight:500;flex:none}.cv-pill[data-tone=ok]{color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-tertiary)}.cv-pill[data-tone=err]{color:var(--cv-e);background:var(--dsw-alias-interactive-bg-hover-danger)}.cv-pill[data-tone=neutral]{color:var(--cv-l2);background:var(--cv-mp)}.cv-panel{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--cv-bg)}.cv-head{flex:none;display:flex;align-items:center;gap:6px;height:40px;padding:0 8px;border-bottom:var(--cv-b1)}.cv-row{display:flex;align-items:center;gap:8px;min-width:0}.cv-row-wrap{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}.cv-sw{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px;height:28px;padding:0 8px;border-radius:var(--cv-r);font-weight:500}.cv-sw:disabled{cursor:default}.cv-chev{flex:none;display:inline-flex;color:var(--cv-l3)}.cv-sw[aria-expanded=true] .cv-chev{transform:rotate(180deg)}.cv-err-dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--cv-e)}.cv-tools{flex:none;display:inline-flex;align-items:center;gap:4px}.cv-ai-toggle{flex:none;display:inline-flex;align-items:center;gap:6px}.cv-ai-label{font-size:11.5px;font-weight:500;color:var(--cv-l2);white-space:nowrap}.cv-icon.cv-icon{flex:none;width:28px;height:28px;padding:0;color:var(--cv-l2)}.cv-icon.cv-icon[data-danger]{color:var(--cv-e)}@media (hover:hover){:is(.cv-sw,.cv-chip,.cv-item):hover:not(:disabled){background:var(--cv-h)}}.cv-mgr{flex:1 1 0;min-height:0;display:flex;flex-direction:column}.cv-mgr-bar{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:8px 10px}.cv-grow{flex:1 1 auto;color:var(--cv-l2);font-size:12px}.cv-search{flex:none;margin:0 10px 6px}.cv-search-field{width:100%}.cv-list{flex:1 1 0;min-height:0;overflow-y:auto;list-style:none;margin:0;padding:0 10px 16px;display:flex;flex-direction:column;gap:4px}.cv-item{display:flex;align-items:center;border:.5px solid transparent;border-radius:var(--cv-r)}.cv-item[data-active]{border-color:var(--dsw-alias-border-l3);background:var(--dsw-specific-sidebar-nav-item-active)}.cv-batch-check{flex:none;padding-left:8px}.cv-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}.cv-item-main{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px;padding:6px 8px}.cv-item-text{flex:1 1 0;min-width:0;display:flex;flex-direction:column;font-weight:500}.cv-meta{display:flex;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;font-size:11px;font-weight:400;color:var(--cv-l3)}.cv-err{color:var(--cv-e)}.cv-acts{flex:none;display:inline-flex;gap:2px;padding-right:4px;opacity:0}.cv-item:hover .cv-acts,.cv-acts:focus-within{opacity:1}@media (hover:none){.cv-acts{opacity:1}}.cv-form{display:flex;flex-direction:column;gap:8px}.cv-form :is(p,ul){margin:0;padding:0;list-style:none}.cv-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.cv-chip{display:flex;flex-direction:column;padding:8px 10px;border:var(--cv-b3);border-radius:var(--cv-r);font-size:12px}.cv-chip span,.cv-hint{color:var(--cv-l3);font-size:11.5px}.cv-chip[aria-checked=true]{border-color:var(--dsw-alias-state-business-primary)}.cv-hint{font-family:var(--cv-m);word-break:break-all}.cv-muted{margin:0;color:var(--cv-l2)}.cv-warn{color:var(--cv-e);font-size:12px}.cv-inline{display:flex;align-items:center;justify-content:space-between;gap:8px}.cv-scroll>.cv-notice{margin:0}.cv-foot{display:flex;justify-content:flex-end;gap:8px}.cv-btn-danger.cv-btn-danger{color:var(--cv-e)}.cv-danger-fill.cv-danger-fill{--dsw-alias-button-primary-fill:var(--cv-e);--dsw-alias-button-primary-hover:var(--cv-e);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}.cv-tabs-bar{flex:none;margin:8px 14px 0}.cv-banner{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 14px 0;padding:7px 10px;border-radius:var(--cv-r);font-size:12px;background:var(--dsw-alias-interactive-bg-hover-danger);border:.5px solid color-mix(in srgb,var(--cv-e) 28%,transparent);color:var(--cv-e)}.cv-notice{flex:none;margin:8px 14px 0;padding:6px 10px;border-radius:var(--cv-r);font-size:12px;background:var(--cv-mp);color:var(--cv-l2)}.cv-body{flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden}.cv-frame-wrap{flex:1 1 0;min-height:0;position:relative;display:flex;flex-direction:column}.cv-frame{flex:1 1 0;width:100%;height:100%;border:0;background:var(--cv-bg)}.cv-scroll{flex:1 1 0;min-height:0;overflow-y:auto;padding:12px 14px 24px;display:flex;flex-direction:column;gap:12px}.cv-iterate{flex:none;display:flex;align-items:center;gap:6px;padding:8px 12px;border-top:var(--cv-b1);background:var(--cv-cf)}.cv-iterate-input{flex:1 1 0;min-width:0}.cv-editor-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cv-editor-path{font-size:11.5px;color:var(--cv-l3);font-family:var(--cv-m)}.cv-textarea{width:100%;flex:1 1 320px;min-height:280px;padding:10px 12px;border-radius:var(--cv-r);border:var(--cv-b2);background:var(--dsw-alias-markdown-code-block);color:var(--cv-l1);font-family:var(--cv-m);font-size:12px;line-height:18px;resize:none;tab-size:2}.cv-empty{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:48px 24px;text-align:center;color:var(--cv-l3)}.cv-empty h2{margin:0;font-size:15px;font-weight:500;color:var(--cv-l1)}.cv-empty p{margin:0;max-width:360px;font-size:13px;line-height:20px}.cv-diag-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.cv-diag{padding:8px 10px;border-radius:var(--cv-r);border:var(--cv-b2);background:var(--cv-cf);font-size:12px}.cv-diag-meta{display:flex;align-items:center;gap:8px;font-family:var(--cv-m);font-size:11px;color:var(--cv-e);margin-bottom:3px}.cv-pre{margin:0;padding:10px 12px;border-radius:var(--cv-r);border:var(--cv-b1);background:var(--dsw-alias-markdown-code-block);font-family:var(--cv-m);font-size:11.5px;line-height:17px;overflow-x:auto;white-space:pre-wrap;word-break:break-word}.cv-rev-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.cv-rev-row{display:flex;align-items:center;gap:6px;padding:4px 8px 4px 4px;border-radius:var(--cv-r);border:var(--cv-b2);background:var(--cv-cf)}.cv-rev-row[data-active=true]{border-color:var(--dsw-alias-border-l3);background:var(--dsw-specific-sidebar-nav-item-active)}.cv-rev-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:1 1 auto;min-width:0;padding:3px 6px;border-radius:var(--cv-rx);font-size:12px}@media (hover:hover){.cv-rev-btn:hover{background:var(--cv-h)}}.cv-diff{border:var(--cv-b1);border-radius:var(--cv-r);overflow:auto;font-family:var(--cv-m);font-size:11.5px;line-height:18px;max-height:360px}.cv-diff-line{display:flex;white-space:pre;min-width:max-content}.cv-diff-line[data-type=added]{background:var(--dsw-alias-code-diff-added);color:var(--dsw-alias-state-success-primary)}.cv-diff-line[data-type=removed]{background:var(--dsw-alias-code-diff-deleted);color:var(--cv-e)}.cv-diff-num{width:38px;padding:0 5px;text-align:right;color:var(--cv-l3);user-select:none;flex:none}.cv-diff-mark{width:16px;text-align:center;user-select:none;flex:none}.cv-dialog{box-sizing:border-box;width:96vw;height:92dvh;max-width:100vw;max-height:100dvh;padding:0;margin:auto;border:0;border-radius:var(--dsw-radius-lg,16px);color:var(--cv-l1);background:var(--cv-bg);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);overflow:hidden}.cv-dialog[open]{display:flex;flex-direction:column}.cv-dialog::backdrop{background:var(--dsw-alias-bg-mask-1)}.cv-dialog-head{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:var(--cv-b1);background:var(--cv-cf)}
.cv-tv{position:relative;display:flex;flex-direction:column;min-width:0}
.cv-tv-row{min-width:0}
.cv-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.cv-tv-summary{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.cv-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.cv-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.cv-tv-suffix{flex:none;margin-left:4px;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.cv-tv-body{display:flex;flex-direction:column;min-width:0}
.cv-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.cv-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}
.cv-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.cv-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.cv-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.cv-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.cv-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
.cv-toolcard-actions{position:absolute;top:0;right:0;display:inline-flex;align-items:center;gap:4px;height:calc(24px + var(--dsh-content-font-delta,0px));padding-left:20px;background:linear-gradient(to right,transparent,var(--dsw-alias-bg-base) 18px);opacity:0;transition:opacity 100ms ease}
.cv-tv:hover>.cv-toolcard-actions,.cv-tv:focus-within>.cv-toolcard-actions{opacity:1}
.cv-tv-open{display:inline-flex;align-items:center;height:20px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer}
.cv-tv-open:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (hover:hover){.cv-tv-open:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--dsw-alias-label-primary)}}
@media (hover:none){.cv-toolcard-actions{position:static;align-self:flex-start;height:auto;margin:2px 0 2px 4px;padding-left:0;background:none;opacity:1}}
@media (pointer:coarse){.cv-textarea,.cv .cv-iterate-input{font-size:16px}.cv-icon.cv-icon{width:34px;height:34px}}
@media (prefers-reduced-motion:reduce){.cv-toolcard-actions{transition:none}}
` },
    },
  }),
})
