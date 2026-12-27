window.__ModuleLoader__.load({
  id: 'dsh-image-gen',
  factory(require) {
    const React = require('react')
    const {
      Button,
      DisclosureRow,
      FileTypeIcon,
      IconBrowseOutlineRegular,
      IconCheckOutlineRegular,
      IconChevronDownOutlineRegular,
      IconCopyOutlineRegular,
      IconRefreshOutlineRegular,
      InspectButton,
      Menu,
      SettingsValueField,
      Switch,
      TextShimmer,
      Tooltip,
      writeClipboard,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    async function copyToClipboard(text) {
      if (typeof writeClipboard === 'function') {
        try { return (await writeClipboard(text)) !== false } catch {}
      }
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text)
          return true
        } catch {}
      }
      if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
      const active = document.activeElement
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      try {
        document.body.appendChild(area)
        area.select()
        return Boolean(document.execCommand('copy'))
      } catch {
        return false
      } finally {
        area.remove()
        if (typeof HTMLElement !== 'undefined' && active instanceof HTMLElement) active.focus({ preventScroll: true })
      }
    }
    const NS = 'image-gen'
    const TURN_DATA_KEY = 'image-gen-created'
    const IMAGE_TOOLS = new Set(['openai_image', 'grok_image'])
    const SEP = '\u0000'

    const en = {
      rowOpenai: 'OpenAI image',
      rowGrok: 'Grok image',
      imageCount: '{n} images',
      imageSingle: '1 image',
      stopped: 'Stopped',
      inspect: 'Inspect',
      output: 'OUT',
      originalPrompt: 'Original prompt',
      locateImage: 'Show image',
      manualCopy: 'Couldn’t copy. Select and copy the path below.',
      revisedPrompt: 'Prompt used',
      openFile: 'Open image file',
      copyPath: 'Copy path',
      copiedPath: 'Copied',
      generatedHeading: 'Generated images',
      title: 'Image generation',
      hint: 'Choose a Responses model for each image tool and where to save the images.',
      storage: 'Image files',
      openaiTitle: 'OpenAI image',
      grokTitle: 'Grok image',
      enabled: 'Enabled',
      model: 'Model',
      loading: 'Loading models…',
      loadFailed: 'Could not load the model list.',
      retry: 'Retry',
      outputDir: 'Output directory',
      outputDirHint: 'Relative to the session working directory, or absolute.',
      none: 'Not set',
      unavailable: '(unavailable)',
      ready: 'Ready',
      notReady: 'Not available to the model yet. Check the selected model and its provider.',
      notReadyNoModel: 'Not available yet: pick a model above.',
      notReadyRoute: 'Not available yet: the selected model or its provider API key could not be found.',
      noResponses: 'Add a model on an OpenAI-Responses provider first.',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved. Takes effect on the next message.',
      saveFailed: 'Save failed: ',
    }
    const zh = {
      rowOpenai: 'OpenAI 画图',
      rowGrok: 'Grok 画图',
      imageCount: '{n} 张图片',
      imageSingle: '1 张图片',
      stopped: '已中止',
      inspect: '查看',
      output: '输出',
      originalPrompt: '原始提示词',
      locateImage: '定位成品',
      manualCopy: '复制失败，请选择下方路径手动复制。',
      revisedPrompt: '实际提示词',
      openFile: '打开图片文件',
      copyPath: '复制路径',
      copiedPath: '已复制',
      generatedHeading: '生成的图片',
      title: '画图',
      hint: '为每个画图工具选择 Responses 模型，并设置图片保存位置。',
      storage: '图片文件',
      openaiTitle: 'OpenAI 画图',
      grokTitle: 'Grok 画图',
      enabled: '启用',
      model: '模型',
      loading: '正在加载模型…',
      loadFailed: '无法加载模型列表。',
      retry: '重试',
      outputDir: '输出目录',
      outputDirHint: '相对会话工作目录，或绝对路径。',
      none: '未设置',
      unavailable: '（不可用）',
      ready: '可用',
      notReady: '暂未提供给模型，请检查所选模型及其供应商。',
      notReadyNoModel: '暂不可用：请在上方选择模型。',
      notReadyRoute: '暂不可用：找不到所选模型或其供应商的 API Key。',
      noResponses: '请先在 OpenAI-Responses 供应商中添加模型。',
      save: '保存',
      saving: '保存中…',
      saved: '已保存，下一条消息生效。',
      saveFailed: '保存失败：',
    }


    async function getJson(path, init) {
      const r = await fetch(path, { ...init, headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}) } })
      let data = null
      try { data = await r.json() } catch {}
      if (!r.ok) throw new Error(data?.message ?? `HTTP ${r.status}`)
      return data
    }

    // external: dsh child-slot declarations have a single owner, so mirror tool.call.images into a private slot
    function mirrorSlot(ctx, source, target) {
      ctx.slots.inject(target, () => {
        let disposers = []
        const sync = () => {
          for (const dispose of disposers) dispose()
          disposers = []
          for (const entry of ctx.slots.entries(source)) {
            disposers.push(ctx.slots.register({
              ...entry,
              ...entry.options,
              name: target,
            }, entry.component))
          }
        }
        const off = ctx.on('slots/changed', name => { if (name === source) sync() })
        sync()
        return () => {
          off()
          for (const dispose of disposers) dispose()
        }
      })
    }

    const KINDS = ['openai', 'grok']
    const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v)
    const imageTopic = prompt => {
      if (typeof prompt !== 'string') return ''
      const subject = prompt.match(/^\s*(?:主题|主体|subject|topic)\s*[:：]\s*([^\n]+)/im)?.[1] ?? prompt
      const text = subject.trim()
        .replace(/^(?:(?:please\s+)?(?:draw|generate|create|render)\s+(?:(?:an?\s+)?(?:image|photo|picture|illustration)\s+of\s+)?|(?:请)?(?:画|绘制|生成)(?:一[张幅个])?[:：]?)\s*/i, '')
        .replace(/\s+/g, ' ').trim()
      const phrase = text.split(/[。；;!?！？]|\.\s/, 1)[0] || text
      const chars = Array.from(phrase)
      return chars.length > 48 ? chars.slice(0, 48).join('').trimEnd() + '…' : phrase
    }
    const firstLine = text => {
      if (typeof text !== 'string') return ''
      const index = text.indexOf('\n')
      return index === -1 ? text : text.slice(0, index)
    }
    const slash = value => typeof value === 'string' ? value.replace(/\\/g, '/').replace(/\/+$/, '') : ''
    const shortPath = (rawPath, rawCwd, rawHome) => {
      const path = slash(rawPath)
      const cwd = slash(rawCwd)
      const home = slash(rawHome)
      if (cwd && path.startsWith(`${cwd}/`)) return path.slice(cwd.length + 1)
      if (home && path.startsWith(`${home}/`)) return `~/${path.slice(home.length + 1)}`
      return path
    }
    const baseName = path => path.replace(/\\/g, '/').split('/').filter(Boolean).slice(-1)[0] || path
    const formatSize = bytes => {
      if (!Number.isFinite(bytes) || bytes <= 0) return ''
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }
    const formatDimensions = image => {
      const att = image.attachment
      const parts = []
      if (Number.isFinite(att?.width) && Number.isFinite(att?.height)) parts.push(`${att.width}×${att.height}`)
      const size = formatSize(att?.bytes ?? image.bytes)
      if (size) parts.push(size)
      return parts.join(' · ')
    }
    const resultText = block => {
      if (!block || !('kind' in block) || !Array.isArray(block.content)) return ''
      return block.content.filter(item => item.type === 'text').map(item => item.text).join('\n')
    }
    const parseMetaImages = meta => {
      if (!isRecord(meta) || !Array.isArray(meta.images)) return []
      return meta.images
        .filter(item => isRecord(item) && typeof item.path === 'string' && item.path !== '')
        .map(item => ({
          path: item.path,
          ...(isRecord(item.attachment) ? { attachment: item.attachment } : {}),
          ...(typeof item.revisedPrompt === 'string' && item.revisedPrompt !== '' ? { revisedPrompt: item.revisedPrompt } : {}),
          ...(typeof item.bytes === 'number' ? { bytes: item.bytes } : {}),
        }))
    }
    const parseImageBlock = (phase, block) => {
      const settled = phase === 'result' && block && 'kind' in block
      const call = settled ? block.call : block
      let args = {}
      try {
        const parsed = JSON.parse(call?.argsRaw ?? '{}')
        if (isRecord(parsed)) args = parsed
      } catch {}
      const prompt = typeof args.prompt === 'string' ? args.prompt
        : (typeof block?.meta?.prompt === 'string' ? block.meta.prompt : block?.args?.text?.('prompt') ?? '')
      const state = phase === 'preparing' ? 'preparing'
        : !settled ? 'running'
          : block.error?.code === 'interrupted' ? 'stopped'
            : block.isError ? 'error' : 'ok'
      const images = state === 'ok' ? parseMetaImages(block.meta) : []
      const model = state === 'ok' && typeof block.meta?.model === 'string' ? block.meta.model : ''
      return { state, prompt, images, model, text: settled ? resultText(block) : '' }
    }

    const imageGenTurnDefinition = {
      kind: TURN_DATA_KEY,
      match(event) {
        if (event.type === 'turn/start') return { id: String(event.data.turn), role: 'start' }
        if (event.type === 'tool/call') return { id: String(event.data.turn), role: 'update' }
        if (event.type === 'tool/result' && event.surfaceOp === 'append') {
          return { id: String(event.data.turn), role: 'update' }
        }
        return null
      },
      start(_context, match) {
        return { turn: match.event.data.turn, calls: new Map(), generated: [] }
      },
      update(context, match) {
        if (match.event.type === 'tool/call') {
          if (!IMAGE_TOOLS.has(match.event.data.name)) return context.state
          const calls = new Map(context.state.calls)
          calls.set(String(match.event.data.callId), {
            name: match.event.data.name,
            argsRaw: match.event.data.arguments,
          })
          return { ...context.state, calls }
        }
        if (match.event.type !== 'tool/result') return context.state
        const message = match.event.data.message
        if (message?.isError === true) return context.state
        const callId = String(message?.source?.callId ?? '')
        const call = context.state.calls.get(callId)
        if (!call) return context.state
        const images = parseMetaImages(match.event.data.meta).filter(image => isRecord(image.attachment))
        if (images.length === 0) return context.state
        const entry = { seq: match.event.seq, callId, toolName: call.name, images }
        return { ...context.state, generated: [...context.state.generated, entry] }
      },
      buildLocationData(context, scope, previous) {
        if (scope !== 'turn' || context.state === undefined) return null
        if (previous?.kind === 'turn'
          && previous.turn === context.state.turn
          && previous.key === TURN_DATA_KEY
          && previous.value?.generated === context.state.generated) return previous
        return {
          kind: 'turn',
          turn: context.state.turn,
          key: TURN_DATA_KEY,
          value: { generated: context.state.generated },
        }
      },
    }

    const selectTurnImages = owner => {
      const data = owner.turn?.data?.get?.(TURN_DATA_KEY)
      if (!data || !Array.isArray(data.generated) || data.generated.length === 0) return []
      const bound = owner.turn.end?.seq ?? owner.seq
      const out = []
      for (const entry of data.generated) {
        if (entry.seq <= bound) {
          for (const image of entry.images) out.push(image)
        }
      }
      return out
    }

    function normalize(s) {
      const out = { responsesProviders: Array.isArray(s?.responsesProviders) ? s.responsesProviders : [], status: s?.status ?? {}, outputDir: typeof s?.outputDir === 'string' ? s.outputDir : '' }
      for (const kind of KINDS) {
        const b = s?.[kind] ?? {}
        out[kind] = { enabled: b.enabled !== false, provider: typeof b.provider === 'string' ? b.provider : '', model: typeof b.model === 'string' ? b.model : '' }
      }
      return out
    }
    const pickDraft = s => ({ outputDir: s.outputDir, openai: s.openai, grok: s.grok })
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    const NOT_READY = { 'no model selected': 'notReadyNoModel', 'route or key missing': 'notReadyRoute' }
    const notReadyKey = status => NOT_READY[status] ?? 'notReady'

    return {
      inject: ['slots', 'locale', 'remote', 'remote:models', 'uiConversation'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'image-gen: dictionaries')
        const t = ctx.locale.bind(NS)

        const targets = new Map()
        const listeners = new Map()
        const subscribe = (keys, listener) => {
          for (const key of keys) {
            if (!listeners.has(key)) listeners.set(key, new Set())
            listeners.get(key).add(listener)
          }
          return () => {
            for (const key of keys) {
              const group = listeners.get(key)
              group?.delete(listener)
              if (!group?.size) listeners.delete(key)
            }
          }
        }
        const targetKey = (sessionId, image) => [sessionId, image.path, image.attachment?.attachmentId].join(SEP)
        function TailChip({ image, target, openFile }) {
          const ref = React.useRef(null)
          React.useLayoutEffect(() => {
            if (!target) return undefined
            const node = ref.current
            if (!node) return undefined
            targets.set(target, node)
            for (const notify of listeners.get(target) ?? []) notify()
            return () => {
              if (targets.get(target) !== node) return
              targets.delete(target)
              for (const notify of listeners.get(target) ?? []) notify()
            }
          }, [target])
          const label = `${t('openFile')}: ${image.path}`
          return h(Tooltip, { label, side: 'top', portal: true },
            h('button', {
              ref,
              type: 'button',
              className: 'ig-tail-chip',
              'aria-label': label,
              onClick: () => openFile(image.path),
            }, h(FileTypeIcon, { path: image.path, size: 12 }), h('span', null, baseName(image.path))))
        }

        function ImageRow({ toolName, phase, block, cwd, home, sessionId, openFile, loadImage, inspect, renderSlot, useDisclosure, useContextMenu }) {
          const { expanded, toggle } = useDisclosure()
          const { getTriggerProps } = useContextMenu()
          const parsed = parseImageBlock(phase, block)
          const title = toolName === 'grok_image' ? t('rowGrok') : t('rowOpenai')
          const running = parsed.state === 'preparing' || parsed.state === 'running'
          const attached = parsed.images.filter(image => isRecord(image.attachment))
          const gallery = attached.map(image => ({ attachment: image.attachment }))
          const hasBody = (!running && Boolean(parsed.prompt)) || parsed.images.length > 0 || (parsed.state === 'error' && parsed.text.length > 0)
          const keys = attached.map(image => targetKey(sessionId, image))
          const hasTail = () => keys.length > 0 && keys.every(key => targets.has(key))
          const inTail = React.useSyncExternalStore(listener => subscribe(keys, listener), hasTail)
          const open = expanded && hasBody
          const sawPending = React.useRef(parsed.state !== 'ok')
          const [copy, setCopy] = React.useState(null)
          const [promptOpen, setPromptOpen] = React.useState(false)
          const autoOpen = sawPending.current && parsed.state === 'ok' && parsed.images.length > 0
          React.useEffect(() => {
            if (!autoOpen) return
            sawPending.current = false
            if (!expanded && !hasTail()) toggle()
          }, [autoOpen])
          const copyPath = async path => {
            const ok = await copyToClipboard(path).catch(() => false)
            setCopy({ path, ok })
          }

          let summary = imageTopic(parsed.prompt)
          if (parsed.state === 'stopped') summary = t('stopped')
          else if (parsed.state === 'error' && parsed.text) summary = firstLine(parsed.text)
          const countLabel = parsed.state === 'ok' && parsed.images.length > 0
            ? (parsed.images.length === 1 ? t('imageSingle') : t('imageCount', { n: parsed.images.length }))
            : ''

          return h('div', { className: 'ig-card', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': parsed.state },
            h(DisclosureRow, {
              rowClassName: 'ig-tool-row',
              icon: h(IconBrowseOutlineRegular, { size: 14 }),
              title,
              running,
              open,
              expandable: hasBody,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: parsed.state === 'preparing' ? null : h(React.Fragment, null,
                summary ? h(React.Fragment, null,
                  h('span', { className: 'ig-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                  h('span', { className: `ig-summary${parsed.state === 'error' ? ' ig-err' : parsed.state === 'stopped' ? ' ig-stop' : ''}`, title: summary },
                    h(TextShimmer, null, summary))) : null,
                countLabel ? h(TextShimmer, { className: 'ig-suffix' }, summary ? `· ${countLabel}` : countLabel) : null,
                parsed.model ? h('span', { className: 'ig-suffix ig-model', title: parsed.model }, '· ', parsed.model) : null),
            },
            open ? h('div', { className: 'ig-body' },
              parsed.model ? h('div', { className: 'ig-revised' },
                h('span', { className: 'ig-revised-label' }, t('model')), parsed.model) : null,
              parsed.prompt ? h(DisclosureRow, {
                title: t('originalPrompt'),
                open: promptOpen,
                expandable: true,
                expandOnRowClick: true,
                onToggle: () => setPromptOpen(value => !value),
              }, promptOpen ? h('div', { className: 'ig-revised' }, parsed.prompt) : null) : null,
              parsed.images.length > 0 ? h('div', { className: 'ig-image-body' },
                !inTail && gallery.length > 0 && renderSlot && loadImage
                  ? renderSlot(`image-gen.${toolName}.images`, { images: gallery, loadImage, align: 'start' })
                  : null,
                h('div', { className: 'ig-meta-list' },
                  parsed.images.map((image, index) => {
                    const dims = formatDimensions(image)
                    const locate = inTail && image.attachment
                    const copied = copy?.path === image.path && copy.ok
                    const fileLabel = `${t(locate ? 'locateImage' : 'openFile')}: ${image.path}`
                    const fileLink = h('button', {
                      type: 'button',
                      className: 'ig-file-link',
                      title: Tooltip ? undefined : fileLabel,
                      'aria-label': fileLabel,
                      ...getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: image.path } })),
                      onClick: event => {
                        event.stopPropagation()
                        const target = locate && targets.get(targetKey(sessionId, image))
                        if (!target?.isConnected) return openFile(image.path)
                        target.scrollIntoView({ block: 'center', inline: 'nearest' })
                        target.focus({ preventScroll: true })
                      },
                    },
                    h(FileTypeIcon, { path: image.path, size: 14 }),
                    h('span', { className: 'ig-file-path', title: Tooltip ? undefined : image.path }, locate ? t('locateImage') : shortPath(image.path, cwd, home)),
                    dims ? h('span', { className: 'ig-file-size' }, dims) : null)
                    return h('div', { key: `${image.path}:${index}`, className: 'ig-meta-item' },
                      h('div', { className: 'ig-meta-line' },
                        Tooltip ? h(Tooltip, { label: fileLabel, side: 'top', portal: true }, fileLink) : fileLink,
                        h(Tooltip, { label: image.path, side: 'top', portal: true },
                          h(Button, {
                            variant: 'outline',
                            size: 'sm',
                            className: 'ig-copy',
                            icon: h(copied ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 12 }),
                            onClick: event => { event.stopPropagation(); void copyPath(image.path) },
                          }, copied ? t('copiedPath') : t('copyPath')))),
                      copy?.path === image.path && !copy.ok ? h('label', { className: 'ig-manual' },
                        h('span', { role: 'status' }, t('manualCopy')),
                        h('input', {
                          readOnly: true, value: image.path,
                          onFocus: event => event.currentTarget.select(),
                          onClick: event => { event.stopPropagation(); event.currentTarget.select() },
                        })) : null,
                      image.revisedPrompt ? h('div', { className: 'ig-revised' },
                        h('span', { className: 'ig-revised-label' }, t('revisedPrompt')),
                        image.revisedPrompt) : null)
                  }))) : null,
              parsed.state === 'error' && parsed.text ? h('div', { className: 'ig-io' },
                h('div', { className: 'ig-io-sec' },
                  h('span', { className: 'ig-io-label' }, t('output')),
                  h('span', { className: 'ig-io-text' }, parsed.text))) : null,
              inspect ? h(InspectButton, { label: t('inspect'), onClick: inspect }) : null) : null))
        }

        for (const key of ['openai_image', 'grok_image']) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key,
            locale: NS,
            priority: -10,
            children: { [`image-gen.${key}.images`]: { kind: 'single', scope: 'session' } },
          }, ImageRow))
          mirrorSlot(ctx, 'tool.call.images', `image-gen.${key}.images`)
        }

        if (ctx.uiConversation?.events?.register) {
          ctx.effect(() => ctx.uiConversation.events.register(imageGenTurnDefinition), 'image-gen: turn data')
          function ImageTurnTail({ sessionId, turn, seq, openFile, renderSlot, loadImage }) {
            const images = selectTurnImages({ turn, seq })
            if (images.length === 0) return null
            const gallery = images.map(image => ({ attachment: image.attachment }))
            const preview = renderSlot && loadImage ? renderSlot('image-gen.tail.images', { images: gallery, loadImage, align: 'start' }) : null
            return h('div', { className: 'ig-tail', 'aria-label': t('generatedHeading') },
              preview,
              h('div', { className: 'ig-tail-files' },
                images.map((image, index) => h(TailChip, {
                  key: `${image.path}:${index}`,
                  image, openFile,
                  target: preview && sessionId ? targetKey(sessionId, image) : null,
                }))))
          }
          ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
            name: 'conversation.chat.turnTail',
            id: 'image-gen-gallery',
            order: 15,
            locale: NS,
            inject: sessionId => ({
              sessionId,
              loadImage: attachment => ctx.uiConversation.imageUrl(sessionId, attachment),
            }),
            children: { 'image-gen.tail.images': { kind: 'single', scope: 'session' } },
          }, ImageTurnTail))
          mirrorSlot(ctx, 'tool.call.images', 'image-gen.tail.images')
        }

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
            className: 'ig-select-menu',
            anchor: h(Button, {
              ref: triggerRef,
              variant: 'outline',
              size: 'sm',
              className: 'ig-select-btn',
              disabled: Boolean(disabled),
              'aria-label': ariaLabel,
              'aria-haspopup': 'menu',
              'aria-expanded': shown,
              onClick: () => setOpen(prev => !prev),
            },
            h('span', { className: 'ig-select-label', title: displayLabel }, displayLabel),
            h(IconChevronDownOutlineRegular, { size: 14, className: 'ig-select-chev', 'aria-hidden': true })),
          })
        }

        function Settings() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const [catalog, setCatalog] = React.useState({ status: 'loading', groups: [] })
          const [saved, setSaved] = React.useState(null)
          const [draft, setDraft] = React.useState(null)
          const [status, setStatus] = React.useState({ kind: 'idle' })

          const catalogRead = React.useRef(0)
          const loadCatalog = React.useCallback(async () => {
            const id = ++catalogRead.current
            setCatalog(c => ({ ...c, status: 'loading' }))
            try {
              const res = await ctx.remote.models.catalog()
              if (id !== catalogRead.current) return
              if (!res.ok) throw res.error ?? new Error('catalog')
              setCatalog({ status: 'ready', groups: res.value.groups })
            } catch {
              if (id === catalogRead.current) setCatalog(c => ({ ...c, status: 'error' }))
            }
          }, [])
          const loadState = React.useCallback(() => getJson('image-gen/state')
            .then(raw => { const s = normalize(raw); setSaved(s); setDraft(pickDraft(s)); setStatus({ kind: 'idle' }) })
            .catch(e => setStatus({ kind: 'loadError', message: e.message })), [])
          React.useEffect(() => {
            loadCatalog()
            loadState()
            const offs = [
              ctx.remote.$on('llm/adapters-updated', loadCatalog),
              ctx.remote.$on('settings/document-updated', loadCatalog),
            ]
            return () => offs.forEach(off => { try { off() } catch {} })
          }, [loadCatalog, loadState])
          const allowed = new Set(saved?.responsesProviders ?? [])
          const groups = catalog.groups.filter(g => allowed.has(g.id))

          const busy = status.kind === 'saving' || saved === null || draft === null
          const dirty = saved !== null && draft !== null && !same(pickDraft(saved), draft)
          const patch = change => { setDraft(d => ({ ...d, ...change })); setStatus({ kind: 'idle' }) }
          const patchKind = (kind, change) => patch({ [kind]: { ...draft[kind], ...change } })

          const save = async () => {
            setStatus({ kind: 'saving' })
            try {
              const raw = await getJson('image-gen/set', { method: 'POST', body: JSON.stringify(draft) })
              const s = normalize({ responsesProviders: saved.responsesProviders, ...raw })
              setSaved(s); setDraft(pickDraft(s)); setStatus({ kind: 'ok' })
            } catch (e) {
              setStatus({ kind: 'err', message: e.message })
            }
          }

          function section(kind) {
            const value = draft?.[kind] ?? { enabled: true, provider: '', model: '' }
            const key = value.provider === '' ? '' : `${value.provider}${SEP}${value.model}`
            const found = catalog.groups.find(g => g.id === value.provider)?.models.find(m => m.id === value.model)
            const options = [{ value: '', label: t('none') }]
            for (const g of groups) {
              if (g.models.length === 0) continue
              options.push({ type: 'separator', id: `sep-${g.id}` })
              options.push({ type: 'label', id: `grp-${g.id}`, text: g.name })
              for (const m of g.models) options.push({ value: `${g.id}${SEP}${m.id}`, label: m.name })
            }
            if (key !== '' && (found === undefined || !allowed.has(value.provider))) {
              options.push({ type: 'separator', id: 'sep-missing' })
              options.push({ value: key, label: `${value.provider}/${value.model} ${t('unavailable')}` })
            }
            const onModel = next => {
              const [provider = '', model = ''] = next === '' ? [] : next.split(SEP)
              patchKind(kind, { provider, model })
            }
            const st = saved?.status?.[kind]
            const unchanged = saved !== null && same(saved[kind], value)
            return h('section', { className: 'ig-group', key: kind },
              h('h3', { className: 'ig-group-title' }, t(kind === 'grok' ? 'grokTitle' : 'openaiTitle')),
              h('div', { className: 'ig-settings-card' },
                h('label', { className: 'ig-row' },
                  h('span', null, t('enabled')),
                  h(Switch, { checked: value.enabled, disabled: busy, label: t('enabled'), onChange: enabled => patchKind(kind, { enabled }) })),
                h('div', { className: 'ig-row' },
                  h('span', null, t('model')),
                  h(NativeSelect, { value: key, options, disabled: busy || !value.enabled, ariaLabel: t('model'), onChange: onModel })),
                unchanged && st && st !== 'disabled'
                  ? h('div', { className: `ig-note ${st === 'ready' ? 'ok' : 'warn'}` }, st === 'ready' ? t('ready') : t(notReadyKey(st)))
                  : null))
          }

          return h('div', { className: 'ig' },
            h('header', { className: 'ig-header' },
              h('div', null,
                h('h2', { className: 'ig-title' }, t('title')),
                h('p', { className: 'ig-hint' }, t('hint'))),
              h(Button, { variant: 'primary', size: 'sm', disabled: busy || !dirty, onClick: save },
                status.kind === 'saving' ? t('saving') : t('save'))),
            catalog.status === 'loading' ? h('div', { className: 'ig-note' }, t('loading')) : null,
            catalog.status === 'error' ? h('div', { className: 'ig-note err', role: 'alert' }, t('loadFailed'), ' ',
              h(Button, { variant: 'outline', size: 'sm', icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: loadCatalog }, t('retry'))) : null,
            catalog.status === 'ready' && saved !== null && groups.length === 0 ? h('div', { className: 'ig-note warn', role: 'status' }, t('noResponses')) : null,
            h('section', { className: 'ig-group' },
              h('h3', { className: 'ig-group-title' }, t('storage')),
              h('div', { className: 'ig-settings-card' },
                h(SettingsValueField, {
                  id: 'ig-output-dir',
                  label: t('outputDir'),
                  hint: t('outputDirHint'),
                  text: draft?.outputDir ?? '',
                  disabled: busy,
                  onEdit: outputDir => patch({ outputDir }),
                }))),
            section('openai'),
            section('grok'),
            status.kind === 'ok' ? h('span', { className: 'ig-note ok', role: 'status' }, t('saved')) : null,
            status.kind === 'loadError' ? h('span', { className: 'ig-note err', role: 'alert' }, t('loadFailed'), ' ', status.message, ' ',
              h(Button, { variant: 'outline', size: 'sm', icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: loadState }, t('retry'))) : null,
            status.kind === 'err' ? h('span', { className: 'ig-note err', role: 'alert' }, t('saveFailed') + status.message) : null)
        }

        function SettingsIcon({ size = 16 }) {
          return h('svg', {
            width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
          },
          h('rect', { x: 2.25, y: 3, width: 11.5, height: 10, rx: 2 }),
          h('path', { d: 'm3.5 11.5 3-3.2 2.2 2.2 1.6-1.6 2.2 2.6' }),
          h('circle', { cx: 10.6, cy: 6.1, r: 1, fill: 'currentColor', stroke: 'none' }))
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 130,
          label: () => t('title'),
          locale: NS,
        }, Settings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, SettingsIcon))
      },
      _internal: { parseImageBlock, imageGenTurnDefinition, selectTurnImages, imageTopic },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.ig{display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.ig-header{display:flex;align-items:center;justify-content:space-between;gap:12px}
.ig-header>div{min-width:0}
.ig-header>button{flex-shrink:0;white-space:nowrap}
.ig-title{margin:0;font-size:18px;font-weight:600;line-height:24px}
.ig-hint{margin:4px 0 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.ig-note{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ig-group{min-width:0}
.ig-group-title{margin:4px 0 6px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.ig-settings-card{min-width:0;padding:14px 16px;background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px)}
.ig-settings-card>*+*{margin-top:10px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l2)}
.ig-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,55%);align-items:center;gap:12px;min-width:0}
label.ig-row{display:flex;justify-content:space-between;cursor:pointer}
label.ig-row:has(:disabled){cursor:default}
.ig-note.warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.ig-note.err{color:var(--dsw-alias-state-error-primary)}
.ig-note.ok{color:var(--dsw-alias-state-success-primary)}
.ig-select-menu{width:100%;min-width:0}
.ig-select-btn.ig-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.ig-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ig-select-chev{flex:none;color:var(--dsw-alias-label-tertiary)}
@media (max-width:767px){.ig-header{flex-wrap:wrap}.ig-row{grid-template-columns:minmax(0,1fr);gap:6px}}
@media (pointer:coarse){.ig button:not([role=switch]),label.ig-row{min-height:44px}.ig-settings-card input,.ig-select-btn.ig-select-btn{font-size:16px}.ig-settings-card input{min-height:44px}}
.ig-card{display:flex;flex-direction:column}
.ig-tool-row{min-width:0}
.ig-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-label-caption)}
.ig-summary{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.ig-summary.ig-err{color:var(--dsw-alias-state-error-primary)}
.ig-summary.ig-stop{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.ig-suffix{flex:none;margin-left:4px;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.ig-model{flex:0 1 auto;min-width:0;max-width:35%;overflow:hidden;text-overflow:ellipsis}
.ig-body{display:flex;flex-direction:column;min-width:0}
.ig-manual{display:flex;flex-direction:column;gap:4px;min-width:0;color:var(--dsw-alias-state-error-primary)}
.ig-manual input{min-width:0;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font:inherit;user-select:text}
.ig-image-body{margin:4px 0 4px 4px}
.ig-meta-list{margin-top:4px;display:flex;flex-direction:column;gap:4px;font:var(--dsw-font-markdown-code-block-small);color:var(--dsw-alias-label-tertiary)}
.ig-meta-item{display:flex;flex-direction:column;gap:2px}
.ig-meta-line{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.ig-meta-line .ig-file-link{min-width:0}
.ig-copy.ig-copy{flex:none;height:22px;padding:0 8px;font-size:11px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.ig-file-link{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:none;color:inherit;font:inherit;cursor:pointer;text-align:left}
.ig-file-link:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.ig-file-path{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ig-file-size{flex:none;color:var(--dsw-alias-label-caption)}
@media (hover:hover){.ig-file-link:hover{color:var(--dsw-alias-label-primary)}.ig-file-link:hover .ig-file-path{text-decoration:underline;text-underline-offset:3px}}
.ig-revised{white-space:pre-wrap;margin-top:2px;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xs-13);overflow-wrap:anywhere}
.ig-revised-label{color:var(--dsw-alias-label-caption);margin-right:6px}
.ig-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.ig-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.ig-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.ig-io-sec::-webkit-scrollbar-track{margin:6px 0}
.ig-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.ig-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-state-error-primary)}
.ig-tail{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.ig-tail-files{display:flex;flex-wrap:wrap;gap:6px}
.ig-tail-chip{display:inline-flex;align-items:center;gap:5px;max-width:min(100%,300px);height:22px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xl);corner-shape:round;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;cursor:pointer}
.ig-tail-chip span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ig-tail-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (pointer:coarse){.ig-copy.ig-copy,.ig-tail-chip,.ig-file-link{min-height:36px;height:auto}.ig-manual input{min-height:36px;font-size:16px}}
@media (hover:hover){.ig-tail-chip:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--dsw-alias-label-primary)}}
` },
    },
  }),
})
