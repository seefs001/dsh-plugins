window.__ModuleLoader__.load({
  id: 'dsh-github-panel',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { Button } = require('@deepseek-ai/dsh-client-ui-primitives')

    function ConfigPanel({ t }) {
      const [text, setText] = React.useState('github.com')
      const [savedHosts, setSavedHosts] = React.useState('github.com')
      const [loading, setLoading] = React.useState(true)
      const hosts = text.split(/[\s,]+/).filter(Boolean)
      const dirty = hosts.join('\n') !== savedHosts
      const [busy, setBusy] = React.useState(false)
      const [status, setStatus] = React.useState({ tone: '', text: '' })

      React.useEffect(() => {
        fetch('github-panel/config', { cache: 'no-store' })
          .then(r => r.json())
          .then(json => {
            if (json?.ok && Array.isArray(json.value?.hosts)) {
              const saved = json.value.hosts.join('\n')
              setSavedHosts(saved)
              setText(saved)
            }
          })
          .catch(() => {})
          .finally(() => setLoading(false))
      }, [])

      const save = async () => {
        setBusy(true)
        setStatus({ tone: '', text: '' })
        try {
          const res = await fetch('github-panel/config', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ hosts }),
          })
          const json = await res.json().catch(() => null)
          if (!res.ok || !json?.ok) throw new Error(json?.message || `HTTP ${res.status}`)
          const saved = (json.value?.hosts ?? ['github.com']).join('\n')
          setSavedHosts(saved)
          setText(saved)
          setStatus({ tone: 'ok', text: t('cfgSaved') })
        } catch (err) {
          setStatus({ tone: 'err', text: t('cfgFailed') + (err instanceof Error ? err.message : String(err)) })
        } finally {
          setBusy(false)
        }
      }

      return h('div', { className: 'ghp-cfg' },
        h('header', { className: 'ghp-cfg-header' },
          h('div', null,
            h('h2', null, t('cfgTitle')),
            h('div', { className: 'ghp-cfg-hint' }, t('cfgHint'))),
          h(Button, { size: 'sm', className: 'ghp-cfg-save', variant: 'primary', disabled: loading || busy || !dirty, onClick: () => void save() }, busy ? t('cfgSaving') : t('cfgSave'))),
        h('section', { className: 'ghp-cfg-group' },
          h('label', { className: 'ghp-cfg-label', htmlFor: 'ghp-cfg-hosts' }, t('cfgHosts')),
          h('div', { className: 'ghp-cfg-card' },
            h('textarea', {
              id: 'ghp-cfg-hosts', value: text, disabled: loading || busy, 'aria-describedby': 'ghp-cfg-format',
              onChange: e => { setText(e.target.value); setStatus({ tone: '', text: '' }) },
            }),
            h('div', { className: 'ghp-cfg-hint', id: 'ghp-cfg-format' }, t('cfgFormat')),
            status.text && h('span', { className: status.tone === 'err' ? 'ghp-cfg-err' : 'ghp-cfg-ok', role: status.tone === 'err' ? 'alert' : 'status' }, status.text))))
    }

    return { ConfigPanel }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `.ghp-cfg{--g1:var(--dsw-alias-label-primary);--g2:var(--dsw-alias-label-secondary);--g3:var(--dsw-alias-label-tertiary);--ge:var(--dsw-alias-state-error-primary);--gb:var(--dsw-alias-state-business-primary);--gr:var(--dsw-radius-sm);--gf:var(--dsw-font-xxs-12);display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0;color:var(--g1);font:var(--dsw-font-xs-13)}.ghp-cfg-header{display:flex;align-items:center;justify-content:space-between;gap:12px}.ghp-cfg-header>div{min-width:0}.ghp-cfg-header .ghp-cfg-hint{margin:4px 0 0}.ghp-cfg-save{flex-shrink:0;white-space:nowrap}.ghp-cfg h2{margin:0;font-size:18px;font-weight:600;line-height:24px}.ghp-cfg-group{min-width:0}.ghp-cfg-hint{font-size:13px;line-height:20px;color:var(--g2)}.ghp-cfg-err{font:var(--gf);color:var(--ge)}.ghp-cfg-ok{font:var(--gf);color:var(--dsw-alias-state-success-primary)}.ghp-cfg-label{display:block;margin:4px 0 6px;font-size:13px;line-height:20px;font-weight:500;color:var(--g2)}.ghp-cfg-card{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}.ghp-cfg textarea{width:100%;min-height:76px;padding:8px 10px;box-sizing:border-box;border-radius:var(--gr);border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-markdown-code-block);color:inherit;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;line-height:1.6;resize:vertical}.ghp-cfg textarea:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--gb));outline-offset:1px;border-radius:var(--dsw-radius-xs)}@media (max-width:767px){.ghp-cfg-header{flex-wrap:wrap}}@media (pointer:coarse){.ghp-cfg button{min-height:44px}.ghp-cfg textarea{font-size:16px}}` },
    },
  }),
})
