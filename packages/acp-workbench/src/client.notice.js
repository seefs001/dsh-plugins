window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.notice.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, JsonBlock, MarkdownText, Modal, StateDot, Tag, Tooltip, extractMarkdownPlainText, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconCopyOutlineRegular, IconFullscreenOutlineRegular,
      IconPanelLeftOutlineRegular, IconRightUpOutlineRegular, IconUsersOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const COPY = {
      en: {
        done: 'Completed',
        bgDone: 'Background done',
        stopped: 'Stopped',
        maxTokens: 'Token limit',
        refusal: 'Declined',
        failed: 'Failed',
        timeout: 'Timed out',
        abnormal: 'Ended abnormally',
        abnormalReason: 'Ended: {reason}',
        relay: 'Subagent message',
        fromParent: 'From lead',
        parent: 'Lead conversation',
        queued: 'Queued',
        notice: 'Notice',
        noClosing: 'No closing message',
        expandAria: 'Expand {name} report',
        collapseAria: 'Collapse {name} report',
        copy: 'Copy',
        copied: 'Copied',
        fullView: 'Full view',
        showAll: 'Show all',
        moreChars: '{n} more characters hidden',
        charCount: '{n} chars',
        close: 'Close',
        guidance: 'System return guidance',
      },
      zh: {
        done: '已完成',
        bgDone: '后台已完成',
        stopped: '已停止',
        maxTokens: '达到长度上限',
        refusal: '已拒绝',
        failed: '执行失败',
        timeout: '等待超时',
        abnormal: '异常结束',
        abnormalReason: '异常结束：{reason}',
        relay: '子智能体消息',
        fromParent: '主对话指令',
        parent: '主对话',
        queued: '已排入队列',
        notice: '通知',
        noClosing: '未留下收尾回复',
        expandAria: '展开 {name} 的结果',
        collapseAria: '收起 {name} 的结果',
        copy: '复制',
        copied: '已复制',
        fullView: '全屏阅读',
        showAll: '显示全部',
        moreChars: '还有 {n} 字未展开',
        charCount: '{n} 字',
        close: '关闭',
        guidance: '系统回传说明',
      },
    }

    const SUBAGENT_SETTLED_RE = /^Background subagent\s+(.+?)\s+(finished and will do no further work|was stopped before it finished|ran out of room before it finished|declined the task|failed before it finished|ended abnormally(?:\s*\(([^)]+)\))?)/iu
    const SUBAGENT_RELAY_RE = /^Agent\s+([^\s:]+)\s+sent a message:\s*([\s\S]*)$/iu
    const SUBAGENT_GUIDANCE_RE = /^Your (?:parent agent id is |final answer is delivered automatically)/iu
    const ACP_BG_DONE_RE = /^Subagent\s+(.+?)\s+\(([^)]+)\)\s+finished its pending background work(?: and settled\.?(?:\s*Latest response:\s*([\s\S]*))?| and is now idle\.?)$/iu
    const ACP_BG_TIMEOUT_RE = /^Subagent\s+(.+?)\s+\(([^)]+)\)\s+ended an earlier turn with pending\s+/iu
    const ACP_FOLLOWUP_RE = /^DSH accepted follow-up\s+\S+\s+for ACP agent\s+([^\s.]+)/iu
    const OPAQUE_SESSION_ID_RE = /^(?:session-)?[0-9a-f]{8}-[0-9a-f]{4}-/iu
    const INLINE_MAX_CHARS = 16_000
    const EMPTY_LIST = Object.freeze([])
    const useNoSessions = () => null
    const memoComp = fn => (typeof React.memo === 'function' ? React.memo(fn) : fn)

    function joinTextParts(parts) {
      let out = ''
      for (const raw of parts) {
        if (!raw) continue
        if (!out) {
          out = raw
        } else if (out.endsWith('\n') || raw.startsWith('\n')) {
          out += raw
        } else {
          out += `\n\n${raw}`
        }
      }
      return out.trim()
    }

    function inferSettledStatus(stopReason, summaryText) {
      const reason = typeof stopReason === 'string' ? stopReason.trim().toLowerCase() : ''
      if (reason) {
        if (reason === 'completed') return { status: 'completed', rawReason: '' }
        if (reason === 'aborted' || reason === 'cancelled' || reason === 'canceled') return { status: 'aborted', rawReason: '' }
        if (reason === 'max-tokens' || reason === 'max_tokens') return { status: 'max-tokens', rawReason: '' }
        if (reason === 'refusal') return { status: 'refusal', rawReason: '' }
        if (reason === 'error') return { status: 'error', rawReason: '' }
        return { status: 'abnormal', rawReason: stopReason }
      }
      const match = SUBAGENT_SETTLED_RE.exec(summaryText)
      if (!match) return { status: 'completed', rawReason: '' }
      const phrase = match[2].toLowerCase()
      if (phrase.startsWith('finished')) return { status: 'completed', rawReason: '' }
      if (phrase.startsWith('was stopped')) return { status: 'aborted', rawReason: '' }
      if (phrase.startsWith('ran out')) return { status: 'max-tokens', rawReason: '' }
      if (phrase.startsWith('declined')) return { status: 'refusal', rawReason: '' }
      if (phrase.startsWith('failed')) return { status: 'error', rawReason: '' }
      return { status: 'abnormal', rawReason: match[3] || '' }
    }

    function parseSubagentContext(data) {
      if (!data || typeof data !== 'object') return null
      const source = data.source
      if (!source || typeof source !== 'object') return null
      const kind = typeof source.kind === 'string' ? source.kind : ''
      if (kind !== 'subagent-settled' && kind !== 'agent-message' && kind !== 'acp-delivery') return null
      const content = Array.isArray(data.content) ? data.content : EMPTY_LIST
      const images = []
      const extraBlocks = []
      const textBlocks = []
      for (const block of content) {
        if (!block || typeof block !== 'object') continue
        if (block.type === 'text' && typeof block.text === 'string') {
          textBlocks.push(block.text)
        } else if (block.type === 'image' && block.attachment) {
          images.push(block.attachment)
        } else {
          extraBlocks.push(block)
        }
      }

      if (kind === 'subagent-settled') {
        const summaryText = typeof source.summary === 'string' ? source.summary.trim() : ''
        const headText = textBlocks[0]?.trim() || ''
        const headerMatch = SUBAGENT_SETTLED_RE.exec(summaryText) || SUBAGENT_SETTLED_RE.exec(headText)
        const agentSlug = headerMatch?.[1]?.trim() || ''
        const { status, rawReason } = inferSettledStatus(source.stopReason, summaryText || headText)
        let startIdx = 0
        if (textBlocks[0] && (headText === summaryText || SUBAGENT_SETTLED_RE.test(headText))) {
          startIdx = 1
        }
        const second = textBlocks[startIdx]?.trim() || ''
        if (second === 'Its closing message:' || second === 'It left no closing message.') {
          startIdx += 1
        }
        const bodyText = joinTextParts(textBlocks.slice(startIdx))
        const dotState = status === 'completed' ? 'done'
          : (status === 'aborted' || status === 'max-tokens') ? 'warning' : 'error'
        const tone = status === 'completed' ? 'ok'
          : (status === 'aborted' || status === 'max-tokens') ? 'warn' : 'error'
        return {
          kind: 'settled',
          status,
          rawReason,
          dotState,
          tone,
          senderSessionId: typeof source.senderSessionId === 'string' ? source.senderSessionId : '',
          agentSlug,
          bodyText,
          guidanceText: '',
          images,
          extraBlocks,
          noClosingMessage: !bodyText && images.length === 0 && extraBlocks.length === 0,
          time: data.time,
        }
      }

      if (kind === 'agent-message') {
        const remaining = textBlocks.slice()
        let agentSlug = ''
        if (remaining.length > 0) {
          const match = SUBAGENT_RELAY_RE.exec(remaining[0])
          if (match) {
            agentSlug = match[1].trim()
            if (match[2]) remaining[0] = match[2]
            else remaining.shift()
          }
        }
        let guidanceText = ''
        if (remaining.length > 1 && SUBAGENT_GUIDANCE_RE.test(remaining[remaining.length - 1].trim())) {
          guidanceText = remaining.pop().trim()
        }
        const bodyText = joinTextParts(remaining)
        return {
          kind: 'relay',
          status: 'relay',
          rawReason: '',
          dotState: 'idle',
          tone: 'info',
          senderSessionId: typeof source.senderSessionId === 'string' ? source.senderSessionId : '',
          agentSlug,
          bodyText,
          guidanceText,
          images,
          extraBlocks,
          noClosingMessage: !bodyText && images.length === 0 && extraBlocks.length === 0,
          time: data.time,
        }
      }

      const fullText = joinTextParts(textBlocks)
      const summaryText = typeof source.summary === 'string' ? source.summary.trim() : ''
      const doneMatch = ACP_BG_DONE_RE.exec(fullText)
      if (doneMatch) {
        const bodyText = (doneMatch[3] || '').trim()
        return {
          kind: 'settled',
          status: 'bg-done',
          rawReason: '',
          dotState: 'done',
          tone: 'ok',
          senderSessionId: doneMatch[2].trim(),
          agentSlug: doneMatch[1].trim(),
          bodyText,
          guidanceText: '',
          images,
          extraBlocks,
          noClosingMessage: !bodyText && images.length === 0 && extraBlocks.length === 0,
          time: data.time,
        }
      }
      const timeoutMatch = ACP_BG_TIMEOUT_RE.exec(fullText)
      if (timeoutMatch) {
        return {
          kind: 'settled',
          status: 'timeout',
          rawReason: '',
          dotState: 'warning',
          tone: 'warn',
          senderSessionId: timeoutMatch[2].trim(),
          agentSlug: timeoutMatch[1].trim(),
          bodyText: fullText,
          guidanceText: '',
          images,
          extraBlocks,
          noClosingMessage: false,
          time: data.time,
        }
      }
      const queuedMatch = ACP_FOLLOWUP_RE.exec(fullText)
      return {
        kind: 'delivery',
        status: queuedMatch ? 'queued' : 'notice',
        rawReason: '',
        dotState: 'idle',
        tone: 'info',
        senderSessionId: '',
        agentSlug: queuedMatch?.[1]?.trim() || '',
        bodyText: fullText || summaryText,
        guidanceText: '',
        images,
        extraBlocks,
        noClosingMessage: !fullText && !summaryText && images.length === 0 && extraBlocks.length === 0,
        time: data.time,
      }
    }

    function subagentPreviewText(text) {
      if (typeof text !== 'string' || !text.trim()) return ''
      const sample = text.slice(0, 600)
      let plain = typeof extractMarkdownPlainText === 'function' ? extractMarkdownPlainText(sample) : sample
      plain = String(plain)
        .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
        .replace(/^\s*[-*_]{3,}\s*$/gmu, ' ')
        .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+)/gmu, '')
        .replace(/\*{1,3}|_{2,3}|~~|[`|]/gu, '')
        .replace(/\s+/gu, ' ')
        .trim()
      if (plain.length <= 140) return plain
      return `${plain.slice(0, 139).trimEnd()}…`
    }

    function sliceMarkdownSafe(text, limit) {
      if (text.length <= limit) return text
      const nl = text.lastIndexOf('\n', limit)
      const cut = nl > limit * 0.65 ? nl : limit
      return `${text.slice(0, cut).trimEnd()}\n…`
    }

    function formatCompactCharCount(n) {
      if (!Number.isFinite(n) || n <= 0) return '0'
      if (n < 1000) return String(n)
      if (n < 10_000) return `${(n / 1000).toFixed(1)}K`
      return `${Math.round(n / 1000)}K`
    }

    function formatNoticeClock(time) {
      if (!Number.isFinite(time) || time <= 0) return ''
      const d = new Date(time)
      if (Number.isNaN(d.getTime())) return ''
      const now = new Date()
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
      return d.toLocaleString([], { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    }

    async function copyPlainText(text) {
      if (!text) return false
      if (typeof writeClipboard === 'function') {
        try {
          await writeClipboard(text)
          return true
        } catch {}
      }
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch {}
      if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0'
      document.body.appendChild(ta)
      ta.select()
      try {
        return document.execCommand('copy')
      } catch {
        return false
      } finally {
        ta.remove()
      }
    }

    function resolveLang(snap) {
      const raw = typeof snap === 'string' ? snap : (snap?.active ?? snap?.locale ?? '')
      return typeof raw === 'string' && raw.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    function createSubagentNotice({ ctx, useT, useDiffLabels, shallowEqual, openSubagentAside }) {
      const subscribeLocale = fn => ctx.locale.subscribe(fn)
      const getLocaleSnapshot = () => ctx.locale.getSnapshot()

      const SubagentNoticeCard = memoComp(function SubagentNoticeCard({ node, sessionId, useSessions, renderMessageImages }) {
        const parsed = React.useMemo(() => parseSubagentContext(node?.data), [node?.data])
        const tt = useT()
        const labels = useDiffLabels()
        const localeSnap = React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
        const lang = resolveLang(localeSnap)
        const nt = (key, params) => {
          const tpl = COPY[lang]?.[key] ?? COPY.en[key] ?? key
          if (!params) return tpl
          return tpl.replace(/\{(\w+)\}/gu, (match, name) => (name in params ? String(params[name]) : match))
        }

        const readSessions = typeof useSessions === 'function' ? useSessions : useNoSessions
        const senderSessionId = parsed?.senderSessionId || ''
        const agentSlug = parsed?.agentSlug || ''
        const resolved = readSessions(state => {
          if (!senderSessionId) return null
          const byId = state?.byId
          const senderSummary = byId?.[senderSessionId]
          const selfSummary = byId?.[sessionId]
          const isParent = Boolean(
            (selfSummary?.origin === 'subagent' && selfSummary.parentId === senderSessionId)
            || agentSlug.toLowerCase() === 'lead',
          )
          const catalog = state?.projectionsBySession?.[sessionId]?.values?.subagentCatalog
          const entry = Array.isArray(catalog) ? catalog.find(item => item?.id === senderSessionId) : null
          return {
            title: senderSummary?.displayTitle || senderSummary?.title || '',
            label: entry?.label || entry?.name || '',
            mode: entry?.mode || 'continuable',
            parentId: senderSummary?.origin === 'subagent' ? (senderSummary.parentId || sessionId) : (isParent ? '' : sessionId),
            isParent,
            exists: Boolean(senderSummary || entry),
          }
        }, shallowEqual)

        const [open, setOpen] = React.useState(false)
        const [showAllInline, setShowAllInline] = React.useState(false)
        const [modalOpen, setModalOpen] = React.useState(false)
        const [copied, setCopied] = React.useState(false)

        React.useEffect(() => {
          if (!copied) return undefined
          const timer = setTimeout(() => setCopied(false), 1800)
          return () => clearTimeout(timer)
        }, [copied])

        const preview = React.useMemo(() => subagentPreviewText(parsed?.bodyText || ''), [parsed?.bodyText])
        const clockText = React.useMemo(() => formatNoticeClock(parsed?.time), [parsed?.time])
        const bodyLen = parsed?.bodyText?.length ?? 0
        const isLong = bodyLen > INLINE_MAX_CHARS
        const inlineText = React.useMemo(
          () => (open && parsed?.bodyText ? (isLong && !showAllInline ? sliceMarkdownSafe(parsed.bodyText, INLINE_MAX_CHARS) : parsed.bodyText) : ''),
          [open, parsed?.bodyText, isLong, showAllInline],
        )
        const mdLabels = React.useMemo(() => ({
          code: { copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels },
          footnotes: '',
        }), [labels])

        if (!parsed) return null

        const isParent = Boolean(resolved?.isParent || agentSlug.toLowerCase() === 'lead')
        const readableSlug = agentSlug && !OPAQUE_SESSION_ID_RE.test(agentSlug) ? agentSlug : ''
        const readableLabel = resolved?.label && !OPAQUE_SESSION_ID_RE.test(resolved.label) ? resolved.label : ''
        const readableTitle = resolved?.title && !OPAQUE_SESSION_ID_RE.test(resolved.title) ? resolved.title : ''
        const displayName = isParent
          ? nt('parent')
          : (readableLabel || readableSlug || readableTitle || resolved?.label || agentSlug || (senderSessionId ? senderSessionId.slice(0, 8) : tt('childTag')))
        const secondaryTitle = readableTitle && readableTitle !== displayName ? readableTitle : ''

        const statusLabel = parsed.kind === 'settled'
          ? (parsed.status === 'completed' ? nt('done')
            : parsed.status === 'bg-done' ? nt('bgDone')
              : parsed.status === 'aborted' ? nt('stopped')
                : parsed.status === 'max-tokens' ? nt('maxTokens')
                  : parsed.status === 'refusal' ? nt('refusal')
                    : parsed.status === 'timeout' ? nt('timeout')
                      : parsed.status === 'error' ? nt('failed')
                        : parsed.rawReason ? nt('abnormalReason', { reason: parsed.rawReason }) : nt('abnormal'))
          : parsed.kind === 'relay'
            ? nt(isParent ? 'fromParent' : 'relay')
            : nt(parsed.status === 'queued' ? 'queued' : 'notice')

        const hasBody = Boolean(parsed.bodyText || parsed.images.length || parsed.extraBlocks.length || parsed.guidanceText)
        const canNavigate = Boolean(senderSessionId && resolved?.mode !== 'external')
        const canOpenAside = canNavigate && !isParent
        const targetParentId = resolved?.parentId || sessionId
        const targetMode = resolved?.mode || 'continuable'
        const openAside = () => {
          if (!canOpenAside) return
          openSubagentAside(targetParentId, senderSessionId, targetMode)
        }
        const openMain = () => {
          if (!canNavigate) return
          try {
            ctx.uiWorkspace.openSession(isParent || !targetParentId
              ? senderSessionId
              : { parentSessionId: targetParentId, childSessionId: senderSessionId, mode: targetMode })
          } catch {}
        }
        const handleCopy = async () => {
          if (await copyPlainText(parsed.bodyText)) setCopied(true)
        }

        const AsideGlyph = IconPanelLeftOutlineRegular ?? IconRightUpOutlineRegular
        const asideBtn = canOpenAside && AsideGlyph
          ? h('button', {
            type: 'button',
            className: 'aw-sn-icon-btn',
            'aria-label': `${tt('openInSidebar')}: ${displayName}`,
            onClick: openAside,
          }, h(AsideGlyph, { size: 13 }))
          : null

        const renderRichBody = (text, full) => h(React.Fragment, null,
          text ? h('div', { className: 'aw-sn-prose' },
            MarkdownText
              ? h(MarkdownText, { text, labels: mdLabels })
              : h('pre', { className: 'aw-sn-fallback' }, text)) : null,
          parsed.images.length > 0 && typeof renderMessageImages === 'function'
            ? h('div', { className: 'aw-sn-images' }, renderMessageImages({
              images: parsed.images.map(attachment => ({ attachment })),
              align: 'start',
            }))
            : null,
          parsed.extraBlocks.length > 0 && JsonBlock
            ? h('div', { className: 'aw-sn-extra' }, parsed.extraBlocks.map((block, idx) => h(JsonBlock, {
              key: idx,
              label: tt('inspectData'),
              payload: block,
              truncatedLabel: total => tt('ctxChars', { n: total }),
            })))
            : null,
          parsed.guidanceText && (full || !isLong || showAllInline)
            ? h('div', { className: 'aw-sn-guidance' },
              h('span', { className: 'aw-sn-guidance-label' }, nt('guidance')),
              h('p', { className: 'aw-sn-guidance-text' }, parsed.guidanceText))
            : null)

        const hiddenChars = isLong && !showAllInline ? Math.max(0, bodyLen - INLINE_MAX_CHARS) : 0
        const collapsedSummary = parsed.noClosingMessage
          ? nt('noClosing')
          : (preview || (parsed.images.length ? tt('replyImages', { n: parsed.images.length }) : ''))
        const modalDesc = [statusLabel, secondaryTitle, clockText].filter(Boolean).join(' · ')
        const badgeTone = parsed.tone === 'ok' ? 'success'
          : parsed.tone === 'warn' ? 'warning'
            : parsed.tone === 'error' ? 'danger' : 'neutral'
        const renderFootBtn = (onClick, label, Icon) => (Button
          ? h(Button, { type: 'button', variant: 'ghost', size: 'sm', icon: Icon ? h(Icon, { size: 13 }) : undefined, onClick }, label)
          : h('button', { type: 'button', className: 'aw-sn-btn', onClick },
            Icon ? h(Icon, { size: 13 }) : null,
            h('span', null, label)))

        return h('div', {
          className: 'aw-sn',
          'data-subagent-notice': parsed.kind,
          'data-tone': parsed.tone,
          'data-open': open || undefined,
        },
        h('div', { className: 'aw-sn-head' },
          h('button', {
            type: 'button',
            className: 'aw-sn-toggle',
            disabled: !hasBody || undefined,
            'aria-expanded': hasBody ? open : undefined,
            'aria-label': hasBody ? nt(open ? 'collapseAria' : 'expandAria', { name: displayName }) : `${displayName} · ${statusLabel}`,
            title: secondaryTitle ? `${displayName} · ${secondaryTitle}` : displayName,
            onClick: hasBody ? () => setOpen(v => !v) : undefined,
          },
          h('span', { className: 'aw-sn-lead', 'aria-hidden': true },
            parsed.kind === 'settled' && StateDot
              ? h(StateDot, { state: parsed.dotState })
              : (IconUsersOutlineRegular ? h(IconUsersOutlineRegular, { size: 14 }) : null)),
          h('span', { className: 'aw-sn-name' }, displayName),
          Tag
            ? h(Tag, { tone: badgeTone, className: 'aw-sn-tag' }, statusLabel)
            : h('span', { className: 'aw-sn-badge', 'data-tone': parsed.tone }, statusLabel),
          !open && collapsedSummary
            ? h('span', { className: 'aw-sn-preview', 'data-empty': parsed.noClosingMessage || undefined }, collapsedSummary)
            : h('span', { className: 'aw-sn-spacer' }),
          clockText ? h('time', { className: 'aw-sn-time', dateTime: new Date(parsed.time).toISOString() }, clockText) : null,
          hasBody && IconChevronDownOutlineRegular
            ? h('span', { className: 'aw-sn-chev', 'data-open': open || undefined, 'aria-hidden': true },
              h(IconChevronDownOutlineRegular, { size: 14 }))
            : null),
          asideBtn ? (Tooltip ? h(Tooltip, { label: tt('openInSidebar'), side: 'top', delayMs: 400, portal: true }, asideBtn) : asideBtn) : null),
        open && hasBody
          ? h('div', { className: 'aw-sn-body' },
            h('div', { className: 'aw-sn-scroll' }, renderRichBody(inlineText, false)),
            hiddenChars > 0
              ? h('div', { className: 'aw-sn-more' },
                h('span', null, nt('moreChars', { n: formatCompactCharCount(hiddenChars) })),
                h('div', { className: 'aw-sn-actions' },
                  renderFootBtn(() => setShowAllInline(true), nt('showAll')),
                  Modal ? renderFootBtn(() => setModalOpen(true), nt('fullView')) : null))
              : null,
            h('div', { className: 'aw-sn-foot' },
              h('div', { className: 'aw-sn-meta' },
                bodyLen >= 200 ? h('span', null, nt('charCount', { n: formatCompactCharCount(bodyLen) })) : null,
                secondaryTitle ? h('span', { className: 'aw-sn-meta-title', title: secondaryTitle }, secondaryTitle) : null),
              h('div', { className: 'aw-sn-actions' },
                parsed.bodyText ? renderFootBtn(() => { void handleCopy() }, nt(copied ? 'copied' : 'copy'), copied ? IconCheckOutlineRegular : IconCopyOutlineRegular) : null,
                Modal && parsed.bodyText ? renderFootBtn(() => setModalOpen(true), nt('fullView'), IconFullscreenOutlineRegular) : null,
                canOpenAside ? renderFootBtn(openAside, tt('openInSidebar'), AsideGlyph) : null,
                canNavigate ? renderFootBtn(openMain, tt('openConversation'), IconRightUpOutlineRegular) : null)))
          : null,
        Modal && modalOpen
          ? h(Modal, {
            open: true,
            onClose: () => setModalOpen(false),
            title: displayName,
            description: modalDesc || undefined,
            closeLabel: nt('close'),
            className: 'aw-sn-modal',
            contentClassName: 'aw-sn-modal-content',
            footer: h('div', { className: 'aw-sn-modal-footer' },
              parsed.bodyText ? h(Button, { variant: 'outline', size: 'sm', onClick: () => { void handleCopy() } }, nt(copied ? 'copied' : 'copy')) : null,
              canOpenAside ? h(Button, { variant: 'outline', size: 'sm', onClick: () => { setModalOpen(false); openAside() } }, tt('openInSidebar')) : null,
              canNavigate ? h(Button, { variant: 'outline', size: 'sm', onClick: () => { setModalOpen(false); openMain() } }, tt('openConversation')) : null,
              h(Button, { variant: 'primary', size: 'sm', 'data-modal-autofocus': true, onClick: () => setModalOpen(false) }, nt('close'))),
          }, h('div', { className: 'aw-sn-modal-body' }, renderRichBody(parsed.bodyText, true)))
          : null)
      })

      return { SubagentNoticeCard }
    }

    return { createSubagentNotice, parseSubagentContext, subagentPreviewText, sliceMarkdownSafe, COPY }
  },
  meta: () => ({
    stylesheets: {
      'client.notice.css': { text: () => `
.aw-sn{box-sizing:border-box;min-width:0;container-type:inline-size;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);overflow:hidden}
.aw-sn[data-tone=warn]{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 32%,var(--dsw-alias-border-l2))}
.aw-sn[data-tone=error]{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,var(--dsw-alias-border-l2))}
.aw-sn-head{display:flex;align-items:center;gap:4px;min-width:0;padding:4px 6px 4px 8px}
.aw-sn-toggle{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:7px;min-height:30px;padding:3px 6px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.aw-sn-toggle:disabled{cursor:default}
.aw-sn-toggle:focus-visible,.aw-sn-icon-btn:focus-visible,.aw-sn-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (hover:hover){.aw-sn-toggle:not(:disabled):hover,.aw-sn-icon-btn:hover,.aw-sn-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-sn-lead{display:inline-flex;flex:none;align-items:center;justify-content:center;width:14px;height:14px;color:var(--dsw-alias-label-tertiary)}
.aw-sn-name{flex:0 1 auto;min-width:0;max-width:45%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
.aw-sn[data-open=true] .aw-sn-name{max-width:none}
.aw-sn-tag{flex:none}
.aw-sn-badge{flex:none;display:inline-flex;align-items:center;height:19px;padding:0 6px;border-radius:999px;font-size:11px;line-height:16px;font-weight:500;white-space:nowrap;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.aw-sn-badge[data-tone=ok]{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 11%,transparent)}
.aw-sn-badge[data-tone=warn]{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent)}
.aw-sn-badge[data-tone=error]{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent)}
.aw-sn-preview{flex:1 1 80px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.aw-sn-preview[data-empty]{color:var(--dsw-alias-label-caption)}
.aw-sn-spacer{flex:1 1 auto}
.aw-sn-time{flex:none;font-size:11px;line-height:16px;color:var(--dsw-alias-label-caption);font-variant-numeric:tabular-nums;white-space:nowrap}
.aw-sn-chev{display:inline-flex;flex:none;align-items:center;justify-content:center;color:var(--dsw-alias-label-tertiary);transition:transform 120ms ease}
.aw-sn-chev[data-open=true]{transform:rotate(180deg)}
.aw-sn-icon-btn{display:inline-flex;flex:none;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.aw-sn-body{border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.aw-sn-scroll{max-height:min(460px,55dvh);overflow-y:auto;overscroll-behavior:contain;padding:12px 14px}
.aw-sn-prose{font-size:var(--dsh-content-font-size-secondary,13px);line-height:1.6;color:var(--dsw-alias-label-primary);min-width:0;overflow-wrap:anywhere}
.aw-sn-prose>:first-child{margin-top:0}
.aw-sn-prose>:last-child{margin-bottom:0}
.aw-sn-fallback{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
.aw-sn-images,.aw-sn-extra{margin-top:10px}
.aw-sn-guidance{margin-top:12px;padding-top:10px;border-top:.5px dashed var(--dsw-alias-border-l2);font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.aw-sn-guidance-label{display:block;font-weight:500;color:var(--dsw-alias-label-caption);margin-bottom:4px}
.aw-sn-guidance-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.aw-sn-more{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;padding:7px 14px;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-secondary)}
.aw-sn-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;padding:6px 10px 6px 14px;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.aw-sn-meta{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.aw-sn-meta-title{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.aw-sn-actions{display:flex;align-items:center;flex-wrap:wrap;gap:4px;flex:none}
.aw-sn-btn{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:16px;white-space:nowrap;cursor:pointer}
[role="dialog"].aw-sn-modal{width:min(820px,100%);max-height:100%}
.aw-sn-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.aw-sn-modal-body{padding:2px 2px 4px}
.aw-sn-modal-footer{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;width:100%}
@container (max-width:460px){.aw-sn-preview,.aw-sn-time{display:none}.aw-sn-name{max-width:65%}.aw-sn-foot{padding:6px 10px}}
@media (pointer:coarse){.aw-sn-toggle{min-height:38px}.aw-sn-icon-btn{width:34px;height:34px}.aw-sn-btn{min-height:34px;padding:0 10px}}
@media (prefers-reduced-motion:reduce){.aw-sn-chev{transition:none}}
` },
    },
  }),
})
