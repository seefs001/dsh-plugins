window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.qa.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, DisclosureRow, Input, InspectButton, Tag, TextShimmer, Tooltip, UserMessageBubble, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconChevronUpOutlineRegular, IconCloseOutlineRegular, IconCopyOutlineRegular, IconEditOutlineRegular, IconQuestionOutlineRegular, IconRightUpOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const EMPTY = []
    const isPlainObj = value => Boolean(value && typeof value === 'object' && !Array.isArray(value))
    const firstText = (...values) => values.find(value => typeof value === 'string' && value.trim() !== '')
    const memoComp = fn => (typeof React.memo === 'function' ? React.memo(fn) : fn)

    const QuestionGlyph = IconQuestionOutlineRegular ?? function QuestionFallback({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, 'aria-hidden': true },
        h('circle', { cx: 8, cy: 8, r: 6 }),
        h('path', { d: 'M6.4 6.2a1.7 1.7 0 1 1 2.7 1.4c-.6.4-1.1.8-1.1 1.6m0 2h.01' }))
    }
    const CopyGlyph = IconCopyOutlineRegular ?? function CopyFallback({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, 'aria-hidden': true },
        h('rect', { x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.5 }),
        h('path', { d: 'M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5' }))
    }
    const BubbleSurface = UserMessageBubble ?? function BubbleFallback({ className, children }) {
      return h('div', { className: `aw-qa-bubble-fb${className ? ` ${className}` : ''}` }, children)
    }

    const COPY = {
      en: {
        rowTitle: 'Asked user',
        answeredSingle: 'Answered',
        answeredCount: 'Answered {answered}/{total}',
        skipped: 'Skipped',
        cancelled: 'Cancelled',
        declined: 'Declined',
        interrupted: 'Interrupted',
        unrecorded: 'Answer not recorded',
        unrecordedHint: 'This earlier session did not record the selected answer.',
        cancelledHint: 'You dismissed this question set.',
        interruptedHint: 'This question set was interrupted before an answer arrived.',
        customTag: 'Note',
        showOptions: 'Options',
        hideOptions: 'Hide options',
        allOptions: 'All options ({n})',
        reviewPanel: 'Review',
        copy: 'Copy Q&A',
        copied: 'Copied',
        answerPrefix: 'Answer: ',
        replyAria: 'Questions and answers',
        waiting: 'Waiting for answer',
        expired: 'Request expired',
        urlConfirmed: 'Confirmed',
        recommended: 'Recommended',
        inspect: 'Inspect',
        question: 'Question from the agent',
        urlElicitation: 'External link confirmation',
      },
      zh: {
        rowTitle: '询问用户',
        answeredSingle: '已回答',
        answeredCount: '已回答 {answered}/{total}',
        skipped: '已跳过',
        cancelled: '已取消',
        declined: '已拒绝',
        interrupted: '已中断',
        unrecorded: '未记录回答',
        unrecordedHint: '该早期会话未记录所选答案。',
        cancelledHint: '你放弃了这组问题。',
        interruptedHint: '这组问题在回答前被中断。',
        customTag: '补充',
        showOptions: '查看选项',
        hideOptions: '收起选项',
        allOptions: '全部选项 ({n})',
        reviewPanel: '查看详情',
        copy: '复制问答',
        copied: '已复制',
        answerPrefix: '回答：',
        replyAria: '问题与回答',
        waiting: '等待回答',
        expired: '请求已过期',
        urlConfirmed: '已确认',
        recommended: '推荐',
        inspect: '检查',
        question: 'Agent 提问',
        urlElicitation: '外部链接确认',
      },
    }

    function parseRecommendedLabel(raw) {
      const text = typeof raw === 'string' ? raw : ''
      const lead = /^\s*(?:\((?:recommended|推荐)\)|（(?:recommended|推荐)）)\s*/iu
      const trail = /\s*(?:\((?:recommended|推荐)\)|（(?:recommended|推荐)）)\s*$/iu
      if (lead.test(text)) return { label: text.replace(lead, '').trim(), recommended: true }
      if (trail.test(text)) return { label: text.replace(trail, '').trim(), recommended: true }
      return { label: text, recommended: false }
    }

    function parseJsonSafe(text) {
      if (typeof text !== 'string' || !text.trim().startsWith('{')) return null
      try {
        const parsed = JSON.parse(text)
        return isPlainObj(parsed) ? parsed : null
      } catch {
        return null
      }
    }

    function resultTextOf(block) {
      if (!block || !('kind' in block)) return null
      const parts = []
      for (const item of block.content ?? EMPTY) {
        if (item?.type === 'text' && typeof item.text === 'string') parts.push(item.text)
        else if (item) parts.push(JSON.stringify(item, null, 2))
      }
      if (!parts.length && block.error !== undefined) parts.push(`${block.error.name ?? 'Error'}: ${block.error.code ?? ''}`)
      return parts.join('\n') || null
    }

    function parseQaQuestions(raw) {
      const parsed = typeof raw === 'string' ? parseJsonSafe(raw) : (isPlainObj(raw) ? raw : null)
      if (!parsed || !Array.isArray(parsed.questions) || !parsed.questions.length) return null
      const seen = new Set()
      const out = []
      for (const item of parsed.questions) {
        if (!isPlainObj(item) || typeof item.id !== 'string' || typeof item.question !== 'string' || seen.has(item.id)) return null
        seen.add(item.id)
        const options = Array.isArray(item.options)
          ? item.options.filter(o => isPlainObj(o) && typeof o.label === 'string' && o.label.trim()).map(o => ({
            label: o.label.trim(),
            ...(typeof o.description === 'string' && o.description.trim() ? { description: o.description.trim() } : {}),
          }))
          : undefined
        out.push({
          id: item.id,
          question: item.question,
          ...(typeof item.header === 'string' && item.header.trim() ? { header: item.header.trim() } : {}),
          ...(typeof item.detail === 'string' && item.detail.trim() ? { detail: item.detail.trim() } : {}),
          ...(options?.length ? { options } : {}),
          ...(typeof item.multi_select === 'boolean' ? { multiSelect: item.multi_select } : typeof item.multiSelect === 'boolean' ? { multiSelect: item.multiSelect } : {}),
        })
      }
      return out
    }

    function parseQaAnswers(text) {
      const parsed = parseJsonSafe(text)
      if (!parsed || parsed.pending === true || !Array.isArray(parsed.answers)) return null
      const out = []
      for (const item of parsed.answers) {
        if (!isPlainObj(item) || typeof item.id !== 'string' || !Array.isArray(item.selected) || !item.selected.every(v => typeof v === 'string')) return null
        if (item.custom !== undefined && typeof item.custom !== 'string') return null
        out.push({
          id: item.id,
          selected: item.selected,
          ...(typeof item.custom === 'string' && item.custom.trim() ? { custom: item.custom.trim() } : {}),
        })
      }
      return out
    }

    function matchOptionSelected(optionLabel, selectedList) {
      if (!selectedList?.length) return false
      const stripped = parseRecommendedLabel(optionLabel).label
      return selectedList.some(val => val === optionLabel || parseRecommendedLabel(val).label === stripped)
    }

    function formatQaCopy(items, tt) {
      return items.map(item => {
        const heading = item.header && item.header !== item.question ? `${item.header} · ${item.question}` : item.question
        const vals = [...(item.selected ?? []).map(v => parseRecommendedLabel(v).label), ...(item.custom ? [item.custom] : [])]
        return `${heading}\n${vals.length ? `${tt('answerPrefix')}${vals.join(' / ')}` : tt('skipped')}`
      }).join('\n\n')
    }

    function findTurnQuestionMeta(node, callId) {
      const steps = node?.location?.turn?.steps
      if (!Array.isArray(steps) || !callId) return null
      for (const step of steps) {
        const data = step?.data?.get?.('assistant-step')
        for (const blk of data?.blocks ?? EMPTY) {
          if (blk?.kind === 'tool-call' && blk.callId === callId && typeof blk.argsRaw === 'string') {
            return parseQaQuestions(blk.argsRaw)
          }
        }
      }
      return null
    }

    function rawInteractionQuestions(row) {
      if (Array.isArray(row.questions) && row.questions.length) return row.questions
      const data = row.data
      if (!data) return EMPTY
      if (data.kind === 'question') {
        return (data.params?.questions ?? EMPTY).map((q, i) => ({
          id: q.id ?? `q_${i + 1}`,
          question: q.prompt ?? q.title ?? q.id ?? '',
          header: data.params?.title || undefined,
          detail: q.description || undefined,
          options: (q.options ?? EMPTY).map(o => ({ label: o.label ?? o.id, description: o.description || undefined })),
        }))
      }
      if (data.kind === 'url') {
        return [{ id: 'url', question: data.params?.message || '', detail: data.params?.url || undefined }]
      }
      if (data.kind === 'form') {
        const props = data.params?.requestedSchema?.properties
        if (!isPlainObj(props)) return EMPTY
        const keys = Object.keys(props)
        const consumed = new Set()
        const out = []
        for (const key of keys) {
          if (consumed.has(key)) continue
          const prop = props[key]
          if (!isPlainObj(prop)) continue
          if ((prop.oneOf || prop.enum || prop.items) && isPlainObj(props[`${key}_other`]) && props[`${key}_other`].type === 'string') {
            consumed.add(`${key}_other`)
          }
          const list = prop.oneOf ?? prop.items?.anyOf ?? prop.enum ?? prop.items?.enum
          const options = Array.isArray(list) ? list.map(v => typeof v === 'string' ? { label: v } : { label: v?.title ?? v?.const ?? '', description: v?.description || undefined }).filter(o => o.label) : undefined
          out.push({ id: key, question: prop.title ?? key, detail: prop.description || undefined, ...(options?.length ? { options } : {}) })
        }
        return out
      }
      return EMPTY
    }

    function createQaViews({ ctx, useT, PreviewDisclosure, findBaseToolView, askPriority }) {
      function useQaT() {
        const snap = React.useSyncExternalStore(
          listener => ctx.locale.subscribe(listener),
          () => ctx.locale.getSnapshot(),
        )
        const active = typeof snap?.active === 'string' && snap.active.startsWith('zh') ? 'zh' : 'en'
        return React.useCallback((key, params) => {
          const table = COPY[active] ?? COPY.en
          const template = table[key] ?? COPY.en[key] ?? key
          if (!params) return template
          return template.replace(/\{(\w+)\}/gu, (m, name) => (name in params ? String(params[name]) : m))
        }, [active])
      }

      function useSafeClipboard(text) {
        const [copied, setCopied] = React.useState(false)
        const timerRef = React.useRef(null)
        React.useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])
        const onCopy = React.useCallback(() => {
          if (!text || typeof writeClipboard !== 'function') return
          void Promise.resolve(writeClipboard(text)).then(ok => {
            if (!ok) return
            setCopied(true)
            if (timerRef.current) clearTimeout(timerRef.current)
            timerRef.current = setTimeout(() => setCopied(false), 1800)
          }).catch(() => {})
        }, [text])
        return { copied, onCopy }
      }

      function QaOptionsList({ options, selected, tt }) {
        if (!options?.length) return null
        return h('ul', { className: 'aw-qa-opts' }, options.map((opt, idx) => {
          const picked = matchOptionSelected(opt.label, selected)
          const parsed = parseRecommendedLabel(opt.label)
          return h('li', { key: `${idx}:${opt.label}`, className: 'aw-qa-opt', 'data-picked': picked || undefined },
            h('span', { className: 'aw-qa-opt-mark', 'aria-hidden': true },
              picked ? h(IconCheckOutlineRegular, { size: 12 }) : String(idx + 1)),
            h('span', { className: 'aw-qa-opt-copy' },
              h('span', { className: 'aw-qa-opt-line' },
                h('span', { className: 'aw-qa-opt-label' }, parsed.label),
                parsed.recommended ? h('span', { className: 'aw-qa-rec' }, tt('recommended')) : null),
              opt.description ? h('span', { className: 'aw-qa-opt-desc' }, opt.description) : null))
        }))
      }

      function QaTranscriptItems({ items, showAnswers = true, defaultShowOptions = false, forceShowOptions = false, hidePerItemToggle = false, tt }) {
        const [openOpts, setOpenOpts] = React.useState(() => new Set())
        const toggleOpt = id => setOpenOpts(prev => {
          const next = new Set(prev)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
        const multi = items.length > 1
        return h('div', { className: 'aw-qa-list' }, items.map((item, idx) => {
          const selected = item.selected ?? EMPTY
          const custom = item.custom ?? ''
          const hasOpts = Array.isArray(item.options) && item.options.length > 0
          const optsOpen = forceShowOptions || (!hidePerItemToggle && (defaultShowOptions ? !openOpts.has(item.id) : openOpts.has(item.id)))
          return h('div', { key: item.id || idx, className: 'aw-qa-item' },
            h('div', { className: 'aw-qa-qrow' },
              multi ? h('span', { className: 'aw-qa-idx', 'aria-hidden': true }, String(idx + 1)) : null,
              h('div', { className: 'aw-qa-qcol' },
                item.header && item.header !== item.question ? h('span', { className: 'aw-qa-hdr' }, item.header) : null,
                h('div', { className: 'aw-qa-q' }, item.question),
                item.detail ? h('div', { className: 'aw-qa-detail' }, item.detail) : null)),
            showAnswers ? h('div', { className: 'aw-qa-ans' },
              selected.length === 0 && !custom
                ? h('span', { className: 'aw-qa-skipped' }, tt('skipped'))
                : h(React.Fragment, null,
                  selected.map((val, sIdx) => h('span', { key: `${sIdx}:${val}`, className: 'aw-qa-choice' },
                    h(IconCheckOutlineRegular, { size: 12 }),
                    h('span', null, parseRecommendedLabel(val).label))),
                  custom ? h('span', { className: 'aw-qa-custom' },
                    h(IconEditOutlineRegular, { size: 12 }),
                    selected.length > 0 ? h('span', { className: 'aw-qa-custom-tag' }, tt('customTag')) : null,
                    h('span', null, custom)) : null)) : null,
            hasOpts && !hidePerItemToggle && !forceShowOptions ? h('div', { className: 'aw-qa-opt-bar' },
              h('button', {
                type: 'button', className: 'aw-qa-opt-btn', 'aria-expanded': optsOpen,
                onClick: () => toggleOpt(item.id),
              },
              h('span', null, tt('allOptions', { n: item.options.length })),
              h(IconChevronDownOutlineRegular, { size: 11, className: 'aw-qa-opt-chev', 'data-open': optsOpen || undefined }))) : null,
            hasOpts && optsOpen ? h(QaOptionsList, { options: item.options, selected: showAnswers ? selected : EMPTY, tt }) : null)
        }))
      }

      const QuestionReplyView = memoComp(function QuestionReplyView({ node }) {
        const tt = useQaT()
        const data = node?.data
        const [showOpts, setShowOpts] = React.useState(false)
        const metaQuestions = React.useMemo(() => findTurnQuestionMeta(node, data?.callId), [node, data?.callId])
        const items = React.useMemo(() => {
          const qs = Array.isArray(data?.questions) ? data.questions : EMPTY
          const ansList = Array.isArray(data?.answers) ? data.answers : EMPTY
          const byId = new Map(ansList.map(a => [a.id, a]))
          const metaById = new Map((metaQuestions ?? EMPTY).map(q => [q.id, q]))
          return qs.map(q => {
            const ans = byId.get(q.id)
            const meta = metaById.get(q.id)
            return {
              id: q.id,
              question: q.question,
              header: q.header ?? meta?.header,
              detail: meta?.detail,
              options: meta?.options,
              selected: Array.isArray(ans?.selected) ? ans.selected : EMPTY,
              custom: typeof ans?.custom === 'string' && ans.custom.trim() ? ans.custom.trim() : '',
            }
          })
        }, [data, metaQuestions])
        const hasAnyOptions = items.some(it => Array.isArray(it.options) && it.options.length > 0)
        const answeredCount = items.filter(it => it.selected.length > 0 || it.custom !== '').length
        const copyText = React.useMemo(() => (items.length ? formatQaCopy(items, tt) : (data?.text ?? '')), [items, data?.text, tt])
        const { copied, onCopy } = useSafeClipboard(copyText)
        const timeText = React.useMemo(() => {
          if (!Number.isFinite(data?.time)) return ''
          try { return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }).format(data.time) } catch { return '' }
        }, [data?.time])
        if (!data) return null
        const headLabel = items.length > 1
          ? tt('answeredCount', { answered: answeredCount, total: items.length })
          : tt('answeredSingle')
        return h('div', {
          className: 'acpw aw-qr-row',
          'data-question-reply': data.callId,
          'data-reply-outcome': data.outcome,
          role: 'group',
          'aria-label': tt('replyAria'),
        },
        h('div', { className: 'aw-qr-width' },
          h(BubbleSurface, { className: 'aw-qr-bubble' },
            items.length === 0
              ? h('p', { className: 'aw-qa-raw' }, data.text)
              : h('div', { className: 'aw-qr-inner' },
                h('div', { className: 'aw-qr-head' },
                  h(QuestionGlyph, { size: 13 }),
                  h('span', null, headLabel)),
                h(QaTranscriptItems, { items, showAnswers: true, forceShowOptions: showOpts, hidePerItemToggle: true, tt })))),
        h('div', { className: 'aw-qr-actions' },
          timeText ? h('span', { className: 'aw-qr-time' }, timeText) : null,
          hasAnyOptions ? h('button', {
            type: 'button',
            className: 'aw-qr-pill',
            'aria-expanded': showOpts,
            onClick: () => setShowOpts(v => !v),
          }, tt(showOpts ? 'hideOptions' : 'showOptions')) : null,
          h(Tooltip, { label: tt(copied ? 'copied' : 'copy'), side: 'bottom', portal: true },
            h('button', {
              type: 'button',
              className: 'aw-qr-act',
              'aria-label': tt(copied ? 'copied' : 'copy'),
              onClick: onCopy,
            }, h(copied ? IconCheckOutlineRegular : CopyGlyph, { size: 14 })))))
      })

      function AskQuestionRow(props) {
        const { selfComp, ...rowProps } = props
        const tt = useQaT()
        const localeRev = React.useSyncExternalStore(
          listener => ctx.locale.subscribe(listener),
          () => ctx.locale.getSnapshot()?.revision ?? 0,
        )
        const { expanded, toggle } = rowProps.useDisclosure()
        const { phase, block, inspect, sessionId, callId, useProjection } = rowProps
        const useReadProjection = typeof useProjection === 'function' ? useProjection : () => undefined
        const answerable = Boolean(useReadProjection('userQuestions', view => view?.active?.some(row => row.callId === callId) ?? false))
        const settled = useReadProjection('userQuestions', view => view?.settled?.find(row => row.callId === callId))
        const rawArgs = ('kind' in block ? block.call?.argsRaw : block.argsRaw) ?? ''
        const questions = React.useMemo(() => parseQaQuestions(rawArgs), [rawArgs])
        const resultText = 'kind' in block ? resultTextOf(block) : null
        const parsedRes = React.useMemo(() => (resultText ? parseJsonSafe(resultText) : null), [resultText])
        const isPendingRes = Boolean(parsedRes && parsedRes.pending === true && typeof parsedRes.callId === 'string')
        const code = 'kind' in block ? block.error?.code : undefined
        const isRunning = phase === 'preparing' || !('kind' in block)
        const shouldDelegate = isRunning || answerable || isPendingRes || !questions
        const base = shouldDelegate ? findBaseToolView('ask_user_question', selfComp, askPriority) : undefined
        const baseInjected = React.useMemo(() => {
          if (!base) return undefined
          const injectFn = base.inject ?? base.options?.inject
          const injected = typeof injectFn === 'function' ? injectFn(sessionId) : undefined
          return injected && typeof injected === 'object' ? injected : undefined
        }, [base, sessionId])
        const baseProps = React.useMemo(() => {
          if (!base) return null
          const baseLocale = base.locale ?? base.options?.locale
          const boundT = baseLocale ? ctx.locale.bind(baseLocale) : undefined
          const baseT = boundT ? (key, params) => boundT(key, params) : undefined
          if (!baseInjected && !baseT) return null
          return { ...baseInjected, ...(baseT ? { t: baseT } : undefined) }
        }, [base, baseInjected, localeRev])
        const answers = React.useMemo(() => {
          if (Array.isArray(settled?.answers) && settled.answers.length) return settled.answers
          return resultText ? parseQaAnswers(resultText) : null
        }, [settled, resultText])
        const isCancelled = code === 'ASK_CANCELLED'
        const isAborted = code === 'ASK_ABORTED' || code === 'ABORTED' || code === 'interrupted'
        const items = React.useMemo(() => {
          if (!questions) return EMPTY
          const byId = new Map((answers ?? EMPTY).map(a => [a.id, a]))
          return questions.map(q => {
            const ans = byId.get(q.id)
            return {
              ...q,
              selected: Array.isArray(ans?.selected) ? ans.selected : EMPTY,
              custom: typeof ans?.custom === 'string' && ans.custom.trim() ? ans.custom.trim() : '',
            }
          })
        }, [questions, answers])
        const copyText = React.useMemo(() => formatQaCopy(items, tt), [items, tt])
        const { copied, onCopy } = useSafeClipboard(copyText)
        if (shouldDelegate) {
          return base ? h(base.component, { ...rowProps, ...baseProps }) : null
        }
        const isLegacyUnrecorded = !isCancelled && !isAborted && !answers
        const answeredCount = items.filter(it => it.selected.length > 0 || it.custom !== '').length
        const firstAnsweredItem = items.find(it => it.selected.length > 0 || it.custom !== '')
        const firstAns = firstText(
          firstAnsweredItem?.selected?.[0] && parseRecommendedLabel(firstAnsweredItem.selected[0]).label,
          firstAnsweredItem?.custom,
        )
        let badgeText = ''
        let summaryText = ''
        let rowState = 'ok'
        if (isCancelled) {
          badgeText = tt('cancelled')
          summaryText = badgeText
        } else if (isAborted) {
          badgeText = tt('interrupted')
          summaryText = badgeText
          rowState = 'stopped'
        } else if (isLegacyUnrecorded) {
          badgeText = tt('unrecorded')
          summaryText = firstText(items[0]?.question) ? `${badgeText} · ${items[0].question}` : badgeText
        } else {
          badgeText = items.length > 1
            ? tt('answeredCount', { answered: answeredCount, total: items.length })
            : (answeredCount ? tt('answeredSingle') : tt('skipped'))
          summaryText = firstAns ? `${badgeText} · ${firstAns}` : badgeText
        }
        const hasReview = Boolean(!isCancelled && !isAborted && answers && items.some(it => it.options?.length) && ctx.get('userQuestionPanels')?.review)
        const openReview = event => {
          event.stopPropagation()
          const ok = ctx.get('userQuestionPanels')?.review?.(sessionId, callId, { questions, answers })
          if (!ok) toggle()
        }
        const hintText = isCancelled ? tt('cancelledHint') : isAborted ? tt('interruptedHint') : isLegacyUnrecorded ? tt('unrecordedHint') : ''
        return h('div', { className: 'acpw aw-tv-card', 'data-inspect-scope': '', 'data-tool': 'ask_user_question', 'data-state': rowState },
          h(DisclosureRow, {
            rowClassName: 'aw-tv-row',
            icon: h(QuestionGlyph, { size: 14 }),
            title: tt('rowTitle'),
            running: false,
            open: expanded,
            expandable: true,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: toggle,
            collapsedContent: h(React.Fragment, null,
              summaryText ? h(React.Fragment, null,
                h('span', { className: 'aw-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: rowState === 'stopped' ? 'aw-tv-summary aw-tv-stopped' : 'aw-tv-summary', title: summaryText }, h(TextShimmer, null, summaryText))) : null,
              hasReview ? h('button', {
                type: 'button',
                className: 'aw-qa-row-btn',
                onClick: openReview,
                onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') event.stopPropagation() },
              }, h(QuestionGlyph, { size: 12 }), h('span', null, tt('reviewPanel'))) : null),
          },
          expanded ? h('div', { className: 'aw-tv-body' },
            h('div', { className: 'aw-qa-card' },
              h('div', { className: 'aw-qa-card-head' },
                h('span', { className: 'aw-qa-status', 'data-tone': rowState === 'stopped' ? 'warn' : (isLegacyUnrecorded || isCancelled ? 'muted' : 'ok') }, badgeText),
                !isLegacyUnrecorded && !isCancelled && !isAborted ? h('button', {
                  type: 'button', className: 'aw-qa-copy-btn', onClick: onCopy,
                }, h(copied ? IconCheckOutlineRegular : CopyGlyph, { size: 12 }), h('span', null, tt(copied ? 'copied' : 'copy'))) : null),
              hintText ? h('p', { className: 'aw-qa-hint' }, hintText) : null,
              h(QaTranscriptItems, { items, showAnswers: !isLegacyUnrecorded && !isCancelled && !isAborted, defaultShowOptions: isLegacyUnrecorded || isCancelled || isAborted, tt })),
            inspect ? h(InspectButton, { label: tt('inspect'), onClick: inspect }) : null) : null))
      }

      function QuestionHistory({ row, receipt, live }) {
        const tt = useQaT()
        const [open, setOpen] = React.useState(false)
        const kind = row.interaction ?? row.data?.kind
        const questions = React.useMemo(() => rawInteractionQuestions(row), [row])
        const rData = receipt?.data ?? receipt
        const isExpired = receipt?.kind === 'expired' || receipt?.type === 'interaction-expired'
        const action = rData?.formAction ?? rData?.result?.action
        const outcome = rData?.outcome ?? rData?.result?.outcome?.outcome
        const answers = Array.isArray(rData?.answers) ? rData.answers : EMPTY
        const items = React.useMemo(() => {
          if (questions.length) {
            return questions.map((q, i) => {
              const ans = answers.find(a => (a.id && a.id === q.id) || (a.prompt && a.prompt === q.question)) ?? answers[i]
              const selected = Array.isArray(ans?.selected) ? ans.selected : (Array.isArray(ans?.choices) ? ans.choices : EMPTY)
              const custom = typeof ans?.custom === 'string' && ans.custom ? ans.custom : undefined
              return { ...q, selected, ...(custom ? { custom } : {}) }
            })
          }
          return answers.map((a, i) => ({
            id: a.id ?? `a_${i}`,
            question: a.prompt ?? `Q${i + 1}`,
            header: a.header,
            selected: Array.isArray(a.selected) ? a.selected : (Array.isArray(a.choices) ? a.choices : EMPTY),
            ...(typeof a.custom === 'string' && a.custom ? { custom: a.custom } : {}),
          }))
        }, [questions, answers])
        const answeredCount = items.filter(it => (it.selected?.length ?? 0) > 0 || Boolean(it.custom)).length
        let statusLabel = live && !receipt ? tt('waiting') : ''
        if (isExpired) statusLabel = tt('expired')
        else if (action === 'decline') statusLabel = tt('declined')
        else if (action === 'cancel' || outcome === 'cancelled') statusLabel = tt('cancelled')
        else if (outcome === 'skipped') statusLabel = tt('skipped')
        else if (action === 'accept' || outcome === 'answered' || rData?.completedExternally) {
          statusLabel = kind === 'url' ? tt('urlConfirmed')
            : answers.length > 0
              ? (items.length > 1 ? tt('answeredCount', { answered: answeredCount, total: items.length }) : tt('answeredSingle'))
              : tt('unrecorded')
        }
        const headline = firstText(items[0]?.question, row.title, row.data?.params?.title, row.data?.params?.message) ?? tt(kind === 'url' ? 'urlElicitation' : 'question')
        const firstAns = firstText(items[0]?.selected?.[0] && parseRecommendedLabel(items[0].selected[0]).label, items[0]?.custom)
        const showAnswers = !isExpired && action !== 'cancel' && action !== 'decline' && outcome !== 'cancelled' && (answers.length > 0 || outcome === 'skipped')
        return h('div', { className: 'aw-qa-hist' },
          h('button', { type: 'button', className: 'aw-qa-hist-row', 'aria-expanded': open, onClick: () => setOpen(v => !v) },
            h('span', { className: 'aw-qa-hist-icon', 'aria-hidden': true }, h(QuestionGlyph, { size: 14 })),
            h('span', { className: 'aw-qa-hist-title', title: headline }, headline),
            firstAns && !open ? h('span', { className: 'aw-qa-hist-ans', title: firstAns }, `→ ${firstAns}`) : null,
            statusLabel ? h(Tag, { tone: isExpired ? 'warning' : 'quiet' }, statusLabel) : null,
            h(IconChevronDownOutlineRegular, { size: 12, className: 'aw-permit-chevron', 'data-open': open || undefined })),
          open ? h('div', { className: 'aw-qa-hist-body' },
            items.length > 0
              ? h(QaTranscriptItems, { items, showAnswers, defaultShowOptions: !showAnswers, tt })
              : h('span', { className: 'aw-note' }, tt('unrecordedHint'))) : null)
      }

      function isImeComposing(event) {
        return Boolean(event.nativeEvent?.isComposing || event.keyCode === 229)
      }

      function AnswerField({ variant, value, placeholder, disabled, autoFocus = false, ariaLabel, onChange, onKeyDown }) {
        return h('div', { className: `aw-q-field ${variant === 'inline' ? 'aw-q-inline' : 'aw-q-block'}` },
          h('div', { 'aria-hidden': true, className: 'aw-q-field-mirror' }, `${value}\n`),
          h('textarea', {
            autoFocus: Boolean(autoFocus),
            className: 'aw-q-field-input',
            value,
            disabled,
            rows: 1,
            placeholder,
            'aria-label': ariaLabel,
            onChange,
            onKeyDown,
          }))
      }

      function buildQuestionPages(item) {
        const params = item.params ?? {}
        if (item.kind === 'question') {
          return (params.questions ?? EMPTY).map(question => ({
            id: question.id,
            kind: question.allowMultiple ? 'multiple' : 'single',
            field: null,
            otherField: null,
            eyebrow: params.title || undefined,
            title: question.prompt ?? question.title ?? '',
            description: question.description ?? '',
            required: true,
            choices: (question.options ?? EMPTY).map(option => ({
              value: option.id,
              label: option.label ?? option.id,
              description: option.description ?? '',
            })),
            min: 1,
            max: null,
          }))
        }
        const fields = item.fields ?? EMPTY
        const byId = new Map(fields.map(field => [field.id, field]))
        const consumed = new Set()
        const schemaTitle = firstText(params.requestedSchema?.title)
        const pages = []
        for (const field of fields) {
          if (consumed.has(field.id)) continue
          let otherField = null
          if (field.kind === 'single' || field.kind === 'multiple') {
            const candidate = byId.get(`${field.id}_other`)
            if (candidate && candidate.kind === 'text' && !candidate.required) {
              otherField = candidate
              consumed.add(candidate.id)
            }
          }
          pages.push({
            id: field.id,
            kind: field.kind,
            field,
            otherField,
            eyebrow: schemaTitle || undefined,
            title: field.title,
            description: field.description ?? '',
            required: field.required,
            choices: field.choices ?? EMPTY,
            min: field.min,
            max: field.max,
            integer: field.integer,
          })
        }
        return pages
      }

      function initialQuestionValues(item, pages) {
        const init = new Map()
        for (const page of pages) {
          if (page.field) {
            const f = page.field
            if (f.defaultValue !== undefined) init.set(f.id, f.defaultValue)
            else if (f.kind === 'boolean' && f.required) init.set(f.id, false)
            else if (f.kind === 'single' && page.choices.length && parseRecommendedLabel(page.choices[0].label).recommended) {
              init.set(f.id, page.choices[0].value)
            } else if (f.kind === 'multiple') {
              const rec = page.choices.filter(c => parseRecommendedLabel(c.label).recommended).map(c => c.value)
              if (rec.length) init.set(f.id, rec)
            }
            if (page.otherField?.defaultValue !== undefined) init.set(page.otherField.id, page.otherField.defaultValue)
          } else if (page.kind === 'single' && page.choices.length && parseRecommendedLabel(page.choices[0].label).recommended) {
            init.set(page.id, page.choices[0].value)
          } else if (page.kind === 'multiple') {
            const rec = page.choices.filter(c => parseRecommendedLabel(c.label).recommended).map(c => c.value)
            if (rec.length) init.set(page.id, rec)
          }
        }
        return init
      }

      function validateQuestionPage(item, page, values) {
        if (item.kind === 'question') {
          const v = values.get(page.id)
          const has = page.kind === 'multiple' ? Array.isArray(v) && v.length > 0 : typeof v === 'string' && v.length > 0
          return has ? null : 'qUnanswered'
        }
        const f = page.field
        if (!f) return null
        if (page.otherField && values.has(page.otherField.id)) {
          const ov = values.get(page.otherField.id)
          if (typeof ov !== 'string') return 'qIncomplete'
          const olen = Array.from(ov).length
          if (olen < page.otherField.min || (page.otherField.max != null && olen > page.otherField.max)) return 'qRangeInvalid'
        }
        if (!values.has(f.id)) return f.required ? 'qUnanswered' : null
        const v = values.get(f.id)
        if (f.kind === 'boolean') return typeof v === 'boolean' ? null : 'qIncomplete'
        if (f.kind === 'number') {
          if (typeof v !== 'number' || !Number.isFinite(v) || (f.integer && !Number.isInteger(v))) return 'qRangeInvalid'
          if ((f.min != null && v < f.min) || (f.max != null && v > f.max)) return 'qRangeInvalid'
          return null
        }
        if (f.kind === 'single') return f.choices.some(c => c.value === v) ? null : 'qIncomplete'
        if (f.kind === 'multiple') {
          if (!Array.isArray(v)) return 'qIncomplete'
          if (v.length < f.min || (f.max != null && v.length > f.max)) return 'qRangeInvalid'
          return null
        }
        const len = typeof v === 'string' ? Array.from(v).length : 0
        if (len < f.min || (f.max != null && len > f.max)) return 'qRangeInvalid'
        return null
      }

      function pageHasAnswer(page, values) {
        const v = values.get(page.id)
        const otherText = page.otherField && typeof values.get(page.otherField.id) === 'string'
          ? values.get(page.otherField.id).trim() : ''
        if (page.kind === 'boolean') return values.has(page.id)
        if (page.kind === 'number') return typeof v === 'number' && Number.isFinite(v)
        if (page.kind === 'text') return typeof v === 'string' && v.trim() !== ''
        if (page.kind === 'multiple') return (Array.isArray(v) && v.length > 0) || otherText !== ''
        return (typeof v === 'string' && v !== '') || otherText !== ''
      }

      function QuestionCard({ item, send, disabled, inline, headerMeta, allowAutoFocus = false }) {
        const tt = useT()
        const headingId = React.useId()
        const bodyRef = React.useRef(null)
        const pages = React.useMemo(() => buildQuestionPages(item), [item])
        const [index, setIndex] = React.useState(0)
        const [minimized, setMinimized] = React.useState(false)
        const [values, setValues] = React.useState(() => initialQuestionValues(item, pages))
        const [feedback, setFeedback] = React.useState(null)
        const isForm = item.kind === 'form'
        const params = item.params ?? {}
        const safeIndex = pages.length ? Math.min(index, pages.length - 1) : 0
        const page = pages[safeIndex] ?? null

        const goTo = nextIndex => {
          if (nextIndex === safeIndex) return
          if (bodyRef.current) bodyRef.current.scrollTop = 0
          setIndex(nextIndex)
          setFeedback(null)
        }

        const updateValues = mutator => {
          setValues(previous => {
            const next = new Map(previous)
            mutator(next)
            return next
          })
          setFeedback(null)
        }

        const submitValues = currentValues => {
          for (let i = 0; i < pages.length; i++) {
            const err = validateQuestionPage(item, pages[i], currentValues)
            if (err) {
              goTo(i)
              setFeedback(pages.length > 1 && i !== safeIndex ? 'qIncomplete' : err)
              return
            }
          }
          if (isForm) {
            const content = {}
            for (const [k, v] of currentValues.entries()) {
              if (typeof v === 'string' && v.trim() === '') {
                const field = (item.fields ?? EMPTY).find(itemField => itemField.id === k)
                if (!field?.required && (field?.min ?? 0) === 0) continue
              }
              content[k] = v
            }
            send({ formAction: 'accept', content })
          } else {
            send({
              answers: pages.map(p => {
                const v = currentValues.get(p.id)
                const selectedOptionIds = p.kind === 'multiple'
                  ? (Array.isArray(v) ? v : EMPTY)
                  : (typeof v === 'string' && v ? [v] : EMPTY)
                return { questionId: p.id, selectedOptionIds }
              }),
            })
          }
        }

        const selectOption = choiceValue => {
          if (!page || disabled) return
          let nextValues
          setValues(previous => {
            const next = new Map(previous)
            if (page.kind === 'multiple') {
              const current = Array.isArray(next.get(page.id)) ? next.get(page.id) : EMPTY
              const updated = current.includes(choiceValue)
                ? current.filter(v => v !== choiceValue)
                : [...current, choiceValue]
              if (updated.length) next.set(page.id, updated)
              else next.delete(page.id)
            } else {
              next.set(page.id, choiceValue)
              if (page.otherField) next.delete(page.otherField.id)
            }
            nextValues = next
            return next
          })
          setFeedback(null)
          if (page.kind === 'single' && safeIndex < pages.length - 1) {
            goTo(safeIndex + 1)
          }
          return nextValues
        }

        const handleContinue = () => {
          if (!page) { submitValues(values); return }
          const err = validateQuestionPage(item, page, values)
          if (err) { setFeedback(err); return }
          if (safeIndex < pages.length - 1) {
            goTo(safeIndex + 1)
            return
          }
          submitValues(values)
        }

        const handleSkip = () => {
          if (!isForm) { send({ skip: true }); return }
          if (!page || page.required) { send({ formAction: 'decline' }); return }
          const next = new Map(values)
          next.delete(page.id)
          if (page.otherField) next.delete(page.otherField.id)
          setValues(next)
          setFeedback(null)
          if (safeIndex < pages.length - 1) {
            goTo(safeIndex + 1)
            return
          }
          submitValues(next)
        }

        const headerEyebrow = page?.eyebrow ?? (isForm && pages.length !== 1 && params.message ? params.message : undefined)
        const titleText = page ? page.title : (params.message ?? tt(isForm ? 'form' : 'question'))
        const otherValue = page?.otherField && typeof values.get(page.otherField.id) === 'string'
          ? values.get(page.otherField.id) : ''
        const selectedSingle = page?.kind === 'single' ? values.get(page.id) : undefined
        const selectedMulti = page?.kind === 'multiple' && Array.isArray(values.get(page.id)) ? values.get(page.id) : EMPTY
        const limits = page && isForm
          ? (page.kind === 'number'
            ? [page.min != null && tt('formMin', { n: page.min }), page.max != null && tt('formMax', { n: page.max })].filter(Boolean)
            : [page.min > 0 && tt('formMin', { n: page.min }), page.max != null && tt('formMax', { n: page.max })].filter(Boolean))
          : EMPTY
        const descriptionText = [page?.description, limits.length ? limits.join(' · ') : '', !page && params.requestedSchema?.description].filter(Boolean).join('\n')
        const canContinue = !disabled && (!page || (validateQuestionPage(item, page, values) === null && (isForm || pageHasAnswer(page, values))))

        const eyebrowParts = [headerMeta?.childName, headerEyebrow].filter(Boolean)
        const mergedEyebrow = eyebrowParts.join(' · ')
        return h('section', {
          className: 'aw-q-card',
          'data-inline': inline || undefined,
          'data-minimized': minimized || undefined,
          'aria-labelledby': headingId,
        },
        h('header', { className: 'aw-q-head' },
          mergedEyebrow || minimized ? h('div', { className: 'aw-q-heading' },
            mergedEyebrow ? h('div', { className: 'aw-q-eyebrow' }, mergedEyebrow) : null,
            minimized ? h('h2', { className: 'aw-q-title', id: headingId, title: titleText }, titleText) : null) : null,
          h('div', { className: 'aw-q-head-actions' },
            headerMeta?.total > 1 ? h('div', { className: 'aw-approval-pager' },
              h('button', { type: 'button', className: 'aw-icon-btn', 'aria-label': tt('prevRequest'), title: tt('prevRequest'), disabled: headerMeta.index <= 0, onClick: headerMeta.onPrev }, h(IconChevronLeftOutlineRegular, { size: 14 })),
              h('span', { className: 'aw-approval-count' }, `${headerMeta.index + 1} / ${headerMeta.total}`),
              h('button', { type: 'button', className: 'aw-icon-btn', 'aria-label': tt('nextRequest'), title: tt('nextRequest'), disabled: headerMeta.index >= headerMeta.total - 1, onClick: headerMeta.onNext }, h(IconChevronRightOutlineRegular, { size: 14 }))) : null,
            headerMeta?.onOpenChild ? h(Tooltip, { label: headerMeta.openLabel || tt('openConversation'), side: 'top', align: 'end', delayMs: 400, portal: true },
              h('button', { type: 'button', className: 'aw-icon-btn', 'aria-label': headerMeta.openLabel || tt('openConversation'), onClick: headerMeta.onOpenChild }, h(IconRightUpOutlineRegular, { size: 14 }))) : null,
            h('button', {
              type: 'button', className: 'aw-icon-btn',
              'aria-label': tt(minimized ? 'qMaximize' : 'qMinimize'),
              title: tt(minimized ? 'qMaximize' : 'qMinimize'),
              'aria-expanded': !minimized,
              disabled,
              onClick: () => setMinimized(v => !v),
            }, h(minimized ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 18 })),
            h('button', {
              type: 'button', className: 'aw-icon-btn',
              'aria-label': tt('qCancel'),
              title: tt('qCancel'),
              disabled,
              onClick: () => send({ cancel: true }),
            }, h(IconCloseOutlineRegular, { size: 15 })))),
        !minimized ? h(React.Fragment, null,
          h('div', { ref: bodyRef, className: 'aw-q-body' },
            h('div', { className: 'aw-q-title-wrap' },
              h('h2', { className: 'aw-q-title', id: headingId, title: titleText }, titleText)),
            descriptionText ? h('p', { className: 'aw-q-desc' }, descriptionText) : null,
            page ? h('div', {
              className: 'aw-q-options',
              role: page.kind === 'multiple' ? 'group' : (page.kind === 'single' || page.kind === 'boolean') ? 'radiogroup' : undefined,
            },
            page.kind === 'single' || page.kind === 'multiple'
              ? h(React.Fragment, null,
                page.choices.map((choice, optionIndex) => {
                  const selected = page.kind === 'multiple' ? selectedMulti.includes(choice.value) : selectedSingle === choice.value
                  const parsed = parseRecommendedLabel(choice.label)
                  return h('div', { key: choice.value, className: 'aw-q-option-wrap' },
                    h('div', {
                      className: 'aw-q-option-row',
                      'data-interactive': !disabled || undefined,
                      'data-selected': (selected && page.kind === 'single') || undefined,
                    },
                    h('button', {
                      type: 'button',
                      className: 'aw-q-option',
                      role: page.kind === 'multiple' ? 'checkbox' : 'radio',
                      'aria-checked': selected,
                      disabled,
                      onClick: () => selectOption(choice.value),
                      onKeyDown: event => {
                        if (event.key !== 'Enter') return
                        event.preventDefault()
                        handleContinue()
                      },
                    },
                    page.kind === 'multiple'
                      ? h('span', { className: 'aw-q-check', 'data-checked': selected || undefined, 'aria-hidden': true },
                        selected ? h(IconCheckOutlineRegular, { size: 12 }) : null)
                      : h('span', { className: 'aw-q-num', 'aria-hidden': true }, String(optionIndex + 1)),
                    h('span', { className: 'aw-q-copy' },
                      h('span', { className: 'aw-q-line' },
                        h('span', { className: 'aw-q-label' }, parsed.label),
                        parsed.recommended ? h('span', { className: 'aw-q-badge' }, tt('qRecommended')) : null),
                      choice.description ? h('span', { className: 'aw-q-opt-desc' }, choice.description) : null))),
                    choice.preview ? h(PreviewDisclosure, { className: 'aw-tech aw-q-preview', title: tt('formPreview'), text: choice.preview }) : null)
                }),
                page.otherField ? h('div', {
                  className: 'aw-q-custom-row',
                  'data-active': otherValue !== '' || undefined,
                  'data-yielded': (page.kind === 'single' && selectedSingle !== undefined && otherValue === '') || undefined,
                },
                page.kind === 'multiple'
                  ? h('span', { className: 'aw-q-check', 'data-checked': otherValue !== '' || undefined, 'aria-hidden': true },
                    otherValue !== '' ? h(IconCheckOutlineRegular, { size: 12 }) : null)
                  : h('span', { className: 'aw-q-num', 'aria-hidden': true }, h(IconEditOutlineRegular, { size: 12 })),
                h(AnswerField, {
                  variant: 'inline',
                  value: otherValue,
                  disabled,
                  placeholder: tt('qCustomPlaceholder'),
                  ariaLabel: page.otherField.title || tt('qCustomPlaceholder'),
                  onChange: event => {
                    const nextText = event.target.value
                    updateValues(next => {
                      if (nextText) next.set(page.otherField.id, nextText)
                      else next.delete(page.otherField.id)
                      if (page.kind === 'single' && !page.required && nextText !== '') next.delete(page.id)
                    })
                  },
                  onKeyDown: event => {
                    if (event.key !== 'Enter' || event.shiftKey || isImeComposing(event)) return
                    event.preventDefault()
                    handleContinue()
                  },
                })) : null)
              : page.kind === 'boolean'
                ? [true, false].map((boolVal, idx) => {
                  const selected = values.get(page.id) === boolVal
                  return h('div', {
                    key: String(boolVal),
                    className: 'aw-q-option-row',
                    'data-interactive': !disabled || undefined,
                    'data-selected': selected || undefined,
                  },
                  h('button', {
                    type: 'button',
                    className: 'aw-q-option',
                    role: 'radio',
                    'aria-checked': selected,
                    disabled,
                    onClick: () => {
                      updateValues(next => next.set(page.id, boolVal))
                      if (safeIndex < pages.length - 1) goTo(safeIndex + 1)
                    },
                    onKeyDown: event => {
                      if (event.key !== 'Enter') return
                      event.preventDefault()
                      handleContinue()
                    },
                  },
                  h('span', { className: 'aw-q-num', 'aria-hidden': true }, String(idx + 1)),
                  h('span', { className: 'aw-q-copy' }, h('span', { className: 'aw-q-line' }, h('span', { className: 'aw-q-label' }, tt(boolVal ? 'qYes' : 'qNo'))))))
                })
                : page.kind === 'number'
                  ? h('div', { className: 'aw-q-num-wrap' },
                    h(Input, {
                      type: 'number',
                      className: 'aw-input',
                      step: page.integer ? 1 : 'any',
                      min: page.min ?? undefined,
                      max: page.max ?? undefined,
                      disabled,
                      'aria-label': page.title,
                      value: values.has(page.id) ? String(values.get(page.id)) : '',
                      onChange: event => {
                        const raw = event.target.value.trim()
                        updateValues(next => {
                          if (!raw) { next.delete(page.id); return }
                          const parsed = Number(raw)
                          next.set(page.id, Number.isFinite(parsed) ? parsed : raw)
                        })
                      },
                      onKeyDown: event => {
                        if (event.key !== 'Enter' || event.shiftKey || isImeComposing(event)) return
                        event.preventDefault()
                        handleContinue()
                      },
                    }))
                  : h(AnswerField, {
                    variant: 'block',
                    autoFocus: Boolean(allowAutoFocus) && !disabled && pages.length === 1,
                    value: typeof values.get(page.id) === 'string' ? values.get(page.id) : '',
                    disabled,
                    placeholder: tt('qCustomPlaceholder'),
                    ariaLabel: page.title,
                    onChange: event => {
                      const nextText = event.target.value
                      updateValues(next => {
                        if (nextText) next.set(page.id, nextText)
                        else next.delete(page.id)
                      })
                    },
                    onKeyDown: event => {
                      if (event.key !== 'Enter' || event.shiftKey || isImeComposing(event)) return
                      event.preventDefault()
                      handleContinue()
                    },
                  })) : null),
          h('footer', { className: 'aw-q-footer' },
            pages.length > 0 ? h('div', { className: 'aw-q-pager' },
              h('button', {
                type: 'button', className: 'aw-icon-btn',
                'aria-label': tt('qPrev'), title: tt('qPrev'),
                disabled: disabled || safeIndex === 0,
                onClick: () => goTo(safeIndex - 1),
              }, h(IconChevronLeftOutlineRegular, { size: 15 })),
              h('span', { className: 'aw-q-progress' }, `${safeIndex + 1} / ${pages.length}`),
              h('button', {
                type: 'button', className: 'aw-icon-btn',
                'aria-label': tt('qNextAria'), title: tt('qNextAria'),
                disabled: disabled || safeIndex >= pages.length - 1,
                onClick: () => goTo(safeIndex + 1),
              }, h(IconChevronRightOutlineRegular, { size: 15 }))) : h('div'),
            h('div', { className: 'aw-q-feedback', role: feedback ? 'alert' : 'status' }, feedback ? tt(feedback) : null),
            h('div', { className: 'aw-q-actions' },
              h(Button, { variant: 'outline', disabled, onClick: handleSkip },
                tt(isForm && (!page || page.required) ? 'formDecline' : 'skip')),
              h(Button, { variant: 'primary', disabled: !canContinue, onClick: handleContinue },
                tt(safeIndex < pages.length - 1 ? 'qNext' : 'qSubmit'))))) : null)
      }

      return { QuestionReplyView, AskQuestionRow, QuestionHistory, QuestionCard }
    }

    return { createQaViews, COPY, parseQaQuestions, parseQaAnswers, formatQaCopy }
  },
  meta: () => ({
    stylesheets: {
      'client.qa.css': { text: () => `
.aw-qa-row-btn{flex:none;display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:0 9px;height:calc(22px + var(--dsh-content-font-delta,0px));border:0;border-radius:999px;corner-shape:round;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2);background:var(--dsw-alias-button-floating-fill);color:var(--dsw-alias-label-primary);font:inherit;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:1;white-space:nowrap;cursor:pointer;transition:background-color 100ms ease}
@media (hover:hover){.aw-qa-row-btn:hover{background:var(--dsw-alias-button-floating-hover)}}
.aw-qa-card{display:flex;flex-direction:column;gap:10px;max-height:420px;margin:4px 0 4px 4px;padding:12px 14px;overflow-y:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-base)}
.aw-qa-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.aw-qa-status{display:inline-flex;align-items:center;font-size:12px;font-weight:500;line-height:18px;color:var(--dsw-alias-state-business-primary)}
.aw-qa-status[data-tone=warn]{color:var(--dsw-alias-state-warn-primary)}
.aw-qa-status[data-tone=muted]{color:var(--dsw-alias-label-tertiary)}
.aw-qa-copy-btn{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
@media (hover:hover){.aw-qa-copy-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-qa-hint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.aw-qa-list{display:flex;flex-direction:column;gap:12px;min-width:0}
.aw-qa-item{display:flex;flex-direction:column;gap:6px;min-width:0}
.aw-qa-item+.aw-qa-item{padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1)}
.aw-qa-qrow{display:flex;align-items:flex-start;gap:8px;min-width:0}
.aw-qa-idx{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;margin-top:2px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:500;font-variant-numeric:tabular-nums}
.aw-qa-qcol{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.aw-qa-hdr{font-size:11px;line-height:16px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.aw-qa-q{font-size:var(--dsh-content-font-size,14px);line-height:calc(21px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere}
.aw-qa-detail{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);white-space:pre-wrap;overflow-wrap:anywhere}
.aw-qa-ans{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0}
.aw-qa-choice{display:inline-flex;align-items:flex-start;gap:6px;max-width:100%;padding:4px 9px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-label-primary);font-size:var(--dsh-content-font-size,14px);line-height:calc(20px + var(--dsh-content-font-delta,0px));white-space:pre-wrap;overflow-wrap:anywhere}
.aw-qa-choice>svg{flex:none;margin-top:4px;color:var(--dsw-alias-state-business-primary)}
.aw-qa-custom{display:inline-flex;align-items:flex-start;gap:6px;max-width:100%;padding:4px 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:var(--dsh-content-font-size,14px);line-height:calc(20px + var(--dsh-content-font-delta,0px));white-space:pre-wrap;overflow-wrap:anywhere}
.aw-qa-custom>svg{flex:none;margin-top:4px;color:var(--dsw-alias-label-tertiary)}
.aw-qa-custom-tag{flex:none;padding:0 5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.aw-qa-skipped{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.aw-qa-opt-bar{display:flex;align-items:center}
.aw-qa-opt-btn{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;margin-left:-6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;line-height:18px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
@media (hover:hover){.aw-qa-opt-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}
.aw-qa-opt-chev{transition:transform 120ms ease}
.aw-qa-opt-chev[data-open=true]{transform:rotate(180deg)}
.aw-qa-opts{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none;min-width:0}
.aw-qa-opt{display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;min-width:0}
.aw-qa-opt[data-picked=true]{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 42%,transparent);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-label-primary)}
.aw-qa-opt-mark{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-tertiary);font-size:11px;font-variant-numeric:tabular-nums}
.aw-qa-opt[data-picked=true] .aw-qa-opt-mark{background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-bg-base)}
.aw-qa-opt-copy{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.aw-qa-opt-line{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;min-width:0}
.aw-qa-opt-label{overflow-wrap:anywhere}
.aw-qa-rec{flex:none;padding:0 5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:10px;line-height:16px}
.aw-qa-opt-desc{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.aw-qr-row{display:flex;flex-direction:column;align-items:flex-end;gap:6px;min-width:0}
.aw-qr-width{max-width:min(var(--dsh-chat-bubble-max-width,calc(var(--dsh-chat-content-width,748px) * 0.702)),82%);min-width:0}
.aw-qr-bubble{text-align:left;overflow-wrap:anywhere}
.aw-qa-bubble-fb{padding:12px 16px;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-bubble,var(--dsw-alias-card-fill))}
.aw-qr-inner{display:flex;flex-direction:column;gap:8px;min-width:0}
.aw-qr-head{display:inline-flex;align-items:center;gap:5px;font-size:12px;line-height:16px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.aw-qa-raw{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.aw-qr-actions{display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:6px;min-height:28px;padding-right:4px;color:var(--dsw-alias-label-tertiary)}
.aw-qr-time{padding-right:2px;font-size:13px;line-height:24px;white-space:nowrap;font-variant-numeric:tabular-nums}
.aw-qr-pill{display:inline-flex;align-items:center;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease}
@media (hover:hover){.aw-qr-pill:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}}
.aw-qr-act{display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:inherit;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
@media (hover:hover){.aw-qr-act:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}
.aw-qa-hist{container-type:inline-size;display:flex;flex-direction:column;gap:4px;min-width:0}
.aw-qa-hist-row{display:flex;align-items:center;gap:6px;width:100%;min-height:26px;padding:2px 6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;text-align:left;cursor:pointer;min-width:0;transition:background-color 120ms ease,color 120ms ease}
@media (hover:hover){.aw-qa-hist-row:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-qa-hist-icon{display:inline-flex;flex:none;color:var(--dsw-alias-label-tertiary)}
.aw-qa-hist-title{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-primary)}
.aw-qa-hist-ans{flex:0 1 auto;max-width:40%;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}
.aw-qa-hist-row .aw-permit-chevron{margin-left:auto;flex:none;transition:transform 120ms ease}
.aw-qa-hist-row .aw-permit-chevron[data-open=true]{transform:rotate(180deg)}
.aw-qa-hist-body{margin-left:8px;padding:8px 10px 8px 12px;border-left:1.5px solid var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:6px;min-width:0}
@media (max-width:600px){.aw-qr-width{max-width:94%}.aw-qa-hist-ans{display:none}}
@container (max-width:460px){.aw-qa-hist-ans{display:none}}
@media (pointer:coarse){.aw-qa-row-btn,.aw-qr-pill,.aw-qa-opt-btn,.aw-qa-copy-btn{min-height:32px;height:auto;padding:0 10px}.aw-qr-act{width:34px;height:34px}.aw-qa-hist-row{min-height:36px}}
@media (prefers-reduced-motion:reduce){.aw-qa-row-btn,.aw-qa-copy-btn,.aw-qa-opt-btn,.aw-qa-opt-chev,.aw-qr-pill,.aw-qr-act,.aw-qa-hist-row,.aw-qa-hist-row .aw-permit-chevron{transition:none}}
` },
    },
  }),
})
