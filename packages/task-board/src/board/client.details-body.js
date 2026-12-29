import {
  Button,
  IconBranchOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronRightOutlineRegular,
  IconCloseOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconLinkOutlineRegular,
  IconPlusOutlineRegular,
  ShortcutKeys,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { React, copyToClipboard, h } from './client.constants.js'
import { StageIcon } from './client.helpers.js'
import { useTaskDetailsState } from './client.details-state.js'
import { useTaskDetailsActions } from './client.details-actions.js'
import { renderDetailsPrimarySections } from './client.details-primary.js'
import { renderDetailsSecondarySections } from './client.details-secondary.js'

export function registerTaskDetailsBody(tb) {
  function TaskDetailsBody(props) {
    const detailState = useTaskDetailsState(props, tb)

    const detailActions = useTaskDetailsActions(detailState, tb)

    const detailPrimary = renderDetailsPrimarySections(detailState, detailActions, tb)

    const detailSecondary = renderDetailsSecondarySections(detailState, detailActions, detailPrimary, tb)

    const { t, tf } = tb

    const {
      activeHeadingIdx, activePatchTarget, activeSpecMd, className, compactMoreOpen,
      currentStage, detailKit, editorApiRef, handleAttachSmartPaste, handleSmartPasteGithub,
      identifier, isNarrowSpec, isSpecLayout, onCopyId, onOpenPatch, onQuickSnapshotPatch,
      onRunPrimary, primaryAction, primaryActionLabel, primaryBusy, project, railOpen,
      scrollContainerRef, setActiveHeadingIdx, setCompactMoreOpen, setSmartPasteItem,
      showToast, smartPasteBusy, smartPasteItem, snapshotPatchBusy, specBodyRef, specSecRef,
      specTelemetry, task, title, titleInputRef, titleSentinelRef, wideContainerOk,
    } = detailState

    const { orderedSessionIds } = detailActions

    const {
      bannersNode, chatsNode, compactPropStripNode, railInspectorNode, specNode, titleNode,
    } = detailPrimary

    const {
      emptyGhostBarNode, evidencesNode, linksNode, modalsNode, notesNode, subtasksNode,
      taskVisualsRailNode,
    } = detailSecondary

    const docHeadings = React.useMemo(() => {
      if (Array.isArray(specTelemetry?.headings) && specTelemetry.headings.length > 0) {
        return specTelemetry.headings
      }
      if (typeof detailKit?.extractMarkdownHeadings === 'function') {
        return detailKit.extractMarkdownHeadings(activeSpecMd)
      }
      return []
    }, [specTelemetry, detailKit, activeSpecMd])

    const handleJumpHeading = React.useCallback(idx => {
      setActiveHeadingIdx(idx)
      if (editorApiRef.current?.scrollToHeading) {
        editorApiRef.current.scrollToHeading(idx)
        return
      }
      const hs = specSecRef.current?.querySelectorAll?.('h1,h2,h3')
      if (hs && hs[idx]) hs[idx].scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    }, [])

    const handleDetailPaste = React.useCallback(e => {
      const target = e.target
      if (target?.closest?.('pre, code, .ProseMirror, .tbe-source-ta')) return
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName) && target !== titleInputRef.current) return
      const plain = e.clipboardData?.getData?.('text/plain') || ''
      if (plain) handleSmartPasteGithub(plain)
    }, [handleSmartPasteGithub])

    const stickyBarNode = detailKit?.StickyMorphHeader ? h(detailKit.StickyMorphHeader, {
      sentinelRef: titleSentinelRef,
      scrollContainerRef,
      stage: currentStage,
      identifier,
      title,
      primaryAction,
      primaryActionLabel,
      primaryBusy,
      onRunPrimary,
      onCopyId: () => {
        if (onCopyId) onCopyId()
        else void copyToClipboard(identifier).then(ok => {
          if (ok) showToast(tf('copiedId', { id: identifier }))
        })
      },
      StageIcon,
      Button,
      ShortcutKeys,
      t,
    }) : null

    const smartPasteNode = detailKit?.SmartPasteBanner && smartPasteItem ? h(detailKit.SmartPasteBanner, {
      item: smartPasteItem,
      busy: smartPasteBusy,
      onAttach: item => void handleAttachSmartPaste(item),
      onDismiss: () => setSmartPasteItem(null),
      t,
      tf,
      Button,
      IconLinkOutlineRegular,
      IconCloseOutlineRegular,
    }) : null

    const patchStripNode = detailKit?.TaskPatchStrip && typeof onOpenPatch === 'function'
      ? h(detailKit.TaskPatchStrip, {
        task,
        identifier,
        projectCwd: project?.cwd || '',
        activePatchTarget,
        snapBusy: snapshotPatchBusy,
        onOpenPatch,
        onQuickSnapshot: onQuickSnapshotPatch,
        t,
        tf,
        IconBranchOutlineRegular,
        IconCompareSplitOutlineRegular,
        IconPlusOutlineRegular,
      })
      : null

    if (isSpecLayout) {
      const showDesktopRail = railOpen && !isNarrowSpec
      return h('div', {
        ref: specBodyRef,
        className: `tbp-spec-body${showDesktopRail ? '' : ' is-rail-closed'}`,
        onPaste: handleDetailPaste,
      },
        h('div', { className: 'tbp-spec-main-wrap' },
          h('div', { ref: scrollContainerRef, className: 'tbp-spec-main' },
            stickyBarNode,
            h('article', { className: 'tbp-spec-paper' },
              bannersNode,
              titleNode,
              !showDesktopRail ? compactPropStripNode : null,
              patchStripNode,
              specNode,
              subtasksNode,
              linksNode,
              evidencesNode,
              notesNode,
              emptyGhostBarNode,
              !showDesktopRail ? h('div', { className: 'tbp-narrow-assoc' },
                h('button', {
                  type: 'button',
                  className: 'tbp-sec-collapse-btn tbp-narrow-assoc-btn',
                  'aria-expanded': compactMoreOpen,
                  onClick: () => setCompactMoreOpen(v => !v),
                },
                h(compactMoreOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 12 }),
                h('span', null, t('compactMoreProps')),
                orderedSessionIds.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, orderedSessionIds.length) : null),
                compactMoreOpen ? h('div', { className: 'tbp-narrow-assoc-body' },
                  chatsNode,
                  taskVisualsRailNode) : null) : null)),
          wideContainerOk && docHeadings.length > 3 && detailKit?.NotionTocOutline
            ? h(detailKit.NotionTocOutline, {
              headings: docHeadings,
              activeIndex: activeHeadingIdx,
              onJump: handleJumpHeading,
              t,
            }) : null),
        showDesktopRail ? h('aside', { className: 'tbp-spec-rail' },
          railInspectorNode,
          chatsNode,
          taskVisualsRailNode) : null,
        smartPasteNode,
        modalsNode)
    }

    return h('div', { ref: scrollContainerRef, className: `${className} is-sticky-host`, onPaste: handleDetailPaste },
      stickyBarNode,
      h('div', { className: 'tbp-drawer-inner' },
        bannersNode,
        titleNode,
        compactPropStripNode,
        patchStripNode,
        specNode,
        subtasksNode,
        linksNode,
        evidencesNode,
        chatsNode,
        notesNode,
        emptyGhostBarNode),
      smartPasteNode,
      modalsNode)
  }
  Object.assign(tb, { TaskDetailsBody })
}
