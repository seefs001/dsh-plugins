import { registerBoardContext } from './board/client.context.js'
import { registerBoardCardsAndLaunch } from './board/client.cards-and-launch.js'
import { registerBoardTaskComposer } from './board/client.task-composer.js'
import { registerBoardCrudModals } from './board/client.crud-modals.js'
import { registerBoardPickers } from './board/client.pickers.js'
import { registerBoardOverlays } from './board/client.overlays.js'
import { registerTaskDetailsBody } from './board/client.details-body.js'
import { registerDetailDrawer } from './board/client.detail-drawer.js'
import { registerDetailSpecView } from './board/client.detail-spec-view.js'
import { registerTriageFocusView } from './board/client.triage-focus-view.js'
import { registerBoardPage } from './board/client.board-page.js'

const DEFAULT_KICKOFF_TEMPLATES = {
  zh: [
    '请处理任务看板中的任务 [{{id}}] {{title}}。',
    '{{#description}}',
    '',
    '任务详情：',
    '{{description}}',
    '{{/description}}{{#subtasks}}',
    '',
    '子任务：',
    '{{subtasks}}',
    '{{/subtasks}}{{#links}}',
    '',
    '关联文档与作品：',
    '{{links}}',
    '{{/links}}',
    '',
    '阶段推进、子任务完成时请同步 `~/.dsh/fs/board/tasks/{{id}}.md`；仅在任务未完成且被我的回答、方案拍板或前置授权阻塞时移至 Needs Me；主交付与检查全部完成后直接移至 Review（末尾例行询问 diff 验收、提交、重启或可选后续不算阻塞）。',
  ].join('\n'),
  en: [
    'Work on board task [{{id}}] {{title}}.',
    '{{#description}}',
    '',
    'Task details:',
    '{{description}}',
    '{{/description}}{{#subtasks}}',
    '',
    'Subtasks:',
    '{{subtasks}}',
    '{{/subtasks}}{{#links}}',
    '',
    'Linked resources:',
    '{{links}}',
    '{{/links}}',
    '',
    'Keep `~/.dsh/fs/board/tasks/{{id}}.md` in sync as milestones complete; move to Needs Me only when work is incomplete or blocked on my answer, decision, or approval to proceed; move to Review once the requested deliverable and checks are complete (routine post-delivery sign-offs such as diff review, commit/push, restart, or optional follow-ups still belong in Review).',
  ].join('\n'),
}

function replaceKickoffVars(text, values) {
  return text.replace(/\{\{([a-z_]+)\}\}/g, (full, key) => (Object.hasOwn(values, key) ? values[key] : full))
}

function renderKickoffTemplate(template, values) {
  const renderSegment = input => {
    let out = ''
    let cursor = 0
    const sectionRe = /\{\{#([a-z_]+)\}\}/g
    while (cursor < input.length) {
      sectionRe.lastIndex = cursor
      const match = sectionRe.exec(input)
      if (!match) {
        out += replaceKickoffVars(input.slice(cursor), values)
        break
      }
      const key = match[1]
      if (!Object.hasOwn(values, key)) {
        out += replaceKickoffVars(input.slice(cursor, match.index + match[0].length), values)
        cursor = match.index + match[0].length
        continue
      }
      const closeTag = `{{/${key}}}`
      const closeIdx = input.indexOf(closeTag, match.index + match[0].length)
      if (closeIdx < 0) {
        out += replaceKickoffVars(input.slice(cursor, match.index + match[0].length), values)
        cursor = match.index + match[0].length
        continue
      }
      out += replaceKickoffVars(input.slice(cursor, match.index), values)
      const inner = input.slice(match.index + match[0].length, closeIdx)
      if (values[key]) out += renderSegment(inner)
      cursor = closeIdx + closeTag.length
    }
    return out
  }
  return renderSegment(String(template ?? '')).replace(/\n{3,}/g, '\n\n').trim()
}

export function createBoardPage(api) {
  const tb = {
    api,
    DEFAULT_KICKOFF_TEMPLATES,
    replaceKickoffVars,
    renderKickoffTemplate,
  }
  registerBoardContext(tb)
  registerBoardCardsAndLaunch(tb)
  registerBoardTaskComposer(tb)
  registerBoardCrudModals(tb)
  registerBoardPickers(tb)
  registerBoardOverlays(tb)
  registerTaskDetailsBody(tb)
  registerDetailDrawer(tb)
  registerDetailSpecView(tb)
  registerTriageFocusView(tb)
  registerBoardPage(tb)
  return {
    BoardPage: tb.BoardPage,
    EmbeddedConversation: tb.EmbeddedConversation,
    TaskActionModal: tb.TaskActionModal,
    TaskGenerateModal: tb.TaskGenerateModal,
    TaskPeekModal: tb.TaskPeekModal,
    OverlayModal: tb.OverlayModal,
    SettingsSection: tb.SettingsSection,
    dispose() {
      tb.specEditorViews?.dispose?.()
      tb.specEditorViews = null
      tb.specEditorPromise = null
      tb.routinesChunk.reset()
      tb.manageChunk.reset()
      tb.disposeEn?.()
      tb.disposeZh?.()
    },
  }
}
