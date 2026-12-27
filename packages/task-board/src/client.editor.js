import React from 'react'
import { Editor, Extension, Node, mergeAttributes, wrappingInputRule } from '@tiptap/core'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import StarterKit from '@tiptap/starter-kit'
import { Placeholder } from '@tiptap/extensions'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import * as primitives from '@deepseek-ai/dsh-client-ui-primitives'
import { markdownToProseMirrorDoc, proseMirrorDocToMarkdown } from './editor-markdown.js'

const {
  Button,
  Menu,
  SegmentedTabs,
  Tooltip,
  writeClipboard,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconCloseOutlineRegular,
  IconCopyOutlineRegular,
  IconFlatListOutlineRegular,
  IconTrashOutlineRegular,
} = primitives

const h = React.createElement
const NS_EDITOR = 'task-board-editor'
const MAX_DOC_BYTES = 64 * 1024
const WARN_DOC_BYTES = 48 * 1024
const IS_MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '')

const EN = {
  modeLabel: 'Editor mode',
  modeRich: 'Rich',
  modeMarkdown: 'Markdown',
  statusUnsaved: 'Unsaved',
  statusSaving: 'Saving…',
  statusSaved: 'Saved',
  statusRetrySave: 'Retry save',
  statusConflict: 'Conflict',
  saveShortcutTip: 'Save ({key})',
  uploadingImage: 'Uploading…',
  uploadFailed: 'Image upload failed',
  uploadUnavailable: 'Image upload requires DSH attachment service',
  dropImageHint: 'Drop images to insert into spec',
  cancel: 'Cancel',
  save: 'Save',
  saving: 'Saving…',
  copyMarkdown: 'Copy Markdown',
  copyCode: 'Copy',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  outlineLabel: 'Outline',
  bodyPlaceholder: "Write a spec, paste screenshots, or type '/' for blocks…",
  sourcePlaceholder: 'Write Markdown spec… (paste or drop images to upload)',
  sourceAria: 'Markdown source',
  templatesLabel: 'Templates',
  tplFeature: 'Feature Spec',
  tplBug: 'Bug Report',
  tplResearch: 'Tech Spike',
  tplAddImage: '+ Add image',
  tplFeatureMd: '## Background & Goal\n\nDescribe the problem, context, and expected outcome.\n\n## Design & Interaction\n\n- Key flow and interface changes\n- Edge cases and constraints\n\n## Acceptance Criteria\n\n- [ ] Core behavior works end-to-end\n- [ ] Existing checks pass',
  tplBugMd: '## Repro Steps\n\n1. Starting state and input\n2. Action performed\n3. Observed vs expected behavior\n\n## Root Cause\n\nSummarize the underlying cause and affected code paths.\n\n## Fix & Verification\n\n- [ ] Root cause fixed without regressions\n- [ ] Related call sites checked\n- [ ] Verification completed',
  tplResearchMd: '## Question & Scope\n\nDefine the decision to make, constraints, and non-goals.\n\n## Options Comparison\n\n| Option | Pros | Cons / Risks |\n| --- | --- | --- |\n| Option A | Simple to ship | Higher maintenance cost |\n| Option B | Clean architecture | More upfront effort |\n\n## Recommendation\n\nState the recommended path and concrete next steps.',
  insertImage: 'Image',
  insertResource: 'Artifact / Doc',
  imageAltPlaceholder: 'Caption / alt text…',
  imageZoom: 'Preview',
  imageDelete: 'Remove image',
  slashHeader: 'Insert block',
  slashEmpty: 'No matching blocks',
  grpBasic: 'Basic',
  grpStructure: 'Structure & Media',
  blkText: 'Text',
  blkTextDesc: 'Plain paragraph',
  blkH1: 'Heading 1',
  blkH1Desc: 'Major section title',
  blkH2: 'Heading 2',
  blkH2Desc: 'Section heading',
  blkH3: 'Heading 3',
  blkH3Desc: 'Subsection heading',
  blkBullet: 'Bullet list',
  blkBulletDesc: 'Unordered list',
  blkOrdered: 'Numbered list',
  blkOrderedDesc: 'Ordered steps',
  blkTask: 'Checklist',
  blkTaskDesc: 'Acceptance criteria & to-dos',
  blkQuote: 'Quote',
  blkQuoteDesc: 'Citation or note',
  blkCallout: 'Callout',
  blkCalloutDesc: 'Highlighted requirement or warning',
  blkCode: 'Code block',
  blkCodeDesc: 'Fenced code snippet',
  blkTable: 'Table',
  blkTableDesc: 'Structured rows and columns',
  blkImage: 'Image',
  blkImageDesc: 'Upload screenshot or diagram',
  blkArtifact: 'Artifact',
  blkArtifactDesc: 'Insert an artifact by ID or title',
  blkResource: 'Workspace file',
  blkResourceDesc: 'Insert a workspace document',
  blkHr: 'Divider',
  blkHrDesc: 'Horizontal section rule',
  turnInto: 'Turn into',
  duplicateBlock: 'Duplicate',
  moveUp: 'Move up',
  moveDown: 'Move down',
  deleteBlock: 'Delete',
  insertBelow: 'Insert block below',
  blockHandleTip: 'Click for options · Drag to reorder',
  bold: 'Bold',
  italic: 'Italic',
  strike: 'Strikethrough',
  inlineCode: 'Inline code',
  highlight: 'Highlight',
  link: 'Link',
  linkPlaceholder: 'https://…',
  linkApply: 'Apply',
  linkRemove: 'Remove',
  codeLanguage: 'Code language',
  langPlain: 'Plain text',
  tableAddRow: '+ Row',
  tableAddCol: '+ Col',
  tableDelRow: '− Row',
  tableDelCol: '− Col',
  tableDel: 'Delete table',
  calloutNote: 'Note',
  calloutTip: 'Tip',
  calloutWarning: 'Warning',
  calloutImportant: 'Important',
  calloutCaution: 'Caution',
  statLines: '{n} lines',
  statWords: '{n} words',
  statChars: '{n} chars',
  statBytes: '{kb} / 64 KiB',
  srcHeading: 'Heading',
  srcBold: 'Bold',
  srcCode: 'Code block',
  srcLink: 'Link',
  srcTable: 'Table',
  splitSubtask: 'Split subtask',
  splitSubtaskBusy: 'Splitting…',
  splitSubtaskTip: 'Create a subtask from selected text',
}

const ZH = {
  modeLabel: '编辑模式',
  modeRich: '富文本',
  modeMarkdown: 'Markdown',
  statusUnsaved: '未保存',
  statusSaving: '保存中…',
  statusSaved: '已保存',
  statusRetrySave: '重试保存',
  statusConflict: '存在冲突',
  saveShortcutTip: '{key} 保存',
  uploadingImage: '上传中…',
  uploadFailed: '图片上传失败',
  uploadUnavailable: '当前环境未启用附件服务，无法上传图片',
  dropImageHint: '释放鼠标将图片插入 Spec',
  cancel: '取消',
  save: '保存',
  saving: '保存中…',
  copyMarkdown: '复制 Markdown',
  copyCode: '复制',
  copied: '已复制',
  copyFailed: '复制失败',
  outlineLabel: '大纲',
  bodyPlaceholder: "撰写 Spec、粘贴截图，或输入 '/' 插入内容块…",
  sourcePlaceholder: '在此撰写 Markdown Spec…（支持直接粘贴或拖入图片）',
  sourceAria: 'Markdown 源码',
  templatesLabel: '快速模板',
  tplFeature: '功能 Spec',
  tplBug: 'Bug 排查',
  tplResearch: '技术调研',
  tplAddImage: '+ 上传截图',
  tplFeatureMd: '## 背景与目标\n\n说明要解决的问题、使用场景与预期效果。\n\n## 交互与方案\n\n- 核心流程与界面变更\n- 边界情况与约束\n\n## 验收标准\n\n- [ ] 主流程可完整走通\n- [ ] 现有校验与测试通过',
  tplBugMd: '## 复现步骤\n\n1. 初始状态与输入\n2. 触发操作\n3. 实际表现与预期表现\n\n## 根因分析\n\n说明故障根因与受影响的调用链路。\n\n## 修复与验证\n\n- [ ] 根因已修复且无回归\n- [ ] 同仓同类调用已排查\n- [ ] 验证步骤全部通过',
  tplResearchMd: '## 调研问题与范围\n\n明确待决策问题、约束条件与非目标范围。\n\n## 方案对比\n\n| 方案 | 优势 | 代价与风险 |\n| --- | --- | --- |\n| 方案 A | 落地快、改动小 | 后续维护成本高 |\n| 方案 B | 边界清晰、扩展性好 | 前期投入较高 |\n\n## 结论与建议\n\n给出推荐方案与下一步可执行动作。',
  insertImage: '图片',
  insertResource: '作品 / 文档',
  imageAltPlaceholder: '图片说明（Alt）…',
  imageZoom: '预览',
  imageDelete: '移除图片',
  slashHeader: '插入内容块',
  slashEmpty: '未找到匹配的内容块',
  grpBasic: '基础块',
  grpStructure: '结构与媒体',
  blkText: '正文',
  blkTextDesc: '普通段落文本',
  blkH1: '一级标题',
  blkH1Desc: '大号章节标题',
  blkH2: '二级标题',
  blkH2Desc: '中号小节标题',
  blkH3: '三级标题',
  blkH3Desc: '小号子标题',
  blkBullet: '无序列表',
  blkBulletDesc: '圆点项目列表',
  blkOrdered: '有序列表',
  blkOrderedDesc: '数字步骤列表',
  blkTask: '验收清单',
  blkTaskDesc: '可勾选待办与验收项',
  blkQuote: '引用',
  blkQuoteDesc: '引用说明或摘录',
  blkCallout: '提示框',
  blkCalloutDesc: '醒目的约束或注意框',
  blkCode: '代码块',
  blkCodeDesc: '等宽代码片段',
  blkTable: '表格',
  blkTableDesc: '结构化多列对比表',
  blkImage: '图片',
  blkImageDesc: '上传截图、草图或原型图',
  blkArtifact: '作品',
  blkArtifactDesc: '按 ID 或标题插入作品',
  blkResource: '工作区文件',
  blkResourceDesc: '插入工作区文档',
  blkHr: '分割线',
  blkHrDesc: '水平内容分隔线',
  turnInto: '转换为',
  duplicateBlock: '复制一份',
  moveUp: '上移',
  moveDown: '下移',
  deleteBlock: '删除',
  insertBelow: '在下方插入块',
  blockHandleTip: '点击打开操作 · 拖拽调整顺序',
  bold: '粗体',
  italic: '斜体',
  strike: '删除线',
  inlineCode: '行内代码',
  highlight: '高亮',
  link: '链接',
  linkPlaceholder: 'https://…',
  linkApply: '应用',
  linkRemove: '移除',
  codeLanguage: '代码语言',
  langPlain: '纯文本',
  tableAddRow: '+ 行',
  tableAddCol: '+ 列',
  tableDelRow: '− 行',
  tableDelCol: '− 列',
  tableDel: '删除表格',
  calloutNote: '说明',
  calloutTip: '建议',
  calloutWarning: '警告',
  calloutImportant: '重要',
  calloutCaution: '注意',
  statLines: '{n} 行',
  statWords: '{n} 字',
  statChars: '{n} 字符',
  statBytes: '{kb} / 64 KiB',
  srcHeading: '标题',
  srcBold: '粗体',
  srcCode: '代码块',
  srcLink: '链接',
  srcTable: '表格',
  splitSubtask: '拆为子任务',
  splitSubtaskBusy: '拆分中…',
  splitSubtaskTip: '将选中正文拆为子任务并就地替换为引用胶囊',
}

const CALLOUT_TONES = [
  { value: 'note', key: 'calloutNote', color: 'var(--dsw-alias-state-business-primary)' },
  { value: 'tip', key: 'calloutTip', color: 'var(--dsw-alias-state-success-primary)' },
  { value: 'warning', key: 'calloutWarning', color: 'var(--dsw-alias-state-warn-primary)' },
  { value: 'important', key: 'calloutImportant', color: 'var(--dsw-static-violet-400)' },
  { value: 'caution', key: 'calloutCaution', color: 'var(--dsw-alias-state-error-primary)' },
]

const CODE_LANGUAGES = [
  { value: '', labelKey: 'langPlain' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'bash', label: 'Bash' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'sql', label: 'SQL' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'diff', label: 'Diff' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'mermaid', label: 'Mermaid' },
]

const tf = (t, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))

const wrapTip = (label, child, side = 'bottom') => (Tooltip
  ? h(Tooltip, { label, side, portal: true, delayMs: 320 }, child)
  : child)

function isImeComposing(event) {
  return Boolean(event?.isComposing || event?.nativeEvent?.isComposing || event?.keyCode === 229)
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

async function copyTextSafe(text) {
  const str = String(text ?? '')
  try {
    if (typeof writeClipboard === 'function') {
      const ok = await writeClipboard(str)
      if (ok !== false) return true
    }
  } catch {}
  try {
    if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      const ta = document.createElement('textarea')
      ta.value = str
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      ta.style.pointerEvents = 'none'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return Boolean(ok)
    }
  } catch {}
  return false
}

function countDocumentWords(text) {
  const s = String(text ?? '').trim()
  if (!s) return 0
  const cjk = s.match(/[\u3400-\u9fff\uf900-\ufaff]/g)?.length ?? 0
  const latin = s.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ').match(/[A-Za-z0-9_]+/g)?.length ?? 0
  return cjk + latin
}

function utf8ByteLength(str) {
  const s = String(str ?? '')
  if (typeof TextEncoder === 'function') return new TextEncoder().encode(s).length
  return s.length
}

function stripInlineMarkdown(raw) {
  return String(raw ?? '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*{1,3}|_{1,3}|~~|==)/g, '')
    .replace(/<\/?mark>/gi, '')
    .trim()
}

function extractTelemetryFromDoc(doc) {
  const headings = []
  const checklist = []
  let imageCount = 0
  if (!doc) {
    return { headings, checklist, checklistTotal: 0, checklistDone: 0, imageCount: 0, wordCount: 0 }
  }
  doc.descendants((node, pos) => {
    const name = node.type.name
    if (name === 'heading') {
      const text = node.textContent.trim()
      if (text) {
        headings.push({
          id: `h-${headings.length}`,
          level: clamp(Number(node.attrs?.level) || 1, 1, 4),
          text,
          pos,
        })
      }
      return false
    }
    if (name === 'taskItem') {
      const parts = []
      node.forEach(child => {
        const cn = child.type.name
        if (cn !== 'taskList' && cn !== 'bulletList' && cn !== 'orderedList') {
          const piece = child.textContent.trim()
          if (piece) parts.push(piece)
        }
      })
      checklist.push({
        text: parts.join(' ').trim(),
        checked: Boolean(node.attrs?.checked),
      })
      return true
    }
    if (name === 'image') {
      imageCount += 1
      return false
    }
    return true
  })
  const plainText = doc.textBetween(0, doc.content.size, '\n', ' ')
  const checklistDone = checklist.reduce((n, item) => n + (item.checked ? 1 : 0), 0)
  return {
    headings,
    checklist,
    checklistTotal: checklist.length,
    checklistDone,
    imageCount,
    wordCount: countDocumentWords(plainText),
  }
}

function extractTelemetryFromMarkdown(markdown) {
  const raw = String(markdown ?? '').replace(/\r\n?/g, '\n')
  const lines = raw.split('\n')
  const headings = []
  const checklist = []
  let imageCount = 0
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  let offset = 0
  const plainLines = []

  for (const line of lines) {
    const fenceHit = /^ {0,3}(`{3,}|~{3,})/.exec(line)
    if (fenceHit) {
      const ch = fenceHit[1][0]
      const len = fenceHit[1].length
      if (!inFence) {
        inFence = true
        fenceChar = ch
        fenceLen = len
      } else if (ch === fenceChar && len >= fenceLen && new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}[ \\t]*$`).test(line)) {
        inFence = false
        fenceChar = ''
        fenceLen = 0
      }
      offset += line.length + 1
      continue
    }
    if (!inFence) {
      const hMatch = /^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*$/.exec(line)
      if (hMatch) {
        const text = stripInlineMarkdown(hMatch[2])
        if (text) {
          headings.push({
            id: `h-${headings.length}`,
            level: clamp(hMatch[1].length, 1, 4),
            text,
            pos: offset,
          })
        }
      }
      const tMatch = /^[ \t]*[-*+][ \t]+\[([ xX])\][ \t]+(.*)$/.exec(line)
      if (tMatch) {
        checklist.push({
          text: stripInlineMarkdown(tMatch[2]),
          checked: tMatch[1].toLowerCase() === 'x',
        })
      }
      const noCode = line.replace(/`[^`]*`/g, '')
      const imgMatches = noCode.match(/!\[[^\]]*\]\([^)\n]+\)/g)
      if (imgMatches) imageCount += imgMatches.length
      plainLines.push(stripInlineMarkdown(line))
    } else {
      plainLines.push(line)
    }
    offset += line.length + 1
  }

  const checklistDone = checklist.reduce((n, item) => n + (item.checked ? 1 : 0), 0)
  return {
    headings,
    checklist,
    checklistTotal: checklist.length,
    checklistDone,
    imageCount,
    wordCount: countDocumentWords(plainLines.join('\n')),
  }
}

function telemetrySignature(tel) {
  return JSON.stringify([
    tel.headings.map(x => [x.level, x.text, x.pos]),
    tel.checklist.map(x => [x.checked ? 1 : 0, x.text]),
    tel.imageCount,
    tel.wordCount,
  ])
}

function normalizeLinkUrl(raw) {
  const clean = String(raw ?? '').trim()
  if (!clean) return ''
  if (/^(?:javascript|vbscript|data):/i.test(clean)) return ''
  if (/^(?:https?:\/\/|dsh-resource:\/\/|mailto:|#|\/|\.\.?\/)/i.test(clean)) return clean
  return `https://${clean}`
}

const SMART_GH_URL_RE = /^https?:\/\/[A-Za-z0-9.-]*github[A-Za-z0-9.-]*\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/(?:pull|issues)\/[1-9]\d{0,9}(?:[/?#][^\s]*)?$/i

function detectSingleGithubUrl(raw) {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed || trimmed.includes('\n')) return null
  return SMART_GH_URL_RE.test(trimmed) ? trimmed : null
}

function convertBulletListToChecklistMarkdown(raw) {
  const text = String(raw ?? '').replace(/\r\n?/g, '\n').trim()
  if (!text || !text.includes('\n')) return null
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  if (lines.length < 2 || lines.length > 40) return null
  const items = []
  for (const line of lines) {
    const m = /^(?:[-*•])\s+(?!\[[ xX]\])(.+)$/.exec(line)
    if (!m) return null
    const body = m[1].trim()
    if (!body) return null
    items.push(`- [ ] ${body}`)
  }
  return items.join('\n')
}

function buildSubtaskResourceHref(taskId, label) {
  const p = new URLSearchParams()
  p.set('ref', String(taskId))
  if (label) p.set('title', String(label))
  return `dsh-resource://task?${p.toString().replace(/\(/g, '%28').replace(/\)/g, '%29')}`
}

function extractImageFiles(dataTransfer) {
  if (!dataTransfer) return []
  const files = []
  if (dataTransfer.items && dataTransfer.items.length > 0) {
    for (const item of dataTransfer.items) {
      if (item.kind === 'file' && /^image\/(?:png|jpeg|jpg|webp|gif)$/i.test(item.type || '')) {
        const f = item.getAsFile?.()
        if (f) files.push(f)
      }
    }
  }
  if (files.length === 0 && dataTransfer.files && dataTransfer.files.length > 0) {
    for (const f of dataTransfer.files) {
      if (/^image\/(?:png|jpeg|jpg|webp|gif)$/i.test(f.type || '') || /\.(?:png|jpe?g|webp|gif)$/i.test(f.name || '')) {
        files.push(f)
      }
    }
  }
  return files
}

function hasDraggedFiles(dataTransfer) {
  if (!dataTransfer) return false
  const types = Array.from(dataTransfer.types ?? [])
  return types.includes('Files')
}

const codeLangPluginKey = new PluginKey('tbeCodeLangMeta')

function buildCodeLangDecorations(doc) {
  const decos = []
  doc.descendants((node, pos) => {
    if (node.type.name === 'codeBlock') {
      const lang = String(node.attrs?.language || '').trim() || 'text'
      decos.push(Decoration.node(pos, pos + node.nodeSize, { 'data-language': lang }))
    }
  })
  return DecorationSet.create(doc, decos)
}

const CodeBlockLangMeta = Extension.create({
  name: 'codeBlockLangMeta',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: codeLangPluginKey,
        state: {
          init(_cfg, state) {
            return buildCodeLangDecorations(state.doc)
          },
          apply(tr, prev) {
            return tr.docChanged ? buildCodeLangDecorations(tr.doc) : prev
          },
        },
        props: {
          decorations(state) {
            return this.getState(state)
          },
        },
      }),
    ]
  },
})

const SpecCallout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      kind: {
        default: 'note',
        parseHTML: el => el.getAttribute('data-callout') || 'note',
        renderHTML: attrs => ({ 'data-callout': attrs.kind || 'note' }),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-callout]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { class: 'tbe-callout' }), 0]
  },
  addInputRules() {
    return [
      wrappingInputRule({
        find: /^>\s*\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s$/i,
        type: this.type,
        getAttributes: match => ({ kind: String(match[1] || 'note').toLowerCase() }),
      }),
    ]
  },
})

const SpecImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      mdSrc: {
        default: null,
        parseHTML: el => el.getAttribute('data-md-src') || el.getAttribute('src'),
        renderHTML: attrs => (attrs.mdSrc ? { 'data-md-src': attrs.mdSrc } : {}),
      },
    }
  },
})

function IconGlyph({ kind, size = 14 }) {
  const props = { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.45, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (kind === 'plus') return h('svg', props, h('path', { d: 'M8 3.2v9.6M3.2 8h9.6' }))
  if (kind === 'grip') {
    return h('svg', { ...props, stroke: 'none', fill: 'currentColor' },
      h('circle', { cx: 5.5, cy: 4, r: 1.1 }), h('circle', { cx: 10.5, cy: 4, r: 1.1 }),
      h('circle', { cx: 5.5, cy: 8, r: 1.1 }), h('circle', { cx: 10.5, cy: 8, r: 1.1 }),
      h('circle', { cx: 5.5, cy: 12, r: 1.1 }), h('circle', { cx: 10.5, cy: 12, r: 1.1 }))
  }
  if (kind === 'bold') return h('svg', { ...props, strokeWidth: 1.75 }, h('path', { d: 'M4.5 3.2h4a2.4 2.4 0 0 1 0 4.8h-4z' }), h('path', { d: 'M4.5 8h4.6a2.4 2.4 0 0 1 0 4.8H4.5z' }))
  if (kind === 'italic') return h('svg', props, h('path', { d: 'M6.5 3h5M4.5 13h5M9.5 3L6.5 13' }))
  if (kind === 'strike') return h('svg', props, h('path', { d: 'M2.5 8h11' }), h('path', { d: 'M11 4.8C10.6 3.7 9.5 3 8 3c-1.8 0-3 1-3 2.3 0 .8.4 1.4 1.3 1.8' }), h('path', { d: 'M5 11.2c.4 1.1 1.5 1.8 3 1.8 1.9 0 3.2-1 3.2-2.4' }))
  if (kind === 'code') return h('svg', props, h('path', { d: 'M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5' }))
  if (kind === 'codeblock') return h('svg', props, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 2 }), h('path', { d: 'M6 6.2L4.2 8 6 9.8M10 6.2L11.8 8 10 9.8' }))
  if (kind === 'link') return h('svg', props, h('path', { d: 'M6.8 9.2l2.4-2.4M5.3 7.3L3.9 8.7a2.4 2.4 0 1 0 3.4 3.4l1.4-1.4M10.7 8.7l1.4-1.4a2.4 2.4 0 1 0-3.4-3.4L7.3 5.3' }))
  if (kind === 'highlight') return h('svg', props, h('path', { d: 'M3 13h10M5.2 10.2l5.2-5.2a1.4 1.4 0 0 1 2 2l-5.2 5.2-2.6.6.6-2.6z' }))
  if (kind === 'image') return h('svg', props, h('rect', { x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }), h('circle', { cx: 5.6, cy: 6.2, r: 1.1 }), h('path', { d: 'M2.5 11.4l3.1-3 2.4 2.2 2.2-2.2 3.3 3' }))
  if (kind === 'artifact') return h('svg', props, h('rect', { x: 2, y: 2.6, width: 12, height: 10.8, rx: 2 }), h('path', { d: 'M4.8 10.4 7.3 7.4 9.5 9.4 11.4 6' }), h('circle', { cx: 5.2, cy: 5.5, r: .85, fill: 'currentColor', stroke: 'none' }))
  if (kind === 'resource') return h('svg', props, h('path', { d: 'M4 2.2h5.2L12.5 5.5v8.3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z' }), h('path', { d: 'M9 2.3v3.4h3.4M5.4 8.2h5.2M5.4 10.8h3.6' }))
  if (kind === 'checklist') return h('svg', props, h('rect', { x: 2.3, y: 3, width: 4.2, height: 4.2, rx: 1 }), h('path', { d: 'M3.2 5.1l.9.9 1.6-1.7' }), h('rect', { x: 2.3, y: 9.2, width: 4.2, height: 4.2, rx: 1 }), h('path', { d: 'M8.5 5.1h5M8.5 11.3h5' }))
  if (kind === 'table') return h('svg', props, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 1.6 }), h('path', { d: 'M2.2 6.4h11.6M2.2 9.8h11.6M6.8 6.4v6.8' }))
  if (kind === 'ul') return h('svg', props, h('circle', { cx: 3.3, cy: 4.5, r: .9, fill: 'currentColor', stroke: 'none' }), h('circle', { cx: 3.3, cy: 8, r: .9, fill: 'currentColor', stroke: 'none' }), h('circle', { cx: 3.3, cy: 11.5, r: .9, fill: 'currentColor', stroke: 'none' }), h('path', { d: 'M6.5 4.5h7M6.5 8h7M6.5 11.5h7' }))
  if (kind === 'ol') return h('svg', props, h('path', { d: 'M2.8 4.2h1.2v2.4M2.5 10.2c.4-.4 1.5-.5 1.7.2.2.6-.7 1.1-1.7 1.9h1.8' }), h('path', { d: 'M7 4.5h6.5M7 8h6.5M7 11.5h6.5' }))
  if (kind === 'quote') return h('svg', props, h('path', { d: 'M3 3.5v9' }), h('path', { d: 'M6.5 5.5h6.5M6.5 8.5h5M6.5 11.5h3.5' }))
  if (kind === 'callout') return h('svg', props, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 2.2 }), h('path', { d: 'M8 6.2v2.5' }), h('circle', { cx: 8, cy: 10.9, r: .7, fill: 'currentColor', stroke: 'none' }))
  if (kind === 'hr') return h('svg', props, h('path', { d: 'M2.5 8h11' }))
  if (kind === 'text') return h('svg', props, h('path', { d: 'M3.5 3.8h9M8 3.8v9' }))
  if (kind === 'h1') return h('svg', props, h('path', { d: 'M2.5 3.8v8.4M7.5 3.8v8.4M2.5 8h5M11 5.2l1.6-1.2v8.2' }))
  if (kind === 'h2') return h('svg', props, h('path', { d: 'M2.3 3.8v8.4M7 3.8v8.4M2.3 8H7M10 5.6c.4-.9 1.2-1.4 2.1-1.4 1.1 0 1.8.7 1.8 1.6 0 1-.8 1.8-3.8 4.4v2h4' }))
  if (kind === 'h3') return h('svg', props, h('path', { d: 'M2.3 3.8v8.4M7 3.8v8.4M2.3 8H7M10.1 4.6h3.4l-1.9 2.7c1.3.1 2.2.9 2.2 2.1 0 1.3-1 2.2-2.4 2.2-.8 0-1.4-.3-1.8-.8' }))
  if (kind === 'zoom') return h('svg', props, h('circle', { cx: 7.2, cy: 7.2, r: 4.5 }), h('path', { d: 'M10.6 10.6L14 14M7.2 5.2v4M5.2 7.2h4' }))
  if (kind === 'duplicate') return h('svg', props, h('rect', { x: 5.2, y: 5.2, width: 8.2, height: 8.2, rx: 1.4 }), h('path', { d: 'M10.8 5.2V3.8A1.2 1.2 0 0 0 9.6 2.6H3.8A1.2 1.2 0 0 0 2.6 3.8v5.8a1.2 1.2 0 0 0 1.2 1.2h1.4' }))
  if (kind === 'up') return h('svg', props, h('path', { d: 'M8 12.5v-9M4.4 7L8 3.4 11.6 7' }))
  if (kind === 'down') return h('svg', props, h('path', { d: 'M8 3.5v9M4.4 9L8 12.6 11.6 9' }))
  return null
}

function getSlashMatch(editor) {
  const { selection } = editor.state
  if (!selection.empty) return null
  const { $from } = selection
  if ($from.parent.type.name === 'codeBlock') return null
  const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc')
  const match = /(?:^|\s)\/([^\s/]{0,24})$/.exec(textBefore)
  if (!match) return null
  const query = match[1] ?? ''
  const offsetAdjust = match[0].startsWith('/') ? 0 : 1
  const from = selection.from - match[0].length + offsetAdjust
  return { from, to: selection.from, query }
}

function buildSlashItems(t, canUploadImage, canPickResource) {
  return [
    { id: 'text', group: 'grpBasic', glyph: 'text', hint: '', title: t('blkText'), desc: t('blkTextDesc'), keywords: 'text paragraph p zhengwen 正文 段落' },
    { id: 'h1', group: 'grpBasic', glyph: 'h1', hint: '#', title: t('blkH1'), desc: t('blkH1Desc'), keywords: 'h1 heading title 1 biaoti 标题 一级' },
    { id: 'h2', group: 'grpBasic', glyph: 'h2', hint: '##', title: t('blkH2'), desc: t('blkH2Desc'), keywords: 'h2 heading section 2 biaoti 标题 二级' },
    { id: 'h3', group: 'grpBasic', glyph: 'h3', hint: '###', title: t('blkH3'), desc: t('blkH3Desc'), keywords: 'h3 heading subsection 3 biaoti 标题 三级' },
    { id: 'task', group: 'grpBasic', glyph: 'checklist', hint: '[]', title: t('blkTask'), desc: t('blkTaskDesc'), keywords: 'todo task checklist acceptance checkbox 待办 清单 验收' },
    { id: 'bullet', group: 'grpBasic', glyph: 'ul', hint: '-', title: t('blkBullet'), desc: t('blkBulletDesc'), keywords: 'bullet ul list 无序 列表' },
    { id: 'ordered', group: 'grpBasic', glyph: 'ol', hint: '1.', title: t('blkOrdered'), desc: t('blkOrderedDesc'), keywords: 'ordered ol number list steps 有序 列表 步骤' },
    { id: 'callout', group: 'grpStructure', glyph: 'callout', hint: '[!]', title: t('blkCallout'), desc: t('blkCalloutDesc'), keywords: 'callout alert tip note warning 提示框 约束' },
    { id: 'quote', group: 'grpStructure', glyph: 'quote', hint: '>', title: t('blkQuote'), desc: t('blkQuoteDesc'), keywords: 'quote blockquote 引用' },
    { id: 'code', group: 'grpStructure', glyph: 'codeblock', hint: '```', title: t('blkCode'), desc: t('blkCodeDesc'), keywords: 'code snippet fence 代码' },
    { id: 'table', group: 'grpStructure', glyph: 'table', hint: '| |', title: t('blkTable'), desc: t('blkTableDesc'), keywords: 'table grid matrix 表格' },
    ...(canUploadImage ? [{ id: 'image', group: 'grpStructure', glyph: 'image', hint: 'img', title: t('blkImage'), desc: t('blkImageDesc'), keywords: 'image img photo screenshot upload 图片 截图 上传' }] : []),
    ...(canPickResource ? [
      { id: 'artifact', group: 'grpStructure', glyph: 'artifact', hint: 'art', title: t('blkArtifact'), desc: t('blkArtifactDesc'), keywords: 'artifact zuopin 作品' },
      { id: 'resource', group: 'grpStructure', glyph: 'resource', hint: 'ref', title: t('blkResource'), desc: t('blkResourceDesc'), keywords: 'resource doc file link wendang 文档 引用' },
    ] : []),
    { id: 'hr', group: 'grpStructure', glyph: 'hr', hint: '---', title: t('blkHr'), desc: t('blkHrDesc'), keywords: 'divider hr line 分割线' },
  ]
}

function runBlockInsert(editor, itemId, range, onPickImage, onPickResource) {
  let chain = editor.chain().focus()
  if (range) chain = chain.deleteRange(range)
  if (itemId === 'image') {
    chain.run()
    onPickImage?.()
    return
  }
  if (itemId === 'artifact' || itemId === 'resource') {
    const insertPos = range ? range.from : editor.state.selection.from
    chain.run()
    onPickResource?.(itemId === 'artifact' ? 'artifact' : 'file', insertPos)
    return
  }
  switch (itemId) {
    case 'text': chain.setParagraph().run(); break
    case 'h1': chain.setHeading({ level: 1 }).run(); break
    case 'h2': chain.setHeading({ level: 2 }).run(); break
    case 'h3': chain.setHeading({ level: 3 }).run(); break
    case 'bullet': chain.toggleBulletList().run(); break
    case 'ordered': chain.toggleOrderedList().run(); break
    case 'task': chain.toggleTaskList().run(); break
    case 'quote': chain.toggleBlockquote().run(); break
    case 'callout': chain.wrapIn('callout', { kind: 'note' }).run(); break
    case 'code': chain.setCodeBlock().run(); break
    case 'table': chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); break
    case 'hr': chain.setHorizontalRule().run(); break
    default: chain.run()
  }
}

function applyBlockTransform(editor, itemId) {
  const chain = editor.chain().focus()
  switch (itemId) {
    case 'text': chain.setParagraph().run(); break
    case 'h1': chain.setHeading({ level: 1 }).run(); break
    case 'h2': chain.setHeading({ level: 2 }).run(); break
    case 'h3': chain.setHeading({ level: 3 }).run(); break
    case 'bullet': chain.toggleBulletList().run(); break
    case 'ordered': chain.toggleOrderedList().run(); break
    case 'task': chain.toggleTaskList().run(); break
    case 'quote': chain.toggleBlockquote().run(); break
    case 'callout':
      if (editor.isActive('callout')) chain.lift('callout').run()
      else chain.wrapIn('callout', { kind: 'note' }).run()
      break
    case 'code': chain.toggleCodeBlock().run(); break
    default: chain.run()
  }
}

function currentBlockId(editor) {
  if (!editor) return 'text'
  if (editor.isActive('heading', { level: 1 })) return 'h1'
  if (editor.isActive('heading', { level: 2 })) return 'h2'
  if (editor.isActive('heading', { level: 3 })) return 'h3'
  if (editor.isActive('taskList')) return 'task'
  if (editor.isActive('bulletList')) return 'bullet'
  if (editor.isActive('orderedList')) return 'ordered'
  if (editor.isActive('callout')) return 'callout'
  if (editor.isActive('blockquote')) return 'quote'
  if (editor.isActive('codeBlock')) return 'code'
  return 'text'
}

function currentBlockLabel(editor, t) {
  const id = currentBlockId(editor)
  if (id === 'h1') return t('blkH1')
  if (id === 'h2') return t('blkH2')
  if (id === 'h3') return t('blkH3')
  if (id === 'task') return t('blkTask')
  if (id === 'bullet') return t('blkBullet')
  if (id === 'ordered') return t('blkOrdered')
  if (id === 'callout') return t('blkCallout')
  if (id === 'quote') return t('blkQuote')
  if (id === 'code') return t('blkCode')
  return t('blkText')
}

function getTopLevelBlocks(doc) {
  const out = []
  let pos = 0
  for (let i = 0; i < doc.childCount; i += 1) {
    const node = doc.child(i)
    out.push({ index: i, pos, size: node.nodeSize, node })
    pos += node.nodeSize
  }
  return out
}

function computeGutterTop(el, canvasRect) {
  const r = el.getBoundingClientRect()
  const baseTop = r.top - canvasRect.top
  const tag = el.tagName
  if (tag === 'H1') return Math.max(0, baseTop + 7)
  if (tag === 'H2') return Math.max(0, baseTop + 4)
  if (tag === 'H3') return Math.max(0, baseTop + 2)
  if (tag === 'PRE') return Math.max(0, baseTop + 4)
  if (el.classList?.contains('tbe-callout')) return Math.max(0, baseTop + 6)
  if (el.classList?.contains('tableWrapper')) return Math.max(0, baseTop + 6)
  return Math.max(0, baseTop + 1)
}

function findContextBlock(editor, canvasEl) {
  if (!editor || editor.isDestroyed || !canvasEl) return null
  const { selection } = editor.state
  const cRect = canvasEl.getBoundingClientRect()

  if (selection.node?.type?.name === 'image' || editor.isActive('image')) {
    const pos = selection.from
    let dom = null
    try { dom = editor.view.nodeDOM(pos) } catch {}
    const imgEl = dom instanceof Element
      ? (dom.tagName === 'IMG' ? dom : dom.querySelector('img'))
      : null
    const targetEl = imgEl || (dom instanceof Element ? dom : null)
    if (!targetEl) return null
    const r = targetEl.getBoundingClientRect()
    return {
      kind: 'image',
      pos,
      node: selection.node || null,
      top: Math.round(r.top - cRect.top),
      bottom: Math.round(r.bottom - cRect.top),
      left: Math.round(r.left - cRect.left),
      width: Math.round(r.width),
    }
  }

  const { $from } = selection
  for (let d = $from.depth; d > 0; d -= 1) {
    const name = $from.node(d).type.name
    if (name === 'codeBlock' || name === 'table' || name === 'callout') {
      const pos = $from.before(d)
      let dom = null
      try { dom = editor.view.nodeDOM(pos) } catch {}
      const el = dom instanceof Element ? dom : null
      if (!el) return null
      const r = el.getBoundingClientRect()
      return {
        kind: name,
        pos,
        node: $from.node(d),
        top: Math.round(r.top - cRect.top),
        bottom: Math.round(r.bottom - cRect.top),
        left: Math.round(r.left - cRect.left),
        width: Math.round(r.width),
      }
    }
  }
  return null
}

function moveTopLevelBlock(editor, fromIndex, toIndex) {
  const { state, view } = editor
  const blocks = getTopLevelBlocks(state.doc)
  if (fromIndex < 0 || fromIndex >= blocks.length) return false
  const clampedDest = clamp(toIndex, 0, blocks.length)
  if (clampedDest === fromIndex || clampedDest === fromIndex + 1) return false
  const moved = blocks[fromIndex]
  const tr = state.tr
  const slice = state.doc.slice(moved.pos, moved.pos + moved.size)
  let insertPos = clampedDest < blocks.length ? blocks[clampedDest].pos : state.doc.content.size
  tr.delete(moved.pos, moved.pos + moved.size)
  if (insertPos > moved.pos) insertPos -= moved.size
  tr.insert(insertPos, slice.content)
  tr.setSelection(TextSelection.near(tr.doc.resolve(clamp(insertPos + 1, 0, tr.doc.content.size))))
  view.dispatch(tr.scrollIntoView())
  view.focus()
  return true
}

function duplicateTopLevelBlock(editor, index) {
  const { state, view } = editor
  const blocks = getTopLevelBlocks(state.doc)
  const target = blocks[index]
  if (!target) return
  const tr = state.tr
  const insertPos = target.pos + target.size
  tr.insert(insertPos, target.node.copy(target.node.content))
  tr.setSelection(TextSelection.near(tr.doc.resolve(clamp(insertPos + 1, 0, tr.doc.content.size))))
  view.dispatch(tr.scrollIntoView())
  view.focus()
}

function deleteTopLevelBlock(editor, index) {
  const { state, view } = editor
  const blocks = getTopLevelBlocks(state.doc)
  const target = blocks[index]
  if (!target) return
  const tr = state.tr
  if (blocks.length === 1) {
    tr.replaceWith(0, state.doc.content.size, state.schema.nodes.paragraph.create())
  } else {
    tr.delete(target.pos, target.pos + target.size)
  }
  tr.setSelection(TextSelection.near(tr.doc.resolve(clamp(target.pos, 0, tr.doc.content.size))))
  view.dispatch(tr.scrollIntoView())
  view.focus()
}

function applySourceSnippet(textarea, currentValue, kind) {
  const start = textarea ? textarea.selectionStart : currentValue.length
  const end = textarea ? textarea.selectionEnd : currentValue.length
  const selected = currentValue.slice(start, end)
  let replacement = ''
  let selStart = start
  let selEnd = start
  if (kind === 'bold') {
    const inner = selected || 'text'
    replacement = `**${inner}**`
    selStart = start + 2
    selEnd = selStart + inner.length
  } else if (kind === 'italic') {
    const inner = selected || 'text'
    replacement = `*${inner}*`
    selStart = start + 1
    selEnd = selStart + inner.length
  } else if (kind === 'inlineCode') {
    const inner = selected || 'code'
    replacement = `\`${inner}\``
    selStart = start + 1
    selEnd = selStart + inner.length
  } else if (kind === 'heading') {
    const inner = selected || 'Section'
    replacement = `## ${inner}`
    selStart = start + 3
    selEnd = selStart + inner.length
  } else if (kind === 'code') {
    const inner = selected || ''
    replacement = `\`\`\`\n${inner}\n\`\`\``
    selStart = start + 4
    selEnd = selStart + inner.length
  } else if (kind === 'link') {
    const label = selected || 'label'
    replacement = `[${label}](https://)`
    selStart = start + label.length + 3
    selEnd = selStart + 8
  } else if (kind === 'table') {
    replacement = '| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |'
    selStart = start + 2
    selEnd = start + 10
  }
  const next = `${currentValue.slice(0, start)}${replacement}${currentValue.slice(end)}`
  return { next, selStart, selEnd }
}

export function createSpecEditorViews(ctx) {
  const regEn = ctx.locale.register(NS_EDITOR, 'en', EN)
  const regZh = ctx.locale.register(NS_EDITOR, 'zh', ZH)
  const subscribeLocale = cb => ctx.locale.subscribe(cb)
  const getLocaleRevision = () => ctx.locale.getSnapshot().revision

  function SpecEditor({
    initialMarkdown = '',
    externalMarkdown = undefined,
    externalVersion = 0,
    busy = false,
    saveStatus = 'idle',
    canUploadImage = false,
    onUploadImage = null,
    onPreviewImage = null,
    onPickResource = null,
    onOpenResource = null,
    onChange = null,
    onSave = null,
    onCancel = null,
    onDirtyChange = null,
    onTelemetryChange = null,
    onCopyMarkdown = null,
    onSplitSelectionToSubtask = null,
    onPasteGithubUrl = null,
    onToast = null,
    autoFocus = false,
    editorApiRef = null,
  }) {
    const locRev = React.useSyncExternalStore(subscribeLocale, getLocaleRevision, getLocaleRevision)
    const t = React.useMemo(() => ctx.locale.bind(NS_EDITOR), [locRev])
    const tabId = React.useId()

    const resolveImageUrl = React.useCallback(raw => String(raw ?? '').trim(), [])
    const normalizeRich = React.useCallback(
      md => proseMirrorDocToMarkdown(markdownToProseMirrorDoc(md, { resolveImageUrl })),
      [resolveImageUrl],
    )

    const initialSeed = typeof externalMarkdown === 'string' ? externalMarkdown : initialMarkdown
    const [mode, setMode] = React.useState('rich')
    const [markdownBody, setMarkdownBody] = React.useState(initialSeed)
    const [editor, setEditor] = React.useState(null)
    const [, setTick] = React.useState(0)
    const [, setCommittedTick] = React.useState(0)
    const [uploadingCount, setUploadingCount] = React.useState(0)
    const [dragOver, setDragOver] = React.useState(false)
    const [slashState, setSlashState] = React.useState(null)
    const [slashIdx, setSlashIdx] = React.useState(0)
    const [bubbleState, setBubbleState] = React.useState(null)
    const [linkEdit, setLinkEdit] = React.useState(null)
    const [blockMenu, setBlockMenu] = React.useState(null)
    const [hoveredBlock, setHoveredBlock] = React.useState(null)
    const [dragState, setDragState] = React.useState(null)
    const [ctxBlock, setCtxBlock] = React.useState(null)
    const [toolbarBlockMenuOpen, setToolbarBlockMenuOpen] = React.useState(false)
    const [bubbleBlockMenuOpen, setBubbleBlockMenuOpen] = React.useState(false)
    const [langMenuOpen, setLangMenuOpen] = React.useState(false)
    const [outlineMenuOpen, setOutlineMenuOpen] = React.useState(false)
    const [copiedDoc, setCopiedDoc] = React.useState(false)
    const [copiedCode, setCopiedCode] = React.useState(false)
    const [splittingSubtask, setSplittingSubtask] = React.useState(false)
    const [telemetry, setTelemetry] = React.useState(() => extractTelemetryFromMarkdown(initialSeed))

    const shellRef = React.useRef(null)
    const mountRef = React.useRef(null)
    const canvasRef = React.useRef(null)
    const sourceRef = React.useRef(null)
    const fileInputRef = React.useRef(null)
    const linkInputRef = React.useRef(null)
    const slashListRef = React.useRef(null)
    const editorRef = React.useRef(null)
    const markdownRef = React.useRef(initialSeed)
    const committedRef = React.useRef(initialSeed)
    const committedNormRef = React.useRef(null)
    if (committedNormRef.current === null) committedNormRef.current = normalizeRich(initialSeed)
    const lastEmittedRef = React.useRef(initialSeed)
    const richEditedRef = React.useRef(false)
    const didInitSyncRef = React.useRef(false)
    const prevLocRevRef = React.useRef(locRev)
    const modeRef = React.useRef('rich')
    const slashStateRef = React.useRef(null)
    const slashIdxRef = React.useRef(0)
    const slashDismissedRef = React.useRef(-1)
    const filteredSlashRef = React.useRef([])
    const blockMenuRef = React.useRef(null)
    const dragRef = React.useRef(null)
    const busyRef = React.useRef(busy)
    const autoFocusRef = React.useRef(autoFocus)
    const langMenuOpenRef = React.useRef(langMenuOpen)
    const saveStatusRef = React.useRef(saveStatus)
    const onChangeRef = React.useRef(onChange)
    const onSaveRef = React.useRef(onSave)
    const onUploadRef = React.useRef(onUploadImage)
    const onPreviewRef = React.useRef(onPreviewImage)
    const onPickResourceRef = React.useRef(onPickResource)
    const onOpenResourceRef = React.useRef(onOpenResource)
    const onTelemetryRef = React.useRef(onTelemetryChange)
    const onCopyMarkdownRef = React.useRef(onCopyMarkdown)
    const onSplitSubtaskRef = React.useRef(onSplitSelectionToSubtask)
    const onPasteGithubUrlRef = React.useRef(onPasteGithubUrl)
    const onToastRef = React.useRef(onToast)
    const canUploadRef = React.useRef(canUploadImage)
    const dragDepthRef = React.useRef(0)
    const blurTimerRef = React.useRef(0)
    const docCopyTimerRef = React.useRef(0)
    const codeCopyTimerRef = React.useRef(0)
    const asBuiltFlashTimerRef = React.useRef(0)
    const telemetryRef = React.useRef(telemetry)
    const lastTelemetrySigRef = React.useRef('')
    const tRef = React.useRef(t)

    modeRef.current = mode
    slashStateRef.current = slashState
    slashIdxRef.current = slashIdx
    blockMenuRef.current = blockMenu
    dragRef.current = dragState
    busyRef.current = busy
    langMenuOpenRef.current = langMenuOpen
    saveStatusRef.current = saveStatus
    onChangeRef.current = onChange
    onSaveRef.current = onSave
    onUploadRef.current = onUploadImage
    onPreviewRef.current = onPreviewImage
    onPickResourceRef.current = onPickResource
    onOpenResourceRef.current = onOpenResource
    onTelemetryRef.current = onTelemetryChange
    onCopyMarkdownRef.current = onCopyMarkdown
    onSplitSubtaskRef.current = onSplitSelectionToSubtask
    onPasteGithubUrlRef.current = onPasteGithubUrl
    onToastRef.current = onToast
    canUploadRef.current = canUploadImage
    telemetryRef.current = telemetry
    tRef.current = t

    const computeDirty = React.useCallback((md, curMode) => {
      const base = committedRef.current
      const baseNorm = committedNormRef.current
      return curMode === 'rich'
        ? (md !== base && md !== baseNorm)
        : (md !== base)
    }, [])

    const isDirty = computeDirty(markdownBody, mode)
    const isDirtyRef = React.useRef(isDirty)
    isDirtyRef.current = isDirty

    React.useEffect(() => {
      onDirtyChange?.(isDirty)
    }, [isDirty, onDirtyChange])

    React.useEffect(() => () => { onDirtyChange?.(false) }, [onDirtyChange])

    const publishTelemetry = React.useCallback(nextTel => {
      const sig = telemetrySignature(nextTel)
      if (sig === lastTelemetrySigRef.current) return
      lastTelemetrySigRef.current = sig
      telemetryRef.current = nextTel
      setTelemetry(nextTel)
      onTelemetryRef.current?.(nextTel)
    }, [])

    React.useEffect(() => {
      if (!mountRef.current) {
        publishTelemetry(extractTelemetryFromMarkdown(markdownRef.current))
      }
    }, [publishTelemetry])

    const commitLocalMarkdown = React.useCallback(nextMd => {
      markdownRef.current = nextMd
      setMarkdownBody(nextMd)
      if (nextMd !== lastEmittedRef.current) {
        lastEmittedRef.current = nextMd
        onChangeRef.current?.(nextMd)
      }
    }, [])

    const getLatestMarkdown = React.useCallback(() => {
      const ed = editorRef.current
      if (modeRef.current === 'rich' && richEditedRef.current && ed && !ed.isDestroyed) {
        return proseMirrorDocToMarkdown(ed.getJSON())
      }
      return markdownRef.current
    }, [])

    const canPickResource = typeof onPickResource === 'function'
    const allSlashItems = React.useMemo(
      () => buildSlashItems(t, canUploadImage, canPickResource),
      [t, canUploadImage, canPickResource],
    )

    const filteredSlash = React.useMemo(() => {
      if (!slashState) return []
      const q = slashState.query.trim().toLowerCase()
      if (!q) return allSlashItems
      return allSlashItems.filter(item =>
        item.title.toLowerCase().includes(q)
        || item.desc.toLowerCase().includes(q)
        || item.keywords.includes(q))
    }, [slashState, allSlashItems])

    filteredSlashRef.current = filteredSlash

    const groupedSlash = React.useMemo(() => {
      const groups = []
      let current = null
      filteredSlash.forEach((item, idx) => {
        if (!current || current.key !== item.group) {
          current = { key: item.group, items: [] }
          groups.push(current)
        }
        current.items.push({ item, idx })
      })
      return groups
    }, [filteredSlash])

    const triggerPickImage = React.useCallback(() => {
      if (busyRef.current) return
      if (!canUploadRef.current || typeof onUploadRef.current !== 'function') {
        onToastRef.current?.(tRef.current('uploadUnavailable'), 'error')
        return
      }
      fileInputRef.current?.click()
    }, [])

    const syncFloatingUi = React.useCallback(ed => {
      if (!ed || ed.isDestroyed) return
      setCtxBlock(findContextBlock(ed, canvasRef.current))
      const { selection } = ed.state
      const hit = getSlashMatch(ed)
      if (hit) {
        if (slashDismissedRef.current !== hit.from) {
          let coords = null
          try { coords = ed.view.coordsAtPos(selection.from) } catch {}
          if (coords) {
            const vh = typeof window !== 'undefined' ? window.innerHeight : 800
            const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
            const flipAbove = coords.bottom + 350 > vh && coords.top > 356
            const left = clamp(coords.left, 12, Math.max(12, vw - 320))
            const top = flipAbove ? Math.max(12, coords.top - 348) : Math.min(vh - 12, coords.bottom + 6)
            setSlashState(prev => {
              if (prev && prev.from === hit.from && prev.to === hit.to && prev.query === hit.query) {
                return { ...prev, left, top }
              }
              setSlashIdx(0)
              return { ...hit, left, top }
            })
            setBubbleState(null)
            return
          }
        }
      } else {
        slashDismissedRef.current = -1
        setSlashState(null)
      }

      if (!selection.empty && selection instanceof TextSelection && !ed.isActive('codeBlock') && !ed.isActive('image') && !blockMenuRef.current && !dragRef.current) {
        let fromCoords = null
        let toCoords = null
        try {
          fromCoords = ed.view.coordsAtPos(selection.from)
          toCoords = ed.view.coordsAtPos(selection.to)
        } catch {}
        if (fromCoords && toCoords) {
          const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
          const midX = (fromCoords.left + toCoords.right) / 2
          const topY = Math.min(fromCoords.top, toCoords.top) - 44
          setBubbleState({
            left: clamp(midX, 156, Math.max(156, vw - 156)),
            top: topY < 10 ? Math.max(fromCoords.bottom, toCoords.bottom) + 8 : topY,
          })
          return
        }
      }
      setBubbleState(null)
      setBubbleBlockMenuOpen(false)
      setLinkEdit(null)
    }, [])

    const insertUploadedAssets = React.useCallback((assets, dropPos = null) => {
      if (!assets || assets.length === 0) return
      if (modeRef.current === 'rich') {
        const ed = editorRef.current
        if (!ed || ed.isDestroyed) return
        const nodes = assets.map(a => ({
          type: 'image',
          attrs: {
            src: a.url,
            mdSrc: a.url,
            alt: a.alt || a.name || '',
            title: null,
          },
        }))
        let chain = ed.chain().focus()
        if (typeof dropPos === 'number') {
          chain = chain.insertContentAt(dropPos, nodes)
        } else {
          chain = chain.insertContent(nodes)
        }
        chain.run()
        richEditedRef.current = true
        const md = proseMirrorDocToMarkdown(ed.getJSON())
        commitLocalMarkdown(md)
        publishTelemetry(extractTelemetryFromDoc(ed.state.doc))
        return
      }
      const snippet = assets.map(a => `![${String(a.alt || a.name || '').replace(/[[\]]/g, '')}](${a.url})`).join('\n\n')
      const el = sourceRef.current
      const cur = markdownRef.current
      if (el) {
        const start = el.selectionStart ?? cur.length
        const end = el.selectionEnd ?? cur.length
        const lead = start > 0 && cur[start - 1] !== '\n' ? '\n\n' : ''
        const trail = end < cur.length && cur[end] !== '\n' ? '\n\n' : '\n'
        const next = `${cur.slice(0, start)}${lead}${snippet}${trail}${cur.slice(end)}`
        commitLocalMarkdown(next)
        publishTelemetry(extractTelemetryFromMarkdown(next))
        const nextPos = start + lead.length + snippet.length + trail.length
        requestAnimationFrame(() => {
          el.focus()
          el.setSelectionRange(nextPos, nextPos)
        })
      } else {
        const next = cur ? `${cur}\n\n${snippet}` : snippet
        commitLocalMarkdown(next)
        publishTelemetry(extractTelemetryFromMarkdown(next))
      }
    }, [commitLocalMarkdown, publishTelemetry])

    const uploadFiles = React.useCallback(async (files, dropPos = null) => {
      if (!files || files.length === 0 || busyRef.current) return
      if (!canUploadRef.current || typeof onUploadRef.current !== 'function') {
        onToastRef.current?.(tRef.current('uploadUnavailable'), 'error')
        return
      }
      setUploadingCount(c => c + files.length)
      const uploaded = []
      try {
        for (const file of files) {
          try {
            const res = await onUploadRef.current(file)
            if (res?.url) uploaded.push(res)
          } catch (err) {
            onToastRef.current?.(`${tRef.current('uploadFailed')}: ${err?.message || String(err)}`, 'error')
          }
        }
        if (uploaded.length > 0) insertUploadedAssets(uploaded, dropPos)
      } finally {
        setUploadingCount(c => Math.max(0, c - files.length))
      }
    }, [insertUploadedAssets])

    const insertResourceRef = React.useCallback((item, range = null) => {
      if (!item || busyRef.current) return
      if (item.kind === 'image' && item.rawUrl) {
        const dropPos = typeof range === 'number' ? range : (range && typeof range.from === 'number' ? range.from : null)
        insertUploadedAssets([{ url: item.rawUrl, alt: item.title || item.ref || '', name: item.title || item.ref || '' }], dropPos)
        return
      }
      const label = String(item.title || item.ref || '').trim()
      const href = String(item.href || '').trim()
      if (!href) return
      if (modeRef.current === 'rich') {
        const ed = editorRef.current
        if (!ed || ed.isDestroyed) return
        const nodes = [
          { type: 'text', text: label || href, marks: [{ type: 'link', attrs: { href } }] },
          { type: 'text', text: ' ' },
        ]
        let chain = ed.chain().focus()
        if (range && typeof range.from === 'number' && typeof range.to === 'number') {
          chain = chain.deleteRange(range).insertContentAt(range.from, nodes)
        } else if (typeof range === 'number') {
          const targetPos = clamp(range, 0, ed.state.doc.content.size)
          chain = chain.insertContentAt(targetPos, nodes)
        } else {
          chain = chain.insertContent(nodes)
        }
        chain.run()
        richEditedRef.current = true
        const md = proseMirrorDocToMarkdown(ed.getJSON())
        commitLocalMarkdown(md)
        publishTelemetry(extractTelemetryFromDoc(ed.state.doc))
        return
      }
      const escapedLabel = (label || href).replace(/([[\]])/g, '\\$1')
      const snippet = `[${escapedLabel}](${href})`
      const el = sourceRef.current
      const cur = markdownRef.current
      if (el) {
        const start = el.selectionStart ?? cur.length
        const end = el.selectionEnd ?? cur.length
        const next = `${cur.slice(0, start)}${snippet} ${cur.slice(end)}`
        commitLocalMarkdown(next)
        publishTelemetry(extractTelemetryFromMarkdown(next))
        const nextPos = start + snippet.length + 1
        requestAnimationFrame(() => {
          el.focus()
          el.setSelectionRange(nextPos, nextPos)
        })
      } else {
        const next = cur ? `${cur}\n\n${snippet}` : snippet
        commitLocalMarkdown(next)
        publishTelemetry(extractTelemetryFromMarkdown(next))
      }
    }, [commitLocalMarkdown, insertUploadedAssets, publishTelemetry])

    const triggerPickResource = React.useCallback((initialTab = 'artifact', insertPos = null) => {
      if (busyRef.current || typeof onPickResourceRef.current !== 'function') return
      onPickResourceRef.current(initialTab, item => {
        insertResourceRef(item, insertPos)
      })
    }, [insertResourceRef])

    const executeSlashCommand = React.useCallback(item => {
      const ed = editorRef.current
      const st = slashStateRef.current
      if (!ed || !st || !item) return
      runBlockInsert(ed, item.id, { from: st.from, to: st.to }, triggerPickImage, triggerPickResource)
      setSlashState(null)
      setSlashIdx(0)
      slashDismissedRef.current = -1
    }, [triggerPickImage, triggerPickResource])

    const triggerSave = React.useCallback(() => {
      if (busyRef.current) return
      const latest = getLatestMarkdown()
      markdownRef.current = latest
      setMarkdownBody(latest)
      const result = onSaveRef.current?.(latest)
      if (result && typeof result.then === 'function') {
        void result.then(ok => {
          if (ok === true && markdownRef.current === latest) {
            committedRef.current = latest
            committedNormRef.current = normalizeRich(latest)
            setCommittedTick(n => n + 1)
          }
        })
      } else if (result === true) {
        committedRef.current = latest
        committedNormRef.current = normalizeRich(latest)
        setCommittedTick(n => n + 1)
      }
    }, [getLatestMarkdown, normalizeRich])

    const openLinkEditor = React.useCallback(() => {
      const ed = editorRef.current
      if (!ed || ed.isDestroyed) return
      const currentHref = ed.getAttributes('link')?.href || ''
      let coords = null
      try { coords = ed.view.coordsAtPos(ed.state.selection.from) } catch {}
      if (coords) {
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
        const topY = coords.top - 44
        setBubbleState(prev => prev || {
          left: clamp(coords.left, 156, Math.max(156, vw - 156)),
          top: topY < 10 ? coords.bottom + 8 : topY,
        })
      }
      setLinkEdit({ value: currentHref, hasLink: Boolean(currentHref) })
    }, [])

    const insertTemplate = React.useCallback((kind = 'feature') => {
      if (busyRef.current) return
      const key = kind === 'bug' ? 'tplBugMd' : (kind === 'research' ? 'tplResearchMd' : 'tplFeatureMd')
      const tpl = tRef.current(key)
      const current = getLatestMarkdown()
      const wasEmpty = !current.trim()
      const nextMd = wasEmpty ? tpl : `${current.trimEnd()}\n\n${tpl}`
      if (modeRef.current === 'rich') {
        const ed = editorRef.current
        if (ed && !ed.isDestroyed) {
          const parsed = markdownToProseMirrorDoc(nextMd, { resolveImageUrl })
          richEditedRef.current = true
          ed.commands.setContent(parsed, { emitUpdate: true })
          ed.commands.focus(wasEmpty ? 'start' : 'end')
          return
        }
      }
      commitLocalMarkdown(nextMd)
      publishTelemetry(extractTelemetryFromMarkdown(nextMd))
      requestAnimationFrame(() => sourceRef.current?.focus())
    }, [commitLocalMarkdown, getLatestMarkdown, publishTelemetry, resolveImageUrl])

    const scrollToHeading = React.useCallback(index => {
      const item = telemetryRef.current.headings[index]
      if (!item) return
      if (modeRef.current === 'rich') {
        const ed = editorRef.current
        if (!ed || ed.isDestroyed) return
        let dom = null
        try { dom = ed.view.nodeDOM(item.pos) } catch {}
        if (!(dom instanceof Element)) {
          const nodes = mountRef.current?.querySelectorAll?.('.ProseMirror h1, .ProseMirror h2, .ProseMirror h3, .ProseMirror h4')
          dom = nodes?.[index] ?? null
        }
        dom?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
        const targetPos = clamp(item.pos + 1, 0, ed.state.doc.content.size)
        ed.chain().focus().setTextSelection(targetPos).run()
        return
      }
      const el = sourceRef.current
      if (!el) return
      const offset = clamp(item.pos, 0, markdownRef.current.length)
      el.focus()
      el.setSelectionRange(offset, offset)
      el.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    }, [])

    const scrollToAsBuilt = React.useCallback(() => {
      if (modeRef.current === 'rich') {
        const root = mountRef.current?.querySelector?.('.ProseMirror')
        if (!root) return
        const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4'))
        let targetEl = null
        for (let i = headings.length - 1; i >= 0; i -= 1) {
          if (/as-built/i.test(headings[i].textContent || '')) {
            targetEl = headings[i]
            break
          }
        }
        if (!targetEl) targetEl = headings[headings.length - 1] ?? root.lastElementChild ?? root
        targetEl?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
        if (targetEl instanceof Element) {
          targetEl.classList.remove('is-asbuilt-flash')
          void targetEl.offsetWidth
          targetEl.classList.add('is-asbuilt-flash')
          clearTimeout(asBuiltFlashTimerRef.current)
          asBuiltFlashTimerRef.current = setTimeout(() => {
            targetEl.classList.remove('is-asbuilt-flash')
          }, 1800)
        }
        return
      }
      const el = sourceRef.current
      if (!el) return
      const md = markdownRef.current
      const match = /(?:^|\n)(#{1,4}\s+[^\n]*as-built[^\n]*)/i.exec(md)
      const offset = match ? match.index + (match[0].startsWith('\n') ? 1 : 0) : md.length
      el.focus()
      el.setSelectionRange(offset, offset)
      el.scrollTop = el.scrollHeight
      el.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
    }, [])

    const focusEditor = React.useCallback((position = undefined) => {
      if (modeRef.current === 'rich') {
        const ed = editorRef.current
        if (ed && !ed.isDestroyed) {
          if (position) ed.commands.focus(position)
          else ed.commands.focus()
        }
      } else {
        const el = sourceRef.current
        if (!el) return
        el.focus()
        if (position === 'start') el.setSelectionRange(0, 0)
      }
    }, [])

    const dismissFloating = React.useCallback(() => {
      if (linkEdit) { setLinkEdit(null); return true }
      if (slashStateRef.current) {
        slashDismissedRef.current = slashStateRef.current.from
        setSlashState(null)
        return true
      }
      if (blockMenuRef.current) { setBlockMenu(null); return true }
      if (bubbleState) {
        setBubbleState(null)
        setBubbleBlockMenuOpen(false)
        return true
      }
      return false
    }, [linkEdit, bubbleState])

    React.useEffect(() => {
      if (!editorApiRef) return undefined
      editorApiRef.current = {
        scrollToHeading,
        scrollToAsBuilt,
        getMarkdown: getLatestMarkdown,
        flushNow() {
          if (!computeDirty(markdownRef.current, modeRef.current) && saveStatusRef.current !== 'dirty' && saveStatusRef.current !== 'error') {
            return
          }
          triggerSave()
        },
        insertTemplate,
        focus: focusEditor,
        dismissFloating,
      }
      return () => {
        if (editorApiRef) editorApiRef.current = null
      }
    }, [editorApiRef, scrollToHeading, scrollToAsBuilt, getLatestMarkdown, computeDirty, triggerSave, insertTemplate, focusEditor, dismissFloating])

    React.useEffect(() => {
      const mountEl = mountRef.current
      if (!mountEl) return undefined
      const initialDoc = markdownToProseMirrorDoc(markdownRef.current, { resolveImageUrl })
      const ed = new Editor({
        element: mountEl,
        editable: !busyRef.current,
        extensions: [
          StarterKit.configure({
            heading: { levels: [1, 2, 3, 4] },
            dropcursor: { color: 'var(--dsw-alias-state-business-primary)', width: 2 },
            link: {
              openOnClick: false,
              autolink: true,
              protocols: ['dsh-resource'],
              HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer nofollow' },
            },
          }),
          CodeBlockLangMeta,
          Placeholder.configure({
            placeholder: () => tRef.current('bodyPlaceholder'),
            includeChildren: false,
          }),
          TaskList,
          TaskItem.configure({ nested: true }),
          Table.configure({ resizable: false }),
          TableRow,
          TableHeader,
          TableCell,
          Highlight.configure({ multicolor: false }),
          SpecCallout,
          SpecImage.configure({ inline: false, allowBase64: false }),
        ],
        content: initialDoc,
        editorProps: {
          handleKeyDown(_view, event) {
            if (isImeComposing(event)) return false
            if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
              const k = event.key.toLowerCase()
              if (k === 's') {
                event.preventDefault()
                triggerSave()
                return true
              }
              if (k === 'k') {
                event.preventDefault()
                openLinkEditor()
                return true
              }
            }
            const slash = slashStateRef.current
            if (slash) {
              const list = filteredSlashRef.current
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                if (list.length > 0) setSlashIdx(i => (i + 1) % list.length)
                return true
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                if (list.length > 0) setSlashIdx(i => (i - 1 + list.length) % list.length)
                return true
              }
              if (event.key === 'Enter' || event.key === 'Tab') {
                if (list.length > 0) {
                  event.preventDefault()
                  const pick = list[Math.min(slashIdxRef.current, list.length - 1)] ?? list[0]
                  if (pick) executeSlashCommand(pick)
                  return true
                }
              }
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                slashDismissedRef.current = slash.from
                setSlashState(null)
                return true
              }
            }
            if (event.key === 'Escape' && blockMenuRef.current) {
              event.preventDefault()
              event.stopPropagation()
              setBlockMenu(null)
              return true
            }
            return false
          },
          handlePaste(view, event) {
            const imgs = extractImageFiles(event.clipboardData)
            if (imgs.length > 0) {
              event.preventDefault()
              void uploadFiles(imgs)
              return true
            }
            const plain = event.clipboardData?.getData?.('text/plain') || ''
            if (!plain) return false
            const inCode = Boolean(view?.state?.selection?.$from?.parent?.type?.name === 'codeBlock')
            if (inCode) return false
            const ghUrl = detectSingleGithubUrl(plain)
            if (ghUrl) {
              onPasteGithubUrlRef.current?.(ghUrl)
              return false
            }
            const checklistMd = convertBulletListToChecklistMarkdown(plain)
            if (checklistMd && editorRef.current && !editorRef.current.isDestroyed) {
              const parsed = markdownToProseMirrorDoc(checklistMd, { resolveImageUrl })
              if (Array.isArray(parsed?.content) && parsed.content.length > 0) {
                event.preventDefault()
                editorRef.current.chain().focus().insertContent(parsed.content).run()
                return true
              }
            }
            return false
          },
          handleDrop(view, event) {
            const imgs = extractImageFiles(event.dataTransfer)
            if (imgs.length === 0) return false
            event.preventDefault()
            setDragOver(false)
            dragDepthRef.current = 0
            const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })
            void uploadFiles(imgs, coords?.pos ?? null)
            return true
          },
          handleDoubleClickOn(_view, _pos, node) {
            if (node?.type?.name === 'image' && node.attrs?.src) {
              onPreviewRef.current?.({ src: node.attrs.src, alt: node.attrs.alt || '' })
              return true
            }
            return false
          },
        },
        onUpdate({ editor: cur }) {
          if (modeRef.current === 'rich') {
            const md = proseMirrorDocToMarkdown(cur.getJSON())
            if (md === committedRef.current || md === committedNormRef.current) {
              richEditedRef.current = false
              commitLocalMarkdown(committedRef.current)
            } else {
              richEditedRef.current = true
              commitLocalMarkdown(md)
            }
            publishTelemetry(extractTelemetryFromDoc(cur.state.doc))
          }
          setTick(n => n + 1)
          syncFloatingUi(cur)
        },
        onSelectionUpdate({ editor: cur }) {
          setTick(n => n + 1)
          syncFloatingUi(cur)
        },
        onBlur() {
          clearTimeout(blurTimerRef.current)
          blurTimerRef.current = setTimeout(() => {
            if (!editorRef.current || editorRef.current.isFocused) return
            if (document.activeElement?.closest?.('.tbe-bubble,.tbe-slash,.tbe-block-menu,.tbe-block-ctx,.tbe-bar,[role="menu"],[role="listbox"]')) return
            setSlashState(null)
            setBubbleState(null)
            setLinkEdit(null)
            if (!langMenuOpenRef.current) setCtxBlock(null)
          }, 120)
        },
      })

      editorRef.current = ed
      if (!richEditedRef.current) committedNormRef.current = proseMirrorDocToMarkdown(ed.getJSON())
      setEditor(ed)
      publishTelemetry(extractTelemetryFromDoc(ed.state.doc))
      if (autoFocusRef.current) requestAnimationFrame(() => { if (!ed.isDestroyed) ed.commands.focus('end') })
      return () => {
        clearTimeout(blurTimerRef.current)
        clearTimeout(docCopyTimerRef.current)
        clearTimeout(codeCopyTimerRef.current)
        clearTimeout(asBuiltFlashTimerRef.current)
        editorRef.current = null
        setEditor(null)
        ed.destroy()
      }
    }, [resolveImageUrl, executeSlashCommand, triggerSave, openLinkEditor, uploadFiles, commitLocalMarkdown, publishTelemetry, syncFloatingUi])

    React.useEffect(() => {
      if (prevLocRevRef.current === locRev) return
      prevLocRevRef.current = locRev
      const ed = editorRef.current
      if (ed && !ed.isDestroyed) {
        ed.view.dispatch(ed.state.tr.setMeta('localeChange', locRev).setMeta('skipTrailingNode', true))
      }
    }, [locRev])

    React.useEffect(() => {
      if (editor && !editor.isDestroyed) editor.setEditable(!busy)
    }, [editor, busy])

    const effectiveExternal = externalMarkdown !== undefined ? externalMarkdown : initialMarkdown
    React.useEffect(() => {
      if (!didInitSyncRef.current) {
        didInitSyncRef.current = true
        return
      }
      if (typeof effectiveExternal !== 'string') return
      const extNorm = normalizeRich(effectiveExternal)
      const localMd = markdownRef.current
      const matchesLocal = localMd === effectiveExternal || (modeRef.current === 'rich' && localMd === extNorm)
      if (matchesLocal) {
        committedRef.current = effectiveExternal
        committedNormRef.current = extNorm
        setCommittedTick(n => n + 1)
        return
      }
      if (computeDirty(localMd, modeRef.current)) return
      committedRef.current = effectiveExternal
      committedNormRef.current = extNorm
      richEditedRef.current = false
      lastEmittedRef.current = effectiveExternal
      markdownRef.current = effectiveExternal
      setMarkdownBody(effectiveExternal)
      setCommittedTick(n => n + 1)
      setSlashState(null)
      setBubbleState(null)
      setBlockMenu(null)
      setLinkEdit(null)
      const ed = editorRef.current
      if (ed && !ed.isDestroyed) {
        const parsed = markdownToProseMirrorDoc(effectiveExternal, { resolveImageUrl })
        ed.commands.setContent(parsed, { emitUpdate: false })
        committedNormRef.current = proseMirrorDocToMarkdown(ed.getJSON())
        setTick(n => n + 1)
        setCtxBlock(findContextBlock(ed, canvasRef.current))
        publishTelemetry(extractTelemetryFromDoc(ed.state.doc))
      } else {
        publishTelemetry(extractTelemetryFromMarkdown(effectiveExternal))
      }
    }, [effectiveExternal, externalVersion, computeDirty, normalizeRich, resolveImageUrl, publishTelemetry])

    React.useEffect(() => {
      if (mode !== 'markdown') return
      const el = sourceRef.current
      if (!el) return
      el.style.height = 'auto'
      el.style.height = `${Math.max(360, el.scrollHeight)}px`
    }, [mode, markdownBody])

    React.useEffect(() => {
      if (!slashListRef.current || !slashState) return
      const active = slashListRef.current.querySelector(`[data-slash-idx="${slashIdx}"]`)
      active?.scrollIntoView?.({ block: 'nearest' })
    }, [slashIdx, slashState])

    React.useEffect(() => {
      if (linkEdit) requestAnimationFrame(() => { linkInputRef.current?.focus(); linkInputRef.current?.select?.() })
    }, [linkEdit])

    React.useEffect(() => {
      if (!blockMenu) return undefined
      const onDown = ev => {
        if (!ev.target?.closest?.('.tbe-block-menu') && !ev.target?.closest?.('.tbe-gutter')) {
          setBlockMenu(null)
        }
      }
      document.addEventListener('pointerdown', onDown, true)
      return () => document.removeEventListener('pointerdown', onDown, true)
    }, [blockMenu])

    const hasCtxBlock = Boolean(ctxBlock)
    const isImageCtx = ctxBlock?.kind === 'image'
    React.useEffect(() => {
      if (!hasCtxBlock || mode !== 'rich') return undefined
      const refreshCtx = () => {
        const ed = editorRef.current
        if (ed && !ed.isDestroyed) setCtxBlock(findContextBlock(ed, canvasRef.current))
      }
      window.addEventListener('resize', refreshCtx)
      window.addEventListener('scroll', refreshCtx, true)
      const canvas = canvasRef.current
      if (isImageCtx && canvas) canvas.addEventListener('load', refreshCtx, true)
      return () => {
        window.removeEventListener('resize', refreshCtx)
        window.removeEventListener('scroll', refreshCtx, true)
        if (isImageCtx && canvas) canvas.removeEventListener('load', refreshCtx, true)
      }
    }, [hasCtxBlock, isImageCtx, mode])

    React.useEffect(() => {
      const onKey = ev => {
        if (ev.isComposing || ev.keyCode === 229 || isImeComposing(ev)) return
        if (ev.defaultPrevented || ev.repeat) return
        if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 's') {
          const shell = shellRef.current
          const target = ev.target
          const insideShell = Boolean(shell && shell.contains(target))
          const inOtherEditable = Boolean(target && !insideShell && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))
          if (inOtherEditable) return
          const targetDialog = target?.closest?.('[role="dialog"]')
          const shellDialog = shell?.closest?.('[role="dialog"]')
          if (targetDialog && targetDialog !== shellDialog) return
          if (insideShell || isDirtyRef.current || saveStatusRef.current === 'dirty') {
            ev.preventDefault()
            triggerSave()
          }
        }
      }
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }, [triggerSave])

    const switchMode = nextMode => {
      if (nextMode === mode) return
      setSlashState(null)
      setBubbleState(null)
      setBlockMenu(null)
      setLinkEdit(null)
      setHoveredBlock(null)
      setOutlineMenuOpen(false)
      if (nextMode === 'markdown') {
        const latest = getLatestMarkdown()
        markdownRef.current = latest
        setMarkdownBody(latest)
        setCtxBlock(null)
        setMode('markdown')
        publishTelemetry(extractTelemetryFromMarkdown(latest))
        requestAnimationFrame(() => sourceRef.current?.focus({ preventScroll: true }))
      } else {
        setMode('rich')
        const ed = editorRef.current
        if (ed && !ed.isDestroyed) {
          const parsed = markdownToProseMirrorDoc(markdownRef.current, { resolveImageUrl })
          ed.commands.setContent(parsed, { emitUpdate: false })
          richEditedRef.current = false
          setTick(n => n + 1)
          publishTelemetry(extractTelemetryFromDoc(ed.state.doc))
          requestAnimationFrame(() => {
            if (!ed.isDestroyed) {
              ed.commands.focus()
              setCtxBlock(findContextBlock(ed, canvasRef.current))
            }
          })
        }
      }
    }

    const insertSourceAction = kind => {
      const el = sourceRef.current
      const { next, selStart, selEnd } = applySourceSnippet(el, markdownRef.current, kind)
      commitLocalMarkdown(next)
      publishTelemetry(extractTelemetryFromMarkdown(next))
      requestAnimationFrame(() => {
        if (!sourceRef.current) return
        sourceRef.current.focus()
        sourceRef.current.setSelectionRange(selStart, selEnd)
      })
    }

    const handleCopyMarkdown = async () => {
      const latest = getLatestMarkdown()
      if (typeof onCopyMarkdownRef.current === 'function') {
        onCopyMarkdownRef.current(latest)
      } else {
        const ok = await copyTextSafe(latest)
        if (!ok) {
          onToastRef.current?.(t('copyFailed'), 'error')
          return
        }
      }
      setCopiedDoc(true)
      clearTimeout(docCopyTimerRef.current)
      docCopyTimerRef.current = setTimeout(() => setCopiedDoc(false), 1500)
    }

    const resolveBlockFromClientY = clientY => {
      const pmEl = mountRef.current?.querySelector('.ProseMirror')
      const canvasEl = canvasRef.current
      if (!pmEl || !canvasEl) return null
      const children = Array.from(pmEl.children)
      if (children.length === 0) return null
      const canvasRect = canvasEl.getBoundingClientRect()
      for (let i = 0; i < children.length; i += 1) {
        const rect = children[i].getBoundingClientRect()
        if (clientY >= rect.top - 8 && clientY <= rect.bottom + 8) {
          return { index: i, top: computeGutterTop(children[i], canvasRect) }
        }
      }
      return null
    }

    const handleCanvasPointerMove = ev => {
      if (dragState || blockMenu || mode !== 'rich') return
      const hit = resolveBlockFromClientY(ev.clientY)
      if (hit) {
        setHoveredBlock(prev => (prev && prev.index === hit.index && Math.abs(prev.top - hit.top) < 2 ? prev : hit))
      }
    }

    const handleCanvasPointerDownCapture = ev => {
      if (mode !== 'rich') return
      const target = ev.target
      if (!target || typeof target.closest !== 'function') return
      const chk = target.closest('ul[data-type="taskList"] input[type="checkbox"]')
      if (!chk) return
      const scrollers = []
      let cur = canvasRef.current?.parentElement ?? null
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const style = typeof window !== 'undefined' ? window.getComputedStyle(cur) : null
        if (style && /(auto|scroll)/.test(style.overflowY) && cur.scrollHeight > cur.clientHeight) {
          scrollers.push([cur, cur.scrollTop])
        }
        cur = cur.parentElement
      }
      if (scrollers.length === 0) return
      const restore = () => {
        for (const [el, top] of scrollers) {
          if (Math.abs(el.scrollTop - top) > 1) el.scrollTop = top
        }
      }
      requestAnimationFrame(() => {
        restore()
        requestAnimationFrame(restore)
      })
    }

    const handleCanvasClick = ev => {
      if (mode !== 'rich') return
      const anchor = ev.target?.closest?.('a[href]')
      const href = anchor?.getAttribute?.('href') || ''
      if (href.startsWith('dsh-resource://')) {
        ev.preventDefault()
        ev.stopPropagation()
        onOpenResourceRef.current?.(href)
        return
      }
      if (busy) return
      if (ev.target === canvasRef.current || ev.target === mountRef.current) {
        editorRef.current?.commands?.focus?.('end')
      }
    }

    const handleInsertBelow = () => {
      if (!editor || !hoveredBlock) return
      const blocks = getTopLevelBlocks(editor.state.doc)
      const target = blocks[hoveredBlock.index]
      if (!target) return
      const insertPos = target.pos + target.size
      const { tr } = editor.state
      tr.insert(insertPos, editor.state.schema.nodes.paragraph.create())
      tr.setSelection(TextSelection.near(tr.doc.resolve(insertPos + 1)))
      editor.view.dispatch(tr.scrollIntoView())
      editor.view.focus()
      slashDismissedRef.current = -1
      requestAnimationFrame(() => {
        if (!editor.isDestroyed) editor.commands.insertContent('/')
      })
    }

    const handleGripPointerDown = ev => {
      if (ev.button !== 0 || !editor || !hoveredBlock) return
      ev.preventDefault()
      const srcIndex = hoveredBlock.index
      const startX = ev.clientX
      const startY = ev.clientY
      let dragging = false
      let latestTarget = null

      const computeDrop = clientY => {
        const pmEl = mountRef.current?.querySelector('.ProseMirror')
        const canvasEl = canvasRef.current
        if (!pmEl || !canvasEl) return null
        const children = Array.from(pmEl.children)
        if (children.length === 0) return null
        const canvasRect = canvasEl.getBoundingClientRect()
        for (let i = 0; i < children.length; i += 1) {
          const rect = children[i].getBoundingClientRect()
          const mid = rect.top + rect.height / 2
          if (clientY < mid) return { destIndex: i, lineTop: Math.max(0, rect.top - canvasRect.top - 2) }
        }
        const lastRect = children[children.length - 1].getBoundingClientRect()
        return { destIndex: children.length, lineTop: lastRect.bottom - canvasRect.top + 2 }
      }

      const onMove = moveEv => {
        const dist = Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY)
        if (!dragging && dist > 6) {
          dragging = true
          setBlockMenu(null)
          setBubbleState(null)
          setSlashState(null)
        }
        if (!dragging) return
        const drop = computeDrop(moveEv.clientY)
        latestTarget = drop
        if (drop) setDragState({ srcIndex, destIndex: drop.destIndex, lineTop: drop.lineTop })
      }

      const onUp = upEv => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        setDragState(null)
        if (dragging) {
          if (latestTarget) moveTopLevelBlock(editor, srcIndex, latestTarget.destIndex)
          return
        }
        const left = clamp(upEv.clientX, 12, Math.max(12, window.innerWidth - 224))
        const top = clamp(upEv.clientY + 6, 12, Math.max(12, window.innerHeight - 360))
        setBlockMenu({ index: srcIndex, left, top })
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    }

    const runBlockMenuAction = action => {
      if (!editor || !blockMenu) return
      const idx = blockMenu.index
      setBlockMenu(null)
      if (action === 'duplicate') { duplicateTopLevelBlock(editor, idx); return }
      if (action === 'move-up') { moveTopLevelBlock(editor, idx, idx - 1); return }
      if (action === 'move-down') { moveTopLevelBlock(editor, idx, idx + 2); return }
      if (action === 'delete') { deleteTopLevelBlock(editor, idx); return }
      if (action.startsWith('turn:')) {
        const blocks = getTopLevelBlocks(editor.state.doc)
        const target = blocks[idx]
        if (target) {
          editor.chain().focus().setTextSelection(clamp(target.pos + 1, 0, editor.state.doc.content.size)).run()
          applyBlockTransform(editor, action.slice(5))
        }
      }
    }

    const commitLink = () => {
      if (!editor || !linkEdit) return
      const href = normalizeLinkUrl(linkEdit.value)
      if (!href) {
        editor.chain().focus().extendMarkRange('link').unsetLink().run()
      } else if (editor.state.selection.empty && !editor.isActive('link')) {
        editor.chain().focus().insertContent({
          type: 'text',
          text: href,
          marks: [{ type: 'link', attrs: { href } }],
        }).run()
      } else {
        editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
      }
      setLinkEdit(null)
    }

    const blockTransformItems = React.useMemo(() => [
      { id: 'text', label: t('blkText') },
      { id: 'h1', label: t('blkH1') },
      { id: 'h2', label: t('blkH2') },
      { id: 'h3', label: t('blkH3') },
      { id: 'task', label: t('blkTask') },
      { id: 'bullet', label: t('blkBullet') },
      { id: 'ordered', label: t('blkOrdered') },
      { id: 'quote', label: t('blkQuote') },
      { id: 'callout', label: t('blkCallout') },
      { id: 'code', label: t('blkCode') },
    ], [t])

    const outlineMenuItems = React.useMemo(() => {
      if (telemetry.headings.length < 2) return []
      const minLevel = telemetry.headings.reduce((m, item) => Math.min(m, item.level), 4)
      return telemetry.headings.map((hd, idx) => ({
        id: String(idx),
        label: `${'\u2002'.repeat(Math.max(0, hd.level - minLevel) * 2)}${hd.text}`,
      }))
    }, [telemetry.headings])

    const codeLang = ctxBlock?.kind === 'codeBlock' ? (editor?.getAttributes('codeBlock')?.language || '') : ''
    const calloutKind = ctxBlock?.kind === 'callout' ? (editor?.getAttributes('callout')?.kind || 'note') : 'note'
    const imageAttrs = ctxBlock?.kind === 'image' ? (editor?.getAttributes('image') || {}) : null
    const langMatch = CODE_LANGUAGES.find(item => item.value === codeLang)
    const codeLangLabel = langMatch ? (langMatch.label || t(langMatch.labelKey)) : (codeLang || t('langPlain'))
    const isEmptySpec = !markdownBody.trim()
    const saveKeyLabel = IS_MAC ? '⌘S' : 'Ctrl+S'

    const docBytes = React.useMemo(() => utf8ByteLength(markdownBody), [markdownBody])
    const lineCount = React.useMemo(() => (markdownBody ? markdownBody.split('\n').length : 1), [markdownBody])
    const charCount = markdownBody.length
    const kbText = (docBytes / 1024).toFixed(1)
    const budgetCls = `tbe-source-budget${docBytes > MAX_DOC_BYTES ? ' is-err' : (docBytes >= WARN_DOC_BYTES ? ' is-warn' : '')}`

    const shellStyle = {
      '--tbe-co-note': JSON.stringify(t('calloutNote')),
      '--tbe-co-tip': JSON.stringify(t('calloutTip')),
      '--tbe-co-warning': JSON.stringify(t('calloutWarning')),
      '--tbe-co-important': JSON.stringify(t('calloutImportant')),
      '--tbe-co-caution': JSON.stringify(t('calloutCaution')),
    }

    const renderStatusIndicator = () => {
      if (saveStatus === 'conflict') {
        return h('span', { className: 'tbe-status is-conflict', role: 'status' }, t('statusConflict'))
      }
      if (saveStatus === 'error') {
        return h('button', {
          type: 'button',
          className: 'tbe-status is-error',
          disabled: busy,
          onMouseDown: e => e.preventDefault(),
          onClick: triggerSave,
        }, t('statusRetrySave'))
      }
      if (saveStatus === 'saving') {
        return h('span', { className: 'tbe-status is-saving', role: 'status' },
          h('span', { className: 'tbe-status-dot', 'aria-hidden': true }),
          t('statusSaving'))
      }
      if (saveStatus === 'dirty' || isDirty) {
        return wrapTip(tf(t, 'saveShortcutTip', { key: saveKeyLabel }), h('button', {
          type: 'button',
          className: 'tbe-status is-dirty',
          disabled: busy,
          onMouseDown: e => e.preventDefault(),
          onClick: triggerSave,
        },
        h('span', { className: 'tbe-status-dot', 'aria-hidden': true }),
        t('statusUnsaved')))
      }
      if (saveStatus === 'saved') {
        return h('span', { className: 'tbe-status is-saved', role: 'status' },
          h(IconCheckOutlineRegular, { size: 12 }),
          t('statusSaved'))
      }
      return null
    }

    const fmtToolBtn = (label, glyph, active, onClick, disabled = false) => wrapTip(label, h('button', {
      type: 'button',
      className: `tbe-tool-btn${active ? ' is-active' : ''}`,
      disabled: busy || disabled,
      'aria-label': label,
      'aria-pressed': active || undefined,
      onMouseDown: e => e.preventDefault(),
      onClick,
    }, h(IconGlyph, { kind: glyph, size: 14 })))

    return h('div', {
      ref: shellRef,
      className: `tbe-shell${dragOver ? ' is-drop-over' : ''}`,
      style: shellStyle,
      onDragEnter: e => {
        if (!canUploadImage || !hasDraggedFiles(e.dataTransfer)) return
        dragDepthRef.current += 1
        setDragOver(true)
      },
      onDragOver: e => {
        if (!canUploadImage || !hasDraggedFiles(e.dataTransfer)) return
        e.preventDefault()
      },
      onDragLeave: e => {
        if (!canUploadImage || !hasDraggedFiles(e.dataTransfer)) return
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
        if (dragDepthRef.current === 0) setDragOver(false)
      },
      onDrop: e => {
        dragDepthRef.current = 0
        setDragOver(false)
        if (mode === 'markdown') {
          const imgs = extractImageFiles(e.dataTransfer)
          if (imgs.length > 0) {
            e.preventDefault()
            void uploadFiles(imgs)
          }
        }
      },
    },
    h('input', {
      ref: fileInputRef,
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp,image/gif',
      multiple: true,
      style: { display: 'none' },
      onChange: e => {
        const files = Array.from(e.target.files ?? [])
        e.target.value = ''
        if (files.length > 0) void uploadFiles(files)
      },
    }),

    h('div', { className: 'tbe-bar' },
      mode === 'rich' && editor ? h('div', { className: 'tbe-bar-left' },
        h(Menu, {
          open: toolbarBlockMenuOpen,
          onClose: () => setToolbarBlockMenuOpen(false),
          portal: true,
          dense: true,
          selectedId: currentBlockId(editor),
          anchor: h('button', {
            type: 'button',
            className: 'tbe-tool-btn is-label',
            disabled: busy,
            onMouseDown: e => e.preventDefault(),
            onClick: () => setToolbarBlockMenuOpen(v => !v),
          }, currentBlockLabel(editor, t), h(IconChevronDownOutlineRegular, { size: 11 })),
          items: blockTransformItems,
          onSelect: id => {
            setToolbarBlockMenuOpen(false)
            applyBlockTransform(editor, id)
          },
        }),
        h('span', { className: 'tbe-tool-sep', 'aria-hidden': true }),
        fmtToolBtn(t('bold'), 'bold', editor.isActive('bold'), () => editor.chain().focus().toggleBold().run()),
        fmtToolBtn(t('italic'), 'italic', editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run()),
        fmtToolBtn(t('inlineCode'), 'code', editor.isActive('code'), () => editor.chain().focus().toggleCode().run()),
        fmtToolBtn(t('blkTask'), 'checklist', editor.isActive('taskList'), () => editor.chain().focus().toggleTaskList().run()),
        fmtToolBtn(t('blkCode'), 'codeblock', editor.isActive('codeBlock'), () => editor.chain().focus().toggleCodeBlock().run()),
        fmtToolBtn(t('blkTable'), 'table', editor.isActive('table'), () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()),
        canUploadImage ? fmtToolBtn(t('insertImage'), 'image', false, triggerPickImage, uploadingCount > 0) : null,
        canPickResource ? fmtToolBtn(t('insertResource'), 'artifact', false, () => triggerPickResource('artifact')) : null,
        outlineMenuItems.length >= 2 ? h(React.Fragment, null,
          h('span', { className: 'tbe-tool-sep', 'aria-hidden': true }),
          h(Menu, {
            open: outlineMenuOpen,
            onClose: () => setOutlineMenuOpen(false),
            portal: true,
            dense: true,
            anchor: h('button', {
              type: 'button',
              className: 'tbe-tool-btn is-label',
              disabled: busy,
              onMouseDown: e => e.preventDefault(),
              onClick: () => setOutlineMenuOpen(v => !v),
            },
            h(IconFlatListOutlineRegular, { size: 13 }),
            t('outlineLabel'),
            h('span', { className: 'tbe-outline-count' }, `(${outlineMenuItems.length})`)),
            items: outlineMenuItems,
            onSelect: id => {
              setOutlineMenuOpen(false)
              scrollToHeading(Number(id))
            },
          })) : null) : null,

      h('div', { className: 'tbe-bar-right' },
        uploadingCount > 0 ? h('span', { className: 'tbe-uploading', role: 'status' }, t('uploadingImage')) : null,
        renderStatusIndicator(),
        SegmentedTabs ? h(SegmentedTabs, {
          size: 'sm',
          label: t('modeLabel'),
          value: mode,
          items: [
            { id: `${tabId}-rich`, panelId: `${tabId}-rich-panel`, value: 'rich', label: t('modeRich') },
            { id: `${tabId}-md`, panelId: `${tabId}-md-panel`, value: 'markdown', label: t('modeMarkdown') },
          ],
          onChange: switchMode,
        }) : null,
        wrapTip(copiedDoc ? t('copied') : t('copyMarkdown'), h('button', {
          type: 'button',
          className: `tbe-tool-btn${copiedDoc ? ' is-active' : ''}`,
          'aria-label': t('copyMarkdown'),
          onMouseDown: e => e.preventDefault(),
          onClick: () => { void handleCopyMarkdown() },
        }, copiedDoc ? h(IconCheckOutlineRegular, { size: 13 }) : h(IconCopyOutlineRegular, { size: 13 }))),
        onCancel ? h(React.Fragment, null,
          h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onCancel }, t('cancel')),
          h(Button, {
            size: 'sm',
            variant: 'primary',
            disabled: busy || uploadingCount > 0,
            icon: h(IconCheckOutlineRegular, { size: 13 }),
            onClick: triggerSave,
          }, busy || saveStatus === 'saving' ? t('saving') : t('save'))) : null)),

    h('div', { className: `tbe-body${mode === 'markdown' ? ' is-source' : ''}` },
      h('div', {
        id: `${tabId}-rich-panel`,
        role: 'tabpanel',
        'aria-labelledby': `${tabId}-rich`,
        hidden: mode !== 'rich',
        ref: canvasRef,
        className: `tbe-canvas${mode !== 'rich' ? ' is-hidden' : ''}${dragState ? ' is-dragging' : ''}`,
        onPointerMove: handleCanvasPointerMove,
        onPointerDownCapture: handleCanvasPointerDownCapture,
        onPointerLeave: () => { if (!dragState && !blockMenu) setHoveredBlock(null) },
        onClick: handleCanvasClick,
      },
      ctxBlock && mode === 'rich' && !busy && ctxBlock.kind === 'codeBlock' ? h('div', {
        className: 'tbe-block-ctx is-code',
        style: { top: `${Math.max(3, ctxBlock.top + 3)}px` },
        onMouseDown: e => e.preventDefault(),
      },
      h(Menu, {
        open: langMenuOpen,
        onClose: () => setLangMenuOpen(false),
        portal: true,
        dense: true,
        selectedId: codeLang || '__plain__',
        anchor: h('button', {
          type: 'button',
          className: 'tbe-ctx-btn',
          'aria-label': t('codeLanguage'),
          onClick: () => setLangMenuOpen(v => !v),
        }, codeLangLabel, h(IconChevronDownOutlineRegular, { size: 11 })),
        items: CODE_LANGUAGES.map(item => ({
          id: item.value || '__plain__',
          label: item.label || t(item.labelKey),
        })),
        onSelect: id => {
          setLangMenuOpen(false)
          const nextLang = id === '__plain__' ? null : id
          editor?.chain().focus().updateAttributes('codeBlock', { language: nextLang }).run()
        },
      }),
      h('button', {
        type: 'button',
        className: 'tbe-ctx-btn',
        onClick: async () => {
          const codeText = ctxBlock.node?.textContent ?? ''
          const ok = await copyTextSafe(codeText)
          if (ok) {
            setCopiedCode(true)
            clearTimeout(codeCopyTimerRef.current)
            codeCopyTimerRef.current = setTimeout(() => setCopiedCode(false), 1500)
          }
        },
      }, copiedCode ? h(IconCheckOutlineRegular, { size: 12 }) : h(IconCopyOutlineRegular, { size: 12 }), copiedCode ? t('copied') : t('copyCode'))) : null,

      ctxBlock && mode === 'rich' && !busy && ctxBlock.kind === 'callout' ? h('div', {
        className: 'tbe-block-ctx is-callout',
        style: { top: `${Math.max(6, ctxBlock.top + 6)}px` },
        onMouseDown: e => e.preventDefault(),
      },
      CALLOUT_TONES.map(tone => wrapTip(t(tone.key), h('button', {
        key: tone.value,
        type: 'button',
        className: `tbe-tone-dot${calloutKind === tone.value ? ' is-active' : ''}`,
        style: { '--tone': tone.color },
        'aria-label': t(tone.key),
        'aria-pressed': calloutKind === tone.value,
        onClick: () => editor?.chain().focus().updateAttributes('callout', { kind: tone.value }).run(),
      }), 'top'))) : null,

      ctxBlock && mode === 'rich' && !busy && ctxBlock.kind === 'table' ? h('div', {
        className: 'tbe-block-ctx is-table',
        style: { top: `${ctxBlock.top >= 34 ? ctxBlock.top - 34 : ctxBlock.top + 4}px` },
        onMouseDown: e => e.preventDefault(),
      },
      h('button', { type: 'button', className: 'tbe-ctx-btn', onClick: () => editor?.chain().focus().addRowAfter().run() }, t('tableAddRow')),
      h('button', { type: 'button', className: 'tbe-ctx-btn', onClick: () => editor?.chain().focus().addColumnAfter().run() }, t('tableAddCol')),
      h('button', { type: 'button', className: 'tbe-ctx-btn', onClick: () => editor?.chain().focus().deleteRow().run() }, t('tableDelRow')),
      h('button', { type: 'button', className: 'tbe-ctx-btn', onClick: () => editor?.chain().focus().deleteColumn().run() }, t('tableDelCol')),
      h('span', { className: 'tbe-ctx-sep', 'aria-hidden': true }),
      wrapTip(t('tableDel'), h('button', {
        type: 'button',
        className: 'tbe-ctx-btn is-danger',
        'aria-label': t('tableDel'),
        onClick: () => editor?.chain().focus().deleteTable().run(),
      }, h(IconTrashOutlineRegular, { size: 13 })), 'top')) : null,

      ctxBlock && mode === 'rich' && !busy && ctxBlock.kind === 'image' && imageAttrs ? h('div', {
        className: 'tbe-block-ctx is-image',
        style: {
          top: `${Math.max(4, ctxBlock.bottom + 8)}px`,
          left: `${Math.max(0, ctxBlock.left)}px`,
        },
        onMouseDown: e => { if (e.target?.tagName !== 'INPUT') e.preventDefault() },
      },
      h('input', {
        type: 'text',
        className: 'tbe-alt-in',
        value: imageAttrs.alt || '',
        placeholder: t('imageAltPlaceholder'),
        'aria-label': t('imageAltPlaceholder'),
        onChange: e => editor?.commands.updateAttributes('image', { alt: e.target.value }),
        onKeyDown: e => {
          if (isImeComposing(e)) return
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault()
            editor?.commands.focus()
          }
        },
      }),
      onPreviewImage && imageAttrs.src ? h(React.Fragment, null,
        h('span', { className: 'tbe-ctx-sep', 'aria-hidden': true }),
        h('button', {
          type: 'button',
          className: 'tbe-ctx-btn',
          onClick: () => onPreviewImage({ src: imageAttrs.src, alt: imageAttrs.alt || '' }),
        }, h(IconGlyph, { kind: 'zoom', size: 12 }), t('imageZoom'))) : null,
      h('span', { className: 'tbe-ctx-sep', 'aria-hidden': true }),
      wrapTip(t('imageDelete'), h('button', {
        type: 'button',
        className: 'tbe-ctx-btn is-danger',
        'aria-label': t('imageDelete'),
        onClick: () => editor?.chain().focus().deleteSelection().run(),
      }, h(IconTrashOutlineRegular, { size: 13 })), 'top')) : null,

      hoveredBlock && mode === 'rich' && !busy ? h('div', {
        className: 'tbe-gutter',
        style: { top: `${hoveredBlock.top}px` },
      },
      h('button', {
        type: 'button',
        className: 'tbe-gutter-btn',
        title: t('insertBelow'),
        'aria-label': t('insertBelow'),
        onMouseDown: e => e.preventDefault(),
        onClick: handleInsertBelow,
      }, h(IconGlyph, { kind: 'plus', size: 12 })),
      h('button', {
        type: 'button',
        className: 'tbe-gutter-btn is-drag',
        title: t('blockHandleTip'),
        'aria-label': t('blockHandleTip'),
        onPointerDown: handleGripPointerDown,
      }, h(IconGlyph, { kind: 'grip', size: 12 }))) : null,
      dragState ? h('div', { className: 'tbe-drop-line', style: { top: `${dragState.lineTop}px` } }) : null,
      h('div', { ref: mountRef, className: 'tbe-pm' }),

      isEmptySpec && mode === 'rich' && !busy ? h('div', { className: 'tbe-starters' },
        h('span', { className: 'tbe-starters-lbl' }, t('templatesLabel')),
        h('button', {
          type: 'button',
          className: 'tbe-starter-pill',
          onMouseDown: e => e.preventDefault(),
          onClick: () => insertTemplate('feature'),
        }, t('tplFeature')),
        h('button', {
          type: 'button',
          className: 'tbe-starter-pill',
          onMouseDown: e => e.preventDefault(),
          onClick: () => insertTemplate('bug'),
        }, t('tplBug')),
        h('button', {
          type: 'button',
          className: 'tbe-starter-pill',
          onMouseDown: e => e.preventDefault(),
          onClick: () => insertTemplate('research'),
        }, t('tplResearch')),
        canUploadImage ? h('button', {
          type: 'button',
          className: 'tbe-starter-pill is-subtle',
          disabled: uploadingCount > 0,
          onMouseDown: e => e.preventDefault(),
          onClick: triggerPickImage,
        }, t('tplAddImage')) : null) : null),

      mode === 'markdown' ? h('div', {
        id: `${tabId}-md-panel`,
        role: 'tabpanel',
        'aria-labelledby': `${tabId}-md`,
        className: 'tbe-source-card',
      },
      h('div', { className: 'tbe-source-bar' },
        h('div', { className: 'tbe-source-group' },
          h('span', { className: 'tbe-source-tag' }, 'MARKDOWN'),
          wrapTip(t('srcHeading'), h('button', { type: 'button', className: 'tbe-ctx-btn', disabled: busy, 'aria-label': t('srcHeading'), onClick: () => insertSourceAction('heading') }, h(IconGlyph, { kind: 'h2', size: 13 }))),
          wrapTip(t('srcBold'), h('button', { type: 'button', className: 'tbe-ctx-btn', disabled: busy, 'aria-label': t('srcBold'), onClick: () => insertSourceAction('bold') }, h(IconGlyph, { kind: 'bold', size: 13 }))),
          wrapTip(t('srcCode'), h('button', { type: 'button', className: 'tbe-ctx-btn', disabled: busy, 'aria-label': t('srcCode'), onClick: () => insertSourceAction('code') }, h(IconGlyph, { kind: 'codeblock', size: 13 }))),
          wrapTip(t('srcLink'), h('button', { type: 'button', className: 'tbe-ctx-btn', disabled: busy, 'aria-label': t('srcLink'), onClick: () => insertSourceAction('link') }, h(IconGlyph, { kind: 'link', size: 13 }))),
          wrapTip(t('srcTable'), h('button', { type: 'button', className: 'tbe-ctx-btn', disabled: busy, 'aria-label': t('srcTable'), onClick: () => insertSourceAction('table') }, h(IconGlyph, { kind: 'table', size: 13 })))),
        h('div', { className: 'tbe-source-group' },
          canUploadImage ? h('button', {
            type: 'button',
            className: 'tbe-ctx-btn',
            disabled: busy || uploadingCount > 0,
            onClick: triggerPickImage,
          }, h(IconGlyph, { kind: 'image', size: 13 }), t('insertImage')) : null,
          canPickResource ? h('button', {
            type: 'button',
            className: 'tbe-ctx-btn',
            disabled: busy,
            onClick: () => triggerPickResource('artifact'),
          }, h(IconGlyph, { kind: 'artifact', size: 13 }), t('insertResource')) : null)),
      h('textarea', {
        ref: sourceRef,
        className: 'tbe-source-ta',
        value: markdownBody,
        readOnly: busy,
        spellCheck: false,
        placeholder: t('sourcePlaceholder'),
        'aria-label': t('sourceAria'),
        onChange: e => {
          const v = e.target.value
          commitLocalMarkdown(v)
          publishTelemetry(extractTelemetryFromMarkdown(v))
        },
        onPaste: e => {
          const imgs = extractImageFiles(e.clipboardData)
          if (imgs.length > 0) {
            e.preventDefault()
            void uploadFiles(imgs)
            return
          }
          const plain = e.clipboardData?.getData?.('text/plain') || ''
          const ghUrl = detectSingleGithubUrl(plain)
          if (ghUrl) onPasteGithubUrlRef.current?.(ghUrl)
        },
        onKeyDown: e => {
          if (isImeComposing(e)) return
          if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault()
            const el = e.currentTarget
            const start = el.selectionStart
            const end = el.selectionEnd
            const next = `${markdownRef.current.slice(0, start)}  ${markdownRef.current.slice(end)}`
            commitLocalMarkdown(next)
            publishTelemetry(extractTelemetryFromMarkdown(next))
            requestAnimationFrame(() => el.setSelectionRange(start + 2, start + 2))
            return
          }
          if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
            const key = e.key.toLowerCase()
            if (key === 's') { e.preventDefault(); triggerSave(); return }
            if (key === 'b') { e.preventDefault(); insertSourceAction('bold'); return }
            if (key === 'i') { e.preventDefault(); insertSourceAction('italic'); return }
            if (key === 'e') { e.preventDefault(); insertSourceAction('inlineCode'); return }
            if (key === 'k') { e.preventDefault(); insertSourceAction('link') }
          }
        },
      }),
      h('div', { className: 'tbe-source-foot' },
        h('span', null, `${tf(t, 'statLines', { n: lineCount })} · ${tf(t, 'statWords', { n: telemetry.wordCount })} · ${tf(t, 'statChars', { n: charCount })}`),
        h('span', { className: budgetCls }, tf(t, 'statBytes', { kb: kbText })))) : null,

      dragOver ? h('div', { className: 'tbe-drop-overlay', 'aria-live': 'polite' }, t('dropImageHint')) : null),

    bubbleState && mode === 'rich' && editor ? h('div', {
      className: `tbe-bubble${shellRef.current?.closest?.('[role="dialog"], .tbp-modal') ? ' is-in-modal' : ''}`,
      role: 'toolbar',
      style: { left: `${bubbleState.left}px`, top: `${bubbleState.top}px` },
      onMouseDown: e => { if (e.target?.tagName !== 'INPUT') e.preventDefault() },
    },
    linkEdit
      ? h('div', { className: 'tbe-link-row' },
        h('input', {
          ref: linkInputRef,
          type: 'text',
          className: 'tbe-link-in',
          value: linkEdit.value,
          placeholder: t('linkPlaceholder'),
          'aria-label': t('link'),
          onChange: e => setLinkEdit(prev => (prev ? { ...prev, value: e.target.value } : null)),
          onKeyDown: e => {
            if (isImeComposing(e)) return
            if (e.key === 'Enter') { e.preventDefault(); commitLink() }
            else if (e.key === 'Escape') { e.preventDefault(); setLinkEdit(null); editor.commands.focus() }
          },
        }),
        h(Button, { size: 'sm', variant: 'primary', onClick: commitLink }, t('linkApply')),
        linkEdit.hasLink ? h(Button, {
          size: 'sm',
          variant: 'ghost',
          onClick: () => {
            editor.chain().focus().extendMarkRange('link').unsetLink().run()
            setLinkEdit(null)
          },
        }, t('linkRemove')) : null,
        h(Button, {
          size: 'sm',
          variant: 'ghost',
          'aria-label': t('cancel'),
          icon: h(IconCloseOutlineRegular, { size: 12 }),
          onClick: () => { setLinkEdit(null); editor.commands.focus() },
        }))
      : h(React.Fragment, null,
        h(Menu, {
          open: bubbleBlockMenuOpen,
          onClose: () => setBubbleBlockMenuOpen(false),
          portal: true,
          dense: true,
          selectedId: currentBlockId(editor),
          anchor: h('button', {
            type: 'button',
            className: 'tbe-bubble-btn',
            onMouseDown: e => e.preventDefault(),
            onClick: () => setBubbleBlockMenuOpen(v => !v),
          }, currentBlockLabel(editor, t), h(IconChevronDownOutlineRegular, { size: 11 })),
          items: blockTransformItems,
          onSelect: id => {
            setBubbleBlockMenuOpen(false)
            applyBlockTransform(editor, id)
          },
        }),
        h('span', { className: 'tbe-bubble-sep', 'aria-hidden': true }),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('bold') ? ' is-active' : ''}`,
          title: t('bold'), 'aria-label': t('bold'), 'aria-pressed': editor.isActive('bold'),
          onClick: () => editor.chain().focus().toggleBold().run(),
        }, h(IconGlyph, { kind: 'bold', size: 13 })),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('italic') ? ' is-active' : ''}`,
          title: t('italic'), 'aria-label': t('italic'), 'aria-pressed': editor.isActive('italic'),
          onClick: () => editor.chain().focus().toggleItalic().run(),
        }, h(IconGlyph, { kind: 'italic', size: 13 })),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('strike') ? ' is-active' : ''}`,
          title: t('strike'), 'aria-label': t('strike'), 'aria-pressed': editor.isActive('strike'),
          onClick: () => editor.chain().focus().toggleStrike().run(),
        }, h(IconGlyph, { kind: 'strike', size: 13 })),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('code') ? ' is-active' : ''}`,
          title: t('inlineCode'), 'aria-label': t('inlineCode'), 'aria-pressed': editor.isActive('code'),
          onClick: () => editor.chain().focus().toggleCode().run(),
        }, h(IconGlyph, { kind: 'code', size: 13 })),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('highlight') ? ' is-active' : ''}`,
          title: t('highlight'), 'aria-label': t('highlight'), 'aria-pressed': editor.isActive('highlight'),
          onClick: () => editor.chain().focus().toggleHighlight().run(),
        }, h(IconGlyph, { kind: 'highlight', size: 13 })),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('link') ? ' is-active' : ''}`,
          title: t('link'), 'aria-label': t('link'), 'aria-pressed': editor.isActive('link'),
          onClick: openLinkEditor,
        }, h(IconGlyph, { kind: 'link', size: 13 })),
        typeof onSplitSelectionToSubtask === 'function' ? h(React.Fragment, null,
          h('span', { className: 'tbe-bubble-sep', 'aria-hidden': true }),
          h('button', {
            type: 'button',
            className: 'tbe-bubble-btn is-subtask',
            disabled: busy || splittingSubtask,
            title: t('splitSubtaskTip'),
            'aria-label': t('splitSubtask'),
            onClick: async () => {
              if (busy || splittingSubtask || !editor || editor.isDestroyed) return
              const { from, to, empty } = editor.state.selection
              if (empty || to <= from) return
              const selectedText = editor.state.doc.textBetween(from, to, '\n')
              const rawLines = selectedText.split('\n').map(l => l.trim()).filter(Boolean)
              if (rawLines.length === 0) return
              const firstTitle = rawLines[0].replace(/^(?:[-*•]\s*(?:\[[ xX]\]\s*)?|#+\s*|\d+[.)]\s*)/, '').trim()
              if (!firstTitle) return
              const restDesc = rawLines.slice(1).join('\n').trim()
              setSplittingSubtask(true)
              try {
                const created = await onSplitSubtaskRef.current?.({ title: firstTitle, description: restDesc })
                if (!created?.id || !created?.identifier || editor.isDestroyed) return
                const label = `${created.identifier} ${created.title || firstTitle}`
                const href = buildSubtaskResourceHref(created.id, label)
                editor.chain().focus().insertContentAt({ from, to }, {
                  type: 'text',
                  text: label,
                  marks: [{ type: 'link', attrs: { href } }],
                }).run()
                setBubbleState(null)
              } finally {
                setSplittingSubtask(false)
              }
            },
          }, h(IconGlyph, { kind: 'checklist', size: 13 }), splittingSubtask ? t('splitSubtaskBusy') : t('splitSubtask'))) : null)) : null,

    slashState && mode === 'rich' ? h('div', {
      className: `tbe-slash${shellRef.current?.closest?.('[role="dialog"], .tbp-modal') ? ' is-in-modal' : ''}`,
      role: 'listbox',
      style: { left: `${slashState.left}px`, top: `${slashState.top}px` },
      onMouseDown: e => e.preventDefault(),
    },
    h('div', { className: 'tbe-slash-head' },
      h('span', null, t('slashHeader')),
      slashState.query ? h('span', null, `/${slashState.query}`) : null),
    h('div', { ref: slashListRef, className: 'tbe-slash-list' },
      filteredSlash.length === 0
        ? h('div', { className: 'tbe-slash-empty' }, t('slashEmpty'))
        : groupedSlash.map(group => h(React.Fragment, { key: group.key },
          h('div', { className: 'tbe-slash-group' }, t(group.key)),
          group.items.map(({ item, idx }) => h('button', {
            key: item.id,
            type: 'button',
            role: 'option',
            'data-slash-idx': idx,
            'aria-selected': idx === slashIdx,
            className: `tbe-slash-item${idx === slashIdx ? ' is-active' : ''}`,
            onMouseEnter: () => setSlashIdx(idx),
            onClick: () => executeSlashCommand(item),
          },
          h('span', { className: 'tbe-slash-badge', 'aria-hidden': true }, h(IconGlyph, { kind: item.glyph, size: 14 })),
          h('span', { className: 'tbe-slash-meta' },
            h('span', { className: 'tbe-slash-title' }, item.title),
            h('span', { className: 'tbe-slash-desc', title: item.desc }, item.desc)),
          item.hint ? h('span', { className: 'tbe-slash-kbd', 'aria-hidden': true }, item.hint) : null)))))) : null,

    blockMenu && mode === 'rich' ? h('div', {
      className: `tbe-block-menu${shellRef.current?.closest?.('[role="dialog"], .tbp-modal') ? ' is-in-modal' : ''}`,
      role: 'menu',
      style: { left: `${blockMenu.left}px`, top: `${blockMenu.top}px` },
      onMouseDown: e => e.preventDefault(),
    },
    h('button', { type: 'button', className: 'tbe-block-menu-btn', onClick: () => runBlockMenuAction('duplicate') },
      h(IconGlyph, { kind: 'duplicate', size: 13 }), t('duplicateBlock')),
    h('button', { type: 'button', className: 'tbe-block-menu-btn', onClick: () => runBlockMenuAction('move-up') },
      h(IconGlyph, { kind: 'up', size: 13 }), t('moveUp')),
    h('button', { type: 'button', className: 'tbe-block-menu-btn', onClick: () => runBlockMenuAction('move-down') },
      h(IconGlyph, { kind: 'down', size: 13 }), t('moveDown')),
    h('button', { type: 'button', className: 'tbe-block-menu-btn is-danger', onClick: () => runBlockMenuAction('delete') },
      h(IconTrashOutlineRegular, { size: 13 }), t('deleteBlock')),
    h('div', { className: 'tbe-block-menu-sep' }),
    h('div', { className: 'tbe-block-menu-lbl' }, t('turnInto')),
    blockTransformItems.map(item => h('button', {
      key: item.id,
      type: 'button',
      className: 'tbe-block-menu-btn',
      onClick: () => runBlockMenuAction(`turn:${item.id}`),
    }, item.label))) : null)
  }

  return {
    SpecEditor,
    dispose() {
      regEn?.()
      regZh?.()
    },
  }
}
