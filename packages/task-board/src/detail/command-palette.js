import React from 'react'
import { computeDuePresets, MOD_KEY } from './primary-action.js'

const h = React.createElement

function fuzzyScore(query, text) {
  const q = String(query ?? '').trim().toLowerCase()
  if (!q) return 1
  const hay = String(text ?? '').toLowerCase()
  if (hay.includes(q)) return hay.startsWith(q) ? 100 : 80
  const words = q.split(/\s+/).filter(Boolean)
  if (words.length > 1 && words.every(w => hay.includes(w))) return 70
  let qi = 0
  for (let i = 0; i < hay.length && qi < q.length; i += 1) {
    if (hay[i] === q[qi]) qi += 1
  }
  return qi === q.length ? 40 : 0
}

export function TaskCommandPalette({
  open,
  onClose,
  task,
  identifier,
  projectStages,
  currentStage,
  primaryAction,
  primaryActionLabel,
  hasUnpublishedSpec,
  canCoS,
  isSpecView,
  hasSessions,
  t,
  tf,
  displayStageName,
  onRunCommand,
  Modal,
  ShortcutKeys,
  StageIcon,
  PriorityIcon,
  IconSearchOutlineRegular,
  IconPlayOutlineRegular,
  IconRefreshOutlineRegular,
  IconCopyOutlineRegular,
  IconLinkOutlineRegular,
  IconEditOutlineRegular,
  IconPlusOutlineRegular,
  IconClockOutlineRegular,
  IconSparkleRegular,
  IconTrashOutlineRegular,
  IconAlarmClockOutlineRegular,
  IconBranchOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconFullscreenOutlineRegular,
  IconCompactOutlineRegular,
}) {
  const [query, setQuery] = React.useState('')
  const [activeIdx, setActiveIdx] = React.useState(0)
  const listRef = React.useRef(null)

  React.useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIdx(0)
    }
  }, [open, task?.id])

  const allItems = React.useMemo(() => {
    if (!task) return []
    const items = []
    if (primaryAction && primaryActionLabel) {
      items.push({
        id: 'primary',
        group: t('cmdGroupPrimary'),
        label: primaryActionLabel,
        keywords: `primary run execute main zhudongzuo zdz ${primaryAction.kind}`,
        shortcut: [MOD_KEY, '↵'],
        icon: h(IconPlayOutlineRegular, { size: 13 }),
        run: () => onRunCommand('primary'),
      })
    }
    items.push(
      {
        id: 'edit-spec',
        group: t('cmdGroupActions'),
        label: t('cmdEditSpec'),
        keywords: 'edit spec body markdown bianji bj zhengwen zw',
        shortcut: ['E'],
        icon: h(IconEditOutlineRegular, { size: 13 }),
        run: () => onRunCommand('edit-spec'),
      },
      {
        id: 'add-subtask',
        group: t('cmdGroupActions'),
        label: t('cmdAddSubtask'),
        keywords: 'subtask child add create zirenwu zrw xinjian xj',
        shortcut: ['C'],
        icon: h(IconPlusOutlineRegular, { size: 13 }),
        run: () => onRunCommand('add-subtask'),
      },
      {
        id: 'labels',
        group: t('cmdGroupActions'),
        label: t('cmdManageLabels'),
        keywords: 'label tag biaoqian bq',
        shortcut: ['L'],
        icon: h(IconSlidersTwoOutlineRegular, { size: 13 }),
        run: () => onRunCommand('labels'),
      },
      {
        id: 'add-dep',
        group: t('cmdGroupActions'),
        label: t('cmdAddDep'),
        keywords: 'dependency blocker waiting yilai yl qianzhi qz',
        icon: h(IconBranchOutlineRegular, { size: 13 }),
        run: () => onRunCommand('add-dep'),
      },
    )
    if (hasUnpublishedSpec) {
      items.push({
        id: 'publish-spec',
        group: t('cmdGroupActions'),
        label: t('syncSpecBtn'),
        keywords: 'publish sync spec draft fabu fb tongbu tb',
        icon: h(IconRefreshOutlineRegular, { size: 13 }),
        run: () => onRunCommand('publish-spec'),
      })
    }
    items.push(
      {
        id: 'copy-agent',
        group: t('cmdGroupShare'),
        label: t('cmdCopyAgentMd'),
        keywords: 'copy agent context markdown fuzhi fz shangxiawen sxw md',
        shortcut: [MOD_KEY, '⇧', 'M'],
        icon: h(IconCopyOutlineRegular, { size: 13 }),
        run: () => onRunCommand('copy-agent'),
      },
      {
        id: 'copy-id',
        group: t('cmdGroupShare'),
        label: `${t('copyId')} (${identifier})`,
        keywords: `copy id identifier fuzhi bianhao bh ${identifier}`,
        shortcut: [MOD_KEY, '⇧', 'C'],
        icon: h(IconCopyOutlineRegular, { size: 13 }),
        run: () => onRunCommand('copy-id'),
      },
      {
        id: 'copy-link',
        group: t('cmdGroupShare'),
        label: t('copyDeepLink'),
        keywords: 'copy deep link url lianjie lj',
        icon: h(IconLinkOutlineRegular, { size: 13 }),
        run: () => onRunCommand('copy-link'),
      },
      {
        id: 'open-session',
        group: t('cmdGroupSession'),
        label: hasSessions ? t('cmdJumpSession') : t('startChat'),
        keywords: 'chat session open start agent huihua hh duihua dh qidong qd',
        icon: h(IconPlayOutlineRegular, { size: 13 }),
        run: () => onRunCommand('open-session'),
      },
      ...(hasSessions ? [{
        id: 'new-session',
        group: t('cmdGroupSession'),
        label: t('newLinkedChat'),
        keywords: 'new chat session dispatch xinhuihua xhh paidan pd',
        icon: h(IconPlusOutlineRegular, { size: 13 }),
        run: () => onRunCommand('new-session'),
      }] : []),
      ...(canCoS ? [{
        id: 'hand-cos',
        group: t('cmdGroupSession'),
        label: t('cmdHandCoS'),
        keywords: 'chief of staff cos dispatch zongkong zk paidan pd zhuanjiao zj',
        icon: h(IconSparkleRegular, { size: 13 }),
        run: () => onRunCommand('hand-cos'),
      }] : []),
      {
        id: 'toggle-surface',
        group: t('cmdGroupView'),
        label: t(isSpecView ? 'specCollapse' : 'specExpand'),
        keywords: 'wide spec drawer toggle expand collapse kuanping kp chouti ct',
        icon: h(isSpecView ? IconCompactOutlineRegular : IconFullscreenOutlineRegular, { size: 13 }),
        run: () => onRunCommand('toggle-surface'),
      },
      {
        id: 'save-routine',
        group: t('cmdGroupView'),
        label: t('saveAsRoutine'),
        keywords: 'routine template liucheng lc licheng moban mb',
        icon: h(IconAlarmClockOutlineRegular, { size: 13 }),
        run: () => onRunCommand('save-routine'),
      },
    )

    for (const st of projectStages) {
      if (st.id === currentStage?.id) continue
      const name = displayStageName(st.name)
      items.push({
        id: `stage:${st.id}`,
        group: t('cmdGroupStage'),
        label: tf('cmdMoveToStage', { stage: name }),
        keywords: `stage status move jieduan jd zhuangtai zt qiehuan qh ${st.name} ${name} ${st.category}`,
        icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
        run: () => onRunCommand(`stage:${st.id}`),
      })
    }

    const prioKeys = [
      ['urgent', '1', 'jinji jj'],
      ['high', '2', 'gao g'],
      ['medium', '3', 'zhong z'],
      ['low', '4', 'di d'],
      ['none', '0', 'wu none clear'],
    ]
    for (const [p, keyDigit, py] of prioKeys) {
      if (task.priority === p) continue
      const label = t(`prio_${p}`)
      items.push({
        id: `prio:${p}`,
        group: t('cmdGroupPriority'),
        label: tf('cmdSetPriority', { priority: label }),
        keywords: `priority youxianji yxj ${p} ${label} ${py}`,
        shortcut: [keyDigit],
        icon: h(PriorityIcon, { priority: p, size: 12 }),
        run: () => onRunCommand(`prio:${p}`),
      })
    }

    for (const preset of computeDuePresets()) {
      items.push({
        id: `due:${preset.date}`,
        group: t('cmdGroupDue'),
        label: `${t('propDue')}: ${t(preset.labelKey)} (${preset.date})`,
        keywords: `due date deadline jiezhi jz riqi rq ${t(preset.labelKey)} ${preset.key}`,
        icon: h(IconClockOutlineRegular, { size: 13 }),
        run: () => onRunCommand(`due:${preset.date}`),
      })
    }
    if (task.dueAt) {
      items.push({
        id: 'due:clear',
        group: t('cmdGroupDue'),
        label: t('clearDue'),
        keywords: 'clear due date qingchu qc jiezhi jz',
        icon: h(IconClockOutlineRegular, { size: 13 }),
        run: () => onRunCommand('due:clear'),
      })
    }

    items.push({
      id: 'delete-task',
      group: t('cmdGroupDanger'),
      label: t('deleteTask'),
      keywords: 'delete remove shanchu sc',
      danger: true,
      icon: h(IconTrashOutlineRegular, { size: 13 }),
      run: () => onRunCommand('delete-task'),
    })

    return items
  }, [
    task, identifier, projectStages, currentStage, primaryAction, primaryActionLabel,
    hasUnpublishedSpec, canCoS, isSpecView, hasSessions, t, tf, displayStageName, onRunCommand,
  ])

  const filtered = React.useMemo(() => {
    const q = query.trim()
    if (!q) return allItems
    return allItems
      .map(item => ({ item, score: Math.max(fuzzyScore(q, item.label), fuzzyScore(q, item.keywords)) }))
      .filter(entry => entry.score > 0)
      .toSorted((a, b) => b.score - a.score)
      .map(entry => entry.item)
  }, [allItems, query])

  React.useEffect(() => {
    setActiveIdx(0)
  }, [query])

  React.useEffect(() => {
    if (!open) return
    const el = listRef.current?.querySelector?.(`[data-cmd-idx="${activeIdx}"]`)
    el?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIdx, open])

  const execute = item => {
    if (!item) return
    onClose()
    item.run()
  }

  if (!open || !Modal) return null

  const groups = []
  const byGroup = new Map()
  filtered.forEach((item, idx) => {
    let list = byGroup.get(item.group)
    if (!list) {
      list = []
      byGroup.set(item.group, list)
      groups.push({ name: item.group, entries: list })
    }
    list.push({ item, idx })
  })

  return h(Modal, {
    open: true,
    headless: true,
    title: t('cmdPaletteTitle'),
    className: 'tbd-cmd-modal',
    onClose,
  },
  h('div', { className: 'tbd-cmd-shell' },
    h('div', { className: 'tbd-cmd-head' },
      h(IconSearchOutlineRegular, { size: 14 }),
      h('input', {
        type: 'text',
        className: 'tbd-cmd-input',
        value: query,
        placeholder: tf('cmdPalettePlaceholder', { id: identifier }),
        'aria-label': t('cmdPaletteTitle'),
        'data-modal-autofocus': true,
        onChange: e => setQuery(e.target.value),
        onKeyDown: e => {
          if (e.isComposing || e.keyCode === 229) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            if (filtered.length > 0) setActiveIdx(i => (i + 1) % filtered.length)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            if (filtered.length > 0) setActiveIdx(i => (i - 1 + filtered.length) % filtered.length)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            execute(filtered[Math.min(activeIdx, filtered.length - 1)] ?? filtered[0])
          } else if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            onClose()
          }
        },
      }),
      h('span', { className: 'tbd-cmd-id' }, identifier)),
    h('div', { ref: listRef, className: 'tbd-cmd-list', role: 'listbox', 'aria-label': t('cmdPaletteTitle') },
      filtered.length === 0
        ? h('div', { className: 'tbd-cmd-empty' }, t('cmdPaletteEmpty'))
        : groups.map(grp => h('div', { key: grp.name, className: 'tbd-cmd-group' },
          h('div', { className: 'tbd-cmd-group-lbl' }, grp.name),
          grp.entries.map(({ item, idx }) => h('button', {
            key: item.id,
            type: 'button',
            role: 'option',
            'data-cmd-idx': idx,
            'aria-selected': idx === activeIdx,
            className: `tbd-cmd-item${idx === activeIdx ? ' is-active' : ''}${item.danger ? ' is-danger' : ''}`,
            onMouseEnter: () => setActiveIdx(idx),
            onClick: () => execute(item),
          },
          h('span', { className: 'tbd-cmd-ico', 'aria-hidden': true }, item.icon),
          h('span', { className: 'tbd-cmd-lbl', title: item.label }, item.label),
          item.shortcut && ShortcutKeys
            ? h(ShortcutKeys, { keys: item.shortcut, className: 'tbd-cmd-kbd' })
            : (item.shortcut ? h('span', { className: 'tbd-cmd-kbd-txt' }, item.shortcut.join('')) : null)))))),
    h('div', { className: 'tbd-cmd-foot' },
      h('span', null, t('cmdPaletteFootNav')),
      h('span', null, t('cmdPaletteFootClose')))))
}
