window.__ModuleLoader__.load({
  id: 'dsh-side-chat',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const KIND = 'side-chat'
    const BODY = 'dsh-side-chat/conversation'
    const NS = 'sideChat'
    const BTW_PATH = '/side-chat/btw'

    const EN = {
      title: 'Side Chat', newChat: 'New side chat', ask: 'Ask in Side Chat', main: 'Main conversation',
      question: 'What would you like to ask on the side?', send: 'Start', history: 'Side chats',
      intro: 'Uses the main chat’s preset and workspace. Replies stay here; file changes are shared.',
      back: 'Back to side chats', backShort: 'Back', bring: 'Reference in main draft',
      added: 'Reference added to main draft. Nothing was sent.',
      busyDraft: 'The main draft is busy. Try again once it is editable.', archive: 'Archive side chat',
      missingPreset: 'Could not determine the main chat’s agent preset. No side chat was created.',
      loading: 'Opening conversation…', retry: 'Retry', workspace: 'Waiting for workspace and sessions…',
      empty: 'No side chats yet.', removeQuote: 'Remove selection', untitled: 'Untitled side chat',
      justNow: 'just now', dismiss: 'Dismiss',
      archived: 'Archived “{name}”.', undo: 'Undo', undoFailed: 'Could not restore side chat', restored: 'Side chat restored.',
      quoteSelection: 'Quote selection', noSelection: 'Select text in the chat first.',
      btwLabel: '/btw', btwTitle: 'Quick /btw', btwDesc: 'Ask a temporary side question reusing the main chat prefix cache',
      btwAsk: 'Quick /btw', btwPlaceholder: 'Ask a quick side question (Enter to send, Shift+Enter for newline)…',
      btwIntro: 'Reuses the main chat prefix and tools without mutating them. Stays off the session list.',
      btwSend: 'Ask', btwStop: 'Stop', btwClear: 'Clear', btwClose: 'Close /btw',
      btwPromote: 'Continue in Side Chat', btwSync: 'Sync latest', btwSyncPending: 'Will sync latest',
      btwMainUpdated: 'Main chat updated', btwThinking: 'Reasoning', btwStreaming: 'Thinking…',
      btwCopy: 'Copy', btwCopied: 'Copied', btwInsertDraft: 'Quote to draft',
      btwInserted: 'Inserted into main draft.',
      btwToolBlocked: 'Tool call blocked to keep /btw read-only and preserve prefix cache.',
      btwCacheHit: '{pct}% cached',
      btwCacheDetail: '{read} cached · {fresh} new · {out} out',
      btwTokensOnly: '{fresh} in · {out} out',
      btwPromoteLead: 'Continue from this /btw discussion:',
    }
    const ZH = {
      title: '侧聊', newChat: '新建侧聊', ask: '在侧聊中提问', main: '主聊',
      question: '想单独追问什么？', send: '开始', history: '已有侧聊',
      intro: '沿用主聊的 Agent 预设和工作区。回答留在侧聊，文件改动共享。',
      back: '返回侧聊列表', backShort: '返回', bring: '引用到主聊草稿',
      added: '已插入主聊草稿，未发送。',
      busyDraft: '主聊草稿暂不可编辑，请稍后再试。', archive: '归档侧聊',
      missingPreset: '无法确定主聊当前的 Agent 预设，未创建侧聊。',
      loading: '正在打开会话…', retry: '重试', workspace: '正在等待工作区和会话列表…',
      empty: '还没有侧聊。', removeQuote: '移除选区', untitled: '未命名侧聊',
      justNow: '刚刚', dismiss: '关闭提示',
      archived: '已归档「{name}」。', undo: '撤销', undoFailed: '恢复侧聊失败', restored: '已恢复侧聊。',
      quoteSelection: '引用选中文本', noSelection: '请先在对话中选中一段文字。',
      btwLabel: '/btw', btwTitle: '临时插问 /btw', btwDesc: '复用主会话前缀缓存的临时插问，不落盘、不打断主聊',
      btwAsk: '插问 /btw', btwPlaceholder: '临时插问一句（Enter 发送，Shift+Enter 换行）…',
      btwIntro: '原样复用主会话前缀与工具定义，尾部追加只读约束，不写盘、不进会话列表。',
      btwSend: '提问', btwStop: '停止', btwClear: '清空', btwClose: '关闭 /btw',
      btwPromote: '转为侧聊', btwSync: '同步最新', btwSyncPending: '下轮同步最新',
      btwMainUpdated: '主聊有新内容', btwThinking: '思考过程', btwStreaming: '思考中…',
      btwCopy: '复制', btwCopied: '已复制', btwInsertDraft: '引用到主聊',
      btwInserted: '已插入主聊草稿。',
      btwToolBlocked: '已拦截工具调用，保持 /btw 只读并保留前缀缓存。',
      btwCacheHit: '{pct}% 缓存命中',
      btwCacheDetail: '命中 {read} · 新增 {fresh} · 输出 {out}',
      btwTokensOnly: '输入 {fresh} · 输出 {out}',
      btwPromoteLead: '接着下面的 /btw 讨论继续：',
    }

    const CSS = `
.sc-anchor{display:inline-flex;align-items:center;gap:2px;min-width:0;max-width:100%;overflow:hidden;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}
.sc-trigger{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;max-width:100%;overflow:hidden;margin:0;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);
  background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap;cursor:pointer}
.sc-trigger svg{flex:none;width:14px;height:14px}
.sc-trigger[data-compact]{padding:1px 4px}
.sc-trigger[data-active]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
@media (max-width:600px){.sc-anchor{flex:none}.sc-trigger{min-height:22px;gap:4px;padding:1px 5px}.sc-label{display:none}}
@media (hover:hover){.sc-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}
.sc-trigger:focus-visible,.sc-selection:focus-visible,.sc-page :focus-visible,.sc-btw :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.sc-sel-group{display:inline-flex;align-items:center;gap:4px}
.sc-selection{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border:0;border-radius:999px;corner-shape:round;
  background:var(--dsw-alias-button-floating-fill,var(--dsw-alias-bg-layer-2));--dsw-elevation-stroke-color:var(--dsw-alias-border-l3);box-shadow:var(--dsw-elevation-panel);
  color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13,13px/18px inherit);white-space:nowrap;cursor:pointer}
.sc-selection svg{flex:none;color:var(--dsw-alias-label-secondary)}
@media (hover:hover){.sc-selection:hover{background:var(--dsw-alias-button-floating-hover,var(--dsw-alias-interactive-bg-hover))}}
.sc-tab-icon{flex:none;color:var(--dsw-alias-label-tertiary)}
.sc-dot{flex:none;width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-business-primary);animation:sc-pulse 1.4s ease-in-out infinite}
@keyframes sc-pulse{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.sc-dot{animation:none}}
.sc-count{color:var(--dsw-alias-label-tertiary);font-size:11px;font-weight:400;font-variant-numeric:tabular-nums}

.sc-page{container-type:inline-size;box-sizing:border-box;display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;
  background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
:where(.sc-page,.sc-btw) *,:where(.sc-page,.sc-btw) *::before,:where(.sc-page,.sc-btw) *::after{box-sizing:border-box}
:where(.sc-page,.sc-btw) :is(h3,p,ul,ol,blockquote,pre){margin:0;padding:0}
.sc-page ul{list-style:none}
.sc-ellipsis{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}

.sc-bar{flex:none;display:flex;align-items:center;gap:6px;height:37px;min-height:37px;padding:0 8px 0 6px;border-bottom:.5px solid var(--dsw-alias-border-l3);min-width:0}
.sc-bar-title{flex:1;display:flex;align-items:center;gap:6px;min-width:0;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.sc-bar-actions{flex:none;display:flex;align-items:center;gap:4px}

.sc-btn,.sc-icon-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:26px;padding:0 9px;border:0;border-radius:var(--dsw-radius-sm,8px);
  background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;white-space:nowrap;cursor:pointer}
.sc-btn svg,.sc-icon-btn svg{flex:none}
.sc-btn[data-variant=outline]{box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}
.sc-btn[data-variant=primary]{height:28px;padding:0 12px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-button-primary-fill);
  color:var(--dsw-alias-label-primary-foreground);font-weight:500}
.sc-btn[data-variant=danger]{height:26px;padding:0 10px;border-radius:999px;corner-shape:round;box-shadow:inset 0 0 0 .5px var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.sc-icon-btn{width:26px;padding:0;color:var(--dsw-alias-label-tertiary)}
@media (hover:hover){
  .sc-btn:hover:not(:disabled),.sc-icon-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .sc-btn[data-variant=primary]:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover);color:var(--dsw-alias-label-primary-foreground)}
  .sc-icon-btn[data-danger]:hover:not(:disabled){color:var(--dsw-alias-state-error-primary)}
}
.sc-btn:disabled,.sc-icon-btn:disabled{opacity:.4;cursor:default}

.sc-notice{flex:none;display:flex;align-items:center;gap:8px;padding:6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.sc-notice[data-tone=info]{color:var(--dsw-alias-state-success-primary)}
.sc-notice[data-tone=error]{color:var(--dsw-alias-state-error-primary)}
.sc-notice>span{flex:1;min-width:0;overflow-wrap:anywhere}

.sc-body{min-height:0;flex:1;display:flex;flex-direction:column;overflow:hidden}
.sc-body>*{min-height:0;flex:1}
.sc-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px 20px;text-align:center;
  color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.sc-state-error{color:var(--dsw-alias-state-error-primary);max-width:340px;overflow-wrap:anywhere}

.sc-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:18px 20px 24px;display:flex;flex-direction:column;gap:22px}
.sc-section{display:flex;flex-direction:column;gap:8px;min-width:0}
.sc-heading{display:flex;align-items:center;gap:6px;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
.sc-intro{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}

.sc-compose{display:flex;flex-direction:column;border-radius:var(--dsw-radius-md,12px);border:.5px solid var(--dsw-alias-border-l2);
  background:var(--dsw-specific-input-major,var(--dsw-alias-card-fill));transition:border-color .12s,box-shadow .12s}
.sc-compose:focus-within{border-color:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));box-shadow:0 0 0 1px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
.sc-quote{position:relative;display:flex;align-items:flex-start;gap:6px;margin:10px 10px 0;padding:7px 8px 7px 12px;
  border-radius:var(--dsw-radius-sm,8px);background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.sc-quote::before{content:'';position:absolute;left:4px;top:7px;bottom:7px;width:2.5px;border-radius:2px;background:var(--dsw-alias-brand-primary);opacity:.75}
.sc-quote-text{flex:1;min-width:0;max-height:7.5em;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
.sc-compose textarea{display:block;width:100%;min-height:84px;max-height:220px;resize:vertical;padding:10px 12px 6px;border:0;outline:0;
  background:transparent;color:var(--dsw-alias-label-primary);font:inherit;line-height:20px}
.sc-compose textarea:focus-visible{outline:none}
.sc-compose textarea::placeholder{color:var(--dsw-alias-label-tertiary)}
.sc-compose-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px 8px 12px}
.sc-compose-left{display:flex;align-items:center;gap:6px;min-width:0}
.sc-hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
@media (hover:none),(pointer:coarse){.sc-hint{display:none}}
@media (pointer:coarse){.sc-compose textarea{font-size:16px}.sc-btw-input{font-size:16px}.sc-icon-btn{width:32px;height:32px}.sc-btn{min-height:32px}.sc-trigger{min-height:28px}}

.sc-rows{display:flex;flex-direction:column;gap:2px}
.sc-row{display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);
  background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.sc-row-icon{flex:none;color:var(--dsw-alias-label-tertiary)}
.sc-row-title{flex:1;font-size:13px;font-weight:500;line-height:20px}
.sc-row-time{flex:none;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.sc-row-chev{flex:none;color:var(--dsw-alias-label-tertiary);opacity:.7}
@media (hover:hover){.sc-row:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.sc-row:disabled{opacity:.45;cursor:default}

.sc-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:32px 16px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px}

.sc-btw{container-type:inline-size;box-sizing:border-box;flex:none;overflow:hidden;margin:0 auto;
  width:calc(100% - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-dock-inset,6px) * 4);
  max-width:calc(var(--dsh-composer-card-max-width,760px) - var(--dsh-composer-dock-inset,6px) * 4);
  border:0;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,14px);
  background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-panel);
  color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;
  --dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
@media (max-width:600px),(hover:none),(pointer:coarse){
  .sc-btw{backdrop-filter:none;background:var(--dsw-alias-bg-layer-2);width:calc(100% - 16px)}
}
.sc-btw-head{display:flex;align-items:center;gap:8px;padding:7px 10px 7px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);min-width:0}
.sc-btw-title{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary)}
.sc-btw-title svg{flex:none;color:var(--dsw-alias-state-business-primary)}
.sc-btw-meta{flex:1;display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden}
.sc-btw-pill{display:inline-flex;align-items:center;gap:4px;max-width:100%;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;
  padding:1px 7px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);
  color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.sc-btw-pill[data-tone=cached]{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent)}
.sc-btw-pill[data-tone=warn]{color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-label-secondary))}
.sc-btw-actions{flex:none;display:flex;align-items:center;gap:2px}

.sc-btw-body{max-height:290px;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;display:flex;flex-direction:column;gap:12px}
.sc-btw-empty{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sc-btw-turn{display:flex;flex-direction:column;gap:6px;min-width:0}
.sc-btw-turn+.sc-btw-turn{padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1)}
.sc-btw-q{align-self:flex-end;max-width:88%;padding:6px 10px;border-radius:var(--dsw-radius-md,12px);
  background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent);color:var(--dsw-alias-label-primary);
  font-size:12.5px;line-height:19px;white-space:pre-wrap;overflow-wrap:anywhere}
.sc-btw-q-quote{margin-bottom:4px;padding-left:8px;border-left:2px solid var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:17px}
.sc-btw-a{display:flex;flex-direction:column;gap:6px;min-width:0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.sc-btw-reason{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sc-btw-reason summary{cursor:pointer;user-select:none;list-style:none;display:inline-flex;align-items:center;gap:4px}
.sc-btw-reason summary::-webkit-details-marker{display:none}
.sc-btw-reason-body{margin-top:4px;padding:6px 8px;border-left:2px solid var(--dsw-alias-border-l2);white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto}
.sc-btw-md{display:flex;flex-direction:column;gap:6px;min-width:0;overflow-wrap:anywhere}
.sc-btw-md p{white-space:pre-wrap}
.sc-btw-md ul,.sc-btw-md ol{padding-left:18px;display:flex;flex-direction:column;gap:3px}
.sc-btw-md blockquote{padding-left:10px;border-left:2px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}
.sc-btw-md h4{margin:2px 0 0;font-size:13px;font-weight:600;line-height:19px}
.sc-btw-md code{padding:1px 4px;border-radius:4px;background:var(--dsw-alias-markdown-code-block,color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent));
  font-family:var(--dsw-font-family-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px}
.sc-btw-md pre{padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-base));overflow-x:auto}
.sc-btw-md pre code{padding:0;background:transparent;font-size:12px;line-height:18px;white-space:pre}
.sc-btw-md a{color:var(--dsw-alias-state-business-primary);text-decoration:underline;text-underline-offset:2px}
.sc-btw-blocked{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:var(--dsw-radius-sm,8px);
  background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.sc-btw-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:2px}
.sc-btw-stat{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.sc-btw-turn-actions{display:inline-flex;align-items:center;gap:2px}
.sc-btw-mini{height:22px;padding:0 7px;font-size:11px;line-height:16px}

.sc-btw-form{display:flex;flex-direction:column;gap:6px;padding:8px 10px 9px;border-top:.5px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 45%,transparent)}
.sc-btw-quote{margin:0;padding:5px 8px 5px 10px}
.sc-btw-row{display:flex;align-items:flex-end;gap:8px;min-width:0}
.sc-btw-input{flex:1;min-width:0;min-height:32px;max-height:110px;resize:none;padding:6px 8px;border:.5px solid var(--dsw-alias-border-l2);
  border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-specific-input-major,var(--dsw-alias-card-fill));
  color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:19px;outline:0}
.sc-btw-input:focus{border-color:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
.sc-btw-input::placeholder{color:var(--dsw-alias-label-tertiary)}
.sc-btw-err{padding:5px 12px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);border-top:.5px solid var(--dsw-alias-border-l1)}

@container (max-width:460px){
  .sc-btw-btn-label{display:none}
  .sc-btw-pill[data-hide-narrow]{display:none}
}
@container (max-width:340px){
  .sc-list{padding:14px 14px 20px}
  .sc-bring-text,.sc-hint{display:none}
}
`

    const svg = (size, children, extra) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...extra,
    }, ...children)

    const SideChatIcon = ({ size = 14, className }) => svg(size, [
      h('path', { key: 'a', d: 'M9.5 7V3.25A1.25 1.25 0 0 0 8.25 2h-5A1.25 1.25 0 0 0 2 3.25v6.5L4.4 8h2.6' }),
      h('path', { key: 'b', d: 'M7.25 6.5h5.5A1.25 1.25 0 0 1 14 7.75v6.25L11.6 12H7.25A1.25 1.25 0 0 1 6 10.75v-3A1.25 1.25 0 0 1 7.25 6.5Z' }),
    ], { className })
    const BtwIcon = ({ size = 14, className }) => svg(size, [
      h('path', { key: 'a', d: 'M9.2 1.8 3.6 8.6h4.1l-.9 5.6 5.6-6.8H8.3l.9-5.6Z' }),
    ], { className })
    const BackIcon = () => svg(14, [h('path', { key: 'p', d: 'M10 3.5 5.5 8 10 12.5' })])
    const ChevronIcon = ({ className }) => svg(12, [h('path', { key: 'p', d: 'M6 3.5 10.5 8 6 12.5' })], { className })
    const CloseIcon = () => svg(12, [h('path', { key: 'p', d: 'M4 4l8 8M12 4l-8 8' })])
    const MentionIcon = () => svg(14, [
      h('path', { key: 'a', d: 'M6.5 9.5 3.25 6.25 6.5 3' }),
      h('path', { key: 'b', d: 'M3.5 6.25H10a3 3 0 0 1 0 6H8' }),
    ])
    const ArchiveIcon = () => svg(14, [
      h('rect', { key: 'a', x: 2, y: 2.5, width: 12, height: 3, rx: 1 }),
      h('path', { key: 'b', d: 'M3.25 5.5v6.75a1.25 1.25 0 0 0 1.25 1.25h7a1.25 1.25 0 0 0 1.25-1.25V5.5' }),
      h('path', { key: 'c', d: 'M6.5 8.5h3' }),
    ])
    const CopyIcon = () => svg(12, [
      h('rect', { key: 'a', x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.5 }),
      h('path', { key: 'b', d: 'M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5' }),
    ])
    const SyncIcon = () => svg(12, [
      h('path', { key: 'a', d: 'M13 8a5 5 0 0 1-8.5 3.5L3 10' }),
      h('path', { key: 'b', d: 'M3 8a5 5 0 0 1 8.5-3.5L13 6' }),
      h('path', { key: 'c', d: 'M13 3.5V6h-2.5' }),
    ])
    const TrashIcon = () => svg(12, [
      h('path', { key: 'a', d: 'M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8' }),
    ])

    const encodeId = id => btoa(Array.from(new TextEncoder().encode(JSON.stringify(id)), byte => String.fromCharCode(byte)).join(''))
      .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
    const prefix = parent => `sc.${encodeId(parent)}.`
    const isSide = id => id.startsWith('sc.')
    const nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
    const mention = (id, label) => `@[${label.replace(/[\\\]]/g, '\\$&')}](dsh-session:${encodeId(id)})`
    const buildPrompt = (parentId, mainLabel, quote, question) => [
      mention(parentId, mainLabel),
      quote && quote.split('\n').map(line => `> ${line}`).join('\n'),
      question.trim(),
    ].filter(Boolean).join('\n\n')
    const buildForkPrompt = (quote, question) => [
      quote && quote.split('\n').map(line => `> ${line}`).join('\n'),
      question.trim(),
    ].filter(Boolean).join('\n\n')
    const isChildSideChat = (item, row, scope, parentId) => Boolean(row) && !row.blank && (
      (row.origin === 'side' && row.parentId === parentId)
      || item.startsWith(scope)
    )
    const isForkUnavailable = error => error?.name === 'SessionForkError' && error?.rpcError?.code === 'session/fork-unavailable'
    const listSideChats = (ids, byId, archived, parentId) => {
      const scope = prefix(parentId)
      const hidden = new Set(archived)
      return ids
        .filter(item => !hidden.has(item) && isChildSideChat(item, byId[item], scope, parentId))
        .toSorted((a, b) => (byId[b]?.updatedAt ?? 0) - (byId[a]?.updatedAt ?? 0))
    }
    const fixedView = props => props.renderSlot('conversation.session', { view: 'chat' })
    const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)

    const formatCount = n => {
      if (!Number.isFinite(n)) return '0'
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`
      if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`
      return String(Math.round(n))
    }

    function renderInline(text, keyPrefix) {
      const nodes = []
      const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\))/g
      let last = 0
      let idx = 0
      for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
        if (match.index > last) nodes.push(text.slice(last, match.index))
        const token = match[0]
        const key = `${keyPrefix}-${idx++}`
        if (token.startsWith('`')) {
          nodes.push(h('code', { key }, token.slice(1, -1)))
        } else if (token.startsWith('**')) {
          nodes.push(h('strong', { key }, token.slice(2, -2)))
        } else if (token.startsWith('*')) {
          nodes.push(h('em', { key }, token.slice(1, -1)))
        } else {
          nodes.push(h('a', { key, href: match[3], target: '_blank', rel: 'noreferrer noopener' }, match[2]))
        }
        last = pattern.lastIndex
      }
      if (last < text.length) nodes.push(text.slice(last))
      return nodes
    }

    function renderMarkdown(source) {
      const blocks = []
      const parts = String(source ?? '').split(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g)
      let key = 0
      for (let i = 0; i < parts.length; i += 3) {
        const plain = parts[i] ?? ''
        const lines = plain.split('\n')
        let listType = null
        let listItems = []
        let para = []
        const flushPara = () => {
          if (para.length === 0) return
          const joined = para.join('\n').trim()
          para = []
          if (!joined) return
          if (/^#{1,6}\s+/.test(joined) && !joined.includes('\n')) {
            blocks.push(h('h4', { key: `h-${key++}` }, ...renderInline(joined.replace(/^#{1,6}\s+/, ''), `hi-${key}`)))
          } else if (joined.split('\n').every(line => line.startsWith('>'))) {
            const stripped = joined.split('\n').map(line => line.replace(/^>\s?/, '')).join('\n')
            blocks.push(h('blockquote', { key: `q-${key++}` }, ...renderInline(stripped, `qi-${key}`)))
          } else {
            blocks.push(h('p', { key: `p-${key++}` }, ...renderInline(joined, `pi-${key}`)))
          }
        }
        const flushList = () => {
          if (!listType || listItems.length === 0) return
          blocks.push(h(listType, { key: `l-${key++}` }, listItems.map((item, j) => h('li', { key: j }, ...renderInline(item, `li-${key}-${j}`)))))
          listType = null
          listItems = []
        }
        for (const line of lines) {
          const ul = /^\s*[-*+]\s+(.+)$/.exec(line)
          const ol = /^\s*\d+\.\s+(.+)$/.exec(line)
          if (ul) {
            flushPara()
            if (listType && listType !== 'ul') flushList()
            listType = 'ul'
            listItems.push(ul[1])
          } else if (ol) {
            flushPara()
            if (listType && listType !== 'ol') flushList()
            listType = 'ol'
            listItems.push(ol[1])
          } else if (!line.trim()) {
            flushList()
            flushPara()
          } else {
            flushList()
            para.push(line)
          }
        }
        flushList()
        flushPara()
        if (i + 2 < parts.length) {
          const code = (parts[i + 2] ?? '').replace(/\n$/, '')
          blocks.push(h('pre', { key: `c-${key++}` }, h('code', null, code)))
        }
      }
      return h('div', { className: 'sc-btw-md' }, ...blocks)
    }

    async function syncForkModel(parentId, childId) {
      if (typeof fetch !== 'function' || !parentId || !childId) return
      try {
        await fetch(BTW_PATH, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'sync_fork_model', parentId, childId }),
        })
      } catch {}
    }

    const EMPTY_BTW = Object.freeze({
      open: false,
      loaded: false,
      streaming: false,
      syncNext: false,
      draft: '',
      quote: '',
      turns: [],
      streamText: '',
      streamReasoning: '',
      streamQuestion: '',
      streamQuote: '',
      route: null,
      mainAdvanced: false,
      error: '',
      notice: '',
      focusToken: 0,
    })

    function createBtwStore() {
      const states = new Map()
      const listeners = new Map()
      const aborters = new Map()

      const get = id => states.get(id) ?? EMPTY_BTW
      const emit = id => {
        const set = listeners.get(id)
        if (!set) return
        for (const fn of set) fn()
      }
      const patch = (id, update) => {
        const prev = get(id)
        const next = typeof update === 'function' ? update(prev) : { ...prev, ...update }
        if (next === prev) return prev
        states.set(id, next)
        emit(id)
        return next
      }
      const subscribe = (id, listener) => {
        let set = listeners.get(id)
        if (!set) {
          set = new Set()
          listeners.set(id, set)
        }
        set.add(listener)
        return () => {
          set.delete(listener)
          if (set.size === 0) listeners.delete(id)
        }
      }

      async function hydrate(id) {
        if (typeof fetch !== 'function' || !id) return
        try {
          const res = await fetch(`${BTW_PATH}?sessionId=${encodeURIComponent(id)}`, {
            headers: { accept: 'application/json' },
            cache: 'no-store',
          })
          if (!res.ok) {
            patch(id, { loaded: true })
            return
          }
          const data = await res.json()
          const thread = data?.thread
          patch(id, prev => ({
            ...prev,
            loaded: true,
            turns: thread?.turns ?? prev.turns,
            route: thread?.route ?? prev.route,
            mainAdvanced: Boolean(thread?.mainAdvanced),
          }))
        } catch {
          patch(id, { loaded: true })
        }
      }

      function open(id, opts = {}) {
        if (!id) return
        const prev = get(id)
        patch(id, {
          open: true,
          error: '',
          notice: '',
          ...(opts.quote !== undefined ? { quote: opts.quote } : {}),
          ...(opts.draft !== undefined ? { draft: opts.draft } : {}),
          focusToken: prev.focusToken + 1,
        })
        if (!prev.loaded || prev.turns.length > 0) void hydrate(id)
      }

      function close(id) {
        patch(id, { open: false, error: '', notice: '' })
      }

      function toggle(id) {
        if (get(id).open) close(id)
        else open(id)
      }

      function stop(id) {
        const controller = aborters.get(id)
        if (controller) {
          aborters.delete(id)
          controller.abort()
        }
      }

      async function reset(id) {
        stop(id)
        patch(id, prev => ({
          ...prev,
          streaming: false,
          syncNext: false,
          turns: [],
          streamText: '',
          streamReasoning: '',
          streamQuestion: '',
          streamQuote: '',
          mainAdvanced: false,
          error: '',
          notice: '',
        }))
        if (typeof fetch !== 'function') return
        try {
          await fetch(BTW_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action: 'reset', sessionId: id }),
          })
        } catch {}
      }

      async function send(id) {
        const current = get(id)
        const question = current.draft.trim()
        if (!question || current.streaming) return
        const quote = current.quote.trim()
        const syncLatest = current.syncNext
        const controller = new AbortController()
        aborters.set(id, controller)
        patch(id, {
          streaming: true,
          syncNext: false,
          draft: '',
          quote: '',
          streamText: '',
          streamReasoning: '',
          streamQuestion: question,
          streamQuote: quote,
          error: '',
          notice: '',
        })

        let bufferedText = ''
        let bufferedReasoning = ''
        let rafId = 0
        const flushStream = () => {
          rafId = 0
          if (!bufferedText && !bufferedReasoning) return
          const dt = bufferedText
          const dr = bufferedReasoning
          bufferedText = ''
          bufferedReasoning = ''
          patch(id, prev => ({
            ...prev,
            streamText: prev.streamText + dt,
            streamReasoning: prev.streamReasoning + dr,
          }))
        }
        const scheduleFlush = () => {
          if (rafId) return
          if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(flushStream)
          else flushStream()
        }

        try {
          const res = await fetch(BTW_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' },
            body: JSON.stringify({ action: 'ask', sessionId: id, question, quote, syncLatest }),
            signal: controller.signal,
          })
          if (!res.ok) {
            let msg = `HTTP ${res.status}`
            try {
              const err = await res.json()
              if (err?.message) msg = err.message
            } catch {}
            throw new Error(msg)
          }
          if (!res.body) throw new Error('Streaming response unavailable')
          const reader = res.body.getReader()
          const decoder = new TextDecoder()
          let carry = ''
          let finished = false
          const handleLine = line => {
            if (!line.trim()) return
            const ev = JSON.parse(line)
            if (ev.type === 'meta') {
              patch(id, {
                route: ev.route ?? null,
                mainAdvanced: Boolean(ev.mainAdvanced),
              })
            } else if (ev.type === 'delta') {
              bufferedText += ev.text ?? ''
              scheduleFlush()
            } else if (ev.type === 'reasoning') {
              bufferedReasoning += ev.text ?? ''
              scheduleFlush()
            } else if (ev.type === 'done') {
              if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
              rafId = 0
              bufferedText = ''
              bufferedReasoning = ''
              finished = true
              patch(id, prev => ({
                ...prev,
                streaming: false,
                turns: ev.thread?.turns ?? (ev.turn ? [...prev.turns, ev.turn] : prev.turns),
                route: ev.thread?.route ?? prev.route,
                mainAdvanced: Boolean(ev.thread?.mainAdvanced),
                streamText: '',
                streamReasoning: '',
                streamQuestion: '',
                streamQuote: '',
              }))
            } else if (ev.type === 'error') {
              throw new Error(ev.message || 'Request failed')
            }
          }
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            carry += decoder.decode(value, { stream: true })
            let newline = carry.indexOf('\n')
            while (newline >= 0) {
              const line = carry.slice(0, newline)
              carry = carry.slice(newline + 1)
              handleLine(line)
              newline = carry.indexOf('\n')
            }
          }
          carry += decoder.decode()
          if (carry.trim()) handleLine(carry)
          if (!finished) {
            flushStream()
            patch(id, { streaming: false })
          }
        } catch (error) {
          if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
          const aborted = error?.name === 'AbortError' || controller.signal.aborted
          patch(id, prev => ({
            ...prev,
            streaming: false,
            streamText: '',
            streamReasoning: '',
            streamQuestion: '',
            streamQuote: '',
            draft: aborted ? (prev.draft || question) : prev.draft,
            quote: aborted ? (prev.quote || quote) : prev.quote,
            error: aborted ? '' : (error?.message ?? String(error)),
          }))
        } finally {
          if (aborters.get(id) === controller) aborters.delete(id)
        }
      }

      function disposeAll() {
        for (const controller of aborters.values()) controller.abort()
        aborters.clear()
        states.clear()
        listeners.clear()
      }

      return { get, patch, subscribe, open, close, toggle, stop, reset, send, hydrate, disposeAll }
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiConversation', 'sidebarRight', 'sidebarRightTabs', 'workspaces'],
      apply(ctx) {
        const btw = createBtwStore()
        ctx.effect(() => () => btw.disposeAll(), 'side-chat: btw store')
        ctx.effect(() => ctx.locale.register(NS, { en: EN, zh: ZH }), 'side-chat: locale')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = 'dsh-side-chat'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, 'side-chat: styles')

        const translate = ctx.locale.bind(NS)
        const canOpen = id => Boolean(id)
          && !isSide(id)
          && ctx.sessions.list.getSnapshot()?.byId?.[id]?.origin !== 'side'
          && !ctx.sessions.subagentAddress(id)
        const open = params => ctx.sidebarRight.openTab(KIND, { params })
        const formatAgo = (timestamp, t) => {
          if (!timestamp) return ''
          const seconds = Math.round((timestamp - Date.now()) / 1000)
          if (Math.abs(seconds) < 45) return t('justNow')
          const active = ctx.locale.getSnapshot()?.active
          const lang = active === 'zh' ? 'zh-CN' : active || undefined
          const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'narrow' })
          for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
            if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
          }
          return rtf.format(seconds, 'second')
        }

        const subscribeSessions = listener => ctx.sessions.list.subscribe(listener)

        function useBtw(sessionId) {
          return React.useSyncExternalStore(
            React.useCallback(listener => (sessionId ? btw.subscribe(sessionId, listener) : () => {}), [sessionId]),
            () => (sessionId ? btw.get(sessionId) : EMPTY_BTW),
          )
        }

        function sameSideChatRows(a, b) {
          if (a === b) return true
          if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
          for (let i = 0; i < a.length; i += 1) {
            if (
              a[i].id !== b[i].id
              || a[i].title !== b[i].title
              || a[i].updatedAt !== b[i].updatedAt
              || a[i].running !== b[i].running
            ) return false
          }
          return true
        }

        function useSideChatRows(sessionId, archived) {
          const cacheRef = React.useRef({ sessionId: null, archived: null, list: null, rows: null })
          return React.useSyncExternalStore(
            subscribeSessions,
            () => {
              const list = ctx.sessions.list.getSnapshot()
              const cache = cacheRef.current
              if (
                cache.rows !== null
                && cache.sessionId === sessionId
                && cache.archived === archived
                && cache.list === list
              ) return cache.rows
              const ids = list?.ids ?? []
              const byId = list?.byId ?? {}
              const chats = listSideChats(ids, byId, archived, sessionId)
              const next = chats.map(child => ({
                id: child,
                title: byId[child]?.title ?? '',
                updatedAt: byId[child]?.updatedAt ?? 0,
                running: Boolean(byId[child]?.running),
              }))
              cache.sessionId = sessionId
              cache.archived = archived
              cache.list = list
              if (cache.rows !== null && sameSideChatRows(cache.rows, next)) return cache.rows
              cache.rows = next
              return next
            },
          )
        }

        function Trigger({ sessionId, useSessions, useWorkspaces, t }) {
          const archived = useWorkspaces(s => s.archivedSessionIds)
          const btwState = useBtw(sessionId)
          const summary = useSessions(s => {
            if (!canOpen(sessionId)) return ''
            const scope = prefix(sessionId)
            const hidden = new Set(archived)
            let count = 0
            let running = false
            for (const item of s.ids) {
              if (hidden.has(item)) continue
              const row = s.byId[item]
              if (!isChildSideChat(item, row, scope, sessionId)) continue
              count += 1
              if (row.running) running = true
            }
            return `${count}:${running ? 1 : 0}`
          })
          if (!summary) return null
          const [countText, runningText] = summary.split(':')
          const count = Number(countText)
          const running = runningText === '1'
          const label = count > 0 ? t('title') : t('newChat')
          const btwCount = btwState.turns.length
          return h('span', { className: 'sc-anchor', 'data-side-chat': '' },
            h('button', {
              type: 'button',
              className: 'sc-trigger',
              'data-active': btwState.open ? '' : undefined,
              'data-compact': btwCount > 0 || btwState.open ? undefined : '',
              title: t('btwTitle'),
              'aria-label': t('btwTitle'),
              'aria-expanded': btwState.open,
              onClick: () => btw.toggle(sessionId),
            },
            h(BtwIcon, { size: 14 }),
            h('span', { className: 'sc-label' }, t('btwLabel')),
            btwCount > 0 && h('span', { className: 'sc-count' }, btwCount),
            btwState.streaming && h('span', { className: 'sc-dot', 'aria-hidden': true })),
            h('button', {
              type: 'button',
              className: 'sc-trigger',
              'data-compact': count > 0 ? undefined : '',
              title: label,
              'aria-label': label,
              onClick: () => open({}),
            },
            h(SideChatIcon, { size: 14 }),
            count > 0 && h('span', { className: 'sc-label' }, t('title')),
            count > 0 && h('span', { className: 'sc-count' }, count),
            running && h('span', { className: 'sc-dot', 'aria-hidden': true })))
        }

        function TabTitle({ t }) {
          return h(React.Fragment, null, h(SideChatIcon, { size: 15, className: 'sc-tab-icon' }), t('title'))
        }

        function Selection({ sessionId, readText, clearSelection, dismiss, t }) {
          return h('span', { className: 'sc-sel-group' },
            h('button', {
              type: 'button', className: 'sc-selection',
              onPointerDown: event => event.preventDefault(),
              onClick: () => {
                const quote = readText()
                if (quote) { btw.open(sessionId, { quote }); clearSelection() }
                dismiss()
              },
            }, h(BtwIcon, { size: 14 }), t('btwAsk')),
            h('button', {
              type: 'button', className: 'sc-selection',
              onPointerDown: event => event.preventDefault(),
              onClick: () => {
                const quote = readText()
                if (quote) { open({ quote }); clearSelection() }
                dismiss()
              },
            }, h(SideChatIcon, { size: 14 }), t('ask')))
        }

        function formatTurnStat(turn, t) {
          const cache = turn.cache
          if (!cache) return null
          if (cache.hitRatio !== null && cache.cacheReadTokens > 0) {
            const pct = Math.round(cache.hitRatio * 100)
            return {
              badge: t('btwCacheHit').replace('{pct}', String(pct)),
              detail: t('btwCacheDetail')
                .replace('{read}', formatCount(cache.cacheReadTokens))
                .replace('{fresh}', formatCount(cache.inputTokens + cache.cacheWriteTokens))
                .replace('{out}', formatCount(cache.outputTokens)),
            }
          }
          return {
            badge: '',
            detail: t('btwTokensOnly')
              .replace('{fresh}', formatCount(cache.totalInputTokens))
              .replace('{out}', formatCount(cache.outputTokens)),
          }
        }

        function BtwDock({ sessionId, inputActions, t }) {
          const state = useBtw(sessionId)
          const inputRef = React.useRef(null)
          const bodyRef = React.useRef(null)
          const [copiedId, setCopiedId] = React.useState('')

          React.useEffect(() => {
            if (!state.open || !state.focusToken) return undefined
            const frame = requestAnimationFrame(() => inputRef.current?.focus())
            return () => cancelAnimationFrame(frame)
          }, [state.open, state.focusToken])

          React.useEffect(() => {
            if (!state.open) return
            const el = bodyRef.current
            if (el) el.scrollTop = el.scrollHeight
          }, [state.open, state.turns.length, state.streamText, state.streamReasoning])

          React.useEffect(() => {
            if (!copiedId) return undefined
            const timer = setTimeout(() => setCopiedId(''), 1800)
            return () => clearTimeout(timer)
          }, [copiedId])

          React.useEffect(() => {
            if (!state.notice) return undefined
            const timer = setTimeout(() => btw.patch(sessionId, { notice: '' }), 2200)
            return () => clearTimeout(timer)
          }, [sessionId, state.notice])

          if (!state.open || !canOpen(sessionId)) return null

          const latestTurn = state.turns.at(-1)
          const latestStat = latestTurn ? formatTurnStat(latestTurn, t) : null

          const copyReply = async turn => {
            if (!turn?.reply || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return
            try {
              await navigator.clipboard.writeText(turn.reply)
              setCopiedId(turn.id)
            } catch {}
          }

          const quoteToMainDraft = turn => {
            if (!turn?.reply || !inputActions) return
            const snippet = turn.reply.trim().split('\n').map(line => `> ${line}`).join('\n')
            const span = inputActions.captureInsertion()
            const lead = span.end > 0 ? '\n\n' : ''
            const ok = inputActions.insertText(`${lead}${snippet}\n\n`, { ...span, start: span.end })
            btw.patch(sessionId, { notice: ok ? t('btwInserted') : t('busyDraft') })
          }

          const promoteToSideChat = () => {
            const summary = state.turns.map(turn => `Q: ${turn.question}\nA: ${turn.reply}`).join('\n\n')
            const lastQ = state.turns.at(-1)?.question ?? ''
            open({
              quote: summary,
              draft: lastQ ? `${t('btwPromoteLead')} ${lastQ}` : t('btwPromoteLead'),
            })
            btw.close(sessionId)
          }

          const onSubmit = event => {
            event?.preventDefault()
            void btw.send(sessionId)
          }

          const onKeyDown = event => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === 'Escape' && !state.streaming) {
              event.preventDefault()
              btw.close(sessionId)
              return
            }
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              void btw.send(sessionId)
            }
          }

          return h('section', { className: 'sc-btw', 'aria-label': t('btwTitle') },
            h('div', { className: 'sc-btw-head' },
              h('span', { className: 'sc-btw-title' },
                h(BtwIcon, { size: 13 }),
                h('span', null, t('btwTitle'))),
              h('div', { className: 'sc-btw-meta' },
                state.route?.model && h('span', { className: 'sc-btw-pill', 'data-hide-narrow': '', title: `${state.route.provider}/${state.route.model}` }, state.route.model),
                latestStat?.badge && h('span', { className: 'sc-btw-pill', 'data-tone': 'cached', title: latestStat.detail }, latestStat.badge),
                state.mainAdvanced && !state.syncNext && h('span', { className: 'sc-btw-pill', 'data-tone': 'warn', 'data-hide-narrow': '' }, t('btwMainUpdated'))),
              h('div', { className: 'sc-btw-actions' },
                state.turns.length > 0 && state.mainAdvanced && h('button', {
                  type: 'button',
                  className: 'sc-btn sc-btw-mini',
                  'data-variant': state.syncNext ? 'outline' : undefined,
                  disabled: state.streaming,
                  onClick: () => btw.patch(sessionId, prev => ({ ...prev, syncNext: !prev.syncNext })),
                }, h(SyncIcon), h('span', { className: 'sc-btw-btn-label' }, t(state.syncNext ? 'btwSyncPending' : 'btwSync'))),
                state.turns.length > 0 && h('button', {
                  type: 'button',
                  className: 'sc-btn sc-btw-mini',
                  'data-variant': 'outline',
                  disabled: state.streaming,
                  title: t('btwPromote'),
                  onClick: promoteToSideChat,
                }, h(SideChatIcon, { size: 12 }), h('span', { className: 'sc-btw-btn-label' }, t('btwPromote'))),
                state.turns.length > 0 && h('button', {
                  type: 'button',
                  className: 'sc-icon-btn',
                  disabled: state.streaming,
                  title: t('btwClear'),
                  'aria-label': t('btwClear'),
                  onClick: () => void btw.reset(sessionId),
                }, h(TrashIcon)),
                h('button', {
                  type: 'button',
                  className: 'sc-icon-btn',
                  title: t('btwClose'),
                  'aria-label': t('btwClose'),
                  onClick: () => btw.close(sessionId),
                }, h(CloseIcon)))),
            h('div', { className: 'sc-btw-body', ref: bodyRef },
              state.turns.length === 0 && !state.streaming && h('p', { className: 'sc-btw-empty' }, t('btwIntro')),
              state.turns.map(turn => {
                const stat = formatTurnStat(turn, t)
                return h('div', { key: turn.id, className: 'sc-btw-turn' },
                  h('div', { className: 'sc-btw-q' },
                    turn.quote && h('div', { className: 'sc-btw-q-quote' }, turn.quote),
                    turn.question),
                  h('div', { className: 'sc-btw-a' },
                    turn.reasoning && h('details', { className: 'sc-btw-reason' },
                      h('summary', null, t('btwThinking')),
                      h('div', { className: 'sc-btw-reason-body' }, turn.reasoning)),
                    turn.reply && renderMarkdown(turn.reply),
                    turn.toolBlocked && h('div', { className: 'sc-btw-blocked' },
                      h('span', null, t('btwToolBlocked')),
                      h('button', {
                        type: 'button', className: 'sc-btn sc-btw-mini', 'data-variant': 'outline', onClick: promoteToSideChat,
                      }, t('btwPromote'))),
                    h('div', { className: 'sc-btw-foot' },
                      h('span', { className: 'sc-btw-stat' }, stat ? (stat.badge ? `${stat.badge} · ${stat.detail}` : stat.detail) : ''),
                      turn.reply && h('span', { className: 'sc-btw-turn-actions' },
                        h('button', {
                          type: 'button', className: 'sc-btn sc-btw-mini', onClick: () => void copyReply(turn),
                        }, h(CopyIcon), h('span', null, t(copiedId === turn.id ? 'btwCopied' : 'btwCopy'))),
                        inputActions && h('button', {
                          type: 'button', className: 'sc-btn sc-btw-mini', onClick: () => quoteToMainDraft(turn),
                        }, h(MentionIcon), h('span', null, t('btwInsertDraft')))))))
              }),
              state.streaming && h('div', { className: 'sc-btw-turn' },
                h('div', { className: 'sc-btw-q' },
                  state.streamQuote && h('div', { className: 'sc-btw-q-quote' }, state.streamQuote),
                  state.streamQuestion),
                h('div', { className: 'sc-btw-a' },
                  state.streamReasoning && h('details', { className: 'sc-btw-reason', open: !state.streamText },
                    h('summary', null, t('btwThinking')),
                    h('div', { className: 'sc-btw-reason-body' }, state.streamReasoning)),
                  state.streamText
                    ? renderMarkdown(state.streamText)
                    : h('span', { className: 'sc-btw-empty' }, t('btwStreaming'))))),
            state.notice && h('div', { className: 'sc-notice', 'data-tone': 'info', role: 'status' }, h('span', null, state.notice)),
            state.error && h('div', { className: 'sc-btw-err', role: 'alert' }, state.error),
            h('form', { className: 'sc-btw-form', onSubmit },
              state.quote && h('div', { className: 'sc-quote sc-btw-quote' },
                h('blockquote', { className: 'sc-quote-text' }, state.quote),
                h('button', {
                  type: 'button', className: 'sc-icon-btn', disabled: state.streaming,
                  'aria-label': t('removeQuote'), title: t('removeQuote'),
                  onClick: () => btw.patch(sessionId, { quote: '' }),
                }, h(CloseIcon))),
              h('div', { className: 'sc-btw-row' },
                h('textarea', {
                  ref: inputRef,
                  className: 'sc-btw-input',
                  rows: 1,
                  'aria-label': t('btwTitle'),
                  placeholder: t('btwPlaceholder'),
                  value: state.draft,
                  disabled: state.streaming,
                  onKeyDown,
                  onChange: event => btw.patch(sessionId, { draft: event.target.value }),
                }),
                state.streaming
                  ? h('button', {
                    type: 'button', className: 'sc-btn', 'data-variant': 'danger',
                    onClick: () => btw.stop(sessionId),
                  }, t('btwStop'))
                  : h('button', {
                    type: 'submit', className: 'sc-btn', 'data-variant': 'primary',
                    disabled: !state.draft.trim(),
                  }, t('btwSend')))))
        }

        function Conversation({ renderFactorySlot }) {
          return renderFactorySlot('conversation.content', { variant: 'embedded', phase: 'active', hero: false }, { slots: { views: fixedView } })
        }

        function Thread({ id, SessionProvider, renderSlot, t }) {
          const [reference, setReference] = React.useState(null)
          const [error, setError] = React.useState('')
          const [attempt, retry] = React.useReducer(value => value + 1, 0)
          React.useEffect(() => {
            let active = true
            let acquired
            const controller = new AbortController()
            setReference(null)
            setError('')
            async function attach() {
              acquired = ctx.sessions.retain(id, { source: KIND, facets: { conversation: true }, signal: controller.signal })
              await acquired.ready
              if (active) setReference(acquired)
            }
            attach().catch(cause => {
              acquired?.release()
              acquired = undefined
              if (active) setError(cause.message)
            })
            return () => { active = false; controller.abort(); acquired?.release() }
          }, [id, attempt])
          if (error) {
            return h('div', { className: 'sc-state', role: 'alert' },
              h('p', { className: 'sc-state-error' }, error),
              h('button', { type: 'button', className: 'sc-btn', 'data-variant': 'outline', onClick: retry }, t('retry')))
          }
          if (!reference) return h('div', { className: 'sc-state', role: 'status' }, t('loading'))
          return h(SessionProvider, { session: reference }, renderSlot(BODY, {}))
        }

        function Panel(props) {
          const { tab } = props.useTabInfo()
          return h(Desk, {
            ...props,
            key: props.sessionId,
            revision: tab.navigation.revision,
            navQuote: tab.navigation.params?.quote ?? '',
            navDraft: tab.navigation.params?.draft ?? '',
          })
        }

        function Desk({ sessionId, revision, navQuote, navDraft, useSessions, useWorkspaces, useProjection, inputActions, SessionProvider, renderSlot, t }) {
          const parentCwd = useSessions(s => s.byId[sessionId]?.cwd ?? '')
          const preset = useProjection('agentPreset')
          const listed = useSessions(s => s.phase === 'ready')
          const workspaces = useWorkspaces(s => s.items)
          const located = useWorkspaces(s => s.phase === 'ready')
          const archived = useWorkspaces(s => s.archivedSessionIds)
          const rows = useSideChatRows(sessionId, archived)
          const [id, setId] = React.useState(null)
          const [quote, setQuote] = React.useState(navQuote)
          const [question, setQuestion] = React.useState(navDraft)
          const [busy, setBusy] = React.useState(false)
          const [notice, setNotice] = React.useState(null)
          const pending = React.useRef(null)
          const lastRevision = React.useRef(revision)
          const inputRef = React.useRef(null)

          React.useEffect(() => {
            if (revision !== lastRevision.current) {
              lastRevision.current = revision
              if (!navQuote && !navDraft) return
              if (navQuote) setQuote(navQuote)
              if (navDraft) setQuestion(navDraft)
              setId(null)
              setNotice(null)
            } else if (!navQuote && !navDraft) {
              return
            }
            requestAnimationFrame(() => inputRef.current?.focus())
          }, [revision, navQuote, navDraft])

          React.useEffect(() => {
            if (notice?.tone !== 'info') return undefined
            const timer = setTimeout(() => setNotice(null), notice.undoId ? 8000 : 2600)
            return () => clearTimeout(timer)
          }, [notice])

          const rowById = new Map(rows.map(row => [row.id, row]))
          const lookup = child => rowById.get(child) ?? ctx.sessions.list.getSnapshot()?.byId?.[child]
          const label = child => lookup(child)?.title || t('untitled')
          const show = child => { setId(child); setNotice(null) }
          const ready = listed && located
          const active = id ? lookup(id) : undefined

          async function start(event) {
            event?.preventDefault()
            const trimmed = question.trim()
            if (busy || !ready || !trimmed) return
            setBusy(true); setNotice(null)
            try {
              const parentWorkspace = workspaces.find(item => item.sessionIds.includes(sessionId))
              if (!pending.current) {
                let childId
                let forked = false
                if (typeof ctx.sessions.fork === 'function') {
                  try {
                    childId = await ctx.sessions.fork({
                      sessionId,
                      origin: 'side',
                      increaseTitle: true,
                      onCreated: createdId => { childId = createdId },
                    })
                    forked = true
                  } catch (forkError) {
                    if (childId !== undefined) {
                      forked = true
                    } else if (!isForkUnavailable(forkError)) {
                      throw forkError
                    }
                  }
                }
                if (childId !== undefined && forked) {
                  await syncForkModel(sessionId, childId)
                }
                if (childId === undefined) {
                  if (!preset) throw new Error(t('missingPreset'))
                  childId = await ctx.sessions.create({
                    sessionId: prefix(sessionId) + nonce(),
                    agentPreset: preset,
                    ...(parentWorkspace ? { workspaceId: parentWorkspace.workspaceId } : parentCwd ? { cwd: parentCwd } : {}),
                  })
                }
                pending.current = { id: childId, forked }
              }
              const { id: child, forked } = pending.current
              const prompt = forked ? buildForkPrompt(quote, trimmed) : buildPrompt(sessionId, t('main'), quote, trimmed)
              await ctx.sessions.using(child, { source: KIND }, async ref => {
                const result = await ref.binding.session.prompt([{ type: 'text', text: prompt }], 'queue')
                if (!result.ok) throw new Error(result.error.message)
              })
              pending.current = null
              setQuote(''); setQuestion(''); show(child)
            } catch (cause) { setNotice({ tone: 'error', text: cause.message }) }
            finally { setBusy(false) }
          }

          function onKeyDown(event) {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              void start()
            }
          }

          function bring() {
            const span = inputActions.captureInsertion()
            const lead = span.end > 0 ? ' ' : ''
            const added = inputActions.insertText(`${lead}${mention(id, label(id))} `, { ...span, start: span.end })
            setNotice({ tone: added ? 'info' : 'error', text: t(added ? 'added' : 'busyDraft') })
          }

          async function archive() {
            const targetId = id
            const targetName = label(targetId)
            setBusy(true); setNotice(null)
            try {
              await ctx.workspaces.archiveSession(targetId)
              show(null)
              const menus = ctx.get?.('contextMenus')
              const toastText = t('archived').replace('{name}', targetName)
              if (menus?.notify && typeof ctx.workspaces.unarchiveSession === 'function') {
                menus.notify(toastText, true, {
                  label: t('undo'),
                  failureLabel: t('undoFailed'),
                  run: async () => {
                    await ctx.workspaces.unarchiveSession(targetId)
                    show(targetId)
                  },
                })
              } else {
                setNotice({ tone: 'info', text: toastText, undoId: targetId })
              }
            }
            catch (cause) { setNotice({ tone: 'error', text: cause.message }) }
            finally { setBusy(false) }
          }

          async function restoreArchived(targetId) {
            if (typeof ctx.workspaces.unarchiveSession !== 'function') return
            setBusy(true)
            try {
              await ctx.workspaces.unarchiveSession(targetId)
              setNotice({ tone: 'info', text: t('restored') })
              show(targetId)
            } catch (cause) {
              setNotice({ tone: 'error', text: cause.message })
            } finally {
              setBusy(false)
            }
          }

          const noticeBar = notice && h('div', {
            className: 'sc-notice', 'data-tone': notice.tone, role: notice.tone === 'error' ? 'alert' : 'status',
          },
          h('span', null, notice.text),
          notice.undoId && h('button', {
            type: 'button', className: 'sc-btn', disabled: busy, onClick: () => restoreArchived(notice.undoId),
          }, t('undo')),
          notice.tone === 'error' && h('button', {
            type: 'button', className: 'sc-icon-btn', 'aria-label': t('dismiss'), onClick: () => setNotice(null),
          }, h(CloseIcon)))

          return h('section', { className: 'sc-page', 'aria-label': t('title') },
            id && h('div', { className: 'sc-bar' },
              h('button', {
                type: 'button', className: 'sc-btn', disabled: busy, 'aria-label': t('back'), title: t('back'),
                onClick: () => show(null),
              }, h(BackIcon), h('span', null, t('backShort'))),
              h('div', { className: 'sc-bar-title', title: label(id) },
                active?.running && h('span', { className: 'sc-dot', 'aria-hidden': true }),
                h('span', { className: 'sc-ellipsis' }, label(id))),
              h('div', { className: 'sc-bar-actions' },
                h('button', {
                  type: 'button', className: 'sc-btn', 'data-variant': 'outline', disabled: busy, 'aria-label': t('bring'), title: t('bring'), onClick: bring,
                }, h(MentionIcon), h('span', { className: 'sc-bring-text' }, t('bring'))),
                h('button', {
                  type: 'button', className: 'sc-icon-btn', 'data-danger': '', disabled: busy || active?.running,
                  'aria-label': t('archive'), title: t('archive'), onClick: archive,
                }, h(ArchiveIcon)))),
            noticeBar,
            id ? h('div', { className: 'sc-body' }, h(Thread, { key: id, id, SessionProvider, renderSlot, t }))
              : h('div', { className: 'sc-list' },
                h('div', { className: 'sc-section' },
                  h('h3', { className: 'sc-heading' }, t('newChat')),
                  h('p', { className: 'sc-intro' }, t('intro')),
                  h('form', { className: 'sc-compose', onSubmit: start },
                    quote && h('div', { className: 'sc-quote' },
                      h('blockquote', { className: 'sc-quote-text' }, quote),
                      h('button', {
                        type: 'button', className: 'sc-icon-btn', disabled: busy, 'aria-label': t('removeQuote'),
                        title: t('removeQuote'), onClick: () => setQuote(''),
                      }, h(CloseIcon))),
                    h('textarea', {
                      ref: inputRef, 'aria-label': t('question'), placeholder: t('question'),
                      value: question, disabled: busy, onKeyDown,
                      onChange: event => setQuestion(event.target.value),
                    }),
                    h('div', { className: 'sc-compose-foot' },
                      h('div', { className: 'sc-compose-left' },
                        !quote && h('button', {
                          type: 'button',
                          className: 'sc-btn',
                          disabled: busy,
                          onMouseDown: event => event.preventDefault(),
                          onClick: () => {
                            const picked = typeof window !== 'undefined' ? window.getSelection?.()?.toString().trim() ?? '' : ''
                            if (picked) { setQuote(picked); setNotice(null) }
                            else setNotice({ tone: 'info', text: t('noSelection') })
                          },
                        }, t('quoteSelection')),
                        h('span', { className: 'sc-hint' }, isMac ? '⌘↵' : 'Ctrl+↵')),
                      h('button', {
                        type: 'submit', className: 'sc-btn', 'data-variant': 'primary',
                        disabled: busy || !ready || !question.trim(),
                      }, t('send'))))),
                h('div', { className: 'sc-section' },
                  h('h3', { className: 'sc-heading' },
                    t('history'),
                    rows.length > 0 && h('span', { className: 'sc-count' }, rows.length)),
                  rows.length
                    ? h('ul', { className: 'sc-rows' }, rows.map(row => {
                      const time = formatAgo(row.updatedAt, t)
                      return h('li', { key: row.id },
                        h('button', { type: 'button', className: 'sc-row', disabled: busy, onClick: () => show(row.id) },
                          row.running ? h('span', { className: 'sc-dot', 'aria-hidden': true }) : h(SideChatIcon, { size: 14, className: 'sc-row-icon' }),
                          h('span', { className: 'sc-row-title sc-ellipsis' }, row.title || t('untitled')),
                          time && h('span', { className: 'sc-row-time' }, time),
                          h(ChevronIcon, { className: 'sc-row-chev' })))
                    }))
                    : h('div', { className: 'sc-empty' }, h(SideChatIcon, { size: 20 }), h('p', null, t(ready ? 'empty' : 'workspace'))))))
        }

        ctx.inject(['commandUi'], scope => {
          scope.effect(() => {
            const spec = {
              label: () => translate('title'),
              description: () => translate('ask'),
              available: session => canOpen(session.sessionId),
              ui: { kind: 'action', run: () => open({}) },
            }
            try {
              return scope.commandUi.register({ name: 'side', ...spec })
            } catch (error) {
              if (!String(error?.message ?? error).includes('duplicate contribution')) throw error
              return scope.commandUi.register({ name: 'side-chat', ...spec })
            }
          })
          scope.effect(() => {
            const spec = {
              label: () => translate('btwTitle'),
              description: () => translate('btwDesc'),
              available: session => canOpen(session.sessionId),
              ui: { kind: 'action', run: session => btw.open(session.sessionId) },
            }
            try {
              return scope.commandUi.register({ name: 'btw', ...spec })
            } catch (error) {
              if (!String(error?.message ?? error).includes('duplicate contribution')) throw error
              return scope.commandUi.register({ name: 'side-btw', ...spec })
            }
          })
        })
        ctx.effect(() => ctx.sidebarRightTabs.register({ id: KIND, kind: KIND, keepMounted: true, title: () => translate('title') }))
        ctx.effect(() => ctx.uiConversation.interactions.register({
          id: KIND,
          onInteraction(request) {
            const allowTouchSelection = request.trigger === 'selection'
              && typeof window !== 'undefined'
              && typeof window.matchMedia === 'function'
              && window.matchMedia('(hover: none), (pointer: coarse)').matches
            if ((request.trigger !== 'contextmenu' && !allowTouchSelection) || !request.hasSelection || !canOpen(request.sessionId) || !request.readText()) return
            if (request.trigger === 'contextmenu') request.preventDefault()
            request.open()
          },
        }))
        ctx.effect(() => {
          if (typeof window === 'undefined') return undefined
          const bus = {
            label: () => translate('ask'),
            canAsk: sessionId => canOpen(sessionId),
            ask: quote => open(quote ? { quote } : {}),
            btw: (sessionId, quote) => btw.open(sessionId, quote ? { quote } : {}),
          }
          window.__DSH_SIDE_CHAT__ = bus
          return () => { if (window.__DSH_SIDE_CHAT__ === bus) delete window.__DSH_SIDE_CHAT__ }
        }, 'side-chat: selection bus')
        ctx.slots.inject('conversation.chat.text-interaction', () => ctx.slots.register({ name: 'conversation.chat.text-interaction', key: KIND, locale: NS }, Selection))
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({ name: 'conversation.composer.dock', id: KIND, order: 10, locale: NS }, Trigger))
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({ name: 'conversation.input.dock', id: 'btw', order: 5, locale: NS }, BtwDock))
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: KIND, locale: NS, children: { [BODY]: { kind: 'single', scope: 'session' } } }, Panel))
        ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: KIND, locale: NS }, TabTitle))
        ctx.slots.inject(BODY, () => ctx.slots.register({ name: BODY }, Conversation))
      },
      _internal: { encodeId, prefix, isSide, mention, buildPrompt, listSideChats },
    }
  },
})
