import React from 'react'
import {
  Button, CodeBlock, PathLabel, Tag,
  IconCopyOutlineRegular, IconWarningTriangleOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { useApp } from './primitives.js'
import { resolveMcpEndpoint } from './utils.js'

const h = React.createElement

export function SetupTab({ data }) {
  const { t, copy } = useApp()
  const mode = data.defaultModeId ?? data.modes[0]?.id ?? '<mode>'
  const sharedPaths = Array.isArray(data.config?.sharedProjectPaths) ? data.config.sharedProjectPaths : []
  const snippetCwd = sharedPaths[0] || '/path/to/project'
  const snippet = `run:\n  target: { daemon: ${data.slug ?? '<daemon>'}, cwd: ${snippetCwd} }\n  agent:\n    provider: dsh\n    model: <provider>/<model>   # optional\n    mode: ${mode}\n  prompt: Describe the task.`
  const toolbarLabels = { copy: t('copy'), copied: t('copied'), wrap: t('wrap'), unwrap: t('unwrap') }
  const mcpUrl = resolveMcpEndpoint(data)
  return h('div', { className: 'ph-stack' },
    h('section', { className: 'ph-box', 'aria-labelledby': 'ph-modes' },
      h('div', { className: 'ph-box-head' },
        h('div', { className: 'ph-box-title' },
          h('h2', { id: 'ph-modes' }, t('modes')),
          h(Tag, { tone: 'neutral' }, data.modes.length)),
        h('span', { className: 'ph-note' }, t('modesHint'))),
      !data.presetsAvailable || data.modes.length === 0
        ? h('div', { className: 'ph-box-pad' },
          h('div', { className: 'ph-banner', 'data-tone': 'warn' },
            h(IconWarningTriangleOutlineRegular, { size: 14 }),
            h('p', { className: 'ph-banner-body' }, t('noPresets'))))
        : h('div', null, data.modes.map(entry => h('div', { key: entry.id, className: 'ph-mode' },
          h('div', { className: 'ph-mode-main' },
            h('b', null, entry.label),
            entry.label === entry.id && entry.preset === entry.id ? null : h('span', null, entry.preset === entry.id ? entry.id : `${entry.id} → ${entry.preset}`)),
          entry.id === data.defaultModeId ? h(Tag, { tone: 'info' }, t('defaultMode')) : null,
          h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 13 }), 'aria-label': `${t('copy')} ${entry.id}`, title: t('copy'), onClick: () => copy(entry.id) }))))),

    h('section', { className: 'ph-box ph-box-pad', 'aria-labelledby': 'ph-snippet' },
      h('div', { className: 'ph-box-title' }, h('h2', { id: 'ph-snippet' }, t('triggerYaml'))),
      h('p', { className: 'ph-note' }, t('triggerHint')),
      h(CodeBlock, { code: snippet, lang: 'yaml', copyLabel: t('copy'), copiedLabel: t('copied'), toolbarLabels })),

    mcpUrl ? h('section', { className: 'ph-box ph-box-pad', 'aria-labelledby': 'ph-mcp' },
      h('div', { className: 'ph-box-title' }, h('h2', { id: 'ph-mcp' }, t('apiMcpTitle'))),
      h('p', { className: 'ph-note' }, t('apiMcpHint')),
      h('div', { className: 'ph-mcp-url' },
        h('code', { className: 'ph-code' }, mcpUrl),
        h(Button, { size: 'sm', variant: 'outline', icon: h(IconCopyOutlineRegular, { size: 12 }), onClick: () => copy(mcpUrl) }, t('copy')))) : null,

    h('section', { className: 'ph-box ph-box-pad', 'aria-labelledby': 'ph-settings' },
      h('div', { className: 'ph-box-title' }, h('h2', { id: 'ph-settings' }, t('settings'))),
      h('dl', { className: 'ph-facts-grid', style: { borderTop: 0, paddingTop: 0 } },
        h('div', { className: 'ph-fact' }, h('dt', null, t('agentPreset')), h('dd', null, data.config?.agentPreset ?? t('deploymentDefault'))),
        h('div', { className: 'ph-fact' }, h('dt', null, t('listWorkspaces')), h('dd', null, data.config?.listWorkspaces ? t('yes') : t('no'))),
        h('div', { className: 'ph-fact' },
          h('dt', null, t('autoDenyUnattended')),
          h('dd', null, data.config?.autoDenyUnattended === false ? t('autoDenyOff') : t('autoDenyOn'))),
        h('div', { className: 'ph-fact' },
          h('dt', null, t('sessionUrlTemplate')),
          h('dd', null, data.config?.sessionUrlTemplate
            ? h(React.Fragment, null,
              h('code', { className: 'ph-code' }, data.config.sessionUrlTemplate),
              h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 12 }), 'aria-label': t('copy'), title: t('copy'), onClick: () => copy(data.config.sessionUrlTemplate) }))
            : t('notSet'))),
        h('div', { className: 'ph-fact ph-detail-span' },
          h('dt', null, t('sharedProjectPaths')),
          h('dd', null, sharedPaths.length > 0
            ? h('div', { className: 'ph-path-list' }, sharedPaths.map(item => h('div', { key: item, className: 'ph-path-item' },
              h(PathLabel, { path: item }),
              h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 12 }), 'aria-label': t('copyPath'), title: t('copyPath'), onClick: () => copy(item) }))))
            : t('notSet')))),
      h('p', { className: 'ph-note' }, t('settingsHint'))))
}
