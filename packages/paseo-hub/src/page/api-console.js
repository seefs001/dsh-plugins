import React from 'react'
import {
  Button, DiffBlock, Input, JsonBlock, SegmentedTabs, Switch, Tag,
  IconCloseOutlineRegular, IconCopyOutlineRegular, IconPlusOutlineRegular,
  IconRefreshOutlineRegular, IconSettingsOutlineRegular, IconWarningTriangleOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { hasLocaleKey } from './i18n.js'
import {
  DiffToggleButton, DiffView, Pager, SearchBox, SelectMenu, StatusTag, StructuredResources,
  useApp, useDebounced, useSlashFocus,
} from './primitives.js'
import {
  apiRequest, buildDefaultInputs, diffFileLists, parseTriggerYamlMeta,
  randomUuid, request, resolveMcpEndpoint,
} from './utils.js'

const h = React.createElement

const emptyDraft = {
  actor: 'automation', input: '', inputJson: false, projectSlug: '', expectedVersionId: '', intent: null,
}

function inputSummary(input, tf) {
  if (typeof input === 'string') return tf('dispatchChars', { n: input.length })
  if (Array.isArray(input)) return tf('dispatchItems', { n: input.length })
  if (input && typeof input === 'object') return tf('dispatchFields', { n: Object.keys(input).length })
  return typeof input
}

export function ApiConsole({ data, initial, drafts, setDrafts }) {
  const { t, tf, confirm, copy, nonce, goto, diffLabels } = useApp()
  const formatBad = React.useCallback(status => tf('badResponse', { status }), [tf])
  const callApi = React.useCallback(args => apiRequest(args, formatBad), [formatBad])

  const [saved, setSaved] = React.useState(data.api ?? { configured: false })
  const [showConfig, setShowConfig] = React.useState(() => !data.api?.configured)
  const [origin, setOrigin] = React.useState(data.api?.origin ?? data.hubOrigin ?? '')
  const [apiKey, setApiKey] = React.useState('')
  const [toolWrites, setToolWrites] = React.useState(data.api?.toolWrites === true)
  const [busy, setBusy] = React.useState(false)
  const lock = React.useRef(false)
  const [error, setError] = React.useState(null)
  const [notice, setNotice] = React.useState('')
  const [section, setSection] = React.useState('triggers')
  const [list, setList] = React.useState(null)
  const [query, setQuery] = React.useState('')
  const search = useDebounced(query)
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [selectedTrigger, setSelectedTrigger] = React.useState(null)
  const [triggerRevisionId, setTriggerRevisionId] = React.useState(null)
  const [diffChanges, setDiffChanges] = React.useState(null)
  const [baseYaml, setBaseYaml] = React.useState(null)
  const [showYamlDiff, setShowYamlDiff] = React.useState(false)
  const [journalRunId, setJournalRunId] = React.useState('')
  const [editor, setEditor] = React.useState(false)
  const [yaml, setYaml] = React.useState('')
  const [validated, setValidated] = React.useState(null)
  const [result, setResult] = React.useState(null)
  const [secret, setSecret] = React.useState(null)
  const [manualTriggers, setManualTriggers] = React.useState(null)
  const [triggerYamlCache, setTriggerYamlCache] = React.useState({})
  const [schemaJson, setSchemaJson] = React.useState(null)
  const [resource, setResource] = React.useState(null)
  const [projects, setProjects] = React.useState([])
  const [trigger, setTrigger] = React.useState('')
  const hub = saved.origin
  const { actor, input, inputJson, projectSlug, expectedVersionId, intent } = drafts[hub] ?? emptyDraft
  const updateDraft = patch => setDrafts(prev => ({
    ...prev, [hub]: { ...(prev[hub] ?? emptyDraft), ...patch },
  }))
  const setProjectSlug = value => updateDraft({ projectSlug: value })
  const [bundle, setBundle] = React.useState('{\n  "projectSlug": "default",\n  "files": []\n}')
  const [baseBundle, setBaseBundle] = React.useState(null)
  const [showBundleDiff, setShowBundleDiff] = React.useState(false)
  const [validatedBundle, setValidatedBundle] = React.useState(null)
  const [pendingTrigger, setPendingTrigger] = React.useState(null)

  const clearWorkspaceState = React.useCallback(() => {
    setSelectedTrigger(null)
    setTriggerRevisionId(null)
    setTrigger('')
    setApiKey('')
    setJournalRunId('')
    setPendingTrigger(null)
    setError(null)
    setNotice('')
    setEditor(false)
    setYaml('')
    setBaseYaml(null)
    setValidated(null)
    setShowYamlDiff(false)
    setDiffChanges(null)
    setSecret(null)
    setManualTriggers(null)
    setTriggerYamlCache({})
    setSchemaJson(null)
    setResource(null)
    setProjects([])
    setResult(null)
    setBaseBundle(null)
    setShowBundleDiff(false)
    setValidatedBundle(null)
    setList(null)
  }, [])

  const prevApiOriginRef = React.useRef(data.api?.origin ?? null)
  const prevApiConfiguredRef = React.useRef(Boolean(data.api?.configured))
  React.useEffect(() => {
    const next = data.api ?? { configured: false }
    const nextOrigin = next.origin ?? null
    const nextConfigured = Boolean(next.configured)
    const originChanged = nextOrigin !== prevApiOriginRef.current
    const becameUnconfigured = prevApiConfiguredRef.current && !nextConfigured
    setSaved(prev => (
      prev.configured === next.configured
      && prev.origin === next.origin
      && prev.toolWrites === next.toolWrites
        ? prev
        : next
    ))
    setToolWrites(next.toolWrites === true)
    if (originChanged || becameUnconfigured) {
      clearWorkspaceState()
      setOrigin(nextOrigin ?? data.hubOrigin ?? '')
      if (becameUnconfigured) setShowConfig(true)
    } else if (!nextConfigured && data.hubOrigin) {
      setOrigin(prev => prev || data.hubOrigin)
    }
    prevApiOriginRef.current = nextOrigin
    prevApiConfiguredRef.current = nextConfigured
  }, [data.api?.configured, data.api?.origin, data.api?.toolWrites, data.hubOrigin, clearWorkspaceState])

  const triggerDiffPath = selectedTrigger?.name ? `triggers/${selectedTrigger.name}.yaml` : 'trigger.yaml'
  const triggerDiffs = React.useMemo(() => {
    if (!editor) return []
    if (baseYaml === null) return yaml.trim() ? [{ path: triggerDiffPath, oldText: null, newText: yaml }] : []
    return yaml !== baseYaml ? [{ path: triggerDiffPath, oldText: baseYaml, newText: yaml }] : []
  }, [editor, baseYaml, yaml, triggerDiffPath])
  const bundleDiffs = React.useMemo(() => diffFileLists(baseBundle, bundle), [baseBundle, bundle])
  const diffChangesStale = diffChanges !== null && validated !== yaml
  const inputRef = React.useRef(null)
  useSlashFocus(inputRef)

  React.useEffect(() => setPage(1), [search])
  React.useEffect(() => {
    if (!saved.configured) { setList(null); return }
    let alive = true
    callApi({ action: 'triggers', query: search, page, pageSize }).then(value => {
      if (alive && value.origin === saved.origin) setList(value)
    }).catch(e => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [saved, search, page, pageSize, nonce, callApi])

  const job = React.useCallback(async fn => {
    if (lock.current) return t('apiBusy')
    lock.current = true
    setBusy(true); setError(null); setNotice('')
    try { await fn(); return null } catch (e) { setError(e.message); return e.message }
    finally { lock.current = false; setBusy(false) }
  }, [t])

  const reloadList = React.useCallback(async () => {
    const value = await callApi({ action: 'triggers', query: search, page, pageSize })
    if (value.origin === prevApiOriginRef.current) setList(value)
  }, [callApi, search, page, pageSize])

  const makeTemplate = () => {
    const defaultCwd = data.config?.sharedProjectPaths?.[0] || '/path/to/project'
    setSelectedTrigger(null)
    setTriggerRevisionId(null)
    setDiffChanges(null)
    setBaseYaml(null)
    setShowYamlDiff(false)
    setEditor(true); setValidated(null); setResult(null)
    setYaml(`name: manual-task\nenabled: true\non:\n  manual.run: {}\nrun:\n  target: { daemon: ${data.slug ?? 'my-daemon'}, cwd: ${defaultCwd} }\n  agent:\n    provider: dsh\n    mode: ${data.defaultModeId ?? 'workspace-write'}\n  prompt: "Complete the task and call hub.finish_execution."\n  max_runtime: 1h\n  idle_timeout: 5m\n`)
  }

  const openTrigger = React.useCallback(item => job(async () => {
    const value = await callApi({ action: 'get-trigger', name: item.id })
    if (value.origin !== prevApiOriginRef.current) return
    const loadedYaml = value.trigger?.yaml ?? ''
    const loadedName = value.trigger?.name ?? item.name ?? item.id
    setSelectedTrigger(value.trigger ?? item)
    setTriggerRevisionId(value.trigger?.revisionId ?? item.revisionId ?? null)
    setDiffChanges(null)
    setBaseYaml(loadedYaml)
    setShowYamlDiff(false)
    setYaml(loadedYaml)
    setValidated(null)
    setEditor(true)
    setResult(null)
    if (loadedName) setTriggerYamlCache(prev => ({ ...prev, [loadedName]: loadedYaml }))
  }), [callApi, job])

  const handledInitialSeqRef = React.useRef(0)
  React.useEffect(() => {
    if (!initial?.trigger || !initial?.seq || handledInitialSeqRef.current === initial.seq) return
    handledInitialSeqRef.current = initial.seq
    setSection('triggers')
    setQuery('')
    setPendingTrigger(initial.trigger)
  }, [initial?.trigger, initial?.seq])

  React.useEffect(() => {
    if (!pendingTrigger || !saved.configured || busy || lock.current) return
    const target = pendingTrigger
    setPendingTrigger(null)
    void openTrigger({ id: target, name: target })
  }, [pendingTrigger, saved.configured, busy, openTrigger])

  const save = e => {
    e.preventDefault()
    void job(async () => {
      const prevOrigin = saved.origin
      const value = await callApi({ action: 'configure', origin, apiKey, toolWrites })
      const originChanged = value.origin !== prevOrigin
      prevApiOriginRef.current = value.origin ?? null
      prevApiConfiguredRef.current = Boolean(value.configured)
      setSaved(value)
      setApiKey('')
      setShowConfig(false)
      if (originChanged) {
        clearWorkspaceState()
      } else {
        setResult(null)
        setResource(null)
        setProjects([])
        setValidated(null)
        setDiffChanges(null)
        setValidatedBundle(null)
      }
      setNotice(t('apiSaved'))
    })
  }

  const validate = () => job(async () => {
    setValidated(null)
    setDiffChanges(null)
    const value = await callApi({ action: 'validate-trigger', yaml })
    if (value.currentRevisionId !== undefined) setTriggerRevisionId(value.currentRevisionId)
    if (Array.isArray(value.changes)) setDiffChanges(value.changes)
    setValidated(yaml); setResult(value); setNotice(t('apiValid'))
  })

  const install = () => {
    const hasModalContent = (triggerDiffs.length > 0 && Boolean(DiffBlock)) || diffChanges !== null
    const modalContent = hasModalContent
      ? h(DiffView, { diffs: triggerDiffs, changes: diffChanges, stale: diffChangesStale, maxLines: 12 })
      : null
    confirm({
      title: t('apiInstallTitle'),
      text: `${saved.origin}\n${t('apiInstallText')}`,
      confirmLabel: t('apiInstall'),
      wide: hasModalContent,
      content: modalContent,
      onConfirm: () => job(async () => {
        const payload = { action: 'install-trigger', yaml, ...(triggerRevisionId ? { expectedRevisionId: triggerRevisionId } : {}) }
        const installed = await callApi(payload)
        if (installed.revisionId) setTriggerRevisionId(installed.revisionId)
        const installedName = installed.name ?? selectedTrigger?.name
        if (installedName) setTriggerYamlCache(prev => ({ ...prev, [installedName]: yaml }))
        setBaseYaml(yaml)
        setShowYamlDiff(false)
        setDiffChanges(null)
        setResult(installed)
        setNotice(t('apiInstalled')); await reloadList()
      }),
    })
  }

  const rotateWebhookSecret = () => {
    if (!selectedTrigger) return
    confirm({
      title: t('apiRotateWebhookSecretTitle'),
      text: `${saved.origin}\n${selectedTrigger.name}\n${t('apiRotateWebhookSecretText')}`,
      confirmLabel: t('apiRotateWebhookSecret'),
      destructive: true,
      onConfirm: () => job(async () => {
        const rotated = await callApi({ action: 'rotate-webhook-secret', triggerId: selectedTrigger.id })
        const secretKey = Object.keys(rotated).find(k => /secret|token/i.test(k) && typeof rotated[k] === 'string' && rotated[k])
        const rest = Object.fromEntries(Object.entries(rotated).filter(([k]) => k !== 'origin'))
        const secretValue = typeof rotated.secret === 'string' && rotated.secret
          ? rotated.secret
          : (secretKey ? rotated[secretKey] : JSON.stringify(rest, null, 2))
        const webhookPath = typeof rotated.path === 'string' && rotated.path ? rotated.path : null
        const webhookUrl = webhookPath && saved.origin
          ? `${saved.origin.replace(/\/+$/, '')}${webhookPath.startsWith('/') ? '' : '/'}${webhookPath}`
          : webhookPath
        setSecret({ name: selectedTrigger.name, path: webhookPath, url: webhookUrl, value: secretValue })
        setNotice(t('apiWebhookSecretRotated'))
      }),
    })
  }

  const trimmedTrigger = trigger.trim()
  const submission = React.useMemo(() => {
    try {
      const args = {
        action: 'dispatch', expectedOrigin: hub,
        projectSlug: projectSlug.trim() || 'default', trigger: trimmedTrigger,
        actor: actor.trim(), input: inputJson ? JSON.parse(input) ?? '' : input,
        ...(expectedVersionId.trim() ? { expectedVersionId: expectedVersionId.trim() } : {}),
      }
      return { args, signature: JSON.stringify(args) }
    } catch (err) {
      return { error: err.message }
    }
  }, [hub, projectSlug, trimmedTrigger, actor, input, inputJson, expectedVersionId])
  const previous = intent && intent.signature === submission.signature ? intent : null
  const uncertain = previous?.status === 'unknown'
  const accepted = previous?.status === 'accepted'

  const checkDispatch = () => job(async () => {
    const events = await request('paseo-hub/events?group=api&pageSize=100')
    if (prevApiOriginRef.current !== hub) return
    const match = events.items.find(event => event.kind === 'api.dispatch' && event.detail?.deliveryKey === previous.args.deliveryKey)
    if (!match) { setNotice(t('dispatchNoRecord')); return }
    updateDraft({ intent: { ...previous, status: 'accepted' } })
    setJournalRunId(match.detail.triggerRunId ?? '')
    setResult({ triggerRunId: match.detail.triggerRunId })
    setNotice(t('apiDispatched'))
  })

  const dispatch = (e, separate = false) => {
    e.preventDefault()
    if (!trimmedTrigger || !actor.trim() || !hub || busy || intent?.status === 'sending') return
    if (submission.error) { setError(submission.error); return }
    const fresh = separate || accepted
    const frozen = !fresh && previous ? previous : {
      signature: submission.signature,
      args: { ...submission.args, deliveryKey: `dsh-${randomUuid()}` },
    }
    const { args } = frozen
    const action = fresh ? 'dispatchAgain' : uncertain ? 'dispatchRetry' : 'apiDispatch'
    const facts = [
      ['runProject', args.projectSlug], ['apiTrigger', args.trigger],
      ['apiActor', args.actor], ['dispatchVersion', args.expectedVersionId || t('dispatchCurrent')],
      ['apiInput', inputSummary(args.input, tf)],
    ]
    confirm({
      title: t('apiDispatchTitle'),
      text: fresh ? t('dispatchDuplicate') : t('apiDispatchText'),
      content: h('div', { className: 'ph-stack' },
        h('strong', { className: 'ph-banner-body' }, hub),
        h('dl', { className: 'ph-detail-grid' }, facts.map(([key, value]) =>
          h('div', { key, className: 'ph-fact' }, h('dt', null, t(key)), h('dd', null, value))))),
      confirmLabel: t(action),
      destructive: fresh,
      onConfirm: () => job(async () => {
        if (prevApiOriginRef.current !== hub) throw new Error(t('dispatchHubChanged'))
        setResult(null)
        setJournalRunId('')
        updateDraft({ intent: { ...frozen, status: 'sending' } })
        try {
          const dispatched = await callApi(args)
          updateDraft({ intent: { ...frozen, status: 'accepted' } })
          if (prevApiOriginRef.current !== hub) return
          if (dispatched.triggerRunId) setJournalRunId(dispatched.triggerRunId)
          setResult(Object.fromEntries(Object.entries(dispatched).filter(([key]) => key !== 'deliveryKey')))
          setNotice(t('apiDispatched'))
        } catch (err) {
          const rejected = err.status >= 400 && err.status < 500 && ![408, 499].includes(err.status)
          updateDraft({ intent: { ...frozen, status: rejected && !uncertain ? 'rejected' : 'unknown' } })
          if (prevApiOriginRef.current === hub) setError(err.message)
        }
      }),
    })
  }

  const readRunJournal = e => {
    e?.preventDefault?.()
    if (!journalRunId.trim()) return
    void job(async () => {
      setResult(await callApi({ action: 'run-journal', triggerRunId: journalRunId.trim() }))
    })
  }

  const readResource = action => job(async () => {
    const value = await callApi({ action, pageSize: 100 })
    setResource(value)
    if (action === 'projects' && value.origin === prevApiOriginRef.current && Array.isArray(value.items)) setProjects(value.items)
  })

  const loadProjectsForDispatch = () => job(async () => {
    const value = await callApi({ action: 'projects', pageSize: 100 })
    if (value.origin === prevApiOriginRef.current && Array.isArray(value.items)) setProjects(value.items)
  })

  const loadSchema = () => job(async () => {
    setSchemaJson(await callApi({ action: 'trigger-schema' }))
  })

  const check = () => job(async () => { setResult(await callApi({ action: 'check' })) })

  React.useEffect(() => {
    if (section !== 'dispatch' || !saved.configured) return
    let alive = true
    callApi({ action: 'triggers', page: 1, pageSize: 100 }).then(value => {
      if (!alive || value.origin !== saved.origin) return
      setManualTriggers((value.items ?? []).filter(item => item.enabled !== false))
    }).catch(() => { if (alive) setManualTriggers([]) })
    return () => { alive = false }
  }, [section, saved, nonce, callApi])

  React.useEffect(() => {
    if (section !== 'schema' || !saved.configured || schemaJson !== null) return
    let alive = true
    callApi({ action: 'trigger-schema' }).then(value => {
      if (alive) setSchemaJson(value)
    }).catch(e => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [section, saved.configured, schemaJson, callApi])

  const triggerOptions = React.useMemo(() => {
    const items = manualTriggers ?? []
    return items.map(item => {
      const cached = triggerYamlCache[item.name]
      const meta = typeof cached === 'string' ? parseTriggerYamlMeta(cached) : null
      return { ...item, isManual: meta ? meta.hasManualRun : null }
    }).toSorted((a, b) => Number(b.isManual === true) - Number(a.isManual === true))
  }, [manualTriggers, triggerYamlCache])

  const knownTriggerItem = React.useMemo(
    () => triggerOptions.find(item => item.name === trimmedTrigger)
      ?? list?.items?.find(item => item.name === trimmedTrigger)
      ?? null,
    [triggerOptions, list, trimmedTrigger],
  )

  React.useEffect(() => {
    if (section !== 'dispatch' || !saved.configured || !knownTriggerItem) return
    if (Object.hasOwn(triggerYamlCache, knownTriggerItem.name)) return
    let alive = true
    callApi({ action: 'get-trigger', name: knownTriggerItem.id || knownTriggerItem.name }).then(value => {
      if (!alive || value.origin !== saved.origin) return
      setTriggerYamlCache(prev => ({ ...prev, [knownTriggerItem.name]: value.trigger?.yaml ?? '' }))
    }).catch(() => {})
    return () => { alive = false }
  }, [section, saved.configured, knownTriggerItem, triggerYamlCache, callApi])

  const activeDispatchYaml = selectedTrigger?.name === trimmedTrigger
    ? yaml
    : (triggerYamlCache[trimmedTrigger] ?? '')
  const dispatchMeta = React.useMemo(() => parseTriggerYamlMeta(activeDispatchYaml), [activeDispatchYaml])

  const mcpUrl = resolveMcpEndpoint(data, saved.origin)

  const sectionItems = ['triggers', 'dispatch', 'resources', 'schema', 'legacy'].map(key => ({
    id: `ph-api-tab-${key}`, panelId: 'ph-api-panel', value: key, label: t(`api_${key}`),
  }))

  const formatTriggerKind = fmtVal => {
    const key = `format_${fmtVal}`
    return fmtVal && hasLocaleKey(key) ? t(key) : (fmtVal ?? '')
  }

  return h('div', { className: 'ph-stack' },
    h('p', { className: 'ph-note' }, t('apiIntro')),
    h('section', { className: 'ph-hero', 'aria-label': t('apiCredentials') },
      h('div', { className: 'ph-hero-top' },
        h('div', { className: 'ph-hero-title' },
          h('div', { className: 'ph-hero-row' },
            h('h2', { className: 'ph-hero-h2' }, t('apiCredentials')),
            h(StatusTag, { tone: saved.configured ? 'success' : 'outline', dotState: saved.configured ? 'done' : 'idle' }, saved.configured ? t('apiConfigured') : t('apiNotConfigured')),
            saved.configured && saved.toolWrites ? h(Tag, { tone: 'warning' }, t('apiWritesEnabled')) : null),
          saved.configured ? h('span', { className: 'ph-note' }, saved.origin) : null),
        h('div', { className: 'ph-actions' },
          saved.configured ? h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: () => void check() }, t('apiCheck')) : null,
          h(Button, {
            size: 'sm', variant: showConfig ? 'outline' : 'ghost',
            icon: h(IconSettingsOutlineRegular, { size: 13 }),
            'aria-expanded': showConfig,
            onClick: () => setShowConfig(v => !v),
          }, t(showConfig ? 'apiHideConfigure' : 'apiConfigure')))),
      mcpUrl ? h('div', { className: 'ph-mcp-strip' },
        h('div', { className: 'ph-mcp-info' },
          h('span', { className: 'ph-mcp-title' }, t('apiMcpTitle')),
          h('span', { className: 'ph-note' }, t('apiMcpHint'))),
        h('div', { className: 'ph-mcp-url' },
          h('code', { className: 'ph-code' }, mcpUrl),
          h(Button, { size: 'sm', variant: 'outline', icon: h(IconCopyOutlineRegular, { size: 12 }), onClick: () => copy(mcpUrl) }, t('copy')))) : null,
      showConfig ? h('form', { className: 'ph-form ph-form-narrow', onSubmit: save, style: { paddingTop: 10, borderTop: '.5px solid var(--dsw-alias-border-l1)' } },
        h('p', { className: 'ph-note' }, t('apiKeyHintLong')),
        h('div', { className: 'ph-field' },
          h('label', { htmlFor: 'ph-api-origin' }, t('origin')),
          h(Input, { id: 'ph-api-origin', type: 'url', required: true, value: origin, placeholder: 'https://hub.example.com', onChange: e => setOrigin(e.target.value) })),
        h('div', { className: 'ph-field' },
          h('label', { htmlFor: 'ph-api-key' }, t('apiKeyLabel')),
          h(Input, {
            id: 'ph-api-key', type: 'password', autoComplete: 'new-password', value: apiKey,
            required: !saved.configured || origin.replace(/\/$/, '') !== saved.origin,
            placeholder: saved.configured ? t('apiKeyUnchanged') : '',
            onChange: e => setApiKey(e.target.value),
          })),
        h('div', { className: 'ph-switch-row' },
          h('div', { className: 'ph-switch-copy' },
            h('strong', null, t('apiToolWrites')),
            h('span', { className: 'ph-note' }, t('apiToolHint'))),
          h(Switch, { checked: toolWrites, onChange: setToolWrites, label: t('apiToolWrites') })),
        h('div', { className: 'ph-actions' },
          h(Button, { type: 'submit', size: 'sm', variant: 'primary', 'data-primary': true, disabled: busy }, t('apiSave')),
          saved.configured ? h(Button, {
            size: 'sm', variant: 'ghost', className: 'ph-danger-text', disabled: busy,
            onClick: () => confirm({
              title: t('apiForgetTitle'), text: t('apiForgetText'), confirmLabel: t('apiForget'), destructive: true,
              onConfirm: () => job(async () => {
                const next = await callApi({ action: 'forget-key' })
                prevApiOriginRef.current = null
                prevApiConfiguredRef.current = false
                setSaved(next)
                setApiKey('')
                clearWorkspaceState()
                setShowConfig(true)
              }),
            }),
          }, t('apiForget')) : null)) : null),

    error ? h('div', { className: 'ph-banner', 'data-tone': 'error', role: 'alert' },
      h(IconWarningTriangleOutlineRegular, { size: 14 }),
      h('pre', { className: 'ph-banner-body' }, error),
      h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCloseOutlineRegular, { size: 12 }), 'aria-label': t('cancel'), onClick: () => setError(null) })) : null,

    secret ? h('section', { className: 'ph-secret', role: 'alert' },
      h('strong', null, tf('apiSecretTitle', { name: secret.name })),
      h('p', { className: 'ph-note' }, t('apiSecretHint')),
      secret.url ? h('div', { className: 'ph-secret-row' },
        h('span', { className: 'ph-secret-label' }, t('apiWebhookPath')),
        h('div', { className: 'ph-inline-row' },
          h('code', { className: 'ph-secret-value' }, secret.url),
          h(Button, { size: 'sm', variant: 'outline', icon: h(IconCopyOutlineRegular, { size: 13 }), onClick: () => copy(secret.url) }, t('copy')))) : null,
      h('div', { className: 'ph-secret-row' },
        h('span', { className: 'ph-secret-label' }, t('apiWebhookSecret')),
        h('code', { className: 'ph-secret-value' }, secret.value)),
      h('div', { className: 'ph-actions' },
        h(Button, { size: 'sm', variant: 'primary', 'data-primary': true, icon: h(IconCopyOutlineRegular, { size: 13 }), onClick: () => copy(secret.value) }, t('copy')),
        h(Button, { size: 'sm', variant: 'outline', onClick: () => setSecret(null) }, t('apiSecretSaved')))) : null,

    notice ? h('div', { className: 'ph-banner', 'data-tone': 'ok', role: 'status' },
      h('p', { className: 'ph-banner-body' }, notice),
      h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCloseOutlineRegular, { size: 12 }), 'aria-label': t('cancel'), onClick: () => setNotice('') })) : null,

    saved.configured ? h(React.Fragment, null,
      h('div', { className: 'ph-tabs' }, h(SegmentedTabs, {
        size: 'sm',
        label: t('apiSections'),
        value: section,
        onChange: next => { setSection(next); setError(null); setResult(null); setNotice('') },
        items: sectionItems,
      })),

      h('div', { id: 'ph-api-panel', role: 'tabpanel', className: 'ph-stack' },
        section === 'triggers' ? h('div', { className: 'ph-api-split' },
          h('aside', { className: 'ph-api-rail' },
            h('div', { className: 'ph-filters' },
              h(SearchBox, { value: query, onChange: setQuery, inputRef, placeholder: t('apiSearch') }),
              h(Button, { size: 'sm', variant: 'outline', icon: h(IconRefreshOutlineRegular, { size: 13 }), disabled: busy, title: t('refresh'), 'aria-label': t('refresh'), onClick: () => void job(reloadList) }),
              h(Button, { size: 'sm', variant: 'primary', 'data-primary': true, icon: h(IconPlusOutlineRegular, { size: 13 }), disabled: busy, onClick: makeTemplate }, t('apiNew'))),
            list && list.total === 0 ? h('div', { className: 'ph-empty' }, h('p', null, t('noMatches'))) : null,
            list && list.items.length > 0 ? h('ul', { className: 'ph-trig-list' }, list.items.map(item => h('li', { key: item.id },
              h('button', {
                type: 'button', className: 'ph-trig-item', disabled: busy,
                'aria-current': selectedTrigger?.id === item.id || undefined,
                onClick: () => void openTrigger(item),
              },
              h('div', { className: 'ph-trig-body' },
                h('span', { className: 'ph-trig-name', title: item.name }, item.name),
                h('span', { className: 'ph-note' }, formatTriggerKind(item.format))),
              h(Tag, { tone: item.enabled ? 'success' : 'outline' }, item.enabled ? t('apiEnabled') : t('apiDisabled')))))) : null,
            h(Pager, { data: list, onPage: setPage, onSize: size => { setPageSize(size); setPage(1) } })),

          editor ? h('section', { className: 'ph-box ph-box-pad' },
            h('div', { className: 'ph-hero-top' },
              h('div', { className: 'ph-box-title' },
                h('h3', null, selectedTrigger ? selectedTrigger.name : t('apiYaml')),
                validated === yaml && yaml.trim() ? h(Tag, { tone: 'success' }, t('apiValidated')) : null),
              h('div', { className: 'ph-actions' },
                h(DiffToggleButton, { diffs: triggerDiffs, open: showYamlDiff, onToggle: () => setShowYamlDiff(v => !v) }),
                h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 13 }), disabled: busy, onClick: () => copy(yaml) }, t('copy')))),
            h('textarea', { className: 'ph-editor', 'aria-label': t('apiYaml'), value: yaml, spellCheck: false, disabled: busy, onChange: e => { setYaml(e.target.value); setValidated(null) } }),
            h('p', { className: 'ph-note' }, t('apiYamlHint')),
            showYamlDiff ? h(DiffView, { diffs: triggerDiffs, title: t('apiLocalDiff'), maxLines: 14 }) : null,
            diffChanges !== null ? h(DiffView, { diffs: [], changes: diffChanges, stale: diffChangesStale }) : null,
            h('div', { className: 'ph-actions' },
              h(Button, { size: 'sm', variant: 'outline', disabled: busy || !yaml.trim(), onClick: () => void validate() }, t('apiValidate')),
              h(Button, { size: 'sm', variant: 'primary', 'data-primary': true, disabled: busy || validated !== yaml, onClick: install }, t('apiInstall')),
              selectedTrigger && /\bwebhook\.received\b/u.test(yaml)
                ? h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: rotateWebhookSecret }, t('apiRotateWebhookSecret'))
                : null))
            : h('div', { className: 'ph-empty' },
              h('p', null, t('apiSelectHint')),
              h(Button, { size: 'sm', variant: 'outline', icon: h(IconPlusOutlineRegular, { size: 13 }), disabled: busy, onClick: makeTemplate }, t('apiNew')))) : null,

        section === 'dispatch' ? h('section', { className: 'ph-box ph-box-pad' },
          h('p', { className: 'ph-note' }, t('apiDispatchHint')),
          h('form', { className: 'ph-form', onSubmit: dispatch },
            h('div', { className: 'ph-form-grid' },
              h('div', { className: 'ph-field' },
                h('label', { htmlFor: 'ph-disp-trig' }, t('apiTrigger')),
                h('div', { className: 'ph-inline-row' },
                  h(Input, { id: 'ph-disp-trig', required: true, value: trigger, placeholder: t('apiTriggerEmpty'), onChange: e => setTrigger(e.target.value) }),
                  triggerOptions.length > 0 ? h(SelectMenu, {
                    size: 'sm',
                    align: 'end',
                    label: t('apiTriggerPick'),
                    placeholder: t('apiTriggerPick'),
                    value: triggerOptions.some(item => item.name === trigger) ? trigger : '',
                    options: triggerOptions.map(item => ({
                      id: item.name,
                      label: item.isManual === true ? `${item.name} (${t('apiManualBadge')})` : item.name,
                    })),
                    onChange: setTrigger,
                  }) : null),
                h('span', { className: 'ph-note' }, t('apiTriggerTypeHint'))),
              h('div', { className: 'ph-field' },
                h('label', { htmlFor: 'ph-disp-proj' }, t('apiProject')),
                h('div', { className: 'ph-inline-row' },
                  h(Input, { id: 'ph-disp-proj', value: projectSlug, placeholder: t('apiProjectPlaceholder'), onChange: e => setProjectSlug(e.target.value) }),
                  projects.length > 0 ? h(SelectMenu, {
                    size: 'sm',
                    align: 'end',
                    label: t('apiProjectPick'),
                    placeholder: t('apiProjectPick'),
                    value: projects.some(p => p.slug === projectSlug) ? projectSlug : '',
                    options: projects.map(p => ({ id: p.slug, label: p.name && p.name !== p.slug ? `${p.name} (${p.slug})` : p.slug })),
                    onChange: setProjectSlug,
                  }) : null,
                  h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: () => void loadProjectsForDispatch() }, t('apiLoadProjects')))),
              h('div', { className: 'ph-field' },
                h('label', { htmlFor: 'ph-disp-actor' }, t('apiActor')),
                h(Input, { id: 'ph-disp-actor', required: true, value: actor, onChange: e => updateDraft({ actor: e.target.value }) })),
              h('div', { className: 'ph-field' },
                h('label', { htmlFor: 'ph-disp-rev' }, t('apiRevision')),
                h(Input, { id: 'ph-disp-rev', className: 'ph-mono-input', value: expectedVersionId, onChange: e => updateDraft({ expectedVersionId: e.target.value }) }))),
            dispatchMeta.inputs.length > 0 || dispatchMeta.targetChoices ? h('div', { className: 'ph-input-meta' },
              dispatchMeta.inputs.length > 0 ? h(React.Fragment, null,
                h('div', { className: 'ph-input-meta-head' },
                  h('strong', null, t('apiInputSchemaTitle')),
                  h(Button, {
                    size: 'sm',
                    variant: 'outline',
                    onClick: () => {
                      updateDraft({ inputJson: true, input: JSON.stringify(buildDefaultInputs(dispatchMeta.inputs), null, 2) })
                    },
                  }, t('apiInputFillDefaults'))),
                h('ul', { className: 'ph-input-list' }, dispatchMeta.inputs.map(field => h('li', { key: field.name, className: 'ph-input-item' },
                  h('code', { className: 'ph-code' }, field.name),
                  h(Tag, { tone: 'neutral' }, field.type),
                  field.required ? h(Tag, { tone: 'warning' }, t('apiInputRequired')) : null,
                  field.hasDefault ? h('span', { className: 'ph-note' }, tf('apiInputDefault', { value: JSON.stringify(field.defaultValue) })) : null,
                  field.choices.length > 0 ? h('span', { className: 'ph-note' }, tf('apiInputChoices', { values: field.choices.join(', ') })) : null)))) : null,
              dispatchMeta.targetChoices ? h(React.Fragment, null,
                h('div', { className: 'ph-input-meta-head' },
                  h('strong', null, t('apiTargetChoices')),
                  dispatchMeta.targetChoices.select ? h('code', { className: 'ph-code' }, dispatchMeta.targetChoices.select) : null),
                h('ul', { className: 'ph-input-list' }, dispatchMeta.targetChoices.choices.map(choice => h('li', { key: choice.id, className: 'ph-input-item' },
                  h('code', { className: 'ph-code' }, choice.id),
                  h('span', { className: 'ph-note' }, [choice.daemon, choice.cwd].filter(Boolean).join(' · ')))))) : null) : null,
            h('div', { className: 'ph-field' },
              h('label', { htmlFor: 'ph-disp-input' }, t('apiInput')),
              h('textarea', { id: 'ph-disp-input', className: 'ph-editor ph-editor-short', value: input, onChange: e => updateDraft({ input: e.target.value }) })),
            h('div', { className: 'ph-switch-row' },
              h('div', { className: 'ph-switch-copy' }, h('strong', null, t('apiInputJson'))),
              h(Switch, { checked: inputJson, onChange: value => updateDraft({ inputJson: value }), label: t('apiInputJson') })),
            uncertain ? h('p', { className: 'ph-banner-body', role: 'alert' }, t('dispatchUnknown')) : null,
            h('div', { className: 'ph-actions' },
              uncertain ? h(Button, { type: 'button', size: 'sm', variant: 'primary', 'data-primary': true, disabled: busy, onClick: () => void checkDispatch() }, t('dispatchCheck')) : null,
              h(Button, {
                type: 'submit', size: 'sm', variant: uncertain || accepted ? 'outline' : 'primary',
                'data-primary': !uncertain && !accepted ? true : undefined,
                disabled: busy || intent?.status === 'sending' || !trimmedTrigger || !actor.trim(),
              }, t(accepted ? 'dispatchAgain' : uncertain ? 'dispatchRetry' : 'apiDispatch')),
              uncertain ? h(Button, { type: 'button', size: 'sm', variant: 'ghost', disabled: busy, onClick: e => dispatch(e, true) }, t('dispatchAgain')) : null)),
          h('form', { className: 'ph-form', onSubmit: readRunJournal, style: { paddingTop: 12, marginTop: 12, borderTop: '.5px solid var(--dsw-alias-border-l1)' } },
            h('strong', null, t('apiRunJournal')),
            h('p', { className: 'ph-note' }, t('apiRunJournalHint')),
            h('div', { className: 'ph-inline-row' },
              h(Input, { className: 'ph-mono-input', 'aria-label': t('apiRunJournalId'), placeholder: t('apiRunJournalId'), value: journalRunId, onChange: e => setJournalRunId(e.target.value) }),
              h(Button, { type: 'submit', size: 'sm', variant: 'outline', disabled: busy || !journalRunId.trim() }, t('apiRunJournalRead'))))) : null,

        section === 'resources' ? h('section', { className: 'ph-box ph-box-pad' },
          h('div', { className: 'ph-actions' }, ['projects', 'resources', 'setup-resources'].map(action =>
            h(Button, { key: action, size: 'sm', variant: 'outline', disabled: busy, onClick: () => void readResource(action) }, t(`apiRead_${action}`)))),
          h('p', { className: 'ph-note' }, t('apiResourceHint')),
          resource ? h(StructuredResources, { payload: resource }) : null) : null,

        section === 'schema' ? h('section', { className: 'ph-box ph-box-pad' },
          h('div', { className: 'ph-hero-top' },
            h('div', { className: 'ph-box-title' },
              h('h3', null, t('apiSchemaTitle')),
              schemaJson?.origin ? h(Tag, { tone: 'neutral' }, schemaJson.origin) : null),
            h('div', { className: 'ph-actions' },
              h(Button, { size: 'sm', variant: 'outline', icon: h(IconRefreshOutlineRegular, { size: 13 }), disabled: busy, onClick: () => void loadSchema() }, t('apiSchemaLoad')),
              schemaJson ? h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 13 }), onClick: () => copy(JSON.stringify(schemaJson.schema ?? schemaJson, null, 2)) }, t('copy')) : null)),
          h('p', { className: 'ph-note' }, t('apiSchemaHint')),
          schemaJson ? h(JsonBlock, { label: t('apiSchemaTitle'), payload: schemaJson.schema ?? schemaJson, defaultOpen: true, truncatedLabel: t('truncated') }) : null) : null,

        section === 'legacy' ? h('section', { className: 'ph-box ph-box-pad' },
          h('p', { className: 'ph-note' }, t('apiLegacyHint')),
          h('textarea', { className: 'ph-editor', 'aria-label': t('apiLegacyBundle'), spellCheck: false, value: bundle, disabled: busy, onChange: e => { setBundle(e.target.value); setValidatedBundle(null) } }),
          showBundleDiff ? h(DiffView, { diffs: bundleDiffs, title: t('apiLegacyDiff'), maxLines: 14 }) : null,
          h('div', { className: 'ph-actions' },
            h(Button, {
              size: 'sm', variant: 'outline', disabled: busy,
              onClick: () => void job(async () => {
                const args = JSON.parse(bundle)
                setValidatedBundle(null)
                setResult(await callApi({ ...args, action: 'validate-configuration' }))
                setValidatedBundle(bundle)
                setNotice(t('apiValid'))
              }),
            }, t('apiValidate')),
            h(DiffToggleButton, { diffs: bundleDiffs, open: showBundleDiff, onToggle: () => setShowBundleDiff(v => !v) }),
            h(Button, {
              size: 'sm', variant: 'primary', 'data-primary': true,
              disabled: busy || validatedBundle !== bundle,
              onClick: () => {
                const diffs = diffFileLists(baseBundle, bundle)
                const hasModalDiff = diffs.length > 0 && Boolean(DiffBlock)
                const modalContent = hasModalDiff
                  ? h('div', { className: 'ph-diff-wrap' }, h(DiffBlock, { diffs, labels: diffLabels(), maxLines: 12 }))
                  : (baseBundle !== null ? h('p', { className: 'ph-note' }, t('apiDiffNone')) : null)
                confirm({
                  title: t('apiInstallTitle'),
                  text: `${saved.origin}\n${t('apiLegacyInstallText')}`,
                  confirmLabel: t('apiInstall'),
                  wide: hasModalDiff,
                  content: modalContent,
                  onConfirm: () => job(async () => {
                    setResult(await callApi({ ...JSON.parse(bundle), action: 'install-configuration' }))
                    setBaseBundle(bundle)
                    setShowBundleDiff(false)
                    setNotice(t('apiInstalled'))
                  }),
                })
              },
            }, t('apiInstall')))) : null)) : null,

    result ? h('section', { className: 'ph-box ph-box-pad' },
      h('div', { className: 'ph-hero-top' },
        h('div', { className: 'ph-box-title' }, h('h3', null, t('apiResult'))),
        h('div', { className: 'ph-actions' },
          h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 13 }), onClick: () => copy(JSON.stringify(result, null, 2)) }, t('copy')),
          h(Button, { size: 'sm', variant: 'ghost', onClick: () => goto('activity') }, t('apiViewActivity')))),
      h(JsonBlock, { label: t('apiResult'), payload: result, defaultOpen: true, truncatedLabel: t('truncated') })) : null)
}
