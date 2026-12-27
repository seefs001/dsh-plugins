window.__ModuleLoader__.load({
  id: 'dsh-open-in-default',
  factory(require) {
    const React = require('react')
    const {
      Menu, Tooltip, IconChevronDownOutlineRegular, IconRightUpOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'open-in-default'
    const CHOICE_KEY = 'dsh.open-in-app.choice'
    const APPS_ROUTE = 'open-in-app/apps'
    const OPEN_ROUTE = 'open-in-app/open'
    const ICON_PREFIX = 'open-in-app/icon'

    const APP_NAMES = {
      finder: { en: 'Finder', zh: '访达' },
      explorer: { en: 'File Explorer', zh: '文件资源管理器' },
      filemanager: { en: 'Files', zh: '文件管理器' },
      cursor: { en: 'Cursor', zh: 'Cursor' },
      vscode: { en: 'VS Code', zh: 'VS Code' },
      vscodeinsiders: { en: 'VS Code Insiders', zh: 'VS Code Insiders' },
      windsurf: { en: 'Windsurf', zh: 'Windsurf' },
      zed: { en: 'Zed', zh: 'Zed' },
      sublimetext: { en: 'Sublime Text', zh: 'Sublime Text' },
      xcode: { en: 'Xcode', zh: 'Xcode' },
      androidstudio: { en: 'Android Studio', zh: 'Android Studio' },
      intellij: { en: 'IntelliJ IDEA', zh: 'IntelliJ IDEA' },
      pycharm: { en: 'PyCharm', zh: 'PyCharm' },
      webstorm: { en: 'WebStorm', zh: 'WebStorm' },
      phpstorm: { en: 'PhpStorm', zh: 'PhpStorm' },
      goland: { en: 'GoLand', zh: 'GoLand' },
      rider: { en: 'Rider', zh: 'Rider' },
      rustrover: { en: 'RustRover', zh: 'RustRover' },
      fork: { en: 'Fork', zh: 'Fork' },
      sourcetree: { en: 'Sourcetree', zh: 'Sourcetree' },
      github: { en: 'GitHub Desktop', zh: 'GitHub Desktop' },
      tower: { en: 'Tower', zh: 'Tower' },
      gitkraken: { en: 'GitKraken', zh: 'GitKraken' },
      smartgit: { en: 'SmartGit', zh: 'SmartGit' },
      sublimemerge: { en: 'Sublime Merge', zh: 'Sublime Merge' },
      ghostty: { en: 'Ghostty', zh: 'Ghostty' },
      warp: { en: 'Warp', zh: 'Warp' },
      iterm: { en: 'iTerm', zh: 'iTerm' },
      kitty: { en: 'kitty', zh: 'kitty' },
      terminal: { en: 'Terminal', zh: '终端' },
      windowsterminal: { en: 'Windows Terminal', zh: 'Windows 终端' },
      gitbash: { en: 'Git Bash', zh: 'Git Bash' },
      gnometerminal: { en: 'GNOME Terminal', zh: 'GNOME 终端' },
      konsole: { en: 'Konsole', zh: 'Konsole' },
    }

    const COPY = {
      en: {
        openIn: 'Open in {app}',
        chooseDefault: 'Choose default editor',
        menuHint: 'Select default (does not launch)',
        selected: 'Default',
        savedDefault: 'Default set to {app}',
        openFailed: 'Could not open in {app}',
      },
      zh: {
        openIn: '在 {app} 中打开',
        chooseDefault: '切换默认编辑器',
        menuHint: '仅切换默认项，不立即打开',
        selected: '默认',
        savedDefault: '默认编辑器已设为 {app}',
        openFailed: '无法在 {app} 中打开',
      },
    }


    const prefStore = () => globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null)

    function readChoice() {
      try {
        const raw = prefStore()?.getItem(CHOICE_KEY)
        if (!raw) return ''
        try {
          const parsed = JSON.parse(raw)
          return typeof parsed === 'string' ? parsed : ''
        } catch {
          return raw
        }
      } catch {
        return ''
      }
    }

    function writeChoice(appId) {
      try {
        prefStore()?.setItem(CHOICE_KEY, JSON.stringify(appId))
      } catch {}
    }

    function resolveAppName(id, lang) {
      const entry = APP_NAMES[id]
      if (!entry) return id
      return lang?.startsWith('zh') ? entry.zh : entry.en
    }

    function resolvePreferred(apps, choice) {
      if (!Array.isArray(apps) || apps.length === 0) return null
      return apps.includes(choice) ? choice : apps[0]
    }

    function resolveSessionPath(sessionId, list, workspaces, environments) {
      const row = list?.byId?.[sessionId]
      if (row?.cwd) return row.cwd
      const ws = (workspaces?.items ?? []).find(item => Array.isArray(item.sessionIds) && item.sessionIds.includes(sessionId))
      const direct = ws?.mainDirectory || ws?.directory || ws?.path
      if (direct) return direct
      if (ws?.defaultEnvironmentId && Array.isArray(environments)) {
        const env = environments.find(item => item?.environmentId === ws.defaultEnvironmentId)
        const envDir = env?.mainDirectory || env?.directory || env?.path || env?.resources?.find?.(r => r?.kind === 'directory' || r?.path)?.path
        if (envDir) return envDir
      }
      return ''
    }

    function AppIcon({ appId, size = 14 }) {
      const [failed, setFailed] = React.useState(false)
      React.useEffect(() => { setFailed(false) }, [appId])
      if (failed) return h(IconRightUpOutlineRegular, { size })
      return h('img', {
        src: `${ICON_PREFIX}/${appId}`,
        width: size,
        height: size,
        className: 'oid-icon',
        alt: '',
        draggable: false,
        onError: () => setFailed(true),
      })
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'workspaces'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), `${NS}: dictionaries`)

        const t = ctx.locale.bind(NS)
        const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v)), t(key))

        let state = { apps: null, choice: readChoice(), busy: false, error: '' }
        const listeners = new Set()
        const store = {
          getSnapshot: () => state,
          subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
        }
        const update = patch => {
          state = { ...state, ...patch }
          for (const fn of listeners) fn()
        }

        let alive = true
        let appsRequested = false
        let errorTimer = null
        const clearErrorTimer = () => {
          if (errorTimer !== null) {
            clearTimeout(errorTimer)
            errorTimer = null
          }
        }
        const controller = new AbortController()
        const loadApps = async () => {
          if (appsRequested) return
          appsRequested = true
          try {
            const res = await fetch(APPS_ROUTE, { headers: { accept: 'application/json' }, signal: controller.signal })
            if (!res.ok) { appsRequested = false; update({ apps: [] }); return }
            const body = await res.json().catch(() => null)
            const apps = Array.isArray(body?.apps) ? body.apps.filter(id => typeof id === 'string') : []
            if (alive) update({ apps })
          } catch {
            appsRequested = false
            if (alive) update({ apps: [] })
          }
        }

        ctx.effect(() => {
          const onStorage = event => {
            if (event.key === CHOICE_KEY) update({ choice: readChoice() })
          }
          window.addEventListener('storage', onStorage)
          return () => {
            alive = false
            clearErrorTimer()
            controller.abort()
            window.removeEventListener('storage', onStorage)
            listeners.clear()
          }
        }, `${NS}: lifecycle`)

        const notify = (text, ok) => {
          const menus = ctx.get?.('contextMenus')
          if (typeof menus?.notify === 'function') {
            menus.notify(text, ok)
            return true
          }
          return false
        }

        const chooseDefault = appId => {
          writeChoice(appId)
          update({ choice: appId })
          const lang = ctx.locale.getSnapshot().active
          notify(tf('savedDefault', { app: resolveAppName(appId, lang) }), true)
        }

        const launch = async (appId, path) => {
          if (state.busy || !appId || !path) return
          clearErrorTimer()
          update({ busy: true, error: '' })
          try {
            const res = await fetch(OPEN_ROUTE, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ app: appId, path }),
            })
            if (!res.ok) {
              const body = await res.json().catch(() => null)
              throw new Error(body?.message || `HTTP ${res.status}`)
            }
          } catch (error) {
            const lang = ctx.locale.getSnapshot().active
            const base = tf('openFailed', { app: resolveAppName(appId, lang) })
            const detail = error?.message ? String(error.message) : ''
            const msg = detail ? `${base}: ${detail}` : base
            if (!notify(msg, false) && alive) {
              update({ error: msg })
              clearErrorTimer()
              errorTimer = setTimeout(() => {
                errorTimer = null
                if (alive) update({ error: '' })
              }, 5000)
            }
          } finally {
            if (alive) update({ busy: false })
          }
        }

        const useSource = source => React.useSyncExternalStore(fn => source.subscribe(fn), () => source.getSnapshot())
        const subscribePathSources = onStoreChange => {
          const offSessions = ctx.sessions.list.subscribe(onStoreChange)
          const offWorkspaces = ctx.workspaces.list.subscribe(onStoreChange)
          const offEnvs = ctx.workspaces.environments?.subscribe?.(onStoreChange)
          return () => {
            if (typeof offSessions === 'function') offSessions()
            if (typeof offWorkspaces === 'function') offWorkspaces()
            if (typeof offEnvs === 'function') offEnvs()
          }
        }

        const NOOP_PROJECTION = () => undefined

        function OpenInDefaultButton({ sessionId, useProjection = NOOP_PROJECTION }) {
          const localeSnap = useSource(ctx.locale)
          const execHost = useProjection('workingDirectoryHost')
          const path = React.useSyncExternalStore(
            subscribePathSources,
            () => resolveSessionPath(
              sessionId,
              ctx.sessions.list.getSnapshot(),
              ctx.workspaces.list.getSnapshot(),
              ctx.workspaces.environments?.getSnapshot?.(),
            ),
          )
          const view = useSource(store)
          const [menuOpen, setMenuOpen] = React.useState(false)
          const anchorRef = React.useRef(null)

          React.useEffect(() => {
            if (!path || execHost?.id) return
            void loadApps()
          }, [Boolean(path && !execHost?.id)])

          const apps = view.apps
          const preferred = resolvePreferred(apps, view.choice)
          if (!path || !preferred || execHost?.id) return null

          const lang = localeSnap?.active ?? 'en'
          const preferredName = resolveAppName(preferred, lang)
          const openLabel = `${tf('openIn', { app: preferredName })} · ${path}`
          const folder = path.split(/[\\/]/).filter(Boolean).pop() || path
          const hasMenu = apps.length > 1
          const wrapTooltip = (label, node, disabled = false) => (Tooltip
            ? h(Tooltip, { label, side: 'bottom', delayMs: 500, disabled, portal: true }, node)
            : node)

          const mainTip = view.error || openLabel
          const mainBtn = wrapTooltip(mainTip, h('button', {
            type: 'button',
            className: 'oid-main',
            disabled: view.busy,
            title: Tooltip ? undefined : mainTip,
            'aria-label': mainTip,
            onClick: () => void launch(preferred, path),
          },
          h(AppIcon, { appId: preferred, size: 14 }),
          h('span', { className: 'oid-label' }, `${preferredName} · ${folder}`)))

          const arrowBtn = hasMenu ? wrapTooltip(t('chooseDefault'), h('button', {
            type: 'button',
            className: 'oid-arrow',
            disabled: view.busy,
            title: Tooltip ? undefined : t('chooseDefault'),
            'aria-label': t('chooseDefault'),
            'aria-haspopup': 'menu',
            'aria-expanded': menuOpen && !view.busy,
            onClick: () => setMenuOpen(v => !v),
          }, h(IconChevronDownOutlineRegular, { size: 12 })), menuOpen) : null

          const menuItems = [
            { type: 'label', id: 'path', text: path },
            { type: 'label', id: 'hint', text: t('menuHint') },
            ...apps.map(appId => ({
              id: appId,
              icon: h(AppIcon, { appId, size: 14 }),
              label: resolveAppName(appId, lang),
            })),
          ]

          return h(React.Fragment, null,
            h('div', { ref: anchorRef, className: 'oid-split', 'data-open-in-default': '', 'data-error': view.error ? 'true' : undefined },
              mainBtn,
              arrowBtn),
            view.error ? h('span', { className: 'oid-error', role: 'status', 'aria-live': 'polite', title: view.error }, view.error) : null,
            hasMenu && Menu ? h(Menu, {
              open: menuOpen && !view.busy,
              anchorRef,
              portal: true,
              autoFocus: true,
              dense: true,
              align: 'end',
              selectedId: preferred,
              items: menuItems,
              onSelect: appId => {
                chooseDefault(appId)
                setMenuOpen(false)
              },
              onClose: () => setMenuOpen(false),
            }) : null)
        }

        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: NS,
          order: 15,
          locale: NS,
        }, OpenInDefaultButton))
      },
      _internal: { COPY, APP_NAMES, resolvePreferred, resolveSessionPath, resolveAppName },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.oid-split{display:inline-flex;align-items:stretch;box-sizing:border-box;height:28px;overflow:hidden;border:0;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-sm,8px);background:none;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);flex:none}
.oid-split[data-error=true]{box-shadow:inset 0 0 0 .5px var(--dsw-alias-state-error-primary)}
.oid-error{max-width:180px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-left:6px;font-size:11px;line-height:18px;color:var(--dsw-alias-state-error-primary)}
.oid-main,.oid-arrow{display:inline-flex;align-items:center;justify-content:center;border:0;background:none;color:inherit;cursor:pointer;font-size:12px;line-height:18px;white-space:nowrap;transition:background-color .12s ease,color .12s ease}
.oid-main{gap:5px;min-width:28px;padding:0 8px;max-width:140px}
.oid-arrow{min-width:24px;padding:0 5px 0 4px;border-left:.5px solid var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));color:var(--dsw-alias-label-secondary)}
.oid-main:disabled,.oid-arrow:disabled{cursor:default;opacity:.55}
.oid-main:focus-visible,.oid-arrow:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px;background:var(--dsw-alias-interactive-bg-hover)}
@media (hover:hover){.oid-main:hover:not(:disabled),.oid-arrow:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.oid-arrow[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.oid-label{max-width:16em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@container (max-width:460px){.oid-label{display:none}}
.oid-icon{width:14px;height:14px;flex:none;border-radius:calc(var(--dsw-radius-xs,4px) * 0.5);object-fit:contain}
@media (max-width:768px),(pointer:coarse){.oid-split{display:none}}
@media (prefers-reduced-motion:reduce){.oid-main,.oid-arrow{transition:none}}
` },
    },
  }),
})
