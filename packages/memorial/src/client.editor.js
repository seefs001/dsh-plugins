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
  DiffBlock,
  Menu,
  Modal,
  Tooltip,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconCloseOutlineRegular,
  IconFilesDiffOutlineRegular,
  IconTrashOutlineRegular,
} = primitives

const h = React.createElement
const NS_EDITOR = 'memorial-editor'
const MAX_DOC_BYTES = 64 * 1024
const WARN_DOC_BYTES = 48 * 1024
const IS_MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '')

const EN = {
  modeLabel: 'Editor mode',
  modeVisual: 'Visual',
  modeSource: 'Source',
  backToRead: 'Back',
  newDocument: 'New Memorial',
  unsavedChanges: 'Unsaved',
  cancel: 'Cancel',
  save: 'Save',
  saveVersion: 'Save v{v}',
  saving: 'Saving…',
  saveShortcut: 'Save ({key})',
  titlePlaceholder: 'Untitled Memorial',
  titleAria: 'Document title',
  bodyPlaceholder: "Write here, or type '/' to insert blocks…",
  sourcePlaceholder: 'Write Markdown…',
  sourceAria: 'Markdown source',
  discardTitle: 'Discard unsaved changes?',
  keepEditing: 'Keep editing',
  discardDraft: 'Discard',
  conflictErr: 'Document changed elsewhere since you started editing. Copy your draft and reload the latest version.',
  tooLargeErr: 'Document exceeds the 64 KiB limit.',
  copyDraft: 'Copy draft',
  copySource: 'Copy',
  copyCode: 'Copy',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  undo: 'Undo',
  redo: 'Redo',
  insertMenu: 'Insert',
  fmtToolbar: 'Formatting toolbar',
  slashHeader: 'Insert block',
  slashEmpty: 'No matching blocks',
  grpBasic: 'Basic',
  grpList: 'Lists',
  grpAdvanced: 'Blocks & diagrams',
  blkText: 'Text',
  blkTextDesc: 'Plain paragraph',
  blkH1: 'Heading 1',
  blkH1Desc: 'Large section title',
  blkH2: 'Heading 2',
  blkH2Desc: 'Medium section title',
  blkH3: 'Heading 3',
  blkH3Desc: 'Small subsection title',
  blkBullet: 'Bullet list',
  blkBulletDesc: 'Unordered item list',
  blkOrdered: 'Numbered list',
  blkOrderedDesc: 'Ordered step list',
  blkTask: 'To-do list',
  blkTaskDesc: 'Interactive checklist',
  blkQuote: 'Blockquote',
  blkQuoteDesc: 'Citation or excerpt',
  blkCallout: 'Callout',
  blkCalloutDesc: 'Accent box for takeaways',
  blkCode: 'Code block',
  blkCodeDesc: 'Monospace code snippet',
  blkTable: 'Table',
  blkTableDesc: 'Structured rows & columns',
  blkHr: 'Divider',
  blkHrDesc: 'Horizontal section rule',
  blkMermaid: 'Mermaid diagram',
  blkMermaidDesc: 'Rendered flowchart in reader',
  blkChart: 'Data chart',
  blkChartDesc: 'Rendered bar chart in reader',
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
  statWords: '{n} words',
  statLines: '{n} lines',
  statBytes: '{kb} / 64 KiB',
  srcHeading: 'Heading',
  srcBold: 'Bold',
  srcCode: 'Code block',
  srcLink: 'Link',
  srcTable: 'Table',
  srcCallout: 'Callout',
  diffBtn: 'Diff',
  diffBackEdit: 'Back to edit',
  diffCodeLabel: 'Diff',
  diffWrapLabel: 'Wrap lines',
  diffUnwrapLabel: 'No wrap',
  diffCopy: 'Copy diff',
  diffCopied: 'Copied',
  diffCollapseAria: 'Collapse diff',
  diffExpandAria: 'Expand {n} hidden lines',
  diffCollapse: 'Show less',
  diffExpand: 'Show {n} more lines',
  diffBaseLabel: 'v{v} → Draft',
  conflictDiffLabel: 'Latest saved vs your draft',
}

const ZH = {
  modeLabel: '编辑模式',
  modeVisual: '编辑',
  modeSource: '源码',
  backToRead: '返回',
  newDocument: '新建奏折',
  unsavedChanges: '未保存',
  cancel: '取消',
  save: '保存',
  saveVersion: '保存 v{v}',
  saving: '保存中…',
  saveShortcut: '保存（{key}）',
  titlePlaceholder: '无标题奏折',
  titleAria: '奏折标题',
  bodyPlaceholder: "开始撰写，或输入 '/' 插入内容块…",
  sourcePlaceholder: '在此撰写 Markdown…',
  sourceAria: 'Markdown 源码',
  discardTitle: '放弃未保存的改动？',
  keepEditing: '继续编辑',
  discardDraft: '放弃草稿',
  conflictErr: '在你编辑期间文档已被其他操作更新。请先复制草稿，刷新后再合并。',
  tooLargeErr: '文档内容超出 64 KiB 上限。',
  copyDraft: '复制草稿',
  copySource: '复制',
  copyCode: '复制',
  copied: '已复制',
  copyFailed: '复制失败',
  undo: '撤销',
  redo: '重做',
  insertMenu: '插入',
  fmtToolbar: '格式工具栏',
  slashHeader: '插入内容块',
  slashEmpty: '未找到匹配的内容块',
  grpBasic: '基础排版',
  grpList: '列表',
  grpAdvanced: '结构与图表',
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
  blkTask: '待办列表',
  blkTaskDesc: '可勾选任务清单',
  blkQuote: '引用',
  blkQuoteDesc: '引用说明或摘录',
  blkCallout: '提示框',
  blkCalloutDesc: '醒目的结论或注意框',
  blkCode: '代码块',
  blkCodeDesc: '等宽代码片段',
  blkTable: '表格',
  blkTableDesc: '结构化多列表格',
  blkHr: '分割线',
  blkHrDesc: '水平分隔线',
  blkMermaid: 'Mermaid 流程图',
  blkMermaidDesc: '阅读态自动渲染流程图',
  blkChart: '数据图表',
  blkChartDesc: '阅读态自动渲染柱状图',
  turnInto: '转换为',
  duplicateBlock: '复制此块',
  moveUp: '上移',
  moveDown: '下移',
  deleteBlock: '删除',
  insertBelow: '在下方插入块',
  blockHandleTip: '点击打开操作 · 拖动调整顺序',
  bold: '加粗',
  italic: '斜体',
  strike: '删除线',
  inlineCode: '行内代码',
  highlight: '高亮',
  link: '链接',
  linkPlaceholder: 'https://…',
  linkApply: '确定',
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
  calloutWarning: '注意',
  calloutImportant: '重点',
  calloutCaution: '警示',
  statWords: '{n} 字',
  statLines: '{n} 行',
  statBytes: '{kb} / 64 KiB',
  srcHeading: '标题',
  srcBold: '加粗',
  srcCode: '代码块',
  srcLink: '链接',
  srcTable: '表格',
  srcCallout: '提示框',
  diffBtn: '对比改动',
  diffBackEdit: '返回编辑',
  diffCodeLabel: '差异',
  diffWrapLabel: '自动换行',
  diffUnwrapLabel: '取消换行',
  diffCopy: '复制差异',
  diffCopied: '已复制',
  diffCollapseAria: '收起差异',
  diffExpandAria: '展开其余 {n} 行',
  diffCollapse: '收起',
  diffExpand: '展开其余 {n} 行',
  diffBaseLabel: 'v{v} → 当前草稿',
  conflictDiffLabel: '远端最新版 vs 当前草稿',
}

const tf = (t, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
const isImeComposing = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)

const wrapTip = (label, child, side = 'bottom') => (Tooltip
  ? h(Tooltip, { label, side, portal: true, delayMs: 320 }, child)
  : child)

const CODE_LANGUAGES = [
  { value: '', labelKey: 'langPlain' },
  { value: 'mermaid', label: 'Mermaid' },
  { value: 'chart', label: 'Chart JSON' },
  { value: 'svg', label: 'SVG' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'bash', label: 'Bash' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'sql', label: 'SQL' },
  { value: 'markdown', label: 'Markdown' },
]

const CALLOUT_TONES = [
  { value: 'note', key: 'calloutNote', color: 'var(--dsw-alias-state-business-primary)' },
  { value: 'tip', key: 'calloutTip', color: 'var(--dsw-alias-state-success-primary)' },
  { value: 'warning', key: 'calloutWarning', color: 'var(--dsw-alias-state-warn-primary)' },
  { value: 'important', key: 'calloutImportant', color: 'var(--dsw-alias-state-error-primary)' },
  { value: 'caution', key: 'calloutCaution', color: 'var(--dsw-alias-state-error-primary)' },
]

const codeLangPluginKey = new PluginKey('mmeCodeLangMeta')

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

const CalloutNode = Node.create({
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
    return ['div', mergeAttributes(HTMLAttributes, { class: 'mme-callout' }), 0]
  },
  addCommands() {
    return {
      setCallout: attrs => ({ commands }) => commands.wrapIn(this.name, attrs),
      toggleCallout: attrs => ({ commands }) => commands.toggleWrap(this.name, attrs),
    }
  },
  addInputRules() {
    return [
      wrappingInputRule({
        find: /^\[!(note|tip|warning|important|caution)\]\s$/i,
        type: this.type,
        getAttributes: match => ({ kind: match[1].toLowerCase() }),
      }),
    ]
  },
})

const MemorialImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      mdSrc: {
        default: null,
        parseHTML: el => el.getAttribute('data-md-src'),
        renderHTML: attrs => (attrs.mdSrc ? { 'data-md-src': attrs.mdSrc } : {}),
      },
    }
  },
})

function IconEditorGlyph({ kind, size = 14 }) {
  const base = {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.45, strokeLinecap: 'round', strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  if (kind === 'plus') return h('svg', base, h('path', { d: 'M8 3v10M3 8h10' }))
  if (kind === 'grip') {
    return h('svg', { ...base, stroke: 'none', fill: 'currentColor' },
      h('circle', { cx: 5.5, cy: 4, r: 1.1 }),
      h('circle', { cx: 10.5, cy: 4, r: 1.1 }),
      h('circle', { cx: 5.5, cy: 8, r: 1.1 }),
      h('circle', { cx: 10.5, cy: 8, r: 1.1 }),
      h('circle', { cx: 5.5, cy: 12, r: 1.1 }),
      h('circle', { cx: 10.5, cy: 12, r: 1.1 }))
  }
  if (kind === 'undo') return h('svg', base, h('path', { d: 'M5.5 4L2.5 7l3 3' }), h('path', { d: 'M2.5 7h7a4 4 0 0 1 0 8H7' }))
  if (kind === 'redo') return h('svg', base, h('path', { d: 'M10.5 4l3 3-3 3' }), h('path', { d: 'M13.5 7h-7a4 4 0 0 0 0 8H9' }))
  if (kind === 'bold') return h('svg', { ...base, strokeWidth: 1.75 }, h('path', { d: 'M4.5 3.2h4a2.4 2.4 0 0 1 0 4.8h-4z' }), h('path', { d: 'M4.5 8h4.6a2.4 2.4 0 0 1 0 4.8H4.5z' }))
  if (kind === 'italic') return h('svg', base, h('path', { d: 'M6.5 3h5M4.5 13h5M9.5 3L6.5 13' }))
  if (kind === 'strike') return h('svg', base, h('path', { d: 'M2.5 8h11' }), h('path', { d: 'M11 4.8C10.6 3.7 9.5 3 8 3c-1.8 0-3 1-3 2.3 0 .8.4 1.4 1.3 1.8' }), h('path', { d: 'M5 11.2c.4 1.1 1.5 1.8 3 1.8 1.9 0 3.2-1 3.2-2.4' }))
  if (kind === 'code') return h('svg', base, h('path', { d: 'M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5' }))
  if (kind === 'highlight') return h('svg', base, h('path', { d: 'M2.5 13.2h11' }), h('path', { d: 'M5.2 10.4L10.6 5l2.1 2.1-5.4 5.4H5.2v-2.1z' }))
  if (kind === 'link') {
    return h('svg', base,
      h('path', { d: 'M6.5 9.5l3-3' }),
      h('path', { d: 'M8.7 5.3l1.1-1.1a2.4 2.4 0 0 1 3.4 3.4l-1.1 1.1' }),
      h('path', { d: 'M7.3 10.7l-1.1 1.1a2.4 2.4 0 0 1-3.4-3.4l1.1-1.1' }))
  }
  if (kind === 'ul') return h('svg', base, h('circle', { cx: 3.3, cy: 4.5, r: .9, fill: 'currentColor', stroke: 'none' }), h('circle', { cx: 3.3, cy: 8, r: .9, fill: 'currentColor', stroke: 'none' }), h('circle', { cx: 3.3, cy: 11.5, r: .9, fill: 'currentColor', stroke: 'none' }), h('path', { d: 'M6.5 4.5h7M6.5 8h7M6.5 11.5h7' }))
  if (kind === 'ol') return h('svg', base, h('path', { d: 'M2.8 4.2h1.2v2.4M2.5 10.2c.4-.4 1.5-.5 1.7.2.2.6-.7 1.1-1.7 1.9h1.8' }), h('path', { d: 'M7 4.5h6.5M7 8h6.5M7 11.5h6.5' }))
  if (kind === 'task') return h('svg', base, h('rect', { x: 2.3, y: 3, width: 4.2, height: 4.2, rx: 1 }), h('path', { d: 'M3.2 5.1l.9.9 1.6-1.7' }), h('rect', { x: 2.3, y: 9.2, width: 4.2, height: 4.2, rx: 1 }), h('path', { d: 'M8.5 5.1h5M8.5 11.3h5' }))
  if (kind === 'quote') return h('svg', base, h('path', { d: 'M3 3.5v9' }), h('path', { d: 'M6.5 5.5h6.5M6.5 8.5h5M6.5 11.5h3.5' }))
  if (kind === 'callout') return h('svg', base, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 2.2 }), h('path', { d: 'M8 6.2v2.5' }), h('circle', { cx: 8, cy: 10.9, r: .7, fill: 'currentColor', stroke: 'none' }))
  if (kind === 'codeblock') return h('svg', base, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 2 }), h('path', { d: 'M6 6.2L4.2 8 6 9.8M10 6.2L11.8 8 10 9.8' }))
  if (kind === 'table') return h('svg', base, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 1.8 }), h('path', { d: 'M2.2 6.4h11.6M2.2 9.8h11.6M6.8 6.4v6.8' }))
  if (kind === 'hr') return h('svg', base, h('path', { d: 'M2.5 8h11' }))
  if (kind === 'mermaid') return h('svg', base, h('rect', { x: 2, y: 3, width: 4.2, height: 3.4, rx: 1 }), h('rect', { x: 9.8, y: 3, width: 4.2, height: 3.4, rx: 1 }), h('rect', { x: 5.9, y: 9.8, width: 4.2, height: 3.4, rx: 1 }), h('path', { d: 'M6.2 4.7h3.6M4.1 6.4v1.7h7.8V6.4M8 8.1v1.7' }))
  if (kind === 'chart') return h('svg', base, h('path', { d: 'M2.5 13h11' }), h('rect', { x: 3.3, y: 7.8, width: 2.2, height: 5.2, rx: .6 }), h('rect', { x: 6.9, y: 4.2, width: 2.2, height: 8.8, rx: .6 }), h('rect', { x: 10.5, y: 6.2, width: 2.2, height: 6.8, rx: .6 }))
  if (kind === 'text') return h('svg', base, h('path', { d: 'M3.5 3.8h9M8 3.8v9' }))
  if (kind === 'h1') return h('svg', base, h('path', { d: 'M2.5 3.8v8.4M7.5 3.8v8.4M2.5 8h5M11 5.2l1.6-1.2v8.2' }))
  if (kind === 'h2') return h('svg', base, h('path', { d: 'M2.3 3.8v8.4M7 3.8v8.4M2.3 8H7M10 5.6c.4-.9 1.2-1.4 2.1-1.4 1.1 0 1.8.7 1.8 1.6 0 1-.8 1.8-3.8 4.4v2h4' }))
  if (kind === 'h3') return h('svg', base, h('path', { d: 'M2.3 3.8v8.4M7 3.8v8.4M2.3 8H7M10.1 4.6h3.4l-1.9 2.7c1.3.1 2.2.9 2.2 2.1 0 1.3-1 2.2-2.4 2.2-.8 0-1.4-.3-1.8-.8' }))
  if (kind === 'duplicate') return h('svg', base, h('rect', { x: 5.5, y: 5.5, width: 7.5, height: 7.5, rx: 1.5 }), h('path', { d: 'M3 10.5V4a1 1 0 0 1 1-1h6.5' }))
  if (kind === 'up') return h('svg', base, h('path', { d: 'M8 12.5V3.5M4.5 7L8 3.5 11.5 7' }))
  if (kind === 'down') return h('svg', base, h('path', { d: 'M8 3.5v9M4.5 9L8 12.5 11.5 9' }))
  if (kind === 'copy') return h('svg', base, h('rect', { x: 5.2, y: 5.2, width: 8, height: 8, rx: 1.6 }), h('path', { d: 'M3 10.5V3.8A1 1 0 0 1 4 2.8h6.7' }))
  if (kind === 'visual') return h('svg', base, h('path', { d: 'M3.2 4.5h9.6M3.2 8h7.2M3.2 11.5h8.4' }))
  if (kind === 'source') return h('svg', base, h('path', { d: 'M5.2 4.5L2 8l3.2 3.5M10.8 4.5L14 8l-3.2 3.5M8.8 3.5l-1.6 9' }))
  return null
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

function listTopBlocks(editor) {
  const blocks = []
  if (!editor?.state?.doc) return blocks
  editor.state.doc.forEach((node, offset, index) => {
    let dom = null
    try { dom = editor.view.nodeDOM(offset) } catch {}
    blocks.push({ node, pos: offset, end: offset + node.nodeSize, index, dom })
  })
  return blocks
}

function findContextBlock(editor, canvasEl) {
  if (!editor || editor.isDestroyed || !canvasEl) return null
  const { $from } = editor.state.selection
  for (let d = $from.depth; d > 0; d -= 1) {
    const name = $from.node(d).type.name
    if (name === 'codeBlock' || name === 'table' || name === 'callout') {
      const pos = $from.before(d)
      let dom = null
      try { dom = editor.view.nodeDOM(pos) } catch {}
      const el = dom instanceof Element ? dom : null
      if (!el) return null
      const cRect = canvasEl.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      return {
        kind: name,
        pos,
        node: $from.node(d),
        top: Math.round(r.top - cRect.top),
      }
    }
  }
  return null
}

function computeGutterTop(el, canvasRect) {
  const r = el.getBoundingClientRect()
  const baseTop = r.top - canvasRect.top
  const tag = el.tagName
  if (tag === 'H1') return Math.max(0, baseTop + 7)
  if (tag === 'H2') return Math.max(0, baseTop + 4)
  if (tag === 'H3') return Math.max(0, baseTop + 2)
  if (tag === 'PRE') return Math.max(0, baseTop + 4)
  if (el.classList?.contains('mme-callout')) return Math.max(0, baseTop + 6)
  if (el.classList?.contains('tableWrapper')) return Math.max(0, baseTop + 6)
  return Math.max(0, baseTop + 1)
}

function moveTopBlock(editor, srcIdx, destIdx) {
  const blocks = listTopBlocks(editor)
  const src = blocks[srcIdx]
  if (!src || destIdx < 0 || destIdx > blocks.length) return false
  if (destIdx === srcIdx || destIdx === srcIdx + 1) return false
  const { tr } = editor.state
  const sliceNode = src.node
  if (destIdx > srcIdx) {
    const insertAt = destIdx < blocks.length ? blocks[destIdx].pos : editor.state.doc.content.size
    tr.insert(insertAt, sliceNode)
    tr.delete(src.pos, src.pos + sliceNode.nodeSize)
    const nextPos = Math.max(0, Math.min(tr.doc.content.size, insertAt - sliceNode.nodeSize + 1))
    tr.setSelection(TextSelection.near(tr.doc.resolve(nextPos)))
  } else {
    const insertAt = blocks[destIdx].pos
    tr.delete(src.pos, src.pos + sliceNode.nodeSize)
    tr.insert(insertAt, sliceNode)
    const nextPos = Math.max(0, Math.min(tr.doc.content.size, insertAt + 1))
    tr.setSelection(TextSelection.near(tr.doc.resolve(nextPos)))
  }
  editor.view.dispatch(tr)
  editor.commands.focus()
  return true
}

function applyBlockTransform(editor, kind) {
  const chain = editor.chain().focus()
  if (kind === 'paragraph') chain.setParagraph().run()
  else if (kind === 'h1') chain.setHeading({ level: 1 }).run()
  else if (kind === 'h2') chain.setHeading({ level: 2 }).run()
  else if (kind === 'h3') chain.setHeading({ level: 3 }).run()
  else if (kind === 'bulletList') chain.toggleBulletList().run()
  else if (kind === 'orderedList') chain.toggleOrderedList().run()
  else if (kind === 'taskList') chain.toggleTaskList().run()
  else if (kind === 'blockquote') chain.toggleBlockquote().run()
  else if (kind === 'callout') chain.toggleCallout({ kind: 'note' }).run()
  else if (kind === 'codeBlock') chain.toggleCodeBlock().run()
}

function currentBlockLabel(editor, t) {
  if (!editor) return t('blkText')
  if (editor.isActive('heading', { level: 1 })) return t('blkH1')
  if (editor.isActive('heading', { level: 2 })) return t('blkH2')
  if (editor.isActive('heading', { level: 3 })) return t('blkH3')
  if (editor.isActive('taskList')) return t('blkTask')
  if (editor.isActive('bulletList')) return t('blkBullet')
  if (editor.isActive('orderedList')) return t('blkOrdered')
  if (editor.isActive('callout')) return t('blkCallout')
  if (editor.isActive('blockquote')) return t('blkQuote')
  if (editor.isActive('codeBlock')) return t('blkCode')
  return t('blkText')
}

function buildSlashCommands(t) {
  return [
    {
      id: 'paragraph', group: 'grpBasic', glyph: 'text', hint: '',
      title: t('blkText'), desc: t('blkTextDesc'),
      keywords: 'text paragraph p zhengwen duanluo 正文 段落',
      run: editor => editor.chain().focus().setParagraph().run(),
    },
    {
      id: 'h1', group: 'grpBasic', glyph: 'h1', hint: '#',
      title: t('blkH1'), desc: t('blkH1Desc'),
      keywords: 'h1 heading title 1 biaoti yiji 一级标题 标题',
      run: editor => editor.chain().focus().setHeading({ level: 1 }).run(),
    },
    {
      id: 'h2', group: 'grpBasic', glyph: 'h2', hint: '##',
      title: t('blkH2'), desc: t('blkH2Desc'),
      keywords: 'h2 heading subtitle 2 biaoti erji 二级标题 标题',
      run: editor => editor.chain().focus().setHeading({ level: 2 }).run(),
    },
    {
      id: 'h3', group: 'grpBasic', glyph: 'h3', hint: '###',
      title: t('blkH3'), desc: t('blkH3Desc'),
      keywords: 'h3 heading 3 biaoti sanji 三级标题 标题',
      run: editor => editor.chain().focus().setHeading({ level: 3 }).run(),
    },
    {
      id: 'bulletList', group: 'grpList', glyph: 'ul', hint: '-',
      title: t('blkBullet'), desc: t('blkBulletDesc'),
      keywords: 'ul bullet list item liebiao wuxu 无序列表 列表',
      run: editor => editor.chain().focus().toggleBulletList().run(),
    },
    {
      id: 'orderedList', group: 'grpList', glyph: 'ol', hint: '1.',
      title: t('blkOrdered'), desc: t('blkOrderedDesc'),
      keywords: 'ol ordered numbered list steps youxu 有序列表 步骤',
      run: editor => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      id: 'taskList', group: 'grpList', glyph: 'task', hint: '[]',
      title: t('blkTask'), desc: t('blkTaskDesc'),
      keywords: 'todo task check checklist checkbox daiban renwu 待办 任务 清单',
      run: editor => editor.chain().focus().toggleTaskList().run(),
    },
    {
      id: 'blockquote', group: 'grpAdvanced', glyph: 'quote', hint: '>',
      title: t('blkQuote'), desc: t('blkQuoteDesc'),
      keywords: 'quote blockquote cite yinyong 引用',
      run: editor => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      id: 'callout', group: 'grpAdvanced', glyph: 'callout', hint: '[!]',
      title: t('blkCallout'), desc: t('blkCalloutDesc'),
      keywords: 'callout note tip warning alert box tishi 提示 重点',
      run: editor => editor.chain().focus().setCallout({ kind: 'note' }).run(),
    },
    {
      id: 'codeBlock', group: 'grpAdvanced', glyph: 'codeblock', hint: '```',
      title: t('blkCode'), desc: t('blkCodeDesc'),
      keywords: 'code snippet pre fence daima 代码',
      run: editor => editor.chain().focus().setCodeBlock().run(),
    },
    {
      id: 'table', group: 'grpAdvanced', glyph: 'table', hint: '| |',
      title: t('blkTable'), desc: t('blkTableDesc'),
      keywords: 'table grid matrix rows columns biaoge 表格',
      run: editor => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    {
      id: 'hr', group: 'grpAdvanced', glyph: 'hr', hint: '---',
      title: t('blkHr'), desc: t('blkHrDesc'),
      keywords: 'hr divider line rule separator fengexian 分割线',
      run: editor => editor.chain().focus().setHorizontalRule().run(),
    },
    {
      id: 'mermaid', group: 'grpAdvanced', glyph: 'mermaid', hint: 'mmd',
      title: t('blkMermaid'), desc: t('blkMermaidDesc'),
      keywords: 'mermaid flowchart diagram graph liuchengtu 流程图 图表',
      run: editor => editor.chain().focus().insertContent({
        type: 'codeBlock',
        attrs: { language: 'mermaid' },
        content: [{ type: 'text', text: 'flowchart LR\n  A[Start] --> B[Review]\n  B --> C[Done]' }],
      }).run(),
    },
    {
      id: 'chart', group: 'grpAdvanced', glyph: 'chart', hint: 'bar',
      title: t('blkChart'), desc: t('blkChartDesc'),
      keywords: 'chart bar graph data metric tubiao 柱状图 图表',
      run: editor => editor.chain().focus().insertContent({
        type: 'codeBlock',
        attrs: { language: 'chart' },
        content: [{
          type: 'text',
          text: JSON.stringify({
            type: 'hbar',
            title: 'Comparison',
            unit: 'ms',
            items: [
              { label: 'Option A', value: 42 },
              { label: 'Option B', value: 28 },
            ],
          }, null, 2),
        }],
      }).run(),
    },
  ]
}

function normalizeLinkUrl(raw) {
  const clean = String(raw ?? '').trim()
  if (!clean) return ''
  if (/^(?:javascript|vbscript|data):/i.test(clean)) return ''
  if (/^(?:https?:\/\/|mailto:|#|\/|\.\.?\/)/i.test(clean)) return clean
  return `https://${clean}`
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
  } else if (kind === 'callout') {
    const inner = selected || 'Key takeaway'
    replacement = `> [!NOTE]\n> ${inner}`
    selStart = start + 11
    selEnd = selStart + inner.length
  }
  const next = `${currentValue.slice(0, start)}${replacement}${currentValue.slice(end)}`
  return { next, selStart, selEnd }
}

export function createEditorViews({ ctx, copyToClipboard, resolveMemorialAssetUrl }) {
  const regEn = ctx.locale.register(NS_EDITOR, 'en', EN)
  const regZh = ctx.locale.register(NS_EDITOR, 'zh', ZH)
  const subscribeLocale = fn => ctx.locale.subscribe(fn)
  const localeRevision = () => ctx.locale.getSnapshot().revision

  function InlineDocumentEditor({
    memorialId = '',
    expectedVersion = 1,
    initialTitle = '',
    initialBody = '',
    latestTitle = '',
    latestBody = '',
    workspacePath = '',
    paperMaxWidth = 920,
    isNew = false,
    busy = false,
    error = null,
    onSave,
    onCancel,
    onDirtyChange,
  }) {
    const locRev = React.useSyncExternalStore(subscribeLocale, localeRevision)
    const t = React.useMemo(() => ctx.locale.bind(NS_EDITOR), [locRev])
    const tabId = React.useId()

    const [mode, setMode] = React.useState('rich')
    const [title, setTitle] = React.useState(initialTitle)
    const [markdownBody, setMarkdownBody] = React.useState(initialBody)
    const [copyStatus, setCopyStatus] = React.useState('')
    const [codeCopyStatus, setCodeCopyStatus] = React.useState(false)
    const [sourceCopyStatus, setSourceCopyStatus] = React.useState(false)
    const [confirmDiscard, setConfirmDiscard] = React.useState(false)
    const [showDiff, setShowDiff] = React.useState(false)
    const [, setEditorTick] = React.useState(0)

    const [slashState, setSlashState] = React.useState(null)
    const [slashIdx, setSlashIdx] = React.useState(0)
    const [bubbleState, setBubbleState] = React.useState(null)
    const [bubbleBlockMenuOpen, setBubbleBlockMenuOpen] = React.useState(false)
    const [topBlockMenuOpen, setTopBlockMenuOpen] = React.useState(false)
    const [insertMenuOpen, setInsertMenuOpen] = React.useState(false)
    const [linkEdit, setLinkEdit] = React.useState(null)
    const [hoveredBlock, setHoveredBlock] = React.useState(null)
    const [blockMenu, setBlockMenu] = React.useState(null)
    const [dragState, setDragState] = React.useState(null)
    const [langMenuOpen, setLangMenuOpen] = React.useState(false)
    const [ctxBlock, setCtxBlock] = React.useState(null)

    const mountRef = React.useRef(null)
    const editorRef = React.useRef(null)
    const canvasRef = React.useRef(null)
    const titleRef = React.useRef(null)
    const sourceRef = React.useRef(null)
    const linkInputRef = React.useRef(null)
    const slashListRef = React.useRef(null)
    const blurTimerRef = React.useRef(0)
    const copyTimerRef = React.useRef(0)
    const modeRef = React.useRef('rich')
    const markdownRef = React.useRef(initialBody)
    const slashDismissedRef = React.useRef(-1)
    const slashStateRef = React.useRef(null)
    const slashIdxRef = React.useRef(0)
    const slashCommandsRef = React.useRef([])
    const blockMenuRef = React.useRef(null)
    const dragRef = React.useRef(null)

    modeRef.current = mode
    markdownRef.current = markdownBody
    slashStateRef.current = slashState
    slashIdxRef.current = slashIdx
    blockMenuRef.current = blockMenu
    dragRef.current = dragState

    const allSlashCommands = React.useMemo(() => buildSlashCommands(t), [t])
    const filteredSlash = React.useMemo(() => {
      if (!slashState) return []
      const q = slashState.query.trim().toLowerCase()
      if (!q) return allSlashCommands
      return allSlashCommands.filter(item => item.title.toLowerCase().includes(q)
        || item.desc.toLowerCase().includes(q)
        || item.keywords.toLowerCase().includes(q))
    }, [slashState, allSlashCommands])
    slashCommandsRef.current = filteredSlash

    const resolveImageUrl = React.useCallback(
      src => (typeof resolveMemorialAssetUrl === 'function' ? resolveMemorialAssetUrl(memorialId, src, workspacePath) : src),
      [memorialId, workspacePath],
    )

    const initialNormalized = React.useMemo(() => {
      const parsed = markdownToProseMirrorDoc(initialBody, { resolveImageUrl })
      return proseMirrorDocToMarkdown(parsed)
    }, [initialBody, resolveImageUrl])

    const bodyDirty = mode === 'rich'
      ? (markdownBody !== initialBody && markdownBody !== initialNormalized)
      : markdownBody !== initialBody
    const titleDirty = title.trim() !== initialTitle.trim()
    const dirty = isNew ? Boolean(title.trim() || markdownBody.trim()) : (bodyDirty || titleDirty)
    const docBytes = React.useMemo(() => utf8ByteLength(markdownBody), [markdownBody])
    const wordCount = React.useMemo(() => countDocumentWords(markdownBody), [markdownBody])
    const lineCount = React.useMemo(() => (markdownBody ? markdownBody.split('\n').length : 1), [markdownBody])
    const tooLarge = docBytes > MAX_DOC_BYTES
    const conflict = error?.code === 'document_conflict'
    const canSave = !busy && !conflict && !tooLarge && Boolean(markdownBody.trim()) && (isNew || dirty)

    React.useEffect(() => {
      onDirtyChange?.(dirty)
      return () => { onDirtyChange?.(false) }
    }, [dirty, onDirtyChange])

    React.useEffect(() => {
      if (!dirty) return undefined
      const warn = ev => { ev.preventDefault(); ev.returnValue = '' }
      window.addEventListener('beforeunload', warn)
      return () => window.removeEventListener('beforeunload', warn)
    }, [dirty])

    React.useEffect(() => {
      const el = titleRef.current
      if (!el) return
      el.style.height = 'auto'
      el.style.height = `${Math.max(36, el.scrollHeight)}px`
    }, [title])

    React.useEffect(() => {
      if (mode !== 'markdown') return
      const el = sourceRef.current
      if (!el) return
      el.style.height = 'auto'
      el.style.height = `${Math.max(460, el.scrollHeight)}px`
    }, [mode, markdownBody])

    const executeSlashCommand = React.useCallback(cmd => {
      const editor = editorRef.current
      const st = slashStateRef.current
      if (!editor || !cmd) return
      if (st) {
        editor.chain().focus().deleteRange({ from: st.from, to: st.to }).run()
      }
      cmd.run(editor)
      setSlashState(null)
      setSlashIdx(0)
      slashDismissedRef.current = -1
    }, [])

    const syncFloatingUi = React.useCallback(editor => {
      if (!editor || editor.isDestroyed) return
      setCtxBlock(findContextBlock(editor, canvasRef.current))
      const { selection } = editor.state
      const { $from, from, to, empty } = selection

      if (empty && !editor.isActive('codeBlock')) {
        const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc')
        const m = /(?:^|\s)\/([^\s/]{0,24})$/.exec(textBefore)
        if (m) {
          const offsetAdjust = m[0].startsWith('/') ? 0 : 1
          const slashFrom = from - m[0].length + offsetAdjust
          if (slashDismissedRef.current !== slashFrom) {
            let coords = null
            try { coords = editor.view.coordsAtPos(from) } catch {}
            if (coords) {
              const vh = typeof window !== 'undefined' ? window.innerHeight : 800
              const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
              const flipAbove = coords.bottom + 356 > vh && coords.top > 360
              const left = Math.max(12, Math.min(vw - 328, coords.left))
              const top = flipAbove ? Math.max(12, coords.top - 352) : Math.min(vh - 12, coords.bottom + 6)
              setSlashState(prev => {
                if (prev && prev.from === slashFrom && prev.to === from && prev.query === m[1]) {
                  return { ...prev, left, top }
                }
                setSlashIdx(0)
                return { from: slashFrom, to: from, query: m[1], left, top }
              })
              setBubbleState(null)
              return
            }
          }
        } else {
          slashDismissedRef.current = -1
          setSlashState(null)
        }
      } else {
        slashDismissedRef.current = -1
        setSlashState(null)
      }

      if (!empty && selection instanceof TextSelection && !editor.isActive('codeBlock') && !blockMenuRef.current && !dragRef.current) {
        let startCoords = null
        let endCoords = null
        try {
          startCoords = editor.view.coordsAtPos(from)
          endCoords = editor.view.coordsAtPos(to)
        } catch {}
        if (startCoords && endCoords) {
          const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
          const centerX = (startCoords.left + endCoords.right) / 2
          const left = Math.max(176, Math.min(vw - 176, centerX))
          const topAbove = Math.min(startCoords.top, endCoords.top) - 46
          const top = topAbove < 94 ? Math.max(startCoords.bottom, endCoords.bottom) + 10 : topAbove
          setBubbleState({ left, top })
          return
        }
      }
      setBubbleState(null)
      setBubbleBlockMenuOpen(false)
      setLinkEdit(null)
    }, [])

    React.useEffect(() => {
      const mount = mountRef.current
      if (!mount) return undefined
      const initialDoc = markdownToProseMirrorDoc(initialBody, { resolveImageUrl })
      const editor = new Editor({
        element: mount,
        extensions: [
          StarterKit.configure({
            heading: { levels: [1, 2, 3, 4] },
            link: { openOnClick: false, autolink: true },
            dropcursor: { color: 'var(--dsw-alias-state-business-primary)', width: 2 },
          }),
          CodeBlockLangMeta,
          Placeholder.configure({
            placeholder: t('bodyPlaceholder'),
            includeChildren: false,
          }),
          TaskList,
          TaskItem.configure({ nested: true }),
          Table.configure({ resizable: false }),
          TableRow,
          TableHeader,
          TableCell,
          Highlight.configure({ multicolor: false }),
          MemorialImage.configure({ inline: false, allowBase64: true }),
          CalloutNode,
        ],
        content: initialDoc,
        editable: !busy,
        editorProps: {
          handleKeyDown(_view, event) {
            if (isImeComposing(event)) return false
            if (slashStateRef.current) {
              const items = slashCommandsRef.current
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                if (items.length > 0) setSlashIdx(i => (i + 1) % items.length)
                return true
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                if (items.length > 0) setSlashIdx(i => (i - 1 + items.length) % items.length)
                return true
              }
              if (event.key === 'Enter' || event.key === 'Tab') {
                if (items.length > 0) {
                  event.preventDefault()
                  const picked = items[Math.min(slashIdxRef.current, items.length - 1)]
                  if (picked) executeSlashCommand(picked)
                  return true
                }
              }
              if (event.key === 'Escape') {
                event.preventDefault()
                slashDismissedRef.current = slashStateRef.current.from
                setSlashState(null)
                return true
              }
            }
            if (event.key === 'Escape' && blockMenuRef.current) {
              event.preventDefault()
              setBlockMenu(null)
              return true
            }
            return false
          },
        },
        onUpdate({ editor: ed }) {
          if (modeRef.current === 'rich') {
            const nextMd = proseMirrorDocToMarkdown(ed.getJSON())
            markdownRef.current = nextMd
            setMarkdownBody(nextMd)
          }
          setEditorTick(n => n + 1)
          syncFloatingUi(ed)
        },
        onSelectionUpdate({ editor: ed }) {
          setEditorTick(n => n + 1)
          syncFloatingUi(ed)
        },
        onBlur() {
          clearTimeout(blurTimerRef.current)
          blurTimerRef.current = setTimeout(() => {
            if (!editorRef.current || editorRef.current.isFocused) return
            if (document.activeElement?.closest?.('.mme-bubble,.mme-slash,.mme-block-menu,.mme-block-ctx,.mme-fmtbar')) return
            setSlashState(null)
            setBubbleState(null)
            setLinkEdit(null)
          }, 120)
        },
      })
      editorRef.current = editor
      if (isNew) {
        titleRef.current?.focus?.({ preventScroll: true })
      } else {
        editor.commands.focus('start')
      }
      return () => {
        clearTimeout(blurTimerRef.current)
        clearTimeout(copyTimerRef.current)
        editorRef.current = null
        editor.destroy()
      }
    }, [])

    React.useEffect(() => {
      const editor = editorRef.current
      if (editor && !editor.isDestroyed) editor.setEditable(!busy)
    }, [busy])

    React.useEffect(() => {
      if (!slashState) return
      const activeEl = slashListRef.current?.querySelector?.(`[data-slash-idx="${slashIdx}"]`)
      activeEl?.scrollIntoView?.({ block: 'nearest' })
    }, [slashState, slashIdx])

    React.useEffect(() => {
      if (!blockMenu) return undefined
      const onDown = ev => {
        if (ev.target?.closest?.('.mme-block-menu,.mme-gutter')) return
        setBlockMenu(null)
      }
      window.addEventListener('pointerdown', onDown, true)
      return () => window.removeEventListener('pointerdown', onDown, true)
    }, [blockMenu])

    React.useEffect(() => {
      if (!ctxBlock || mode !== 'rich') return undefined
      const onResize = () => {
        const ed = editorRef.current
        if (ed && !ed.isDestroyed) setCtxBlock(findContextBlock(ed, canvasRef.current))
      }
      window.addEventListener('resize', onResize)
      return () => window.removeEventListener('resize', onResize)
    }, [Boolean(ctxBlock), mode])

    const switchMode = nextMode => {
      if (nextMode === mode) return
      const editor = editorRef.current
      if (nextMode === 'markdown') {
        if (editor && !editor.isDestroyed) {
          const serialized = proseMirrorDocToMarkdown(editor.getJSON())
          markdownRef.current = serialized
          setMarkdownBody(serialized)
        }
        setSlashState(null)
        setBubbleState(null)
        setBlockMenu(null)
        setHoveredBlock(null)
        setCtxBlock(null)
        setLinkEdit(null)
        setMode('markdown')
        setTimeout(() => sourceRef.current?.focus?.({ preventScroll: true }), 20)
        return
      }
      if (editor && !editor.isDestroyed) {
        const parsed = markdownToProseMirrorDoc(markdownRef.current, { resolveImageUrl })
        editor.commands.setContent(parsed, { emitUpdate: false })
        setEditorTick(n => n + 1)
      }
      setMode('rich')
      setTimeout(() => {
        const ed = editorRef.current
        if (ed && !ed.isDestroyed) {
          ed.commands.focus()
          setCtxBlock(findContextBlock(ed, canvasRef.current))
        }
      }, 20)
    }

    const triggerSave = () => {
      if (!canSave) return
      const editor = editorRef.current
      const nextBody = mode === 'rich' && editor && !editor.isDestroyed
        ? proseMirrorDocToMarkdown(editor.getJSON())
        : markdownRef.current
      if (!nextBody.trim() || utf8ByteLength(nextBody) > MAX_DOC_BYTES) return
      void onSave?.({ title: title.trim(), body: nextBody })
    }

    const requestCancel = () => {
      if (busy) return
      if (dirty) setConfirmDiscard(true)
      else onCancel?.()
    }

    const openLinkEditor = () => {
      const editor = editorRef.current
      if (!editor || editor.isDestroyed) return
      const existing = editor.getAttributes('link')?.href || ''
      if (!bubbleState) {
        let coords = null
        try { coords = editor.view.coordsAtPos(editor.state.selection.from) } catch {}
        if (coords) {
          const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
          const left = Math.max(176, Math.min(vw - 176, coords.left))
          const topAbove = coords.top - 46
          const top = topAbove < 94 ? coords.bottom + 10 : topAbove
          setBubbleState({ left, top })
        }
      }
      setLinkEdit({ value: existing, hasLink: Boolean(existing) })
      setTimeout(() => { linkInputRef.current?.focus?.(); linkInputRef.current?.select?.() }, 20)
    }

    const commitLink = () => {
      const editor = editorRef.current
      if (!editor || !linkEdit) return
      const href = normalizeLinkUrl(linkEdit.value)
      if (href) {
        if (editor.state.selection.empty && !editor.isActive('link')) {
          editor.chain().focus().insertContent({
            type: 'text',
            text: href,
            marks: [{ type: 'link', attrs: { href } }],
          }).run()
        } else {
          editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
        }
      } else {
        editor.chain().focus().extendMarkRange('link').unsetLink().run()
      }
      setLinkEdit(null)
    }

    const onShellKeyDown = e => {
      if (isImeComposing(e)) return
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        const key = e.key.toLowerCase()
        if (key === 's') {
          e.preventDefault()
          e.stopPropagation()
          if (!e.repeat && !confirmDiscard) triggerSave()
          return
        }
        if (key === 'k' && modeRef.current === 'rich' && editorRef.current?.isFocused) {
          e.preventDefault()
          e.stopPropagation()
          openLinkEditor()
        }
      }
    }

    const onTitleKeyDown = e => {
      if (isImeComposing(e)) return
      if (e.key === 'Enter') {
        e.preventDefault()
        if (mode === 'rich') editorRef.current?.commands?.focus?.('start')
        else sourceRef.current?.focus?.()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        requestCancel()
      }
    }

    const onModeTabKeyDown = e => {
      if (isImeComposing(e)) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        switchMode(mode === 'rich' ? 'markdown' : 'rich')
      }
    }

    const insertSourceAction = kind => {
      const el = sourceRef.current
      const { next, selStart, selEnd } = applySourceSnippet(el, markdownRef.current, kind)
      markdownRef.current = next
      setMarkdownBody(next)
      if (copyStatus) setCopyStatus('')
      setTimeout(() => {
        if (!sourceRef.current) return
        sourceRef.current.focus()
        sourceRef.current.setSelectionRange(selStart, selEnd)
      }, 0)
    }

    const onSourceKeyDown = e => {
      if (isImeComposing(e)) return
      if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        const el = e.currentTarget
        const start = el.selectionStart
        const end = el.selectionEnd
        const next = `${markdownRef.current.slice(0, start)}  ${markdownRef.current.slice(end)}`
        markdownRef.current = next
        setMarkdownBody(next)
        setTimeout(() => { el.setSelectionRange(start + 2, start + 2) }, 0)
        return
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        const key = e.key.toLowerCase()
        if (key === 'b') { e.preventDefault(); insertSourceAction('bold'); return }
        if (key === 'i') { e.preventDefault(); insertSourceAction('italic'); return }
        if (key === 'e') { e.preventDefault(); insertSourceAction('inlineCode'); return }
        if (key === 'k') { e.preventDefault(); insertSourceAction('link') }
      }
    }

    const handleCanvasPointerMove = e => {
      if (mode !== 'rich' || dragState || blockMenu) return
      const editor = editorRef.current
      const canvas = canvasRef.current
      if (!editor || !canvas) return
      const cRect = canvas.getBoundingClientRect()
      const blocks = listTopBlocks(editor)
      let hit = null
      for (const blk of blocks) {
        const el = blk.dom instanceof Element ? blk.dom : null
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8) {
          hit = { index: blk.index, pos: blk.pos, end: blk.end, top: computeGutterTop(el, cRect) }
          break
        }
      }
      if (hit) {
        setHoveredBlock(prev => (prev && prev.index === hit.index && Math.abs(prev.top - hit.top) < 2 ? prev : hit))
      }
    }

    const handleCanvasClick = e => {
      if (mode !== 'rich' || busy) return
      if (e.target === canvasRef.current || e.target === mountRef.current) {
        editorRef.current?.commands?.focus?.('end')
      }
    }

    const handleInsertBelow = e => {
      e.preventDefault()
      e.stopPropagation()
      const editor = editorRef.current
      if (!editor || !hoveredBlock) return
      const blocks = listTopBlocks(editor)
      const blk = blocks[hoveredBlock.index]
      if (!blk) return
      const insertAt = blk.end
      editor.chain().focus().insertContentAt(insertAt, {
        type: 'paragraph',
        content: [{ type: 'text', text: '/' }],
      }).run()
      const targetPos = Math.min(editor.state.doc.content.size, insertAt + 2)
      editor.commands.setTextSelection(targetPos)
      slashDismissedRef.current = -1
      syncFloatingUi(editor)
    }

    const handleGripPointerDown = e => {
      if (e.button !== 0 || !hoveredBlock) return
      e.preventDefault()
      e.stopPropagation()
      const editor = editorRef.current
      const canvas = canvasRef.current
      if (!editor || !canvas) return
      const startX = e.clientX
      const startY = e.clientY
      const srcIndex = hoveredBlock.index
      const triggerRect = e.currentTarget.getBoundingClientRect()
      let dragging = false
      let latestTarget = null

      const computeDrop = clientY => {
        const cRect = canvas.getBoundingClientRect()
        const blocks = listTopBlocks(editor)
        if (blocks.length === 0) return null
        for (let i = 0; i < blocks.length; i += 1) {
          const el = blocks[i].dom instanceof Element ? blocks[i].dom : null
          if (!el) continue
          const r = el.getBoundingClientRect()
          if (clientY < r.top + r.height / 2) {
            return { destIndex: i, lineTop: Math.max(0, r.top - cRect.top - 3) }
          }
        }
        const lastEl = blocks[blocks.length - 1].dom
        const lastRect = lastEl instanceof Element ? lastEl.getBoundingClientRect() : cRect
        return { destIndex: blocks.length, lineTop: Math.max(0, lastRect.bottom - cRect.top + 3) }
      }

      const onMove = ev => {
        if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 5) return
        if (!dragging) {
          dragging = true
          setBlockMenu(null)
          setBubbleState(null)
          setSlashState(null)
        }
        const drop = computeDrop(ev.clientY)
        latestTarget = drop
        if (drop) setDragState({ srcIndex, destIndex: drop.destIndex, lineTop: drop.lineTop })
      }

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onCancelDrag)
      }

      const onCancelDrag = () => {
        cleanup()
        setDragState(null)
      }

      const onUp = () => {
        cleanup()
        if (dragging) {
          setDragState(null)
          if (latestTarget) moveTopBlock(editor, srcIndex, latestTarget.destIndex)
          return
        }
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800
        const left = Math.max(12, Math.min(vw - 228, triggerRect.left))
        const top = Math.max(12, Math.min(vh - 360, triggerRect.bottom + 6))
        setBlockMenu(prev => (prev && prev.index === srcIndex ? null : { index: srcIndex, left, top }))
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onCancelDrag)
    }

    const runBlockMenuAction = action => {
      const editor = editorRef.current
      if (!editor || !blockMenu) return
      const blocks = listTopBlocks(editor)
      const blk = blocks[blockMenu.index]
      setBlockMenu(null)
      if (!blk) return

      if (action === 'duplicate') {
        const copyJson = blk.node.toJSON()
        editor.chain().focus().insertContentAt(blk.end, copyJson).run()
        return
      }
      if (action === 'move-up') {
        moveTopBlock(editor, blk.index, Math.max(0, blk.index - 1))
        return
      }
      if (action === 'move-down') {
        moveTopBlock(editor, blk.index, Math.min(blocks.length, blk.index + 2))
        return
      }
      if (action === 'delete') {
        if (blocks.length <= 1) {
          editor.commands.setContent({ type: 'doc', content: [{ type: 'paragraph' }] }, { emitUpdate: true })
          editor.commands.focus()
          return
        }
        const { tr } = editor.state
        tr.delete(blk.pos, blk.end)
        const nextPos = Math.max(0, Math.min(tr.doc.content.size, blk.pos))
        tr.setSelection(TextSelection.near(tr.doc.resolve(nextPos)))
        editor.view.dispatch(tr)
        editor.commands.focus()
        return
      }
      if (action.startsWith('turn:')) {
        const kind = action.slice(5)
        const targetPos = Math.min(editor.state.doc.content.size, blk.pos + 1)
        editor.commands.setTextSelection(targetPos)
        applyBlockTransform(editor, kind)
      }
    }

    const editor = editorRef.current
    const codeLang = ctxBlock?.kind === 'codeBlock' ? (editor?.getAttributes('codeBlock')?.language || '') : ''
    const calloutKind = ctxBlock?.kind === 'callout' ? (editor?.getAttributes('callout')?.kind || 'note') : 'note'
    const currentLangObj = CODE_LANGUAGES.find(item => item.value === codeLang)
    const codeLangLabel = currentLangObj ? (currentLangObj.label || t(currentLangObj.labelKey)) : (codeLang || t('langPlain'))
    const canUndo = Boolean(editor && !editor.isDestroyed && editor.can().undo())
    const canRedo = Boolean(editor && !editor.isDestroyed && editor.can().redo())

    const blockTransformItems = [
      { id: 'paragraph', label: t('blkText') },
      { id: 'h1', label: t('blkH1') },
      { id: 'h2', label: t('blkH2') },
      { id: 'h3', label: t('blkH3') },
      { id: 'bulletList', label: t('blkBullet') },
      { id: 'orderedList', label: t('blkOrdered') },
      { id: 'taskList', label: t('blkTask') },
      { id: 'blockquote', label: t('blkQuote') },
      { id: 'callout', label: t('blkCallout') },
      { id: 'codeBlock', label: t('blkCode') },
    ]

    const insertMenuItems = [
      { id: 'callout', label: t('blkCallout') },
      { id: 'codeBlock', label: t('blkCode') },
      { id: 'table', label: t('blkTable') },
      { id: 'hr', label: t('blkHr') },
      { id: 'mermaid', label: t('blkMermaid') },
      { id: 'chart', label: t('blkChart') },
    ]

    const runInsertItem = id => {
      setInsertMenuOpen(false)
      const cmd = allSlashCommands.find(item => item.id === id)
      if (cmd && editor && !editor.isDestroyed) cmd.run(editor)
    }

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

    const shellStyle = {
      '--mme-paper-w': paperMaxWidth === 'full' ? 'none' : `${paperMaxWidth}px`,
      '--mme-co-note': JSON.stringify(t('calloutNote')),
      '--mme-co-tip': JSON.stringify(t('calloutTip')),
      '--mme-co-warning': JSON.stringify(t('calloutWarning')),
      '--mme-co-important': JSON.stringify(t('calloutImportant')),
      '--mme-co-caution': JSON.stringify(t('calloutCaution')),
    }

    const kbText = (docBytes / 1024).toFixed(1)
    const statLabel = docBytes >= WARN_DOC_BYTES ? tf(t, 'statBytes', { kb: kbText }) : tf(t, 'statWords', { n: wordCount })
    const statCls = `mme-stat-pill${tooLarge ? ' is-err' : (docBytes >= WARN_DOC_BYTES ? ' is-warn' : '')}`
    const saveShortcutKey = IS_MAC ? '⌘S' : 'Ctrl+S'

    const fmtBtn = (label, glyph, active, onClick, disabled = false) => wrapTip(label, h('button', {
      type: 'button',
      className: `mme-fmt-btn${active ? ' is-active' : ''}`,
      'aria-label': label,
      'aria-pressed': active || undefined,
      disabled: busy || disabled,
      onMouseDown: e => e.preventDefault(),
      onClick,
    }, h(IconEditorGlyph, { kind: glyph, size: 14 })))

    return h('div', { className: 'mme-shell', style: shellStyle, onKeyDownCapture: onShellKeyDown },
      h('div', { className: 'mme-sticky-head' },
        h('header', { className: 'mme-topbar' },
          h('div', { className: 'mme-topbar-left' },
            h(Button, {
              size: 'sm',
              variant: 'ghost',
              disabled: busy,
              icon: h(IconChevronLeftOutlineRegular, { size: 14 }),
              onClick: requestCancel,
            }, isNew ? t('cancel') : t('backToRead')),
            h('span', { className: 'mme-topbar-sep', 'aria-hidden': true }),
            h('span', { className: 'mme-ver-badge' }, isNew ? t('newDocument') : `v${expectedVersion}`),
            dirty ? h('span', { className: 'mme-dirty-dot' }, t('unsavedChanges')) : null),
          h('div', { className: 'mme-topbar-right' },
            h('div', {
              className: 'mme-mode-switch',
              role: 'tablist',
              'aria-label': t('modeLabel'),
              onKeyDown: onModeTabKeyDown,
            },
            h('button', {
              id: `${tabId}-rich`,
              type: 'button',
              role: 'tab',
              'aria-selected': mode === 'rich',
              'aria-controls': `${tabId}-rich-panel`,
              tabIndex: mode === 'rich' ? 0 : -1,
              className: `mme-mode-btn${mode === 'rich' ? ' is-active' : ''}`,
              onClick: () => switchMode('rich'),
            }, h(IconEditorGlyph, { kind: 'visual', size: 13 }), t('modeVisual')),
            h('button', {
              id: `${tabId}-md`,
              type: 'button',
              role: 'tab',
              'aria-selected': mode === 'markdown',
              'aria-controls': `${tabId}-md-panel`,
              tabIndex: mode === 'markdown' ? 0 : -1,
              className: `mme-mode-btn${mode === 'markdown' ? ' is-active' : ''}`,
              onClick: () => switchMode('markdown'),
            }, h(IconEditorGlyph, { kind: 'source', size: 13 }), t('modeSource'))),
            h('span', { className: statCls }, statLabel),
            !isNew && dirty && DiffBlock ? h(Button, {
              size: 'sm',
              variant: showDiff ? 'outline' : 'ghost',
              icon: IconFilesDiffOutlineRegular ? h(IconFilesDiffOutlineRegular, { size: 13 }) : null,
              onClick: () => {
                if (!showDiff && mode === 'rich' && editor && !editor.isDestroyed) {
                  setMarkdownBody(proseMirrorDocToMarkdown(editor.getJSON()))
                }
                setShowDiff(v => !v)
              },
            }, showDiff ? t('diffBackEdit') : t('diffBtn')) : null,
            wrapTip(tf(t, 'saveShortcut', { key: saveShortcutKey }), h(Button, {
              size: 'sm',
              variant: 'primary',
              disabled: !canSave,
              icon: h(IconCheckOutlineRegular, { size: 13 }),
              onClick: triggerSave,
            }, busy ? t('saving') : (isNew || !bodyDirty ? t('save') : tf(t, 'saveVersion', { v: expectedVersion + 1 })))))),

        mode === 'rich' ? h('div', { className: 'mme-fmtbar', role: 'toolbar', 'aria-label': t('fmtToolbar') },
          h('div', { className: 'mme-fmtbar-inner' },
            fmtBtn(t('undo'), 'undo', false, () => editor?.chain().focus().undo().run(), !canUndo),
            fmtBtn(t('redo'), 'redo', false, () => editor?.chain().focus().redo().run(), !canRedo),
            h('span', { className: 'mme-fmt-sep', 'aria-hidden': true }),
            h(Menu, {
              open: topBlockMenuOpen,
              onClose: () => setTopBlockMenuOpen(false),
              portal: true,
              dense: true,
              anchor: h('button', {
                type: 'button',
                className: 'mme-fmt-btn is-label',
                disabled: busy,
                onMouseDown: e => e.preventDefault(),
                onClick: () => setTopBlockMenuOpen(v => !v),
              }, currentBlockLabel(editor, t), h(IconChevronDownOutlineRegular, { size: 11 })),
              items: blockTransformItems,
              onSelect: id => {
                setTopBlockMenuOpen(false)
                if (editor && !editor.isDestroyed) applyBlockTransform(editor, id)
              },
            }),
            h('span', { className: 'mme-fmt-sep', 'aria-hidden': true }),
            fmtBtn(t('bold'), 'bold', Boolean(editor?.isActive('bold')), () => editor?.chain().focus().toggleBold().run()),
            fmtBtn(t('italic'), 'italic', Boolean(editor?.isActive('italic')), () => editor?.chain().focus().toggleItalic().run()),
            fmtBtn(t('strike'), 'strike', Boolean(editor?.isActive('strike')), () => editor?.chain().focus().toggleStrike().run()),
            fmtBtn(t('inlineCode'), 'code', Boolean(editor?.isActive('code')), () => editor?.chain().focus().toggleCode().run()),
            fmtBtn(t('highlight'), 'highlight', Boolean(editor?.isActive('highlight')), () => editor?.chain().focus().toggleHighlight().run()),
            fmtBtn(t('link'), 'link', Boolean(editor?.isActive('link')), openLinkEditor),
            h('span', { className: 'mme-fmt-sep', 'aria-hidden': true }),
            fmtBtn(t('blkBullet'), 'ul', Boolean(editor?.isActive('bulletList')), () => editor?.chain().focus().toggleBulletList().run()),
            fmtBtn(t('blkOrdered'), 'ol', Boolean(editor?.isActive('orderedList')), () => editor?.chain().focus().toggleOrderedList().run()),
            fmtBtn(t('blkTask'), 'task', Boolean(editor?.isActive('taskList')), () => editor?.chain().focus().toggleTaskList().run()),
            fmtBtn(t('blkQuote'), 'quote', Boolean(editor?.isActive('blockquote')), () => editor?.chain().focus().toggleBlockquote().run()),
            fmtBtn(t('blkCallout'), 'callout', Boolean(editor?.isActive('callout')), () => editor?.chain().focus().toggleCallout({ kind: 'note' }).run()),
            fmtBtn(t('blkCode'), 'codeblock', Boolean(editor?.isActive('codeBlock')), () => editor?.chain().focus().toggleCodeBlock().run()),
            fmtBtn(t('blkTable'), 'table', Boolean(editor?.isActive('table')), () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()),
            h('span', { className: 'mme-fmt-spacer', 'aria-hidden': true }),
            h(Menu, {
              open: insertMenuOpen,
              onClose: () => setInsertMenuOpen(false),
              portal: true,
              dense: true,
              anchor: h('button', {
                type: 'button',
                className: 'mme-fmt-btn is-label',
                disabled: busy,
                onMouseDown: e => e.preventDefault(),
                onClick: () => setInsertMenuOpen(v => !v),
              }, h(IconEditorGlyph, { kind: 'plus', size: 13 }), t('insertMenu'), h(IconChevronDownOutlineRegular, { size: 11 })),
              items: insertMenuItems,
              onSelect: runInsertItem,
            }))) : null),

      (error || tooLarge) ? h('div', { className: 'mme-banner', role: 'alert' },
        h('span', null, tooLarge
          ? t('tooLargeErr')
          : (conflict ? t('conflictErr') : (error.code === 'body_too_large' ? t('tooLargeErr') : (error.message || String(error))))),
        conflict ? h('div', { className: 'mme-topbar-right' },
          h(Button, {
            size: 'sm',
            variant: 'outline',
            onClick: async () => {
              const latestDraft = mode === 'rich' && editor && !editor.isDestroyed
                ? proseMirrorDocToMarkdown(editor.getJSON())
                : markdownRef.current
              const ok = await copyToClipboard?.(latestDraft)
              setCopyStatus(ok ? 'copied' : 'copyFailed')
            },
          }, t('copyDraft')),
          copyStatus ? h('span', { role: 'status' }, t(copyStatus)) : null) : null) : null,

      conflict && DiffBlock && (latestBody || latestTitle) ? (() => {
        const curDraftBody = mode === 'rich' && editor && !editor.isDestroyed
          ? proseMirrorDocToMarkdown(editor.getJSON())
          : markdownBody
        const cDiffs = []
        if (latestTitle && latestTitle !== title) cDiffs.push({ path: t('titleAria'), oldText: latestTitle, newText: title })
        if (latestBody !== curDraftBody) cDiffs.push({ path: t('conflictDiffLabel'), oldText: latestBody, newText: curDraftBody })
        return cDiffs.length > 0 ? h('div', { style: { padding: '8px 20px 0' } },
          h(DiffBlock, {
            diffs: cDiffs,
            maxLines: 14,
            labels: {
              codeLabel: t('diffCodeLabel'),
              wrapLabel: t('diffWrapLabel'),
              unwrapLabel: t('diffUnwrapLabel'),
              copy: t('diffCopy'),
              copied: t('diffCopied'),
              collapseAria: t('diffCollapseAria'),
              expandAria: n => tf(t, 'diffExpandAria', { n }),
              collapse: t('diffCollapse'),
              expand: n => tf(t, 'diffExpand', { n }),
            },
          })) : null
      })() : null,

      showDiff && !isNew && DiffBlock ? h('div', { className: 'mme-scroll' },
        h('article', { className: 'mme-paper' },
          h(DiffBlock, {
            diffs: [
              ...(titleDirty ? [{ path: t('titleAria'), oldText: initialTitle, newText: title }] : []),
              ...(bodyDirty ? [{ path: tf(t, 'diffBaseLabel', { v: expectedVersion }), oldText: initialBody, newText: markdownBody }] : []),
            ],
            maxLines: 32,
            labels: {
              codeLabel: t('diffCodeLabel'),
              wrapLabel: t('diffWrapLabel'),
              unwrapLabel: t('diffUnwrapLabel'),
              copy: t('diffCopy'),
              copied: t('diffCopied'),
              collapseAria: t('diffCollapseAria'),
              expandAria: n => tf(t, 'diffExpandAria', { n }),
              collapse: t('diffCollapse'),
              expand: n => tf(t, 'diffExpand', { n }),
            },
          }))) : h('div', { className: 'mme-scroll' },
        h('article', { className: 'mme-paper' },
          h('div', { className: 'mme-title-wrap' },
            h('textarea', {
              ref: titleRef,
              rows: 1,
              className: 'mme-title-input',
              value: title,
              disabled: busy,
              placeholder: t('titlePlaceholder'),
              'aria-label': t('titleAria'),
              onChange: e => setTitle(e.target.value.replace(/\r?\n/g, ' ')),
              onKeyDown: onTitleKeyDown,
            })),

          h('div', {
            id: `${tabId}-rich-panel`,
            role: 'tabpanel',
            'aria-labelledby': `${tabId}-rich`,
            hidden: mode !== 'rich',
            ref: canvasRef,
            className: `mme-canvas${mode !== 'rich' ? ' is-hidden' : ''}${dragState ? ' is-dragging' : ''}`,
            onPointerMove: handleCanvasPointerMove,
            onPointerLeave: () => { if (!dragState && !blockMenu) setHoveredBlock(null) },
            onClick: handleCanvasClick,
          },
          ctxBlock && mode === 'rich' && !busy && ctxBlock.kind === 'codeBlock' ? h('div', {
            className: 'mme-block-ctx is-code',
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
              className: 'mme-ctx-btn',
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
            className: 'mme-ctx-btn',
            onClick: async () => {
              const codeText = ctxBlock.node?.textContent ?? ''
              const ok = await copyToClipboard?.(codeText)
              if (ok) {
                setCodeCopyStatus(true)
                clearTimeout(copyTimerRef.current)
                copyTimerRef.current = setTimeout(() => setCodeCopyStatus(false), 1500)
              }
            },
          }, codeCopyStatus ? h(IconCheckOutlineRegular, { size: 12 }) : h(IconEditorGlyph, { kind: 'copy', size: 12 }), codeCopyStatus ? t('copied') : t('copyCode'))) : null,

          ctxBlock && mode === 'rich' && !busy && ctxBlock.kind === 'callout' ? h('div', {
            className: 'mme-block-ctx is-callout',
            style: { top: `${Math.max(6, ctxBlock.top + 7)}px` },
            onMouseDown: e => e.preventDefault(),
          },
          CALLOUT_TONES.map(tone => wrapTip(t(tone.key), h('button', {
            key: tone.value,
            type: 'button',
            className: `mme-tone-dot${calloutKind === tone.value ? ' is-active' : ''}`,
            style: { '--tone': tone.color },
            'aria-label': t(tone.key),
            'aria-pressed': calloutKind === tone.value,
            onClick: () => editor?.chain().focus().updateAttributes('callout', { kind: tone.value }).run(),
          }), 'top'))) : null,

          ctxBlock && mode === 'rich' && !busy && ctxBlock.kind === 'table' ? h('div', {
            className: 'mme-block-ctx is-table',
            style: { top: `${ctxBlock.top - 34}px` },
            onMouseDown: e => e.preventDefault(),
          },
          h('button', { type: 'button', className: 'mme-ctx-btn', onClick: () => editor?.chain().focus().addRowAfter().run() }, t('tableAddRow')),
          h('button', { type: 'button', className: 'mme-ctx-btn', onClick: () => editor?.chain().focus().addColumnAfter().run() }, t('tableAddCol')),
          h('button', { type: 'button', className: 'mme-ctx-btn', onClick: () => editor?.chain().focus().deleteRow().run() }, t('tableDelRow')),
          h('button', { type: 'button', className: 'mme-ctx-btn', onClick: () => editor?.chain().focus().deleteColumn().run() }, t('tableDelCol')),
          h('span', { className: 'mme-ctx-sep', 'aria-hidden': true }),
          wrapTip(t('tableDel'), h('button', {
            type: 'button',
            className: 'mme-ctx-btn is-danger',
            'aria-label': t('tableDel'),
            onClick: () => editor?.chain().focus().deleteTable().run(),
          }, h(IconTrashOutlineRegular, { size: 13 })), 'top')) : null,

          hoveredBlock && mode === 'rich' && !busy ? h('div', {
            className: 'mme-gutter',
            style: { top: `${hoveredBlock.top}px` },
          },
          h('button', {
            type: 'button',
            className: 'mme-gutter-btn',
            title: t('insertBelow'),
            'aria-label': t('insertBelow'),
            onMouseDown: e => e.preventDefault(),
            onClick: handleInsertBelow,
          }, h(IconEditorGlyph, { kind: 'plus', size: 13 })),
          h('button', {
            type: 'button',
            className: 'mme-gutter-btn is-drag',
            title: t('blockHandleTip'),
            'aria-label': t('blockHandleTip'),
            onPointerDown: handleGripPointerDown,
          }, h(IconEditorGlyph, { kind: 'grip', size: 13 }))) : null,
          dragState ? h('div', { className: 'mme-drop-line', style: { top: `${dragState.lineTop}px` } }) : null,
          h('div', { ref: mountRef, className: 'mme-pm' })),

          mode === 'markdown' ? h('div', {
            id: `${tabId}-md-panel`,
            role: 'tabpanel',
            'aria-labelledby': `${tabId}-md`,
            className: 'mme-source-card',
          },
          h('div', { className: 'mme-source-bar' },
            h('div', { className: 'mme-source-group' },
              h('span', { className: 'mme-source-tag' }, 'MARKDOWN'),
              wrapTip(t('srcHeading'), h('button', { type: 'button', className: 'mme-ctx-btn', disabled: busy, onClick: () => insertSourceAction('heading') }, h(IconEditorGlyph, { kind: 'h2', size: 13 }))),
              wrapTip(t('srcBold'), h('button', { type: 'button', className: 'mme-ctx-btn', disabled: busy, onClick: () => insertSourceAction('bold') }, h(IconEditorGlyph, { kind: 'bold', size: 13 }))),
              wrapTip(t('srcCode'), h('button', { type: 'button', className: 'mme-ctx-btn', disabled: busy, onClick: () => insertSourceAction('code') }, h(IconEditorGlyph, { kind: 'codeblock', size: 13 }))),
              wrapTip(t('srcLink'), h('button', { type: 'button', className: 'mme-ctx-btn', disabled: busy, onClick: () => insertSourceAction('link') }, h(IconEditorGlyph, { kind: 'link', size: 13 }))),
              wrapTip(t('srcTable'), h('button', { type: 'button', className: 'mme-ctx-btn', disabled: busy, onClick: () => insertSourceAction('table') }, h(IconEditorGlyph, { kind: 'table', size: 13 }))),
              wrapTip(t('srcCallout'), h('button', { type: 'button', className: 'mme-ctx-btn', disabled: busy, onClick: () => insertSourceAction('callout') }, h(IconEditorGlyph, { kind: 'callout', size: 13 })))),
            h('button', {
              type: 'button',
              className: 'mme-ctx-btn',
              onClick: async () => {
                const ok = await copyToClipboard?.(markdownRef.current)
                if (ok) {
                  setSourceCopyStatus(true)
                  clearTimeout(copyTimerRef.current)
                  copyTimerRef.current = setTimeout(() => setSourceCopyStatus(false), 1500)
                }
              },
            }, sourceCopyStatus ? h(IconCheckOutlineRegular, { size: 12 }) : h(IconEditorGlyph, { kind: 'copy', size: 12 }), sourceCopyStatus ? t('copied') : t('copySource'))),
          h('textarea', {
            ref: sourceRef,
            className: 'mme-source-ta',
            value: markdownBody,
            readOnly: busy,
            spellCheck: false,
            placeholder: t('sourcePlaceholder'),
            'aria-label': t('sourceAria'),
            onKeyDown: onSourceKeyDown,
            onChange: e => {
              const v = e.target.value
              markdownRef.current = v
              setMarkdownBody(v)
              if (copyStatus) setCopyStatus('')
            },
          }),
          h('div', { className: 'mme-source-foot' },
            h('span', null, `${tf(t, 'statLines', { n: lineCount })} · ${tf(t, 'statWords', { n: wordCount })}`),
            h('span', { className: tooLarge ? 'mme-stat-pill is-err' : '' }, tf(t, 'statBytes', { kb: kbText })))) : null)),

      bubbleState && mode === 'rich' && editor ? h('div', {
        className: 'mme-bubble',
        role: 'toolbar',
        style: { left: `${bubbleState.left}px`, top: `${bubbleState.top}px` },
        onMouseDown: e => { if (e.target?.tagName !== 'INPUT') e.preventDefault() },
      },
      linkEdit
        ? h('div', { className: 'mme-link-row' },
          h('input', {
            ref: linkInputRef,
            type: 'text',
            className: 'mme-link-in',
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
            anchor: h('button', {
              type: 'button',
              className: 'mme-bubble-btn',
              onMouseDown: e => e.preventDefault(),
              onClick: () => setBubbleBlockMenuOpen(v => !v),
            }, currentBlockLabel(editor, t), h(IconChevronDownOutlineRegular, { size: 11 })),
            items: blockTransformItems,
            onSelect: id => {
              setBubbleBlockMenuOpen(false)
              applyBlockTransform(editor, id)
            },
          }),
          h('span', { className: 'mme-bubble-sep', 'aria-hidden': true }),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('bold') ? ' is-active' : ''}`,
            title: t('bold'), 'aria-label': t('bold'), 'aria-pressed': editor.isActive('bold'),
            onClick: () => editor.chain().focus().toggleBold().run(),
          }, h(IconEditorGlyph, { kind: 'bold', size: 14 })),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('italic') ? ' is-active' : ''}`,
            title: t('italic'), 'aria-label': t('italic'), 'aria-pressed': editor.isActive('italic'),
            onClick: () => editor.chain().focus().toggleItalic().run(),
          }, h(IconEditorGlyph, { kind: 'italic', size: 14 })),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('strike') ? ' is-active' : ''}`,
            title: t('strike'), 'aria-label': t('strike'), 'aria-pressed': editor.isActive('strike'),
            onClick: () => editor.chain().focus().toggleStrike().run(),
          }, h(IconEditorGlyph, { kind: 'strike', size: 14 })),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('code') ? ' is-active' : ''}`,
            title: t('inlineCode'), 'aria-label': t('inlineCode'), 'aria-pressed': editor.isActive('code'),
            onClick: () => editor.chain().focus().toggleCode().run(),
          }, h(IconEditorGlyph, { kind: 'code', size: 14 })),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('highlight') ? ' is-active' : ''}`,
            title: t('highlight'), 'aria-label': t('highlight'), 'aria-pressed': editor.isActive('highlight'),
            onClick: () => editor.chain().focus().toggleHighlight().run(),
          }, h(IconEditorGlyph, { kind: 'highlight', size: 14 })),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('link') ? ' is-active' : ''}`,
            title: t('link'), 'aria-label': t('link'), 'aria-pressed': editor.isActive('link'),
            onClick: openLinkEditor,
          }, h(IconEditorGlyph, { kind: 'link', size: 14 })))) : null,

      slashState && mode === 'rich' ? h('div', {
        className: 'mme-slash',
        role: 'listbox',
        style: { left: `${slashState.left}px`, top: `${slashState.top}px` },
        onMouseDown: e => e.preventDefault(),
      },
      h('div', { className: 'mme-slash-head' },
        h('span', null, t('slashHeader')),
        slashState.query ? h('span', null, `/${slashState.query}`) : null),
      h('div', { ref: slashListRef, className: 'mme-slash-list' },
        filteredSlash.length === 0
          ? h('div', { className: 'mme-slash-empty' }, t('slashEmpty'))
          : groupedSlash.map(group => h(React.Fragment, { key: group.key },
            h('div', { className: 'mme-slash-group' }, t(group.key)),
            group.items.map(({ item, idx }) => h('button', {
              key: item.id,
              type: 'button',
              role: 'option',
              'data-slash-idx': idx,
              'aria-selected': idx === slashIdx,
              className: `mme-slash-item${idx === slashIdx ? ' is-active' : ''}`,
              onMouseEnter: () => setSlashIdx(idx),
              onClick: () => executeSlashCommand(item),
            },
            h('span', { className: 'mme-slash-badge', 'aria-hidden': true }, h(IconEditorGlyph, { kind: item.glyph, size: 14 })),
            h('span', { className: 'mme-slash-meta' },
              h('span', { className: 'mme-slash-title' }, item.title),
              h('span', { className: 'mme-slash-desc', title: item.desc }, item.desc)),
            item.hint ? h('span', { className: 'mme-slash-kbd', 'aria-hidden': true }, item.hint) : null)))))) : null,

      blockMenu && mode === 'rich' ? h('div', {
        className: 'mme-block-menu',
        role: 'menu',
        style: { left: `${blockMenu.left}px`, top: `${blockMenu.top}px` },
        onMouseDown: e => e.preventDefault(),
      },
      h('button', { type: 'button', className: 'mme-block-menu-btn', onClick: () => runBlockMenuAction('duplicate') },
        h(IconEditorGlyph, { kind: 'duplicate', size: 13 }), t('duplicateBlock')),
      h('button', { type: 'button', className: 'mme-block-menu-btn', onClick: () => runBlockMenuAction('move-up') },
        h(IconEditorGlyph, { kind: 'up', size: 13 }), t('moveUp')),
      h('button', { type: 'button', className: 'mme-block-menu-btn', onClick: () => runBlockMenuAction('move-down') },
        h(IconEditorGlyph, { kind: 'down', size: 13 }), t('moveDown')),
      h('button', { type: 'button', className: 'mme-block-menu-btn is-danger', onClick: () => runBlockMenuAction('delete') },
        h(IconTrashOutlineRegular, { size: 13 }), t('deleteBlock')),
      h('div', { className: 'mme-block-menu-sep' }),
      h('div', { className: 'mme-block-menu-lbl' }, t('turnInto')),
      blockTransformItems.map(item => h('button', {
        key: item.id,
        type: 'button',
        className: 'mme-block-menu-btn',
        onClick: () => runBlockMenuAction(`turn:${item.id}`),
      }, item.label))) : null,

      confirmDiscard ? h(Modal, {
        open: true,
        tone: 'warning',
        title: t('discardTitle'),
        closeLabel: t('keepEditing'),
        className: 'mmp-modal mmp-modal-sm',
        contentClassName: 'mmp-modal-body',
        onClose: () => setConfirmDiscard(false),
        footer: h(React.Fragment, null,
          h(Button, { size: 'sm', variant: 'outline', 'data-modal-autofocus': true, onClick: () => setConfirmDiscard(false) }, t('keepEditing')),
          h(Button, { size: 'sm', variant: 'primary', className: 'mmp-danger-fill', onClick: () => { setConfirmDiscard(false); onCancel?.() } }, t('discardDraft'))),
      }) : null)
  }

  return {
    InlineDocumentEditor,
    dispose() {
      regEn?.()
      regZh?.()
    },
  }
}
