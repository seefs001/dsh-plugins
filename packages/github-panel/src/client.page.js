window.__ModuleLoader__.load({
  id: 'dsh-github-panel',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { Button, Switch } = require('@deepseek-ai/dsh-client-ui-primitives')

    const PAGE_DICTS = {
      en: {
        cfgTitle: 'GitHub',
        cfgHint: 'Configure allowed hosts and owner-approved PR write safety.',
        cfgHosts: 'Allowed hosts',
        cfgFormat: 'Enter one hostname per line, or separate them with commas.',
        cfgWriteTitle: 'Owner-approved PR write actions',
        cfgWriteHint: 'Allow PR comment, review, merge, and rerun actions only after explicit owner approval (never exposed as LLM tools). Turn off as a hard circuit breaker.',
        cfgAccounts: 'Expected GitHub account per host',
        cfgAccountsFormat: 'Optional safety lock, one per line as host=username (for example: github.com=octocat). Writes fail if gh is signed into a different account.',
        cfgSave: 'Save',
        cfgSaving: 'Saving…',
        cfgSaved: 'GitHub settings saved.',
        cfgFailed: 'Could not save settings: ',
        cfgInvalid: 'The configuration response could not be verified.',
      },
      zh: {
        cfgTitle: 'GitHub',
        cfgHint: '配置允许的 GitHub 主机及受主人审批保护的 PR 写操作安全项。',
        cfgHosts: '允许的主机',
        cfgFormat: '每行填写一个主机名，或用逗号分隔。',
        cfgWriteTitle: '允许主人审批的 PR 写操作',
        cfgWriteHint: '仅在主人显式点击确认后允许执行 PR 评论、审阅、合入与重跑 CI（绝不暴露为模型工具）；关闭可作为硬断路器。',
        cfgAccounts: '按主机锁定预期 GitHub 账号',
        cfgAccountsFormat: '可选防错号锁，每行填一条 主机=用户名（如 github.com=octocat）。若当前 gh 登录账号不符，写操作会直接拒绝。',
        cfgSave: '保存',
        cfgSaving: '保存中…',
        cfgSaved: 'GitHub 设置已保存。',
        cfgFailed: '保存设置失败：',
        cfgInvalid: '无法确认配置响应。',
      },
    }

    const formatAccountsMap = map => {
      if (!map || typeof map !== 'object' || Array.isArray(map)) return ''
      return Object.entries(map)
        .filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && k.trim() && v.trim())
        .toSorted(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k.trim().toLowerCase()}=${v.trim()}`)
        .join('\n')
    }

    const parseAccountsText = text => {
      const out = {}
      for (const rawLine of String(text ?? '').split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line) continue
        const sepIdx = line.indexOf('=') >= 0 ? line.indexOf('=') : line.indexOf(':')
        if (sepIdx <= 0) continue
        const host = line.slice(0, sepIdx).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '')
        const account = line.slice(sepIdx + 1).trim().replace(/^@+/, '')
        if (host && account) out[host] = account
      }
      return out
    }

    function ConfigPanel({ t: baseT, locale }) {
      const dict = typeof locale === 'string' && locale.toLowerCase().startsWith('zh') ? PAGE_DICTS.zh : PAGE_DICTS.en
      const t = key => dict[key] ?? baseT?.(key) ?? PAGE_DICTS.en[key] ?? key
      const [text, setText] = React.useState('')
      const [accountsText, setAccountsText] = React.useState('')
      const [enableWrite, setEnableWrite] = React.useState(true)
      const [savedSnap, setSavedSnap] = React.useState(null)
      const [attempt, setAttempt] = React.useState(0)
      const [loading, setLoading] = React.useState(true)
      const hosts = text.split(/[\s,]+/).filter(Boolean)
      const expectedAccountByHost = parseAccountsText(accountsText)
      const normAccountsStr = formatAccountsMap(expectedAccountByHost)
      const dirty = savedSnap !== null && (
        hosts.join('\n') !== savedSnap.hosts
        || enableWrite !== savedSnap.enableWrite
        || normAccountsStr !== savedSnap.accounts
      )
      const [busy, setBusy] = React.useState(false)
      const [status, setStatus] = React.useState({ tone: '', text: '' })

      const readConfig = async res => {
        const json = await res.json().catch(() => null)
        const values = json?.value?.hosts
        if (!res.ok || !json?.ok || !Array.isArray(values) || !values.every(v => typeof v === 'string')) {
          throw new Error(json?.message || (res.ok ? t('cfgInvalid') : `HTTP ${res.status}`))
        }
        return {
          hosts: values.join('\n'),
          enableWrite: json.value.enableWriteActions !== false,
          accounts: formatAccountsMap(json.value.expectedAccountByHost),
        }
      }

      React.useEffect(() => {
        let active = true
        setLoading(true)
        fetch('github-panel/config', { cache: 'no-store' })
          .then(readConfig)
          .then(saved => {
            if (!active) return
            setSavedSnap(saved)
            setText(saved.hosts)
            setEnableWrite(saved.enableWrite)
            setAccountsText(saved.accounts)
          })
          .catch(() => { if (active) setSavedSnap(null) })
          .finally(() => { if (active) setLoading(false) })
        return () => { active = false }
      }, [attempt])

      const save = async () => {
        if (!dirty || busy) return
        setBusy(true)
        setStatus({ tone: '', text: '' })
        try {
          const res = await fetch('github-panel/config', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              hosts,
              enableWriteActions: enableWrite,
              expectedAccountByHost,
            }),
          })
          const saved = await readConfig(res)
          setSavedSnap(saved)
          setText(saved.hosts)
          setEnableWrite(saved.enableWrite)
          setAccountsText(saved.accounts)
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
              id: 'ghp-cfg-hosts', value: text, disabled: savedSnap === null || busy, 'aria-describedby': 'ghp-cfg-format',
              onChange: e => { setText(e.target.value); setStatus({ tone: '', text: '' }) },
            }),
            h('div', { className: 'ghp-cfg-hint', id: 'ghp-cfg-format' }, t('cfgFormat')),
            loading && h('span', { role: 'status' }, t('cfgLoading')),
            !loading && savedSnap === null && h('div', { role: 'alert', className: 'ghp-cfg-err' },
              t('cfgLoadFailed'), ' ',
              h(Button, { size: 'sm', variant: 'outline', onClick: () => setAttempt(n => n + 1) }, t('retry'))),
            status.text && h('span', { className: status.tone === 'err' ? 'ghp-cfg-err' : 'ghp-cfg-ok', role: status.tone === 'err' ? 'alert' : 'status' }, status.text))),
        h('section', { className: 'ghp-cfg-group' },
          h('div', { className: 'ghp-cfg-card' },
            h('div', { className: 'ghp-cfg-row' },
              h('div', { className: 'ghp-cfg-row-copy' },
                h('div', { className: 'ghp-cfg-row-title' }, t('cfgWriteTitle')),
                h('div', { className: 'ghp-cfg-hint' }, t('cfgWriteHint'))),
              h(Switch, {
                checked: enableWrite,
                disabled: savedSnap === null || busy,
                label: t('cfgWriteTitle'),
                onChange: next => { setEnableWrite(Boolean(next)); setStatus({ tone: '', text: '' }) },
              })),
            h('label', { className: 'ghp-cfg-label', htmlFor: 'ghp-cfg-accounts' }, t('cfgAccounts')),
            h('textarea', {
              id: 'ghp-cfg-accounts',
              value: accountsText,
              placeholder: 'github.com=username',
              disabled: savedSnap === null || busy,
              'aria-describedby': 'ghp-cfg-accounts-format',
              onChange: e => { setAccountsText(e.target.value); setStatus({ tone: '', text: '' }) },
            }),
            h('div', { className: 'ghp-cfg-hint', id: 'ghp-cfg-accounts-format' }, t('cfgAccountsFormat')))))
    }

    return { ConfigPanel }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `.ghp-cfg{--g1:var(--dsw-alias-label-primary);--g2:var(--dsw-alias-label-secondary);--g3:var(--dsw-alias-label-tertiary);--ge:var(--dsw-alias-state-error-primary);--gb:var(--dsw-alias-state-business-primary);--gr:var(--dsw-radius-sm);--gf:var(--dsw-font-xxs-12);display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0;color:var(--g1);font:var(--dsw-font-xs-13)}.ghp-cfg-header{display:flex;align-items:center;justify-content:space-between;gap:12px}.ghp-cfg-header>div{min-width:0}.ghp-cfg-header .ghp-cfg-hint{margin:4px 0 0}.ghp-cfg-save{flex-shrink:0;white-space:nowrap}.ghp-cfg h2{margin:0;font-size:18px;font-weight:600;line-height:24px}.ghp-cfg-group{min-width:0}.ghp-cfg-hint{font-size:13px;line-height:20px;color:var(--g2)}.ghp-cfg-err{font:var(--gf);color:var(--ge)}.ghp-cfg-ok{font:var(--gf);color:var(--dsw-alias-state-success-primary)}.ghp-cfg-label{display:block;margin:4px 0 6px;font-size:13px;line-height:20px;font-weight:500;color:var(--g2)}.ghp-cfg-card{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}.ghp-cfg-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.ghp-cfg-row-copy{display:flex;flex-direction:column;gap:4px;min-width:0}.ghp-cfg-row-title{font-size:13.5px;line-height:20px;font-weight:500;color:var(--g1)}.ghp-cfg textarea{width:100%;min-height:76px;padding:8px 10px;box-sizing:border-box;border-radius:var(--gr);border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-markdown-code-block);color:inherit;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;line-height:1.6;resize:vertical}.ghp-cfg textarea:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--gb));outline-offset:1px;border-radius:var(--dsw-radius-xs)}@media (max-width:767px){.ghp-cfg-header,.ghp-cfg-row{flex-wrap:wrap}}@media (pointer:coarse){.ghp-cfg button{min-height:44px}.ghp-cfg textarea{font-size:16px}}` },
    },
  }),
})
