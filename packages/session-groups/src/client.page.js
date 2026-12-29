window.__ModuleLoader__.load({
  id: 'dsh-session-groups',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, Menu, StateDot, Tag, isBehindModal,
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
        isFailedSession, statusDot, statusTag, TaskLink, sessionTitle, useMemberFilters, removeWithUndo, groupMenuItems, hasType,
        useLocale, useGroups, useSmart, useSmartMod, subscribeSessionList, useSessionStatuses, useSessionContentSearch,
        useTaskBySession, useDocumentDragging, useSessionDrop, useRangeSelect,
        GroupName, IconGroups, IconUngroup, GROUP_MIME, UNGROUPED_KEY,
      } = api

      function usePageSessions() {
        const cacheRef = React.useRef({ ids: [], byId: {} })
        const getSnapshot = React.useCallback(() => {
          const raw = ctx.sessions.list.getSnapshot()
          const rawIds = Array.isArray(raw?.ids) ? raw.ids : []
          const rawById = raw?.byId ?? {}
          const prev = cacheRef.current
          const nextIds = []
          const nextById = {}
          let changed = false
          for (const id of rawIds) {
            const s = rawById[id]
            if (!s || s.blank || s.origin === 'subagent') continue
            nextIds.push(id)
            const prevEntry = prev.byId[id]
            const running = Boolean(s.running)
            if (
              prevEntry
              && prevEntry.displayTitle === s.displayTitle
              && prevEntry.title === s.title
              && prevEntry.cwd === s.cwd
              && prevEntry.updatedAt === s.updatedAt
              && prevEntry.running === running
              && prevEntry.origin === s.origin
            ) {
              nextById[id] = prevEntry
            } else {
              changed = true
              nextById[id] = {
                id: s.id ?? id,
                displayTitle: s.displayTitle,
                title: s.title,
                cwd: s.cwd,
                updatedAt: s.updatedAt,
                running,
                origin: s.origin,
                blank: false,
              }
            }
          }
          if (
            !changed
            && nextIds.length === prev.ids.length
            && nextIds.every((id, i) => id === prev.ids[i])
          ) {
            return prev
          }
          const next = { ids: nextIds, byId: nextById }
          cacheRef.current = next
          return next
        }, [])
        return React.useSyncExternalStore(subscribeSessionList, getSnapshot)
      }

      function Picker({ group, groups, list, onClose }) {
        const [query, setQuery] = React.useState('')
        const [active, setActive] = React.useState(0)
        const inputRef = React.useRef(null)
        const listRef = React.useRef(null)
        React.useEffect(() => { inputRef.current?.focus() }, [])
        const q = query.trim().toLowerCase()
        const contentHits = useSessionContentSearch(query, { archived: 'exclude' })
        const { items, total } = React.useMemo(() => {
          const owner = new Map()
          for (const g of groups) for (const id of g.sessionIds) owner.set(id, g)
          const all = list.ids
            .map(id => list.byId[id])
            .filter(s => s && !s.blank && s.origin !== 'subagent' && owner.get(s.id) !== group)
            .filter(s => !q || contentHits.has(s.id) || sessionTitle(s).toLowerCase().includes(q) || dirName(s.cwd).toLowerCase().includes(q) || s.id.startsWith(q))
            .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
          return { items: all.slice(0, PICK_LIMIT).map(s => ({ s, owner: owner.get(s.id) })), total: all.length }
        }, [list, groups, group, q, contentHits])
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
            h('span', { className: `sg-result-title${q ? '' : ' sg-plain'}`, title: sessionTitle(item.s) }, highlight(sessionTitle(item.s), q)),
            h('span', { className: 'sg-result-meta', title: item.owner ? tf('inGroup', { name: item.owner.name }) : (item.s.cwd || '') }, item.owner ? tf('inGroup', { name: item.owner.name }) : dirName(item.s.cwd)),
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
          waitingCount ? tf('waitingBadge', { n: waitingCount }) : null,
          failedCount ? tf('failedBadge', { n: failedCount }) : null,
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
          h('span', { className: 'sg-rail-name', title: group.name }, group.name),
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
        const title = sessionTitle(summary, id)
        const open = () => { if (summary) ctx.uiWorkspace.openSession(id) }
        const stop = fn => e => { e.stopPropagation(); fn() }
        const otherGroups = groups.filter(g => !isSmartGroup(g) && g.id !== group.id)
        const dir = dirName(summary?.cwd)
        const pendingKind = pendingKindOf(status)
        const failed = isFailedSession(status, task)
        const running = Boolean(status?.running ?? summary?.running)
        return h('div', {
          className: 'sg-row',
          draggable: Boolean(summary),
          onDragStart: summary ? e => {
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', id)
          } : undefined,
          onClick: open,
        },
        h('span', { className: 'sg-lead', 'data-pinned': pinned || undefined },
          statusDot(failed, pendingKind, running, 11) ?? (pinned ? h(IconPinFillRegular, { size: 13 }) : null)),
        h('div', { className: 'sg-row-body' },
          h('div', { className: 'sg-row-top' },
            h('button', {
              type: 'button',
              className: `sg-rtitle${summary ? '' : ' sg-missing'}`,
              title,
              disabled: !summary,
              onClick: stop(open),
            }, title),
            smartMod ? h(smartMod.AiOriginBadge, { triage }) : null,
            task ? h(TaskLink, { task }) : null,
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
            onClick: stop(() => void removeWithUndo([id]).catch(() => {})),
          })))
      }

      function GroupWorkspace({ group, index, groups, list, statuses, locale, view, smart, smartMod, taskBySession, onEditMeta }) {
        const [picking, setPicking] = React.useState(false)

        const editing = view.editing === `page:${group.id}`
        const members = React.useMemo(() => orderedMembers(group, list.byId), [group, list.byId])
        const pinnedSet = React.useMemo(() => new Set(group.pinned), [group.pinned])
        const { query, setQuery, reset, controls, filtered, waitingCount, runningCount, hasFilters } =
          useMemberFilters(members, list, statuses, taskBySession, pinnedSet)

        return h('div', { className: 'sg-stack' },
          h('section', { className: 'sg-hero' },
            h('div', { className: 'sg-hero-top' },
              h('div', { className: 'sg-hero-title' },
                h('div', { className: 'sg-hero-head' },
                  editing
                    ? h(GroupName, { group })
                    : h('h2', { onDoubleClick: () => store.setView({ editing: `page:${group.id}` }) }, group.name),
                  h('div', { className: 'sg-pills' },
                    h(Tag, { tone: 'neutral' }, countLabel(members.length)),
                    waitingCount ? h(Tag, { tone: 'warning' }, tf('waitingBadge', { n: waitingCount })) : null,
                    group.pinned.length ? h(Tag, { tone: 'outline' }, tf('pinnedBadge', { n: group.pinned.length })) : null,
                    runningCount ? h(Tag, { tone: 'info' }, tf('runningBadge', { n: runningCount })) : null)),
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

          members.length > 0 || hasFilters ? h('div', { className: 'sg-bar' },
            h(Input, {
              type: 'search', className: 'sg-bar-search',
              icon: h(IconSearchOutlineRegular, { size: 14 }),
              value: query,
              placeholder: t('filterGroupSessions'),
              'aria-label': t('filterGroupSessions'),
              onChange: e => setQuery(e.target.value),
              onKeyDown: e => {
                if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
                if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') }
              },
            }),
            controls) : null,

          members.length === 0
            ? h('div', { className: 'sg-empty' },
              h(IconFolderOpenRegular, { size: 22 }),
              h('p', null, t('emptyGroup')),
              h('p', { className: 'sg-note' }, t('emptyGroupHint')),
              !picking ? h(Button, { size: 'sm', variant: 'outline', icon: h(IconPlusOutlineRegular, { size: 13 }), onClick: () => setPicking(true) }, t('addSession')) : null)
            : filtered.length === 0
              ? h('div', { className: 'sg-empty' },
                h('p', null, t('noFilterMatches')),
                hasFilters ? h(Button, { size: 'sm', variant: 'ghost', onClick: reset }, t('resetFilters')) : null)
              : h('div', { className: 'sg-list' },
                filtered.map(id => h(MemberRow, {
                  key: id, id, summary: list.byId[id], status: statuses.get(id), group, groups, pinned: pinnedSet.has(id), locale,
                  task: taskBySession.get(id) ?? null, triage: smart?.triageBySession?.[id] ?? null, smartMod,
                }))))
      }

      function UngroupedWorkspace({ sessions, groups, statuses, taskBySession, locale, onCreateWith, smart, smartMod, onOrganize, onReviewSuggestions, onApplyAllSuggestions, onDismissSuggestions }) {
        const manualGroups = React.useMemo(() => groups.filter(g => !isSmartGroup(g)), [groups])
        const [query, setQuery] = React.useState('')
        const [targetGroup, setTargetGroup] = React.useState(manualGroups[0]?.id ?? '')
        const [busy, setBusy] = React.useState(false)

        React.useEffect(() => {
          if (!manualGroups.some(g => g.id === targetGroup)) setTargetGroup(manualGroups[0]?.id ?? '')
        }, [manualGroups, targetGroup])

        const validIds = React.useMemo(() => new Set(sessions.map(s => s.id)), [sessions])
        const q = query.trim().toLowerCase()
        const contentHits = useSessionContentSearch(query, { archived: 'exclude' })
        const filtered = React.useMemo(() => sessions.filter(s => {
          if (!q) return true
          if (contentHits.has(s.id)) return true
          return `${s.displayTitle ?? ''} ${s.title ?? ''} ${dirName(s.cwd)} ${s.id}`.toLowerCase().includes(q)
        }), [sessions, q, contentHits])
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
              onKeyDown: e => {
                if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
                if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') }
              },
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
                  const title = sessionTitle(s)
                  const checked = selected.has(s.id)
                  const dir = dirName(s.cwd)
                  const openRow = e => {
                    if (e.shiftKey || e.metaKey || e.ctrlKey) { e.preventDefault(); toggle(s.id, !checked, e.shiftKey); return }
                    ctx.uiWorkspace.openSession(s.id)
                  }
                  return h('div', {
                    key: s.id, className: 'sg-row', 'data-selected': checked || undefined,
                    draggable: true,
                    onDragStart: e => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', s.id)
                    },
                    onClick: openRow,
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
                        const task = taskBySession.get(s.id)
                        const failed = isFailedSession(st, task)
                        const running = Boolean(st?.running ?? s.running)
                        return h(React.Fragment, null,
                          statusDot(failed, pendingKind, running, 10),
                          h('button', {
                            type: 'button',
                            className: 'sg-rtitle',
                            title,
                            onClick: e => { e.stopPropagation(); openRow(e) },
                          }, title),
                          task ? h(TaskLink, { task }) : null,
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
        const list = usePageSessions()
        const statuses = useSessionStatuses()
        const taskBySession = useTaskBySession()
        const view = store.view()
        const dragging = useDocumentDragging()
        const [ruleModal, setRuleModal] = React.useState({ open: false, group: null })
        const [metaModal, setMetaModal] = React.useState({ open: false, group: null })
        const [orgModal, setOrgModal] = React.useState({ open: false, items: null })
        const [settingsOpen, setSettingsOpen] = React.useState(false)
        const pageRef = React.useRef(null)

        React.useEffect(() => { void fetchSmart(false) }, [])

        const ungrouped = React.useMemo(() => {
          const grouped = new Set()
          for (const g of groups) if (!isSmartGroup(g)) for (const id of g.sessionIds) grouped.add(id)
          return list.ids
            .map(id => list.byId[id])
            .filter(s => s && !s.blank && s.origin !== 'subagent' && !grouped.has(s.id))
            .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
        }, [groups, list])

        const notifyError = error => {
          ctx.contextMenus?.notify?.(`${t('opFailed')}: ${error?.message ?? error}`, false)
        }
        const applyAllSuggestions = async pending => {
          if (!Array.isArray(pending) || pending.length === 0) return
          try {
            const res = await postSmartOp({ action: 'apply_plan', items: pending })
            if (Array.isArray(res?.groups)) applyGroups(res.groups, true)
            await fetchSmart(true)
          } catch (error) {
            notifyError(error)
          }
        }
        const dismissAllSuggestions = async () => {
          try {
            await postSmartOp({ action: 'dismiss_suggestion', recordRejection: true })
            await fetchSmart(true)
          } catch (error) {
            notifyError(error)
          }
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
        const railRef = React.useRef(null)
        const [railFade, setRailFade] = React.useState('right')

        const syncRailFade = React.useCallback(() => {
          const el = railRef.current
          if (!el) return
          const maxScroll = el.scrollWidth - el.clientWidth
          if (maxScroll <= 2) {
            setRailFade('none')
            return
          }
          const left = el.scrollLeft > 4
          const right = el.scrollLeft < maxScroll - 4
          setRailFade(left && right ? 'both' : (right ? 'right' : (left ? 'left' : 'none')))
        }, [])

        React.useEffect(() => {
          syncRailFade()
          if (typeof window === 'undefined') return undefined
          window.addEventListener('resize', syncRailFade)
          const el = railRef.current
          const ro = el && typeof ResizeObserver === 'function' ? new ResizeObserver(syncRailFade) : null
          ro?.observe(el)
          return () => {
            window.removeEventListener('resize', syncRailFade)
            ro?.disconnect()
          }
        }, [syncRailFade, status, groups.length, ungrouped.length])
        const selectedIndex = groups.findIndex(g => g.id === activeKey)
        const selectedGroup = selectedIndex >= 0 ? groups[selectedIndex] : null
        const syncDot = status === 'ready' ? 'done' : status === 'error' ? 'error' : 'ongoing'
        const syncLabel = status === 'ready' ? t('synced') : status === 'error' ? t('offline') : t('syncing')

        React.useEffect(() => {
          if (typeof window === 'undefined' || view.editing) return undefined
          const onKeyDown = e => {
            if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const target = e.target
            if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm'))) {
              return
            }
            const root = pageRef.current
            if (!root || root.closest('[inert], [hidden], [aria-hidden="true"]') || !root.getClientRects().length) return
            if ((typeof isBehindModal === 'function' && isBehindModal(root)) || document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) {
              return
            }
            if (e.key === '/' && !e.shiftKey) {
              const searchEl = root.querySelector('.sg-bar-search input, input.sg-bar-search')
              if (searchEl instanceof HTMLElement && searchEl.getClientRects().length > 0) {
                e.preventDefault()
                searchEl.focus()
                searchEl.select?.()
              }
              return
            }
            if (e.shiftKey) return
            const k = e.key.toLowerCase()
            if (k === 'n') {
              e.preventDefault()
              void create()
              return
            }
            const step = k === 'j' || k === 'arrowdown' ? 1 : (k === 'k' || k === 'arrowup' ? -1 : 0)
            if (step) {
              const inRail = target instanceof HTMLElement && Boolean(target.closest('.sg-rail'))
              if (inRail) {
                const railKeys = [...groups.map(g => g.id), UNGROUPED_KEY]
                const cur = railKeys.indexOf(activeKey)
                const next = Math.max(0, Math.min(railKeys.length - 1, (cur < 0 ? 0 : cur) + step))
                e.preventDefault()
                store.setView({ selected: railKeys[next], editing: null })
                const railBtns = root.querySelectorAll('.sg-rail .sg-rail-item')
                railBtns[next]?.focus?.()
                return
              }
              const rowEls = [...root.querySelectorAll('.sg-list .sg-row')]
              if (rowEls.length === 0) return
              e.preventDefault()
              const activeEl = document.activeElement
              const cur = rowEls.findIndex(el => el === activeEl || el.contains(activeEl))
              const next = cur < 0 ? (step > 0 ? 0 : rowEls.length - 1) : Math.max(0, Math.min(rowEls.length - 1, cur + step))
              rowEls[next]?.focus?.()
              rowEls[next]?.scrollIntoView?.({ block: 'nearest' })
            }
          }
          window.addEventListener('keydown', onKeyDown)
          return () => window.removeEventListener('keydown', onKeyDown)
        }, [view.editing, groups, activeKey])

        return h('section', { className: 'sg-page', ref: pageRef, 'aria-label': t('panel') },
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
                h('div', { className: 'sg-rail-wrap' },
                  h('nav', {
                    ref: railRef,
                    className: 'sg-rail',
                    'data-wrap': groups.length <= 5 ? 'true' : undefined,
                    'data-fade': groups.length <= 5 ? 'none' : railFade,
                    'aria-label': t('groupsHeading'),
                    onScroll: syncRailFade,
                  },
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
                  groups.length > 5 && (railFade === 'right' || railFade === 'both')
                    ? h('button', {
                      type: 'button',
                      className: 'sg-rail-more',
                      'aria-label': t('groupsHeading'),
                      onClick: () => railRef.current?.scrollBy?.({ left: 180, behavior: 'smooth' }),
                    }, h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
                      h('path', { d: 'M6 3.5L10.5 8 6 12.5' })))
                    : null),

                selectedGroup
                  ? (isSmartGroup(selectedGroup) && smartMod
                    ? h(smartMod.SmartGroupWorkspace, { key: selectedGroup.id,
                      group: selectedGroup, index: selectedIndex, groups, list, statuses, locale: loc.active,
                      smart, taskBySession, onEditRules: g => setRuleModal({ open: true, group: g }),
                    })
                    : h(GroupWorkspace, { key: selectedGroup.id, taskBySession,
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
                      sessions: ungrouped, groups, statuses, taskBySession, locale: loc.active, onCreateWith: create,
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
      'client.page.css': { text: () => `.sg-page{--sg-t1:var(--dsw-alias-label-primary);--sg-t2:var(--dsw-alias-label-secondary);--sg-t3:var(--dsw-alias-label-tertiary);--sg-hv:var(--dsw-alias-interactive-bg-hover);--sg-b1:var(--dsw-alias-border-l1);--sg-b2:var(--dsw-alias-border-l2);--sg-ac:var(--dsw-alias-state-business-primary);--sg-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));--sg-er:var(--dsw-alias-state-error-primary);--sg-wn:var(--dsw-alias-state-warn-label);--sg-mp:var(--dsw-alias-bg-layer-1);--sg-cf:var(--dsw-alias-card-fill);--sg-act:var(--dsw-specific-sidebar-nav-item-active);--sg-rs:var(--dsw-radius-sm);--sg-rm:var(--dsw-radius-md);--sg-rx:var(--dsw-radius-xl);container-type:inline-size;height:100%;overflow-y:auto;overscroll-behavior:contain;background:var(--dsw-alias-bg-base);color:var(--sg-t1);font-size:13px;line-height:20px}.sg-page *,.sg-page *::before,.sg-page *::after{box-sizing:border-box}.sg-page :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:-2px}.sg-inner,.sg-head-copy,.sg-rail,.sg-rail-item,.sg-stack,.sg-hero,.sg-hero-title,.sg-list,.sg-row-body,.sg-sp,.sg-sp-results,.sg-empty{display:flex;flex-direction:column}.sg-head-copy,.sg-rail,.sg-rail-item,.sg-rail-top,.sg-stack,.sg-hero,.sg-hero-title,.sg-bar-search,.sg-sw,.sg-sb.sg-sb,.sg-list,.sg-row,.sg-row-body,.sg-row-top,.sg-row-sub{min-width:0}.sg-inner{gap:20px;width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px}[data-platform=darwin] .sg-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0))}.sg-head,.sg-hero-top{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.sg-head{gap:16px}.sg-head-copy{gap:4px;flex:1 1 280px}.sg-title{margin:0;font-size:20px;line-height:28px;font-weight:600}.sg-note{margin:0;font-size:13px;line-height:20px;color:var(--sg-t2);overflow-wrap:anywhere}.sg-head-actions,.sg-banner,.sg-rail-top,.sg-rail-meta,.sg-hero-actions,.sg-pills,.sg-chips,.sg-bar,.sg-batch,.sg-row,.sg-row-top,.sg-row-sub,.sg-ractions,.sg-result,.sg-spfoot,.sg-dropzone{display:flex;align-items:center}.sg-live,.sg-chip,.sg-lead,.sg-task-pill{display:inline-flex;align-items:center}.sg-head-actions{gap:10px;flex:none}.sg-live{gap:6px;font-size:12px;color:var(--sg-t3);white-space:nowrap}.sg-banner{gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-lg);background:var(--sg-cf);font-size:12px;line-height:18px;color:var(--sg-t2)}.sg-banner[data-tone=error]{color:var(--sg-er);background:var(--dsw-alias-interactive-bg-hover-danger)}.sg-banner>svg,.sg-rail-icon,.sg-rail-count,.sg-hero-actions,.sg-sc,.sg-lead,.sg-ractions,.sg-result-meta,.sg-result-add,.sg-task-pill{flex:none}.sg-banner-text,.sg-rail-name,.sg-batch-count,.sg-sl,.sg-row-body{flex:1 1 auto}.sg-banner-text{min-width:0}.sg-hub{display:grid;grid-template-columns:minmax(220px,260px) minmax(0,1fr);gap:20px;align-items:start}@container (max-width:740px){.sg-hub{grid-template-columns:minmax(0,1fr)}.sg-rail{position:static}}.sg-rail{gap:4px;position:sticky;top:16px}.sg-rail-label{display:flex;align-items:center;justify-content:space-between;padding:0 8px 2px;font-size:11px;line-height:16px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--sg-t3);letter-spacing:.02em;text-transform:uppercase}.sg-rail-sep{height:.5px;margin:6px 4px;background:var(--sg-b1)}.sg-rail-item{gap:4px;width:100%;padding:9px 11px;border:0;border-radius:var(--sg-rm);background:0 0;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms ease,box-shadow 120ms ease}.sg-rail-item[aria-current=true],.sg-row[data-selected=true]{background:var(--sg-act)}.sg-rail-item.sg-dropping{background:var(--sg-hv);box-shadow:inset 0 0 0 1.5px var(--sg-ring)}.sg-rail-top{gap:7px}.sg-rail-icon,.sg-sc,.sg-result-add{display:inline-flex;color:var(--sg-t3)}.sg-rail-item[aria-current=true] .sg-rail-icon{color:var(--sg-t1)}.sg-rail-name,.sg-rtitle,.sg-sl,.sg-result-title,.sg-result-meta{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sg-rail-name{font-weight:500;font-size:13px;line-height:18px}.sg-rail-count,.sg-rail-meta,.sg-chip-n,.sg-task-pill,.sg-row-sub,.sg-batch-count,.sg-pills{font-variant-numeric:tabular-nums}.sg-rail-count{font-size:11px;line-height:16px;color:var(--sg-t3)}.sg-rail-meta{gap:6px;padding-left:22px;font-size:11px;line-height:16px;color:var(--sg-t3)}.sg-stack{gap:14px}.sg-hero{gap:10px;padding:16px 18px;border-radius:var(--sg-rx);background:var(--sg-cf)}.sg-hero-top{gap:12px}.sg-hero-title{gap:6px;flex:1 1 220px}.sg-hero-head{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;min-width:0}.sg-hero-title h2{margin:0;font-size:16px;line-height:22px;font-weight:500;overflow-wrap:anywhere}.sg-hero-actions,.sg-pills,.sg-chips{gap:6px;flex-wrap:wrap}.sg-rename{width:100%;max-width:360px;height:30px;padding:0 8px;border:.5px solid var(--sg-ring);border-radius:var(--sg-rs);background:var(--dsw-alias-bg-base);color:var(--sg-t1);font:inherit;font-size:15px;font-weight:500;outline:none}.sg-bar{gap:8px;flex-wrap:wrap}.sg-bar-search{flex:1 1 220px}.sg-chip{gap:4px;height:26px;padding:0 10px;border:0;border-radius:999px;corner-shape:round;background:var(--sg-cf);color:var(--sg-t2);font:inherit;font-size:12px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.sg-chip[aria-pressed=true]{background:var(--sg-act);color:var(--sg-t1);font-weight:500}.sg-chip-n{color:var(--sg-t3)}.sg-batch{gap:8px;flex-wrap:wrap;padding:9px 12px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-state-business-tertiary);font-size:12px}.sg-batch-count{font-weight:500}.sg-sw{display:inline-flex;max-width:190px}.sg-sb.sg-sb{max-width:100%;justify-content:space-between;gap:6px;font-weight:400}.sg-sl{text-align:left}.sg-sc{transition:transform 120ms ease}.sg-sc[data-open=true]{transform:rotate(180deg)}.sg-list{border-radius:var(--sg-rx);background:var(--sg-cf);overflow:hidden}.sg-row{gap:10px;padding:10px 12px;border-top:.5px solid var(--sg-b1);cursor:pointer;transition:background-color 120ms ease}.sg-row:first-child{border-top:0}.sg-row:focus-within{background:var(--sg-hv);box-shadow:inset 2px 0 0 var(--sg-ac)}.sg-row[draggable=true]{cursor:grab}.sg-lead{justify-content:center;width:16px;color:var(--sg-t3)}.sg-lead[data-pinned=true]{color:var(--sg-t1)}.sg-row-body{gap:2px}.sg-row-top,.sg-row-sub{gap:6px}.sg-row-top{flex-wrap:wrap}.sg-rtitle{flex:0 1 auto;max-width:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit;font-size:13.5px;line-height:20px;font-weight:500;text-align:start;cursor:pointer}.sg-rtitle:disabled{cursor:default}.sg-rtitle:focus-visible{border-radius:var(--dsw-radius-xs);outline-offset:2px}.sg-rtitle.sg-missing{color:var(--sg-t3);font-weight:400}.sg-row-sub{font-size:11.5px;line-height:16px;color:var(--sg-t3)}.sg-ractions{gap:4px}.sg-remove.sg-remove{color:var(--sg-t2)}.sg-danger-text.sg-danger-text{color:var(--sg-er)}.sg-sp{gap:8px;padding:12px;border-radius:var(--sg-rx);background:var(--sg-cf);box-shadow:var(--dsw-elevation-soft);animation:sg-in 120ms ease}@keyframes sg-in{from{opacity:0;transform:translateY(-3px)}}.sg-sp-results{gap:2px;max-height:260px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}.sg-result{gap:8px;width:100%;height:34px;padding:0 8px 0 10px;border:0;border-radius:var(--sg-rs);background:0 0;color:var(--sg-t1);font:inherit;text-align:left;cursor:pointer}.sg-result[aria-selected=true]{background:var(--sg-hv)}.sg-result-title{flex:1;font-size:13px;line-height:18px;color:var(--sg-t2)}.sg-result-title mark{background:none;color:var(--sg-t1);font-weight:500}.sg-result-title.sg-plain{color:var(--sg-t1)}.sg-result-meta{max-width:40%;font-size:11.5px;color:var(--sg-t3)}.sg-result-add{transition:opacity 120ms ease}.sg-spfoot{justify-content:space-between;gap:8px;padding-top:8px;border-top:.5px solid var(--sg-b1)}.sg-hint{display:flex;gap:10px;font-size:11px;line-height:16px;color:var(--sg-t3);white-space:nowrap;overflow:hidden}.sg-hint kbd{display:inline-block;min-width:16px;margin-right:4px;padding:0 3px;border:.5px solid var(--sg-b2);border-radius:var(--dsw-radius-xs);font:inherit;font-size:10px;line-height:14px;text-align:center;color:var(--sg-t2)}.sg-empty{align-items:center;justify-content:center;gap:8px;padding:48px 20px;text-align:center;color:var(--sg-t3);font-size:14px}.sg-empty p{margin:0}.sg-dropzone{justify-content:center;gap:6px;padding:10px 12px;border:.5px dashed var(--dsw-alias-border-l3);border-radius:var(--sg-rm);color:var(--sg-t3);font-size:12px;line-height:18px;transition:border-color 120ms ease,background-color 120ms ease,color 120ms ease}.sg-dropzone.sg-dropping{border-color:var(--sg-ring);background:var(--sg-hv);color:var(--sg-t1)}.sg-task-title,.sg-task-stage{min-width:0;max-width:14em;overflow:hidden;text-overflow:ellipsis}.sg-task-stage{max-width:8em}.sg-task-pill{max-width:100%;gap:4px;height:20px;padding:0 6px;border:.5px solid var(--sg-b1);border-radius:var(--dsw-radius-xs);background:var(--sg-cf);color:var(--sg-t2);font:inherit;font-size:11px;line-height:1;white-space:nowrap;cursor:pointer}.sg-task-pill:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:1px}.sg-task-dot{width:6px;height:6px;border-radius:50%;corner-shape:round}@container (max-width:560px){.sg-row{flex-wrap:wrap;align-items:flex-start;row-gap:8px}.sg-row-top{flex-wrap:wrap}.sg-lead:empty{display:none}.sg-row-body{flex:1 1 calc(100% - 36px)}.sg-ractions{width:100%;justify-content:flex-end;padding-top:4px}.sg-sw{max-width:none;flex:1 1 120px}.sg-sb.sg-sb{width:100%}}@media(hover:hover){.sg-rail-item:hover,.sg-row:hover{background:var(--sg-hv)}.sg-chip:hover,.sg-task-pill:hover{background:var(--sg-hv);color:var(--sg-t1)}.sg-remove.sg-remove:hover{color:var(--sg-t1)}.sg-result-add{opacity:0}.sg-result:hover .sg-result-add,.sg-result[aria-selected=true] .sg-result-add{opacity:1}}@media(hover:none){.sg-hint{display:none}}@media(max-width:600px){.sg-row-top{flex-wrap:wrap}.sg-bar-search{flex:1 1 100%;width:100%}.sg-chips{flex:1 1 100%}.sg-hero{padding:12px 14px;gap:8px}.sg-hero-top{gap:8px}.sg-hero-title{gap:6px;flex:1 1 100%}.sg-hero .sgs-meta-strip{margin-top:0;gap:4px 8px}}.sg-rail-wrap{display:contents}.sg-rail-more{display:none}@media(max-width:768px){.sg-inner,[data-platform=darwin] .sg-inner{padding:8px 16px calc(36px + env(safe-area-inset-bottom));gap:14px}.sg-hub{grid-template-columns:minmax(0,1fr);gap:12px}.sg-rail-wrap{position:relative;display:flex;align-items:center;min-width:0}.sg-rail{flex:1;min-width:0;position:static;flex-direction:row;align-items:center;gap:6px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 38px 2px 2px;mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 44px),transparent 100%);-webkit-mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 44px),transparent 100%)}.sg-rail[data-wrap=true]{flex-wrap:wrap;overflow-x:visible;padding:2px;mask-image:none;-webkit-mask-image:none}.sg-rail[data-fade=none]{mask-image:none;-webkit-mask-image:none}.sg-rail[data-fade=left]{mask-image:linear-gradient(to right,transparent 0,#000 28px,#000 100%);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 28px,#000 100%)}.sg-rail[data-fade=both]{mask-image:linear-gradient(to right,transparent 0,#000 28px,#000 calc(100% - 44px),transparent 100%);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 28px,#000 calc(100% - 44px),transparent 100%)}.sg-rail::-webkit-scrollbar{display:none}.sg-rail-more{position:absolute;right:0;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:.5px solid var(--sg-b2);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2,var(--sg-cf));color:var(--sg-t2);box-shadow:var(--dsw-elevation-soft);cursor:pointer}.sg-rail-more:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:1px}.sg-rail-label,.sg-rail-sep,.sg-rail-meta{display:none}.sg-rail-item{flex:none;width:auto;max-width:80%;min-height:36px;justify-content:center;padding:5px 12px;border-radius:999px;corner-shape:round;background:var(--sg-cf)}.sg-rail-item[aria-current=true]{background:var(--sg-act)}.sg-rail-top{max-width:100%}.sg-lead:empty{display:none}}@media(pointer:coarse){.sg-rename,.sg-page input,.sg-page textarea,.sg-page select{font-size:16px}.sg-rename{height:36px;min-height:36px}.sg-sb.sg-sb,.sg-page button:not(.sg-task-pill){min-height:36px}}@media(prefers-reduced-motion:reduce){.sg-sp{animation:none}.sg-page *{transition:none!important}}` },
    },
  }),
})
