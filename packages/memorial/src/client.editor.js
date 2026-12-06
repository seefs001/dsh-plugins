import React from 'react'
import { Editor, Node, mergeAttributes, wrappingInputRule } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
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
  Modal,
  SegmentedTabs,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconCloseOutlineRegular,
  IconTrashOutlineRegular,
} = primitives

const h = React.createElement
const NS_EDITOR = 'memorial-editor'

const EN = {
  modeLabel: 'Editor mode',
  modeRich: 'Rich Editor',
  modeMarkdown: 'Markdown',
  editingVersion: 'Editing v{v}',
  newDocument: 'New Document',
  unsavedChanges: 'Unsaved',
  cancel: 'Cancel',
  save: 'Save',
  saveVersion: 'Save v{v}',
  saving: 'Saving…',
  titlePlaceholder: 'Untitled Memorial',
  titleAria: 'Document title',
  bodyPlaceholder: "Type '/' for commands…",
  sourcePlaceholder: 'Write Markdown…',
  sourceAria: 'Markdown source',
  discardTitle: 'Discard unsaved changes?',
  keepEditing: 'Keep editing',
  discardDraft: 'Discard',
  conflictErr: 'Document changed elsewhere since you started editing. Copy your draft and reload the latest version.',
  tooLargeErr: 'Document exceeds the 64 KiB limit.',
  copyDraft: 'Copy draft',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  slashHeader: 'Insert block',
  slashEmpty: 'No matching blocks',
  blkText: 'Text',
  blkTextDesc: 'Plain paragraph',
  blkH1: 'Heading 1',
  blkH1Desc: 'Large section title',
  blkH2: 'Heading 2',
  blkH2Desc: 'Medium section title',
  blkH3: 'Heading 3',
  blkH3Desc: 'Small subsection title',
  blkBullet: 'Bullet list',
  blkBulletDesc: 'Simple unordered list',
  blkOrdered: 'Numbered list',
  blkOrderedDesc: 'Ordered step list',
  blkTask: 'To-do list',
  blkTaskDesc: 'Interactive checklist items',
  blkQuote: 'Blockquote',
  blkQuoteDesc: 'Highlight a citation or note',
  blkCallout: 'Callout',
  blkCalloutDesc: 'Accent box for key takeaways',
  blkCode: 'Code block',
  blkCodeDesc: 'Fenced monospace snippet',
  blkTable: 'Table',
  blkTableDesc: 'Structured rows and columns',
  blkHr: 'Divider',
  blkHrDesc: 'Horizontal section rule',
  blkMermaid: 'Mermaid diagram',
  blkMermaidDesc: 'Flowchart rendered inline',
  blkChart: 'Data chart',
  blkChartDesc: 'Bar or metric visualization',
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
  tableBar: 'Table',
  tableAddRow: '+ Row',
  tableAddCol: '+ Col',
  tableDelRow: '− Row',
  tableDelCol: '− Col',
  tableDel: 'Delete table',
  calloutBar: 'Callout tone',
  calloutNote: 'Note',
  calloutTip: 'Tip',
  calloutWarning: 'Warning',
  calloutImportant: 'Important',
  calloutCaution: 'Caution',
  shortcutHint: "Type '/' for blocks · Select text to format · ⌘/Ctrl+S to save",
}

const ZH = {
  modeLabel: '编辑模式',
  modeRich: '富文本块',
  modeMarkdown: 'Markdown 源码',
  editingVersion: '编辑 v{v}',
  newDocument: '新建奏折',
  unsavedChanges: '未保存',
  cancel: '取消',
  save: '保存',
  saveVersion: '保存 v{v}',
  saving: '保存中…',
  titlePlaceholder: '无标题奏折',
  titleAria: '奏折标题',
  bodyPlaceholder: "输入 '/' 插入内容块…",
  sourcePlaceholder: '在此撰写 Markdown…',
  sourceAria: 'Markdown 源码',
  discardTitle: '放弃未保存的改动？',
  keepEditing: '继续编辑',
  discardDraft: '放弃草稿',
  conflictErr: '在你编辑期间文档已被其他操作更新。请先复制草稿，刷新后再合并。',
  tooLargeErr: '文档内容超出 64 KiB 上限。',
  copyDraft: '复制草稿',
  copied: '已复制',
  copyFailed: '复制失败',
  slashHeader: '插入内容块',
  slashEmpty: '未找到匹配的内容块',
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
  tableBar: '表格操作',
  tableAddRow: '+ 行',
  tableAddCol: '+ 列',
  tableDelRow: '− 行',
  tableDelCol: '− 列',
  tableDel: '删除表格',
  calloutBar: '提示框样式',
  calloutNote: '说明',
  calloutTip: '建议',
  calloutWarning: '注意',
  calloutImportant: '重点',
  calloutCaution: '警示',
  shortcutHint: "输入 '/' 插入块 · 选中文字浮出格式栏 · ⌘/Ctrl+S 保存",
}

const tf = (t, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
const isImeComposing = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)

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
  { value: 'note', key: 'calloutNote' },
  { value: 'tip', key: 'calloutTip' },
  { value: 'warning', key: 'calloutWarning' },
  { value: 'important', key: 'calloutImportant' },
  { value: 'caution', key: 'calloutCaution' },
]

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
    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  if (kind === 'plus') {
    return h('svg', base, h('path', { d: 'M8 3v10M3 8h10' }))
  }
  if (kind === 'grip') {
    return h('svg', { ...base, stroke: 'none', fill: 'currentColor' },
      h('circle', { cx: 5.5, cy: 4, r: 1.1 }),
      h('circle', { cx: 10.5, cy: 4, r: 1.1 }),
      h('circle', { cx: 5.5, cy: 8, r: 1.1 }),
      h('circle', { cx: 10.5, cy: 8, r: 1.1 }),
      h('circle', { cx: 5.5, cy: 12, r: 1.1 }),
      h('circle', { cx: 10.5, cy: 12, r: 1.1 }))
  }
  if (kind === 'link') {
    return h('svg', base,
      h('path', { d: 'M6.5 9.5l3-3' }),
      h('path', { d: 'M8.7 5.3l1.1-1.1a2.4 2.4 0 0 1 3.4 3.4l-1.1 1.1' }),
      h('path', { d: 'M7.3 10.7l-1.1 1.1a2.4 2.4 0 0 1-3.4-3.4l1.1-1.1' }))
  }
  if (kind === 'highlight') {
    return h('svg', base,
      h('path', { d: 'M3 13h10' }),
      h('path', { d: 'M5.5 10L10.5 5l2 2-5 5H5.5v-2Z' }))
  }
  if (kind === 'duplicate') {
    return h('svg', base,
      h('rect', { x: 5.5, y: 5.5, width: 7.5, height: 7.5, rx: 1.5 }),
      h('path', { d: 'M3 10.5V4a1 1 0 0 1 1-1h6.5' }))
  }
  if (kind === 'up') {
    return h('svg', base, h('path', { d: 'M8 12.5V3.5M4.5 7L8 3.5 11.5 7' }))
  }
  if (kind === 'down') {
    return h('svg', base, h('path', { d: 'M8 3.5v9M4.5 9L8 12.5 11.5 9' }))
  }
  return null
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
      id: 'paragraph', badge: 'T', title: t('blkText'), desc: t('blkTextDesc'),
      keywords: 'text paragraph p zhengwen duanluo 正文 段落',
      run: editor => editor.chain().focus().setParagraph().run(),
    },
    {
      id: 'h1', badge: 'H1', title: t('blkH1'), desc: t('blkH1Desc'),
      keywords: 'h1 heading title 1 biaoti yiji 一级标题 标题',
      run: editor => editor.chain().focus().setHeading({ level: 1 }).run(),
    },
    {
      id: 'h2', badge: 'H2', title: t('blkH2'), desc: t('blkH2Desc'),
      keywords: 'h2 heading subtitle 2 biaoti erji 二级标题 标题',
      run: editor => editor.chain().focus().setHeading({ level: 2 }).run(),
    },
    {
      id: 'h3', badge: 'H3', title: t('blkH3'), desc: t('blkH3Desc'),
      keywords: 'h3 heading 3 biaoti sanji 三级标题 标题',
      run: editor => editor.chain().focus().setHeading({ level: 3 }).run(),
    },
    {
      id: 'bulletList', badge: '•', title: t('blkBullet'), desc: t('blkBulletDesc'),
      keywords: 'ul bullet list item liebiao wuxu 无序列表 列表',
      run: editor => editor.chain().focus().toggleBulletList().run(),
    },
    {
      id: 'orderedList', badge: '1.', title: t('blkOrdered'), desc: t('blkOrderedDesc'),
      keywords: 'ol ordered numbered list steps youxu 有序列表 步骤',
      run: editor => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      id: 'taskList', badge: '☑', title: t('blkTask'), desc: t('blkTaskDesc'),
      keywords: 'todo task check checklist checkbox daiban renwu 待办 任务 清单',
      run: editor => editor.chain().focus().toggleTaskList().run(),
    },
    {
      id: 'blockquote', badge: '”', title: t('blkQuote'), desc: t('blkQuoteDesc'),
      keywords: 'quote blockquote cite yinyong 引用',
      run: editor => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      id: 'callout', badge: '!', title: t('blkCallout'), desc: t('blkCalloutDesc'),
      keywords: 'callout note tip warning alert box tishi 提示 重点',
      run: editor => editor.chain().focus().setCallout({ kind: 'note' }).run(),
    },
    {
      id: 'codeBlock', badge: '</>', title: t('blkCode'), desc: t('blkCodeDesc'),
      keywords: 'code snippet pre fence daima 代码',
      run: editor => editor.chain().focus().setCodeBlock().run(),
    },
    {
      id: 'table', badge: '⊞', title: t('blkTable'), desc: t('blkTableDesc'),
      keywords: 'table grid matrix rows columns biaoge 表格',
      run: editor => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    {
      id: 'hr', badge: '—', title: t('blkHr'), desc: t('blkHrDesc'),
      keywords: 'hr divider line rule separator fengexian 分割线',
      run: editor => editor.chain().focus().setHorizontalRule().run(),
    },
    {
      id: 'mermaid', badge: '◇', title: t('blkMermaid'), desc: t('blkMermaidDesc'),
      keywords: 'mermaid flowchart diagram graph liuchengtu 流程图 图表',
      run: editor => editor.chain().focus().insertContent({
        type: 'codeBlock',
        attrs: { language: 'mermaid' },
        content: [{ type: 'text', text: 'flowchart LR\n  A[Start] --> B[Review]\n  B --> C[Done]' }],
      }).run(),
    },
    {
      id: 'chart', badge: '▮', title: t('blkChart'), desc: t('blkChartDesc'),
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
    const [confirmDiscard, setConfirmDiscard] = React.useState(false)
    const [, setEditorTick] = React.useState(0)

    const [slashState, setSlashState] = React.useState(null)
    const [slashIdx, setSlashIdx] = React.useState(0)
    const [bubbleState, setBubbleState] = React.useState(null)
    const [bubbleBlockMenuOpen, setBubbleBlockMenuOpen] = React.useState(false)
    const [linkEdit, setLinkEdit] = React.useState(null)
    const [hoveredBlock, setHoveredBlock] = React.useState(null)
    const [blockMenu, setBlockMenu] = React.useState(null)
    const [dragState, setDragState] = React.useState(null)
    const [langMenuOpen, setLangMenuOpen] = React.useState(false)

    const mountRef = React.useRef(null)
    const editorRef = React.useRef(null)
    const canvasRef = React.useRef(null)
    const titleRef = React.useRef(null)
    const linkInputRef = React.useRef(null)
    const slashListRef = React.useRef(null)
    const blurTimerRef = React.useRef(0)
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
    const conflict = error?.code === 'document_conflict'
    const canSave = !busy && !conflict && Boolean(markdownBody.trim()) && (isNew || dirty)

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
      el.style.height = `${Math.max(38, el.scrollHeight)}px`
    }, [title])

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
              const flipAbove = coords.bottom + 328 > vh && coords.top > 340
              const left = Math.max(12, Math.min(vw - 312, coords.left))
              const top = flipAbove ? Math.max(12, coords.top - 326) : Math.min(vh - 12, coords.bottom + 6)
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
          const left = Math.max(170, Math.min(vw - 170, centerX))
          const topAbove = Math.min(startCoords.top, endCoords.top) - 46
          const top = topAbove < 52 ? Math.max(startCoords.bottom, endCoords.bottom) + 10 : topAbove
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
            if (document.activeElement?.closest?.('.mme-bubble,.mme-slash,.mme-block-menu')) return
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
        setMode('markdown')
        return
      }
      if (editor && !editor.isDestroyed) {
        const parsed = markdownToProseMirrorDoc(markdownRef.current, { resolveImageUrl })
        editor.commands.setContent(parsed, { emitUpdate: false })
        setEditorTick(n => n + 1)
      }
      setMode('rich')
      setTimeout(() => editorRef.current?.commands?.focus?.(), 20)
    }

    const triggerSave = () => {
      if (!canSave) return
      const editor = editorRef.current
      const latestBody = mode === 'rich' && editor && !editor.isDestroyed
        ? proseMirrorDocToMarkdown(editor.getJSON())
        : markdownRef.current
      if (!latestBody.trim()) return
      void onSave?.({ title: title.trim(), body: latestBody })
    }

    const requestCancel = () => {
      if (busy) return
      if (dirty) setConfirmDiscard(true)
      else onCancel?.()
    }

    const onShellKeyDown = e => {
      if (isImeComposing(e)) return
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat && !confirmDiscard) triggerSave()
      }
    }

    const onTitleKeyDown = e => {
      if (isImeComposing(e)) return
      if (e.key === 'Enter') {
        e.preventDefault()
        if (mode === 'rich') editorRef.current?.commands?.focus?.('start')
      } else if (e.key === 'Escape') {
        e.preventDefault()
        requestCancel()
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
          hit = { index: blk.index, pos: blk.pos, end: blk.end, top: Math.max(0, r.top - cRect.top + 2) }
          break
        }
      }
      if (hit) {
        setHoveredBlock(prev => (prev && prev.index === hit.index && Math.abs(prev.top - hit.top) < 2 ? prev : hit))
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
        const left = Math.max(12, Math.min(vw - 232, triggerRect.left))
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

    const openLinkEditor = () => {
      const editor = editorRef.current
      if (!editor) return
      const existing = editor.getAttributes('link')?.href || ''
      setLinkEdit({ value: existing, hasLink: Boolean(existing) })
      setTimeout(() => { linkInputRef.current?.focus?.(); linkInputRef.current?.select?.() }, 20)
    }

    const commitLink = () => {
      const editor = editorRef.current
      if (!editor || !linkEdit) return
      const href = normalizeLinkUrl(linkEdit.value)
      if (href) {
        editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
      } else {
        editor.chain().focus().extendMarkRange('link').unsetLink().run()
      }
      setLinkEdit(null)
    }

    const editor = editorRef.current
    const inCodeBlock = mode === 'rich' && Boolean(editor?.isActive('codeBlock'))
    const inTable = mode === 'rich' && Boolean(editor?.isActive('table'))
    const inCallout = mode === 'rich' && Boolean(editor?.isActive('callout'))
    const codeLang = inCodeBlock ? (editor.getAttributes('codeBlock')?.language || '') : ''
    const calloutKind = inCallout ? (editor.getAttributes('callout')?.kind || 'note') : 'note'
    const currentLangObj = CODE_LANGUAGES.find(item => item.value === codeLang)
    const codeLangLabel = currentLangObj ? (currentLangObj.label || t(currentLangObj.labelKey)) : (codeLang || t('langPlain'))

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

    const paperStyle = { '--mme-paper-w': paperMaxWidth === 'full' ? 'none' : `${paperMaxWidth}px` }

    return h('div', { className: 'mme-shell', onKeyDownCapture: onShellKeyDown },
      h('header', { className: 'mme-topbar' },
        h('div', { className: 'mme-topbar-group' },
          h(SegmentedTabs, {
            size: 'sm',
            label: t('modeLabel'),
            value: mode,
            onChange: switchMode,
            items: [
              { value: 'rich', label: t('modeRich'), id: `${tabId}-rich`, panelId: `${tabId}-rich-panel` },
              { value: 'markdown', label: t('modeMarkdown'), id: `${tabId}-md`, panelId: `${tabId}-md-panel` },
            ],
          }),
          h('span', { className: 'mme-ver-badge' }, isNew ? t('newDocument') : tf(t, 'editingVersion', { v: expectedVersion })),
          dirty ? h('span', { className: 'mme-dirty-dot' }, t('unsavedChanges')) : null),
        h('div', { className: 'mme-topbar-group' },
          h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: requestCancel }, t('cancel')),
          h(Button, {
            size: 'sm',
            variant: 'primary',
            disabled: !canSave,
            icon: h(IconCheckOutlineRegular, { size: 13 }),
            onClick: triggerSave,
          }, busy ? t('saving') : (isNew || !bodyDirty ? t('save') : tf(t, 'saveVersion', { v: expectedVersion + 1 }))))),

      error ? h('div', { className: 'mme-banner', role: 'alert' },
        h('span', null, conflict ? t('conflictErr') : (error.code === 'body_too_large' ? t('tooLargeErr') : (error.message || String(error)))),
        conflict ? h('div', { className: 'mme-topbar-group' },
          h(Button, {
            size: 'sm',
            variant: 'outline',
            onClick: async () => {
              const latestBody = mode === 'rich' && editor && !editor.isDestroyed
                ? proseMirrorDocToMarkdown(editor.getJSON())
                : markdownRef.current
              const ok = await copyToClipboard?.(latestBody)
              setCopyStatus(ok ? 'copied' : 'copyFailed')
            },
          }, t('copyDraft')),
          copyStatus ? h('span', { role: 'status' }, t(copyStatus)) : null) : null) : null,

      h('div', { className: 'mme-scroll' },
        h('article', { className: 'mme-paper', style: paperStyle },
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

          inCodeBlock ? h('div', { className: 'mme-ctx-bar' },
            h('span', null, t('codeLanguage')),
            h(Menu, {
              open: langMenuOpen,
              onClose: () => setLangMenuOpen(false),
              portal: true,
              dense: true,
              selectedId: codeLang || '__plain__',
              anchor: h(Button, {
                size: 'sm',
                variant: 'outline',
                onClick: () => setLangMenuOpen(v => !v),
              }, codeLangLabel, h(IconChevronDownOutlineRegular, { size: 12 })),
              items: CODE_LANGUAGES.map(item => ({
                id: item.value || '__plain__',
                label: item.label || t(item.labelKey),
              })),
              onSelect: id => {
                setLangMenuOpen(false)
                const nextLang = id === '__plain__' ? null : id
                editor?.chain().focus().updateAttributes('codeBlock', { language: nextLang }).run()
              },
            })) : null,

          inTable ? h('div', { className: 'mme-ctx-bar' },
            h('span', null, t('tableBar')),
            h('div', { className: 'mme-ctx-bar-btns' },
              h('button', { type: 'button', className: 'mme-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().addRowAfter().run() }, t('tableAddRow')),
              h('button', { type: 'button', className: 'mme-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().addColumnAfter().run() }, t('tableAddCol')),
              h('button', { type: 'button', className: 'mme-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().deleteRow().run() }, t('tableDelRow')),
              h('button', { type: 'button', className: 'mme-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().deleteColumn().run() }, t('tableDelCol')),
              h('button', { type: 'button', className: 'mme-ctx-chip is-danger', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().deleteTable().run() }, t('tableDel')))) : null,

          inCallout ? h('div', { className: 'mme-ctx-bar' },
            h('span', null, t('calloutBar')),
            h('div', { className: 'mme-ctx-bar-btns' },
              CALLOUT_TONES.map(tone => h('button', {
                key: tone.value,
                type: 'button',
                className: `mme-ctx-chip${calloutKind === tone.value ? ' is-active' : ''}`,
                'aria-pressed': calloutKind === tone.value,
                onMouseDown: e => e.preventDefault(),
                onClick: () => editor?.chain().focus().updateAttributes('callout', { kind: tone.value }).run(),
              }, t(tone.key))))) : null,

          h('div', {
            id: `${tabId}-rich-panel`,
            role: 'tabpanel',
            'aria-labelledby': `${tabId}-rich`,
            hidden: mode !== 'rich',
            ref: canvasRef,
            className: `mme-canvas${dragState ? ' is-dragging' : ''}`,
            onPointerMove: handleCanvasPointerMove,
            onPointerLeave: () => { if (!dragState && !blockMenu) setHoveredBlock(null) },
          },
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

          h('div', {
            id: `${tabId}-md-panel`,
            role: 'tabpanel',
            'aria-labelledby': `${tabId}-md`,
            hidden: mode !== 'markdown',
            className: 'mme-source-wrap',
          },
          h('textarea', {
            className: 'mme-source-ta',
            value: markdownBody,
            readOnly: busy,
            placeholder: t('sourcePlaceholder'),
            'aria-label': t('sourceAria'),
            onChange: e => {
              const v = e.target.value
              markdownRef.current = v
              setMarkdownBody(v)
              if (copyStatus) setCopyStatus('')
            },
          })),

          h('div', { className: 'mme-hint-bar' },
            h('span', null, t('shortcutHint'))))),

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
          }, h('strong', null, 'B')),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('italic') ? ' is-active' : ''}`,
            title: t('italic'), 'aria-label': t('italic'), 'aria-pressed': editor.isActive('italic'),
            onClick: () => editor.chain().focus().toggleItalic().run(),
          }, h('em', null, 'I')),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('strike') ? ' is-active' : ''}`,
            title: t('strike'), 'aria-label': t('strike'), 'aria-pressed': editor.isActive('strike'),
            onClick: () => editor.chain().focus().toggleStrike().run(),
          }, h('s', null, 'S')),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('code') ? ' is-active' : ''}`,
            title: t('inlineCode'), 'aria-label': t('inlineCode'), 'aria-pressed': editor.isActive('code'),
            onClick: () => editor.chain().focus().toggleCode().run(),
          }, '</>'),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('highlight') ? ' is-active' : ''}`,
            title: t('highlight'), 'aria-label': t('highlight'), 'aria-pressed': editor.isActive('highlight'),
            onClick: () => editor.chain().focus().toggleHighlight().run(),
          }, h(IconEditorGlyph, { kind: 'highlight', size: 13 })),
          h('button', {
            type: 'button',
            className: `mme-bubble-btn${editor.isActive('link') ? ' is-active' : ''}`,
            title: t('link'), 'aria-label': t('link'), 'aria-pressed': editor.isActive('link'),
            onClick: openLinkEditor,
          }, h(IconEditorGlyph, { kind: 'link', size: 13 })))) : null,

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
          : filteredSlash.map((item, idx) => h('button', {
            key: item.id,
            type: 'button',
            role: 'option',
            'data-slash-idx': idx,
            'aria-selected': idx === slashIdx,
            className: `mme-slash-item${idx === slashIdx ? ' is-active' : ''}`,
            onMouseEnter: () => setSlashIdx(idx),
            onClick: () => executeSlashCommand(item),
          },
          h('span', { className: 'mme-slash-badge', 'aria-hidden': true }, item.badge),
          h('span', { className: 'mme-slash-meta' },
            h('span', { className: 'mme-slash-title' }, item.title),
            h('span', { className: 'mme-slash-desc' }, item.desc)))))) : null,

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
        onClose: () => setConfirmDiscard(false),
        footer: h(React.Fragment, null,
          h(Button, { size: 'sm', variant: 'ghost', 'data-modal-autofocus': true, onClick: () => setConfirmDiscard(false) }, t('keepEditing')),
          h(Button, { size: 'sm', variant: 'primary', onClick: () => { setConfirmDiscard(false); onCancel?.() } }, t('discardDraft'))),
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
