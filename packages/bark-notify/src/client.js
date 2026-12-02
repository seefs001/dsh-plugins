window.__ModuleLoader__.load({
  id: 'dsh-bark-notify',
  factory(require) {
    const React = require('react')
    const {
      Button,
      DisclosureRow,
      IconChevronDownOutlineRegular,
      IconLinkOutlineRegular,
      IconRefreshOutlineRegular,
      IconSlidersTwoOutlineRegular,
      Input,
      Menu,
      SettingsSecretField,
      SettingsValueField,
      Switch,
      Tooltip,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'bark-notify'

    const en = {
      title: 'Bark notifications',
      hint: 'Sends a Bark push notification when a DSH agent pauses for your answer, plan review, or tool approval. The device key is stored only in Host credentials, never in cordis.patch.yml.',
      importTitle: 'Quick fill from Bark URL',
      importPlaceholder: 'Paste https://your-bark-host/DEVICE_KEY/{{title}}/{{content}}?sound=alarm&group=...',
      importApply: 'Fill fields',
      importInvalid: 'Could not find a server URL and device key in that URL.',
      importFilled: 'Fields filled. Click Save to store the device key in Host credentials.',
      enabled: 'Enabled',
      serverUrl: 'Server URL',
      deviceKey: 'Device key',
      keyPlaceholderSet: 'Leave blank to keep the saved key',
      keyPlaceholderEmpty: 'Enter your Bark device key',
      keyStatusCreds: 'Saved in Host credentials ({masked})',
      keyStatusEnv: 'Using DSH_BARK_KEY ({masked})',
      keyStatusNone: 'No device key configured yet',
      clearKey: 'Clear saved key',
      clearKeyConfirm: 'Confirm clear',
      cancel: 'Cancel',
      loading: 'Loading settings…',
      method: 'Request mode',
      methodGet: 'GET path template (/<key>/<title>/<content>)',
      methodPost: 'POST JSON (/<key>)',
      triggersTitle: 'Notify on',
      notifyQuestions: 'Questions, plan reviews, and UI approvals',
      notifyApprovals: 'Tool permission approvals',
      notifyErrors: 'Agent turn errors',
      notifyFinished: 'Top-level turn completions',
      notifyAcp: 'External ACP CLI approvals and questions',
      delay: 'Delay',
      delayOff: 'Off',
      delaySeconds: 'Delay in seconds',
      seconds: 's',
      delayHint: 'Off sends immediately. With a delay, nothing is sent if you answer or cancel before it ends.',
      advanced: 'Advanced',
      sound: 'Sound',
      soundDefault: 'Default',
      group: 'Group',
      includeContent: 'Include question/tool summary in body',
      openUrl: 'Click-through URL (optional)',
      openUrlPlaceholder: 'For example http://127.0.0.1:3080',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved.',
      test: 'Send test notification',
      testing: 'Sending test…',
      testSent: 'Test notification sent.',
      testFailed: 'Test failed: ',
      loadFailed: 'Could not load settings: ',
      saveFailed: 'Save failed: ',
      retry: 'Retry',
    }

    const zh = {
      title: 'Bark 通知',
      hint: '当 DSH 智能体提问、提交计划审阅或请求工具权限审批时，顺便向手机发送 Bark 推送。Device Key 只保存在本机 Host 凭据中，不会写入 cordis.patch.yml。',
      importTitle: '从 Bark URL 快速填入',
      importPlaceholder: '粘贴 https://你的域名/DEVICE_KEY/{{title}}/{{content}}?sound=alarm&group=...',
      importApply: '解析填入',
      importInvalid: '未能从该 URL 解析出服务器地址和 Device Key。',
      importFilled: '已填入表单，请点击「保存」将 Device Key 写入 Host 凭据。',
      enabled: '启用通知',
      serverUrl: '服务器地址',
      deviceKey: 'Device Key',
      keyPlaceholderSet: '留空则保留当前已存 Key',
      keyPlaceholderEmpty: '输入 Bark Device Key',
      keyStatusCreds: '已保存在 Host 凭据中（{masked}）',
      keyStatusEnv: '当前读取环境变量 DSH_BARK_KEY（{masked}）',
      keyStatusNone: '尚未配置 Device Key',
      clearKey: '清除已存 Key',
      clearKeyConfirm: '确认清除',
      cancel: '取消',
      loading: '正在读取配置…',
      method: '请求方式',
      methodGet: 'GET 路径模板 (/<key>/<title>/<content>)',
      methodPost: 'POST JSON (/<key>)',
      triggersTitle: '触发场景',
      notifyQuestions: '提问、计划审阅与界面授权',
      notifyApprovals: '工具权限审批',
      notifyErrors: 'Agent 运行出错',
      notifyFinished: '主会话轮次完成',
      notifyAcp: '外部 ACP CLI 审批与提问',
      delay: '延迟推送',
      delayOff: '关闭',
      delaySeconds: '延迟秒数',
      seconds: '秒',
      delayHint: '关闭表示立即推送；设置延迟后，若你在延迟结束前处理完或取消，则不发通知。',
      advanced: '高级选项',
      sound: '铃声',
      soundDefault: '默认',
      group: '分组 (group)',
      includeContent: '正文包含问题或审批摘要',
      openUrl: '点击通知跳转链接（可选）',
      openUrlPlaceholder: '例如 http://127.0.0.1:3080',
      save: '保存',
      saving: '保存中…',
      saved: '已保存。',
      test: '发送测试通知',
      testing: '发送中…',
      testSent: '测试通知已发送。',
      testFailed: '测试失败：',
      loadFailed: '读取配置失败：',
      saveFailed: '保存失败：',
      retry: '重试',
    }

    const CSS = `
.bn{display:flex;flex-direction:column;gap:12px;padding:4px 0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.bn-title{margin:0;font-size:14px;line-height:20px;font-weight:500}
.bn-hint,.bn-note{color:var(--dsw-alias-label-secondary);line-height:20px}
.bn-note.ok{color:var(--dsw-alias-state-success-primary)}
.bn-note.warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.bn-note.err{color:var(--dsw-alias-state-error-primary)}
.bn-row{display:grid;grid-template-columns:132px minmax(0,380px);gap:8px;align-items:center}
.bn-row>span{color:var(--dsw-alias-label-secondary)}
.bn-fields{max-width:520px}
.bn-switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:520px;min-height:28px;cursor:pointer}
.bn-row:has([role=switch]){cursor:pointer}
.bn-switch-row:has([role=switch]:disabled),.bn-row:has([role=switch]:disabled){cursor:default}
.bn-delay{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.bn-delay-input{width:84px}
.bn-select-menu{width:100%;min-width:0}
.bn-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.bn-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bn-select-chev{flex:none;color:var(--dsw-alias-label-tertiary)}
.bn-advanced-body{padding-top:10px}
.bn-import{display:flex;gap:8px;align-items:center;max-width:520px}
.bn-import-input{flex:1;min-width:0}
.bn-section{display:flex;flex-direction:column;gap:10px;padding-top:14px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1)}
.bn-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.bn-tip-wrap{display:inline-flex}
@media (max-width:580px){.bn-row{grid-template-columns:1fr}.bn-import{flex-direction:column;align-items:stretch}}
`

    async function getJson(path, init) {
      const r = await fetch(path, { ...init, headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}) } })
      let data = null
      try { data = await r.json() } catch {}
      if (!r.ok) throw new Error(data?.message ?? `HTTP ${r.status}`)
      return data
    }

    function parseBarkUrlTemplate(raw) {
      let url
      try { url = new URL(String(raw ?? '').trim()) } catch { return null }
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
      const segments = url.pathname.split('/').filter(Boolean)
      const key = segments[0] ? decodeURIComponent(segments[0]) : ''
      if (!key || /\{\{.*\}\}/.test(key)) return null
      const patch = { serverUrl: url.origin, deviceKey: key }
      const sound = url.searchParams.get('sound')
      if (sound !== null) patch.sound = sound
      const group = url.searchParams.get('group')
      if (group !== null) patch.group = group
      const openUrl = url.searchParams.get('url')
      if (openUrl !== null) patch.openUrl = openUrl
      return patch
    }

    const DEFAULTS = {
      enabled: true,
      serverUrl: 'https://api.day.app',
      method: 'get',
      notifyQuestions: true,
      notifyApprovals: true,
      notifyErrors: true,
      notifyFinished: false,
      notifyAcp: true,
      delayMs: 0,
      sound: 'alarm',
      group: 'dsh',
      includeContent: true,
      openUrl: '',
      hasKey: false,
      maskedKey: '',
      keySource: 'none',
    }

    function normalize(s) {
      if (!s || typeof s !== 'object') return { ...DEFAULTS }
      return {
        enabled: s.enabled !== false,
        serverUrl: typeof s.serverUrl === 'string' && s.serverUrl ? s.serverUrl : DEFAULTS.serverUrl,
        method: s.method === 'post' ? 'post' : 'get',
        notifyQuestions: s.notifyQuestions !== false,
        notifyApprovals: s.notifyApprovals !== false,
        notifyErrors: s.notifyErrors !== false,
        notifyFinished: s.notifyFinished === true,
        notifyAcp: s.notifyAcp !== false,
        delayMs: Number.isInteger(s.delayMs) && s.delayMs >= 0 ? s.delayMs : 0,
        sound: typeof s.sound === 'string' ? s.sound : DEFAULTS.sound,
        group: typeof s.group === 'string' ? s.group : DEFAULTS.group,
        includeContent: s.includeContent !== false,
        openUrl: typeof s.openUrl === 'string' ? s.openUrl : '',
        hasKey: s.hasKey === true,
        maskedKey: typeof s.maskedKey === 'string' ? s.maskedKey : '',
        keySource: typeof s.keySource === 'string' ? s.keySource : 'none',
      }
    }

    const SOUNDS = ['alarm', 'anticipate', 'bell', 'birdsong', 'bloom', 'calypso', 'chime', 'choo', 'descent', 'electronic', 'fanfare', 'glass', 'gotosleep', 'healthnotification', 'horn', 'ladder', 'mailsent', 'minuet', 'multiwayinvitation', 'newmail', 'newsflash', 'noir', 'paymentsuccess', 'shake', 'sherwoodforest', 'silence', 'spell', 'suspense', 'telegraph', 'tiptoes', 'typewriters', 'update']
    const DELAY_PRESETS = [0, 3, 10, 30]
    const MAX_DELAY_SECONDS = 600

    const FIELDS = ['enabled', 'serverUrl', 'method', 'notifyQuestions', 'notifyApprovals', 'notifyErrors', 'notifyFinished', 'notifyAcp', 'delayMs', 'sound', 'group', 'includeContent', 'openUrl']

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'bark-notify: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.textContent = CSS
          document.head.append(style)
          return () => style.remove()
        }, 'bark-notify: styles')
        const t = ctx.locale.bind(NS)

        function NativeSelect({ value, options, onChange, disabled, ariaLabel, placeholder, maxVisibleRows = 10 }) {
          const [open, setOpen] = React.useState(false)
          const triggerRef = React.useRef(null)
          const shown = open && !disabled
          const list = Array.isArray(options) ? options : []
          const items = list.map((opt, idx) => (
            opt.type === 'separator' || opt.type === 'label'
              ? { type: opt.type, id: opt.id ?? `${opt.type}-${idx}`, ...(opt.text !== undefined ? { text: opt.text } : {}) }
              : { id: String(opt.value), label: opt.label, ...(opt.disabled ? { disabled: true } : {}) }
          ))
          const selectedId = value == null ? '' : String(value)
          const active = list.find(opt => !opt.type && String(opt.value) === selectedId)
          const displayLabel = active ? active.label : (placeholder ?? selectedId)
          return h(Menu, {
            open: shown,
            onClose: () => setOpen(false),
            items,
            selectedId,
            onSelect: id => {
              setOpen(false)
              triggerRef.current?.focus({ preventScroll: true })
              if (id !== selectedId && typeof onChange === 'function') onChange(id)
            },
            portal: true,
            autoFocus: true,
            minWidthFromAnchor: true,
            maxVisibleRows,
            className: 'bn-select-menu',
            anchor: h(Button, {
              ref: triggerRef,
              variant: 'outline',
              size: 'sm',
              className: 'bn-select-btn',
              disabled: Boolean(disabled),
              'aria-label': ariaLabel,
              'aria-haspopup': 'menu',
              'aria-expanded': shown,
              onClick: () => setOpen(prev => !prev),
            },
            h('span', { className: 'bn-select-label' }, displayLabel),
            h(IconChevronDownOutlineRegular, { size: 14, className: 'bn-select-chev', 'aria-hidden': true })),
          })
        }

        function Settings() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const [saved, setSaved] = React.useState(null)
          const [draft, setDraft] = React.useState(null)
          const [deviceKey, setDeviceKey] = React.useState('')
          const [importText, setImportText] = React.useState('')
          const [confirmingClear, setConfirmingClear] = React.useState(false)
          const [advancedOpen, setAdvancedOpen] = React.useState(false)
          const [status, setStatus] = React.useState({ kind: 'idle' })

          const load = React.useCallback(() => {
            setStatus({ kind: 'idle' })
            getJson('bark-notify/state')
              .then(raw => { const s = normalize(raw); setSaved(s); setDraft(s); setDeviceKey('') })
              .catch(e => setStatus({ kind: 'loadError', message: e.message }))
          }, [])

          React.useEffect(() => { load() }, [load])

          const val = draft ?? DEFAULTS
          const busy = status.kind === 'saving' || status.kind === 'testing' || saved === null
          const dirty = saved !== null && (deviceKey.trim() !== '' || FIELDS.some(f => saved[f] !== val[f]))
          const patch = change => { setDraft(d => ({ ...(d ?? DEFAULTS), ...change })); setStatus({ kind: 'idle' }) }

          const applyImport = () => {
            const parsed = parseBarkUrlTemplate(importText)
            if (!parsed) {
              setStatus({ kind: 'err', message: t('importInvalid') })
              return
            }
            const { deviceKey: parsedKey, ...rest } = parsed
            setDraft(d => ({ ...(d ?? DEFAULTS), ...rest }))
            setDeviceKey(parsedKey)
            setStatus({ kind: 'info', message: t('importFilled') })
          }

          const save = async () => {
            setStatus({ kind: 'saving' })
            try {
              const payload = {
                ...Object.fromEntries(FIELDS.map(f => [f, val[f]])),
                ...(deviceKey.trim() !== '' ? { deviceKey: deviceKey.trim() } : {}),
              }
              const next = normalize(await getJson('bark-notify/set', { method: 'POST', body: JSON.stringify(payload) }))
              setSaved(next)
              setDraft(next)
              setDeviceKey('')
              setStatus({ kind: 'ok', message: t('saved') })
            } catch (e) {
              setStatus({ kind: 'err', message: t('saveFailed') + e.message })
            }
          }

          const clearKey = async () => {
            setConfirmingClear(false)
            setStatus({ kind: 'saving' })
            try {
              const base = saved ?? DEFAULTS
              const payload = { ...Object.fromEntries(FIELDS.map(f => [f, base[f]])), clearKey: true }
              const next = normalize(await getJson('bark-notify/set', { method: 'POST', body: JSON.stringify(payload) }))
              setSaved(next)
              setDeviceKey('')
              setStatus({ kind: 'ok', message: t('saved') })
            } catch (e) {
              setStatus({ kind: 'err', message: t('saveFailed') + e.message })
            }
          }

          const testPush = async () => {
            setStatus({ kind: 'testing' })
            try {
              const payload = {
                ...Object.fromEntries(FIELDS.map(f => [f, val[f]])),
                ...(deviceKey.trim() !== '' ? { deviceKey: deviceKey.trim() } : {}),
              }
              await getJson('bark-notify/test', { method: 'POST', body: JSON.stringify(payload) })
              setStatus({ kind: 'ok', message: t('testSent') })
            } catch (e) {
              setStatus({ kind: 'err', message: t('testFailed') + e.message })
            }
          }

          const keyStatus = saved === null
            ? t('loading')
            : saved.keySource === 'credentials'
              ? t('keyStatusCreds', { masked: saved.maskedKey })
              : saved.keySource === 'env'
                ? t('keyStatusEnv', { masked: saved.maskedKey })
                : t('keyStatusNone')

          const soundOptions = [
            { value: '', label: t('soundDefault') },
            ...(val.sound !== '' && !SOUNDS.includes(val.sound) ? [{ value: val.sound, label: val.sound }] : []),
            ...SOUNDS.map(sound => ({ value: sound, label: sound })),
          ]
          const methodOptions = [
            { value: 'get', label: t('methodGet') },
            { value: 'post', label: t('methodPost') },
          ]
          const canTest = Boolean(saved?.hasKey || deviceKey.trim() !== '')

          return h('div', { className: 'bn' },
            h('h4', { className: 'bn-title' }, t('title')),
            h('div', { className: 'bn-hint' }, t('hint')),

            h('div', { className: 'bn-section' },
              h('div', { className: 'bn-hint' }, t('importTitle')),
              h('div', { className: 'bn-import' },
                h(Input, {
                  icon: h(IconLinkOutlineRegular, { size: 14 }),
                  className: 'bn-import-input',
                  type: 'text',
                  value: importText,
                  disabled: busy,
                  'aria-label': t('importTitle'),
                  placeholder: t('importPlaceholder'),
                  onChange: e => setImportText(e.target.value),
                  onKeyDown: e => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && importText.trim() !== '') {
                      e.preventDefault()
                      applyImport()
                    }
                  },
                }),
                h(Button, { variant: 'outline', size: 'sm', disabled: busy || importText.trim() === '', onClick: applyImport }, t('importApply')))),

            h('div', { className: 'bn-section' },
              h('label', { className: 'bn-row' },
                h('span', null, t('enabled')),
                h(Switch, { checked: val.enabled, disabled: busy, label: t('enabled'), onChange: enabled => patch({ enabled }) })),
              h('div', { className: 'bn-fields' },
                h(SettingsValueField, {
                  id: 'bn-server-url',
                  label: t('serverUrl'),
                  text: val.serverUrl,
                  disabled: busy,
                  onEdit: serverUrl => patch({ serverUrl }),
                }),
                h(SettingsSecretField, {
                  id: 'bn-device-key',
                  label: t('deviceKey'),
                  text: deviceKey,
                  disabled: busy,
                  configured: Boolean(saved?.hasKey),
                  stateLabel: keyStatus,
                  hint: saved?.hasKey ? t('keyPlaceholderSet') : t('keyPlaceholderEmpty'),
                  onEdit: next => { setDeviceKey(next); setStatus({ kind: 'idle' }) },
                })),
              saved?.keySource === 'credentials'
                ? h('div', { className: 'bn-actions' },
                  confirmingClear
                    ? h(React.Fragment, null,
                      h(Button, { variant: 'primary', size: 'sm', disabled: busy, onClick: () => void clearKey() }, t('clearKeyConfirm')),
                      h(Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: () => setConfirmingClear(false) }, t('cancel')))
                    : h(Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: () => setConfirmingClear(true) }, t('clearKey')))
                : null),

            h('div', { className: 'bn-section' },
              h('div', { className: 'bn-hint' }, t('triggersTitle')),
              h('label', { className: 'bn-switch-row' },
                h('span', null, t('notifyQuestions')),
                h(Switch, { checked: val.notifyQuestions, disabled: busy, label: t('notifyQuestions'), onChange: notifyQuestions => patch({ notifyQuestions }) })),
              h('label', { className: 'bn-switch-row' },
                h('span', null, t('notifyApprovals')),
                h(Switch, { checked: val.notifyApprovals, disabled: busy, label: t('notifyApprovals'), onChange: notifyApprovals => patch({ notifyApprovals }) })),
              h('label', { className: 'bn-switch-row' },
                h('span', null, t('notifyErrors')),
                h(Switch, { checked: val.notifyErrors, disabled: busy, label: t('notifyErrors'), onChange: notifyErrors => patch({ notifyErrors }) })),
              h('label', { className: 'bn-switch-row' },
                h('span', null, t('notifyFinished')),
                h(Switch, { checked: val.notifyFinished, disabled: busy, label: t('notifyFinished'), onChange: notifyFinished => patch({ notifyFinished }) })),
              h('label', { className: 'bn-switch-row' },
                h('span', null, t('notifyAcp')),
                h(Switch, { checked: val.notifyAcp, disabled: busy, label: t('notifyAcp'), onChange: notifyAcp => patch({ notifyAcp }) })),
              h('label', { className: 'bn-switch-row' },
                h('span', null, t('includeContent')),
                h(Switch, { checked: val.includeContent, disabled: busy, label: t('includeContent'), onChange: includeContent => patch({ includeContent }) })),
              h('div', { className: 'bn-row', role: 'group', 'aria-label': t('delay') },
                h('span', null, t('delay')),
                h('div', { className: 'bn-delay' },
                  DELAY_PRESETS.map(sec => {
                    const active = val.delayMs === sec * 1000
                    return h(Button, {
                      key: sec,
                      variant: active ? 'primary' : 'outline',
                      size: 'sm',
                      disabled: busy,
                      'aria-pressed': active,
                      onClick: () => patch({ delayMs: sec * 1000 }),
                    }, sec === 0 ? t('delayOff') : `${sec}${t('seconds')}`)
                  }),
                  h(Input, {
                    className: 'bn-delay-input',
                    type: 'number',
                    min: 0,
                    max: MAX_DELAY_SECONDS,
                    step: 1,
                    value: val.delayMs / 1000,
                    disabled: busy,
                    'aria-label': t('delaySeconds'),
                    onChange: e => patch({ delayMs: Math.round(Math.max(0, Math.min(MAX_DELAY_SECONDS, Number(e.target.value) || 0)) * 1000) }),
                  }),
                  h('span', { className: 'bn-hint' }, t('seconds')))),
              h('div', { className: 'bn-hint' }, t('delayHint')),
              h('div', { className: 'bn-row' },
                h('span', null, t('sound')),
                h(NativeSelect, {
                  value: val.sound,
                  options: soundOptions,
                  disabled: busy,
                  ariaLabel: t('sound'),
                  onChange: sound => patch({ sound }),
                })),
              h('div', { className: 'bn-fields' },
                h(SettingsValueField, {
                  id: 'bn-group',
                  label: t('group'),
                  text: val.group,
                  disabled: busy,
                  onEdit: group => patch({ group }),
                }),
                h(SettingsValueField, {
                  id: 'bn-open-url',
                  label: t('openUrl'),
                  text: val.openUrl,
                  placeholder: t('openUrlPlaceholder'),
                  disabled: busy,
                  onEdit: openUrl => patch({ openUrl }),
                }))),

            h('div', { className: 'bn-section' },
              h(DisclosureRow, {
                icon: h(IconSlidersTwoOutlineRegular, { size: 14 }),
                title: t('advanced'),
                open: advancedOpen,
                expandable: true,
                expandOnRowClick: true,
                keepContentWhenOpen: true,
                onToggle: () => setAdvancedOpen(v => !v),
              },
              advancedOpen
                ? h('div', { className: 'bn-advanced-body' },
                  h('div', { className: 'bn-row' },
                    h('span', null, t('method')),
                    h(NativeSelect, {
                      value: val.method,
                      options: methodOptions,
                      disabled: busy,
                      ariaLabel: t('method'),
                      onChange: method => patch({ method }),
                    })))
                : null)),

            h('div', { className: 'bn-actions' },
              h(Button, { variant: 'primary', size: 'sm', disabled: busy || !dirty, onClick: save },
                status.kind === 'saving' ? t('saving') : t('save')),
              h(Tooltip, { label: keyStatus, side: 'top', portal: true, disabled: canTest },
                h('span', { className: 'bn-tip-wrap' },
                  h(Button, { variant: 'outline', size: 'sm', disabled: busy || !canTest, onClick: testPush },
                    status.kind === 'testing' ? t('testing') : t('test')))),
              status.kind === 'ok' ? h('span', { className: 'bn-note ok' }, status.message) : null,
              status.kind === 'info' ? h('span', { className: 'bn-note' }, status.message) : null,
              status.kind === 'loadError' ? h('span', { className: 'bn-note err', role: 'alert' }, t('loadFailed') + status.message, ' ',
                h(Button, { variant: 'outline', size: 'sm', icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: load }, t('retry'))) : null,
              status.kind === 'err' ? h('span', { className: 'bn-note err', role: 'alert' }, status.message) : null))
        }

        function SettingsIcon({ size = 16 }) {
          return h('svg', {
            width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
          },
          h('path', { d: 'M8 2.25a3.75 3.75 0 0 0-3.75 3.75v3l-1.5 1.85v.9h10.5v-.9L11.75 9V6A3.75 3.75 0 0 0 8 2.25Z' }),
          h('path', { d: 'M6.4 13a1.75 1.75 0 0 0 3.2 0' }))
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 135,
          label: () => t('title'),
          locale: NS,
        }, Settings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, SettingsIcon))
      },
    }
  },
})
