export const EDITOR_CSS = `
.tbe-shell{container:tbe-shell / inline-size;--tbe-radius-pill:999px;isolation:isolate;display:flex;flex-direction:column;gap:0;background:transparent;color:var(--dsw-alias-label-primary);overflow:visible;position:relative;min-width:0}
.tbe-shell [hidden]{display:none !important}
.tbe-shell.is-drop-over .tbe-body{border-radius:var(--dsw-radius-md);box-shadow:inset 0 0 0 1.5px var(--dsw-alias-state-business-primary)}

.tbe-bar{position:sticky;top:0;z-index:6;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px;padding:4px 0 6px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);box-sizing:border-box}
.tbe-bar-left{display:flex;align-items:center;gap:2px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}
.tbe-bar-left::-webkit-scrollbar{display:none}
.tbe-bar-right{display:flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.tbe-tool-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:26px;min-width:26px;padding:0 5px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color var(--ds-transition-duration-fast,120ms),color var(--ds-transition-duration-fast,120ms)}
.tbe-tool-btn.is-label{padding:0 7px;color:var(--dsw-alias-label-secondary)}
.tbe-tool-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.tbe-tool-btn:disabled{opacity:.38;cursor:default}
.tbe-tool-sep{width:.5px;height:14px;margin:0 4px;background:var(--dsw-alias-border-l2);flex:none}
.tbe-outline-count{font-size:var(--dsw-font-xxxs-11-font-size);font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}

.tbe-uploading{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:var(--tbe-radius-pill);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font:var(--dsw-font-xxxs-11);font-weight:500;white-space:nowrap}
.tbe-status{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);white-space:nowrap;transition:background-color var(--ds-transition-duration-fast,120ms),color var(--ds-transition-duration-fast,120ms)}
.tbe-status-dot{width:5.5px;height:5.5px;border-radius:var(--tbe-radius-pill);background:currentColor;flex:none}
.tbe-status.is-saving .tbe-status-dot{animation:tbe-pulse 1.2s ease-in-out infinite}
.tbe-status.is-saved{color:var(--dsw-alias-label-tertiary)}
.tbe-status.is-dirty{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));cursor:pointer}
.tbe-status.is-dirty .tbe-status-dot{background:var(--dsw-alias-state-warn-primary)}
.tbe-status.is-error{color:var(--dsw-alias-state-error-primary);cursor:pointer;font-weight:500}
.tbe-status.is-conflict{height:22px;padding:0 8px;border-radius:var(--tbe-radius-pill);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}
@keyframes tbe-pulse{0%,100%{opacity:.32}50%{opacity:1}}

.tbe-body{position:relative;padding:20px 0 36px;min-height:200px;box-sizing:border-box}
.tbe-body.is-source{padding:14px 0 24px}
.tbe-canvas{position:relative;min-height:160px;padding-left:38px;margin-left:-38px;box-sizing:border-box}
.tbe-canvas.is-hidden{display:none}
.tbe-canvas.is-dragging{user-select:none;-webkit-user-select:none;cursor:grabbing}
.tbe-pm{min-height:160px;outline:none;color:var(--dsw-alias-label-primary);font:var(--dsw-font-markdown-base,400 15px/1.75 var(--dsw-font-family))}
.tbe-pm .ProseMirror{min-height:160px;outline:none;overflow-wrap:anywhere;word-break:break-word}
.tbe-pm .ProseMirror>*:first-child{margin-top:0}
.tbe-pm .ProseMirror p{margin:0 0 11px}
.tbe-pm .ProseMirror strong{font-weight:600}
.tbe-pm .ProseMirror :is(h1,h2,h3,h4){scroll-margin-top:48px}
.tbe-pm .ProseMirror h1{margin:26px 0 10px;font:var(--dsw-font-markdown-h1,700 21px/30px var(--dsw-font-family));letter-spacing:-.02em;color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror h2{margin:22px 0 8px;font:var(--dsw-font-markdown-h2,650 18px/26px var(--dsw-font-family));letter-spacing:-.015em;color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror h3{margin:17px 0 6px;font:var(--dsw-font-markdown-h3,620 16px/24px var(--dsw-font-family));color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror h4{margin:14px 0 5px;font:var(--dsw-font-markdown-h4,600 14.5px/22px var(--dsw-font-family));color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror ul,.tbe-pm .ProseMirror ol{margin:6px 0 13px;padding-left:22px}
.tbe-pm .ProseMirror li{margin:3px 0}
.tbe-pm .ProseMirror li::marker{color:var(--dsw-alias-label-secondary)}
.tbe-pm .ProseMirror li>p{margin:0 0 4px}
.tbe-pm .ProseMirror li>p:last-child{margin-bottom:0}
.tbe-pm .ProseMirror ul[data-type="taskList"]{list-style:none;padding-left:0}
.tbe-pm .ProseMirror ul[data-type="taskList"] li{display:flex;align-items:flex-start;gap:10px;margin:6px 0}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>label{flex:none;display:inline-flex;align-items:center;margin-top:4px;cursor:pointer;user-select:none}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]{appearance:none;-webkit-appearance:none;width:16px;height:16px;margin:0;border:1.25px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-base);cursor:pointer;position:relative;transition:background-color 120ms,border-color 120ms}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]:checked{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]:checked::after{content:'';position:absolute;left:4.5px;top:2px;width:4px;height:7.5px;border:solid var(--dsw-alias-label-on-color);border-width:0 1.75px 1.75px 0;transform:rotate(45deg)}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>div{flex:1 1 auto;min-width:0}
.tbe-pm .ProseMirror ul[data-type="taskList"] li[data-checked="true"]>div>p:first-child{color:var(--dsw-alias-label-tertiary);text-decoration:line-through;text-decoration-color:var(--dsw-alias-border-l3)}
.tbe-pm .ProseMirror blockquote{margin:12px 0 15px;padding:3px 0 3px 15px;border-left:2.5px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary)}
.tbe-pm .ProseMirror blockquote>p:last-child{margin-bottom:0}

.tbe-pm .ProseMirror .tbe-callout{position:relative;margin:14px 0;padding:30px 15px 12px;border:.5px solid color-mix(in srgb,var(--tbe-co-accent,var(--dsw-alias-state-business-primary)) 22%,var(--dsw-alias-border-l1));border-left:3px solid var(--tbe-co-accent,var(--dsw-alias-state-business-primary));border-radius:var(--dsw-radius-md);background:color-mix(in srgb,var(--tbe-co-accent,var(--dsw-alias-state-business-primary)) 6%,var(--dsw-alias-bg-layer-1));--tbe-co-accent:var(--dsw-alias-state-business-primary)}
.tbe-pm .ProseMirror .tbe-callout::before{content:var(--tbe-co-note,'Note');position:absolute;left:15px;top:9px;font-size:var(--dsw-font-xxxs-11-font-size);font-weight:600;letter-spacing:.03em;color:var(--tbe-co-accent);pointer-events:none;user-select:none}
.tbe-pm .ProseMirror .tbe-callout[data-callout="tip"]{--tbe-co-accent:var(--dsw-alias-state-success-primary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="tip"]::before{content:var(--tbe-co-tip,'Tip')}
.tbe-pm .ProseMirror .tbe-callout[data-callout="warning"]{--tbe-co-accent:var(--dsw-alias-state-warn-primary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="warning"]::before{content:var(--tbe-co-warning,'Warning')}
.tbe-pm .ProseMirror .tbe-callout[data-callout="important"]{--tbe-co-accent:var(--dsw-static-violet-400)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="important"]::before{content:var(--tbe-co-important,'Important')}
.tbe-pm .ProseMirror .tbe-callout[data-callout="caution"]{--tbe-co-accent:var(--dsw-alias-state-error-primary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="caution"]::before{content:var(--tbe-co-caution,'Caution')}
.tbe-pm .ProseMirror .tbe-callout>*:last-child{margin-bottom:0}

.tbe-pm .ProseMirror pre{position:relative;margin:14px 0;padding:38px 16px 14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-markdown-code-block);color:var(--dsw-alias-label-primary);font:var(--dsw-font-markdown-code-block);overflow-x:auto;overscroll-behavior-x:contain;tab-size:2}
.tbe-pm .ProseMirror pre::before{content:attr(data-language);position:absolute;top:0;left:0;right:0;height:30px;padding:0 156px 0 14px;display:flex;align-items:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block-banner);font:500 11px/1 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-label-tertiary);letter-spacing:.02em;pointer-events:none;user-select:none}
.tbe-pm .ProseMirror pre code{display:block;padding:0;border:0;background:transparent;font:inherit;color:inherit;border-radius:0}
.tbe-pm .ProseMirror :not(pre)>code{padding:1px 5px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-markdown-inline-code);font:var(--dsw-font-markdown-code);color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror mark{padding:1px 4px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-state-warn-tertiary);color:inherit}
.tbe-pm .ProseMirror a{color:var(--dsw-alias-link);font-weight:500;text-decoration:underline dotted;text-underline-offset:3px}
.tbe-pm .ProseMirror a[href^="dsh-resource://"]{display:inline-flex;align-items:center;gap:4px;padding:0 6px;margin:0 1px;height:20px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);text-decoration:none;font-size:.88em;font-variant-numeric:tabular-nums;line-height:20px;cursor:pointer;vertical-align:baseline;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.tbe-pm .ProseMirror a[href^="dsh-resource://task"]{font-family:var(--ds-font-family-code,ui-monospace,monospace);font-weight:500;font-size:.84em}
.tbe-pm .ProseMirror .is-asbuilt-flash{border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-state-business-tertiary);transition:background-color 150ms ease}
.tbe-pm .ProseMirror hr{margin:22px 0;border:0;height:.5px;background:var(--dsw-alias-border-l2)}
.tbe-pm .ProseMirror img{display:block;max-width:100%;max-height:480px;width:auto;height:auto;margin:14px 0;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l1);cursor:pointer;transition:box-shadow var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms)}
.tbe-pm .ProseMirror img.ProseMirror-selectednode{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 26%,transparent)}

.tbe-pm .ProseMirror .tableWrapper{margin:14px 0;overflow-x:auto;overscroll-behavior-x:contain;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-base)}
.tbe-pm .ProseMirror table{width:100%;margin:0;border-collapse:collapse;table-layout:auto}
.tbe-pm .ProseMirror th,.tbe-pm .ProseMirror td{position:relative;min-width:84px;padding:8px 12px;border-right:.5px solid var(--dsw-alias-border-l1);border-bottom:.5px solid var(--dsw-alias-border-l1);vertical-align:top;text-align:left;box-sizing:border-box;font:var(--dsw-font-markdown-table)}
.tbe-pm .ProseMirror tr>*:last-child{border-right:0}
.tbe-pm .ProseMirror tbody tr:last-child>*{border-bottom:0}
.tbe-pm .ProseMirror th{font:var(--dsw-font-markdown-table-head);background:var(--dsw-alias-bg-layer-1);border-bottom:.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror th>p,.tbe-pm .ProseMirror td>p{margin:0}
.tbe-pm .ProseMirror .selectedCell::after{content:'';position:absolute;inset:0;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 13%,transparent);pointer-events:none}
.tbe-pm .ProseMirror .is-editor-empty:first-child::before,.tbe-pm .ProseMirror p.is-empty::before{content:attr(data-placeholder);float:left;height:0;color:var(--dsw-alias-label-tertiary);pointer-events:none}

.tbe-starters{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l1)}
.tbe-starters-lbl{font:var(--dsw-font-xxxs-11);font-weight:500;color:var(--dsw-alias-label-tertiary);margin-right:2px;white-space:nowrap}
.tbe-starter-pill{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--tbe-radius-pill);background:transparent;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms),color var(--ds-transition-duration-fast,120ms)}
.tbe-starter-pill.is-subtle{border-style:dashed;color:var(--dsw-alias-label-tertiary)}

.tbe-gutter{position:absolute;left:0;z-index:12;display:inline-flex;align-items:center;gap:1px;width:36px;height:24px;opacity:.82;transition:top 80ms ease-out,opacity 120ms ease;box-sizing:border-box}
.tbe-gutter-btn{display:inline-flex;align-items:center;justify-content:center;width:17px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 110ms,color 110ms}
.tbe-gutter-btn.is-drag{cursor:grab;touch-action:none}
.tbe-gutter-btn.is-drag:active{cursor:grabbing}
.tbe-drop-line{position:absolute;left:36px;right:0;height:2px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:20}
.tbe-drop-line::before{content:'';position:absolute;left:-3px;top:-2.5px;width:7px;height:7px;border-radius:var(--tbe-radius-pill);background:var(--dsw-alias-state-business-primary)}
.tbe-drop-overlay{position:absolute;inset:6px;z-index:24;display:flex;align-items:center;justify-content:center;border:1.5px dashed var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-md);background:color-mix(in srgb,var(--dsw-alias-bg-base) 90%,var(--dsw-alias-state-business-primary));color:var(--dsw-alias-state-business-primary);font:var(--dsw-font-xs-13);font-weight:600;pointer-events:none}

.tbe-block-ctx{position:absolute;right:0;z-index:14;display:inline-flex;align-items:center;gap:3px;box-sizing:border-box}
.tbe-block-ctx.is-code{right:8px;height:24px}
.tbe-block-ctx.is-callout{right:10px;height:22px;gap:5px}
.tbe-block-ctx.is-table{padding:3px 4px;border:0;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent)}
.tbe-block-ctx.is-image{right:auto;padding:4px 5px;gap:4px;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);max-width:calc(100% - 38px)}
.tbe-ctx-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:24px;height:24px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxxs-11);font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color 110ms,color 110ms}
.tbe-ctx-btn.is-danger{color:var(--dsw-alias-state-error-primary)}
.tbe-ctx-sep{width:.5px;height:14px;margin:0 2px;background:var(--dsw-alias-border-l2);flex:none}
.tbe-tone-dot{width:12px;height:12px;padding:0;border:1.5px solid transparent;border-radius:var(--tbe-radius-pill);background:var(--tone);cursor:pointer;transition:transform 110ms,box-shadow 110ms}
.tbe-tone-dot.is-active{box-shadow:0 0 0 1.5px var(--dsw-alias-bg-base),0 0 0 3px var(--tone);transform:scale(1.08)}
.tbe-alt-in{width:176px;max-width:44vw;min-width:96px;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);outline:none;box-sizing:border-box}
.tbe-alt-in:focus{border-color:var(--dsw-alias-state-business-primary)}

.tbe-bubble{overscroll-behavior:contain;position:fixed;z-index:86;display:inline-flex;align-items:center;gap:2px;padding:4px 5px;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);transform:translateX(-50%);max-width:calc(100vw - 24px)}
.tbe-bubble.is-in-modal{z-index:1025}
.tbe-bubble-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:26px;height:26px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color 110ms,color 110ms}
.tbe-bubble-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.tbe-bubble-btn.is-subtask{color:var(--dsw-alias-state-business-primary)}
.tbe-bubble-sep{width:.5px;height:15px;margin:0 2px;background:var(--dsw-alias-border-l2);flex:none}
.tbe-link-row{display:flex;align-items:center;gap:4px;padding:2px}
.tbe-link-in{width:210px;max-width:52vw;height:26px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);outline:none;box-sizing:border-box}
.tbe-link-in:focus{border-color:var(--dsw-alias-state-business-primary)}

.tbe-slash{position:fixed;z-index:88;width:min(308px,calc(100vw - 24px));max-height:min(344px,60dvh);display:flex;flex-direction:column;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);overflow:hidden}
.tbe-slash.is-in-modal{z-index:1030}
.tbe-slash-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border-bottom:.5px solid var(--dsw-alias-border-l1);font-size:var(--dsw-font-xxxs-11-font-size);font-weight:600;color:var(--dsw-alias-label-tertiary)}
.tbe-slash-list{overflow-y:auto;overscroll-behavior:contain;padding:5px 5px max(5px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:1px}
.tbe-slash-group{padding:6px 8px 3px;font-size:var(--dsw-font-xxxs-11-font-size);font-weight:600;letter-spacing:.03em;color:var(--dsw-alias-label-tertiary)}
.tbe-slash-group:first-child{padding-top:2px}
.tbe-slash-item{display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;transition:background-color 90ms}
.tbe-slash-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
.tbe-slash-badge{flex:none;width:26px;height:26px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center}
.tbe-slash-meta{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.tbe-slash-title{font-size:var(--dsw-font-xs-13-font-size);font-weight:500;color:var(--dsw-alias-label-primary)}
.tbe-slash-desc{min-width:0;font-size:var(--dsw-font-xxxs-11-font-size);color:var(--dsw-alias-label-tertiary);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbe-slash-kbd{flex:none;font:500 10.5px/1 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary);padding:3px 5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-layer-1)}
.tbe-slash-empty{padding:16px 12px;font-size:var(--dsw-font-xxs-12-font-size);color:var(--dsw-alias-label-tertiary);text-align:center}

.tbe-block-menu{position:fixed;z-index:90;width:214px;max-height:min(356px,60dvh);overflow-y:auto;overscroll-behavior:contain;padding:5px 5px max(5px,env(safe-area-inset-bottom));border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:1px}
.tbe-block-menu.is-in-modal{z-index:1035}
.tbe-block-menu-lbl{padding:5px 8px 3px;font-size:var(--dsw-font-xxxs-11-font-size);font-weight:600;letter-spacing:.03em;color:var(--dsw-alias-label-tertiary)}
.tbe-block-menu-sep{height:.5px;margin:4px;background:var(--dsw-alias-border-l1)}
.tbe-block-menu-btn{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsw-font-xs-13-font-size);text-align:left;cursor:pointer;transition:background-color 90ms}
.tbe-block-menu-btn.is-danger{color:var(--dsw-alias-state-error-primary)}

.tbe-source-card{display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-markdown-code-block);overflow:hidden}
.tbe-source-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block-banner);flex-wrap:wrap}
.tbe-source-group{display:flex;align-items:center;gap:2px;min-width:0;flex-wrap:wrap}
.tbe-source-tag{font:600 10.5px/1 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary);letter-spacing:.04em;padding:0 6px 0 2px}
.tbe-source-ta{display:block;width:100%;min-height:360px;padding:14px 16px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-markdown-code-block);tab-size:2;resize:none;outline:none;box-sizing:border-box;overflow:hidden}
.tbe-source-ta::placeholder{color:var(--dsw-alias-label-tertiary)}
.tbe-source-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 12px;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block-banner);font-size:var(--dsw-font-xxxs-11-font-size);font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.tbe-source-budget.is-warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}
.tbe-source-budget.is-err{color:var(--dsw-alias-state-error-primary);font-weight:600}

.tbe-shell :is(button,input,textarea,a,[role="tab"]):focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}

@media (hover: hover){
  .tbe-tool-btn:hover:not(:disabled),.tbe-gutter-btn:hover,.tbe-bubble-btn:hover,.tbe-slash-item:hover,.tbe-block-menu-btn:hover,.tbe-ctx-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .tbe-status.is-dirty:hover{background:var(--dsw-alias-state-warn-tertiary)}
  .tbe-status.is-error:hover{background:var(--dsw-alias-interactive-bg-hover-danger)}
  .tbe-starter-pill:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}
  .tbe-block-menu-btn.is-danger:hover,.tbe-ctx-btn.is-danger:hover{color:var(--dsw-alias-state-error-primary)}
  .tbe-gutter:hover{opacity:1}
  .tbe-pm .ProseMirror a[href^="dsh-resource://"]:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-state-business-primary)}
}
@container tbe-shell (max-width: 560px){
  .tbe-bar{flex-wrap:wrap;row-gap:4px}
  .tbe-bar-left{flex:1 1 100%}
  .tbe-bar-right{flex:1 1 100%;margin-left:0;justify-content:space-between;flex-wrap:wrap}
  .tbe-bar-left+.tbe-bar-right{padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1)}
  .tbe-body{padding:14px 0 44px 30px}
  .tbe-canvas{padding-left:30px;margin-left:-30px}
  .tbe-gutter{width:28px}
  .tbe-drop-line{left:28px}
  .tbe-block-ctx.is-image{max-width:calc(100% - 30px)}
}
@media (max-width: 768px), (pointer: coarse){
  .tbe-link-in,.tbe-source-ta,.tbe-alt-in,.tbe-pm .ProseMirror{font-size:max(16px,1em)}
  .tbe-slash-kbd{display:none}
}
@media (max-width: 600px), (pointer: coarse){
  .tbe-bar{flex-wrap:wrap;row-gap:4px}
  .tbe-bar-left{flex:1 1 100%;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain}
  .tbe-bar-right{flex:1 1 100%;margin-left:0;justify-content:space-between;flex-wrap:wrap}
  .tbe-bar-left+.tbe-bar-right{padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1)}
  .tbe-body{padding:14px 0 44px 28px}
  .tbe-body.is-source{padding:10px 0 18px}
  .tbe-canvas{padding-left:28px;margin-left:-28px}
  .tbe-gutter{width:26px}
  .tbe-drop-line{left:26px}
  .tbe-block-ctx.is-image{max-width:calc(100% - 28px);flex-wrap:wrap}
}
@media (pointer: coarse){
  .tbe-bar button,.tbe-shell [role="tab"],.tbe-bubble button,.tbe-starter-pill,.tbe-slash-item,.tbe-block-menu-btn,.tbe-ctx-btn,.tbe-alt-in,.tbe-link-in{min-height:36px}
  .tbe-bar-left>*,.tbe-bubble>*{flex-shrink:0}
  .tbe-bubble{box-sizing:border-box;max-width:min(300px,calc(100vw - 24px));overflow-x:auto;overscroll-behavior-x:contain}
}
@media (prefers-reduced-motion: reduce){
  .tbe-shell *,.tbe-bubble *,.tbe-slash *,.tbe-block-menu *{transition:none;animation:none}
}
`
