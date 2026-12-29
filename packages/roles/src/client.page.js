window.__ModuleLoader__.load({
  id: 'dsh-roles',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    let ReactDOM = null
    try { ReactDOM = require('react-dom') } catch {}
    const {
      Button, Checkbox, CodeBlock, DiffBlock, Input, Menu, Modal, PathLabel, SegmentedTabs, StateDot, Tag, Tooltip, diffTotals,
      IconChevronRightOutlineRegular, IconCloseOutlineRegular,
      IconEllipsisOutlineRegular, IconPlusOutlineRegular, IconRefreshOutlineRegular,
      IconSearchOutlineRegular, IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement


    const EMOJIS = ['🎭', '🔍', '🏛️', '🐛', '✍️', '🧪', '🛡️', '⚙️', '🚀', '📐', '🧭', '🧠', '📊', '🗂️', '🎨', '🧹', '🔧', '📝', '💡', '🤖', '👩‍💻', '🧑‍🏫', '🕵️', '⚖️', '📚', '🌐', '🔒', '⏱️', '🧩', '📦', '🎯', '🦉']
    const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

    function createRolesPage({ ctx, t, useLocale, store, useRoles, op, nav, navStore }) {
        const formOf = role => ({
          name: role.name, icon: role.icon, description: role.description, prompt: role.prompt,
          localSkills: role.localSkills ?? [],
          skills: role.skills.map((s, i) => ({ key: `${role.id ?? 'copy'}:${i}`, name: s.name, description: s.description, whenToUse: s.whenToUse ?? '', content: s.content })),
        })
        const payloadOf = form => ({
          name: form.name.trim(), icon: form.icon.trim(), description: form.description.trim(), prompt: form.prompt,
          localSkills: form.localSkills ?? [],
          skills: form.skills.map(s => ({
            name: s.name.trim(), description: s.description.trim(), content: s.content,
            ...(s.whenToUse.trim() ? { whenToUse: s.whenToUse.trim() } : {}),
          })),
        })
        const sameForm = (a, b) => JSON.stringify(payloadOf(a)) === JSON.stringify(payloadOf(b))
        const formatSkillDoc = skill => {
          const lines = [`name: ${skill.name ?? ''}`, `description: ${skill.description ?? ''}`]
          if (skill.whenToUse) lines.push(`whenToUse: ${skill.whenToUse}`)
          lines.push('---', skill.content ?? '')
          return lines.join('\n')
        }
        const computeRoleDiff = (before, after, includeDescInDiff = false) => {
          const scalars = []
          const diffs = []
          if ((before.icon ?? '') !== (after.icon ?? '')) scalars.push({ key: 'icon', label: t('fieldIcon'), oldVal: before.icon || '—', newVal: after.icon || '—' })
          if ((before.name ?? '') !== (after.name ?? '')) scalars.push({ key: 'name', label: t('fieldName'), oldVal: before.name || '—', newVal: after.name || '—' })
          if ((before.description ?? '') !== (after.description ?? '')) {
            if (includeDescInDiff) diffs.push({ path: 'description.md', oldText: before.description ?? '', newText: after.description ?? '' })
            else scalars.push({ key: 'description', label: t('fieldDescription'), oldVal: before.description || '—', newVal: after.description || '—' })
          }
          const prevLocal = new Set(before.localSkills ?? [])
          const nextLocal = new Set(after.localSkills ?? [])
          const addedLocal = [...nextLocal].filter(n => !prevLocal.has(n))
          const removedLocal = [...prevLocal].filter(n => !nextLocal.has(n))
          if (addedLocal.length > 0 || removedLocal.length > 0) {
            scalars.push({ key: 'localSkills', label: t('fieldLocalSkills'), added: addedLocal, removed: removedLocal })
          }
          if ((before.prompt ?? '') !== (after.prompt ?? '')) {
            diffs.push({ path: 'prompt.md', oldText: before.prompt ?? '', newText: after.prompt ?? '' })
          }
          const prevSkills = new Map((before.skills ?? []).map((s, i) => [s.name || `untitled-${i + 1}`, s]))
          const nextSkills = new Map((after.skills ?? []).map((s, i) => [s.name || `untitled-${i + 1}`, s]))
          for (const [skillName, nextSkill] of nextSkills) {
            const prevSkill = prevSkills.get(skillName)
            if (!prevSkill) {
              diffs.push({ path: `skills/${skillName}/SKILL.md`, oldText: null, newText: formatSkillDoc(nextSkill) })
            } else {
              const oldDoc = formatSkillDoc(prevSkill)
              const newDoc = formatSkillDoc(nextSkill)
              if (oldDoc !== newDoc) diffs.push({ path: `skills/${skillName}/SKILL.md`, oldText: oldDoc, newText: newDoc })
            }
          }
          for (const [skillName, prevSkill] of prevSkills) {
            if (!nextSkills.has(skillName)) {
              diffs.push({ path: `skills/${skillName}/SKILL.md`, oldText: formatSkillDoc(prevSkill), newText: '' })
            }
          }
          return { scalars, diffs }
        }
        const diffLabels = () => ({
          codeLabel: t('diffCode'),
          wrapLabel: t('wrap'),
          unwrapLabel: t('unwrap'),
          copy: t('copy'),
          copied: t('copied'),
          collapseAria: t('diffCollapseAria'),
          expandAria: n => t('diffExpandAria', { n }),
          collapse: t('diffCollapse'),
          expand: n => t('diffExpand', { n }),
        })
        function RoleDiffPanel({ before, after, caption, includeDescInDiff = false, maxLines = 12 }) {
          const { scalars, diffs } = React.useMemo(
            () => computeRoleDiff(before, after, includeDescInDiff),
            [before, after, includeDescInDiff],
          )
          const totals = React.useMemo(() => {
            if (!diffs.length) return null
            const tot = diffTotals(diffs)
            return { added: tot?.added ?? tot?.additions ?? 0, removed: tot?.removed ?? tot?.deletions ?? 0 }
          }, [diffs])
          if (!scalars.length && !diffs.length) return h('p', { className: 'rlp-note' }, t('changesEmpty'))
          return h('div', { className: 'rlp-diff-wrap' },
            caption || totals ? h('div', { className: 'rlp-diff-head' },
              caption ? h('span', { className: 'rlp-diff-caption' }, caption) : null,
              totals ? h('span', { className: 'rlp-diff-stat' },
                h('span', { className: 'rlp-diff-add' }, `+${totals.added}`), ' ',
                h('span', { className: 'rlp-diff-rem' }, `-${totals.removed}`)) : null) : null,
            scalars.length ? h('div', { className: 'rlp-diff-fields' }, scalars.map(item => h('div', { key: item.key, className: 'rlp-diff-field' },
              h('span', { className: 'rlp-diff-field-k' }, item.label),
              item.added || item.removed
                ? h('div', { className: 'rlp-ref-pills' },
                  (item.added ?? []).map(name => h(Tag, { key: `+${name}`, tone: 'success' }, `+${name}`)),
                  (item.removed ?? []).map(name => h(Tag, { key: `-${name}`, tone: 'danger' }, `-${name}`)))
                : h('span', { className: 'rlp-diff-field-v' },
                  h('span', { className: 'rlp-diff-old' }, item.oldVal),
                  ' → ',
                  h('span', { className: 'rlp-diff-new' }, item.newVal))))) : null,
            diffs.length ? h(DiffBlock, { diffs, labels: diffLabels(), maxLines }) : null)
        }
        let skillSeq = 0
        let newSeq = 0

        const ui = {
          state: { selected: null, drafts: {}, tab: 'prompt', query: '', filter: 'all' },
          listeners: new Set(),
          subscribe: fn => { ui.listeners.add(fn); return () => ui.listeners.delete(fn) },
          get: () => ui.state,
          set(patch) { ui.state = { ...ui.state, ...patch }; ui.listeners.forEach(fn => fn()) },
          setDraft(key, draft) {
            const drafts = { ...ui.state.drafts }
            if (draft === undefined) delete drafts[key]
            else drafts[key] = draft
            ui.set({ drafts })
          },
        }
        const useUi = () => React.useSyncExternalStore(ui.subscribe, ui.get)
        const isNewKey = key => typeof key === 'string' && key.startsWith('new:')

        const isDirty = (key, roles) => {
          const draft = ui.state.drafts[key]
          if (!draft) return false
          if (isNewKey(key)) return true
          const role = roles.find(r => r.id === key)
          return !role || !sameForm(draft.form, formOf(role))
        }
      const warn = e => {
        const { roles } = store.get()
        if (Object.keys(ui.state.drafts).some(key => isDirty(key, roles))) { e.preventDefault(); e.returnValue = '' }
      }
      if (typeof window !== 'undefined') window.addEventListener('beforeunload', warn)
        function validate(form, limits) {
          const errors = {}
          const put = (path, message, required = false) => { errors[path] = { message, required } }
          if (!form.name.trim()) put('name', t('errName'), true)
          else if (form.name.trim().length > limits.name) put('name', t('errTooLong', { max: limits.name }))
          if (form.description.trim().length > limits.description) put('description', t('errTooLong', { max: limits.description }))
          if (!form.prompt.trim()) put('prompt', t('errPrompt'), true)
          else if (form.prompt.length > limits.prompt) put('prompt', t('errTooLong', { max: limits.prompt }))
          const seen = new Set(form.localSkills ?? [])
          for (const skill of form.skills) {
            const name = skill.name.trim()
            if (!name) put(`${skill.key}.name`, t('errSkillName'), true)
            else if (!SKILL_NAME.test(name) || name.length > 64) put(`${skill.key}.name`, t('errSkillName'))
            else if (seen.has(name)) put(`${skill.key}.name`, t('errSkillDup'))
            seen.add(name)
            if (!skill.description.trim()) put(`${skill.key}.description`, t('errSkillDescription'), true)
            else if (skill.description.trim().length > limits.skillDescription) put(`${skill.key}.description`, t('errTooLong', { max: limits.skillDescription }))
            if (skill.whenToUse.trim().length > limits.whenToUse) put(`${skill.key}.whenToUse`, t('errTooLong', { max: limits.whenToUse }))
            if (!skill.content.trim()) put(`${skill.key}.content`, t('errSkillContent'), true)
            else if (skill.content.length > limits.skillContent) put(`${skill.key}.content`, t('errTooLong', { max: limits.skillContent }))
          }
          return errors
        }

        function usePopover() {
          const [open, setOpen] = React.useState(false)
          const ref = React.useRef(null)
          const popRef = React.useRef(null)
          const triggerRef = React.useRef(null)
          const [pos, setPos] = React.useState(null)
          const closeAndFocus = React.useCallback(() => {
            setOpen(false)
            triggerRef.current?.focus?.()
          }, [])
          React.useEffect(() => {
            if (!open) { setPos(null); return undefined }
            const updatePos = () => {
              const anchor = ref.current
              if (!anchor || typeof window === 'undefined') return
              const rect = anchor.getBoundingClientRect()
              const maxW = Math.min(280, Math.max(180, window.innerWidth - 32))
              const left = Math.max(12, Math.min(rect.left, window.innerWidth - maxW - 12))
              const popH = popRef.current?.offsetHeight || 220
              const below = rect.bottom + 6
              const top = below + popH > window.innerHeight - 12 && rect.top - 6 - popH >= 12
                ? rect.top - 6 - popH
                : Math.min(below, Math.max(12, window.innerHeight - popH - 12))
              setPos({ top: Math.round(top), left: Math.round(left) })
            }
            updatePos()
            const firstFocus = popRef.current?.querySelector?.('.rlp-emoji-grid button, button, input') || popRef.current
            firstFocus?.focus?.({ preventScroll: true })
            const down = e => {
              if (ref.current?.contains(e.target) || popRef.current?.contains(e.target)) return
              setOpen(false)
            }
            const key = e => {
              if (!e.isComposing && e.keyCode !== 229 && e.key === 'Escape') {
                if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
                e.preventDefault()
                e.stopPropagation()
                closeAndFocus()
              }
            }
            document.addEventListener('pointerdown', down, true)
            document.addEventListener('keydown', key, true)
            window.addEventListener('resize', updatePos)
            window.addEventListener('scroll', updatePos, true)
            return () => {
              document.removeEventListener('pointerdown', down, true)
              document.removeEventListener('keydown', key, true)
              window.removeEventListener('resize', updatePos)
              window.removeEventListener('scroll', updatePos, true)
            }
          }, [open, closeAndFocus])
          return { open, setOpen, closeAndFocus, ref, popRef, triggerRef, pos }
        }

        function EmojiPicker({ value, onChange }) {
          const pop = usePopover()
          const trigger = h('button', {
            ref: pop.triggerRef,
            type: 'button', className: 'rlp-icon-btn', title: Tooltip ? undefined : t('pickIcon'), 'aria-label': t('pickIcon'),
            'aria-haspopup': 'dialog', 'aria-expanded': pop.open, onClick: () => pop.setOpen(!pop.open),
          }, value || '🎭')
          const canPortal = typeof ReactDOM?.createPortal === 'function' && typeof document !== 'undefined' && Boolean(document.body)
          const popEl = pop.open ? h('div', {
            ref: pop.popRef,
            className: canPortal ? 'rlp-pop rlp-pop-portal rlp-emoji' : 'rlp-pop left rlp-emoji',
            style: canPortal && pop.pos ? { top: `${pop.pos.top}px`, left: `${pop.pos.left}px` } : undefined,
            role: 'dialog',
            tabIndex: -1,
            'aria-label': t('pickIcon'),
          },
          h('div', { className: 'rlp-emoji-grid' }, EMOJIS.map(emoji => h('button', {
            key: emoji, type: 'button', 'aria-pressed': emoji === value,
            onClick: () => { onChange(emoji); pop.closeAndFocus() },
          }, emoji))),
          h(Input, {
            className: 'rlp-emoji-custom',
            value, placeholder: t('iconCustom'), 'aria-label': t('iconCustom'), maxLength: 8,
            onChange: e => onChange(e.target.value),
            onKeyDown: e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) pop.closeAndFocus() },
          })) : null
          return h('div', { className: 'rlp-pop-anchor', ref: pop.ref },
            Tooltip ? h(Tooltip, { label: t('pickIcon'), side: 'top', delayMs: 400, disabled: pop.open, portal: true }, trigger) : trigger,
            popEl ? (canPortal ? ReactDOM.createPortal(popEl, document.body) : popEl) : null)
        }

        function MoreMenu({ items }) {
          const [open, setOpen] = React.useState(false)
          const menuItems = []
          const handlers = new Map()
          items.forEach((item, i) => {
            if (item === '-') {
              menuItems.push({ id: `sep-${i}`, type: 'separator' })
            } else {
              const id = `item-${i}`
              menuItems.push({ id, label: item.label, disabled: item.disabled, danger: item.danger })
              handlers.set(id, item.onClick)
            }
          })
          const trigger = h(Button, {
            size: 'sm', variant: 'ghost',
            icon: h(IconEllipsisOutlineRegular, { size: 15 }),
            title: Tooltip ? undefined : t('more'), 'aria-label': t('more'),
            'aria-haspopup': 'menu', 'aria-expanded': open,
            onClick: () => setOpen(v => !v),
          })
          const anchor = Tooltip
            ? h(Tooltip, { label: t('more'), side: 'top', delayMs: 400, disabled: open, portal: true }, trigger)
            : trigger
          return h(Menu, {
            open,
            anchor,
            items: menuItems,
            align: 'end',
            side: 'bottom',
            portal: true,
            autoFocus: true,
            onClose: () => setOpen(false),
            onSelect: id => {
              setOpen(false)
              handlers.get(id)?.()
            },
          })
        }

        function Meter({ value, max, hint }) {
          return h('div', { className: 'rlp-meter' },
            h('span', null, hint ?? ''),
            h('b', { className: value > max ? 'over' : undefined }, t('chars', { n: value.toLocaleString(), max: max.toLocaleString() })))
        }

        function FieldError({ error, show }) {
          return error && (show || !error.required) ? h('p', { className: 'rlp-err', role: 'alert' }, error.message) : null
        }

        function SkillCard({ skill, errors, showErrors, limits, onChange, onRemove, open, onToggle }) {
          const set = field => e => onChange({ ...skill, [field]: e.target.value })
          const err = field => errors[`${skill.key}.${field}`]
          const shown = field => { const e = err(field); return e && (showErrors || !e.required) }
          const invalid = ['name', 'description', 'whenToUse', 'content'].some(shown)
          const id = field => `rlp-${skill.key}-${field}`
          return h('div', { className: 'rlp-skill', 'data-invalid': invalid || undefined },
            h('div', { className: 'rlp-skill-head' },
              h('button', { type: 'button', className: 'rlp-skill-fold', 'aria-expanded': open, onClick: onToggle },
                h('span', { className: 'rl-chev', 'data-open': open ? 'true' : 'false' }, h(IconChevronRightOutlineRegular, { size: 12 })),
                invalid ? h(StateDot, { state: 'error', size: 7 }) : null,
                h('span', { className: `rlp-skill-name${skill.name ? '' : ' placeholder'}`, title: skill.name || t('untitledSkill') }, skill.name || t('untitledSkill')),
                skill.description ? h('span', { className: 'rlp-skill-desc', title: skill.description }, skill.description) : null),
              (() => {
                const removeBtn = h(Button, {
                  size: 'sm', variant: 'ghost', className: 'rlp-danger-text',
                  icon: h(IconTrashOutlineRegular, { size: 13 }),
                  title: Tooltip ? undefined : t('removeSkill'), 'aria-label': `${t('removeSkill')} ${skill.name}`,
                  onClick: onRemove,
                })
                return Tooltip ? h(Tooltip, { label: t('removeSkill'), side: 'top', delayMs: 400, portal: true }, removeBtn) : removeBtn
              })()),
            open ? h('div', { className: 'rlp-skill-body' },
              h('div', { className: 'rlp-row2' },
                h('div', { className: 'rlp-field' },
                  h('label', { htmlFor: id('name') }, t('skillName')),
                  h(Input, { id: id('name'), className: 'rlp-mono-input', value: skill.name, onChange: set('name'), placeholder: 'review-checklist', spellCheck: false, autoComplete: 'off', 'aria-invalid': shown('name') || undefined }),
                  shown('name') ? h(FieldError, { error: err('name'), show: showErrors }) : h('p', { className: 'rlp-note' }, t('skillNameHint'))),
                h('div', { className: 'rlp-field' },
                  h('label', { htmlFor: id('description') }, t('skillDescription')),
                  h(Input, { id: id('description'), value: skill.description, onChange: set('description'), 'aria-invalid': shown('description') || undefined }),
                  shown('description') ? h(FieldError, { error: err('description'), show: showErrors }) : h('p', { className: 'rlp-note' }, t('skillDescriptionHint')))),
              h('div', { className: 'rlp-field' },
                h('label', { htmlFor: id('whenToUse') }, t('skillWhen')),
                h(Input, { id: id('whenToUse'), value: skill.whenToUse, onChange: set('whenToUse'), placeholder: t('skillWhenHint'), 'aria-invalid': shown('whenToUse') || undefined }),
                h(FieldError, { error: err('whenToUse'), show: showErrors })),
              h('div', { className: 'rlp-field' },
                h('label', { htmlFor: id('content') }, t('skillContent')),
                h('textarea', { id: id('content'), value: skill.content, onChange: set('content'), spellCheck: false, rows: 12, 'aria-invalid': shown('content') || undefined }),
                h(FieldError, { error: err('content'), show: showErrors }),
                h(Meter, { value: skill.content.length, max: limits.skillContent, hint: t('skillContentHint') }))) : null)
        }

        function LocalSkills({ selected, inlineNames, onChange }) {
          const [cwd, setCwd] = React.useState('')
          const [query, setQuery] = React.useState('')
          const [browsing, setBrowsing] = React.useState(false)
          const [catalog, setCatalog] = React.useState({ status: 'loading', skills: [] })
          const sequence = React.useRef(0)

          const workspacePaths = React.useMemo(() => {
            const items = ctx.get('workspaces')?.list?.getSnapshot?.()?.items ?? []
            return [...new Set(items.map(w => w.path).filter(Boolean))]
          }, [])

          const load = async (directory = cwd) => {
            const request = ++sequence.current
            setCatalog(s => ({ ...s, status: 'loading', error: null }))
            try {
              const result = await op({ action: 'catalog', ...(directory.trim() ? { cwd: directory.trim() } : {}) })
              if (request === sequence.current) setCatalog({ status: 'ready', skills: result.skills, complete: result.complete })
            } catch (e) {
              if (request === sequence.current) setCatalog(s => ({ ...s, status: 'error', error: e.message }))
            }
          }
          React.useEffect(() => { void load(''); return () => { sequence.current++ } }, [])

          const known = new Set(catalog.skills.map(s => s.name))
          const missing = selected.filter(name => !known.has(name))
          const needle = query.trim().toLocaleLowerCase()
          const rows = [
            ...missing.map(name => ({ name, missing: true })),
            ...catalog.skills,
          ].filter(s => `${s.name} ${s.description ?? ''}`.toLocaleLowerCase().includes(needle))
          const toggle = name => onChange(selected.includes(name) ? selected.filter(n => n !== name) : [...selected, name])

          return h('section', { className: 'rlp-box', 'aria-label': t('localSkills') },
            h('div', { className: 'rlp-box-head' },
              h('div', { className: 'rlp-box-title' },
                h('h3', null, t('localSkills')),
                h(Tag, { tone: 'neutral' }, `${selected.length} / 20`)),
              h(Button, {
                size: 'sm', variant: browsing ? 'outline' : 'ghost',
                'aria-expanded': browsing,
                onClick: () => setBrowsing(v => !v),
              }, t(browsing ? 'localHide' : 'localBrowse'))),
            h('p', { className: 'rlp-note' }, t('localHint')),
            selected.length > 0
              ? h('div', { className: 'rlp-ref-pills' }, selected.map(name => {
                const isMissing = catalog.status === 'ready' && !known.has(name)
                return h('span', { key: name, className: 'rlp-ref-pill', 'data-missing': isMissing || undefined, title: isMissing ? t('localMissing') : name },
                  isMissing ? h(StateDot, { state: 'warning', size: 6 }) : null,
                  name,
                  h('button', {
                    type: 'button', className: 'rlp-ref-x',
                    'aria-label': t('removeRef', { name }),
                    onClick: () => toggle(name),
                  }, h(IconCloseOutlineRegular, { size: 11 })))
              }))
              : h('p', { className: 'rlp-note' }, t('localSelectedEmpty')),
            browsing ? h(React.Fragment, null,
              h('div', { className: 'rlp-local-tools' },
                h('div', { className: 'rlp-field' },
                  h('span', { className: 'rlp-label' }, t('localCwd')),
                  h(Input, {
                    className: 'rlp-mono-input',
                    'aria-label': t('localCwd'),
                    value: cwd, placeholder: workspacePaths[0] || '/path/to/project',
                    list: workspacePaths.length ? 'rlp-workspace-paths' : undefined,
                    onChange: e => setCwd(e.target.value),
                    onKeyDown: e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); void load() } },
                  })),
                workspacePaths.length ? h('datalist', { id: 'rlp-workspace-paths' }, workspacePaths.map(p => h('option', { key: p, value: p }))) : null,
                h(Button, {
                  size: 'sm', variant: 'outline',
                  icon: catalog.status === 'loading' ? h(StateDot, { state: 'ongoing' }) : h(IconRefreshOutlineRegular, { size: 13 }),
                  disabled: catalog.status === 'loading',
                  onClick: () => void load(),
                }, t('localLoad'))),
              h(Input, {
                type: 'search',
                icon: h(IconSearchOutlineRegular, { size: 14 }),
                value: query, placeholder: t('localSearch'), 'aria-label': t('localSearch'),
                onChange: e => setQuery(e.target.value),
              }),
              catalog.error ? h('p', { className: 'rlp-err', role: 'alert' }, t('failed', { message: catalog.error })) : null,
              catalog.complete === false ? h('p', { className: 'rlp-note' }, t('localPartial')) : null,
              rows.length ? h('div', { className: 'rlp-local-list' }, rows.map(skill => {
                const checked = selected.includes(skill.name)
                const disabled = !checked && (selected.length >= 20 || inlineNames.includes(skill.name))
                return h('div', { key: skill.name, className: 'rlp-local-option' },
                  h(Checkbox, { checked, disabled, label: h('span', { className: 'rlp-sr-only' }, skill.name), onChange: () => toggle(skill.name) }),
                  h('div', { className: 'rlp-local-body' },
                    h('span', { className: 'rlp-local-name' },
                      h('strong', null, skill.name),
                      skill.missing && catalog.status === 'ready' ? h(Tag, { tone: 'warning' }, t('localMissing')) : null),
                    skill.description ? h('span', { className: 'rlp-note' }, skill.description) : null,
                    skill.path ? h(PathLabel, { path: skill.path }) : null))
              })) : catalog.status === 'ready' ? h('p', { className: 'rlp-note' }, t('localEmpty')) : null,
              selected.length >= 20 ? h('p', { className: 'rlp-note' }, t('localLimit')) : null) : null)
        }

        function Preview({ form, errors }) {
          const [state, setState] = React.useState({ status: 'loading' })
          const blocked = Object.keys(errors).length > 0
          const payload = JSON.stringify(payloadOf(form))
          React.useEffect(() => {
            if (blocked) return undefined
            let live = true
            setState(s => s.status === 'ready' ? s : { status: 'loading' })
            const timer = setTimeout(() => {
              op({ action: 'preview', role: JSON.parse(payload) })
                .then(r => { if (live) setState({ status: 'ready', prompt: r.prompt }) })
                .catch(e => { if (live) setState({ status: 'error', message: e.message }) })
            }, 250)
            return () => { live = false; clearTimeout(timer) }
          }, [payload, blocked])
          if (blocked) return h('div', { className: 'rlp-empty' }, h('p', null, t('previewInvalid')))
          const skills = payloadOf(form).skills
          const toolbarLabels = { copy: t('copy'), copied: t('copied'), wrap: t('wrap'), unwrap: t('unwrap') }
          return h('div', { className: 'rlp-stack' },
            h('p', { className: 'rlp-note' }, t('previewHint')),
            state.status === 'error'
              ? h('p', { className: 'rlp-err', role: 'alert' }, t('failed', { message: state.message }))
              : h(CodeBlock, {
                code: state.status === 'ready' ? state.prompt : t('previewLoading'),
                lang: 'markdown',
                copyLabel: t('copy'),
                copiedLabel: t('copied'),
                toolbarLabels,
              }),
            form.localSkills?.length ? h('section', { className: 'rlp-box' },
              h('div', { className: 'rlp-box-title' }, h('h3', null, t('localSkills'))),
              h('div', { className: 'rlp-ref-pills' }, form.localSkills.map(name => h(Tag, { key: name, tone: 'neutral' }, name)))) : null,
            skills.length ? h('section', { className: 'rlp-box' },
              h('div', { className: 'rlp-box-title' }, h('h3', null, t('previewSkills')), h(Tag, { tone: 'neutral' }, skills.length)),
              h('div', { className: 'rlp-cat' }, skills.map(s => h('div', { key: s.name, className: 'rlp-cat-row' },
                h('code', null, s.name), ': ', s.description, s.whenToUse ? ` (${s.whenToUse})` : '')))) : null)
        }

        function RoleEditor({ roleKey, stored, roles, sessions, limits, builtinModified, builtinDefaults, onSaved, onDeleted }) {
          const { drafts, tab } = useUi()
          const draft = drafts[roleKey]
          const isNew = !stored
          const recovering = isNew && !isNewKey(roleKey)
          const base = React.useMemo(() => stored ? formOf(stored) : null, [stored])
          const form = draft?.form ?? base
          const dirty = isNew || (draft !== undefined && !sameForm(draft.form, base))
          const conflict = !isNew && dirty && draft.baseVersion !== stored.version
          const draftPayload = React.useMemo(() => payloadOf(form), [form])
          const basePayload = React.useMemo(() => (base ? payloadOf(base) : null), [base])
          const builtinDefault = stored?.builtin ? builtinDefaults?.[stored.builtin] ?? null : null
          const showChangesTab = !isNew && dirty
          const activeTab = tab === 'changes' && !showChangesTab ? 'prompt' : tab
          const [status, setStatus] = React.useState({ kind: 'idle' })
          const [busy, setBusy] = React.useState(false)
          const [showErrors, setShowErrors] = React.useState(false)
          const [openSkills, setOpenSkills] = React.useState(() => new Set())
          const [confirmState, setConfirmState] = React.useState(null)
          React.useEffect(() => { setStatus({ kind: 'idle' }); setShowErrors(false); setConfirmState(null) }, [roleKey])

          const errors = React.useMemo(() => validate(form, limits), [form, limits])
          const hasErrors = Object.keys(errors).length > 0
          const skillErrors = form.skills.some(s => Object.keys(errors).some(k => k.startsWith(`${s.key}.`) && (showErrors || !errors[k].required)))

          const update = patch => {
            const next = { ...form, ...patch }
            if (!isNew && sameForm(next, base)) ui.setDraft(roleKey, undefined)
            else ui.setDraft(roleKey, { form: next, baseVersion: draft?.baseVersion ?? stored?.version })
            if (status.kind !== 'idle') setStatus({ kind: 'idle' })
          }
          const set = field => e => update({ [field]: e.target.value })

          const run = async (body, after, onConflict) => {
            setBusy(true)
            setStatus({ kind: 'idle' })
            try {
              const result = await op(body)
              await after?.(result)
              return result
            } catch (e) {
              if (e.conflict && onConflict) onConflict(e.conflict)
              else setStatus({ kind: 'err', text: e.conflict ? t('reviewAgain') : t('failed', { message: e.message }) })
              return null
            } finally {
              setBusy(false)
            }
          }
          const review = (latest, previous) => {
            setConfirmState({
              title: t('overwriteTitle'),
              description: t('overwriteConfirm', { name: latest.name }),
              confirmLabel: t('overwriteAction'),
              danger: true,
              wide: true,
              content: h(RoleDiffPanel, {
                before: previous ?? latest, after: previous ? latest : draftPayload,
                caption: previous ? t('diffNewChanges') : t('diffSavedToDraft'), includeDescInDiff: true, maxLines: 10,
              }),
              onConfirm: () => persistSave(latest),
            })
          }
          const persistSave = reviewed => {
            const body = reviewed
              ? { action: 'update', roleId: roleKey, role: draftPayload, expectedVersion: reviewed.version }
              : { action: 'create', role: draftPayload }
            void run(body, result => {
              if (ui.state.drafts[roleKey] !== draft) return
              ui.setDraft(roleKey, undefined)
              if (isNew && ui.state.selected === roleKey) onSaved(result.roleId, t('saved'))
              else setStatus({ kind: 'ok', text: t('saved') })
            }, snapshot => {
              const latest = snapshot.roles.find(r => r.id === roleKey)
              if (latest && ui.state.drafts[roleKey] === draft) review(latest, reviewed)
            })
          }
          const save = () => {
            if (busy || !dirty || confirmState) return
            if (hasErrors) {
              setShowErrors(true)
              const firstSkill = form.skills.find(s => Object.keys(errors).some(k => k.startsWith(`${s.key}.`)))
              if (!errors.name && !errors.prompt && !errors.description && firstSkill) {
                ui.set({ tab: 'skills' })
                setOpenSkills(prev => new Set(prev).add(firstSkill.key))
              } else if (errors.prompt) ui.set({ tab: 'prompt' })
              setStatus({ kind: 'err', text: errors.name?.message ?? errors.prompt?.message ?? errors.description?.message ?? t('errSkills') })
              return
            }
            if (conflict) review(stored)
            else persistSave(stored)
          }
          const discard = () => {
            ui.setDraft(roleKey, undefined)
            setShowErrors(false)
            setStatus({ kind: 'idle' })
            if (isNew) onDeleted(roleKey)
          }
          const confirmDiscard = () => {
            const label = stored?.name || form.name.trim() || t('newRoleName')
            setConfirmState({
              title: isNew ? t('discardNew') : t('discard'),
              description: isNew ? t('discardNewConfirm', { name: label }) : t('discardConfirm', { name: label }),
              confirmLabel: isNew ? t('discardNew') : t('discard'),
              danger: true,
              onConfirm: discard,
            })
          }
          const confirmLoadLatest = () => {
            const label = stored?.name || form.name.trim() || t('newRoleName')
            setConfirmState({
              title: t('loadLatest'),
              description: t('loadLatestConfirm', { name: label }),
              confirmLabel: t('loadLatest'),
              danger: true,
              wide: Boolean(stored),
              content: stored ? h(RoleDiffPanel, { before: draftPayload, after: stored, caption: t('diffDraftToSaved'), includeDescInDiff: true, maxLines: 10 }) : null,
              onConfirm: discard,
            })
          }
          const confirmRemoveSkill = skill => {
            const skillLabel = skill.name.trim() || t('untitledSkill')
            setConfirmState({
              title: t('removeSkill'),
              description: t('removeSkillConfirm', { name: skillLabel }),
              confirmLabel: t('removeSkill'),
              danger: true,
              onConfirm: () => update({ skills: form.skills.filter(s => s.key !== skill.key) }),
            })
          }
          const editorRef = React.useRef(null)
          const saveRef = React.useRef(save)
          saveRef.current = save
          React.useEffect(() => {
            const key = e => {
              if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
              if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 's') {
                const page = editorRef.current?.closest?.('.rlp-page') ?? document.querySelector('.rlp-page')
                if (!page || page.closest('[hidden], [inert], [aria-hidden="true"]') || !page.getClientRects().length) return
                const target = e.target
                if (target instanceof HTMLElement && target.closest('.xterm')) return
                if (document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup]')) return
                if (target instanceof HTMLElement && !target.closest('.rlp-page') && (target.isContentEditable || target.closest('input, textarea, select'))) return
                e.preventDefault()
                saveRef.current()
              }
            }
            document.addEventListener('keydown', key)
            return () => document.removeEventListener('keydown', key)
          }, [])

          const index = stored ? roles.indexOf(stored) : -1
          const used = stored ? Object.values(sessions).filter(id => id === stored.id).length : 0
          const modified = stored?.builtin && builtinModified.includes(stored.id)
          const duplicate = () => {
            const key = `new:${++newSeq}`
            ui.setDraft(key, { form: { ...formOf(payloadOf(form)), name: `${form.name.trim()} ${t('copySuffix')}`.slice(0, limits.name) } })
            onSaved(key)
          }
          const menu = [
            { label: t('duplicate'), onClick: duplicate, disabled: busy || roles.length >= limits.roles },
            ...(isNew ? [] : [
              { label: t('moveUp'), disabled: busy || index <= 0, onClick: () => run({ action: 'move', roleId: stored.id, beforeRoleId: roles[index - 1].id }) },
              { label: t('moveDown'), disabled: busy || index >= roles.length - 1, onClick: () => run({ action: 'move', roleId: stored.id, beforeRoleId: roles[index + 2]?.id }) },
            ]),
            ...(stored?.builtin ? [{ label: t('reset'), disabled: busy || (!modified && !dirty),
              onClick: () => setConfirmState({
                title: t('reset'),
                description: t('resetConfirm', { name: stored.name }),
                confirmLabel: t('reset'),
                danger: false,
                wide: Boolean(builtinDefault),
                content: builtinDefault ? h(RoleDiffPanel, { before: draftPayload, after: builtinDefault, caption: t('diffCurrentToBuiltin'), includeDescInDiff: true, maxLines: 10 }) : null,
                onConfirm: () => run({ action: 'reset', roleId: stored.id, expectedVersion: stored.version }, () => ui.setDraft(roleKey, undefined)),
              }) }] : []),
            '-',
            isNew
              ? { label: t('discardNew'), danger: true, onClick: confirmDiscard }
              : { label: t('delete'), danger: true, disabled: busy,
                onClick: () => setConfirmState({
                  title: t('delete'),
                  description: used ? t('deleteConfirmUsed', { name: stored.name, n: used }) : t('deleteConfirm', { name: stored.name }),
                  confirmLabel: t('delete'),
                  danger: true,
                  onConfirm: () => run({ action: 'delete', roleId: stored.id, expectedVersion: stored.version }, () => { ui.setDraft(roleKey, undefined); onDeleted(roleKey) }),
                }) },
          ]

          const toggleSkill = key => setOpenSkills(prev => {
            const next = new Set(prev)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
          })
          const addSkill = () => {
            const skill = { key: `s${++skillSeq}`, name: '', description: '', whenToUse: '', content: '' }
            update({ skills: [...form.skills, skill] })
            setOpenSkills(prev => new Set(prev).add(skill.key))
          }

          const totalSkills = form.skills.length + (form.localSkills?.length ?? 0)
          const promptErr = Boolean(errors.prompt && (showErrors || !errors.prompt.required))
          const tabItems = [
            { id: 'rlp-tab-prompt', panelId: 'rlp-panel', value: 'prompt', label: promptErr ? `${t('tabPrompt')} •` : t('tabPrompt') },
            { id: 'rlp-tab-skills', panelId: 'rlp-panel', value: 'skills', label: `${t('tabSkills')} (${totalSkills})${skillErrors ? ' •' : ''}` },
            { id: 'rlp-tab-preview', panelId: 'rlp-panel', value: 'preview', label: t('tabPreview') },
            ...(showChangesTab ? [{ id: 'rlp-tab-changes', panelId: 'rlp-panel', value: 'changes', label: t('tabChanges') }] : []),
          ]
          const showName = errors.name && (showErrors || !errors.name.required)

          return h('fieldset', { ref: editorRef, className: 'rlp-stack', disabled: busy },
            h('section', { className: 'rlp-hero' },
              h('div', { className: 'rlp-hero-top' },
                h(EmojiPicker, { value: form.icon, onChange: icon => update({ icon }) }),
                h('div', { className: 'rlp-titles' },
                  h('div', { className: 'rlp-field' },
                    h('div', { className: 'rlp-field-head' },
                      h('label', { htmlFor: 'rlp-role-name' }, t('fieldName')),
                      h(MoreMenu, { items: menu })),
                    h(Input, {
                      id: 'rlp-role-name',
                      value: form.name, onChange: set('name'),
                      placeholder: t('namePlaceholder'), 'aria-label': t('fieldName'),
                      'aria-invalid': showName || undefined, maxLength: limits.name + 20,
                    }),
                    showName ? h('p', { className: 'rlp-err', role: 'alert' }, errors.name.message) : null),
                  h('div', { className: 'rlp-field' },
                    h('label', { htmlFor: 'rlp-role-desc' }, t('fieldDescription')),
                    h(Input, {
                      id: 'rlp-role-desc',
                      value: form.description, onChange: set('description'),
                      placeholder: t('descriptionPlaceholder'), 'aria-label': t('fieldDescription'),
                    }),
                    errors.description ? h('p', { className: 'rlp-err', role: 'alert' }, errors.description.message) : null),
                  h('div', { className: 'rlp-badges' },
                    stored?.builtin ? h(Tag, { tone: 'neutral' }, t('builtin')) : null,
                    modified ? h(Tag, { tone: 'outline' }, t('modified')) : null,
                    isNew
                      ? h(Tag, { tone: 'warning' }, t(recovering ? 'roleDeleted' : 'unsavedNew'))
                      : h(Tag, { tone: used ? 'success' : 'quiet' }, used ? t('usedBy', { n: used }) : t('unused')))))),

            conflict ? h('div', { className: 'rlp-conflict-box', role: 'status' },
              h('div', { className: 'rlp-conflict-head' },
                h(IconWarningTriangleOutlineRegular, { size: 14 }),
                h('span', { className: 'rlp-banner-text' }, t('conflict')),
                h(Button, { size: 'sm', variant: 'outline', onClick: confirmLoadLatest }, t('loadLatest'))),
              h(RoleDiffPanel, { before: stored, after: draftPayload, caption: t('diffSavedToDraft'), includeDescInDiff: true, maxLines: 6 })) : null,

            dirty || status.kind !== 'idle' ? h('div', {
              className: 'rlp-dirty',
              'data-tone': status.kind === 'err' ? 'err' : !dirty && status.kind === 'ok' ? 'ok' : undefined,
              role: 'status', 'aria-live': 'polite',
            },
            h('span', { className: 'rlp-dirty-msg' }, status.kind !== 'idle' ? status.text : recovering ? t('recoverHint') : isNew ? t('unsavedNew') : t('unsaved')),
            dirty ? h('span', { className: 'rlp-kbd' }, t('saveShortcut')) : null,
            dirty ? h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: confirmDiscard }, isNew ? t('discardNew') : t('discard')) : null,
            dirty ? h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: save }, busy ? t('saving') : recovering ? t('saveAs') : isNew ? t('create') : t('save')) : null) : null,

            h(SegmentedTabs, {
              size: 'sm',
              className: 'rlp-tabs',
              label: t('roleSections'),
              value: activeTab,
              onChange: next => ui.set({ tab: next }),
              items: tabItems,
            }),

            h('div', { id: 'rlp-panel', role: 'tabpanel', className: 'rlp-stack' },
              activeTab === 'prompt' ? h('section', { className: 'rlp-box' },
                h('textarea', {
                  className: 'rlp-prompt', value: form.prompt, onChange: set('prompt'), placeholder: t('promptPlaceholder'),
                  spellCheck: false, 'aria-label': t('tabPrompt'), 'aria-invalid': promptErr || undefined,
                }),
                h(FieldError, { error: errors.prompt, show: showErrors }),
                h(Meter, { value: form.prompt.length, max: limits.prompt, hint: t('promptHint') })) : null,

              activeTab === 'skills' ? h(React.Fragment, null,
                h(LocalSkills, { selected: form.localSkills ?? [], inlineNames: form.skills.map(s => s.name.trim()), onChange: localSkills => update({ localSkills }) }),
                h('section', { className: 'rlp-box', 'aria-label': t('inlineSkills') },
                  h('div', { className: 'rlp-box-head' },
                    h('div', { className: 'rlp-box-title' },
                      h('h3', null, t('inlineSkills')),
                      h(Tag, { tone: 'neutral' }, `${form.skills.length} / ${limits.skills}`)),
                    h(Button, {
                      size: 'sm', variant: 'outline',
                      icon: h(IconPlusOutlineRegular, { size: 13 }),
                      disabled: form.skills.length >= limits.skills,
                      onClick: addSkill,
                    }, t('addSkill'))),
                  h('p', { className: 'rlp-note' }, t('skillsHint')),
                  form.skills.length === 0
                    ? h('div', { className: 'rlp-empty' }, h('p', null, t('noSkills')))
                    : form.skills.map((skill, i) => h(SkillCard, {
                      key: skill.key, skill, errors, showErrors, limits,
                      open: openSkills.has(skill.key), onToggle: () => toggleSkill(skill.key),
                      onChange: next => update({ skills: form.skills.map((s, j) => j === i ? next : s) }),
                      onRemove: () => confirmRemoveSkill(skill),
                    })))) : null,

              activeTab === 'preview' ? h(Preview, { form, errors }) : null,

              activeTab === 'changes' && basePayload ? h('section', { className: 'rlp-box' },
                h(RoleDiffPanel, { before: basePayload, after: draftPayload, caption: t('diffBaseToDraft'), includeDescInDiff: false, maxLines: 14 })) : null),

            confirmState ? h(Modal, {
              open: true,
              tone: 'warning',
              className: confirmState.wide ? 'rlp-diff-modal' : undefined,
              contentClassName: confirmState.content ? 'rlp-diff-content' : undefined,
              onClose: () => setConfirmState(null),
              title: confirmState.title,
              closeLabel: t('cancel'),
              description: confirmState.description,
              footer: h(React.Fragment, null,
                h(Button, { variant: 'outline', 'data-modal-autofocus': true, onClick: () => setConfirmState(null) }, t('cancel')),
                h(Button, {
                  variant: 'primary',
                  className: confirmState.danger ? 'rlp-danger-fill' : undefined,
                  onClick: () => { const fn = confirmState.onConfirm; setConfirmState(null); void fn() },
                }, confirmState.confirmLabel)),
            }, confirmState.content ?? null) : null)
        }

        function RolesPage() {
          useLocale()
          const { status, roles, sessions, error, limits, builtinMissing, builtinModified, builtinDefaults } = useRoles()
          const { selected, drafts, query, filter } = useUi()
          const navSeq = React.useSyncExternalStore(navStore.subscribe, navStore.get)
          const [note, setNote] = React.useState(null)

          React.useEffect(() => {
            if (nav.roleId) ui.set({ selected: nav.roleId, query: '', filter: 'all', ...(nav.tab ? { tab: nav.tab } : {}) })
          }, [navSeq])

          const liveIds = new Set(roles.map(role => role.id))
          const draftKeys = Object.keys(drafts).filter(key => !liveIds.has(key))
          const exists = key => liveIds.has(key) || Object.hasOwn(drafts, key)
          React.useEffect(() => {
            if (status !== 'ready') return
            if (selected !== null && exists(selected)) return
            if (nav.waitingFetch && selected !== null && selected === nav.roleId) return
            const fallback = roles[0]?.id ?? draftKeys[0] ?? null
            if (fallback !== selected) ui.set({ selected: fallback })
          })

          const usage = {}
          for (const id of Object.values(sessions)) usage[id] = (usage[id] ?? 0) + 1

          const allRows = [
            ...roles.map(role => ({ key: role.id, role, form: drafts[role.id]?.form ?? role })),
            ...draftKeys.map(key => ({ key, role: null, form: drafts[key].form })),
          ]
          const activeCount = allRows.filter(r => (usage[r.key] ?? 0) > 0).length
          const builtinCount = allRows.filter(r => Boolean(r.role?.builtin)).length
          const customCount = allRows.length - builtinCount

          const needle = query.trim().toLocaleLowerCase()
          const matches = item => !needle || [item.name, item.description, ...item.skills.map(s => s.name), ...(item.localSkills ?? [])].join('\n').toLocaleLowerCase().includes(needle)
          const rows = allRows.filter(row => {
            if (!row.role && !isNewKey(row.key)) return true
            if (filter === 'active' && !(usage[row.key] > 0)) return false
            if (filter === 'builtin' && !row.role?.builtin) return false
            if (filter === 'custom' && Boolean(row.role?.builtin)) return false
            return matches(row.form)
          })

          const newRole = () => {
            const key = `new:${++newSeq}`
            ui.setDraft(key, { form: { name: t('newRoleName'), icon: '🎭', description: '', prompt: '', skills: [], localSkills: [] } })
            ui.set({ selected: key, tab: 'prompt', query: '', filter: 'all' })
          }
          const restore = async () => {
            try {
              const r = await op({ action: 'restore_builtins' })
              setNote(t('restored', { n: r.restored.length }))
            } catch (e) {
              setNote(t('failed', { message: e.message }))
            }
          }
          const atLimit = roles.length + draftKeys.filter(isNewKey).length >= limits.roles
          const filterChips = [
            ['all', t('filterAll'), allRows.length],
            ...(activeCount ? [['active', t('filterActive'), activeCount]] : []),
            ...(builtinCount ? [['builtin', t('filterBuiltin'), builtinCount]] : []),
            ...(customCount ? [['custom', t('filterCustom'), customCount]] : []),
          ]

          const listRef = React.useRef(null)
          const [listFade, setListFade] = React.useState('none')
          const syncListFade = React.useCallback(() => {
            const el = listRef.current
            if (!el) return
            const maxScroll = el.scrollWidth - el.clientWidth
            if (maxScroll <= 2) {
              setListFade('none')
              return
            }
            const left = el.scrollLeft > 4
            const right = el.scrollLeft < maxScroll - 4
            setListFade(left && right ? 'both' : (right ? 'right' : (left ? 'left' : 'none')))
          }, [])

          React.useEffect(() => {
            syncListFade()
            if (typeof window === 'undefined') return undefined
            window.addEventListener('resize', syncListFade)
            const el = listRef.current
            const ro = el && typeof ResizeObserver === 'function' ? new ResizeObserver(syncListFade) : null
            ro?.observe(el)
            return () => {
              window.removeEventListener('resize', syncListFade)
              ro?.disconnect()
            }
          }, [syncListFade, rows.length, status])

          const stored = selected && !isNewKey(selected) ? roles.find(r => r.id === selected) ?? null : null
          const editable = selected && exists(selected)

          return h('section', { className: 'rlp-page', 'aria-label': t('panel') },
            h('div', { className: 'rlp-inner' },
              h('header', { className: 'rlp-head' },
                h('div', { className: 'rlp-head-copy' },
                  h('h1', { className: 'rlp-h1' }, t('panel')),
                  h('p', { className: 'rlp-note' }, t('intro'))),
                h('div', { className: 'rlp-head-actions' },
                  builtinMissing > 0
                    ? h(Button, { size: 'sm', variant: 'outline', onClick: () => void restore() }, t('restore', { n: builtinMissing }))
                    : null,
                  h(Button, {
                    size: 'sm', variant: 'primary',
                    icon: h(IconPlusOutlineRegular, { size: 14 }),
                    disabled: atLimit || status !== 'ready',
                    onClick: newRole,
                  }, t('newRole')))),

              note ? h('div', { className: 'rlp-banner', role: 'status' },
                h('span', { className: 'rlp-banner-text' }, note),
                (() => {
                  const dismissBtn = h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('dismiss'), title: Tooltip ? undefined : t('dismiss'), icon: h(IconCloseOutlineRegular, { size: 12 }), onClick: () => setNote(null) })
                  return Tooltip ? h(Tooltip, { label: t('dismiss'), side: 'top', delayMs: 400, portal: true }, dismissBtn) : dismissBtn
                })()) : null,

              status === 'loading'
                ? h('div', { className: 'rlp-empty', role: 'status' },
                  h(StateDot, { state: 'ongoing', size: 16 }),
                  h('p', null, t('loading')))
                : status === 'error'
                  ? h('div', { className: 'rlp-banner', 'data-tone': 'error', role: 'alert' },
                    h(IconWarningTriangleOutlineRegular, { size: 14 }),
                    h('span', { className: 'rlp-banner-text' }, t('loadFailed', { message: error })),
                    h(Button, { size: 'sm', variant: 'outline', onClick: () => store.reload() }, t('retry')))
                  : h('div', { className: 'rlp-hub' },
                    h('aside', { className: 'rlp-rail', 'aria-label': t('panel') },
                      allRows.length > 3 || needle ? h(Input, {
                        type: 'search',
                        icon: h(IconSearchOutlineRegular, { size: 14 }),
                        value: query, placeholder: t('search'), 'aria-label': t('search'),
                        onChange: e => ui.set({ query: e.target.value }),
                      }) : null,
                      filterChips.length > 1 ? h('div', { className: 'rlp-chips', role: 'group', 'aria-label': t('panel') },
                        filterChips.map(([key, label, n]) => h('button', {
                          key, type: 'button', className: 'rlp-chip', 'aria-pressed': filter === key,
                          onClick: () => ui.set({ filter: key }),
                        }, label, h('span', { className: 'rlp-chip-n' }, n)))) : null,
                      rows.length === 0
                        ? h('div', { className: 'rlp-empty' },
                          h('p', null, needle || filter !== 'all' ? t('noMatches') : t('empty')),
                          needle || filter !== 'all'
                            ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => ui.set({ query: '', filter: 'all' }) }, t('resetFilters'))
                            : null)
                        : h('div', { className: 'rlp-list-wrap' },
                          h('ul', {
                            ref: listRef,
                            className: 'rlp-list',
                            role: 'list',
                            'data-wrap': rows.length <= 6 ? 'true' : undefined,
                            'data-fade': rows.length <= 6 ? 'none' : listFade,
                            onScroll: syncListFade,
                          }, rows.map(({ key, role, form }) => {
                            const dirty = !role || (drafts[key] !== undefined && !sameForm(drafts[key].form, formOf(role)))
                            const skills = form.skills.length + (form.localSkills?.length ?? 0)
                            const recovering = !role && !isNewKey(key)
                            const meta = recovering ? t('roleDeleted') : [skills ? t('skillsCount', { n: skills }) : null, usage[key] ? t('usedBy', { n: usage[key] }) : null].filter(Boolean).join(' · ')
                            return h('li', { key },
                              h('button', {
                                type: 'button', className: 'rlp-item',
                                'aria-current': key === selected || undefined,
                                onClick: () => ui.set({ selected: key }),
                              },
                              h('span', { className: 'rlp-item-icon', 'aria-hidden': true }, form.icon || '🎭'),
                              h('span', { className: 'rlp-item-body' },
                                h('span', { className: 'rlp-item-top' },
                                  h('span', { className: 'rlp-item-name', title: form.name || t('namePlaceholder') }, form.name || t('namePlaceholder')),
                                  usage[key] ? h(StateDot, { state: 'done', size: 6 }) : null,
                                  dirty ? h(StateDot, { state: 'warning', size: 6 }) : null),
                                form.description ? h('span', { className: 'rlp-item-desc', title: form.description }, form.description) : null,
                                meta ? h('span', { className: 'rlp-item-meta', 'data-recovery': recovering || undefined, title: meta }, meta) : null)))
                          })),
                          rows.length > 6 && (listFade === 'right' || listFade === 'both')
                            ? h('button', {
                              type: 'button',
                              className: 'rlp-list-more',
                              'aria-label': t('panel'),
                              onClick: () => listRef.current?.scrollBy?.({ left: 180, behavior: 'smooth' }),
                            }, h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
                              h('path', { d: 'M6 3.5L10.5 8 6 12.5' })))
                            : null)),

                    editable
                      ? h(RoleEditor, {
                        key: stored ? selected : `draft:${selected}`, roleKey: selected, stored, roles, sessions, limits, builtinModified, builtinDefaults,
                        onSaved: (id, message) => { ui.set({ selected: id }); setNote(message ?? null) },
                        onDeleted: key => {
                          const keys = rows.map(r => r.key)
                          const at = keys.indexOf(key)
                          ui.set({ selected: keys[at + 1] ?? keys[at - 1] ?? null })
                        },
                      })
                      : h('div', { className: 'rlp-empty' },
                        h('span', { style: { fontSize: 32, lineHeight: 1 }, 'aria-hidden': true }, '🎭'),
                        h('p', null, t('empty')),
                        h(Button, { size: 'sm', variant: 'primary', icon: h(IconPlusOutlineRegular, { size: 14 }), onClick: newRole }, t('newRole'))))))
        }
      return {
        RolesPage,
        dispose() {
          if (typeof window !== 'undefined') window.removeEventListener('beforeunload', warn)
        },
      }
    }

    return { createRolesPage }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `
.rlp-page{--rlp-mono:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);container-type:inline-size;height:100%;overflow-y:auto;overscroll-behavior:contain;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.rlp-page *,.rlp-page *::before,.rlp-page *::after{box-sizing:border-box}
.rlp-page :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.rlp-inner{display:flex;flex-direction:column;gap:20px;width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px}
[data-platform=darwin] .rlp-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
@media (max-width:768px){.rlp-inner,[data-platform=darwin] .rlp-inner{padding:8px 16px max(40px,calc(24px + env(safe-area-inset-bottom,0px)));gap:16px}}
@container (max-width:768px){.rlp-inner,[data-platform=darwin] .rlp-inner{padding:8px 16px max(40px,calc(24px + env(safe-area-inset-bottom,0px)));gap:16px}}
.rlp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.rlp-head-copy{display:flex;flex-direction:column;gap:4px;flex:1 1 260px;min-width:0}
.rlp-h1{margin:0;font-size:20px;line-height:28px;font-weight:600}
.rlp-note{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;overflow-wrap:anywhere}
.rlp-head-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none}
.rlp-hub{display:grid;grid-template-columns:minmax(236px,276px) minmax(0,1fr);gap:20px;align-items:start}
@container (max-width:760px){.rlp-hub{grid-template-columns:minmax(0,1fr)}}
.rlp-rail{display:flex;flex-direction:column;gap:10px;min-width:0;position:sticky;top:16px}
@container (max-width:760px){.rlp-rail{position:static}}
.rlp-chips{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.rlp-chip{display:inline-flex;align-items:center;gap:4px;height:25px;padding:0 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .15s,border-color .15s,color .15s}
@media (hover:hover){.rlp-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.rlp-chip[aria-pressed=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary);font-weight:500}
.rlp-chip-n{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.rlp-list{display:flex;flex-direction:column;gap:4px;list-style:none;margin:0;padding:0;max-height:calc(100dvh - 260px);overflow-y:auto;overscroll-behavior:contain}
@container (max-width:760px){.rlp-list{max-height:220px;padding:4px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-card-fill)}}
.rlp-item{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:.5px solid transparent;border-radius:var(--dsw-radius-md,12px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}
@media (hover:hover){.rlp-item:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.rlp-item[aria-current=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l2)}
.rlp-item-icon{flex:0 0 30px;height:30px;display:grid;place-items:center;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-tile-fill);font-size:16px;line-height:1}
.rlp-item-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.rlp-item-top{display:flex;align-items:center;gap:6px;min-width:0}
.rlp-item-name{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;font-size:13px;line-height:18px}
.rlp-item-desc{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px}
.rlp-item-meta{min-width:0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rlp-stack{display:flex;flex-direction:column;gap:14px;min-width:0;border:0;margin:0;padding:0}
.rlp-hero{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border-radius:var(--dsw-radius-xl,16px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);min-width:0}
.rlp-hero-top{display:flex;align-items:flex-start;gap:14px}
.rlp-icon-btn{flex:none;width:52px;height:52px;display:grid;place-items:center;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-base);font-size:26px;line-height:1;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}
@media (hover:hover){.rlp-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.rlp-titles{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:8px}
.rlp-field-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.rlp-field-head>label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.rlp-tabs{align-self:flex-start;width:fit-content;max-width:100%}
.rlp-badges{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.rlp-dirty{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-state-warn-tertiary);border:.5px solid var(--dsw-alias-state-warn-secondary);font-size:12px}
.rlp-dirty[data-tone=err]{background:var(--dsw-alias-interactive-bg-hover-danger);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,transparent);color:var(--dsw-alias-state-error-primary)}
.rlp-dirty[data-tone=ok]{background:var(--dsw-alias-state-success-tertiary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent);color:var(--dsw-alias-state-success-primary)}
.rlp-dirty-msg{flex:1 1 auto;min-width:0;font-weight:500}
.rlp-kbd{color:var(--dsw-alias-label-tertiary);font-size:11px;white-space:nowrap}
.rlp-banner{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l1);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.rlp-banner[data-tone=warn]{border-color:var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary)}
.rlp-banner[data-tone=warn]>svg{color:var(--dsw-alias-state-warn-primary)}
.rlp-banner[data-tone=error]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,transparent);background:var(--dsw-alias-interactive-bg-hover-danger)}
.rlp-banner>svg{flex:none}
.rlp-banner-text{flex:1;min-width:0;overflow-wrap:anywhere}
.rlp-conflict-box{display:flex;flex-direction:column;gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-lg,12px);border:.5px solid var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.rlp-conflict-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.rlp-conflict-head>svg{flex:none;color:var(--dsw-alias-state-warn-primary)}

.rlp-diff-modal{width:min(720px,100%);max-height:100%}
.rlp-diff-content{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.rlp-diff-wrap{display:flex;flex-direction:column;gap:10px;min-width:0}
.rlp-diff-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.rlp-diff-caption{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.rlp-diff-stat{font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.rlp-diff-add{color:var(--dsw-alias-state-success-primary)}
.rlp-diff-rem{color:var(--dsw-alias-state-error-primary)}
.rlp-diff-fields{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base);font-size:12px;line-height:18px}
.rlp-diff-field{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}
.rlp-diff-field-k{flex:none;font-weight:500;color:var(--dsw-alias-label-secondary)}
.rlp-diff-field-v{min-width:0;overflow-wrap:anywhere}
.rlp-diff-old{color:var(--dsw-alias-state-error-primary);text-decoration:line-through;overflow-wrap:anywhere}
.rlp-diff-new{color:var(--dsw-alias-state-success-primary);overflow-wrap:anywhere}
.rlp-box{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:var(--dsw-radius-xl,16px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);min-width:0}
.rlp-box-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.rlp-box-title{display:flex;align-items:center;gap:8px;min-width:0}
.rlp-box-title h3{margin:0;font-size:14px;line-height:20px;font-weight:500}
.rlp-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.rlp-field>label,.rlp-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.rlp-page textarea{width:100%;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:12.5px/1.65 var(--rlp-mono);resize:vertical;tab-size:2}
.rlp-page textarea:focus{border-color:var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary))}
.rlp-page textarea[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary)}
.rlp-page textarea.rlp-prompt{min-height:max(300px,calc(100dvh - 420px));padding-bottom:28px;scroll-padding-bottom:28px}
.rlp-err{margin:0;color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px}
.rlp-meter{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 12px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.rlp-meter b{font-weight:400;font-variant-numeric:tabular-nums}
.rlp-meter b.over{color:var(--dsw-alias-state-error-primary)}
.rlp-ref-pills{display:flex;flex-wrap:wrap;gap:6px}
.rlp-ref-pill{display:inline-flex;align-items:center;gap:5px;min-height:28px;padding:0 3px 0 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:var(--dsw-alias-card-tile-fill);font:12px/18px var(--rlp-mono);color:var(--dsw-alias-label-primary)}
.rlp-ref-pill[data-missing=true]{border-color:var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-primary)}
.rlp-ref-x{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:999px;corner-shape:round;background:transparent;color:inherit;cursor:pointer;opacity:.7}
@media (hover:hover){.rlp-ref-x:hover{opacity:1;background:var(--dsw-alias-interactive-bg-hover)}}
.rlp-local-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}
.rlp-local-tools .rlp-field{flex:1 1 200px;min-width:0}
.rlp-local-list{max-height:280px;overflow:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base)}
.rlp-local-option{display:flex;align-items:flex-start;gap:10px;padding:9px 12px;border-top:.5px solid var(--dsw-alias-border-l1)}
.rlp-local-option:first-child{border-top:0}
@media (hover:hover){.rlp-local-option:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.rlp-local-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.rlp-local-name{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font:12px/18px var(--rlp-mono)}
.rlp-skill{border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base);overflow:hidden}
.rlp-skill[data-invalid=true]{border-color:var(--dsw-alias-state-error-primary)}
.rlp-skill-head{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 6px}
.rlp-skill-fold{flex:1;display:flex;align-items:center;gap:8px;min-width:0;height:30px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
@media (hover:hover){.rlp-skill-fold:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.rlp-skill-name{flex:0 1 auto;min-width:0;max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:12px/18px var(--rlp-mono);font-weight:500}
.rlp-skill-name:last-child{max-width:none}
.rlp-skill-name.placeholder{color:var(--dsw-alias-label-tertiary);font-weight:400}
.rlp-skill-desc{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:12px}
.rlp-skill-body{display:flex;flex-direction:column;gap:12px;padding:12px 14px 14px;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.rlp-skill-body textarea{min-height:200px}
.rlp-row2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:12px}
@container (max-width:600px){.rlp-row2{grid-template-columns:1fr}}
.rlp-cat{display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base);overflow:hidden}
.rlp-cat-row{padding:9px 12px;font-size:12px;line-height:18px;border-top:.5px solid var(--dsw-alias-border-l1)}
.rlp-cat-row:first-child{border-top:0}
.rlp-cat-row code{font-family:var(--rlp-mono)}
.rlp-pop-anchor{position:relative}
.rlp-pop{position:absolute;z-index:20;top:calc(100% + 6px);min-width:180px;max-width:calc(100vw - 24px);padding:4px;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent)}
body[data-ds-dark-theme] .rlp-pop{--dsw-elevation-stroke-color:var(--dsw-alias-border-l3)}
.rlp-pop.rlp-pop-portal{position:fixed;z-index:88;box-sizing:border-box}
.rlp-pop.rlp-pop-portal *,.rlp-pop.rlp-pop-portal *::before,.rlp-pop.rlp-pop-portal *::after{box-sizing:border-box}
@media (max-width:768px),(pointer:coarse){.rlp-pop{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}
.rlp-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.rlp-pop.left{left:0}
.rlp-emoji{width:min(264px,calc(100vw - 32px));max-width:calc(100vw - 32px);padding:8px}
.rlp-emoji-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:2px}
.rlp-emoji-grid button{height:30px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;font-size:18px;line-height:1;cursor:pointer}
@media (hover:hover){.rlp-emoji-grid button:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.rlp-emoji-grid button[aria-pressed=true]{background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-interactive-bg-hover))}
.rlp-emoji-custom{margin-top:8px}
.rlp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:48px 20px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:14px}
.rlp-empty p{margin:0}
.rlp-danger-text.rlp-danger-text{color:var(--dsw-alias-state-error-primary)}
.rlp-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
.rlp-mono-input input{font-family:var(--rlp-mono);font-size:12.5px}
.rlp-list-wrap{display:contents}.rlp-list-more{display:none}
@media (max-width:768px){.rlp-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px}.rlp-head-copy{display:contents}.rlp-head-actions{grid-column:2;grid-row:1}.rlp-note{grid-column:1/-1;grid-row:2}.rlp-list-wrap{position:relative;display:flex;align-items:center;min-width:0}.rlp-list{flex:1;min-width:0;flex-direction:row;align-items:center;max-height:none;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 36px 2px 2px;border:0;background:transparent;gap:6px;mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 40px),transparent 100%);-webkit-mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 40px),transparent 100%)}.rlp-list[data-wrap=true]{flex-wrap:wrap;overflow-x:visible;padding:2px;mask-image:none;-webkit-mask-image:none}.rlp-list[data-fade=none]{mask-image:none;-webkit-mask-image:none}.rlp-list[data-fade=left]{mask-image:linear-gradient(to right,transparent 0,#000 24px,#000 100%);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 24px,#000 100%)}.rlp-list[data-fade=both]{mask-image:linear-gradient(to right,transparent 0,#000 24px,#000 calc(100% - 40px),transparent 100%);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 24px,#000 calc(100% - 40px),transparent 100%)}.rlp-list::-webkit-scrollbar{display:none}.rlp-list-more{position:absolute;right:0;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-card-fill));color:var(--dsw-alias-label-secondary);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-soft);cursor:pointer}.rlp-list-more:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.rlp-list>li{flex:none}.rlp-item{flex:none;width:auto;max-width:220px;align-items:center;gap:6px;min-height:36px;padding:5px 12px 5px 8px;border-color:var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:var(--dsw-alias-card-fill)}.rlp-item[aria-current=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l3)}.rlp-item-icon{flex:0 0 20px;height:20px;background:transparent;font-size:15px}.rlp-item-desc,.rlp-item-meta:not([data-recovery]){display:none}.rlp-hero,.rlp-box{padding:14px}.rlp-hero-top{gap:10px}.rlp-icon-btn{width:44px;height:44px;font-size:22px}.rlp-page textarea{resize:none}.rlp-page textarea.rlp-prompt{min-height:220px}}
@media (hover:none),(pointer:coarse){.rlp-kbd{display:none}}
@media (pointer:coarse){.rlp-page input,.rlp-page textarea,.rlp-mono-input input,.rlp-emoji input{font-size:16px}.rlp-page textarea{resize:none}.rlp-chip{min-height:36px;padding:0 12px}.rlp-item{min-height:38px}.rlp-skill-fold{min-height:38px}.rlp-ref-pill{min-height:32px}.rlp-ref-x{width:28px;height:28px}.rlp-emoji{width:min(280px,calc(100vw - 32px))}.rlp-emoji-grid{grid-template-columns:repeat(6,1fr);gap:4px}.rlp-emoji-grid button{height:38px}}
@media (prefers-reduced-motion:reduce){.rlp-chip,.rlp-item,.rlp-icon-btn,.rl-chev{transition:none}}
` },
    },
  }),
})
