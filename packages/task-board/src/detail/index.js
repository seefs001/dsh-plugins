import {
  MOD_KEY,
  buildAgentContextMarkdown,
  computeDuePresets,
  computeLineDiffStats,
  extractMarkdownHeadings,
  formatDurationCompact,
  parseQuickCreateInput,
  resolvePrimaryAction,
} from './primary-action.js'
import { TaskCommandPalette } from './command-palette.js'
import { useUndoQueue } from './undo-toast.js'
import { LiveSessionPill } from './live-pill.js'
import { StickyMorphHeader } from './sticky-header.js'
import { NotionTocOutline } from './toc-outline.js'
import { DueDatePopover, SubtaskProgressRing } from './subtask-ring.js'
import { EvidenceLightbox, RichResourcePill, SpecRevisionStrip } from './evidence-gallery.js'
import { SmartPasteBanner, extractGithubUrlFromText } from './smart-paste.js'
import {
  PatchDockPane,
  TaskPatchStrip,
  isBoardPatchSnapshotPath,
  isPatchFilePath,
  parseGithubPrDiffTarget,
  usePatchPreviewBridge,
} from './patch-dock.js'

export function createDetailKit() {
  return {
    MOD_KEY,
    buildAgentContextMarkdown,
    computeDuePresets,
    computeLineDiffStats,
    extractMarkdownHeadings,
    formatDurationCompact,
    parseQuickCreateInput,
    resolvePrimaryAction,
    extractGithubUrlFromText,
    isPatchFilePath,
    isBoardPatchSnapshotPath,
    parseGithubPrDiffTarget,
    usePatchPreviewBridge,
    useUndoQueue,
    TaskCommandPalette,
    LiveSessionPill,
    StickyMorphHeader,
    NotionTocOutline,
    DueDatePopover,
    SubtaskProgressRing,
    EvidenceLightbox,
    RichResourcePill,
    SpecRevisionStrip,
    SmartPasteBanner,
    PatchDockPane,
    TaskPatchStrip,
  }
}
