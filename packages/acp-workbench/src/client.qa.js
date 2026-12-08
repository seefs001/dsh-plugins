window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.qa.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      DisclosureRow, InspectButton, Tag, TextShimmer, Tooltip, UserMessageBubble, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconCopyOutlineRegular, IconEditOutlineRegular, IconQuestionOutlineRegular,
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

    function createQaViews({ ctx, findBaseToolView, askPriority }) {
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
          void Promise.resolve(writeClipboard(text)).then(() => {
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
        const answerable = typeof useProjection === 'function'
          ? Boolean(useProjection('userQuestions', view => view?.active?.some(row => row.callId === callId) ?? false))
          : false
        const settled = typeof useProjection === 'function'
          ? useProjection('userQuestions', view => view?.settled?.find(row => row.callId === callId))
          : undefined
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
                h('span', { className: rowState === 'stopped' ? 'aw-tv-summary aw-tv-stopped' : 'aw-tv-summary' }, h(TextShimmer, null, summaryText))) : null,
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

      return { QuestionReplyView, AskQuestionRow, QuestionHistory }
    }

    return { createQaViews, COPY, parseQaQuestions, parseQaAnswers, formatQaCopy }
  },
  meta: () => ({
    stylesheets: {
      'client.qa.css': { text: () => `
.aw-qa-row-btn{flex:none;display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:0 9px;height:calc(22px + var(--dsh-content-font-delta,0px));border:0;border-radius:999px;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2);background:var(--dsw-alias-button-floating-fill);color:var(--dsw-alias-label-primary);font:inherit;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:1;white-space:nowrap;cursor:pointer;transition:background-color 100ms ease}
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
.aw-qa-idx{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;margin-top:2px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:500;font-variant-numeric:tabular-nums}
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
.aw-qa-opt-mark{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-tertiary);font-size:11px;font-variant-numeric:tabular-nums}
.aw-qa-opt[data-picked=true] .aw-qa-opt-mark{background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-bg-base)}
.aw-qa-opt-copy{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.aw-qa-opt-line{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;min-width:0}
.aw-qa-opt-label{overflow-wrap:anywhere}
.aw-qa-rec{flex:none;padding:0 5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:10px;line-height:16px}
.aw-qa-opt-desc{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.aw-qr-row{display:flex;flex-direction:column;align-items:flex-end;gap:6px;min-width:0}
.aw-qr-width{max-width:min(calc(var(--dsh-chat-content-width,748px) * 0.702),82%);min-width:0}
.aw-qr-bubble{text-align:left;overflow-wrap:anywhere}
.aw-qa-bubble-fb{padding:12px 16px;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-bubble,var(--dsw-alias-card-fill))}
.aw-qr-inner{display:flex;flex-direction:column;gap:8px;min-width:0}
.aw-qr-head{display:inline-flex;align-items:center;gap:5px;font-size:12px;line-height:16px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.aw-qa-raw{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.aw-qr-actions{display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:6px;min-height:28px;padding-right:4px;color:var(--dsw-alias-label-tertiary)}
.aw-qr-time{padding-right:2px;font-size:13px;line-height:24px;white-space:nowrap;font-variant-numeric:tabular-nums}
.aw-qr-pill{display:inline-flex;align-items:center;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease}
@media (hover:hover){.aw-qr-pill:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}}
.aw-qr-act{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:inherit;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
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
