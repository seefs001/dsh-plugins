export const EDITOR_CSS = `
.mme-shell{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;min-height:0;background:var(--dsw-alias-bg-base)}
.mme-topbar{position:sticky;top:0;z-index:32;flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex-wrap:wrap}
.mme-topbar-group{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.mme-ver-badge{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary);padding:2px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);white-space:nowrap}
.mme-dirty-dot{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--dsw-alias-state-warn-primary);white-space:nowrap}
.mme-dirty-dot::before{content:'';width:6px;height:6px;border-radius:999px;background:currentColor}
.mme-banner{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-state-error-tertiary,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-error-primary);font-size:12.5px;flex-wrap:wrap}
.mme-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;padding:24px 24px 96px;box-sizing:border-box}
.mme-paper{position:relative;width:100%;max-width:var(--mme-paper-w,920px);margin:0 auto;padding:12px 24px 80px 56px;box-sizing:border-box}
.mme-title-wrap{margin:0 0 18px;padding-bottom:12px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mme-title-input{display:block;width:100%;margin:0;padding:0;border:0;outline:none;resize:none;overflow:hidden;background:transparent;color:var(--dsw-alias-label-primary);font:700 28px/1.28 inherit;letter-spacing:-.02em;box-sizing:border-box}
.mme-title-input::placeholder{color:var(--dsw-alias-label-tertiary);font-weight:600}
.mme-canvas{position:relative;min-height:360px;padding-left:48px;margin-left:-48px;box-sizing:border-box}
.mme-canvas.is-dragging{user-select:none;-webkit-user-select:none;cursor:grabbing}
.mme-pm{min-height:360px;outline:none;color:var(--dsw-alias-label-primary);font-size:15px;line-height:1.72}
.mme-pm .ProseMirror{min-height:360px;outline:none;word-break:break-word}
.mme-pm .ProseMirror>*:first-child{margin-top:0}
.mme-pm .ProseMirror p{margin:0 0 10px}
.mme-pm .ProseMirror h1{margin:24px 0 10px;font-size:1.75em;font-weight:700;line-height:1.28;letter-spacing:-.02em;color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror h2{margin:22px 0 8px;font-size:1.38em;font-weight:680;line-height:1.34;letter-spacing:-.015em;color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror h3{margin:18px 0 6px;font-size:1.14em;font-weight:650;line-height:1.4;color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror h4{margin:14px 0 6px;font-size:1em;font-weight:650;line-height:1.45;color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror ul,.mme-pm .ProseMirror ol{margin:4px 0 12px;padding-left:24px}
.mme-pm .ProseMirror li{margin:3px 0}
.mme-pm .ProseMirror li>p{margin:0 0 4px}
.mme-pm .ProseMirror ul[data-type="taskList"]{list-style:none;padding-left:2px}
.mme-pm .ProseMirror ul[data-type="taskList"] li{display:flex;align-items:flex-start;gap:8px;margin:4px 0}
.mme-pm .ProseMirror ul[data-type="taskList"] li>label{flex:none;display:inline-flex;align-items:center;margin-top:4px;cursor:pointer;user-select:none}
.mme-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]{width:15px;height:15px;margin:0;accent-color:var(--dsw-alias-state-business-primary);cursor:pointer}
.mme-pm .ProseMirror ul[data-type="taskList"] li>div{flex:1 1 auto;min-width:0}
.mme-pm .ProseMirror ul[data-type="taskList"] li[data-checked="true"]>div>p:first-child{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}
.mme-pm .ProseMirror blockquote{margin:10px 0 14px;padding:4px 0 4px 14px;border-left:3px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));color:var(--dsw-alias-label-secondary)}
.mme-pm .ProseMirror blockquote>p:last-child{margin-bottom:0}
.mme-pm .ProseMirror .mme-callout{position:relative;margin:12px 0 14px;padding:12px 14px 12px 40px;border:.5px solid var(--dsw-alias-border-l2);border-left:3px solid var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1)}
.mme-pm .ProseMirror .mme-callout::before{content:'i';position:absolute;left:13px;top:13px;width:18px;height:18px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font:700 11px/1 ui-monospace,monospace;color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.mme-pm .ProseMirror .mme-callout[data-callout="tip"]{border-left-color:var(--dsw-alias-state-success-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="tip"]::before{content:'✓';color:var(--dsw-alias-state-success-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="warning"],.mme-pm .ProseMirror .mme-callout[data-callout="caution"]{border-left-color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-state-warn-tertiary,var(--dsw-alias-bg-layer-1))}
.mme-pm .ProseMirror .mme-callout[data-callout="warning"]::before,.mme-pm .ProseMirror .mme-callout[data-callout="caution"]::before{content:'!';color:var(--dsw-alias-state-warn-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="important"]{border-left-color:var(--dsw-alias-state-error-primary)}
.mme-pm .ProseMirror .mme-callout[data-callout="important"]::before{content:'★';color:var(--dsw-alias-state-error-primary)}
.mme-pm .ProseMirror .mme-callout>*:last-child{margin-bottom:0}
.mme-pm .ProseMirror pre{margin:12px 0 14px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:13px/1.55 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);overflow-x:auto;tab-size:2}
.mme-pm .ProseMirror pre code{padding:0;border:0;background:transparent;font:inherit;color:inherit}
.mme-pm .ProseMirror code{padding:1px 5px;border-radius:5px;background:var(--dsw-alias-bg-layer-2);font:.88em var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror mark{padding:1px 3px;border-radius:4px;background:var(--dsw-alias-state-warn-tertiary,rgba(250,204,21,.28));color:inherit}
.mme-pm .ProseMirror a{color:var(--dsw-alias-state-business-primary);text-decoration:underline;text-underline-offset:2px}
.mme-pm .ProseMirror hr{margin:18px 0;border:0;border-top:1px solid var(--dsw-alias-border-l2)}
.mme-pm .ProseMirror img{display:block;max-width:100%;height:auto;margin:12px 0;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l2)}
.mme-pm .ProseMirror table{width:100%;margin:14px 0;border-collapse:collapse;table-layout:fixed;overflow:hidden;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px}
.mme-pm .ProseMirror th,.mme-pm .ProseMirror td{position:relative;min-width:64px;padding:7px 10px;border:.5px solid var(--dsw-alias-border-l2);vertical-align:top;text-align:left;box-sizing:border-box}
.mme-pm .ProseMirror th{font-weight:600;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}
.mme-pm .ProseMirror th>p,.mme-pm .ProseMirror td>p{margin:0}
.mme-pm .ProseMirror .selectedCell::after{content:'';position:absolute;inset:0;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 14%,transparent);pointer-events:none}
.mme-pm .ProseMirror .is-editor-empty:first-child::before,.mme-pm .ProseMirror p.is-empty::before{content:attr(data-placeholder);float:left;height:0;color:var(--dsw-alias-label-tertiary);pointer-events:none}

.mme-gutter{position:absolute;left:0;z-index:12;display:inline-flex;align-items:center;gap:2px;width:46px;height:24px;opacity:1;transition:top 80ms ease-out;box-sizing:border-box}
.mme-gutter-btn{display:inline-flex;align-items:center;justify-content:center;width:20px;height:22px;padding:0;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.mme-gutter-btn.is-drag{cursor:grab;touch-action:none}
.mme-gutter-btn.is-drag:active{cursor:grabbing}
.mme-drop-line{position:absolute;left:42px;right:-6px;height:2.5px;border-radius:2px;background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:20}
.mme-drop-line::before{content:'';position:absolute;left:-3px;top:-2.5px;width:7px;height:7px;border-radius:999px;background:var(--dsw-alias-state-business-primary)}

.mme-ctx-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 10px;padding:5px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-secondary)}
.mme-ctx-bar-btns{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.mme-ctx-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;cursor:pointer}
.mme-ctx-chip.is-active{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.mme-ctx-chip.is-danger{color:var(--dsw-alias-state-error-primary)}

.mme-bubble{position:fixed;z-index:65;display:inline-flex;align-items:center;gap:2px;padding:4px 5px;border:.5px solid var(--dsw-alias-border-l2);border-radius:11px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 10px 28px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.08);transform:translateX(-50%);max-width:calc(100vw - 24px)}
.mme-bubble-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:28px;height:28px;padding:0 7px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font:500 12.5px/1 inherit;cursor:pointer;white-space:nowrap}
.mme-bubble-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.mme-bubble-sep{width:.5px;height:16px;margin:0 3px;background:var(--dsw-alias-border-l2);flex:none}
.mme-link-row{display:flex;align-items:center;gap:4px;padding:2px}
.mme-link-in{width:210px;max-width:52vw;height:26px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;outline:none}
.mme-link-in:focus{border-color:var(--dsw-alias-state-business-primary)}

.mme-slash{position:fixed;z-index:70;width:min(300px,calc(100vw - 24px));max-height:320px;display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 14px 36px rgba(0,0,0,.2),0 2px 8px rgba(0,0,0,.08);overflow:hidden}
.mme-slash-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1);font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-tertiary)}
.mme-slash-list{overflow-y:auto;padding:4px;display:flex;flex-direction:column;gap:2px}
.mme-slash-item{display:flex;align-items:center;gap:10px;width:100%;padding:7px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.mme-slash-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
.mme-slash-badge{flex:none;width:28px;height:28px;border:.5px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;font:600 11.5px/1 var(--ds-font-family-code,ui-monospace,monospace)}
.mme-slash-meta{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.mme-slash-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.mme-slash-desc{font-size:11.5px;color:var(--dsw-alias-label-tertiary);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mme-slash-empty{padding:14px 12px;font-size:12.5px;color:var(--dsw-alias-label-tertiary);text-align:center}

.mme-block-menu{position:fixed;z-index:72;width:220px;max-height:360px;overflow-y:auto;padding:5px;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 14px 36px rgba(0,0,0,.2),0 2px 8px rgba(0,0,0,.08);display:flex;flex-direction:column;gap:2px}
.mme-block-menu-lbl{padding:5px 8px 3px;font-size:11px;font-weight:600;color:var(--dsw-alias-label-tertiary)}
.mme-block-menu-sep{height:.5px;margin:4px 4px;background:var(--dsw-alias-border-l1)}
.mme-block-menu-btn{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;text-align:left;cursor:pointer}
.mme-block-menu-btn.is-danger{color:var(--dsw-alias-state-error-primary)}

.mme-source-wrap{display:flex;flex-direction:column;gap:8px}
.mme-source-ta{display:block;width:100%;min-height:460px;padding:14px 16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:13.5px/1.65 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);tab-size:2;resize:vertical;outline:none;box-sizing:border-box}
.mme-source-ta:focus{border-color:var(--dsw-alias-state-business-primary)}
.mme-hint-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:16px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11.5px;color:var(--dsw-alias-label-tertiary);flex-wrap:wrap}

@media (hover:hover){
  .mme-gutter-btn:hover,.mme-bubble-btn:hover,.mme-slash-item:hover,.mme-block-menu-btn:hover,.mme-ctx-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .mme-block-menu-btn.is-danger:hover,.mme-ctx-chip.is-danger:hover{color:var(--dsw-alias-state-error-primary)}
}
@media (max-width:768px),(pointer:coarse){
  .mme-topbar{padding:6px 10px;gap:6px}
  .mme-scroll{padding:14px 12px 72px}
  .mme-paper{padding:8px 10px 64px 38px}
  .mme-canvas{padding-left:36px;margin-left:-36px}
  .mme-gutter{left:0;width:36px}
  .mme-drop-line{left:32px;right:-4px}
  .mme-title-input{font-size:22px}
  .mme-link-in,.mme-source-ta{font-size:16px}
}
`
