window.__ModuleLoader__.load({
  id: 'dsh-github-panel',
  chunk: 'client.drawer.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, Checkbox, CodeBlock, DisclosureRow, Input, Modal, SegmentedTabs, StateDot, Tag, isBehindModal,
      IconCodeOutlineRegular, IconLinkOutlineRegular, IconRefreshOutlineRegular,
      IconRightUpOutlineRegular, IconSearchOutlineRegular, IconSparkleRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    function conclusionLabel(conclusion, t) {
      if (conclusion === 'timed_out') return t('ciTimedOut')
      if (conclusion === 'cancelled') return t('ciCancelled')
      if (conclusion === 'action_required') return t('ciActionRequired')
      return t('statusFailure')
    }

    function parseClientRefInput(raw, remote) {
      const trimmed = String(raw ?? '').trim()
      if (!trimmed) return null
      const urlMatch = /^https?:\/\/([A-Za-z0-9.-]+(?::\d+)?)\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(issues|pull)\/([1-9]\d{0,9})(?:[/?#].*)?$/i.exec(trimmed)
      if (urlMatch) {
        const [, host, owner, repo, , num] = urlMatch
        return { key: `item:${host.toLowerCase()}/${owner}/${repo}#${num}`, label: `${owner}/${repo}#${num}`, input: trimmed }
      }
      const crossMatch = /^(?:(?:PR|pull\s+request|issue)\s+)?([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})#([1-9]\d{0,9})$/i.exec(trimmed)
      if (crossMatch) {
        const [, owner, repo, num] = crossMatch
        const host = (remote?.host || 'github.com').toLowerCase()
        return { key: `item:${host}/${owner}/${repo}#${num}`, label: `${owner}/${repo}#${num}`, input: trimmed }
      }
      if (remote?.host && remote?.fullName) {
        const localMatch = /^(?:(?:PR|pull\s+request|issue)\s+)?#?([1-9]\d{0,9})$/i.exec(trimmed)
        if (localMatch) {
          const num = localMatch[1]
          return { key: `item:${remote.host.toLowerCase()}/${remote.fullName}#${num}`, label: `${remote.fullName}#${num}`, input: trimmed }
        }
      }
      return null
    }

    function itemMatchesQuery(item, needle) {
      if (!needle) return true
      const haystack = [
        item.title,
        `#${item.number}`,
        `${item.fullName || ''}#${item.number}`,
        item.author ? `@${item.author}` : '',
        item.url || '',
        item.occurrences?.[0]?.snippet || '',
      ].join(' ').toLowerCase()
      return haystack.includes(needle)
    }

    const DRAWER_DICTS = {
      en: {
        linkModalTitle: 'Link Issue or PR',
        linkInputPhRepo: 'Filter this conversation and recent open items, or paste a link',
        pickerScope: 'Conversation, linked items and up to 15 recently updated open PRs and 15 open issues.',
        pickerScopeLocal: 'This conversation and linked items only.',
        pickerSearchRepo: 'Search repository',
        linkInputPhUrl: 'Filter conversation and linked items, or paste a link',
        linkFilterLabel: 'Filter by type',
        filterAll: 'All',
        filterPrs: 'PRs',
        filterIssues: 'Issues',
        linkDirectAction: 'Link',
        linking: 'Linking…',
        pickerGroupMentions: 'From this conversation',
        pickerGroupOtherLinked: 'Other linked',
        pickerGroupPrs: 'Recent open pull requests',
        pickerGroupIssues: 'Recent open issues',
        pickerEmptyRepo: 'No local matches. Paste a GitHub URL, owner/repo#123, or #123 to link.',
        pickerEmptyUrl: 'No local matches. Paste a GitHub URL or owner/repo#123 to link.',
        pickerLinkedCount: '{n} linked',
        close: 'Close',
        done: 'Done',
        checksSummary: '{failed} failed · {pending} running · {passed} passed',
        checksNone: 'No failing checks',
        checksRefresh: 'Refresh checks',
        checksLog: 'Log tail',
        checksMore: 'More failing checks on GitHub',
        ciTimedOut: 'Timed out',
        ciCancelled: 'Cancelled',
        ciActionRequired: 'Action required',
        askAgentCi: 'Ask Agent to fix CI',
        promptCi: 'Please investigate the failing CI checks on PR {ref} ({title}) and propose a fix:\n{url}\nFailing checks: {checks}',
      },
      zh: {
        linkModalTitle: '关联 Issue / PR',
        linkInputPhRepo: '筛选本对话及近期开放项，或粘贴链接',
        pickerScope: '本对话、已关联项，以及最近更新的开放 PR 和 Issue（各最多 15 项）。',
        pickerScopeLocal: '仅筛选本对话及已关联项。',
        pickerSearchRepo: '到仓库搜索',
        linkInputPhUrl: '筛选本对话及已关联项，或粘贴链接',
        linkFilterLabel: '按类型筛选',
        filterAll: '全部',
        filterPrs: 'PR',
        filterIssues: 'Issue',
        linkDirectAction: '关联',
        linking: '关联中…',
        pickerGroupMentions: '本对话已有数据',
        pickerGroupOtherLinked: '其他已关联',
        pickerGroupPrs: '近期开放的 PR',
        pickerGroupIssues: '近期开放的 Issue',
        pickerEmptyRepo: '没有匹配的本地条目。粘贴 GitHub 链接、owner/repo#123 或 #123 即可直接关联。',
        pickerEmptyUrl: '没有匹配的本地条目。粘贴 GitHub 链接或 owner/repo#123 即可直接关联。',
        pickerLinkedCount: '已关联 {n} 项',
        close: '关闭',
        done: '完成',
        checksSummary: '{failed} 失败 · {pending} 运行中 · {passed} 通过',
        checksNone: '没有失败的检查',
        checksRefresh: '刷新检查',
        checksLog: '日志末尾',
        checksMore: '在 GitHub 查看更多失败检查',
        ciTimedOut: '已超时',
        ciCancelled: '已取消',
        ciActionRequired: '需要操作',
        askAgentCi: '让 Agent 修复 CI',
        promptCi: '请帮我排查 PR {ref}（{title}）失败的 CI 检查并给出修复方案：\n{url}\n失败检查：{checks}',
      },
    }

    function createDrawerViews(api) {
      const {
        fmt,
        formatAgo,
        splitRepoName,
        dotStateForCheck,
        openExternal,
        itemRefKey,
        toRefPayload,
        itemIconEl,
        TipIconBtn,
        insertReference,
        notify,
        readLocale,
      } = api

      const makeT = baseT => {
        const lang = typeof readLocale === 'function' ? readLocale() : 'en'
        const dict = typeof lang === 'string' && lang.toLowerCase().startsWith('zh') ? DRAWER_DICTS.zh : DRAWER_DICTS.en
        return key => dict[key] ?? baseT?.(key) ?? DRAWER_DICTS.en[key] ?? key
      }

      function pickerStatusTag(item, t) {
        if (item.state === 'MERGED') return h(Tag, { tone: 'neutral' }, t('merged'))
        if (item.state === 'CLOSED') return h(Tag, { tone: 'quiet' }, t('closed'))
        if (item.isDraft) return h(Tag, { tone: 'quiet' }, t('draft'))
        if (item.kind === 'pr' && item.state === 'OPEN' && dotStateForCheck(item.checksState) === 'error') {
          return h(Tag, { tone: 'danger' }, t('statusFailure'))
        }
        return null
      }

      function CheckLogDisclosure({ title, logTail }) {
        const [open, setOpen] = React.useState(false)
        return h(DisclosureRow, {
          icon: h(IconCodeOutlineRegular, { size: 13 }),
          title,
          open,
          expandable: true,
          expandOnRowClick: true,
          keepContentWhenOpen: true,
          onToggle: () => setOpen(v => !v),
        }, open ? h(CodeBlock, { code: logTail, showHeader: false, className: 'ghp-ci-log' }) : null)
      }

      function ChecksDrawer({ sessionId, pr, inputActions, t: baseT }) {
        const t = makeT(baseT)
        const [state, setState] = React.useState({ loading: true, data: null, error: null })
        const ctrlRef = React.useRef(null)
        const { host, owner, repo, number } = pr
        const load = React.useCallback(force => {
          ctrlRef.current?.abort()
          const ctrl = new AbortController()
          ctrlRef.current = ctrl
          setState(prev => ({ ...prev, loading: true, error: null }))
          const qs = new URLSearchParams({ pr: String(number) })
          if (sessionId) qs.set('sessionId', sessionId)
          if (host && owner && repo) {
            qs.set('host', host)
            qs.set('owner', owner)
            qs.set('repo', repo)
          }
          if (force) qs.set('refresh', '1')
          fetch(`github-panel/pr-checks?${qs.toString()}`, { cache: 'no-store', signal: ctrl.signal })
            .then(async res => {
              const json = await res.json().catch(() => null)
              if (!res.ok || !json?.ok) throw new Error(json?.message || `HTTP ${res.status}`)
              return json.value
            })
            .then(value => {
              if (!ctrl.signal.aborted) setState({ loading: false, data: value, error: null })
            })
            .catch(err => {
              if (!ctrl.signal.aborted) setState(prev => ({ ...prev, loading: false, error: err instanceof Error ? err.message : String(err) }))
            })
        }, [sessionId, host, owner, repo, number])
        React.useEffect(() => {
          load(false)
          return () => ctrlRef.current?.abort()
        }, [load])

        const data = state.data
        const checks = data?.checks ?? []
        const summary = data?.summary
        const refLabel = `${pr.fullName || `${owner}/${repo}`}#${number}`
        const askCi = inputActions && checks.length > 0
          ? () => insertReference(inputActions, fmt(t('promptCi'), {
            ref: refLabel,
            title: pr.title,
            url: pr.url,
            checks: checks.slice(0, 5).map(check => check.name).join(', '),
          }), t)
          : null
        const headText = state.error ? `${t('checksFailed')}: ${state.error}`
          : summary ? fmt(t('checksSummary'), summary)
            : t('checksLoading')

        return h('div', { className: 'ghp-ci', role: 'region', 'aria-label': t('showChecks'), 'aria-busy': state.loading },
          h('div', { className: 'ghp-ci-head' },
            h('span', { className: state.error ? 'ghp-ci-sum ghp-detail-err' : 'ghp-ci-sum', title: headText }, headText),
            askCi && h(TipIconBtn, { label: t('askAgentCi'), icon: h(IconSparkleRegular, { size: 14 }), stop: false, onClick: askCi }),
            h(TipIconBtn, { label: t('checksRefresh'), disabled: state.loading, stop: false, icon: state.loading ? h(StateDot, { state: 'ongoing' }) : h(IconRefreshOutlineRegular, { size: 14 }), onClick: () => load(true) })),
          data && checks.length === 0 && h('div', { className: 'ghp-ci-note' }, t('checksNone')),
          checks.length > 0 && h('ul', { className: 'ghp-ci-list' },
            ...checks.map((check, idx) => h('li', { key: `${check.kind}-${check.id ?? check.name}-${idx}`, className: 'ghp-ci-item' },
              h('div', { className: 'ghp-ci-name' },
                check.detailsUrl
                  ? h('button', { type: 'button', className: 'ghp-ci-link', title: check.name, onClick: () => openExternal(check.detailsUrl) }, check.name)
                  : h('span', { className: 'ghp-ci-link', title: check.name }, check.name),
                h('span', { className: 'ghp-ci-concl' }, conclusionLabel(check.conclusion, t))),
              check.title && h('div', { className: 'ghp-ci-note' }, check.title),
              check.annotations?.length > 0 && h('ul', { className: 'ghp-ci-ann' },
                ...check.annotations.map((ann, i) => h('li', { key: i },
                  ann.path && h('span', { className: 'ghp-ci-path' }, ann.line ? `${ann.path}:${ann.line} ` : `${ann.path} `),
                  ann.title && ann.title !== ann.message ? `${ann.title}: ${ann.message}` : ann.message))),
              check.logTail && h(CheckLogDisclosure, { title: t('checksLog'), logTail: check.logTail })))),
          data?.truncated && h(Button, {
            variant: 'ghost',
            size: 'sm',
            className: 'ghp-ci-more',
            icon: h(IconRightUpOutlineRegular, { size: 12 }),
            onClick: () => openExternal(`${pr.url}/checks`),
          }, t('checksMore')))
      }

      function LinkPickerModal({ data, store, onClose, t: baseT }) {
        const t = makeT(baseT)
        const [query, setQuery] = React.useState('')
        const [kindFilter, setKindFilter] = React.useState('all')
        const [pendingKeys, setPendingKeys] = React.useState(() => new Set())
        const [directBusy, setDirectBusy] = React.useState(false)
        const [error, setError] = React.useState('')
        const [activeIdx, setActiveIdx] = React.useState(-1)
        const pickerRef = React.useRef(null)

        const linked = Boolean(data?.linked)
        const remote = data?.remote ?? null
        const fullName = data?.repo?.fullName || remote?.fullName || ''
        const linkedItems = data?.linkedItems ?? []
        const linkedKeySet = React.useMemo(
          () => new Set(linkedItems.map(item => itemRefKey(item, remote, fullName).toLowerCase())),
          [linkedItems, remote, fullName],
        )

        const directRef = parseClientRefInput(query, remote)
        const canDirectLink = Boolean(directRef && !linkedKeySet.has(directRef.key.toLowerCase()))
        const needle = query.trim().toLowerCase()
        const repoUrl = data?.repo?.url || remote?.url
        const searchRepo = () => {
          const type = kindFilter === 'all' ? '' : `is:${kindFilter} `
          const params = new URLSearchParams({ q: type + query.trim() })
          openExternal(`${repoUrl}/${kindFilter === 'pr' ? 'pulls' : 'issues'}?${params}`)
        }

        const groups = React.useMemo(() => {
          const rawMentions = (data?.mentions ?? []).map(item => ({
            ...item,
            refKey: itemRefKey(item, remote, fullName),
          }))
          const mentionKeys = new Set(rawMentions.map(item => item.refKey.toLowerCase()))

          const repoSplit = splitRepoName(fullName)
          const repoHost = remote?.host || 'github.com'
          const repoOwner = remote?.owner || repoSplit.owner
          const repoName = remote?.repo || repoSplit.name
          const repoKeys = new Set()

          const rawPrs = (data?.pullRequests ?? []).reduce((acc, pr) => {
            const refKey = `item:${repoHost}/${fullName}#${pr.number}`
            const lower = refKey.toLowerCase()
            repoKeys.add(lower)
            if (!mentionKeys.has(lower)) {
              acc.push({ ...pr, kind: 'pr', host: repoHost, owner: repoOwner, repo: repoName, fullName, refKey })
            }
            return acc
          }, [])

          const rawIssues = (data?.issues ?? []).reduce((acc, issue) => {
            const refKey = `item:${repoHost}/${fullName}#${issue.number}`
            const lower = refKey.toLowerCase()
            repoKeys.add(lower)
            if (!mentionKeys.has(lower)) {
              acc.push({ ...issue, kind: 'issue', host: repoHost, owner: repoOwner, repo: repoName, fullName, refKey })
            }
            return acc
          }, [])

          const otherLinked = linkedItems
            .map(item => ({ ...item, refKey: itemRefKey(item, remote, fullName) }))
            .filter(item => {
              const lower = item.refKey.toLowerCase()
              return !mentionKeys.has(lower) && !repoKeys.has(lower)
            })

          const filterList = list => list.filter(item => {
            if (kindFilter !== 'all' && item.kind !== kindFilter) return false
            return itemMatchesQuery(item, needle)
          })

          return [
            { id: 'mentions', title: t('pickerGroupMentions'), items: filterList(rawMentions), showSnippet: true },
            { id: 'other', title: t('pickerGroupOtherLinked'), items: filterList(otherLinked), showSnippet: false },
            { id: 'prs', title: t('pickerGroupPrs'), items: filterList(rawPrs), showSnippet: false },
            { id: 'issues', title: t('pickerGroupIssues'), items: filterList(rawIssues), showSnippet: false },
          ].filter(group => group.items.length > 0)
        }, [data, linkedItems, remote, fullName, kindFilter, needle, t])

        const flatItems = React.useMemo(() => {
          const out = []
          for (const group of groups) {
            for (const item of group.items) out.push(item)
          }
          return out
        }, [groups])

        React.useEffect(() => {
          setActiveIdx(prev => {
            if (flatItems.length === 0) return -1
            if (prev < 0) return -1
            return Math.min(prev, flatItems.length - 1)
          })
        }, [flatItems.length])

        React.useEffect(() => {
          if (activeIdx < 0) return
          const row = pickerRef.current?.querySelector(`[data-pick-idx="${activeIdx}"]`)
          row?.scrollIntoView?.({ block: 'nearest' })
        }, [activeIdx])

        const toggleCandidate = React.useCallback(async (item, nextLinked) => {
          if (!store) return
          const refKey = itemRefKey(item, remote, fullName)
          const lower = refKey.toLowerCase()
          if (pendingKeys.has(lower)) return
          setError('')
          setPendingKeys(prev => { const next = new Set(prev); next.add(lower); return next })
          try {
            if (nextLinked) {
              await store.addLink(toRefPayload(item, item.kind, remote, fullName))
            } else {
              await store.removeLink(refKey)
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : t('linkFailed'))
          } finally {
            setPendingKeys(prev => { const next = new Set(prev); next.delete(lower); return next })
          }
        }, [store, remote, fullName, pendingKeys, t])

        const submitDirect = async () => {
          if (!store || !canDirectLink || directBusy) return
          setError('')
          setDirectBusy(true)
          try {
            await store.addLink({ input: directRef.input })
            setQuery('')
            notify(t('linkedToast'), true)
          } catch (err) {
            setError(err instanceof Error ? err.message : t('linkFailed'))
          } finally {
            setDirectBusy(false)
          }
        }

        React.useEffect(() => {
          const onPickerKeyDown = event => {
            if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
            if (event.metaKey || event.ctrlKey || event.altKey) return
            const rootEl = pickerRef.current
            if (!rootEl) return
            if (typeof isBehindModal === 'function' && isBehindModal(rootEl)) return
            if (document.querySelector('[data-menu-popup], [role="menu"]')) return
            const target = event.target
            if (target instanceof HTMLElement) {
              if (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm')) {
                return
              }
            }
            if (event.key === '/') {
              const inputEl = rootEl.querySelector('input[type="search"], input')
              if (inputEl instanceof HTMLElement) {
                event.preventDefault()
                inputEl.focus()
              }
              return
            }
            if (flatItems.length === 0) return
            if (event.key === 'j' || event.key === 'J' || event.key === 'ArrowDown') {
              event.preventDefault()
              setActiveIdx(prev => (prev < 0 ? 0 : Math.min(flatItems.length - 1, prev + 1)))
              return
            }
            if (event.key === 'k' || event.key === 'K' || event.key === 'ArrowUp') {
              event.preventDefault()
              setActiveIdx(prev => (prev <= 0 ? 0 : prev - 1))
              return
            }
            if (event.key === 'Enter' && activeIdx >= 0 && activeIdx < flatItems.length) {
              if (target instanceof HTMLElement && target.closest('button, a, [role="tab"], [role="checkbox"]')) return
              event.preventDefault()
              const item = flatItems[activeIdx]
              const isLinked = linkedKeySet.has(item.refKey.toLowerCase())
              void toggleCandidate(item, !isLinked)
            }
          }
          window.addEventListener('keydown', onPickerKeyDown)
          return () => window.removeEventListener('keydown', onPickerKeyDown)
        }, [flatItems, activeIdx, linkedKeySet, toggleCandidate])

        const onInputKeyDown = event => {
          if (event.nativeEvent?.isComposing || event.isComposing || event.keyCode === 229) return
          if (event.key === 'ArrowDown' && flatItems.length > 0) {
            event.preventDefault()
            setActiveIdx(prev => (prev < 0 ? 0 : Math.min(flatItems.length - 1, prev + 1)))
            return
          }
          if (event.key === 'ArrowUp' && flatItems.length > 0) {
            event.preventDefault()
            setActiveIdx(prev => (prev <= 0 ? 0 : prev - 1))
            return
          }
          if (event.key === 'Enter') {
            if (canDirectLink) {
              event.preventDefault()
              void submitDirect()
            } else if (activeIdx >= 0 && activeIdx < flatItems.length) {
              event.preventDefault()
              const item = flatItems[activeIdx]
              const isLinked = linkedKeySet.has(item.refKey.toLowerCase())
              void toggleCandidate(item, !isLinked)
            }
          }
        }

        let flatCursor = 0

        return h(Modal, {
          open: true,
          onClose,
          title: t('linkModalTitle'),
          closeLabel: t('close'),
          className: 'ghp-picker-modal',
          contentClassName: 'ghp-pm-c',
          footer: h('div', { className: 'ghp-picker-footer' },
            h('span', { className: 'ghp-picker-summary' }, fmt(t('pickerLinkedCount'), { n: linkedItems.length })),
            h(Button, { variant: 'primary', size: 'sm', onClick: onClose }, t('done'))),
        },
        h('div', { className: 'ghp-picker', ref: pickerRef },
          h('div', { className: 'ghp-picker-controls' },
            h(Input, {
              type: 'search',
              icon: h(IconSearchOutlineRegular, { size: 14 }),
              value: query,
              placeholder: linked ? t('linkInputPhRepo') : t('linkInputPhUrl'),
              'aria-label': t(linked ? 'linkInputPhRepo' : 'linkInputPhUrl'),
              'aria-describedby': 'ghp-picker-scope',
              onChange: event => {
                setQuery(event.target.value)
                setActiveIdx(-1)
                if (error) setError('')
              },
              onKeyDown: onInputKeyDown,
            }),
            h('div', { className: 'ghp-picker-scope' },
              h('span', { className: 'ghp-picker-summary', id: 'ghp-picker-scope' },
                t(linked ? 'pickerScope' : 'pickerScopeLocal')),
              linked && repoUrl && needle && h(Button, {
                variant: 'outline', size: 'sm', icon: h(IconRightUpOutlineRegular, { size: 14 }),
                onClick: searchRepo,
              }, t('pickerSearchRepo'))),
            h(SegmentedTabs, {
              size: 'sm',
              label: t('linkFilterLabel'),
              value: kindFilter,
              items: [
                { id: 'ghp-tab-all', panelId: 'ghp-picker-list', value: 'all', label: t('filterAll') },
                { id: 'ghp-tab-pr', panelId: 'ghp-picker-list', value: 'pr', label: t('filterPrs') },
                { id: 'ghp-tab-issue', panelId: 'ghp-picker-list', value: 'issue', label: t('filterIssues') },
              ],
              onChange: next => {
                setKindFilter(next)
                setActiveIdx(-1)
              },
            })),
          canDirectLink && h('div', { className: 'ghp-picker-direct' },
            h(IconLinkOutlineRegular, { size: 14, className: 'ghp-icon-muted' }),
            h('span', { className: 'ghp-picker-direct-label', title: directRef.label }, directRef.label),
            h(Button, {
              variant: 'primary',
              size: 'sm',
              disabled: directBusy,
              onClick: () => void submitDirect(),
            }, directBusy ? t('linking') : t('linkDirectAction'))),
          error && h('div', { role: 'alert', className: 'ghp-picker-err' }, error),
          h('div', { id: 'ghp-picker-list', className: 'ghp-picker-list' },
            groups.length === 0 && !canDirectLink
              ? h('div', { className: 'ghp-picker-empty' }, t(linked ? 'pickerEmptyRepo' : 'pickerEmptyUrl'))
              : groups.map(group => h('div', { key: group.id, className: 'ghp-picker-group' },
                h('div', { className: 'ghp-picker-group-head' }, `${group.title} · ${group.items.length}`),
                h('ul', { className: 'ghp-picker-items' },
                  ...group.items.map(item => {
                    const idx = flatCursor++
                    const lower = item.refKey.toLowerCase()
                    const isLinked = linkedKeySet.has(lower)
                    const isPending = pendingKeys.has(lower)
                    const isActive = idx === activeIdx
                    const crossRepo = !linked || (item.fullName || '').toLowerCase() !== fullName.toLowerCase()
                    const tag = pickerStatusTag(item, t)
                    const ago = formatAgo(item.updatedAt, t)
                    const latestOcc = group.showSnippet && Array.isArray(item.occurrences) ? item.occurrences[0] : null
                    const iconEl = itemIconEl(item)
                    return h('li', {
                      key: lower,
                      className: 'ghp-pick-row',
                      'data-linked': isLinked || undefined,
                      'data-active': isActive ? 'true' : undefined,
                      'data-pick-idx': idx,
                    },
                    h(Checkbox, {
                      checked: isLinked,
                      disabled: isPending,
                      label: h('span', { className: 'ghp-sr-only' }, item.title),
                      onChange: next => void toggleCandidate(item, next),
                    }),
                    h('button', {
                      type: 'button',
                      className: 'ghp-pick-btn',
                      disabled: isPending,
                      onFocus: () => setActiveIdx(idx),
                      onClick: () => void toggleCandidate(item, !isLinked),
                    },
                    h('span', { className: 'ghp-pick-top' },
                      h('span', { className: 'ghp-pick-icon', 'aria-hidden': true }, iconEl),
                      h('span', { className: 'ghp-pick-title' }, item.title)),
                    h('span', { className: 'ghp-pick-meta' },
                      h('span', null, crossRepo ? `${item.fullName}#${item.number}` : `#${item.number}`),
                      tag,
                      item.author && h('span', null, `@${item.author}`),
                      ago && h('span', null, ago)),
                    latestOcc?.snippet && h('span', { className: 'ghp-pick-snippet' },
                      fmt(t('mentionQuote'), {
                        speaker: latestOcc.role === 'user' ? t('roleUser') : t('roleAssistant'),
                        snippet: latestOcc.snippet,
                      }))))
                  })))))))
      }

      return { ChecksDrawer, LinkPickerModal }
    }

    return { createDrawerViews }
  },
  meta: () => ({
    stylesheets: {
      'client.drawer.css': { text: () => `.ghp-ci,.ghp-picker-modal{--g1:var(--dsw-alias-label-primary);--g2:var(--dsw-alias-label-secondary);--g3:var(--dsw-alias-label-tertiary);--ge:var(--dsw-alias-state-error-primary);--gw:var(--dsw-alias-state-warn-primary);--gb:var(--dsw-alias-state-business-primary);--gh:var(--dsw-alias-interactive-bg-hover);--gr:var(--dsw-radius-sm);--gf:var(--dsw-font-xxs-12)}.ghp-ci,.ghp-ci-list,.ghp-ci-item,.ghp-picker,.ghp-picker-controls,.ghp-picker-list,.ghp-picker-group,.ghp-picker-items{display:flex;flex-direction:column;min-width:0}.ghp-ci-list,.ghp-picker-items{margin:0;padding:0;list-style:none}.ghp-ci-sum,.ghp-ci-link,.ghp-picker-direct-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ghp-ci-note,.ghp-ci-path,.ghp-picker-group-head,.ghp-picker-summary,.ghp-picker-empty{color:var(--g3)}.ghp-pick-snippet{color:var(--g2)}.ghp-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}[role=dialog].ghp-picker-modal{width:min(540px,100%);max-height:100%}.ghp-pm-c{min-height:0;overflow-y:auto;overscroll-behavior:contain}.ghp-picker{gap:10px}.ghp-picker-controls{gap:8px}.ghp-picker-scope{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:6px}.ghp-picker-direct{display:flex;align-items:center;gap:8px;min-width:0;padding:8px 10px;border-radius:var(--gr);background:var(--dsw-alias-card-fill)}.ghp-picker-direct-label{flex:1 1 auto;color:var(--g1);font:var(--dsw-font-xs-13);font-weight:500;font-variant-numeric:tabular-nums}.ghp-picker-err{padding:6px 10px;border-radius:var(--gr);background:color-mix(in srgb,var(--ge) 8%,transparent);color:var(--ge);font:var(--gf);line-height:16px;overflow-wrap:anywhere}.ghp-picker-list{gap:10px;max-height:min(54dvh,400px);overflow-y:auto;overscroll-behavior:contain;padding-right:2px}.ghp-picker-group{gap:2px}.ghp-picker-group-head{padding:4px 4px 2px;font:var(--gf);font-variant-numeric:tabular-nums}.ghp-picker-items{gap:0}.ghp-pick-row{display:flex;align-items:flex-start;gap:8px;min-width:0;padding:7px 8px;border-radius:var(--gr);border-bottom:.5px solid var(--dsw-alias-border-l1);transition:background-color 120ms ease}.ghp-pick-row:last-child{border-bottom:0}.ghp-pick-row[data-linked]{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}.ghp-pick-row[data-active=true]{background:var(--gh);box-shadow:inset 2px 0 0 var(--gb)}.ghp-pick-btn{flex:1 1 auto;display:flex;flex-direction:column;gap:3px;min-width:0;padding:0;border:0;background:0 0;color:var(--g1);text-align:left;cursor:pointer}.ghp-pick-btn:disabled{opacity:.55;cursor:default}.ghp-pick-btn:focus-visible,.ghp-ci-link:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--gb));outline-offset:1px;border-radius:var(--dsw-radius-xs)}.ghp-pick-top{display:flex;align-items:flex-start;gap:6px;min-width:0}.ghp-pick-icon{display:inline-flex;flex:none;align-items:center;justify-content:center;width:14px;height:18px}.ghp-pick-title{flex:1 1 auto;min-width:0;font:var(--dsw-font-xs-13);line-height:18px;white-space:normal;overflow-wrap:anywhere}.ghp-pick-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding-left:20px;color:var(--g3);font:var(--gf);line-height:16px;font-variant-numeric:tabular-nums}.ghp-pick-snippet{padding-left:20px;font:var(--gf);line-height:16px;overflow-wrap:anywhere}.ghp-picker-empty{padding:20px 12px;text-align:center;font:var(--dsw-font-xs-13);line-height:18px}.ghp-picker-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%}.ghp-picker-summary{font:var(--gf);font-variant-numeric:tabular-nums}.ghp-ci{gap:6px;margin:0 0 6px 24px;padding:8px 10px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill);color:var(--g2);font:var(--gf);line-height:16px}.ghp-ci-head{display:flex;align-items:center;gap:4px;min-width:0}.ghp-ci-sum{flex:1 1 auto;font-variant-numeric:tabular-nums}.ghp-ci-list{gap:0}.ghp-ci-item{gap:3px;padding:6px 0;border-top:.5px solid var(--dsw-alias-border-l1)}.ghp-ci-item:first-child{padding-top:2px;border-top:0}.ghp-ci-item:last-child{padding-bottom:0}.ghp-ci-name{display:flex;align-items:baseline;gap:6px;min-width:0}.ghp-ci-link{flex:0 1 auto;padding:0;border:0;background:0 0;color:var(--g1);font:inherit;font-weight:500;text-align:left;cursor:pointer}.ghp-ci-concl{flex:none;color:var(--ge);font-variant-numeric:tabular-nums}.ghp-ci-note{overflow-wrap:anywhere}.ghp-ci-ann{display:flex;flex-direction:column;gap:2px;margin:0;padding:0 0 0 8px;list-style:none;border-left:2px solid color-mix(in srgb,var(--ge) 40%,transparent);overflow-wrap:anywhere}.ghp-ci-path{font-family:var(--ds-font-family-code,ui-monospace,monospace);font-variant-numeric:tabular-nums}.ghp-ci-log.ghp-ci-log,.ghp-ci-log.ghp-ci-log:not(:last-child){max-height:240px;margin:4px 0 0;border:0;border-radius:var(--gr);background:var(--dsw-alias-markdown-code-block);overflow:auto;overscroll-behavior:contain;font-size:11px;font-variant-numeric:tabular-nums}.ghp-ci-log pre{margin:0}.ghp-ci-more.ghp-ci-more{align-self:flex-start;padding:0 6px;height:24px;font-size:12px}@media (hover:hover){.ghp-pick-row:hover{background:var(--gh)}.ghp-ci-link:hover{text-decoration:underline}}@media (max-width:600px){.ghp-ci{margin-left:6px}}@media (max-width:767px){}@media (pointer:coarse){.ghp-picker-controls input{font-size:16px}}@media (prefers-reduced-motion:reduce){.ghp-pick-row{transition:none}}` },
    },
  }),
})
