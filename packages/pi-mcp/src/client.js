window.__ModuleLoader__.load({
  id: 'dsh-pi-mcp',
  factory(require) {
    const React = require('react')
    const {
      Button,
      IconRefreshOutlineRegular,
      Switch,
      Tag,
      Tooltip,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'pi-mcp'

    const DICTS = {
      en: {
        title: 'Pi MCP Servers',
        hint: 'Mirrors servers from your Pi mcp.json into DSH. Toggle servers on or off immediately without editing YAML.',
        sourceFile: 'Source file',
        servers: 'Servers',
        reload: 'Reload',
        loading: 'Loading MCP servers…',
        loadFailed: 'Could not load Pi MCP state: ',
        saveFailed: 'Could not update disabled servers: ',
        fileMissing: 'mcp.json was not found at the path above.',
        empty: 'No MCP servers configured in mcp.json.',
        active: 'Registered',
        unregistered: 'Enabled, not registered',
        pending: 'Enabled, registration not yet confirmed',
        retry: 'Reload and retry',
        nameConflict: 'Another server already uses this name. Check for duplicates and retry.',
        permissionDenied: 'Permission denied. Check access to the server files and retry.',
        invalidUrl: 'Check the server URL in mcp.json and retry.',
        notFound: 'Check the command and file paths in mcp.json and retry.',
        registrationRejected: 'Registration failed. Check the server settings in mcp.json and retry.',
        disabled: 'Disabled',
        disabledEnv: 'Disabled by environment variable',
        disabledFile: 'Disabled in mcp.json',
        lockedEnv: 'Turned off by the DSH_PI_MCP_DISABLED_SERVERS environment variable. Remove it there to turn this server on.',
        lockedFile: 'Turned off by "enabled": false in mcp.json. Change it there to turn this server on.',
        skipped: 'Skipped',
        reloadNoChange: 'Reloaded, no server changes.',
        reloadSynced: 'Synced: {summary}',
      },
      zh: {
        title: 'Pi MCP 服务器',
        hint: '将 Pi 的 mcp.json 中的服务器镜像到 DSH。直接切换开关即可实时生效，无需手改 YAML。',
        sourceFile: '配置文件',
        servers: '服务器列表',
        reload: '重新加载',
        loading: '正在读取 MCP 服务器…',
        loadFailed: '读取 Pi MCP 状态失败：',
        saveFailed: '更新服务器开关失败：',
        fileMissing: '未在上方路径找到 mcp.json 文件。',
        empty: 'mcp.json 中暂未配置任何 MCP 服务器。',
        active: '已注册',
        unregistered: '配置已开启，未注册',
        pending: '配置已开启，注册状态待确认',
        retry: '重新加载并重试',
        nameConflict: '服务名称已被占用，请检查重名配置后重试。',
        permissionDenied: '权限不足，请检查服务文件的访问权限后重试。',
        invalidUrl: '服务地址无效，请检查 mcp.json 中的网址后重试。',
        notFound: '找不到文件，请检查 mcp.json 中的命令和路径后重试。',
        registrationRejected: '注册失败，请检查 mcp.json 中的服务配置后重试。',
        disabled: '已禁用',
        disabledEnv: '由环境变量禁用',
        disabledFile: '在 mcp.json 中已禁用',
        lockedEnv: '已被环境变量 DSH_PI_MCP_DISABLED_SERVERS 关闭，需在该变量中移除后才能开启。',
        lockedFile: '已在 mcp.json 中设置 "enabled": false，需在该文件中修改后才能开启。',
        skipped: '已跳过',
        reloadNoChange: '已重新加载，无服务器变更。',
        reloadSynced: '已同步：{summary}',
      },
    }


    async function fetchJson(url, init) {
      const res = await fetch(url, { cache: 'no-store', ...init })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`)
      return data
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dict), `pi-mcp: ${lang}`)
        }

        function Settings({ t }) {
          const [state, setState] = React.useState(null)
          const [busy, setBusy] = React.useState(false)
          const [error, setError] = React.useState('')
          const [syncNotice, setSyncNotice] = React.useState('')

          const formatSyncDiff = React.useCallback(diff => {
            if (!diff || typeof diff !== 'object') return ''
            const parts = []
            if (Array.isArray(diff.added) && diff.added.length > 0) parts.push(diff.added.map(n => `+${n}`).join(', '))
            if (Array.isArray(diff.updated) && diff.updated.length > 0) parts.push(diff.updated.map(n => `~${n}`).join(', '))
            if (Array.isArray(diff.removed) && diff.removed.length > 0) parts.push(diff.removed.map(n => `-${n}`).join(', '))
            if (parts.length) return t('reloadSynced').replace('{summary}', () => parts.join(' · '))
            return diff.failed?.length ? '' : t('reloadNoChange')
          }, [t])

          const load = React.useCallback(async (reload = false) => {
            setBusy(true)
            setError('')
            if (reload) setSyncNotice('')
            try {
              const next = await fetchJson(reload ? 'pi-mcp/state?reload=1' : 'pi-mcp/state')
              setState(next)
              if (reload && !next?.error && next?.diff) setSyncNotice(formatSyncDiff(next.diff))
            } catch (err) {
              setError(t('loadFailed') + (err instanceof Error ? err.message : String(err)))
            } finally {
              setBusy(false)
            }
          }, [t, formatSyncDiff])

          React.useEffect(() => { void load(false) }, [load])

          const toggleServer = async (serverName, enabled) => {
            if (!state) return
            const current = new Set(state.disabledServers ?? [])
            if (enabled) current.delete(serverName)
            else current.add(serverName)
            setBusy(true)
            setError('')
            setSyncNotice('')
            try {
              const next = await fetchJson('pi-mcp/set', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ disabledServers: [...current] }),
              })
              setState(next)
              if (next.reloading) await load()
            } catch (err) {
              setError(t('saveFailed') + (err instanceof Error ? err.message : String(err)))
            } finally {
              setBusy(false)
            }
          }

          const failures = new Map((state?.failed ?? state?.diff?.failed ?? []).map(item => [item.server, item.error]))
          return h('div', { className: 'pm-wrap' },
            h('div', { className: 'pm-head' },
              h('div', null,
                h('h2', { className: 'pm-title' }, t('title')),
                h('div', { className: 'pm-hint' }, t('hint'))),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                icon: h(IconRefreshOutlineRegular, { size: 14 }),
                disabled: busy,
                onClick: () => void load(true),
              }, t(failures.size || state?.reloading ? 'retry' : 'reload'))),
            state?.file && h('div', { className: 'pm-file' }, `${t('sourceFile')}: ${state.file}`),
            syncNotice && h('div', { className: 'pm-sync', role: 'status' }, syncNotice),
            error && h('div', { className: 'pm-error', role: 'alert' }, error),
            state?.error && h('div', { className: 'pm-error', role: 'alert' }, state.error),
            !state && !error && h('div', { className: 'pm-hint' }, t('loading')),
            state && !state.exists && !state.error && h('div', { className: 'pm-hint' }, t('fileMissing')),
            state && state.exists && !state.error && state.servers.length === 0 && h('div', { className: 'pm-hint' }, t('empty')),
            state && state.servers.length > 0 && h('div', null,
              h('h3', { className: 'pm-group-label' }, t('servers')),
              h('div', { className: 'pm-list' }, state.servers.map(server => {
                const locked = server.disabledByEnv || server.disabledInFile
                const checked = !server.disabledByConfig && !locked
                const unregistered = checked && !server.skippedReason && !server.active
                return h('div', { key: server.name, className: 'pm-row' },
                  h('div', { className: 'pm-row-main' },
                    h('div', { className: 'pm-row-top' },
                      h('span', { className: 'pm-name' }, server.name),
                      server.transport && h('span', { className: 'pm-transport' }, server.transport),
                      server.active && h(Tag, { tone: 'success' }, t('active')),
                      unregistered && h(Tag, { tone: state.reloading ? 'quiet' : 'danger' }, t(state.reloading ? 'pending' : 'unregistered')),
                      server.disabledByEnv && h(Tag, { tone: 'quiet' }, t('disabledEnv')),
                      server.disabledInFile && h(Tag, { tone: 'quiet' }, t('disabledFile')),
                      !server.active && server.disabledByConfig && h(Tag, { tone: 'quiet' }, t('disabled')),
                      server.skippedReason && h(Tag, { tone: 'danger' }, t('skipped'))),
                    server.disabledByEnv && h('div', { className: 'pm-lock' }, t('lockedEnv')),
                    !server.disabledByEnv && server.disabledInFile && h('div', { className: 'pm-lock' }, t('lockedFile')),
                    unregistered && !state.reloading && h('div', { className: 'pm-reason is-error', role: 'alert' },
                      t(failures.get(server.name) ?? 'registrationRejected')),
                    server.skippedReason && h('div', { className: 'pm-reason is-error' }, server.skippedReason)),
                  h(Tooltip, {
                    label: server.disabledByEnv ? t('disabledEnv') : t('disabledFile'),
                    side: 'left',
                    portal: true,
                    disabled: !locked,
                  },
                  h('span', { className: 'pm-switch-wrap' },
                    h(Switch, {
                      checked,
                      disabled: busy || locked,
                      label: server.name,
                      onChange: next => void toggleServer(server.name, next),
                    }))))
              }))))
        }

        const translate = ctx.locale.bind(NS)

        function SettingsIcon({ size = 16 }) {
          return h('svg', {
            width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
          },
          h('rect', { x: 2.25, y: 2.75, width: 11.5, height: 10.5, rx: 2, vectorEffect: 'non-scaling-stroke' }),
          h('path', { d: 'M5 6.25 7.25 8 5 9.75', vectorEffect: 'non-scaling-stroke' }),
          h('path', { d: 'M8.5 9.75h2.5', vectorEffect: 'non-scaling-stroke' }))
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 145,
          label: () => translate('title'),
          locale: NS,
        }, Settings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, SettingsIcon))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.pm-wrap{display:flex;flex-direction:column;gap:12px;padding:4px 0;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13)}
.pm-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.pm-head>div:first-child{min-width:0}
.pm-head .pm-hint{margin:4px 0 0}
.pm-head>:last-child{white-space:nowrap;flex-shrink:0}
.pm-title{margin:0;font-size:18px;font-weight:600;line-height:24px}
.pm-group-label{margin:4px 0 6px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.pm-hint{color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.pm-file{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.pm-list{min-width:0;padding:14px 16px;background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px)}
.pm-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.pm-row+.pm-row{margin-top:12px;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l2)}
.pm-row-main{display:flex;flex-direction:column;gap:3px;min-width:0}
.pm-row-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.pm-name{font-size:14px;font-weight:500;overflow-wrap:anywhere}
.pm-transport{font-size:11px;color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}
.pm-lock{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.pm-reason{font-size:12px;color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.pm-reason.is-error{color:var(--dsw-alias-state-error-primary)}
.pm-error{font-size:12px;color:var(--dsw-alias-state-error-primary)}
.pm-sync{font-size:12px;line-height:18px;color:var(--dsw-alias-state-success-primary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);overflow-wrap:anywhere}
.pm-switch-wrap{display:inline-flex;flex:none;margin-inline-start:auto}
@media (max-width:767px){.pm-head{flex-wrap:wrap}.pm-row{gap:8px}.pm-row-main{overflow-wrap:anywhere}}
@media (pointer:coarse){.pm-head button{min-height:44px}.pm-row{min-height:44px}.pm-switch-wrap button{position:relative}.pm-switch-wrap button::after{content:"";position:absolute;inset:50% auto auto 50%;width:max(100%,44px);height:44px;transform:translate(-50%,-50%)}}
` },
    },
  }),
})
