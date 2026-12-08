export const CSS = `
.dma-entry.dma-entry{height:28px;padding:0 8px;color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap}
.dma-dialog.dma-dialog{width:min(780px,calc(100vw - 40px));max-height:min(800px,calc(100dvh - 48px));overflow:hidden;font-size:14px;line-height:1.6}
.dma-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.dma-dialog *,.dma-settings,.dma-settings *{box-sizing:border-box}
.dma-copy{position:fixed;width:1px;height:1px;opacity:0;pointer-events:none}
.dma-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:12px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dma-toolbar-actions{display:flex;align-items:center;gap:4px;margin-left:auto}
.dma-toggle-active.dma-toggle-active{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary)}
.dma-note{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.dma-output{display:flex;flex-direction:column;gap:16px;min-width:0;padding:16px 0 4px}
.dma-settings{display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0;color:var(--dsw-alias-label-primary)}
.dma-settings-header{display:flex;align-items:center;justify-content:space-between;gap:12px}
.dma-settings-header>div{min-width:0}
.dma-settings-header>button{white-space:nowrap;flex-shrink:0}
.dma-settings-header h2{margin:0;font-size:18px;font-weight:600;line-height:24px}
.dma-settings-header p{margin:4px 0 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dma-dialog .dma-settings{margin-top:14px}
.dma-settings-group h3{margin:4px 0 6px;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dma-fields{padding:14px 16px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}
.dma-field{display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,55%);align-items:center;gap:12px;min-width:0;font-size:13px;line-height:20px}
.dma-field+.dma-field{margin-top:12px;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dma-select-menu{width:100%;min-width:0}
.dma-select-btn.dma-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.dma-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dma-select-chev{flex:none;color:var(--dsw-alias-label-tertiary)}
.dma-buttons{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px}
.dma-error{margin:0;padding:10px 12px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 24%,transparent);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}
.dma-status{display:inline-flex;align-items:center;gap:7px;min-height:20px;margin:0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dma-status-dot{width:6px;height:6px;flex:none;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-tertiary)}
.dma-status.is-busy .dma-status-dot{width:12px;height:12px;border:1.5px solid var(--dsw-alias-border-l3);border-top-color:var(--dsw-alias-label-secondary);background:transparent;animation:dma-spin .8s linear infinite}
.dma-result{margin:0;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:14px;line-height:1.8;user-select:text}
.dma-markdown{white-space:normal}
.dma-markdown p,.dma-markdown ul,.dma-markdown ol,.dma-markdown blockquote,.dma-markdown pre,.dma-markdown .dma-table{margin:16px 0}
.dma-markdown h1,.dma-markdown h2,.dma-markdown h3,.dma-markdown h4,.dma-markdown h5,.dma-markdown h6{margin:24px 0 12px;font-weight:600;line-height:1.4;letter-spacing:-.015em}
.dma-markdown h1{font-size:24px}.dma-markdown h2{font-size:21px}.dma-markdown h3{font-size:18px}.dma-markdown h4{font-size:16px}.dma-markdown h5,.dma-markdown h6{font-size:14px}
.dma-markdown>:first-child{margin-top:0}.dma-markdown>:last-child{margin-bottom:0}
.dma-markdown ul,.dma-markdown ol{padding-left:24px}.dma-markdown li+li{margin-top:5px}.dma-markdown li>p{margin:8px 0}.dma-markdown li>ul,.dma-markdown li>ol{margin:6px 0}
.dma-markdown .contains-task-list{list-style:none;padding-left:4px}.dma-markdown .task-list-item input{margin-right:8px;accent-color:var(--dsw-alias-brand-primary)}
.dma-markdown blockquote{padding:2px 0 2px 14px;border-left:3px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary)}.dma-markdown blockquote>:first-child{margin-top:0}.dma-markdown blockquote>:last-child{margin-bottom:0}
.dma-markdown code{padding:2px 5px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-module-platform);font:12px/1.7 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}
.dma-markdown pre{max-width:100%;padding:14px 16px;overflow-x:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-module-platform);white-space:pre;overflow-wrap:normal}
.dma-markdown pre code{padding:0;border-radius:0;background:transparent;font-size:12px}
.dma-markdown a{color:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));text-decoration:underline;text-underline-offset:3px}
.dma-markdown hr{margin:24px 0;border:0;border-top:.5px solid var(--dsw-alias-border-l2)}
.dma-table{max-width:100%;overflow-x:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px)}
.dma-markdown table{width:100%;border-collapse:collapse;font-size:13px;line-height:1.7}
.dma-markdown th,.dma-markdown td{padding:9px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);text-align:left;vertical-align:top}
.dma-markdown th{background:var(--dsw-alias-bg-module-platform);font-weight:500}.dma-markdown tr:last-child td{border-bottom:0}
.dma-markdown a:focus-visible,.dma-markdown pre:focus-visible,.dma-table:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dma-skeleton{display:flex;flex-direction:column;gap:12px;min-height:120px;padding:12px 0}
.dma-skeleton span{height:10px;width:100%;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-skeleton);animation:dma-pulse 1.6s ease-in-out infinite}
.dma-skeleton span:nth-child(2){width:88%}.dma-skeleton span:nth-child(3){width:63%}
.dma-source-details{padding-top:14px;border-top:.5px solid var(--dsw-alias-border-l1)}
.dma-source-body{display:flex;flex-direction:column;gap:10px;margin-top:8px}
.dma-source-code.dma-source-code,.dma-source-code.dma-source-code:not(:last-child){margin:0}
.dma-source-code pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.dma-source-label{margin-top:4px}
@media(hover:hover){.dma-entry{opacity:.45;transition:opacity 120ms ease}[data-turn-tail]:is(:hover,:focus-within) .dma-entry,.dma-entry:is(:hover,:focus-visible){opacity:1}}
@media(hover:none){.dma-entry{opacity:1}}
@keyframes dma-spin{to{transform:rotate(360deg)}}@keyframes dma-pulse{50%{opacity:.4}}
@media(prefers-reduced-motion:reduce){.dma-status-dot,.dma-skeleton span{animation:none}.dma-entry{transition:none}}
@media(max-width:767px){.dma-dialog.dma-dialog{width:calc(100vw - 24px);max-height:calc(100dvh - 24px - env(safe-area-inset-bottom,0px));margin-bottom:env(safe-area-inset-bottom,0px);border-radius:var(--dsw-radius-xl,16px)}.dma-settings-header{flex-wrap:wrap}.dma-field{grid-template-columns:minmax(0,1fr);gap:6px}}
@media(pointer:coarse){.dma-settings button{min-height:44px}.dma-select-btn.dma-select-btn{font-size:16px}}
.dma-tv{display:flex;flex-direction:column}
.dma-tv-row{min-width:0}
.dma-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-label-caption)}
.dma-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dma-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.dma-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dma-tv-body{display:flex;flex-direction:column;min-width:0}
.dma-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.dma-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.dma-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.dma-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.dma-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.dma-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.dma-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.dma-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
`
