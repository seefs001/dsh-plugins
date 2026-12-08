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
  SegmentedTabs,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconCloseOutlineRegular,
  IconTrashOutlineRegular,
} = primitives

const h = React.createElement
const NS_EDITOR = 'task-board-editor'

const EN = {
  modeLabel: 'Editor mode',
  modeRich: 'Rich',
  modeMarkdown: 'Markdown',
  unsaved: 'Unsaved',
  uploadingImage: 'Uploading image…',
  uploadFailed: 'Image upload failed',
  uploadUnavailable: 'Image upload requires DSH attachment service',
  dropImageHint: 'Drop images to insert into spec',
  cancel: 'Cancel',
  save: 'Save',
  saving: 'Saving…',
  bodyPlaceholder: "Write a spec, paste screenshots, or type '/' for blocks…",
  sourcePlaceholder: 'Write Markdown spec… (paste or drop images to upload)',
  sourceAria: 'Markdown source',
  insertTemplate: 'Spec template',
  insertImage: 'Image',
  imageBar: 'Image',
  imageAltPlaceholder: 'Caption / alt text…',
  imageZoom: 'Preview',
  imageDelete: 'Remove',
  slashHeader: 'Insert block',
  slashEmpty: 'No matching blocks',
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
  shortcutHint: "Type '/' for blocks · Paste or drop images · ⌘/Ctrl+S to save",
  specTemplate: '## Background & Goal\n\nDescribe the problem and expected outcome.\n\n## Design & Interaction\n\n- Key flow or interface change\n- Edge cases & constraints\n\n## Acceptance Criteria\n\n- [ ] Core behavior works end-to-end\n- [ ] Existing checks pass\n',
}

const ZH = {
  modeLabel: '编辑模式',
  modeRich: '富文本',
  modeMarkdown: 'Markdown',
  unsaved: '未保存',
  uploadingImage: '正在上传图片…',
  uploadFailed: '图片上传失败',
  uploadUnavailable: '当前环境未启用附件服务，无法上传图片',
  dropImageHint: '释放鼠标将图片插入 Spec',
  cancel: '取消',
  save: '保存',
  saving: '保存中…',
  bodyPlaceholder: "撰写 Spec、粘贴截图，或输入 '/' 插入内容块…",
  sourcePlaceholder: '在此撰写 Markdown Spec…（支持直接粘贴或拖入图片）',
  sourceAria: 'Markdown 源码',
  insertTemplate: '插入 Spec 模板',
  insertImage: '图片',
  imageBar: '图片',
  imageAltPlaceholder: '图片说明（Alt）…',
  imageZoom: '大图预览',
  imageDelete: '移除图片',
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
  tableBar: '表格',
  tableAddRow: '+ 行',
  tableAddCol: '+ 列',
  tableDelRow: '− 行',
  tableDelCol: '− 列',
  tableDel: '删除表格',
  calloutBar: '提示框类型',
  calloutNote: '说明',
  calloutTip: '建议',
  calloutWarning: '警告',
  calloutImportant: '重要',
  calloutCaution: '注意',
  shortcutHint: "输入 '/' 插入块 · 直接粘贴或拖入图片 · ⌘/Ctrl+S 保存",
  specTemplate: '## 背景与目标\n\n说明要解决的问题和预期效果。\n\n## 交互与方案\n\n- 核心流程与界面变更\n- 边界情况与约束\n\n## 验收标准\n\n- [ ] 主流程可完整走通\n- [ ] 现有校验与测试通过\n',
}

const CALLOUT_TONES = [
  { value: 'note', key: 'calloutNote' },
  { value: 'tip', key: 'calloutTip' },
  { value: 'warning', key: 'calloutWarning' },
  { value: 'important', key: 'calloutImportant' },
  { value: 'caution', key: 'calloutCaution' },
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

function isImeComposing(event) {
  return Boolean(event?.isComposing || event?.nativeEvent?.isComposing || event?.keyCode === 229)
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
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
  const props = { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (kind === 'plus') return h('svg', props, h('path', { d: 'M8 3.2v9.6M3.2 8h9.6' }))
  if (kind === 'grip') {
    return h('svg', { ...props, stroke: 'none', fill: 'currentColor' },
      h('circle', { cx: 5.5, cy: 4, r: 1.15 }), h('circle', { cx: 10.5, cy: 4, r: 1.15 }),
      h('circle', { cx: 5.5, cy: 8, r: 1.15 }), h('circle', { cx: 10.5, cy: 8, r: 1.15 }),
      h('circle', { cx: 5.5, cy: 12, r: 1.15 }), h('circle', { cx: 10.5, cy: 12, r: 1.15 }))
  }
  if (kind === 'link') return h('svg', props, h('path', { d: 'M6.8 9.2l2.4-2.4M5.3 7.3L3.9 8.7a2.4 2.4 0 1 0 3.4 3.4l1.4-1.4M10.7 8.7l1.4-1.4a2.4 2.4 0 1 0-3.4-3.4L7.3 5.3' }))
  if (kind === 'highlight') return h('svg', props, h('path', { d: 'M3 13h10M5.2 10.2l5.2-5.2a1.4 1.4 0 0 1 2 2l-5.2 5.2-2.6.6.6-2.6z' }))
  if (kind === 'image') return h('svg', props, h('rect', { x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }), h('circle', { cx: 5.6, cy: 6.2, r: 1.1 }), h('path', { d: 'M2.5 11.4l3.1-3 2.4 2.2 2.2-2.2 3.3 3' }))
  if (kind === 'checklist') return h('svg', props, h('rect', { x: 2.2, y: 2.8, width: 4.4, height: 4.4, rx: 1 }), h('path', { d: 'M3.3 5l.9.9 1.6-1.7M8.8 5h5M2.2 11h4.4M8.8 11h5' }))
  if (kind === 'table') return h('svg', props, h('rect', { x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.5 }), h('path', { d: 'M2 6.5h12M6.5 6.5v6.7M10.5 6.5v6.7' }))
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
  const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc')
  const match = /(?:^|\s)\/([^\s/]{0,24})$/.exec(textBefore)
  if (!match) return null
  const query = match[1] ?? ''
  const from = selection.from - query.length - 1
  return { from, to: selection.from, query }
}

function buildSlashItems(t, canUploadImage) {
  const items = [
    { id: 'text', badge: 'T', title: t('blkText'), desc: t('blkTextDesc'), keywords: 'text paragraph 正文 段落' },
    { id: 'h1', badge: 'H1', title: t('blkH1'), desc: t('blkH1Desc'), keywords: 'h1 heading title 标题 一级' },
    { id: 'h2', badge: 'H2', title: t('blkH2'), desc: t('blkH2Desc'), keywords: 'h2 heading section 标题 二级' },
    { id: 'h3', badge: 'H3', title: t('blkH3'), desc: t('blkH3Desc'), keywords: 'h3 heading subsection 标题 三级' },
    { id: 'task', badge: '☑', title: t('blkTask'), desc: t('blkTaskDesc'), keywords: 'todo task checklist acceptance 待办 清单 验收' },
    { id: 'bullet', badge: '•', title: t('blkBullet'), desc: t('blkBulletDesc'), keywords: 'bullet ul list 无序 列表' },
    { id: 'ordered', badge: '1.', title: t('blkOrdered'), desc: t('blkOrderedDesc'), keywords: 'ordered ol number list 有序 列表' },
    ...(canUploadImage ? [{ id: 'image', badge: 'IMG', title: t('blkImage'), desc: t('blkImageDesc'), keywords: 'image img photo screenshot upload 图片 截图 上传' }] : []),
    { id: 'callout', badge: '!', title: t('blkCallout'), desc: t('blkCalloutDesc'), keywords: 'callout alert tip note warning 提示框 约束' },
    { id: 'quote', badge: '“', title: t('blkQuote'), desc: t('blkQuoteDesc'), keywords: 'quote blockquote 引用' },
    { id: 'code', badge: '</>', title: t('blkCode'), desc: t('blkCodeDesc'), keywords: 'code snippet fence 代码' },
    { id: 'table', badge: '⊞', title: t('blkTable'), desc: t('blkTableDesc'), keywords: 'table grid 表格' },
    { id: 'hr', badge: '—', title: t('blkHr'), desc: t('blkHrDesc'), keywords: 'divider hr line 分割线' },
  ]
  return items
}

function runBlockInsert(editor, itemId, range, onPickImage) {
  let chain = editor.chain().focus()
  if (range) chain = chain.deleteRange(range)
  if (itemId === 'image') {
    chain.run()
    onPickImage?.()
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

export function createSpecEditorViews(ctx) {
  const regEn = ctx.locale.register(NS_EDITOR, 'en', EN)
  const regZh = ctx.locale.register(NS_EDITOR, 'zh', ZH)
  const t = ctx.locale.bind(NS_EDITOR)
  const useLocale = () => React.useSyncExternalStore(
    cb => ctx.locale.subscribe(cb),
    () => ctx.locale.getSnapshot().revision,
    () => ctx.locale.getSnapshot().revision,
  )

  function SpecEditor({
    initialMarkdown = '',
    busy = false,
    canUploadImage = false,
    onUploadImage = null,
    onPreviewImage = null,
    onSave = null,
    onCancel = null,
    onDirtyChange = null,
    onToast = null,
    autoFocus = true,
  }) {
    useLocale()
    const tabId = React.useId()
    const [mode, setMode] = React.useState('rich')
    const [markdownBody, setMarkdownBody] = React.useState(initialMarkdown)
    const [editor, setEditor] = React.useState(null)
    const [, setTick] = React.useState(0)
    const [uploadingCount, setUploadingCount] = React.useState(0)
    const [dragOver, setDragOver] = React.useState(false)
    const [slashState, setSlashState] = React.useState(null)
    const [slashIdx, setSlashIdx] = React.useState(0)
    const [bubbleState, setBubbleState] = React.useState(null)
    const [linkEdit, setLinkEdit] = React.useState(null)
    const [blockMenu, setBlockMenu] = React.useState(null)
    const [hoveredBlock, setHoveredBlock] = React.useState(null)
    const [dragState, setDragState] = React.useState(null)
    const [toolbarBlockMenuOpen, setToolbarBlockMenuOpen] = React.useState(false)
    const [bubbleBlockMenuOpen, setBubbleBlockMenuOpen] = React.useState(false)
    const [langMenuOpen, setLangMenuOpen] = React.useState(false)

    const mountRef = React.useRef(null)
    const canvasRef = React.useRef(null)
    const sourceRef = React.useRef(null)
    const fileInputRef = React.useRef(null)
    const linkInputRef = React.useRef(null)
    const slashListRef = React.useRef(null)
    const editorRef = React.useRef(null)
    const markdownRef = React.useRef(initialMarkdown)
    const modeRef = React.useRef('rich')
    const slashStateRef = React.useRef(null)
    const slashIdxRef = React.useRef(0)
    const filteredSlashRef = React.useRef([])
    const busyRef = React.useRef(busy)
    const onSaveRef = React.useRef(onSave)
    const onUploadRef = React.useRef(onUploadImage)
    const onPreviewRef = React.useRef(onPreviewImage)
    const onToastRef = React.useRef(onToast)
    const canUploadRef = React.useRef(canUploadImage)
    const dragDepthRef = React.useRef(0)

    modeRef.current = mode
    slashStateRef.current = slashState
    slashIdxRef.current = slashIdx
    busyRef.current = busy
    onSaveRef.current = onSave
    onUploadRef.current = onUploadImage
    onPreviewRef.current = onPreviewImage
    onToastRef.current = onToast
    canUploadRef.current = canUploadImage

    const resolveImageUrl = React.useCallback(raw => String(raw ?? '').trim(), [])

    const baselineMarkdown = React.useMemo(() => {
      const parsed = markdownToProseMirrorDoc(initialMarkdown, { resolveImageUrl })
      return proseMirrorDocToMarkdown(parsed)
    }, [initialMarkdown, resolveImageUrl])

    const isDirty = mode === 'rich'
      ? markdownBody !== baselineMarkdown && markdownBody !== initialMarkdown
      : markdownBody !== initialMarkdown

    React.useEffect(() => {
      onDirtyChange?.(isDirty)
    }, [isDirty, onDirtyChange])

    React.useEffect(() => () => { onDirtyChange?.(false) }, [onDirtyChange])

    const allSlashItems = React.useMemo(() => buildSlashItems(t, canUploadImage), [t, canUploadImage])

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

    const triggerPickImage = React.useCallback(() => {
      if (busyRef.current) return
      if (!canUploadRef.current || typeof onUploadRef.current !== 'function') {
        onToastRef.current?.(t('uploadUnavailable'), 'error')
        return
      }
      fileInputRef.current?.click()
    }, [t])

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
        const md = proseMirrorDocToMarkdown(ed.getJSON())
        markdownRef.current = md
        setMarkdownBody(md)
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
        markdownRef.current = next
        setMarkdownBody(next)
        const nextPos = start + lead.length + snippet.length + trail.length
        requestAnimationFrame(() => {
          el.focus()
          el.setSelectionRange(nextPos, nextPos)
        })
      } else {
        const next = cur ? `${cur}\n\n${snippet}` : snippet
        markdownRef.current = next
        setMarkdownBody(next)
      }
    }, [])

    const uploadFiles = React.useCallback(async (files, dropPos = null) => {
      if (!files || files.length === 0 || busyRef.current) return
      if (!canUploadRef.current || typeof onUploadRef.current !== 'function') {
        onToastRef.current?.(t('uploadUnavailable'), 'error')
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
            onToastRef.current?.(`${t('uploadFailed')}: ${err?.message || String(err)}`, 'error')
          }
        }
        if (uploaded.length > 0) insertUploadedAssets(uploaded, dropPos)
      } finally {
        setUploadingCount(c => Math.max(0, c - files.length))
      }
    }, [insertUploadedAssets, t])

    const executeSlashCommand = React.useCallback(item => {
      const ed = editorRef.current
      const st = slashStateRef.current
      if (!ed || !st || !item) return
      runBlockInsert(ed, item.id, { from: st.from, to: st.to }, triggerPickImage)
      setSlashState(null)
    }, [triggerPickImage])

    const triggerSave = React.useCallback(() => {
      if (busyRef.current) return
      const ed = editorRef.current
      const latest = modeRef.current === 'rich' && ed && !ed.isDestroyed
        ? proseMirrorDocToMarkdown(ed.getJSON())
        : markdownRef.current
      markdownRef.current = latest
      setMarkdownBody(latest)
      void onSaveRef.current?.(latest)
    }, [])

    React.useEffect(() => {
      const mountEl = mountRef.current
      if (!mountEl) return undefined
      const initialDoc = markdownToProseMirrorDoc(initialMarkdown, { resolveImageUrl })
      const ed = new Editor({
        element: mountEl,
        editable: !busy,
        extensions: [
          StarterKit.configure({
            heading: { levels: [1, 2, 3, 4] },
            dropcursor: { color: 'var(--dsw-alias-state-business-primary)', width: 2 },
            link: {
              openOnClick: false,
              autolink: true,
              HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer nofollow' },
            },
          }),
          Placeholder.configure({ placeholder: t('bodyPlaceholder') }),
          TaskList,
          TaskItem.configure({ nested: true }),
          Table.configure({ resizable: false }),
          TableRow,
          TableHeader,
          TableCell,
          Highlight,
          SpecCallout,
          SpecImage.configure({ inline: false, allowBase64: false }),
        ],
        content: initialDoc,
        editorProps: {
          handleKeyDown(view, event) {
            if (isImeComposing(event)) return false
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
              event.preventDefault()
              triggerSave()
              return true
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
                  const pick = list[slashIdxRef.current] ?? list[0]
                  if (pick) executeSlashCommand(pick)
                  return true
                }
              }
              if (event.key === 'Escape') {
                event.preventDefault()
                setSlashState(null)
                return true
              }
            }
            void view
            return false
          },
          handlePaste(_view, event) {
            const imgs = extractImageFiles(event.clipboardData)
            if (imgs.length === 0) return false
            event.preventDefault()
            void uploadFiles(imgs)
            return true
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
          const md = proseMirrorDocToMarkdown(cur.getJSON())
          markdownRef.current = md
          setMarkdownBody(md)
          setTick(n => n + 1)
          const hit = getSlashMatch(cur)
          if (hit) {
            try {
              const coords = cur.view.coordsAtPos(cur.state.selection.from)
              const left = clamp(coords.left, 12, Math.max(12, window.innerWidth - 310))
              const top = coords.bottom + 8 + 310 > window.innerHeight
                ? Math.max(12, coords.top - 318)
                : coords.bottom + 8
              setSlashState({ ...hit, left, top })
              setSlashIdx(0)
            } catch {
              setSlashState(null)
            }
          } else {
            setSlashState(null)
          }
        },
        onSelectionUpdate({ editor: cur }) {
          setTick(n => n + 1)
          const hit = getSlashMatch(cur)
          if (!hit) setSlashState(null)
          const { selection } = cur.state
          if (selection.empty || cur.isActive('codeBlock') || cur.isActive('image')) {
            setBubbleState(null)
            setLinkEdit(null)
            setBubbleBlockMenuOpen(false)
            return
          }
          try {
            const fromCoords = cur.view.coordsAtPos(selection.from)
            const toCoords = cur.view.coordsAtPos(selection.to)
            const midX = (fromCoords.left + toCoords.right) / 2
            const topY = Math.min(fromCoords.top, toCoords.top) - 46
            setBubbleState({
              left: clamp(midX, 150, Math.max(150, window.innerWidth - 150)),
              top: topY < 10 ? Math.max(fromCoords.bottom, toCoords.bottom) + 8 : topY,
            })
          } catch {
            setBubbleState(null)
          }
        },
      })

      editorRef.current = ed
      setEditor(ed)
      if (autoFocus) requestAnimationFrame(() => { if (!ed.isDestroyed) ed.commands.focus('end') })
      return () => {
        editorRef.current = null
        setEditor(null)
        ed.destroy()
      }
    }, [initialMarkdown, resolveImageUrl, executeSlashCommand, triggerSave, uploadFiles, t, autoFocus])

    React.useEffect(() => {
      if (editor && !editor.isDestroyed) editor.setEditable(!busy)
    }, [editor, busy])

    React.useEffect(() => {
      if (!slashListRef.current || !slashState) return
      const active = slashListRef.current.querySelector(`[data-slash-idx="${slashIdx}"]`)
      active?.scrollIntoView?.({ block: 'nearest' })
    }, [slashIdx, slashState])

    React.useEffect(() => {
      if (linkEdit) requestAnimationFrame(() => linkInputRef.current?.focus())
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

    React.useEffect(() => {
      const onKey = ev => {
        if (isImeComposing(ev)) return
        if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 's') {
          ev.preventDefault()
          triggerSave()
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
      if (nextMode === 'markdown') {
        if (editor && !editor.isDestroyed) {
          const md = proseMirrorDocToMarkdown(editor.getJSON())
          markdownRef.current = md
          setMarkdownBody(md)
        }
        setMode('markdown')
        requestAnimationFrame(() => sourceRef.current?.focus())
      } else {
        setMode('rich')
        if (editor && !editor.isDestroyed) {
          const parsed = markdownToProseMirrorDoc(markdownRef.current, { resolveImageUrl })
          editor.commands.setContent(parsed, { emitUpdate: false })
          const roundTrip = proseMirrorDocToMarkdown(editor.getJSON())
          markdownRef.current = roundTrip
          setMarkdownBody(roundTrip)
          requestAnimationFrame(() => { if (!editor.isDestroyed) editor.commands.focus() })
        }
      }
    }

    const insertTemplate = () => {
      const tpl = t('specTemplate')
      if (mode === 'rich' && editor && !editor.isDestroyed) {
        const parsed = markdownToProseMirrorDoc(tpl, { resolveImageUrl })
        editor.commands.setContent(parsed, { emitUpdate: true })
        editor.commands.focus('start')
      } else {
        markdownRef.current = tpl
        setMarkdownBody(tpl)
        sourceRef.current?.focus()
      }
    }

    const resolveBlockFromClientY = clientY => {
      const pmEl = mountRef.current?.querySelector('.ProseMirror')
      const canvasEl = canvasRef.current
      if (!pmEl || !canvasEl) return null
      const children = Array.from(pmEl.children)
      if (children.length === 0) return null
      const canvasRect = canvasEl.getBoundingClientRect()
      let chosenIdx = -1
      let chosenRect = null
      for (let i = 0; i < children.length; i += 1) {
        const rect = children[i].getBoundingClientRect()
        if (clientY >= rect.top - 8 && clientY <= rect.bottom + 8) {
          chosenIdx = i
          chosenRect = rect
          break
        }
      }
      if (chosenIdx < 0 || !chosenRect) return null
      return { index: chosenIdx, top: Math.max(0, chosenRect.top - canvasRect.top + 2) }
    }

    const handleCanvasPointerMove = ev => {
      if (dragState || blockMenu || mode !== 'rich') return
      const hit = resolveBlockFromClientY(ev.clientY)
      if (hit) {
        setHoveredBlock(prev => (prev && prev.index === hit.index && Math.abs(prev.top - hit.top) < 2 ? prev : hit))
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
        const top = clamp(upEv.clientY + 6, 12, Math.max(12, window.innerHeight - 350))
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

    const openLinkEditor = () => {
      if (!editor) return
      const currentHref = editor.getAttributes('link')?.href || ''
      setLinkEdit({ value: currentHref, hasLink: Boolean(currentHref) })
    }

    const commitLink = () => {
      if (!editor || !linkEdit) return
      const raw = linkEdit.value.trim()
      if (!raw) {
        editor.chain().focus().extendMarkRange('link').unsetLink().run()
      } else if (!/^(?:javascript|vbscript|data):/i.test(raw)) {
        editor.chain().focus().extendMarkRange('link').setLink({ href: raw }).run()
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

    const inCodeBlock = mode === 'rich' && Boolean(editor?.isActive('codeBlock'))
    const inTable = mode === 'rich' && Boolean(editor?.isActive('table'))
    const inCallout = mode === 'rich' && Boolean(editor?.isActive('callout'))
    const inImage = mode === 'rich' && Boolean(editor?.isActive('image'))
    const codeLang = inCodeBlock ? (editor.getAttributes('codeBlock')?.language || '') : ''
    const calloutKind = inCallout ? (editor.getAttributes('callout')?.kind || 'note') : 'note'
    const imageAttrs = inImage ? (editor.getAttributes('image') || {}) : null
    const codeLangLabel = CODE_LANGUAGES.find(item => item.value === codeLang)?.label || t('langPlain')
    const isEmptySpec = !markdownBody.trim()

    return h('div', {
      className: `tbe-shell${dragOver ? ' is-drop-over' : ''}`,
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
      h('div', { className: 'tbe-bar-left' },
        mode === 'rich' && editor ? h(React.Fragment, null,
          h(Menu, {
            open: toolbarBlockMenuOpen,
            onClose: () => setToolbarBlockMenuOpen(false),
            portal: true,
            dense: true,
            anchor: h('button', {
              type: 'button',
              className: 'tbe-tool-btn',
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
          h('button', {
            type: 'button',
            className: `tbe-tool-btn${editor.isActive('bold') ? ' is-active' : ''}`,
            disabled: busy,
            title: t('bold'), 'aria-label': t('bold'), 'aria-pressed': editor.isActive('bold'),
            onMouseDown: e => e.preventDefault(),
            onClick: () => editor.chain().focus().toggleBold().run(),
          }, h('strong', null, 'B')),
          h('button', {
            type: 'button',
            className: `tbe-tool-btn${editor.isActive('italic') ? ' is-active' : ''}`,
            disabled: busy,
            title: t('italic'), 'aria-label': t('italic'), 'aria-pressed': editor.isActive('italic'),
            onMouseDown: e => e.preventDefault(),
            onClick: () => editor.chain().focus().toggleItalic().run(),
          }, h('em', null, 'I')),
          h('button', {
            type: 'button',
            className: `tbe-tool-btn${editor.isActive('code') ? ' is-active' : ''}`,
            disabled: busy,
            title: t('inlineCode'), 'aria-label': t('inlineCode'), 'aria-pressed': editor.isActive('code'),
            onMouseDown: e => e.preventDefault(),
            onClick: () => editor.chain().focus().toggleCode().run(),
          }, '</>'),
          h('span', { className: 'tbe-tool-sep', 'aria-hidden': true }),
          h('button', {
            type: 'button',
            className: `tbe-tool-btn${editor.isActive('taskList') ? ' is-active' : ''}`,
            disabled: busy,
            title: t('blkTask'), 'aria-label': t('blkTask'), 'aria-pressed': editor.isActive('taskList'),
            onMouseDown: e => e.preventDefault(),
            onClick: () => editor.chain().focus().toggleTaskList().run(),
          }, h(IconGlyph, { kind: 'checklist', size: 14 })),
          h('button', {
            type: 'button',
            className: `tbe-tool-btn${editor.isActive('table') ? ' is-active' : ''}`,
            disabled: busy,
            title: t('blkTable'), 'aria-label': t('blkTable'),
            onMouseDown: e => e.preventDefault(),
            onClick: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
          }, h(IconGlyph, { kind: 'table', size: 14 }))) : null,
        canUploadImage ? h('button', {
          type: 'button',
          className: 'tbe-tool-btn',
          disabled: busy || uploadingCount > 0,
          title: t('insertImage'),
          'aria-label': t('insertImage'),
          onMouseDown: e => e.preventDefault(),
          onClick: triggerPickImage,
        }, h(IconGlyph, { kind: 'image', size: 14 }), h('span', null, t('insertImage'))) : null,
        isEmptySpec ? h('button', {
          type: 'button',
          className: 'tbe-template-btn',
          disabled: busy,
          onMouseDown: e => e.preventDefault(),
          onClick: insertTemplate,
        }, t('insertTemplate')) : null),

      h('div', { className: 'tbe-bar-right' },
        uploadingCount > 0 ? h('span', { className: 'tbe-uploading', role: 'status' }, t('uploadingImage')) : null,
        isDirty ? h('span', { className: 'tbe-dirty-dot' }, t('unsaved')) : null,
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
        onCancel ? h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onCancel }, t('cancel')) : null,
        h(Button, {
          size: 'sm',
          variant: 'primary',
          disabled: busy || uploadingCount > 0,
          icon: h(IconCheckOutlineRegular, { size: 13 }),
          onClick: triggerSave,
        }, busy ? t('saving') : t('save')))),

    inCodeBlock ? h('div', { className: 'tbe-ctx-bar' },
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

    inTable ? h('div', { className: 'tbe-ctx-bar' },
      h('span', null, t('tableBar')),
      h('div', { className: 'tbe-ctx-btns' },
        h('button', { type: 'button', className: 'tbe-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().addRowAfter().run() }, t('tableAddRow')),
        h('button', { type: 'button', className: 'tbe-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().addColumnAfter().run() }, t('tableAddCol')),
        h('button', { type: 'button', className: 'tbe-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().deleteRow().run() }, t('tableDelRow')),
        h('button', { type: 'button', className: 'tbe-ctx-chip', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().deleteColumn().run() }, t('tableDelCol')),
        h('button', { type: 'button', className: 'tbe-ctx-chip is-danger', onMouseDown: e => e.preventDefault(), onClick: () => editor?.chain().focus().deleteTable().run() }, t('tableDel')))) : null,

    inCallout ? h('div', { className: 'tbe-ctx-bar' },
      h('span', null, t('calloutBar')),
      h('div', { className: 'tbe-ctx-btns' },
        CALLOUT_TONES.map(tone => h('button', {
          key: tone.value,
          type: 'button',
          className: `tbe-ctx-chip${calloutKind === tone.value ? ' is-active' : ''}`,
          'aria-pressed': calloutKind === tone.value,
          onMouseDown: e => e.preventDefault(),
          onClick: () => editor?.chain().focus().updateAttributes('callout', { kind: tone.value }).run(),
        }, t(tone.key))))) : null,

    inImage && imageAttrs ? h('div', { className: 'tbe-ctx-bar' },
      h('span', null, t('imageBar')),
      h('div', { className: 'tbe-ctx-btns' },
        h('input', {
          type: 'text',
          className: 'tbe-alt-in',
          value: imageAttrs.alt || '',
          placeholder: t('imageAltPlaceholder'),
          'aria-label': t('imageAltPlaceholder'),
          onChange: e => editor?.commands.updateAttributes('image', { alt: e.target.value }),
        }),
        onPreviewImage && imageAttrs.src ? h('button', {
          type: 'button',
          className: 'tbe-ctx-chip',
          onMouseDown: e => e.preventDefault(),
          onClick: () => onPreviewImage({ src: imageAttrs.src, alt: imageAttrs.alt || '' }),
        }, h(IconGlyph, { kind: 'zoom', size: 12 }), t('imageZoom')) : null,
        h('button', {
          type: 'button',
          className: 'tbe-ctx-chip is-danger',
          onMouseDown: e => e.preventDefault(),
          onClick: () => editor?.chain().focus().deleteSelection().run(),
        }, t('imageDelete')))) : null,

    h('div', { className: `tbe-body${mode === 'markdown' ? ' is-source' : ''}` },
      h('div', {
        id: `${tabId}-rich-panel`,
        role: 'tabpanel',
        'aria-labelledby': `${tabId}-rich`,
        style: mode === 'rich' ? undefined : { display: 'none' },
        ref: canvasRef,
        className: `tbe-canvas${dragState ? ' is-dragging' : ''}`,
        onPointerMove: handleCanvasPointerMove,
        onPointerLeave: () => { if (!dragState && !blockMenu) setHoveredBlock(null) },
      },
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
      h('div', { ref: mountRef, className: 'tbe-pm' })),

      mode === 'markdown' ? h('div', {
        id: `${tabId}-md-panel`,
        role: 'tabpanel',
        'aria-labelledby': `${tabId}-md`,
      },
      h('textarea', {
        ref: sourceRef,
        className: 'tbe-source-ta',
        value: markdownBody,
        readOnly: busy,
        placeholder: t('sourcePlaceholder'),
        'aria-label': t('sourceAria'),
        onChange: e => {
          const v = e.target.value
          markdownRef.current = v
          setMarkdownBody(v)
        },
        onPaste: e => {
          const imgs = extractImageFiles(e.clipboardData)
          if (imgs.length > 0) {
            e.preventDefault()
            void uploadFiles(imgs)
          }
        },
        onKeyDown: e => {
          if (isImeComposing(e)) return
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
            e.preventDefault()
            triggerSave()
          }
        },
      })) : null,

      dragOver ? h('div', { className: 'tbe-drop-overlay', 'aria-live': 'polite' }, t('dropImageHint')) : null),

    h('div', { className: 'tbe-foot' },
      h('span', null, t('shortcutHint'))),

    bubbleState && mode === 'rich' && editor ? h('div', {
      className: 'tbe-bubble',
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
        }, h('strong', null, 'B')),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('italic') ? ' is-active' : ''}`,
          title: t('italic'), 'aria-label': t('italic'), 'aria-pressed': editor.isActive('italic'),
          onClick: () => editor.chain().focus().toggleItalic().run(),
        }, h('em', null, 'I')),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('strike') ? ' is-active' : ''}`,
          title: t('strike'), 'aria-label': t('strike'), 'aria-pressed': editor.isActive('strike'),
          onClick: () => editor.chain().focus().toggleStrike().run(),
        }, h('s', null, 'S')),
        h('button', {
          type: 'button',
          className: `tbe-bubble-btn${editor.isActive('code') ? ' is-active' : ''}`,
          title: t('inlineCode'), 'aria-label': t('inlineCode'), 'aria-pressed': editor.isActive('code'),
          onClick: () => editor.chain().focus().toggleCode().run(),
        }, '</>'),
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
        }, h(IconGlyph, { kind: 'link', size: 13 })))) : null,

    slashState && mode === 'rich' ? h('div', {
      className: 'tbe-slash',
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
        : filteredSlash.map((item, idx) => h('button', {
          key: item.id,
          type: 'button',
          role: 'option',
          'data-slash-idx': idx,
          'aria-selected': idx === slashIdx,
          className: `tbe-slash-item${idx === slashIdx ? ' is-active' : ''}`,
          onMouseEnter: () => setSlashIdx(idx),
          onClick: () => executeSlashCommand(item),
        },
        h('span', { className: 'tbe-slash-badge', 'aria-hidden': true }, item.badge),
        h('span', { className: 'tbe-slash-meta' },
          h('span', { className: 'tbe-slash-title' }, item.title),
          h('span', { className: 'tbe-slash-desc' }, item.desc)))))) : null,

    blockMenu && mode === 'rich' ? h('div', {
      className: 'tbe-block-menu',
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
