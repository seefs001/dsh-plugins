window.__ModuleLoader__.load({
  id: 'dsh-workspace-manager',
  chunk: 'client.cleanup.js',
  factory(require) {
    const React = require('react')
    const { Button, Modal } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement

    function createCleanupDialog({
      t, tf, jobName, jobSummary, setCleanup,
      requestItemConfirm, requestCleanupAll, finishCleanupConfirm,
    }) {
      function CleanupDialog({ cu }) {
        const [openInvalid, setOpenInvalid] = React.useState(true)
        const [openWorktrees, setOpenWorktrees] = React.useState(true)
        if (!Modal || !cu.open) return null
        const { invalidWorkspaces, idleJobs, cleanWorktrees } = cu.data
        const total = invalidWorkspaces.length + idleJobs.length + cleanWorktrees.length
        const pending = cu.confirm
        const renderJobDetail = item => h('li', { key: item.jobId },
          h('div', { className: 'wm-cu-confirm-primary' }, jobName(item)),
          h('div', { className: 'wm-cu-confirm-sub' }, `${jobSummary(item)} · ${item.jobId}`))
        const renderInvalidDetail = item => h('li', { key: item.workspaceId },
          h('div', { className: 'wm-cu-confirm-primary' }, item.title),
          h('div', { className: 'wm-cu-confirm-sub' }, `${t(item.status)} · ${item.path}`))
        const renderWorktreeDetail = item => h('li', { key: item.workspaceId },
          h('div', { className: 'wm-cu-confirm-primary' }, item.title),
          h('div', { className: 'wm-cu-confirm-sub' },
            [item.branch ? tf('cleanupWorktreeBranch', { branch: item.branch }) : '', item.path].filter(Boolean).join(' · ')))
        const buildConfirmDialog = () => {
          if (!pending) return null
          if (pending.kind === 'invalid') {
            return {
              title: t('confirmTitle'),
              description: tf('confirmOne', { title: pending.item.title }),
              confirmLabel: t('cleanupActionRemove'),
              content: h('div', { className: 'wm-cu-confirm' },
                h('p', { className: 'wm-cu-confirm-warn' }, t('cleanupHint')),
                h('ul', { className: 'wm-cu-confirm-paths' }, renderInvalidDetail(pending.item))),
            }
          }
          if (pending.kind === 'job') {
            return {
              title: t('jobConfirmTitle'),
              description: t('jobConfirmBody'),
              confirmLabel: t('cleanupActionStop'),
              content: h('div', { className: 'wm-cu-confirm' },
                h('ul', { className: 'wm-cu-confirm-paths' }, renderJobDetail(pending.item))),
            }
          }
          if (pending.kind === 'worktree') {
            return {
              title: t('worktreeConfirmTitle'),
              description: t('worktreeConfirmBody'),
              confirmLabel: t('cleanupActionDeleteWorktree'),
              content: h('div', { className: 'wm-cu-confirm' },
                h('ul', { className: 'wm-cu-confirm-paths' }, renderWorktreeDetail(pending.item))),
            }
          }
          const allCount = pending.invalidWorkspaces.length + pending.idleJobs.length + pending.cleanWorktrees.length
          return {
            title: tf('cleanupAllConfirmTitle', { n: allCount }),
            description: t('cleanupAllConfirmBody'),
            confirmLabel: tf('cleanupAll', { n: allCount }),
            content: h('div', { className: 'wm-cu-confirm' },
              pending.invalidWorkspaces.length > 0 ? h('div', { className: 'wm-cu-confirm-sec' },
                h('div', { className: 'wm-cu-confirm-head' }, `${t('cleanupGroupInvalid')} (${pending.invalidWorkspaces.length})`),
                h('p', null, t('cleanupAllInvalidDesc')),
                h('p', { className: 'wm-cu-confirm-warn' }, t('cleanupHint')),
                h('ul', { className: 'wm-cu-confirm-paths' }, pending.invalidWorkspaces.map(renderInvalidDetail))) : null,
              pending.idleJobs.length > 0 ? h('div', { className: 'wm-cu-confirm-sec' },
                h('div', { className: 'wm-cu-confirm-head' }, `${t('cleanupGroupJobs')} (${pending.idleJobs.length})`),
                h('p', null, t('cleanupAllJobsDesc')),
                h('ul', { className: 'wm-cu-confirm-paths' }, pending.idleJobs.map(renderJobDetail))) : null,
              pending.cleanWorktrees.length > 0 ? h('div', { className: 'wm-cu-confirm-sec' },
                h('div', { className: 'wm-cu-confirm-head' }, `${t('cleanupGroupWorktrees')} (${pending.cleanWorktrees.length})`),
                h('p', null, t('cleanupAllWorktreesDesc')),
                h('ul', { className: 'wm-cu-confirm-paths' }, pending.cleanWorktrees.map(renderWorktreeDetail))) : null),
          }
        }
        const confirmMeta = pending ? buildConfirmDialog() : null
        return h(React.Fragment, null,
          confirmMeta ? h(Modal, {
            open: true,
            tone: 'warning',
            onClose: () => finishCleanupConfirm(false),
            title: confirmMeta.title,
            description: confirmMeta.description,
            closeLabel: t('cancel'),
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', 'data-modal-autofocus': true, onClick: () => finishCleanupConfirm(false) }, t('cancel')),
              h(Button, { variant: 'primary', className: 'wm-danger-fill', onClick: () => finishCleanupConfirm(true) }, confirmMeta.confirmLabel)),
          }, confirmMeta.content) : null,
          !pending ? h(Modal, {
            open: true,
            onClose: () => { if (!cu.acting) setCleanup({ open: false }) },
            title: t('cleanupTitle'),
            closeLabel: t('close'),
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: cu.acting, onClick: () => setCleanup({ open: false }) }, t('close')),
              total > 0 ? h(Button, { variant: 'primary', className: 'wm-danger-fill', disabled: cu.acting, onClick: requestCleanupAll }, tf('cleanupAll', { n: total })) : null),
          }, h('div', { className: 'wm-cu' },
            cu.error ? h('p', { className: 'wm-cu-err', role: 'alert' }, cu.error) : null,
            cu.data.worktreesUnverified ? h('p', { className: 'wm-cu-note' }, t('cleanupUnverified')) : null,
            invalidWorkspaces.length > 0 ? h('div', { className: 'wm-cu-block' },
              h('div', { className: 'wm-cu-head' },
                h('button', { type: 'button', className: 'wm-cu-head-btn', 'aria-expanded': openInvalid, onClick: () => setOpenInvalid(v => !v) },
                  h('span', null, openInvalid ? '▾' : '▸'),
                  h('span', null, t('cleanupGroupInvalid')),
                  h('span', { className: 'wm-cu-count' }, invalidWorkspaces.length))),
              openInvalid ? h('ul', { className: 'wm-cu-list' }, invalidWorkspaces.map(item => {
                const subText = `${t(item.status)} · ${item.path}`
                return h('li', { key: item.workspaceId, className: 'wm-cu-item' },
                  h('div', { className: 'wm-cu-meta' },
                    h('span', { className: 'wm-cu-name', title: item.title }, item.title),
                    h('span', { className: 'wm-cu-sub', title: subText }, subText)),
                  h('button', {
                    type: 'button', className: 'wm-cu-act', disabled: cu.acting,
                    onClick: () => requestItemConfirm('invalid', item),
                  }, t('cleanupActionRemove')))
              })) : null) : null,
            cleanWorktrees.length > 0 ? h('div', { className: 'wm-cu-block' },
              h('div', { className: 'wm-cu-head' },
                h('button', { type: 'button', className: 'wm-cu-head-btn', 'aria-expanded': openWorktrees, onClick: () => setOpenWorktrees(v => !v) },
                  h('span', null, openWorktrees ? '▾' : '▸'),
                  h('span', null, t('cleanupGroupWorktrees')),
                  h('span', { className: 'wm-cu-count' }, cleanWorktrees.length))),
              openWorktrees ? h('ul', { className: 'wm-cu-list' }, cleanWorktrees.map(item => {
                const subText = [item.branch ? tf('cleanupWorktreeBranch', { branch: item.branch }) : '', item.path].filter(Boolean).join(' · ')
                return h('li', { key: item.workspaceId, className: 'wm-cu-item' },
                  h('div', { className: 'wm-cu-meta' },
                    h('span', { className: 'wm-cu-name', title: item.title }, item.title),
                    h('span', { className: 'wm-cu-sub', title: subText }, subText)),
                  h('button', {
                    type: 'button', className: 'wm-cu-act', disabled: cu.acting,
                    onClick: () => requestItemConfirm('worktree', item),
                  }, t('cleanupActionDeleteWorktree')))
              })) : null) : null,
            idleJobs.length > 0 ? h('div', { className: 'wm-cu-cards' },
              h('div', { className: 'wm-cu-sub' }, `${t('cleanupGroupJobs')} (${idleJobs.length})`),
              idleJobs.map(item => {
                const subText = jobSummary(item)
                return h('div', { key: item.jobId, className: 'wm-cu-card' },
                  h('div', { className: 'wm-cu-meta' },
                    h('span', { className: 'wm-cu-name', title: jobName(item) }, jobName(item)),
                    h('span', { className: 'wm-cu-sub', title: subText }, subText)),
                  h('button', {
                    type: 'button', className: 'wm-cu-act', disabled: cu.acting,
                    onClick: () => requestItemConfirm('job', item),
                  }, t('cleanupActionStop')))
              })) : null,
            h('p', { className: 'wm-cu-note' }, t('cleanupScopeNote')))) : null)
      }

      return { CleanupDialog }
    }

    return { createCleanupDialog }
  },
  meta: () => ({
    stylesheets: {
      'client.cleanup.css': { text: () => `
.wm-cu{display:flex;flex-direction:column;gap:12px;min-width:0}
.wm-cu :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.wm-cu-block{border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);overflow:hidden;background:var(--dsw-alias-card-fill)}
.wm-cu-head{display:flex;align-items:center;gap:8px;padding:9px 12px;background:var(--dsw-alias-bg-layer-1);user-select:none}
.wm-cu-head-btn{flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:500;text-align:left;padding:0;cursor:pointer}
.wm-cu-count{font-size:12px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.wm-cu-list{list-style:none;margin:0;padding:0;border-top:.5px solid var(--dsw-alias-border-l1)}
.wm-cu-item{display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l1)}
.wm-cu-item:first-child{border-top:0}
.wm-cu-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.wm-cu-name{min-width:0;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-cu-sub{min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-cu-act{flex:none;min-width:64px;height:26px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.wm-cu-act:disabled{opacity:.5;cursor:default}
@media (hover:hover){.wm-cu-act:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.wm-cu-cards{display:flex;flex-direction:column;gap:8px}
.wm-cu-card{display:flex;align-items:center;gap:10px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill)}
.wm-cu-note{margin:0;font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.wm-cu-confirm{display:flex;flex-direction:column;gap:12px;max-height:56dvh;overflow:auto;overscroll-behavior:contain}
.wm-cu-confirm p{margin:0;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-secondary)}
.wm-cu-confirm-sec{display:flex;flex-direction:column;gap:6px}
.wm-cu-confirm-head{font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary)}
.wm-cu-confirm-warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.wm-cu-confirm-paths{margin:0;padding:8px 10px;list-style:none;max-height:24dvh;overflow:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-markdown-code-block);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary)}
.wm-cu-confirm-paths li{overflow-wrap:anywhere}
.wm-cu-confirm-paths li+li{margin-top:6px;padding-top:6px;border-top:.5px solid var(--dsw-alias-border-l1)}
.wm-cu-confirm-primary{font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.wm-cu-confirm-sub{margin-top:1px;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.wm-cu-err{margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary);white-space:pre-line;overflow-wrap:anywhere;max-height:24dvh;overflow:auto}
.wm-cu-card .wm-cu-sub{white-space:normal;overflow-wrap:anywhere}
.wm-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
@media (pointer:coarse){.wm-cu-act{min-height:36px}}
` },
    },
  }),
})
