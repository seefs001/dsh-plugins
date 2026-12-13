export const EDITOR_CSS = `
.mme-shell{container:mme-shell / inline-size;display:flex;flex-direction:column;flex:1 1 auto;min-width:0;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mme-shell [hidden]{display:none !important}
.mme-sticky-head{position:sticky;top:0;z-index:34;flex:none;background:var(--dsw-alias-bg-base);will-change:transform}
.mme-topbar{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;padding:7px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);box-sizing:border-box}
.mme-topbar-left,.mme-topbar-right{display:flex;align-items:center;gap:8px;min-width:0}
.mme-topbar-left{flex:1 1 auto}
.mme-topbar-right{flex:none}
.mme-topbar-sep{width:.5px;height:16px;background:var(--dsw-alias-border-l2);flex:none}
.mme-ver-badge{font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);padding:2px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l1);flex:none}
.mme-dirty-dot{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:500;color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));padding:2px 8px;border-radius:999px;background:var(--dsw-alias-state-warn-tertiary);flex:none}
.mme-dirty-dot::before{content:'';width:5.5px;height:5.5px;border-radius:999px;background:var(--dsw-alias-state-warn-primary)}
.mme-stat-pill{font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);padding:0 4px;flex:none}
.mme-stat-pill.is-warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}
.mme-stat-pill.is-err{color:var(--dsw-alias-state-error-primary);font-weight:600}

.mme-mode-switch{display:inline-flex;align-items:center;gap:2px;padding:2px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1);flex:none}
.mme-mode-btn{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 10px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:500 12px/1 inherit;cursor:pointer;transition:background-color 120ms,color 120ms,border-color 120ms,box-shadow 120ms}
.mme-mode-btn.is-active{background:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 25%,transparent)}
.mme-mode-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}

.mme-fmtbar{border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.mme-fmtbar-inner{overscroll-behavior:contain;display:flex;align-items:center;gap:2px;max-width:var(--mme-paper-w,920px);margin:0 auto;padding:5px 24px;overflow-x:auto;scrollbar-width:none;box-sizing:border-box}
.mme-fmtbar-inner::-webkit-scrollbar{display:none}
.mme-fmt-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:28px;height:28px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:500 12px/1 inherit;cursor:pointer;transition:background-color 110ms,color 110ms}
.mme-fmt-btn.is-label{padding:0 8px}
.mme-fmt-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.mme-fmt-btn:disabled{opacity:.38;cursor:default}
.mme-fmt-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.mme-fmt-sep{flex:none;width:.5px;height:16px;margin:0 5px;background:var(--dsw-alias-border-l2)}
.mme-fmt-spacer{flex:1 1 auto;min-width:6px}

.mme-banner{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-error-primary);font-size:12.5px;flex-wrap:wrap}

.mme-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:26px 24px 120px;box-sizing:border-box}
.mme-paper{position:relative;width:100%;max-width:var(--mme-paper-w,920px);margin:0 auto;padding:6px 24px 80px;box-sizing:border-box}
.mme-title-wrap{margin:0 0 22px;padding-bottom:14px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mme-title-input{display:block;width:100%;margin:0;padding:0;border:0;outline:none;resize:none;overflow:hidden;background:transparent;color:var(--dsw-alias-label-primary);font:680 26px/1.3 inherit;letter-spacing:-.02em;box-sizing:border-box}
.mme-title-input::placeholder{color:var(--dsw-alias-label-tertiary);font-weight:600}

.mme-canvas{position:relative;min-height:380px;padding-left:48px;margin-left:-48px;box-sizing:border-box}
.mme-canvas.is-hidden{display:none}
.mme-canvas.is-dragging{user-select:none;-webkit-user-select:none;cursor:grabbing}
.mme-pm{min-height:380px;outline:none;color:var(--dsw-alias-label-primary);font:var(--dsw-font-markdown-base,15px/1.75 inherit)}
.mme-pm .ProseMirror{min-height:380px;outline:none;overflow-wrap:anywhere;word-break:break-word}
.mme-pm .ProseMirror>*:first-child{margin-top:0}
.mme-pm .ProseMirror p{margin:0 0 12px}
.mme-pm .ProseMirror strong{font-weight:600}
.mme-pm .ProseMirror h1{margin:28px 0 12px;font:var(--dsw-font-markdown-h1,700 1.68em/1.3 inherit);letter-spacing:-.02em;color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror h2{margin:24px 0 10px;font:var(--dsw-font-markdown-h2,650 1.34em/1.35 inherit);letter-spacing:-.015em;color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror h3{margin:20px 0 8px;font:var(--dsw-font-markdown-h3,620 1.12em/1.42 inherit);color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror h4{margin:16px 0 6px;font:var(--dsw-font-markdown-h4,600 1em/1.48 inherit);color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror ul,.mme-pm .ProseMirror ol{margin:8px 0 14px;padding-left:22px}
.mme-pm .ProseMirror li{margin:4px 0}
.mme-pm .ProseMirror li::marker{color:var(--dsw-alias-label-secondary)}
.mme-pm .ProseMirror li>p{margin:0 0 4px}
.mme-pm .ProseMirror li>p:last-child{margin-bottom:0}
.mme-pm .ProseMirror ul[data-type="taskList"]{list-style:none;padding-left:0}
.mme-pm .ProseMirror ul[data-type="taskList"] li{display:flex;align-items:flex-start;gap:9px;margin:6px 0}
.mme-pm .ProseMirror ul[data-type="taskList"] li>label{flex:none;display:inline-flex;align-items:center;margin-top:4px;cursor:pointer;user-select:none}
.mme-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]{appearance:none;-webkit-appearance:none;width:16px;height:16px;margin:0;border:1.25px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-base);cursor:pointer;position:relative;transition:background-color 120ms,border-color 120ms}
.mme-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]:checked{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}
.mme-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]:checked::after{content:'';position:absolute;left:4.5px;top:1.5px;width:4px;height:8px;border:solid var(--dsw-alias-label-on-color);border-width:0 1.75px 1.75px 0;transform:rotate(45deg)}
.mme-pm .ProseMirror ul[data-type="taskList"] li>div{flex:1 1 auto;min-width:0}
.mme-pm .ProseMirror ul[data-type="taskList"] li[data-checked="true"]>div>p:first-child{color:var(--dsw-alias-label-tertiary);text-decoration:line-through;text-decoration-color:var(--dsw-alias-border-l3,var(--dsw-alias-label-tertiary))}
.mme-pm .ProseMirror blockquote{margin:14px 0 16px;padding:3px 0 3px 16px;border-left:2.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-label-tertiary));color:var(--dsw-alias-label-secondary)}
.mme-pm .ProseMirror blockquote>p:last-child{margin-bottom:0}

.mme-pm .ProseMirror .mme-callout{position:relative;margin:16px 0;padding:32px 16px 13px;border:.5px solid color-mix(in srgb,var(--mme-co-accent,var(--dsw-alias-state-business-primary)) 22%,var(--dsw-alias-border-l1));border-left:3px solid var(--mme-co-accent,var(--dsw-alias-state-business-primary));border-radius:var(--dsw-radius-md,10px);background:color-mix(in srgb,var(--mme-co-accent,var(--dsw-alias-state-business-primary)) 6%,var(--dsw-alias-bg-layer-1));--mme-co-accent:var(--dsw-alias-state-business-primary)}
.mme-pm .ProseMirror .mme-callout::before{content:var(--mme-co-note,'Note');position:absolute;left:16px;top:10px;font-size:11px;font-weight:600;letter-spacing:.03em;color:var(--mme-co-accent);pointer-events:none;user-select:none}
.mme-pm .ProseMirror .mme-callout[data-callout="tip"]{--mme-co-accent:var(--dsw-alias-state-success-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="tip"]::before{content:var(--mme-co-tip,'Tip')}
.mme-pm .ProseMirror .mme-callout[data-callout="warning"]{--mme-co-accent:var(--dsw-alias-state-warn-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="warning"]::before{content:var(--mme-co-warning,'Warning')}
.mme-pm .ProseMirror .mme-callout[data-callout="important"]{--mme-co-accent:var(--dsw-alias-state-error-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="important"]::before{content:var(--mme-co-important,'Important')}
.mme-pm .ProseMirror .mme-callout[data-callout="caution"]{--mme-co-accent:var(--dsw-alias-state-error-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="caution"]::before{content:var(--mme-co-caution,'Caution')}
.mme-pm .ProseMirror .mme-callout>*:last-child{margin-bottom:0}

.mme-pm .ProseMirror pre{position:relative;margin:16px 0;padding:40px 18px 16px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font:13px/1.6 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);overflow-x:auto;tab-size:2}
.mme-pm .ProseMirror pre::before{content:attr(data-language);position:absolute;top:0;left:0;right:0;height:30px;padding:0 16px;display:flex;align-items:center;border-bottom:.5px solid var(--dsw-alias-border-l1);font:500 11px/1 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-label-tertiary);letter-spacing:.02em;pointer-events:none;user-select:none}
.mme-pm .ProseMirror pre code{display:block;padding:0;border:0;background:transparent;font:inherit;color:inherit;border-radius:0}
.mme-pm .ProseMirror :not(pre)>code{padding:1px 5px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-markdown-inline-code,var(--dsw-alias-bg-layer-2));font:.875em var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror mark{padding:1px 4px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-state-warn-tertiary);color:inherit}
.mme-pm .ProseMirror a{color:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));font-weight:500;text-decoration:underline dotted;text-underline-offset:3px}
.mme-pm .ProseMirror hr{margin:24px 0;border:0;height:.5px;background:var(--dsw-alias-border-l2)}
.mme-pm .ProseMirror img{display:block;max-width:100%;height:auto;margin:14px 0;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l1)}

.mme-pm .ProseMirror .tableWrapper{margin:16px 0;overflow-x:auto;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base)}
.mme-pm .ProseMirror table{width:100%;margin:0;border-collapse:collapse;table-layout:auto}
.mme-pm .ProseMirror th,.mme-pm .ProseMirror td{position:relative;min-width:88px;padding:9px 13px;border-right:.5px solid var(--dsw-alias-border-l1);border-bottom:.5px solid var(--dsw-alias-border-l1);vertical-align:top;text-align:left;box-sizing:border-box;font-size:14px;line-height:1.55}
.mme-pm .ProseMirror tr>*:last-child{border-right:0}
.mme-pm .ProseMirror tbody tr:last-child>*{border-bottom:0}
.mme-pm .ProseMirror th{font-weight:600;font-size:13px;background:var(--dsw-alias-bg-layer-1);border-bottom:.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror th>p,.mme-pm .ProseMirror td>p{margin:0}
.mme-pm .ProseMirror .selectedCell::after{content:'';position:absolute;inset:0;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 13%,transparent);pointer-events:none}
.mme-pm .ProseMirror .is-editor-empty:first-child::before,.mme-pm .ProseMirror p.is-empty::before{content:attr(data-placeholder);float:left;height:0;color:var(--dsw-alias-label-tertiary);pointer-events:none}

.mme-gutter{position:absolute;left:0;z-index:12;display:inline-flex;align-items:center;gap:2px;width:44px;height:24px;opacity:.88;transition:top 80ms ease-out,opacity 120ms ease;box-sizing:border-box}
.mme-gutter-btn{display:inline-flex;align-items:center;justify-content:center;width:20px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 110ms,color 110ms}
.mme-gutter-btn.is-drag{cursor:grab;touch-action:none}
.mme-gutter-btn.is-drag:active{cursor:grabbing}
.mme-drop-line{position:absolute;left:44px;right:0;height:2px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:20}
.mme-drop-line::before{content:'';position:absolute;left:-3px;top:-2.5px;width:7px;height:7px;border-radius:999px;background:var(--dsw-alias-state-business-primary)}

.mme-block-ctx{position:absolute;right:0;z-index:18;display:inline-flex;align-items:center;gap:3px;box-sizing:border-box}
.mme-block-ctx.is-code{right:8px;height:24px}
.mme-block-ctx.is-callout{right:10px;height:22px;gap:5px}
.mme-block-ctx.is-table{padding:3px 4px;border:0;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent)}
.mme-ctx-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:22px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:500 11.5px/1 inherit;cursor:pointer;transition:background-color 110ms,color 110ms}
.mme-ctx-btn.is-danger{color:var(--dsw-alias-state-error-primary)}
.mme-ctx-sep{width:.5px;height:14px;margin:0 2px;background:var(--dsw-alias-border-l2)}
.mme-tone-dot{width:13px;height:13px;padding:0;border:1.5px solid transparent;border-radius:999px;background:var(--tone);cursor:pointer;transition:transform 110ms,box-shadow 110ms}
.mme-tone-dot.is-active{box-shadow:0 0 0 1.5px var(--dsw-alias-bg-base),0 0 0 3px var(--tone);transform:scale(1.08)}

.mme-bubble{overscroll-behavior:contain;position:fixed;z-index:65;display:inline-flex;align-items:center;gap:2px;padding:4px 5px;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);transform:translateX(-50%);max-width:calc(100vw - 24px)}
.mme-bubble-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:28px;height:28px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:500 12px/1 inherit;cursor:pointer;transition:background-color 110ms,color 110ms}
.mme-bubble-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.mme-bubble-sep{width:.5px;height:16px;margin:0 3px;background:var(--dsw-alias-border-l2);flex:none}
.mme-link-row{display:flex;align-items:center;gap:4px;padding:2px}
.mme-link-in{width:220px;max-width:52vw;height:26px;padding:0 9px;border:.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;outline:none}
.mme-link-in:focus{border-color:var(--dsw-alias-state-business-primary)}

.mme-slash{position:fixed;z-index:70;width:min(316px,calc(100vw - 24px));max-height:min(348px,60dvh);display:flex;flex-direction:column;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);overflow:hidden}
.mme-slash-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border-bottom:.5px solid var(--dsw-alias-border-l1);font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-tertiary)}
.mme-slash-list{overscroll-behavior:contain;overflow-y:auto;padding:5px 5px max(5px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:1px}
.mme-slash-group{padding:6px 8px 3px;font-size:10.5px;font-weight:600;letter-spacing:.03em;color:var(--dsw-alias-label-tertiary)}
.mme-slash-group:first-child{padding-top:2px}
.mme-slash-item{display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;transition:background-color 90ms}
.mme-slash-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
.mme-slash-badge{flex:none;width:28px;height:28px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center}
.mme-slash-meta{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.mme-slash-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.mme-slash-desc{min-width:0;font-size:11.5px;color:var(--dsw-alias-label-tertiary);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mme-slash-kbd{flex:none;font:500 10.5px/1 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary);padding:3px 5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-layer-1)}
.mme-slash-empty{padding:16px 12px;font-size:12.5px;color:var(--dsw-alias-label-tertiary);text-align:center}

.mme-block-menu{position:fixed;z-index:72;width:216px;max-height:min(360px,60dvh);overscroll-behavior:contain;overflow-y:auto;padding:5px 5px max(5px,env(safe-area-inset-bottom));border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:1px}
.mme-block-menu-lbl{padding:5px 8px 3px;font-size:10.5px;font-weight:600;letter-spacing:.03em;color:var(--dsw-alias-label-tertiary)}
.mme-block-menu-sep{height:.5px;margin:4px 4px;background:var(--dsw-alias-border-l1)}
.mme-block-menu-btn{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;transition:background-color 90ms}
.mme-block-menu-btn.is-danger{color:var(--dsw-alias-state-error-primary)}

.mme-source-card{display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-layer-1));overflow:hidden}
.mme-source-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-wrap:wrap}
.mme-source-group{display:flex;align-items:center;gap:3px;min-width:0;flex-wrap:wrap}
.mme-source-tag{font:600 11px/1 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary);letter-spacing:.02em;padding-right:6px}
.mme-source-ta{display:block;width:100%;min-height:460px;padding:18px 20px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:13.5px/1.7 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);tab-size:2;resize:none;outline:none;box-sizing:border-box;overflow:hidden}
.mme-source-ta::placeholder{color:var(--dsw-alias-label-tertiary)}
.mme-source-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 14px;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}

@media (prefers-reduced-motion:reduce){
  .mme-shell *,.mme-bubble *,.mme-slash *,.mme-block-menu *{transition:none;animation:none}
}
@media (pointer:coarse){
  .mme-fmt-btn,.mme-mode-btn,.mme-bubble-btn,.mme-slash-item,.mme-block-menu-btn{min-height:36px;min-width:36px}
}
@media (hover:hover){
  .mme-gutter-btn:hover,.mme-fmt-btn:not(:disabled):hover,.mme-bubble-btn:hover,.mme-slash-item:hover,.mme-block-menu-btn:hover,.mme-ctx-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .mme-mode-btn:not(.is-active):hover{color:var(--dsw-alias-label-primary)}
  .mme-block-menu-btn.is-danger:hover,.mme-ctx-btn.is-danger:hover{color:var(--dsw-alias-state-error-primary)}
  .mme-gutter:hover{opacity:1}
}
@container mme-shell (max-width:760px){
  .mme-topbar{padding:6px 12px;gap:6px;flex-wrap:wrap}
  .mme-stat-pill{display:none}
  .mme-fmtbar-inner{padding:5px 12px}
  .mme-scroll{padding:16px 12px 84px}
  .mme-paper{padding:4px 12px 64px 40px}
  .mme-canvas{padding-left:38px;margin-left:-38px}
  .mme-gutter{left:0;width:36px}
  .mme-drop-line{left:34px;right:0}
  .mme-title-input{font-size:22px}
  .mme-source-ta{padding:14px}
}
@media (max-width:768px),(pointer:coarse){
  .mme-link-in,.mme-source-ta{font-size:16px}
  .mme-pm .ProseMirror{font-size:max(16px,1em)}
  .mme-slash-kbd{display:none}
}
`
