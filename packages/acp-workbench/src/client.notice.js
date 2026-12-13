window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.notice.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { MarkdownText, extractMarkdownPlainText } = require('@deepseek-ai/dsh-client-ui-primitives')

    const COPY = {
      en: {
        bgDone: 'Background done',
        timeout: 'Timed out',
        queued: 'Queued',
        notice: 'ACP notice',
        parent: 'Lead conversation',
        noClosing: 'No closing message',
        session: 'Session',
      },
      zh: {
        bgDone: '后台已完成',
        timeout: '等待超时',
        queued: '已排入队列',
        notice: 'ACP 通知',
        parent: '主对话',
        noClosing: '未留下收尾回复',
        session: '会话',
      },
    }

    const ACP_BG_DONE_RE = /^Subagent\s+(.+?)\s+\(([^)]+)\)\s+finished its pending background work(?: and settled\.?(?:\s*Latest response:\s*([\s\S]*))?| and is now idle\.?)$/iu
    const ACP_BG_TIMEOUT_RE = /^Subagent\s+(.+?)\s+\(([^)]+)\)\s+ended an earlier turn with pending\s+/iu
    const ACP_FOLLOWUP_RE = /^DSH accepted follow-up\s+\S+\s+for ACP agent\s+([^.\r\n]+)/iu
    const OPAQUE_SESSION_ID_RE = /^(?:session-)?[0-9a-f]{8}-[0-9a-f]{4}-/iu
    const MAX_READING_CHARS = 20_000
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

    function compactId(value) {
      const trimmed = String(value || '').trim()
      if (!OPAQUE_SESSION_ID_RE.test(trimmed)) return trimmed
      const bare = trimmed.startsWith('session-') ? trimmed.slice('session-'.length) : trimmed
      return `#${bare.slice(0, 8)}`
    }

    function asSubagentMode(mode) {
      return mode === 'one-shot' || mode === 'continuable' || mode === 'unknown' ? mode : undefined
    }

    function singleLineSummary(text) {
      if (typeof text !== 'string' || !text.trim()) return undefined
      const sample = text.slice(0, 600)
      let plain = typeof extractMarkdownPlainText === 'function' ? extractMarkdownPlainText(sample) : sample
      plain = String(plain)
        .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
        .replace(/^\s*[-*_]{3,}\s*$/gmu, ' ')
        .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+)/gmu, '')
        .replace(/\*{1,3}|_{2,3}|~~|[`|]/gu, '')
        .replace(/\s+/gu, ' ')
        .trim()
      if (!plain) return undefined
      if (plain.length <= 140) return plain
      return `${plain.slice(0, 139).trimEnd()}…`
    }

    function parseAcpDeliveryNotice(node) {
      if (!node || typeof node !== 'object') return null
      const source = node.source
      if (!source || typeof source !== 'object' || source.kind !== 'acp-delivery') return null
      const content = Array.isArray(node.content) ? node.content : EMPTY_LIST
      const textBlocks = []
      for (const block of content) {
        if (block && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string') {
          textBlocks.push(block.text)
        }
      }
      const fullText = joinTextParts(textBlocks)
      const summaryText = typeof source.summary === 'string' ? source.summary.trim() : ''

      const doneMatch = ACP_BG_DONE_RE.exec(fullText)
      if (doneMatch) {
        const bodyText = (doneMatch[3] || '').trim()
        return {
          variant: 'bg-done',
          stateDot: 'done',
          icon: 'subagent',
          statusKey: 'bgDone',
          statusTone: 'success',
          agentSlug: doneMatch[1].trim(),
          senderSessionId: doneMatch[2].trim(),
          bodyText,
          summaryText,
          fullText,
          stripped: true,
          noClosingMessage: !bodyText,
        }
      }

      const timeoutMatch = ACP_BG_TIMEOUT_RE.exec(fullText)
      if (timeoutMatch) {
        return {
          variant: 'timeout',
          stateDot: 'warning',
          icon: 'subagent',
          statusKey: 'timeout',
          statusTone: 'warning',
          agentSlug: timeoutMatch[1].trim(),
          senderSessionId: timeoutMatch[2].trim(),
          bodyText: fullText,
          summaryText,
          fullText,
          stripped: false,
          noClosingMessage: false,
        }
      }

      const queuedMatch = ACP_FOLLOWUP_RE.exec(fullText)
      if (queuedMatch) {
        const slug = queuedMatch[1].trim()
        return {
          variant: 'queued',
          stateDot: undefined,
          icon: 'agent',
          statusKey: 'queued',
          statusTone: 'info',
          agentSlug: slug,
          senderSessionId: OPAQUE_SESSION_ID_RE.test(slug) ? slug : '',
          bodyText: fullText,
          summaryText,
          fullText,
          stripped: false,
          noClosingMessage: false,
        }
      }

      return {
        variant: 'notice',
        stateDot: undefined,
        icon: 'subagent',
        statusKey: 'notice',
        statusTone: 'neutral',
        agentSlug: '',
        senderSessionId: '',
        bodyText: fullText || summaryText,
        summaryText,
        fullText,
        stripped: false,
        noClosingMessage: !fullText && !summaryText,
      }
    }

    function resolveLang(snap) {
      const raw = typeof snap === 'string' ? snap : (snap?.active ?? snap?.locale ?? '')
      return typeof raw === 'string' && raw.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    function createAcpEventNotice({ ctx, useT, useDiffLabels, shallowEqual }) {
      const subscribeLocale = fn => ctx.locale.subscribe(fn)
      const getLocaleSnapshot = () => ctx.locale.getSnapshot()

      const AcpEventNotice = memoComp(function AcpEventNotice({
        role,
        node,
        defaultModel,
        disclosure,
        inBatch,
        sessionId,
        useSessions,
        renderFactorySlot,
      }) {
        const parsed = React.useMemo(() => parseAcpDeliveryNotice(node), [node])
        const tt = useT()
        const labels = useDiffLabels()
        const localeSnap = React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
        const lang = resolveLang(localeSnap)
        const nt = key => COPY[lang]?.[key] ?? COPY.en[key] ?? key
        const mdLabels = React.useMemo(() => ({
          code: { copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels },
          footnotes: '',
        }), [labels])

        const readSessions = typeof useSessions === 'function' ? useSessions : useNoSessions
        const senderSessionId = parsed?.senderSessionId || ''
        const agentSlug = parsed?.agentSlug || ''
        const resolved = readSessions(state => {
          if (!senderSessionId && !agentSlug) return null
          const byId = state?.byId
          const catalog = state?.projectionsBySession?.[sessionId]?.values?.subagentCatalog
          const list = Array.isArray(catalog) ? catalog : EMPTY_LIST
          let entry = senderSessionId ? list.find(item => item?.id === senderSessionId) : null
          if (!entry && agentSlug) {
            entry = list.find(item => item?.id === agentSlug || item?.name === agentSlug || item?.label === agentSlug) || null
          }
          const targetId = senderSessionId || entry?.id || (agentSlug && byId?.[agentSlug] ? agentSlug : '')
          if (!targetId) return null
          const senderSummary = byId?.[targetId]
          const selfSummary = byId?.[sessionId]
          const isParent = Boolean(
            (selfSummary?.origin === 'subagent' && selfSummary.parentId === targetId)
            || agentSlug.toLowerCase() === 'lead',
          )
          return {
            sessionId: targetId,
            title: senderSummary?.displayTitle || senderSummary?.title || '',
            label: entry?.label || entry?.name || '',
            mode: entry?.mode || (entry ? 'continuable' : ''),
            parentId: senderSummary?.origin === 'subagent' ? (senderSummary.parentId || sessionId) : (isParent ? '' : sessionId),
            isParent,
          }
        }, shallowEqual)

        if (!parsed || typeof renderFactorySlot !== 'function') return null

        const targetSessionId = resolved?.sessionId || senderSessionId
        const isParent = Boolean(resolved?.isParent || agentSlug.toLowerCase() === 'lead')
        const readableSlug = agentSlug && !OPAQUE_SESSION_ID_RE.test(agentSlug) ? agentSlug : ''
        const readableLabel = resolved?.label && !OPAQUE_SESSION_ID_RE.test(resolved.label) ? resolved.label : ''
        const readableTitle = resolved?.title && !OPAQUE_SESSION_ID_RE.test(resolved.title) ? resolved.title : ''
        const displayName = isParent
          ? nt('parent')
          : (readableLabel || readableSlug || readableTitle || resolved?.label || (targetSessionId ? compactId(targetSessionId) : '') || defaultModel?.entity || tt('childTag'))
        const secondaryTitle = readableTitle && readableTitle !== displayName ? readableTitle : ''

        let target
        if (targetSessionId && resolved?.mode !== 'external') {
          target = isParent
            ? { sessionId: targetSessionId, label: displayName, preferAside: false }
            : {
              sessionId: targetSessionId,
              parentSessionId: resolved?.parentId || sessionId,
              subagentMode: asSubagentMode(resolved?.mode) ?? 'continuable',
              label: displayName,
              preferAside: true,
            }
        }

        const markdown = parsed.bodyText || (parsed.noClosingMessage ? nt('noClosing') : (defaultModel?.markdown ?? defaultModel?.rawText ?? ''))
        const summary = parsed.noClosingMessage
          ? nt('noClosing')
          : (singleLineSummary(parsed.variant === 'timeout' ? (parsed.summaryText || parsed.bodyText) : parsed.bodyText)
            ?? singleLineSummary(parsed.summaryText)
            ?? defaultModel?.summary)
        const rawText = defaultModel?.rawText ?? parsed.fullText
        const metadata = secondaryTitle
          ? [{ label: nt('session'), value: secondaryTitle, ...(target ? { target } : {}) }]
          : defaultModel?.metadata

        const model = {
          ...defaultModel,
          sourceKind: 'acp-delivery',
          stateDot: parsed.stateDot,
          icon: parsed.icon,
          entity: displayName,
          statusLabel: nt(parsed.statusKey),
          statusTone: parsed.statusTone,
          summary,
          time: role === 'turn-trigger' ? (node.time ?? defaultModel?.time) : undefined,
          markdown,
          rawText,
          hasReadableView: parsed.stripped || markdown !== rawText,
          metadata,
          target,
          renderedForm: parsed.variant === 'bg-done' ? 'notice' : (defaultModel?.renderedForm ?? null),
          expandable: true,
        }

        const readingText = markdown.length > MAX_READING_CHARS ? `${markdown.slice(0, MAX_READING_CHARS)}\n…` : markdown
        const body = role === 'context' && readingText && MarkdownText
          ? h(MarkdownText, { text: readingText, labels: mdLabels, variant: 'compact' })
          : undefined

        return renderFactorySlot('conversation.chat.event-notice.shell', {
          role: role || 'context',
          node,
          model,
          disclosure,
          body,
          inBatch,
        })
      })

      return { AcpEventNotice }
    }

    return { createAcpEventNotice, parseAcpDeliveryNotice, COPY }
  },
})
