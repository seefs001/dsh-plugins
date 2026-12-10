window.__ModuleLoader__.load({
  id: 'dsh-session-groups',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, Menu, StateDot, Tag,
      IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
      IconEditOutlineRegular, IconFolderCloseRegular, IconFolderOpenRegular,
      IconPinFillRegular, IconPinOutlineRegular, IconPlusOutlineRegular, IconSearchOutlineRegular,
      IconSparkleRegular, IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const PICK_LIMIT = 50

    function highlight(text, q) {
      if (!q) return text
      const at = text.toLowerCase().indexOf(q)
      if (at < 0) return text
      return [text.slice(0, at), h('mark', { key: 'm' }, text.slice(at, at + q.length)), text.slice(at + q.length)]
    }

    function createGroupsPage(api) {
      const {
        ctx, store, t, tf, op, addMany, connect, fetchSmart, postSmartOp, applyGroups,
        isSmartGroup, orderedMembers, dirName, relativeTime, countLabel, pendingKindOf,
        isFailedSession, statusDot, statusTag, openLinkedTask, groupMenuItems, hasType,
        useLocale, useGroups, useSmart, useSmartMod, useSessions, useSessionStatuses,
        useTaskBySession, useDocumentDragging, useSessionDrop, useRangeSelect,
        GroupName, IconGroups, IconUngroup, GROUP_MIME, UNGROUPED_KEY,
      } = api

      function Picker({ group, groups, list, onClose }) {
        const [query, setQuery] = React.useState('')
        const [active, setActive] = React.useState(0)
        const inputRef = React.useRef(null)
        const listRef = React.useRef(null)
        React.useEffect(() => { inputRef.current?.focus() }, [])
        const q = query.trim().toLowerCase()
        const { items, total } = React.useMemo(() => {
          const owner = new Map()
          for (const g of groups) for (const id of g.sessionIds) owner.set(id, g)
          const all = list.ids
            .map(id => list.byId[id])
            .filter(s => s && !s.blank && s.origin !== 'subagent' && owner.get(s.id) !== group)
            .filter(s => !q || (s.displayTitle ?? '').toLowerCase().includes(q) || dirName(s.cwd).toLowerCase().includes(q) || s.id.startsWith(q))
            .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
          return { items: all.slice(0, PICK_LIMIT).map(s => ({ s, owner: owner.get(s.id) })), total: all.length }
        }, [list, groups, group, q])
        const current = Math.min(active, Math.max(items.length - 1, 0))
        React.useEffect(() => {
          listRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
        }, [current, items])
        const add = item => { if (item) void op({ action: 'add', groupId: group.id, sessionId: item.s.id }).catch(() => {}) }
        const onKeyDown = e => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.max(0, Math.min(current + 1, items.length - 1))) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(current - 1, 0)) }
          else if (e.key === 'Enter') { e.preventDefault(); add(items[current]) }
          else if (e.key === 'Escape') {
            e.preventDefault(); e.stopPropagation()
            if (query) { setQuery(''); setActive(0) } else onClose()
          }
        }
        const status = items.length === 0
          ? (q ? tf('noMatches', { q: query.trim() }) : t('noCandidates'))
          : total > PICK_LIMIT ? tf('moreResults', { n: PICK_LIMIT }) : null
        const kbd = (key, label) => h('span', null, h('kbd', null, key), label)
        return h('div', { className: 'sg-sp' },
          h(Input, {
            ref: inputRef,
            type: 'search',
            icon: h(IconSearchOutlineRegular, { size: 14 }),
            value: query,
            placeholder: t('searchPlaceholder'),
            'aria-label': t('searchPlaceholder'),
            role: 'combobox',
            'aria-expanded': true,
            'aria-controls': `sg-results-${group.id}`,
            'aria-activedescendant': items[current] ? `sg-opt-${group.id}-${items[current].s.id}` : undefined,
            onChange: e => { setQuery(e.target.value); setActive(0) },
            onKeyDown,
          }),
          items.length > 0 ? h('div', { ref: listRef, id: `sg-results-${group.id}`, className: 'sg-sp-results', role: 'listbox' },
            items.map((item, i) => h('button', {
              key: item.s.id, id: `sg-opt-${group.id}-${item.s.id}`, type: 'button', tabIndex: -1,
              className: 'sg-result', role: 'option', 'aria-selected': i === current,
              onMouseMove: () => { if (i !== current) setActive(i) },
              onMouseDown: e => e.preventDefault(),
              onClick: () => { add(item); inputRef.current?.focus() },
            },
            h('span', { className: `sg-result-title${q ? '' : ' sg-plain'}` }, highlight(item.s.displayTitle || item.s.id, q)),
            h('span', { className: 'sg-result-meta' }, item.owner ? tf('inGroup', { name: item.owner.name }) : dirName(item.s.cwd)),
            h('span', { className: 'sg-result-add' }, h(IconPlusOutlineRegular, { size: 14 }))))) : null,
          status ? h('p', { className: 'sg-note' }, status) : null,
          h('div', { className: 'sg-spfoot' },
            h('div', { className: 'sg-hint' }, kbd('↑↓', t('hintMove')), kbd('↵', t('hintAdd')), kbd('Esc', t('hintClose'))),
            h(Button, { size: 'sm', variant: 'ghost', onClick: onClose }, t('done'))))
      }

      function RailGroupItem({ group, index, groups, list, statuses, taskBySession, smartMatches, selected, onSelect }) {
        const [over, setOver] = React.useState(false)
        const depth = React.useRef(0)
        const smart = isSmartGroup(group)
        const memberIds = smart ? (smartMatches?.[group.id] ?? []).filter(id => Boolean(list.byId[id])) : group.sessionIds
        const failedCount = memberIds.filter(id => isFailedSession(statuses.get(id), taskBySession?.get(id))).length
        const waitingCount = memberIds.filter(id => Boolean(pendingKindOf(statuses.get(id)))).length
        const runningCount = memberIds.filter(id => Boolean(statuses.get(id)?.running ?? list.byId[id]?.running)).length
        const accepts = e => hasType(e, GROUP_MIME) || (!smart && hasType(e, 'text/plain'))
        const dropProps = {
          onDragEnter: e => { if (!accepts(e)) return; e.preventDefault(); depth.current += 1; setOver(true) },
          onDragOver: e => { if (!accepts(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'move' },
          onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (depth.current === 0) setOver(false) },
          onDrop: e => {
            depth.current = 0
            setOver(false)
            if (hasType(e, GROUP_MIME)) {
              e.preventDefault(); e.stopPropagation()
              const dragged = e.dataTransfer.getData(GROUP_MIME)
              const from = groups.findIndex(g => g.id === dragged)
              if (from < 0 || from === index) return
              const beforeGroupId = from < index ? groups[index + 1]?.id : group.id
              void op({ action: 'move_group', groupId: dragged, beforeGroupId }).catch(() => {})
              return
            }
            if (smart) return
            const id = e.dataTransfer.getData('text/plain')?.trim()
            const summary = id ? list.byId[id] : undefined
            if (!summary || summary.blank) return
            e.preventDefault(); e.stopPropagation()
            if (!group.sessionIds.includes(id)) void op({ action: 'add', groupId: group.id, sessionId: id }).catch(() => {})
          },
        }
        const meta = [
          failedCount ? tf('failedBadge', { n: failedCount }) : null,
          waitingCount ? tf('waitingBadge', { n: waitingCount }) : null,
          !smart && group.pinned.length ? tf('pinnedBadge', { n: group.pinned.length }) : null,
          runningCount ? tf('runningBadge', { n: runningCount }) : null,
        ].filter(Boolean).join(' · ')
        return h('button', {
          type: 'button',
          className: `sg-rail-item${over ? ' sg-dropping' : ''}`,
          'aria-current': selected || undefined,
          draggable: true,
          onDragStart: e => {
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData(GROUP_MIME, group.id)
          },
          onClick: onSelect,
          ...dropProps,
        },
        h('span', { className: 'sg-rail-top' },
          h('span', { className: 'sg-rail-icon' }, h(smart ? IconSparkleRegular : (selected ? IconFolderOpenRegular : IconFolderCloseRegular), { size: 15 })),
          h('span', { className: 'sg-rail-name' }, group.name),
          statusDot(failedCount > 0, waitingCount > 0, runningCount > 0, 10),
          h('span', { className: 'sg-rail-count' }, memberIds.length)),
        meta ? h('span', { className: 'sg-rail-meta' }, meta) : null)
      }

      function SelectMenu({ value, label, ariaLabel, groups: list, disabled, align = 'start', onSelect }) {
        const [open, setOpen] = React.useState(false)
        const ref = React.useRef(null)
        const shown = open && !disabled
        return h(Menu, {
          open: shown,
          anchor: h(Button, {
            ref, variant: 'outline', size: 'sm', className: 'sg-sb', disabled,
            'aria-label': ariaLabel ? `${ariaLabel}: ${label}` : label,
            'aria-haspopup': 'menu', 'aria-expanded': shown,
            onClick: () => setOpen(v => !v),
          },
          h('span', { className: 'sg-sl' }, label),
          h('span', { className: 'sg-sc', 'data-open': shown || undefined, 'aria-hidden': true }, h(IconChevronDownOutlineRegular, { size: 12 }))),
          className: 'sg-sw',
          items: groupMenuItems(list),
          selectedId: value,
          onSelect: id => { ref.current?.focus({ preventScroll: true }); setOpen(false); if (id !== value) onSelect?.(id) },
          onClose: () => setOpen(false),
          align, side: 'bottom', portal: true, autoFocus: true, minWidthFromAnchor: true, maxVisibleRows: 10,
        })
      }

      function MemberRow({ id, summary, status, group, groups, pinned, locale, task, triage, smartMod }) {
        const title = summary?.displayTitle || summary?.title
        const open = () => { if (summary) ctx.uiWorkspace.openSession(id) }
        const stop = fn => e => { e.stopPropagation(); fn() }
        const otherGroups = groups.filter(g => !isSmartGroup(g) && g.id !== group.id)
        const dir = dirName(summary?.cwd)
        const pendingKind = pendingKindOf(status)
        const failed = isFailedSession(status, task)
        const running = Boolean(status?.running ?? summary?.running)
        return h('div', {
          className: 'sg-row', role: 'button', tabIndex: 0, title: title ?? id,
          draggable: Boolean(summary),
          onDragStart: summary ? e => {
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', id)
          } : undefined,
          onClick: open,
          onKeyDown: e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); open() } },
        },
        h('span', { className: 'sg-lead', 'data-pinned': pinned || undefined },
          statusDot(failed, pendingKind, running, 11) ?? (pinned ? h(IconPinFillRegular, { size: 13 }) : null)),
        h('div', { className: 'sg-row-body' },
          h('div', { className: 'sg-row-top' },
            h('span', { className: `sg-rtitle${summary ? '' : ' sg-missing'}` }, title ?? `${t('unknownSession')} · ${id.slice(0, 8)}`),
            smartMod ? h(smartMod.AiOriginBadge, { triage }) : null,
            task ? h('button', {
              type: 'button', className: 'sg-task-pill',
              title: `${task.ident} · ${task.title}${task.stageName ? ` (${task.stageName})` : ''}`,
              'aria-label': `${task.ident} · ${task.title}`,
              onClick: stop(() => openLinkedTask(task.id)),
            }, h('span', { className: 'sg-task-dot', style: { background: task.stageColor }, 'aria-hidden': true }), task.ident) : null,
            statusTag(failed, pendingKind),
            dir ? h(Tag, { tone: 'quiet' }, dir) : null),
          summary?.updatedAt ? h('div', { className: 'sg-row-sub' }, relativeTime(summary.updatedAt, locale)) : null),
        h('div', { className: 'sg-ractions', onClick: e => e.stopPropagation() },
          otherGroups.length > 0
            ? h(SelectMenu, {
              label: t('moveToPick'), ariaLabel: t('moveTo'), align: 'end', groups: otherGroups,
              onSelect: target => void op({ action: 'add', groupId: target, sessionId: id }).catch(() => {}),
            })
            : null,
          h(Button, {
            size: 'sm', variant: pinned ? 'outline' : 'ghost',
            icon: h(pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 }),
            'aria-pressed': pinned,
            title: pinned ? t('unpin') : t('pin'),
            'aria-label': pinned ? t('unpin') : t('pin'),
            onClick: stop(() => void op({ action: 'pin', sessionId: id, pinned: !pinned }).catch(() => {})),
          }),
          h(Button, {
            size: 'sm', variant: 'ghost', className: 'sg-remove',
            icon: h(IconUngroup, { size: 13 }),
            title: t('remove'), 'aria-label': t('remove'),
            onClick: stop(() => void op({ action: 'remove', sessionId: id }).catch(() => {})),
          })))
      }

      function GroupWorkspace({ group, index, groups, list, statuses, locale, view, smart, smartMod, onEditMeta }) {
        const [picking, setPicking] = React.useState(false)
        const [query, setQuery] = React.useState('')
        const [filter, setFilter] = React.useState('all')
        React.useEffect(() => { setPicking(false); setQuery(''); setFilter('all') }, [group.id])

        const editing = view.editing === `page:${group.id}`
        const members = React.useMemo(() => orderedMembers(group, list.byId), [group, list.byId])
        const pinnedSet = React.useMemo(() => new Set(group.pinned), [group.pinned])
        const waitingCount = members.filter(id => Boolean(pendingKindOf(statuses.get(id)))).length
        const runningCount = members.filter(id => Boolean(statuses.get(id)?.running ?? list.byId[id]?.running)).length
        const taskBySession = useTaskBySession()

        const q = query.trim().toLowerCase()
        const filtered = React.useMemo(() => members.filter(id => {
          const s = list.byId[id]
          const st = statuses.get(id)
          if (filter === 'pinned' && !pinnedSet.has(id)) return false
          if (filter === 'waiting' && !pendingKindOf(st)) return false
          if (filter === 'running' && !(st?.running ?? s?.running)) return false
          if (!q) return true
          const hay = `${s?.displayTitle ?? ''} ${s?.title ?? ''} ${dirName(s?.cwd)} ${id}`.toLowerCase()
          return hay.includes(q)
        }), [members, list.byId, statuses, pinnedSet, filter, q])

        const hasFilters = Boolean(q) || filter !== 'all'
        const filterChips = [
          ['all', t('filterAll'), members.length],
          ...(waitingCount ? [['waiting', t('filterWaiting'), waitingCount]] : []),
          ...(group.pinned.length ? [['pinned', t('filterPinned'), group.pinned.length]] : []),
          ...(runningCount ? [['running', t('filterRunning'), runningCount]] : []),
        ]

        return h('div', { className: 'sg-stack' },
          h('section', { className: 'sg-hero' },
            h('div', { className: 'sg-hero-top' },
              h('div', { className: 'sg-hero-title' },
                editing
                  ? h(GroupName, { group })
                  : h('h2', { onDoubleClick: () => store.setView({ editing: `page:${group.id}` }) }, group.name),
                h('div', { className: 'sg-pills' },
                  h(Tag, { tone: 'neutral' }, countLabel(members.length)),
                  waitingCount ? h(Tag, { tone: 'warning' }, tf('waitingBadge', { n: waitingCount })) : null,
                  group.pinned.length ? h(Tag, { tone: 'outline' }, tf('pinnedBadge', { n: group.pinned.length })) : null,
                  runningCount ? h(Tag, { tone: 'info' }, tf('runningBadge', { n: runningCount })) : null),
                smartMod ? h(smartMod.ManualGroupMeta, { group, onEditMeta }) : null),
              h('div', { className: 'sg-hero-actions' },
                h(Button, {
                  size: 'sm', variant: picking ? 'primary' : 'outline',
                  icon: h(IconPlusOutlineRegular, { size: 13 }),
                  'aria-pressed': picking,
                  onClick: () => setPicking(p => !p),
                }, picking ? t('closePicker') : t('addSession')),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconEditOutlineRegular, { size: 13 }),
                  title: t('rename'), 'aria-label': t('rename'),
                  onClick: () => store.setView({ editing: `page:${group.id}` }),
                }),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconChevronUpOutlineRegular, { size: 13 }),
                  title: t('moveUp'), 'aria-label': t('moveUp'),
                  disabled: index === 0,
                  onClick: () => void op({ action: 'move_group', groupId: group.id, beforeGroupId: groups[index - 1]?.id }).catch(() => {}),
                }),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconChevronDownOutlineRegular, { size: 13 }),
                  title: t('moveDown'), 'aria-label': t('moveDown'),
                  disabled: index === groups.length - 1,
                  onClick: () => void op({ action: 'move_group', groupId: group.id, beforeGroupId: groups[index + 2]?.id }).catch(() => {}),
                }),
                h(Button, {
                  size: 'sm', variant: 'ghost', className: 'sg-danger-text',
                  icon: h(IconTrashOutlineRegular, { size: 13 }),
                  title: t('delete'), 'aria-label': t('delete'),
                  onClick: () => store.setView({ pendingDelete: group }),
                })))),

          picking ? h(Picker, { group, groups, list, onClose: () => setPicking(false) }) : null,

          members.length > 0 ? h('div', { className: 'sg-bar' },
            h(Input, {
              type: 'search', className: 'sg-bar-search',
              icon: h(IconSearchOutlineRegular, { size: 14 }),
              value: query,
              placeholder: t('filterGroupSessions'),
              'aria-label': t('filterGroupSessions'),
              onChange: e => setQuery(e.target.value),
            }),
            filterChips.length > 1 ? h('div', { className: 'sg-chips', role: 'group', 'aria-label': t('filterGroupSessions') },
              filterChips.map(([key, label, n]) => h('button', {
                key, type: 'button', className: 'sg-chip', 'aria-pressed': filter === key,
                onClick: () => setFilter(key),
              }, label, h('span', { className: 'sg-chip-n' }, n)))) : null) : null,

          members.length === 0
            ? h('div', { className: 'sg-empty' },
              h(IconFolderOpenRegular, { size: 22 }),
              h('p', null, t('emptyGroup')),
              h('p', { className: 'sg-note' }, t('emptyGroupHint')),
              !picking ? h(Button, { size: 'sm', variant: 'outline', icon: h(IconPlusOutlineRegular, { size: 13 }), onClick: () => setPicking(true) }, t('addSession')) : null)
            : filtered.length === 0
              ? h('div', { className: 'sg-empty' },
                h('p', null, t('noFilterMatches')),
                hasFilters ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setQuery(''); setFilter('all') } }, t('resetFilters')) : null)
              : h('div', { className: 'sg-list' },
                filtered.map(id => h(MemberRow, {
                  key: id, id, summary: list.byId[id], status: statuses.get(id), group, groups, pinned: pinnedSet.has(id), locale,
                  task: taskBySession.get(id) ?? null, triage: smart?.triageBySession?.[id] ?? null, smartMod,
                }))))
      }

      function UngroupedWorkspace({ sessions, groups, statuses, locale, onCreateWith, smart, smartMod, onOrganize, onReviewSuggestions, onApplyAllSuggestions, onDismissSuggestions }) {
        const manualGroups = React.useMemo(() => groups.filter(g => !isSmartGroup(g)), [groups])
        const [query, setQuery] = React.useState('')
        const [targetGroup, setTargetGroup] = React.useState(manualGroups[0]?.id ?? '')
        const [busy, setBusy] = React.useState(false)

        React.useEffect(() => {
          if (!manualGroups.some(g => g.id === targetGroup)) setTargetGroup(manualGroups[0]?.id ?? '')
        }, [manualGroups, targetGroup])

        const validIds = React.useMemo(() => new Set(sessions.map(s => s.id)), [sessions])
        const q = query.trim().toLowerCase()
        const filtered = React.useMemo(() => sessions.filter(s => {
          if (!q) return true
          return `${s.displayTitle ?? ''} ${s.title ?? ''} ${dirName(s.cwd)} ${s.id}`.toLowerCase().includes(q)
        }), [sessions, q])
        const order = React.useMemo(() => filtered.map(s => s.id), [filtered])
        const isValid = React.useCallback(id => validIds.has(id), [validIds])
        const { ids: selectedIds, set: selected, toggle, clear: clearSel, selectAll } = useRangeSelect(order, isValid)

        const addSelected = async () => {
          if (!selectedIds.length || !targetGroup || busy) return
          setBusy(true)
          try { await addMany(targetGroup, selectedIds); clearSel() } catch {} finally { setBusy(false) }
        }

        const createSelected = async () => {
          if (!selectedIds.length || busy) return
          setBusy(true)
          try { await onCreateWith(selectedIds); clearSel() } finally { setBusy(false) }
        }

        return h('div', { className: 'sg-stack' },
          h('section', { className: 'sg-hero' },
            h('div', { className: 'sg-hero-top' },
              h('div', { className: 'sg-hero-title' },
                h('h2', null, t('ungrouped')),
                h('p', { className: 'sg-note' }, t('ungroupedIntro'))),
              h(Tag, { tone: 'neutral' }, countLabel(sessions.length)))),

          smartMod ? h(smartMod.UngroupedSmartBar, {
            ungroupedCount: sessions.length, smart, onOrganize, onReviewSuggestions,
            onApplyAllSuggestions, onDismissAll: onDismissSuggestions,
          }) : null,

          sessions.length > 0 ? h('div', { className: 'sg-bar' },
            h(Input, {
              type: 'search', className: 'sg-bar-search',
              icon: h(IconSearchOutlineRegular, { size: 14 }),
              value: query,
              placeholder: t('filterUngrouped'),
              'aria-label': t('filterUngrouped'),
              onChange: e => setQuery(e.target.value),
            }),
            filtered.length > 0 ? h(Button, {
              size: 'sm', variant: 'ghost', disabled: busy,
              onClick: () => selectAll(order),
            }, t('selectShown')) : null) : null,

          selectedIds.length > 0 ? h('div', { className: 'sg-batch', role: 'region', 'aria-live': 'polite' },
            h('span', { className: 'sg-batch-count' }, tf('selectedCount', { n: selectedIds.length })),
            manualGroups.length > 0 ? h(SelectMenu, {
              value: targetGroup,
              label: manualGroups.find(g => g.id === targetGroup)?.name ?? t('addToPick'),
              ariaLabel: t('addTo'), disabled: busy, groups: manualGroups, onSelect: setTargetGroup,
            }) : null,
            manualGroups.length > 0 ? h(Button, { size: 'sm', variant: 'primary', disabled: busy || !targetGroup, onClick: () => void addSelected() }, t('addSelectedTo')) : null,
            h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: () => void createSelected() }, t('createWithSelected')),
            h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: clearSel }, t('clearSelection'))) : null,

          sessions.length === 0
            ? h('div', { className: 'sg-empty' },
              h(IconGroups, { size: 22 }),
              h('p', null, t('emptyUngrouped')))
            : filtered.length === 0
              ? h('div', { className: 'sg-empty' },
                h('p', null, t('noFilterMatches')),
                h(Button, { size: 'sm', variant: 'ghost', onClick: () => setQuery('') }, t('resetFilters')))
              : h('div', { className: 'sg-list' },
                filtered.map(s => {
                  const title = s.displayTitle || s.title || s.id
                  const checked = selected.has(s.id)
                  const dir = dirName(s.cwd)
                  return h('div', {
                    key: s.id, className: 'sg-row', 'data-selected': checked || undefined,
                    role: 'button', tabIndex: 0, title,
                    draggable: true,
                    onDragStart: e => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', s.id)
                    },
                    onClick: e => {
                      if (e.shiftKey || e.metaKey || e.ctrlKey) { e.preventDefault(); toggle(s.id, !checked, e.shiftKey); return }
                      ctx.uiWorkspace.openSession(s.id)
                    },
                    onKeyDown: e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); ctx.uiWorkspace.openSession(s.id) } },
                  },
                  h('span', { onClick: e => { e.stopPropagation(); if (e.shiftKey) { e.preventDefault(); toggle(s.id, !checked, true) } } },
                    h(Checkbox, {
                      checked, disabled: busy,
                      label: h('span', { className: 'sg-sr-only' }, tf('selectSession', { title })),
                      title: tf('selectSession', { title }),
                      onChange: next => toggle(s.id, next, false),
                    })),
                  h('div', { className: 'sg-row-body' },
                    h('div', { className: 'sg-row-top' },
                      (() => {
                        const st = statuses.get(s.id)
                        const pendingKind = pendingKindOf(st)
                        const failed = isFailedSession(st, null)
                        const running = Boolean(st?.running ?? s.running)
                        return h(React.Fragment, null,
                          statusDot(failed, pendingKind, running, 10),
                          h('span', { className: 'sg-rtitle' }, title),
                          statusTag(failed, pendingKind))
                      })(),
                      dir ? h(Tag, { tone: 'quiet' }, dir) : null),
                    s.updatedAt ? h('div', { className: 'sg-row-sub' }, relativeTime(s.updatedAt, locale)) : null),
                  h('div', { className: 'sg-ractions', onClick: e => e.stopPropagation() },
                    manualGroups.length > 0
                      ? h(SelectMenu, {
                        label: t('addToPick'), ariaLabel: t('addTo'), align: 'end', disabled: busy, groups: manualGroups,
                        onSelect: target => void op({ action: 'add', groupId: target, sessionId: s.id }).catch(() => {}),
                      })
                      : h(Button, {
                        size: 'sm', variant: 'outline', disabled: busy,
                        onClick: () => void onCreateWith([s.id]),
                      }, t('newGroup'))))
                })))
      }

      function GroupsPage() {
        const loc = useLocale()
        const { groups, status } = useGroups()
        const smart = useSmart()
        const smartMod = useSmartMod()
        const list = useSessions()
        const statuses = useSessionStatuses()
        const taskBySession = useTaskBySession()
        const view = store.view()
        const dragging = useDocumentDragging()
        const [ruleModal, setRuleModal] = React.useState({ open: false, group: null })
        const [metaModal, setMetaModal] = React.useState({ open: false, group: null })
        const [orgModal, setOrgModal] = React.useState({ open: false, items: null })
        const [settingsOpen, setSettingsOpen] = React.useState(false)

        React.useEffect(() => { void fetchSmart(false) }, [])

        const ungrouped = React.useMemo(() => {
          const grouped = new Set()
          for (const g of groups) if (!isSmartGroup(g)) for (const id of g.sessionIds) grouped.add(id)
          return list.ids
            .map(id => list.byId[id])
            .filter(s => s && !s.blank && s.origin !== 'subagent' && !grouped.has(s.id))
            .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
        }, [groups, list])

        const applyAllSuggestions = async pending => {
          if (!Array.isArray(pending) || pending.length === 0) return
          try {
            const res = await postSmartOp({ action: 'apply_plan', items: pending })
            if (Array.isArray(res?.groups)) applyGroups(res.groups, true)
            await fetchSmart(true)
          } catch {}
        }
        const dismissAllSuggestions = async () => {
          try { await postSmartOp({ action: 'dismiss_suggestion', recordRejection: true }); await fetchSmart(true) } catch {}
        }

        const activeKey = view.selected === UNGROUPED_KEY
          ? UNGROUPED_KEY
          : groups.some(g => g.id === view.selected)
            ? view.selected
            : groups[0]?.id ?? UNGROUPED_KEY

        const create = async sessionIds => {
          try {
            const payload = Array.isArray(sessionIds) && sessionIds.length
              ? (sessionIds.length === 1
                ? { action: 'create', name: t('defaultName'), sessionId: sessionIds[0] }
                : { action: 'create', name: t('defaultName'), sessionIds })
              : { action: 'create', name: t('defaultName') }
            const { groupId } = await op(payload)
            store.setView({ selected: groupId, editing: `page:${groupId}` })
          } catch {}
        }

        const newDrop = useSessionDrop(list, sessionId => void create([sessionId]))
        const selectedIndex = groups.findIndex(g => g.id === activeKey)
        const selectedGroup = selectedIndex >= 0 ? groups[selectedIndex] : null
        const syncDot = status === 'ready' ? 'done' : status === 'error' ? 'error' : 'ongoing'
        const syncLabel = status === 'ready' ? t('synced') : status === 'error' ? t('offline') : t('syncing')

        return h('section', { className: 'sg-page', 'aria-label': t('panel') },
          h('div', { className: 'sg-inner' },
            h('header', { className: 'sg-head' },
              h('div', { className: 'sg-head-copy' },
                h('h1', { className: 'sg-title' }, t('panel')),
                h('p', { className: 'sg-note' }, t('intro'))),
              h('div', { className: 'sg-head-actions' },
                h('span', { className: 'sg-live', role: 'status' }, h(StateDot, { state: syncDot, size: syncDot === 'ongoing' ? undefined : 8 }), syncLabel),
                smartMod ? h(smartMod.SmartHeaderActions, {
                  onNewSmart: () => setRuleModal({ open: true, group: null }),
                  onOpenSettings: () => setSettingsOpen(true),
                }) : null,
                h(Button, {
                  size: 'sm', variant: 'primary',
                  icon: h(IconPlusOutlineRegular, { size: 14 }),
                  onClick: () => void create(),
                }, t('newGroup')))),

            status === 'error'
              ? h('div', { className: 'sg-banner', 'data-tone': 'error', role: 'alert' },
                h(IconWarningTriangleOutlineRegular, { size: 14 }),
                h('span', { className: 'sg-banner-text' }, t('loadFailed')),
                h(Button, { size: 'sm', variant: 'outline', onClick: connect }, t('retry')))
              : null,

            status === 'loading'
              ? h('div', { className: 'sg-empty', role: 'status' },
                h(StateDot, { state: 'ongoing', size: 16 }),
                h('p', null, t('loading')))
              : h('div', { className: 'sg-hub' },
                h('nav', { className: 'sg-rail', 'aria-label': t('groupsHeading') },
                  h('div', { className: 'sg-rail-label' },
                    h('span', null, t('groupsHeading')),
                    h('span', null, groups.length)),
                  groups.map((group, index) => h(RailGroupItem, {
                    key: group.id, group, index, groups, list, statuses, taskBySession, smartMatches: smart?.matchesByGroup,
                    selected: activeKey === group.id,
                    onSelect: () => store.setView({ selected: group.id, editing: null }),
                  })),
                  dragging || newDrop.over
                    ? h('div', { className: `sg-dropzone${newDrop.over ? ' sg-dropping' : ''}`, ...newDrop.props },
                      h(IconPlusOutlineRegular, { size: 14 }), t('dropNew'))
                    : null,
                  groups.length > 0 ? h('div', { className: 'sg-rail-sep' }) : null,
                  h('button', {
                    type: 'button',
                    className: 'sg-rail-item',
                    'aria-current': activeKey === UNGROUPED_KEY || undefined,
                    onClick: () => store.setView({ selected: UNGROUPED_KEY, editing: null }),
                  },
                  h('span', { className: 'sg-rail-top' },
                    h('span', { className: 'sg-rail-icon' }, h(IconGroups, { size: 15 })),
                    h('span', { className: 'sg-rail-name' }, t('ungrouped')),
                    h('span', { className: 'sg-rail-count' }, ungrouped.length)))),

                selectedGroup
                  ? (isSmartGroup(selectedGroup) && smartMod
                    ? h(smartMod.SmartGroupWorkspace, {
                      group: selectedGroup, index: selectedIndex, groups, list, statuses, locale: loc.active,
                      smart, taskBySession, onEditRules: g => setRuleModal({ open: true, group: g }),
                    })
                    : h(GroupWorkspace, {
                      group: selectedGroup, index: selectedIndex, groups, list, statuses, locale: loc.active, view,
                      smart, smartMod, onEditMeta: g => setMetaModal({ open: true, group: g }),
                    }))
                  : groups.length === 0 && ungrouped.length === 0
                    ? h('div', { className: 'sg-empty' },
                      h(IconGroups, { size: 26 }),
                      h('p', null, t('empty')),
                      h('p', { className: 'sg-note' }, t('emptyHint')),
                      h(Button, { size: 'sm', variant: 'primary', icon: h(IconPlusOutlineRegular, { size: 14 }), onClick: () => void create() }, t('newGroup')))
                    : h(UngroupedWorkspace, {
                      sessions: ungrouped, groups, statuses, locale: loc.active, onCreateWith: create,
                      smart, smartMod,
                      onOrganize: () => setOrgModal({ open: true, items: null }),
                      onReviewSuggestions: items => setOrgModal({ open: true, items }),
                      onApplyAllSuggestions: applyAllSuggestions,
                      onDismissSuggestions: dismissAllSuggestions,
                    }))),
          smartMod ? h(React.Fragment, null,
            h(smartMod.SmartRuleModal, {
              open: ruleModal.open, initialGroup: ruleModal.group, smart, locale: loc.active,
              onClose: () => setRuleModal({ open: false, group: null }),
              onSaved: gid => { if (gid) store.setView({ selected: gid, editing: null }) },
            }),
            h(smartMod.ManualGroupEditModal, {
              open: metaModal.open, group: metaModal.group,
              onClose: () => setMetaModal({ open: false, group: null }),
            }),
            h(smartMod.OrganizeModal, {
              open: orgModal.open, initialSuggestions: orgModal.items, groups, list, locale: loc.active,
              onClose: () => setOrgModal({ open: false, items: null }),
            }),
            h(smartMod.SmartSettingsModal, {
              open: settingsOpen,
              onClose: () => setSettingsOpen(false),
            })) : null)
      }

      return { GroupsPage }
    }

    return { createGroupsPage }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `.sg-page{--sg-t1:var(--dsw-alias-label-primary);--sg-t2:var(--dsw-alias-label-secondary);--sg-t3:var(--dsw-alias-label-tertiary);--sg-hv:var(--dsw-alias-interactive-bg-hover);--sg-b1:var(--dsw-alias-border-l1);--sg-b2:var(--dsw-alias-border-l2);--sg-ac:var(--dsw-alias-state-business-primary);--sg-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));--sg-er:var(--dsw-alias-state-error-primary);--sg-wn:var(--dsw-alias-state-warn-label);--sg-mp:var(--dsw-alias-bg-layer-1);--sg-cf:var(--dsw-alias-card-fill);--sg-act:var(--dsw-specific-sidebar-nav-item-active);--sg-rs:var(--dsw-radius-sm);--sg-rm:var(--dsw-radius-md);--sg-rx:var(--dsw-radius-xl);container-type:inline-size;height:100%;overflow-y:auto;overscroll-behavior:contain;background:var(--dsw-alias-bg-base);color:var(--sg-t1);font-size:13px;line-height:20px}.sg-page *,.sg-page *::before,.sg-page *::after{box-sizing:border-box}.sg-page :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:-2px}.sg-inner,.sg-head-copy,.sg-rail,.sg-rail-item,.sg-stack,.sg-hero,.sg-hero-title,.sg-list,.sg-row-body,.sg-sp,.sg-sp-results,.sg-empty{display:flex;flex-direction:column}.sg-head-copy,.sg-rail,.sg-rail-item,.sg-rail-top,.sg-stack,.sg-hero,.sg-hero-title,.sg-bar-search,.sg-sw,.sg-sb.sg-sb,.sg-list,.sg-row,.sg-row-body,.sg-row-top,.sg-row-sub{min-width:0}.sg-inner{gap:20px;width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px}[data-platform=darwin] .sg-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0))}.sg-head,.sg-hero-top{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.sg-head{gap:16px}.sg-head-copy{gap:4px;flex:1 1 280px}.sg-title{margin:0;font-size:20px;line-height:28px;font-weight:600}.sg-note{margin:0;font-size:13px;line-height:20px;color:var(--sg-t2);overflow-wrap:anywhere}.sg-head-actions,.sg-banner,.sg-rail-top,.sg-rail-meta,.sg-hero-actions,.sg-pills,.sg-chips,.sg-bar,.sg-batch,.sg-row,.sg-row-top,.sg-row-sub,.sg-ractions,.sg-result,.sg-spfoot,.sg-dropzone{display:flex;align-items:center}.sg-live,.sg-chip,.sg-lead,.sg-task-pill{display:inline-flex;align-items:center}.sg-head-actions{gap:10px;flex:none}.sg-live{gap:6px;font-size:12px;color:var(--sg-t3);white-space:nowrap}.sg-banner{gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-lg);background:var(--sg-mp);border:.5px solid var(--sg-b1);font-size:12px;line-height:18px;color:var(--sg-t2)}.sg-banner[data-tone=error]{color:var(--sg-er);border-color:color-mix(in srgb,var(--sg-er) 28%,transparent);background:var(--dsw-alias-interactive-bg-hover-danger)}.sg-banner>svg,.sg-rail-icon,.sg-rail-count,.sg-hero-actions,.sg-sc,.sg-lead,.sg-ractions,.sg-result-meta,.sg-result-add,.sg-task-pill{flex:none}.sg-banner-text,.sg-rail-name,.sg-batch-count,.sg-sl,.sg-row-body{flex:1 1 auto}.sg-banner-text{min-width:0}.sg-hub{display:grid;grid-template-columns:minmax(220px,260px) minmax(0,1fr);gap:20px;align-items:start}@container (max-width:740px){.sg-hub{grid-template-columns:minmax(0,1fr)}.sg-rail{position:static}}.sg-rail{gap:6px;position:sticky;top:16px}.sg-rail-label{display:flex;align-items:center;justify-content:space-between;padding:0 8px 2px;font-size:11px;line-height:16px;font-weight:500;color:var(--sg-t3);letter-spacing:.02em;text-transform:uppercase}.sg-rail-sep{height:.5px;margin:6px 4px;background:var(--sg-b1)}.sg-rail-item{gap:4px;width:100%;padding:9px 11px;border:.5px solid transparent;border-radius:var(--sg-rm);background:0 0;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color .15s,border-color .15s,box-shadow .15s}.sg-rail-item[aria-current=true],.sg-row[data-selected=true]{background:var(--sg-act)}.sg-rail-item.sg-dropping{background:var(--sg-hv);box-shadow:inset 0 0 0 1.5px var(--sg-ring)}.sg-rail-top{gap:7px}.sg-rail-icon,.sg-sc,.sg-result-add{display:inline-flex;color:var(--sg-t3)}.sg-rail-item[aria-current=true] .sg-rail-icon{color:var(--sg-t1)}.sg-rail-name,.sg-rtitle,.sg-sl,.sg-result-title,.sg-result-meta{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sg-rail-name{font-weight:500;font-size:13px;line-height:18px}.sg-rail-count,.sg-chip-n,.sg-task-pill{font-variant-numeric:tabular-nums}.sg-rail-count{font-size:11px;line-height:16px;color:var(--sg-t3)}.sg-rail-meta{gap:6px;padding-left:22px;font-size:11px;line-height:16px;color:var(--sg-t3)}.sg-stack{gap:14px}.sg-hero{gap:10px;padding:16px 18px;border-radius:var(--sg-rx);border:.5px solid var(--sg-b2);background:var(--sg-cf)}.sg-hero-top{gap:12px}.sg-hero-title{gap:4px;flex:1 1 220px}.sg-hero-title h2{margin:0;font-size:16px;line-height:22px;font-weight:500;overflow-wrap:anywhere}.sg-hero-actions,.sg-pills,.sg-chips{gap:6px;flex-wrap:wrap}.sg-rename{width:100%;max-width:360px;height:30px;padding:0 8px;border:.5px solid var(--sg-ring);border-radius:var(--sg-rs);background:var(--dsw-alias-bg-base);color:var(--sg-t1);font:inherit;font-size:15px;font-weight:500;outline:none}.sg-bar{gap:8px;flex-wrap:wrap}.sg-bar-search{flex:1 1 220px}.sg-chip{gap:4px;height:26px;padding:0 10px;border:.5px solid var(--sg-b2);border-radius:999px;background:0 0;color:var(--sg-t2);font:inherit;font-size:12px;cursor:pointer;transition:background-color .15s,border-color .15s,color .15s}.sg-chip[aria-pressed=true]{background:var(--sg-act);border-color:var(--dsw-alias-border-l3);color:var(--sg-t1);font-weight:500}.sg-chip-n{color:var(--sg-t3)}.sg-batch{gap:8px;flex-wrap:wrap;padding:9px 12px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-state-business-tertiary);border:.5px solid color-mix(in srgb,var(--sg-ac) 26%,transparent);font-size:12px}.sg-batch-count{font-weight:500}.sg-sw{display:inline-flex;max-width:190px}.sg-sb.sg-sb{max-width:100%;justify-content:space-between;gap:6px;font-weight:400}.sg-sl{text-align:left}.sg-sc{transition:transform 120ms ease}.sg-sc[data-open=true]{transform:rotate(180deg)}.sg-list{border:.5px solid var(--sg-b2);border-radius:var(--sg-rx);background:var(--sg-cf);overflow:hidden}.sg-row{gap:10px;padding:10px 12px;border-top:.5px solid var(--sg-b1);cursor:pointer;transition:background-color .12s}.sg-row:first-child{border-top:0}.sg-row[draggable=true]{cursor:grab}.sg-lead{justify-content:center;width:16px;color:var(--sg-t3)}.sg-lead[data-pinned=true]{color:var(--sg-t1)}.sg-row-body{gap:2px}.sg-row-top,.sg-row-sub{gap:6px}.sg-rtitle{flex:0 1 auto;font-size:13.5px;line-height:20px;font-weight:500}.sg-rtitle.sg-missing{color:var(--sg-t3);font-weight:400}.sg-row-sub{font-size:11.5px;line-height:16px;color:var(--sg-t3)}.sg-ractions{gap:4px}.sg-remove.sg-remove{color:var(--sg-t2)}.sg-danger-text.sg-danger-text{color:var(--sg-er)}.sg-sp{gap:8px;padding:12px;border:.5px solid var(--sg-b2);border-radius:var(--sg-rx);background:var(--sg-cf);animation:sg-in .14s ease}@keyframes sg-in{from{opacity:0;transform:translateY(-3px)}}.sg-sp-results{gap:2px;max-height:260px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}.sg-result{gap:8px;width:100%;height:34px;padding:0 8px 0 10px;border:0;border-radius:var(--sg-rs);background:0 0;color:var(--sg-t1);font:inherit;text-align:left;cursor:pointer}.sg-result[aria-selected=true]{background:var(--sg-hv)}.sg-result-title{flex:1;font-size:13px;line-height:18px;color:var(--sg-t2)}.sg-result-title mark{background:none;color:var(--sg-t1);font-weight:500}.sg-result-title.sg-plain{color:var(--sg-t1)}.sg-result-meta{max-width:40%;font-size:11.5px;color:var(--sg-t3)}.sg-result-add{transition:opacity .12s}.sg-spfoot{justify-content:space-between;gap:8px;padding-top:8px;border-top:.5px solid var(--sg-b1)}.sg-hint{display:flex;gap:10px;font-size:11px;line-height:16px;color:var(--sg-t3);white-space:nowrap;overflow:hidden}.sg-hint kbd{display:inline-block;min-width:16px;margin-right:4px;padding:0 3px;border:.5px solid var(--sg-b2);border-radius:var(--dsw-radius-xs);font:inherit;font-size:10px;line-height:14px;text-align:center;color:var(--sg-t2)}.sg-empty{align-items:center;justify-content:center;gap:8px;padding:48px 20px;text-align:center;color:var(--sg-t3);font-size:14px}.sg-empty p{margin:0}.sg-dropzone{justify-content:center;gap:6px;padding:10px 12px;border:.5px dashed var(--dsw-alias-border-l3);border-radius:var(--sg-rm);color:var(--sg-t3);font-size:12px;line-height:18px;transition:border-color .12s,background-color .12s,color .12s}.sg-dropzone.sg-dropping{border-color:var(--sg-ring);background:var(--sg-hv);color:var(--sg-t1)}.sg-task-pill{gap:4px;height:18px;padding:0 6px;border:.5px solid var(--sg-b2);border-radius:999px;background:0 0;color:var(--sg-t2);font:inherit;font-size:11px;line-height:1;white-space:nowrap;cursor:pointer}.sg-task-pill:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:1px}.sg-task-dot{width:6px;height:6px;border-radius:50%}@container (max-width:560px){.sg-row{flex-wrap:wrap;align-items:flex-start;row-gap:8px}.sg-row-top{flex-wrap:wrap}.sg-lead:empty{display:none}.sg-row-body{flex:1 1 calc(100% - 36px)}.sg-ractions{width:100%;justify-content:flex-end;padding-top:4px}.sg-sw{max-width:none;flex:1 1 120px}.sg-sb.sg-sb{width:100%}}@media(hover:hover){.sg-rail-item:hover,.sg-row:hover{background:var(--sg-hv)}.sg-chip:hover,.sg-task-pill:hover{background:var(--sg-hv);color:var(--sg-t1)}.sg-remove.sg-remove:hover{color:var(--sg-t1)}.sg-result-add{opacity:0}.sg-result:hover .sg-result-add,.sg-result[aria-selected=true] .sg-result-add{opacity:1}}@media(hover:none){.sg-hint{display:none}}@media(max-width:600px){.sg-row-top{flex-wrap:wrap}}@media(max-width:768px){.sg-inner,[data-platform=darwin] .sg-inner{padding:8px 16px calc(36px + env(safe-area-inset-bottom));gap:14px}.sg-hub{grid-template-columns:minmax(0,1fr);gap:12px}.sg-rail{position:static;flex-direction:row;align-items:center;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 20px 2px 2px;mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent);-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}.sg-rail::-webkit-scrollbar{display:none}.sg-rail-label,.sg-rail-sep,.sg-rail-meta{display:none}.sg-rail-item{flex:none;width:auto;max-width:80%;min-height:36px;justify-content:center;padding:5px 12px;border-color:var(--sg-b2);border-radius:999px;background:var(--sg-cf)}.sg-rail-item[aria-current=true]{background:var(--sg-act);border-color:var(--dsw-alias-border-l3)}.sg-rail-top{max-width:100%}.sg-lead:empty{display:none}}@media(pointer:coarse){.sg-rename,.sg-page input,.sg-page textarea,.sg-page select{font-size:16px}.sg-rename{height:36px;min-height:36px}.sg-sb.sg-sb,.sg-page button:not(.sg-task-pill){min-height:36px}}@media(prefers-reduced-motion:reduce){.sg-sp{animation:none}.sg-page *{transition:none!important}}` },
    },
  }),
})
