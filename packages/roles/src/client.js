window.__ModuleLoader__.load({
  id: 'dsh-roles',
  factory(require) {
    const React = require('react')
    const {
      Button, DiffBlock, DisclosureRow, Menu, ReferenceChip, TextShimmer, Tooltip, diffTotals,
      IconCheckOutlineRegular, IconChevronRightOutlineRegular,
      InspectButton, IconRightUpOutlineRegular,
      IconUsersOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'roles'
    const KEY = 'dsh-roles'
    const PANEL_ID = 'roles'
    const ROLE_REF_SOURCE = 'roles-reference'
    const HASH_HOST_ID = 'roles'
    const roleLabel = role => `${role.icon ? `${role.icon} ` : ''}${role.name}`

    function sanitizeRoleName(name) {
      return String(name ?? '').replace(/[()\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()
    }

    function buildRoleRef(role) {
      const clean = sanitizeRoleName(role.name)
      if (!clean) return role.id
      const params = new URLSearchParams()
      params.set('name', clean)
      return `${role.id}?${params.toString()}`
    }

    function parseRoleRef(ref) {
      const q = ref.indexOf('?')
      const id = q < 0 ? ref : ref.slice(0, q)
      const params = new URLSearchParams(q < 0 ? '' : ref.slice(q + 1))
      const name = params.get('name') ?? undefined
      return { id, ...(name ? { name } : {}) }
    }

    function serializeRoleRef(ref, roles) {
      const r = parseRoleRef(ref)
      const live = roles?.find(item => item.id === r.id)
      const clean = sanitizeRoleName(live?.name ?? r.name)
      return clean ? `#role(id=${r.id}, name=${clean})` : `#role(id=${r.id})`
    }

    const ROLE_SENT = /#role\(id=([a-z0-9][a-z0-9_-]{0,63})(?:,\s*name=([^()\r\n]+?))?\)/gu
    const roleSentRule = {
      id: 'role',
      order: 31,
      match(text, from) {
        ROLE_SENT.lastIndex = from
        const m = ROLE_SENT.exec(text)
        if (!m) return undefined
        const data = { id: m[1] }
        if (m[2] !== undefined) data.name = m[2].trim()
        return { id: 'role', start: m.index, end: m.index + m[0].length, data }
      },
    }

    function roleChipLabel(data, roles) {
      const role = roles?.find(r => r.id === data.id)
      if (role) return `#${roleLabel(role)}`
      return `#${data.name || data.id}`
    }

    function tokenMatcher(query) {
      const parts = query.toLowerCase().split(/[\s/]+/u).filter(Boolean)
      return fields => {
        if (parts.length === 0) return true
        const keys = []
        for (const field of fields) {
          const s = String(field ?? '').toLowerCase()
          for (const m of s.matchAll(/(?:^|[\s\-/._])([^\s\-/._])/gu)) keys.push(s.slice(m.index + m[0].length - m[1].length))
        }
        return parts.every(p => keys.some(k => k.startsWith(p)))
      }
    }

    function matchRoles(roles, query) {
      const hits = tokenMatcher(query)
      return roles.filter(r => hits([r.name, r.id, r.description]))
    }

    function detectHash(card) {
      const sel = typeof window !== 'undefined' ? window.getSelection?.() : null
      if (!card || !sel || sel.rangeCount === 0 || !sel.isCollapsed || sel.anchorOffset <= 0) return null
      const node = sel.anchorNode
      if (!node || node.nodeType !== 3) return null
      const text = node.textContent ?? ''
      if (!text.includes('#') || !card.contains(node)) return null
      const m = /(^|\s)#([^\s#]*)$/u.exec(text.slice(0, sel.anchorOffset))
      if (!m || /^\d/u.test(m[2])) return null
      return { query: m[2], length: m[2].length + 1 }
    }

    function hashMenuBus() {
      if (typeof window === 'undefined') return null
      if (!window.__DSH_HASH_MENU__) {
        const sources = new Map()
        const listeners = new Set()
        const hosts = new Set()
        let rev = 0
        const emit = () => { rev += 1; listeners.forEach(fn => fn()) }
        window.__DSH_HASH_MENU__ = {
          version: 2,
          register(source) {
            sources.set(source.id, source)
            emit()
            return () => {
              if (sources.get(source.id) === source) {
                sources.delete(source.id)
                emit()
              }
            }
          },
          registerHost(hostId) {
            hosts.add(hostId)
            emit()
            return () => {
              hosts.delete(hostId)
              emit()
            }
          },
          isActiveHost(hostId) {
            return hosts.values().next().value === hostId
          },
          listSources() {
            return [...sources.values()].toSorted((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id))
          },
          subscribe(fn) {
            listeners.add(fn)
            return () => listeners.delete(fn)
          },
          getSnapshot() { return rev },
        }
      }
      return window.__DSH_HASH_MENU__
    }

    function getDshFsEventsBus(getFetch) {
      const host = typeof window !== 'undefined' ? window : null
      if (!host) return null
      const key = Symbol.for('dsh-plugins.dsh-fs.client-events.v1')
      const cur = host[key]
      if (cur && cur.version === 1 && typeof cur.subscribe === 'function') {
        if (typeof getFetch === 'function' && typeof cur.setFetch === 'function') cur.setFetch(getFetch)
        return cur
      }
      const subs = new Map()
      let fp = typeof getFetch === 'function' ? getFetch : null
      let ac = null
      let tm = null
      let wait = 1000
      let bound = false
      const any = () => { for (const s of subs.values()) if (s.size) return true; return false }
      const vis = () => typeof document === 'undefined' || document.visibilityState === 'visible'
      const stop = () => {
        if (tm) { clearTimeout(tm); tm = null }
        if (ac) { try { ac.abort() } catch {} ac = null }
      }
      const emit = ev => {
        if (!ev || typeof ev.mount !== 'string') return
        for (const k of [ev.mount, '*']) {
          const s = subs.get(k)
          if (s) for (const fn of s) { try { fn(ev) } catch {} }
        }
      }
      const start = () => {
        if (ac || !any() || !vis()) return
        const fn = (typeof fp === 'function' ? fp() : null) ?? (typeof fetch === 'function' ? fetch : null)
        if (typeof fn !== 'function' || typeof AbortController !== 'function' || typeof TextDecoder !== 'function') return
        const c = new AbortController()
        ac = c
        void (async () => {
          try {
            const res = await fn('dsh-fs/events', { headers: { accept: 'text/event-stream' }, cache: 'no-store', signal: c.signal })
            if (!res?.ok || !res.body?.getReader) throw new Error('stream')
            wait = 1000
            const r = res.body.getReader()
            const dec = new TextDecoder()
            let buf = ''
            try {
              for (;;) {
                const { done, value } = await r.read()
                if (done || c.signal.aborted) break
                buf += dec.decode(value, { stream: true }).replaceAll('\r\n', '\n')
                if (buf.length > 65536) buf = buf.slice(-32768)
                for (let i = buf.indexOf('\n\n'); i >= 0; i = buf.indexOf('\n\n')) {
                  const blk = buf.slice(0, i)
                  buf = buf.slice(i + 2)
                  const data = blk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n')
                  if (data) { try { emit(JSON.parse(data)) } catch {} }
                }
              }
            } finally { try { r.releaseLock() } catch {} }
          } catch {} finally {
            if (ac === c) {
              ac = null
              if (!c.signal.aborted && any() && vis() && !tm) {
                const d = wait
                wait = Math.min(wait * 2, 15000)
                tm = setTimeout(() => { tm = null; start() }, d)
              }
            }
          }
        })()
      }
      const onVis = () => { if (vis()) { wait = 1000; start() } else stop() }
      const sync = () => {
        if (any()) {
          if (!bound && typeof document !== 'undefined') { document.addEventListener?.('visibilitychange', onVis); bound = true }
          if (vis()) start()
          else stop()
        } else {
          stop()
          if (bound && typeof document !== 'undefined') { document.removeEventListener?.('visibilitychange', onVis); bound = false }
        }
      }
      const hub = {
        version: 1,
        setFetch(fn) { if (!fp && typeof fn === 'function') fp = fn },
        subscribe(mounts, fn) {
          if (typeof fn !== 'function') return () => {}
          const list = typeof mounts === 'string' ? (mounts ? [mounts] : []) : (Array.isArray(mounts) ? mounts.filter(m => typeof m === 'string' && m) : [])
          if (!list.length) return () => {}
          for (const m of list) {
            let s = subs.get(m)
            if (!s) { s = new Set(); subs.set(m, s) }
            s.add(fn)
          }
          sync()
          return () => {
            for (const m of list) {
              const s = subs.get(m)
              if (s) { s.delete(fn); if (!s.size) subs.delete(m) }
            }
            sync()
          }
        },
      }
      host[key] = hub
      return hub
    }

    const Bolt = () => h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true },
      h('path', { d: 'M9.2 1.5 3.5 9h4l-.8 5.5L12.5 7h-4z', fill: 'currentColor', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }))

    const en = {
      panel: 'Roles',
      role: 'Role',
      none: 'None',
      noneHint: 'Use default agent behavior.',
      manage: 'Manage roles…',
      switchFailed: 'Could not switch role: {message}',
      chipTitle: 'Session role: {name}. Click to switch.',
      sentRoleTitle: 'View role: {name}',
      intro: 'Pair a system prompt with reusable skills and switch roles per session from the model menu.',
      configHint: 'Manage roles from the Roles panel in the sidebar.',
      openManager: 'Open Roles',
      newRole: 'New role',
      search: 'Search roles…',
      filterAll: 'All',
      filterActive: 'In use',
      filterBuiltin: 'Built-in',
      filterCustom: 'Custom',
      resetFilters: 'Reset filters',
      noMatches: 'No matching roles.',
      empty: 'No roles yet. Create one or restore the built-in roles.',
      restore: 'Restore {n} built-in',
      restored: 'Restored {n} built-in roles.',
      builtin: 'Built-in',
      modified: 'Edited',
      unsavedNew: 'Unsaved draft',
      unsaved: 'Unsaved changes',
      skillsCount: '{n} skills',
      usedBy: 'Used by {n} sessions',
      unused: 'Unused',
      namePlaceholder: 'Role name',
      descriptionPlaceholder: 'Short summary shown in lists and menus',
      pickIcon: 'Choose icon',
      iconCustom: 'Or type an emoji',
      tabPrompt: 'Prompt',
      tabSkills: 'Skills',
      tabPreview: 'Preview',
      tabChanges: 'Changes',
      changesEmpty: 'No content changes.',
      changesFields: 'Metadata changes',
      fieldName: 'Name',
      fieldIcon: 'Icon',
      fieldDescription: 'Description',
      fieldLocalSkills: 'Local skills',
      diffCode: 'Diff',
      diffCollapse: 'Collapse',
      diffExpand: 'Show {n} more lines',
      diffCollapseAria: 'Collapse diff',
      diffExpandAria: 'Expand {n} more lines',
      diffSavedToDraft: 'Latest saved → Your edits',
      diffDraftToSaved: 'Your edits → Latest saved',
      diffCurrentToBuiltin: 'Current role → Built-in default',
      diffBaseToDraft: 'Saved → Unsaved edits',
      promptHint: 'Role instructions in Markdown.',
      promptPlaceholder: 'You are acting as …\n\n## Working method\n1. \n\n## Output format\n- ',
      skillsHint: 'Loaded on demand through the skill tool in sessions using this role. Local skills with the same name take precedence.',
      addSkill: 'Add skill',
      localSkills: 'Local skill references',
      localSelectedEmpty: 'No local skills referenced yet.',
      localBrowse: 'Browse local catalog',
      localHide: 'Hide catalog',
      localHint: 'Reference local skills by name without copying files. Other session skills stay available.',
      localCwd: 'Project directory (optional)',
      localLoad: 'Load catalog',
      localSearch: 'Filter local skills…',
      localEmpty: 'No local skills found.',
      localMissing: 'Not found in current catalog',
      localPartial: 'Discovery is incomplete; some skills may be missing.',
      localLimit: 'Up to 20 local references per role.',
      removeRef: 'Remove {name}',
      inlineSkills: 'Role-owned skills',
      noSkills: 'No role-owned skills yet.',
      untitledSkill: 'untitled-skill',
      skillName: 'Name',
      skillNameHint: 'kebab-case, e.g. review-checklist',
      skillDescription: 'Description',
      skillDescriptionHint: 'One line used to decide when to load this skill.',
      skillWhen: 'When to use',
      skillWhenHint: 'Optional routing guidance.',
      skillContent: 'Content',
      skillContentHint: 'Instructions in Markdown. Role skills have no files on disk.',
      removeSkill: 'Remove skill',
      removeSkillConfirm: 'Remove inline skill “{name}” from this role?',
      previewHint: 'Injected into the system prompt right after the deployment persona, including unsaved edits.',
      previewSkills: 'Skill catalog entries',
      previewLoading: 'Rendering…',
      previewInvalid: 'Fix highlighted fields to preview.',
      copy: 'Copy',
      copied: 'Copied',
      wrap: 'Wrap',
      unwrap: 'Unwrap',
      save: 'Save changes',
      create: 'Create role',
      saving: 'Saving…',
      saved: 'Saved.',
      discard: 'Discard',
      discardConfirm: 'Discard all unsaved changes to “{name}”? This cannot be undone.',
      discardNew: 'Discard draft',
      discardNewConfirm: 'Permanently discard draft “{name}”? Unsaved changes cannot be recovered.',
      saveShortcut: '⌘S / Ctrl+S',
      duplicate: 'Duplicate',
      more: 'More actions',
      moveUp: 'Move up',
      moveDown: 'Move down',
      reset: 'Reset to built-in',
      resetConfirm: 'Reset “{name}” to its built-in content? Your edits will be lost.',
      cancel: 'Cancel',
      delete: 'Delete',
      deleteConfirm: 'Delete role “{name}”?',
      deleteConfirmUsed: 'Delete role “{name}”? {n} sessions using it will switch to None.',
      conflict: 'This role changed elsewhere after you started editing. Saving overwrites it.',
      loadLatest: 'Load latest',
      loadLatestConfirm: 'Load the latest saved version of “{name}” and permanently discard your unsaved changes?',
      roleDeleted: 'Original role deleted',
      recoverHint: 'Save this draft as a new role or discard it.',
      saveAs: 'Save as new role',
      reviewAgain: 'The role changed elsewhere. Review it and try again.',
      diffNewChanges: 'Changes since your last review',
      overwriteTitle: 'Overwrite newer changes?',
      overwriteConfirm: '“{name}” was updated elsewhere after you started editing. Saving now will overwrite those newer changes.',
      overwriteAction: 'Overwrite & save',
      failed: 'Failed: {message}',
      loadFailed: 'Could not load roles: {message}',
      errLoad: 'Could not load Roles.',
      retry: 'Retry',
      loading: 'Loading roles…',
      chars: '{n} / {max}',
      errName: 'Enter a name.',
      errPrompt: 'Enter a prompt.',
      errTooLong: 'At most {max} characters.',
      errSkillName: 'Use kebab-case (lowercase letters, digits, single hyphens).',
      errSkillDup: 'Duplicate skill name in this role.',
      errSkillDescription: 'Enter a description.',
      errSkillContent: 'Enter content.',
      errSkills: 'Fix invalid skills.',
      copySuffix: 'copy',
      newRoleName: 'New role',
      roleSections: 'Role editor sections',
      tvStopped: 'Stopped',
      tvInspect: 'Inspect',
      tvInput: 'IN',
      tvOutput: 'OUT',
      tvOpen: 'Open role',
      tvCount: '{n} roles',
      tvList: 'List roles',
      tvGet: 'View role',
      tvCatalog: 'Skill catalog',
      tvUpdate: 'Update',
      tvMove: 'Move',
      tvPosition: 'Position {n}',
      tvSelect: 'Select',
      tvClear: 'Clear role',
      tvCleared: 'Role cleared',
      tvRestore: 'Restore built-in roles',
      retryPage: 'Retry loading this page',
      hashTitle: 'Mention role (this message)',
      clearRole: 'No role / Clear',
      hashAria: 'Roles',
      fast: 'Fast',
      dismiss: 'Dismiss',
    }
    const zh = {
      panel: '角色',
      role: '角色',
      none: '无',
      noneHint: '保持默认行为。',
      manage: '管理角色…',
      switchFailed: '切换角色失败：{message}',
      chipTitle: '当前角色：{name}，点击切换。',
      sentRoleTitle: '查看角色：{name}',
      intro: '给角色配好系统提示词与专属技能，在输入框的模型菜单里按会话切换。',
      configHint: '请在左侧栏的「角色」面板管理角色。',
      openManager: '打开角色管理',
      newRole: '新建角色',
      search: '搜索角色…',
      filterAll: '全部',
      filterActive: '使用中',
      filterBuiltin: '内置',
      filterCustom: '自定义',
      resetFilters: '重置筛选',
      noMatches: '没有匹配的角色。',
      empty: '还没有角色。新建一个，或恢复内置角色。',
      restore: '恢复 {n} 个内置角色',
      restored: '已恢复 {n} 个内置角色。',
      builtin: '内置',
      modified: '已修改',
      unsavedNew: '未保存草稿',
      unsaved: '有未保存修改',
      skillsCount: '{n} 个技能',
      usedBy: '{n} 个会话使用中',
      unused: '未使用',
      namePlaceholder: '角色名称',
      descriptionPlaceholder: '一句话简介（展示在列表与模型菜单中）',
      pickIcon: '选择图标',
      iconCustom: '或输入 emoji',
      tabPrompt: '提示词',
      tabSkills: '技能',
      tabPreview: '预览',
      tabChanges: '改动对比',
      changesEmpty: '无内容变更。',
      changesFields: '属性变更',
      fieldName: '名称',
      fieldIcon: '图标',
      fieldDescription: '简介',
      fieldLocalSkills: '本地技能',
      diffCode: '差异',
      diffCollapse: '收起',
      diffExpand: '展开其余 {n} 行',
      diffCollapseAria: '收起差异',
      diffExpandAria: '展开其余 {n} 行',
      diffSavedToDraft: '最新已保存 → 当前本地编辑',
      diffDraftToSaved: '当前本地编辑 → 最新已保存',
      diffCurrentToBuiltin: '当前角色 → 内置默认',
      diffBaseToDraft: '已保存 → 未保存改动',
      promptHint: '支持 Markdown。',
      promptPlaceholder: '你现在担任……\n\n## 工作方式\n1. \n\n## 输出格式\n- ',
      skillsHint: '仅在使用该角色的会话中按需加载；同名本地技能优先。',
      addSkill: '添加技能',
      localSkills: '引用本地技能',
      localSelectedEmpty: '尚未引用本地技能。',
      localBrowse: '浏览本地目录',
      localHide: '收起目录',
      localHint: '按名称引用本地技能，不复制文件，也不隐藏其他会话技能。',
      localCwd: '项目目录（可选）',
      localLoad: '读取目录',
      localSearch: '筛选本地技能…',
      localEmpty: '未发现本地技能。',
      localMissing: '当前目录未找到',
      localPartial: '扫描未完成，部分技能可能尚未列出。',
      localLimit: '每个角色最多引用 20 个本地技能。',
      removeRef: '移除 {name}',
      inlineSkills: '角色自带技能',
      noSkills: '暂无角色自带技能。',
      untitledSkill: '未命名技能',
      skillName: '名称',
      skillNameHint: 'kebab-case，如 review-checklist',
      skillDescription: '描述',
      skillDescriptionHint: '一句话说明，用于决定何时加载。',
      skillWhen: '何时使用',
      skillWhenHint: '可选触发条件。',
      skillContent: '内容',
      skillContentHint: 'Markdown 说明；角色自带技能无本地文件，勿引用相对路径。',
      removeSkill: '删除技能',
      removeSkillConfirm: '从此角色中删除自带技能“{name}”？',
      previewHint: '紧跟部署人设写入系统提示词，包含未保存的修改。',
      previewSkills: '技能目录条目',
      previewLoading: '生成中…',
      previewInvalid: '修正标出字段后可预览。',
      copy: '复制',
      copied: '已复制',
      wrap: '换行',
      unwrap: '不换行',
      save: '保存更改',
      create: '创建角色',
      saving: '保存中…',
      saved: '已保存。',
      discard: '放弃修改',
      discardConfirm: '放弃对“{name}”的所有未保存修改？此操作无法撤销。',
      discardNew: '放弃草稿',
      discardNewConfirm: '永久放弃草稿“{name}”？未保存的内容无法恢复。',
      saveShortcut: '⌘S / Ctrl+S',
      duplicate: '复制',
      more: '更多操作',
      moveUp: '上移',
      moveDown: '下移',
      reset: '恢复内置内容',
      resetConfirm: '将“{name}”恢复为内置内容？当前修改会丢失。',
      cancel: '取消',
      delete: '删除',
      deleteConfirm: '删除角色“{name}”？',
      deleteConfirmUsed: '删除角色“{name}”？正在使用它的 {n} 个会话将回到无角色。',
      conflict: '该角色在别处已被更新，保存会覆盖新内容。',
      loadLatest: '载入最新',
      loadLatestConfirm: '载入“{name}”的最新已保存版本，并永久放弃当前未保存的修改？',
      roleDeleted: '原角色已删除',
      recoverHint: '可将草稿另存为新角色，或放弃草稿。',
      saveAs: '另存为新角色',
      reviewAgain: '角色已在别处更新，请重新核对后再操作。',
      diffNewChanges: '上次核对后的新增修改',
      overwriteTitle: '覆盖最新修改？',
      overwriteConfirm: '“{name}”在你开始编辑后已在别处被更新。现在保存将覆盖那些最新修改。',
      overwriteAction: '覆盖并保存',
      failed: '失败：{message}',
      loadFailed: '加载角色失败：{message}',
      errLoad: '加载角色界面失败。',
      retry: '重试',
      loading: '加载角色中…',
      chars: '{n} / {max}',
      errName: '请填写名称。',
      errPrompt: '请填写提示词。',
      errTooLong: '最多 {max} 字。',
      errSkillName: '请使用 kebab-case（小写字母、数字和单个连字符）。',
      errSkillDup: '当前角色已有同名技能。',
      errSkillDescription: '请填写描述。',
      errSkillContent: '请填写内容。',
      errSkills: '请先修正技能字段。',
      copySuffix: '副本',
      newRoleName: '新角色',
      roleSections: '角色编辑分区',
      tvStopped: '已中止',
      tvInspect: '查看',
      tvInput: '输入',
      tvOutput: '输出',
      tvOpen: '打开角色',
      tvCount: '{n} 个角色',
      tvList: '列出角色',
      tvGet: '查看角色',
      tvCatalog: '技能目录',
      tvUpdate: '更新',
      tvMove: '移动',
      tvPosition: '第 {n} 位',
      tvSelect: '选择',
      tvClear: '取消角色',
      tvCleared: '已取消角色',
      tvRestore: '恢复内置角色',
      retryPage: '重试加载此页',
      hashTitle: '本条消息引用角色',
      clearRole: '无角色 / 清除',
      hashAria: '角色',
      fast: '快速',
      dismiss: '关闭',
    }

    const ROLES_SYNC_CHANNEL = 'dsh-roles-sync'
    const ROLES_REFRESH_THROTTLE_MS = 30_000
    const broadcastRoles = data => {
      try { store.channel?.postMessage({ type: 'state', data }) } catch {}
    }

    async function op(body) {
      const r = await fetch('roles/op', {
        signal: AbortSignal.timeout(20_000),
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      })
      let data = null
      try { data = await r.json() } catch {}
      if (r.status === 409 && Array.isArray(data?.roles)) {
        store.set(readyState(data))
        throw Object.assign(new Error(data.message), { conflict: data })
      }
      if (!r.ok) throw new Error(data?.message ?? `HTTP ${r.status}`)
      if (data?.roles && body.action !== 'preview') {
        store.set(readyState(data))
        store.lastFetchedAt = Date.now()
        broadcastRoles(data)
      }
      return data
    }

    const readyState = data => ({
      status: 'ready', roles: data.roles ?? [], sessions: data.sessions ?? {}, error: null,
      builtinMissing: data.builtinMissing ?? 0, builtinModified: data.builtinModified ?? [],
      builtinDefaults: data.builtinDefaults ?? store.state.builtinDefaults,
      limits: data.limits ?? store.state.limits,
    })
    const store = {
      state: {
        status: 'loading', roles: [], sessions: {}, error: null, builtinMissing: 0, builtinModified: [], builtinDefaults: {},
        limits: { name: 60, icon: 8, description: 300, prompt: 40_000, skillDescription: 500, whenToUse: 500, skillContent: 60_000, roles: 100, skills: 20 },
      },
      listeners: new Set(),
      inflight: null,
      lastFetchedAt: 0,
      channel: null,
      cleanup: null,
      get: () => store.state,
      set(patch) { store.state = { ...store.state, ...patch }; store.listeners.forEach(fn => fn()) },
      subscribe(fn) {
        store.listeners.add(fn)
        if (store.listeners.size === 1) store.open()
        return () => {
          store.listeners.delete(fn)
          if (store.listeners.size === 0) store.close()
        }
      },
      fetchState(force = false) {
        if (!force && store.state.status === 'ready' && Date.now() - store.lastFetchedAt < ROLES_REFRESH_THROTTLE_MS) return
        if (store.inflight) return
        const req = fetch('roles/state', { headers: { accept: 'application/json' }, cache: 'no-store' })
          .then(r => r.ok ? r.json() : r.json().then(d => Promise.reject(new Error(d?.message ?? `HTTP ${r.status}`)), () => Promise.reject(new Error(`HTTP ${r.status}`))))
          .then(d => {
            if (d && Array.isArray(d.roles)) {
              store.lastFetchedAt = Date.now()
              store.set(readyState(d))
            }
          })
          .catch(error => {
            if (store.state.status === 'loading') store.set({ status: 'error', error: error.message })
          })
          .finally(() => { if (store.inflight === req) store.inflight = null })
        store.inflight = req
      },
      open() {
        if (store.cleanup) return
        const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(ROLES_SYNC_CHANNEL) : null
        store.channel = channel
        const onWake = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          store.fetchState(false)
        }
        const onMessage = event => {
          const data = event?.data?.data
          if (data && Array.isArray(data.roles)) {
            store.lastFetchedAt = Date.now()
            store.set(readyState(data))
          }
        }
        window.addEventListener('focus', onWake)
        document.addEventListener('visibilitychange', onWake)
        channel?.addEventListener('message', onMessage)
        const unsubFs = getDshFsEventsBus()?.subscribe('roles', () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          store.fetchState(true)
        }) ?? null
        store.cleanup = () => {
          unsubFs?.()
          window.removeEventListener('focus', onWake)
          document.removeEventListener('visibilitychange', onWake)
          channel?.removeEventListener('message', onMessage)
          channel?.close()
          if (store.channel === channel) store.channel = null
        }
        store.fetchState(store.state.status !== 'ready')
      },
      close() {
        store.cleanup?.()
        store.cleanup = null
      },
      reload() {
        store.lastFetchedAt = 0
        store.set({ status: 'loading', error: null })
        if (store.listeners.size > 0) store.fetchState(true)
      },
    }
    const useRoles = () => React.useSyncExternalStore(store.subscribe, store.get)



    const svg = (size, children) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    }, children)
    const IconRoles = ({ size = 16 }) => svg(size, [
      h('path', { key: 'a', d: 'M2.5 3.5h6.5v4.2a3.25 3.25 0 0 1-6.5 0z' }),
      h('path', { key: 'b', d: 'M7 7.3h6.5v3.9a3.25 3.25 0 0 1-6.5 0' }),
      h('path', { key: 'c', d: 'M4.4 8.6q1.35 1 2.7 0M9 12.2q1.35-1 2.7 0' }),
    ])

    function getPanelNavBus() {
      const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
      if (!root) return null
      const key = Symbol.for('dsh-plugins.panel-nav.v1')
      if (!root[key]) {
        let seq = 0
        const latest = new Map()
        const listeners = new Map()
        root[key] = {
          version: 1,
          navigate(panelId, target = null) {
            if (typeof panelId !== 'string' || !panelId) return { seq: 0, handled: false }
            seq += 1
            const entry = { panelId, target: target && typeof target === 'object' ? { ...target } : null, seq, ts: Date.now() }
            latest.set(panelId, entry)
            let handled = false
            const set = listeners.get(panelId)
            if (set) {
              for (const fn of Array.from(set)) {
                try {
                  if (fn(entry) === true) handled = true
                } catch {}
              }
            }
            return { seq, handled }
          },
          peek(panelId) {
            return latest.get(panelId) ?? null
          },
          subscribe(panelId, fn) {
            if (typeof panelId !== 'string' || !panelId || typeof fn !== 'function') return () => {}
            let set = listeners.get(panelId)
            if (!set) { set = new Set(); listeners.set(panelId, set) }
            set.add(fn)
            return () => {
              set.delete(fn)
              if (set.size === 0) listeners.delete(panelId)
            }
          },
        }
      }
      return root[key]
    }

    return {
      inject: ['slots', 'locale', 'layout', 'inputTriggers', 'sessions', 'uiConversation'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'roles: dictionaries')
        const cleanups = []
        ctx.effect(() => () => {
          while (cleanups.length) cleanups.pop()?.()
        }, 'roles: cleanup')
        const t = ctx.locale.bind(NS)
        const useLocale = () => React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
        const nav = { roleId: null, tab: null, waitingFetch: false, seq: 0, listeners: new Set() }
        const navStore = {
          subscribe: fn => { nav.listeners.add(fn); return () => nav.listeners.delete(fn) },
          get: () => nav.seq,
        }
        const openManager = (roleId = null, tab = null, switchPanel = true) => {
          const targetId = typeof roleId === 'string' && roleId ? roleId : null
          nav.roleId = targetId
          nav.tab = tab === 'skills' || tab === 'prompt' || tab === 'preview' ? tab : null
          nav.waitingFetch = false
          if (targetId && !store.get().roles.some(r => r.id === targetId)) {
            nav.waitingFetch = true
            store.fetchState(true)
            const req = store.inflight
            if (req && typeof req.finally === 'function') {
              req.finally(() => {
                if (nav.roleId === targetId) {
                  nav.waitingFetch = false
                  nav.seq++
                  nav.listeners.forEach(fn => fn())
                }
              })
            } else {
              nav.waitingFetch = false
            }
          }
          nav.seq++
          nav.listeners.forEach(fn => fn())
          if (switchPanel) ctx.layout.selectPanel(PANEL_ID)
        }
        const navBus = getPanelNavBus()
        const applyNavEntry = (entry, switchPanel) => {
          const target = entry?.target ?? {}
          const roleId = typeof target.roleId === 'string' && target.roleId
            ? target.roleId
            : (typeof target.id === 'string' && target.id ? target.id : null)
          const tab = target.tab || (target.skill ? 'skills' : null)
          openManager(roleId, tab, switchPanel)
          return true
        }
        if (navBus) {
          cleanups.push(navBus.subscribe(PANEL_ID, entry => applyNavEntry(entry, true)))
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) applyNavEntry(pendingNav, false)
        }

        ctx.effect(() => ctx.inputTriggers.registerSource({
          trigger: '@', name: ROLE_REF_SOURCE, showGroupTitle: false, order: 1001,
          candidates: async () => [],
          onPick: () => undefined,
          codec: {
            clipboardText: ref => serializeRoleRef(ref, store.get().roles),
            serialize: ref => Promise.resolve(serializeRoleRef(ref, store.get().roles)),
          },
        }), 'roles: reference codec source')

        const { IconUserOutlineRegular: RoleRefIcon } = require('@deepseek-ai/dsh-client-ui-primitives')
        ctx.slots.inject('conversation.input.reference.icon', () => ctx.slots.register({
          name: 'conversation.input.reference.icon', key: ROLE_REF_SOURCE,
        }, function DraftRoleReferenceIcon({ size, className }) {
          return RoleRefIcon ? h(RoleRefIcon, { size, className, 'aria-hidden': true }) : null
        }))

        ctx.effect(() => ctx.uiConversation.userText.register(roleSentRule), 'roles: userText rule')
        function SentRoleReference({ node, interactive }) {
          useLocale()
          const { roles } = useRoles()
          const roleId = node?.data?.id
          const liveRole = roles?.find(r => r.id === roleId)
          const name = liveRole?.name || node?.data?.name || roleId || ''
          return h(ReferenceChip, {
            label: roleChipLabel(node.data, roles),
            title: name ? t('sentRoleTitle', { name }) : t('tvOpen'),
            onActivate: interactive === false || !roleId ? undefined : () => openManager(roleId),
          })
        }
        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node', key: 'role', priority: 100,
        }, SentRoleReference))

        const bus = hashMenuBus()
        if (bus) {
          ctx.effect(() => bus.registerHost(HASH_HOST_ID), 'roles: hash menu host')
          ctx.effect(() => bus.register({
            id: 'roles',
            order: 10,
            title: () => t('hashTitle'),
            onOpen() {
              if (store.get().status === 'error') store.reload()
            },
            subscribe(_sessionId, listener) {
              const offStore = store.subscribe(listener)
              const offLocale = ctx.locale.subscribe(listener)
              return () => { offStore(); offLocale() }
            },
            getItems(_sessionId, query) {
              return matchRoles(store.get().roles, query).map(role => ({
                key: `role:${role.id}`,
                prefix: role.icon || '#',
                name: role.name,
                desc: role.description || role.id,
                raw: role,
              }))
            },
            pick(role, { sessionId, span, inputActions }) {
              const ref = buildRoleRef(role)
              const label = `#${roleLabel(role)}`
              const serialized = serializeRoleRef(ref, store.get().roles)
              const reference = { source: ROLE_REF_SOURCE, ref, label, clipboardText: serialized }
              const actx = ctx.sessions.scope(sessionId)
              const ok = actx?.bail(actx, 'slash/input-insert-reference', { reference, span }) === true
              if (!ok) inputActions.insertText(`${serialized} `, span)
            },
          }), 'roles: hash menu source')
        }

        function HashMenuBody({ sessionId, useInput, inputActions, bus: activeBus, busRev }) {
          const localeSnap = useLocale()
          const listId = React.useId()
          const draftRev = useInput(s => s.draftRev)
          const phase = useInput(s => s.phase)
          const anchorRef = React.useRef(null)
          const cardRef = React.useRef(null)
          const frameRef = React.useRef(0)
          const [hit, setHit] = React.useState(null)
          const openRef = React.useRef(false)
          openRef.current = hit !== null
          const [index, setIndex] = React.useState(0)
          const [sourceTick, setSourceTick] = React.useState(0)
          const dismissed = React.useRef(null)

          const card = React.useCallback(() => {
            if (cardRef.current?.isConnected) return cardRef.current
            const next = anchorRef.current?.closest('[data-composer-card]') ?? null
            cardRef.current = next
            return next
          }, [])
          React.useLayoutEffect(() => {
            cardRef.current = anchorRef.current?.closest('[data-composer-card]') ?? null
          }, [])
          const recompute = React.useCallback(() => {
            frameRef.current = 0
            if (phase !== 'plain' && phase !== 'claimed') { setHit(null); return }
            const found = detectHash(card())
            if (!found) { dismissed.current = null; setHit(null); return }
            if (dismissed.current === found.query) { setHit(null); return }
            setHit(prev => prev && prev.query === found.query && prev.length === found.length ? prev : found)
          }, [phase, card])
          const scheduleRecompute = React.useCallback(() => {
            if (frameRef.current) return
            frameRef.current = requestAnimationFrame(recompute)
          }, [recompute])
          React.useEffect(() => {
            scheduleRecompute()
          }, [scheduleRecompute, draftRev])
          React.useEffect(() => {
            const onSelectionChange = () => {
              if (!openRef.current) {
                const c = card()
                const active = typeof document !== 'undefined' ? document.activeElement : null
                if (!c || !active || !c.contains(active)) return
              }
              scheduleRecompute()
            }
            document.addEventListener('selectionchange', onSelectionChange)
            return () => {
              document.removeEventListener('selectionchange', onSelectionChange)
              if (frameRef.current) { cancelAnimationFrame(frameRef.current); frameRef.current = 0 }
            }
          }, [card, scheduleRecompute])

          const open = hit !== null
          const sources = React.useMemo(() => activeBus.listSources(), [activeBus, busRev])
          React.useEffect(() => {
            if (!open) return undefined
            const bump = () => setSourceTick(n => n + 1)
            const offs = sources.map(src => {
              src.onOpen?.(sessionId)
              return src.subscribe?.(sessionId, bump)
            }).filter(Boolean)
            return () => { for (const off of offs) off() }
          }, [open, sources, sessionId])

          const { sections, flat } = React.useMemo(() => {
            if (!open) return { sections: [], flat: [] }
            const nextSections = []
            const nextFlat = []
            for (const source of sources) {
              const items = source.getItems(sessionId, hit.query)
              if (!items.length) continue
              const mapped = items.map(item => {
                const entry = { source, item, flatIndex: nextFlat.length }
                nextFlat.push(entry)
                return entry
              })
              nextSections.push({ id: source.id, title: source.title(), items: mapped })
            }
            return { sections: nextSections, flat: nextFlat }
          }, [open, sources, sessionId, hit, sourceTick, localeSnap])

          React.useEffect(() => { setIndex(0) }, [hit?.query])
          const visible = open && flat.length > 0
          const activeIndex = visible ? Math.min(index, flat.length - 1) : 0

          const pick = React.useCallback(entry => {
            if (!hit || !entry) return
            const caret = inputActions.captureInsertion()
            const span = { start: caret.end - hit.length, end: caret.end, draftRev: caret.draftRev }
            entry.source.pick(entry.item.raw, { sessionId, span, inputActions })
            setHit(null)
          }, [hit, inputActions, sessionId])

          const dismiss = React.useCallback(() => {
            if (hit) dismissed.current = hit.query
            setHit(null)
          }, [hit])

          React.useEffect(() => {
            if (!visible) return undefined
            const hasModalDialog = () => typeof document !== 'undefined' && Boolean(document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup]'))
            if (hasModalDialog()) { dismiss(); return undefined }
            const onKey = ev => {
              if (ev.defaultPrevented || ev.isComposing || ev.keyCode === 229) return
              if (hasModalDialog()) { dismiss(); return }
              if (ev.key === 'Escape') {
                dismiss()
                ev.preventDefault()
                ev.stopPropagation()
                ev.stopImmediatePropagation()
                return
              }
              const c = card()
              const target = ev.target
              if (!c || !(target instanceof Node) || !c.contains(target)) return
              const inEditable = target instanceof HTMLElement
                && (target.isContentEditable || Boolean(target.closest('input, textarea, [contenteditable="true"], .ProseMirror')))
              if (!inEditable) return
              if (target.closest('[data-composer-composing]')) return
              let handled = true
              if (ev.key === 'ArrowDown') setIndex(i => (i + 1) % flat.length)
              else if (ev.key === 'ArrowUp') setIndex(i => (i - 1 + flat.length) % flat.length)
              else if (ev.key === 'Tab' && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
                if (ev.shiftKey) dismiss()
                else if (!ev.repeat) pick(flat[Math.min(index, flat.length - 1)])
              } else if (ev.key === 'Enter' && !ev.shiftKey && !ev.altKey && !ev.getModifierState?.('AltGraph') && !(ev.ctrlKey && ev.metaKey)) {
                if (!ev.repeat) pick(flat[Math.min(index, flat.length - 1)])
              } else handled = false
              if (handled) { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation() }
            }
            const onDown = ev => {
              const c = card()
              if (!(ev.target instanceof Node) || c?.contains(ev.target)) return
              dismiss()
            }
            window.addEventListener('keydown', onKey, true)
            document.addEventListener('pointerdown', onDown, true)
            return () => {
              window.removeEventListener('keydown', onKey, true)
              document.removeEventListener('pointerdown', onDown, true)
            }
          }, [visible, flat, index, pick, dismiss])

          React.useEffect(() => {
            if (visible) document.getElementById(`${listId}-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
          }, [visible, activeIndex, listId])

          return h(React.Fragment, null,
            h('span', { ref: anchorRef, className: 'mh-anchor' }),
            visible ? h('div', { className: 'mh-menu', role: 'listbox', 'aria-label': t('hashAria'), 'aria-activedescendant': `${listId}-opt-${activeIndex}` },
              sections.map(sec => h(React.Fragment, { key: sec.id },
                h('div', { className: 'mh-title', role: 'presentation' }, sec.title),
                sec.items.map(entry => {
                  const it = entry.item
                  const i = entry.flatIndex
                  return h('button', {
                    key: it.key, id: `${listId}-opt-${i}`, type: 'button', role: 'option',
                    className: 'mh-item', 'aria-selected': i === activeIndex,
                    onMouseDown: ev => { ev.preventDefault(); pick(entry) },
                    onMouseMove: i === activeIndex ? undefined : () => setIndex(i),
                  },
                  h('span', { className: 'mh-hash', 'aria-hidden': true }, it.prefix ?? '#'),
                  h('span', { className: 'mh-name', title: it.name }, it.name),
                  it.meta || it.fast ? h('span', { className: 'mh-meta' },
                    it.meta ? h('span', null, it.meta) : null,
                    it.fast ? h('span', { className: 'mh-bolt', role: 'img', 'aria-label': t('fast') }, h(Bolt)) : null) : null,
                  it.desc ? h('span', { className: 'mh-desc', title: it.desc }, it.desc) : null)
                })))) : null)
        }

        function HashMenu(props) {
          const activeBus = hashMenuBus()
          const busRev = React.useSyncExternalStore(
            fn => activeBus ? activeBus.subscribe(fn) : () => {},
            () => activeBus ? activeBus.getSnapshot() : 0)
          if (!activeBus || !activeBus.isActiveHost(HASH_HOST_ID)) return null
          return h(HashMenuBody, { ...props, bus: activeBus, busRev })
        }

        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay', id: 'roles-hash-menu', order: 1001,
          label: () => t('hashTitle'),
          inject: sessionId => ({ sessionId }),
        }, HashMenu))

        function RoleOption({ sessionId, useSession, locked, dismiss, reportFailure }) {
          useLocale()
          const isChild = useSession(snapshot => snapshot.subagent !== null)
          const { roles, sessions } = useRoles()
          const [open, setOpen] = React.useState(false)
          const [pending, setPending] = React.useState(null)
          if (isChild) return null
          const currentId = sessions[sessionId] ?? null
          const current = roles.find(r => r.id === currentId)
          const select = async roleId => {
            if (roleId === currentId) { setOpen(false); return }
            setPending(roleId ?? '')
            try {
              await op({ action: 'select', sessionId, roleId })
              setOpen(false)
            } catch (error) {
              reportFailure(t('switchFailed', { message: error.message }))
            } finally {
              setPending(null)
            }
          }
          const busy = locked || pending !== null
          return h(React.Fragment, null,
            h('button', {
              type: 'button', role: 'menuitem', className: 'rl-cell', 'aria-expanded': open,
              onClick: () => setOpen(!open),
            },
            h('span', { className: 'rl-cell-label' }, t('role')),
            h('span', { className: 'rl-cell-value' }, current ? roleLabel(current) : t('none')),
            h('span', { className: 'rl-chev', 'data-open': open ? 'true' : 'false' }, h(IconChevronRightOutlineRegular, { size: 12 }))),
            open ? h('div', { className: 'rl-list', role: 'group', 'aria-label': t('role') },
              h('button', {
                type: 'button', role: 'menuitemradio', 'aria-checked': currentId === null, className: 'rl-cell',
                disabled: busy, title: t('noneHint'), onClick: () => select(null),
              },
              h('span', { className: 'rl-opt-icon' }),
              h('span', { className: 'rl-opt-name' }, t('none')),
              currentId === null ? h('span', { className: 'rl-check' }, h(IconCheckOutlineRegular, { size: 14 })) : null),
              roles.map(role => h('button', {
                key: role.id, type: 'button', role: 'menuitemradio', 'aria-checked': role.id === currentId, className: 'rl-cell',
                disabled: busy, title: role.description || role.name, onClick: () => select(role.id),
              },
              h('span', { className: 'rl-opt-icon' }, role.icon),
              h('span', { className: 'rl-opt-name', title: role.name }, role.name),
              role.id === currentId ? h('span', { className: 'rl-check' }, h(IconCheckOutlineRegular, { size: 14 })) : null)),
              h('button', {
                type: 'button', role: 'menuitem', className: 'rl-cell rl-manage',
                onClick: () => { dismiss(); openManager(currentId) },
              },
              h('span', { className: 'rl-opt-icon' }),
              h('span', { className: 'rl-opt-name' }, t('manage')))) : null)
        }

        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
          name: 'conversation.input.model.options',
          id: 'roles',
          order: 50,
          label: () => t('role'),
          locale: NS,
        }, RoleOption))

        const focusComposer = sessionId => {
          try { ctx.get?.('conversation')?.input?.for(ctx.sessions.scope(sessionId))?.focus() } catch {}
        }

        function RoleChip({ sessionId }) {
          useLocale()
          const { roles, sessions } = useRoles()
          const [open, setOpen] = React.useState(false)
          const [pending, setPending] = React.useState(null)
          const [failure, setFailure] = React.useState(null)
          const chipRef = React.useRef(null)
          const currentId = sessions[sessionId] ?? null
          const role = roles.find(r => r.id === currentId)
          const close = React.useCallback(refocus => {
            setOpen(false)
            setFailure(null)
            if (refocus) chipRef.current?.focus({ preventScroll: true })
          }, [])
          if (!role) return null
          const select = async roleId => {
            if (roleId === currentId) { close(true); return }
            setPending(roleId ?? '')
            setFailure(null)
            try {
              await op({ action: 'select', sessionId, roleId })
              setOpen(false)
              if (roleId === null) focusComposer(sessionId)
              else chipRef.current?.focus({ preventScroll: true })
            } catch (error) {
              setFailure(t('switchFailed', { message: error.message }))
            } finally {
              setPending(null)
            }
          }
          const busy = pending !== null
          const CLEAR_ID = '__roles_clear__'
          const MANAGE_ID = '__roles_manage__'
          const items = roles.map(r => ({
            id: r.id,
            label: r.name,
            icon: r.icon ? h('span', { className: 'rl-opt-icon' }, r.icon) : undefined,
            disabled: busy,
          }))
          const footer = [
            { id: CLEAR_ID, label: t('clearRole'), disabled: busy },
            { id: MANAGE_ID, label: t('manage') },
          ]
          const title = t('chipTitle', { name: role.name })
          const trigger = h('button', {
            ref: chipRef,
            type: 'button',
            className: 'rl-chip',
            title: Tooltip ? undefined : title,
            'aria-label': title,
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            onClick: () => (open ? close(false) : setOpen(true)),
          },
          role.icon ? h('span', { className: 'rl-chip-ico', 'aria-hidden': true }, role.icon) : null,
          h('b', null, role.name))
          const anchor = Tooltip
            ? h(Tooltip, { label: title, side: 'top', delayMs: 400, disabled: open, portal: true }, trigger)
            : trigger
          return h(Menu, {
            open,
            anchor,
            className: 'rl-chip-wrap',
            items,
            footer,
            selectedId: currentId ?? undefined,
            side: 'top',
            align: 'start',
            portal: true,
            autoFocus: true,
            maxVisibleRows: 10,
            onClose: () => close(false),
            onSelect: id => {
              if (id === MANAGE_ID) { close(false); openManager(currentId); return }
              if (id === CLEAR_ID) { void select(null); return }
              void select(id)
            },
          }, failure ? h('p', { className: 'rl-pop-err', role: 'alert' }, failure) : null)
        }

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'roles.chip',
          order: 90,
          locale: NS,
        }, RoleChip))

        let PageComp = null
        let pagePromise = null
        const pageListeners = new Set()
        const initPage = mod => {
          if (!PageComp) {
            const built = mod.createRolesPage({ ctx, t, useLocale, store, useRoles, op, nav, navStore })
            PageComp = built.RolesPage
            if (typeof built.dispose === 'function') cleanups.push(built.dispose)
          }
          return PageComp
        }
        const loadPage = () => {
          if (PageComp) return Promise.resolve(PageComp)
          if (!pagePromise) {
            pagePromise = Promise.resolve().then(() => require.async('./client.page.js')).then(mod => {
              const comp = initPage(mod)
              pageListeners.forEach(fn => fn())
              return comp
            }).catch(err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise
        }
        function RolesPageLoader(props) {
          useLocale()
          const [Comp, setComp] = React.useState(() => PageComp)
          const [failed, setFailed] = React.useState(false)
          const [attempt, setAttempt] = React.useState(0)
          React.useEffect(() => {
            if (PageComp) { setComp(() => PageComp); return undefined }
            let alive = true
            const onReady = () => { if (alive && PageComp) setComp(() => PageComp) }
            pageListeners.add(onReady)
            loadPage().then(c => { if (alive) setComp(() => c) }, () => { if (alive) setFailed(true) })
            return () => { alive = false; pageListeners.delete(onReady) }
          }, [attempt])
          if (Comp) return h(Comp, props)
          return h('div', { style: { padding: 28, color: 'var(--dsw-alias-label-tertiary)', fontSize: 13 } },
            failed ? h(React.Fragment, null, t('errLoad'), ' ',
              h(Button, { size: 'sm', variant: 'outline', onClick: () => { setFailed(false); setAttempt(attempt + 1) } }, t('retryPage'))) : t('loading'))
        }
        function LazyRolesPage(props) {
          if (!PageComp && typeof require.syncChunk === 'function') {
            try { PageComp = initPage(require.syncChunk('./client.page.js')) } catch {}
          }
          if (PageComp) return typeof require.syncChunk === 'function' ? PageComp(props) : h(PageComp, props)
          return h(RolesPageLoader, props)
        }

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, LazyRolesPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 40, locale: NS, label: () => t('panel'),
        }, IconRoles))

        function ConfigLink() {
          useLocale()
          return h('div', { className: 'rlc' },
            h('p', null, t('configHint')),
            h(Button, { size: 'sm', variant: 'outline', onClick: () => openManager() }, t('openManager')))
        }

        const buildDiffLabels = () => ({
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

        const actionLabels = {
          list: 'tvList', get: 'tvGet', catalog: 'tvCatalog', preview: 'tabPreview', create: 'create',
          update: 'tvUpdate', duplicate: 'duplicate', delete: 'delete', move: 'tvMove', select: 'tvSelect',
          reset: 'reset', restore_builtins: 'tvRestore',
        }
        function RolesToolRow({ phase, block, inspect, useDisclosure }) {
          useLocale()
          const { expanded, toggle } = useDisclosure()
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try {
            const parsed = JSON.parse(call?.argsRaw ?? '{}')
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
          } catch {}
          const text = settled && Array.isArray(block.content)
            ? block.content.filter(item => item.type === 'text').map(item => item.text).join('\n') : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const action = typeof args.action === 'string' ? args.action : block?.args?.text?.('action') ?? ''
          const state = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block.error?.code === 'interrupted' ? 'stopped'
                : block.isError ? 'error' : 'ok'
          const running = state === 'preparing' || state === 'running'
          let label = Object.hasOwn(actionLabels, action) ? t(actionLabels[action]) : action
          let detail = ''
          if (state === 'stopped') detail = t('tvStopped')
          else if (state === 'error') detail = text.split('\n')[0] || ''
          else if (action === 'select' && (payload ? payload.roleId === null : args.roleId == null)) {
            label = t(state === 'ok' ? 'tvCleared' : 'tvClear')
          } else if (action === 'restore_builtins' && Array.isArray(payload?.restored)) {
            detail = Array.isArray(payload.restoredNames) && payload.restoredNames.length ? payload.restoredNames.join(' · ') : t('tvCount', { n: payload.restored.length })
          } else if (action === 'catalog' && Array.isArray(payload?.skills)) {
            detail = t('skillsCount', { n: payload.skills.length })
          } else {
            const currentName = running && args.roleId ? store.get().roles.find(role => role.id === args.roleId)?.name : null
            const target = payload?.roleName || payload?.role?.name || args.role?.name || currentName || args.roleId || payload?.roleId
            if (typeof target === 'string' && target) detail = target
            else if (Array.isArray(payload?.roles)) detail = t('tvCount', { n: payload.roles.length })
            if (action === 'duplicate' && payload?.sourceRoleName) detail = `${payload.sourceRoleName} → ${detail}`
            if (action === 'move' && payload?.position) detail += ` → ${t('tvPosition', { n: payload.position })}`
          }
          const summary = state === 'error' || state === 'stopped' ? detail : [label, detail].filter(Boolean).join(' · ')
          const diffs = state === 'ok' && Array.isArray(payload?.diffs) && payload.diffs.length > 0 ? payload.diffs : null
          const totals = React.useMemo(() => {
            if (!diffs) return null
            const tot = diffTotals(diffs)
            return { added: tot?.added ?? tot?.additions ?? 0, removed: tot?.removed ?? tot?.deletions ?? 0 }
          }, [diffs])
          const changeNotes = React.useMemo(() => {
            const ch = payload?.changes
            if (!ch || typeof ch !== 'object') return []
            const out = []
            if (Array.isArray(ch.name)) out.push(`${t('fieldName')}: ${ch.name[0]} → ${ch.name[1]}`)
            if (Array.isArray(ch.icon)) out.push(`${t('fieldIcon')}: ${ch.icon[0] || '—'} → ${ch.icon[1] || '—'}`)
            if (ch.localSkills) {
              const parts = [
                ...(ch.localSkills.added ?? []).map(n => `+${n}`),
                ...(ch.localSkills.removed ?? []).map(n => `-${n}`),
              ]
              if (parts.length) out.push(`${t('fieldLocalSkills')}: ${parts.join(', ')}`)
            }
            return out
          }, [payload])
          const targetRoleId = action === 'delete' && state === 'ok' ? null
            : [payload?.roleId, payload?.role?.id, args.roleId].find(id => typeof id === 'string' && id)
          const inputText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outputText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = state !== 'preparing' && Boolean(diffs || changeNotes.length || inputText || outputText)
          const open = expanded && expandable
          return h('div', { className: 'rl-tv', 'data-inspect-scope': '', 'data-tool': 'roles', 'data-state': state },
            h(DisclosureRow, {
              rowClassName: 'rl-tv-row',
              icon: h(IconUsersOutlineRegular, { size: 14 }),
              title: t('panel'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: state === 'preparing' || (!summary && !totals) ? null : h(React.Fragment, null,
                summary ? h(React.Fragment, null,
                  h('span', { className: 'rl-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                  h('span', { className: `rl-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}`, title: summary },
                    h(TextShimmer, null, summary))) : null,
                totals ? h(TextShimmer, { className: 'rl-tv-stat' },
                  h('span', { className: 'rl-tv-add' }, `+${totals.added}`), ' ',
                  h('span', { className: 'rl-tv-rem' }, `-${totals.removed}`)) : null),
            },
            open ? h('div', { className: 'rl-tv-body' },
              targetRoleId ? h('div', { className: 'rl-tv-actions' },
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: e => {
                    e?.stopPropagation?.()
                    openManager(targetRoleId)
                  },
                }, t('tvOpen'))) : null,
              changeNotes.length > 0 ? h('div', { className: 'rl-tv-notes' }, changeNotes.map((line, i) => h('span', { key: i, className: 'rl-tv-note' }, line))) : null,
              diffs
                ? h(DiffBlock, { diffs, labels: buildDiffLabels(), maxLines: 12, className: 'rl-tv-diff' })
                : h('div', { className: 'rl-tv-io' },
                  inputText ? h('div', { className: 'rl-tv-io-sec' },
                    h('span', { className: 'rl-tv-io-label' }, t('tvInput')),
                    h('span', { className: 'rl-tv-io-text' }, inputText)) : null,
                  inputText && outputText ? h('span', { className: 'rl-tv-io-div', 'aria-hidden': true }) : null,
                  outputText ? h('div', { className: 'rl-tv-io-sec' },
                    h('span', { className: 'rl-tv-io-label' }, t('tvOutput')),
                    h('span', { className: 'rl-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null),
              inspect ? h(InspectButton, { label: t('tvInspect'), onClick: inspect }) : null) : null))
        }

        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview', key: 'roles', locale: NS, priority: -10,
        }, RolesToolRow))

        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: KEY,
          locale: NS,
        }, ConfigLink))
      },
      _internal: { parseRoleRef, serializeRoleRef, roleSentRule, roleChipLabel, matchRoles },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.rl-cell{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:auto;min-width:100%;height:34px;padding:0 8px;border:none;border-radius:var(--dsw-radius-md,10px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.rl-cell:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px;background:var(--dsw-alias-interactive-bg-hover)}
@media (hover:hover){.rl-cell:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.rl-cell:disabled{opacity:.5;cursor:default}
.rl-cell-label{flex:0 0 auto;white-space:nowrap}
.rl-cell-value{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;color:var(--dsw-alias-label-tertiary)}
.rl-chev{flex:0 0 auto;color:var(--dsw-alias-menu-icon,var(--dsw-alias-label-tertiary));transition:transform 120ms ease}
.rl-chev[data-open=true]{transform:rotate(90deg)}
.rl-list{display:flex;flex-direction:column;max-height:240px;overflow-y:auto;overscroll-behavior:contain;margin:0 0 2px 0;padding-left:8px}
.rl-opt-icon{flex:0 0 18px;text-align:center}
.rl-opt-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rl-check{flex:0 0 auto;color:var(--dsw-alias-label-primary)}
.rl-manage{color:var(--dsw-alias-label-secondary)}
.rl-chip-wrap{position:relative;display:inline-flex;min-width:0}
.rl-chip{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:200px;overflow:hidden;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
@media (hover:hover){.rl-chip:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary)}}
.rl-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.rl-chip b{min-width:0;font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:768px){.rl-chip{max-width:88px;padding:0 6px}.rl-chip:has(.rl-chip-ico){width:28px;padding:0;justify-content:center}.rl-chip-ico+b{display:none}}
@container (max-width:460px){.rl-chip{max-width:88px;padding:0 6px}.rl-chip:has(.rl-chip-ico){width:28px;padding:0;justify-content:center}.rl-chip-ico+b{display:none}}
.rl-pop-err{margin:4px 8px;font-size:12px;line-height:16px;color:var(--dsw-alias-state-error-primary)}
.mh-anchor{display:none}
.mh-menu{position:absolute;left:0;right:0;bottom:calc(100% + 4px);z-index:85;box-sizing:border-box;display:flex;flex-direction:column;max-height:min(320px,45dvh);overflow-y:auto;overscroll-behavior:contain;padding:4px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-specific-menu);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1)}
body[data-ds-dark-theme] .mh-menu{--dsw-elevation-stroke-color:var(--dsw-alias-border-l3)}
@media (max-width:768px),(pointer:coarse){.mh-menu{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}
.mh-title{padding:5px 8px 2px;font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary)}
.mh-title:not(:first-child){margin-top:4px;padding-top:7px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mh-item{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.mh-item[aria-selected=true]{background:var(--dsw-alias-interactive-bg-hover)}
.mh-item:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.mh-hash{flex:none;width:18px;text-align:center;color:var(--dsw-alias-menu-icon)}
.mh-name{flex:none;min-width:0;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.mh-meta{flex:none;display:inline-flex;align-items:center;gap:4px;font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.mh-bolt{display:inline-flex;color:var(--dsw-alias-state-warn-primary)}
.mh-desc{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
[data-composer-card] span[title^="#"]>span[aria-hidden="true"]{display:none}
.rlc{display:flex;flex-direction:column;align-items:flex-start;gap:10px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.rlc p{margin:0}


.rl-tv{display:flex;flex-direction:column}
.rl-tv-row{min-width:0}
.rl-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.rl-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.rl-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.rl-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.rl-tv-body{display:flex;flex-direction:column;min-width:0}
.rl-tv-stat{flex:none;margin-left:8px;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.rl-tv-add{color:var(--dsw-alias-state-success-primary)}
.rl-tv-rem{color:var(--dsw-alias-state-error-primary)}
.rl-tv-notes{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 2px 4px}
.rl-tv-note{padding:2px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-tile-fill);font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary)}
.rl-tv-diff{margin:4px 0 4px 4px}
.rl-tv-actions{display:flex;align-items:center;gap:6px;margin:4px 0 2px 4px}
.rl-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.rl-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.rl-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.rl-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.rl-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.rl-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.rl-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.rl-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
@media (max-width:768px){.mh-menu{max-height:min(280px,42dvh)}.mh-name{max-width:62%}}
@media (pointer:coarse){.rl-cell{min-height:40px}.rl-chip{min-height:32px}.rl-chip:has(.rl-chip-ico){width:auto;min-width:32px}.mh-item{min-height:40px}}
@media (prefers-reduced-motion:reduce){.rl-chev,.rl-chip{transition:none}}
` },
    },
  }),
})
