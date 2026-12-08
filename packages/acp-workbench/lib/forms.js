import { RpcError } from './transport.js'

const object = value => !!value && typeof value === 'object' && !Array.isArray(value)
const text = v => typeof v === 'string'
const finite = v => typeof v === 'number' && Number.isFinite(v)
const allows = (value, keys) => object(value) && Object.keys(value).every(k => keys.includes(k) || k === '_meta')
const unsupported = () => { throw new RpcError('Cannot display this ACP form schema', -32602) }

function options(schema, titled) {
  const values = schema[titled] ?? schema.enum
  if (!Array.isArray(values) || !values.length || (schema[titled] && schema.enum)) unsupported()
  const labels = schema.enumNames
  if (labels != null && (!Array.isArray(labels) || labels.length !== values.length || !labels.every(text))) unsupported()
  const choices = values.map((v, i) => {
    if (schema[titled]) {
      if (!allows(v, ['const', 'title', 'description']) || !text(v.const) || !text(v.title) || (v.description != null && !text(v.description))) unsupported()
      const preview = v._meta?.['_claude/askUserQuestionOption']?.preview
      return { value: v.const, label: v.title, description: v.description ?? '', ...(text(preview) && { preview }) }
    }
    if (!text(v)) unsupported()
    return { value: v, label: labels?.[i] ?? v }
  })
  if (new Set(choices.map(c => c.value)).size !== choices.length) unsupported()
  return choices
}

export function urlElicitation(params) {
  if (params?.mode !== 'url' || !text(params.message) || !text(params.url)) unsupported()
  let parsed
  try { parsed = new URL(params.url) } catch { unsupported() }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') unsupported()
  return {
    message: params.message,
    url: parsed.href,
    ...(text(params.elicitationId) && params.elicitationId ? { elicitationId: params.elicitationId } : {}),
  }
}

export function urlResponse(op) {
  if (op.cancel === true) return { action: 'cancel' }
  if (op.formAction === 'decline') return { action: 'decline' }
  if (op.formAction === 'accept') return { action: 'accept' }
  throw new Error('Choose an advertised elicitation action')
}

export function formFields(params) {
  const s = params.requestedSchema
  if (params.mode !== 'form' || !text(params.message) || !allows(s, ['type', 'title', 'description', 'properties', 'required', '$schema', 'additionalProperties']) || (s.type != null && s.type !== 'object') || !object(s.properties) || (s.title != null && !text(s.title)) || (s.description != null && !text(s.description)) || (s.additionalProperties != null && typeof s.additionalProperties !== 'boolean')) unsupported()
  const required = s.required ?? []
  if (!Array.isArray(required) || !required.every(k => text(k) && Object.hasOwn(s.properties, k))) unsupported()
  return Object.entries(s.properties).map(([id, p]) => {
    if (!object(p) || (p.title != null && !text(p.title)) || (p.description != null && !text(p.description))) unsupported()
    const field = { id, title: p.title ?? id, description: p.description ?? '', required: required.includes(id) }
    const base = ['type', 'title', 'description', 'default']
    if (p.type === 'boolean') {
      if (!allows(p, base) || (p.default != null && typeof p.default !== 'boolean')) unsupported()
      return { ...field, kind: 'boolean', ...(typeof p.default === 'boolean' ? { defaultValue: p.default } : {}) }
    }
    if (p.type === 'number' || p.type === 'integer') {
      if (!allows(p, [...base, 'minimum', 'maximum'])) unsupported()
      const min = p.minimum ?? null
      const max = p.maximum ?? null
      if ((min !== null && !finite(min)) || (max !== null && !finite(max)) || (min !== null && max !== null && max < min)) unsupported()
      if (p.default != null && (!finite(p.default) || (p.type === 'integer' && !Number.isInteger(p.default)))) unsupported()
      return {
        ...field,
        kind: 'number',
        integer: p.type === 'integer',
        min,
        max,
        ...(finite(p.default) ? { defaultValue: p.default } : {}),
      }
    }
    if (p.type === 'string' && (p.oneOf || p.enum) && allows(p, [...base, 'oneOf', 'enum', 'enumNames'])) {
      return { ...field, kind: 'single', choices: options(p, 'oneOf'), ...(text(p.default) ? { defaultValue: p.default } : {}) }
    }
    const array = p.type === 'array'
    if (array) {
      if (!allows(p, [...base, 'items', 'minItems', 'maxItems']) || !allows(p.items, ['type', 'enum', 'anyOf']) || (p.items.type != null && p.items.type !== 'string')) unsupported()
    } else if (p.type !== 'string' || !allows(p, [...base, 'minLength', 'maxLength', 'format'])) unsupported()
    const min = p[array ? 'minItems' : 'minLength'] ?? 0, max = p[array ? 'maxItems' : 'maxLength'] ?? null
    if (!Number.isSafeInteger(min) || min < 0 || (max !== null && (!Number.isSafeInteger(max) || max < min))) unsupported()
    return {
      ...field,
      kind: array ? 'multiple' : 'text',
      min,
      max,
      ...(array && { choices: options(p.items, 'anyOf') }),
      ...(text(p.default) && !array ? { defaultValue: p.default } : {}),
      ...(array && Array.isArray(p.default) && p.default.every(text) ? { defaultValue: p.default } : {}),
    }
  })
}

export function formResponse(fields, op) {
  if (op.cancel === true) return { action: 'cancel' }
  if (op.formAction === 'decline') return { action: 'decline' }
  const values = op.content
  if (op.formAction !== 'accept' || !object(values) || Object.keys(values).some(k => !fields.some(f => f.id === k))) throw new Error('Choose an advertised form action and fields')
  for (const f of fields) {
    if (!Object.hasOwn(values, f.id)) { if (f.required) throw new Error('Answer the required fields'); continue }
    const v = values[f.id]
    if (f.kind === 'boolean') {
      if (typeof v !== 'boolean') throw new Error('Invalid form answer')
      continue
    }
    if (f.kind === 'number') {
      if (!finite(v) || (f.integer && !Number.isInteger(v))) throw new Error('Invalid form answer')
      if ((f.min != null && v < f.min) || (f.max != null && v > f.max)) throw new Error('Answer is outside the field limits')
      continue
    }
    const listed = x => f.choices.some(c => c.value === x)
    if (f.kind === 'single' ? !listed(v) : f.kind === 'multiple' ? !Array.isArray(v) || !v.every(listed) || new Set(v).size !== v.length : !text(v)) throw new Error('Invalid form answer')
    const length = f.kind === 'multiple' ? v.length : Array.from(v).length
    if (length < f.min || (f.max != null && length > f.max)) throw new Error('Answer is outside the field limits')
  }
  return { action: 'accept', content: values }
}

const RECOMMENDED_LEAD_RE = /^\s*(?:\((?:recommended|推荐)\)|（(?:recommended|推荐)）)\s*/iu
const RECOMMENDED_TRAIL_RE = /\s*(?:\((?:recommended|推荐)\)|（(?:recommended|推荐)）)\s*$/iu
const GENERIC_FORM_MSG_RE = /^the agent has (?:\d+|a) questions?\.?$/iu
const Q_INDEX_RE = /^q_?(\d+)$/iu

function nonEmpty(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

export function stripRecommendedLabel(raw) {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (RECOMMENDED_LEAD_RE.test(value)) return { label: value.replace(RECOMMENDED_LEAD_RE, '').trim(), recommended: true }
  if (RECOMMENDED_TRAIL_RE.test(value)) return { label: value.replace(RECOMMENDED_TRAIL_RE, '').trim(), recommended: true }
  return { label: value, recommended: false }
}

function cleanChoiceLabel(label, allLabels = []) {
  const stripped = stripRecommendedLabel(label).label
  if (!stripped) return label
  return allLabels.some(item => item === stripped && item !== label) ? label : stripped
}

export function sanitizeFormResult(params, result) {
  if (!object(result)) return { action: 'cancel' }
  if (result.action !== 'accept' || !object(result.content)) return { action: result.action ?? 'cancel' }
  const props = object(params?.requestedSchema?.properties) ? params.requestedSchema.properties : {}
  const content = {}
  for (const [key, value] of Object.entries(result.content)) {
    const schema = object(props[key]) ? props[key] : null
    content[key] = schema?.format === 'password' ? '[redacted]' : value
  }
  return { action: 'accept', content }
}

export function buildInteractionQuestions(interaction) {
  if (!object(interaction)) return []
  const params = object(interaction.params) ? interaction.params : {}
  if (interaction.kind === 'question') {
    const header = nonEmpty(params.title)
    const list = Array.isArray(params.questions) ? params.questions : []
    return list.map((item, index) => {
      if (!object(item)) return null
      const id = nonEmpty(item.id) ?? `q_${index + 1}`
      const question = nonEmpty(item.prompt) ?? nonEmpty(item.title) ?? nonEmpty(item.question) ?? id
      const detail = nonEmpty(item.description)
      const choiceList = Array.isArray(item.options)
        ? item.options.flatMap(opt => {
          if (!object(opt)) return []
          const label = nonEmpty(opt.label) ?? nonEmpty(opt.title) ?? nonEmpty(opt.id)
          if (!label) return []
          const value = nonEmpty(opt.id) ?? nonEmpty(opt.value) ?? label
          const description = nonEmpty(opt.description)
          return [{ value, label, ...(description ? { description } : {}) }]
        })
        : []
      return {
        id,
        fieldId: id,
        otherFieldId: null,
        kind: item.allowMultiple ? 'multiple' : 'single',
        question,
        ...(header && header !== question ? { header } : {}),
        ...(detail ? { detail } : {}),
        ...(choiceList.length ? { options: choiceList } : {}),
        ...(item.allowMultiple ? { multi_select: true } : {}),
      }
    }).filter(Boolean)
  }
  if (interaction.kind === 'form') {
    let fields
    try {
      fields = formFields(params)
    } catch {
      fields = []
    }
    const byId = new Map(fields.map(field => [field.id, field]))
    const consumed = new Set()
    const rawMsg = nonEmpty(params.message)
    const schemaTitle = nonEmpty(params.requestedSchema?.title)
      ?? (rawMsg && !GENERIC_FORM_MSG_RE.test(rawMsg) ? rawMsg : undefined)
    const schemaDesc = nonEmpty(params.requestedSchema?.description)
    const records = []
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
      const question = nonEmpty(field.title) ?? field.id
      const detail = nonEmpty(field.description) ?? (fields.length === 1 ? schemaDesc : undefined)
      const choiceList = field.kind === 'single' || field.kind === 'multiple'
        ? (field.choices ?? []).map(choice => ({
          value: choice.value,
          label: choice.label,
          ...(nonEmpty(choice.description) ? { description: nonEmpty(choice.description) } : {}),
        }))
        : field.kind === 'boolean'
          ? [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]
          : []
      records.push({
        id: field.id,
        fieldId: field.id,
        otherFieldId: otherField?.id ?? null,
        kind: field.kind,
        question,
        ...(schemaTitle && schemaTitle !== question ? { header: schemaTitle } : {}),
        ...(detail ? { detail } : {}),
        ...(choiceList.length ? { options: choiceList } : {}),
        ...(field.kind === 'multiple' ? { multi_select: true } : {}),
      })
    }
    return records
  }
  if (interaction.kind === 'url') {
    const question = nonEmpty(params.message) ?? 'External link confirmation'
    const detail = nonEmpty(params.url)
    return [{
      id: 'url',
      fieldId: 'url',
      otherFieldId: null,
      kind: 'url',
      question,
      ...(detail ? { detail } : {}),
      options: [{ value: 'accept', label: 'Confirm' }],
    }]
  }
  return []
}

export function toAskQuestionArgs(interaction) {
  const records = buildInteractionQuestions(interaction)
  if (!records.length) return null
  return {
    questions: records.map(rec => ({
      id: rec.id,
      question: rec.question,
      ...(rec.header ? { header: rec.header } : {}),
      ...(rec.detail ? { detail: rec.detail } : {}),
      ...(rec.options?.length ? {
        options: rec.options.map(opt => ({
          label: opt.label,
          ...(opt.description ? { description: opt.description } : {}),
        })),
      } : {}),
      ...(rec.multi_select ? { multi_select: true } : {}),
    })),
  }
}

export function extractInteractionAnswers(interaction, resultData) {
  const records = buildInteractionQuestions(interaction)
  const kind = interaction?.kind
  if (kind === 'form' || kind === 'url') {
    const action = resultData?.result?.action
    if (action !== 'accept' && !resultData?.completedExternally) {
      return { status: action === 'decline' ? 'declined' : 'cancelled', hasContent: false, items: [] }
    }
    if (kind === 'url') {
      return {
        status: 'answered',
        hasContent: true,
        items: records.map(rec => ({
          id: rec.id,
          fieldId: rec.fieldId,
          question: rec.question,
          ...(rec.header ? { header: rec.header } : {}),
          ...(rec.detail ? { detail: rec.detail } : {}),
          ...(rec.options?.length ? { options: rec.options } : {}),
          selected: ['Confirm'],
          choices: ['Confirm'],
        })),
      }
    }
    const content = object(resultData?.result?.content) ? resultData.result.content : null
    if (!content) return { status: 'answered', hasContent: false, items: [] }
    const items = records.map(rec => {
      const optionLabels = (rec.options ?? []).map(o => o.label)
      const byValue = new Map((rec.options ?? []).map(o => [o.value, o.label]))
      const selected = []
      let custom
      if (rec.kind === 'single') {
        const raw = content[rec.fieldId]
        if (typeof raw === 'string' && raw !== '') {
          const label = byValue.get(raw) ?? raw
          selected.push(cleanChoiceLabel(label, optionLabels))
        }
      } else if (rec.kind === 'multiple') {
        const raw = content[rec.fieldId]
        if (Array.isArray(raw)) {
          for (const entry of raw) {
            if (typeof entry !== 'string' || entry === '') continue
            const label = byValue.get(entry) ?? entry
            selected.push(cleanChoiceLabel(label, optionLabels))
          }
        }
      } else if (rec.kind === 'boolean') {
        if (typeof content[rec.fieldId] === 'boolean') {
          selected.push(content[rec.fieldId] ? 'Yes' : 'No')
        }
      } else if (rec.kind === 'number') {
        const raw = content[rec.fieldId]
        if (finite(raw)) custom = String(raw)
      } else if (rec.kind === 'text') {
        const raw = content[rec.fieldId]
        if (typeof raw === 'string' && raw.trim()) custom = raw.trim()
      }
      if (rec.otherFieldId && typeof content[rec.otherFieldId] === 'string' && content[rec.otherFieldId].trim()) {
        custom = content[rec.otherFieldId].trim()
      }
      const choices = [...selected, ...(custom ? [custom] : [])]
      return {
        id: rec.id,
        fieldId: rec.fieldId,
        question: rec.question,
        ...(rec.header ? { header: rec.header } : {}),
        ...(rec.detail ? { detail: rec.detail } : {}),
        ...(rec.options?.length ? { options: rec.options } : {}),
        selected,
        ...(custom ? { custom } : {}),
        choices,
      }
    })
    return { status: 'answered', hasContent: true, items }
  }
  if (kind === 'question') {
    const outcome = resultData?.result?.outcome ?? {}
    if (outcome.outcome === 'skipped') {
      return {
        status: 'skipped',
        hasContent: true,
        items: records.map(rec => ({
          id: rec.id,
          fieldId: rec.fieldId,
          question: rec.question,
          ...(rec.header ? { header: rec.header } : {}),
          ...(rec.options?.length ? { options: rec.options } : {}),
          selected: [],
          choices: [],
        })),
      }
    }
    if (outcome.outcome !== 'answered') {
      return { status: 'cancelled', hasContent: false, items: [] }
    }
    const rawAnswers = Array.isArray(outcome.answers) ? outcome.answers : []
    const byQuestionId = new Map(rawAnswers.filter(object).map(a => [a.questionId, a]))
    const items = records.map(rec => {
      const ans = byQuestionId.get(rec.fieldId)
      const optionLabels = (rec.options ?? []).map(o => o.label)
      const byValue = new Map((rec.options ?? []).map(o => [o.value, o.label]))
      const selected = (Array.isArray(ans?.selectedOptionIds) ? ans.selectedOptionIds : [])
        .filter(text)
        .map(optId => cleanChoiceLabel(byValue.get(optId) ?? optId, optionLabels))
      return {
        id: rec.id,
        fieldId: rec.fieldId,
        question: rec.question,
        ...(rec.header ? { header: rec.header } : {}),
        ...(rec.options?.length ? { options: rec.options } : {}),
        selected,
        choices: [...selected],
      }
    })
    return { status: 'answered', hasContent: true, items }
  }
  return { status: 'cancelled', hasContent: false, items: [] }
}

function alignOptionLabel(value, questionOptions) {
  if (!Array.isArray(questionOptions) || !questionOptions.length) return value
  const labels = questionOptions.map(o => o.label).filter(text)
  const strippedValue = stripRecommendedLabel(value).label
  const exact = labels.find(l => l === value)
  if (exact) return cleanChoiceLabel(exact, labels)
  const strippedMatch = labels.find(l => stripRecommendedLabel(l).label === strippedValue)
  if (strippedMatch) return cleanChoiceLabel(strippedMatch, labels)
  return strippedValue || value
}

export function pairAnswersToQuestions(questions, interaction, resultData) {
  if (!Array.isArray(questions) || !questions.length) return null
  const extracted = extractInteractionAnswers(interaction, resultData)
  if (extracted.status === 'cancelled' || extracted.status === 'declined') {
    return { status: extracted.status, answers: null }
  }
  if (extracted.status === 'skipped') {
    return { status: 'skipped', answers: questions.map(q => ({ id: q.id, selected: [] })) }
  }
  if (!extracted.hasContent || !extracted.items.length) return null
  const used = new Set()
  const answers = questions.map((q, index) => {
    let matched = extracted.items.find((item, idx) => !used.has(idx) && (item.fieldId === q.id || item.id === q.id))
    if (!matched) {
      matched = extracted.items.find((item, idx) => {
        if (used.has(idx)) return false
        const m = Q_INDEX_RE.exec(item.fieldId)
        return m && Number(m[1]) === index + 1
      })
    }
    if (!matched) {
      const qText = q.question.trim()
      matched = extracted.items.find((item, idx) => !used.has(idx) && item.question.trim() === qText)
    }
    if (!matched && extracted.items.length === questions.length && !used.has(index)) {
      matched = extracted.items[index]
    }
    if (!matched) return { id: q.id, selected: [] }
    used.add(extracted.items.indexOf(matched))
    const selected = matched.selected.map(value => alignOptionLabel(value, q.options))
    return {
      id: q.id,
      selected,
      ...(matched.custom ? { custom: matched.custom } : {}),
    }
  })
  return { status: 'answered', answers }
}
