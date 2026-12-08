export const EDITOR_CSS = `
.tbe-shell{--tbe-radius-pill:999px;isolation:isolate;display:flex;flex-direction:column;gap:0;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-base);overflow:visible;position:relative}
.tbe-shell.is-drop-over{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 18%,transparent)}
.tbe-bar{position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md) var(--dsw-radius-md) 0 0;background:var(--dsw-alias-bg-layer-1)}
.tbe-bar-left{display:flex;align-items:center;gap:3px;flex-wrap:wrap;min-width:0}
.tbe-bar-right{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-left:auto}
.tbe-tool-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:26px;min-width:26px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);cursor:pointer;white-space:nowrap;transition:background-color var(--ds-transition-duration-fast),color var(--ds-transition-duration-fast)}
.tbe-tool-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.tbe-tool-btn:disabled{opacity:.42;cursor:default}
.tbe-tool-sep{width:.5px;height:15px;margin:0 3px;background:var(--dsw-alias-border-l2);flex:none}
.tbe-template-btn{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px dashed var(--dsw-alias-border-l3);border-radius:var(--tbe-radius-pill);background:transparent;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxxs-11);cursor:pointer;white-space:nowrap}
.tbe-dirty-dot{display:inline-flex;align-items:center;gap:5px;font-size:var(--dsw-font-xxs-12-font-size);color:var(--dsw-alias-state-warn-primary);white-space:nowrap}
.tbe-dirty-dot::before{content:'';width:6px;height:6px;border-radius:var(--tbe-radius-pill);background:currentColor}
.tbe-uploading{display:inline-flex;align-items:center;gap:5px;font-size:var(--dsw-font-xxs-12-font-size);color:var(--dsw-alias-state-business-primary);white-space:nowrap}
.tbe-ctx-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:var(--dsw-font-xxs-12-font-size);color:var(--dsw-alias-label-secondary)}
.tbe-ctx-btns{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbe-ctx-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsw-font-xxs-12-font-size);cursor:pointer}
.tbe-ctx-chip.is-active{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.tbe-ctx-chip.is-danger{color:var(--dsw-alias-state-error-primary)}
.tbe-alt-in{width:190px;max-width:46vw;height:24px;padding:0 7px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsw-font-xxs-12-font-size)}
.tbe-alt-in:focus{border-color:var(--dsw-alias-state-business-primary)}
.tbe-body{position:relative;padding:18px 22px 26px 46px;min-height:300px}
.tbe-body.is-source{padding:14px 16px 18px}
.tbe-canvas{position:relative;min-height:260px;padding-left:34px;margin-left:-34px}
.tbe-canvas.is-dragging{user-select:none;-webkit-user-select:none;cursor:grabbing}
.tbe-pm{min-height:260px;color:var(--dsw-alias-label-primary);font:var(--dsw-font-markdown-base)}
.tbe-pm .ProseMirror{min-height:260px;word-break:break-word}
.tbe-pm .ProseMirror>*:first-child{margin-top:0}
.tbe-pm .ProseMirror p{margin:0 0 10px}
.tbe-pm .ProseMirror h1{margin:22px 0 9px;font:var(--dsw-font-markdown-h1);letter-spacing:-.02em;color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror h2{margin:20px 0 8px;font:var(--dsw-font-markdown-h2);letter-spacing:-.015em;color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror h3{margin:16px 0 6px;font:var(--dsw-font-markdown-h3);color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror h4{margin:12px 0 6px;font:var(--dsw-font-markdown-h4);color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror ul,.tbe-pm .ProseMirror ol{margin:4px 0 12px;padding-left:22px}
.tbe-pm .ProseMirror li{margin:3px 0}
.tbe-pm .ProseMirror li>p{margin:0 0 4px}
.tbe-pm .ProseMirror ul[data-type="taskList"]{list-style:none;padding-left:2px}
.tbe-pm .ProseMirror ul[data-type="taskList"] li{display:flex;align-items:flex-start;gap:8px;margin:4px 0}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>label{flex:none;display:inline-flex;align-items:center;margin-top:4px;cursor:pointer;user-select:none}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>label input[type="checkbox"]{width:15px;height:15px;margin:0;accent-color:var(--dsw-alias-state-business-primary);cursor:pointer}
.tbe-pm .ProseMirror ul[data-type="taskList"] li>div{flex:1 1 auto;min-width:0}
.tbe-pm .ProseMirror ul[data-type="taskList"] li[data-checked="true"]>div>p:first-child{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}
.tbe-pm .ProseMirror blockquote{margin:10px 0 14px;padding:4px 0 4px 14px;border-left:3px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary)}
.tbe-pm .ProseMirror blockquote>p:last-child{margin-bottom:0}
.tbe-pm .ProseMirror .tbe-callout{position:relative;margin:12px 0 14px;padding:11px 14px 11px 38px;border:.5px solid var(--dsw-alias-border-l2);border-left:3px solid var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.tbe-pm .ProseMirror .tbe-callout::before{content:'i';position:absolute;left:12px;top:12px;width:18px;height:18px;border-radius:var(--tbe-radius-pill);display:inline-flex;align-items:center;justify-content:center;font:700 11px/1 var(--ds-font-family-code);color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="tip"]{border-left-color:var(--dsw-alias-state-success-primary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="tip"]::before{content:'✓';color:var(--dsw-alias-state-success-primary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="warning"],.tbe-pm .ProseMirror .tbe-callout[data-callout="caution"]{border-left-color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-state-warn-tertiary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="warning"]::before,.tbe-pm .ProseMirror .tbe-callout[data-callout="caution"]::before{content:'!';color:var(--dsw-alias-state-warn-primary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="important"]{border-left-color:var(--dsw-alias-state-error-primary)}
.tbe-pm .ProseMirror .tbe-callout[data-callout="important"]::before{content:'★';color:var(--dsw-alias-state-error-primary)}
.tbe-pm .ProseMirror .tbe-callout>*:last-child{margin-bottom:0}
.tbe-pm .ProseMirror pre{margin:12px 0 14px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:var(--dsw-font-markdown-code-block);overflow-x:auto;overscroll-behavior-x:contain;tab-size:2}
.tbe-pm .ProseMirror pre code{padding:0;border:0;background:transparent;font:inherit;color:inherit}
.tbe-pm .ProseMirror code{padding:1px 5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-layer-2);font:.88em var(--ds-font-family-code);color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror mark{padding:1px 3px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-state-warn-tertiary);color:inherit}
.tbe-pm .ProseMirror a{color:var(--dsw-alias-state-business-primary);text-decoration:underline;text-underline-offset:2px}
.tbe-pm .ProseMirror hr{margin:18px 0;border:0;border-top:1px solid var(--dsw-alias-border-l2)}
.tbe-pm .ProseMirror img{display:block;max-width:100%;max-height:480px;width:auto;height:auto;margin:12px 0;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l2);cursor:pointer;transition:box-shadow var(--ds-transition-duration-fast),border-color var(--ds-transition-duration-fast)}
.tbe-pm .ProseMirror img.ProseMirror-selectednode{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 28%,transparent)}
.tbe-pm .ProseMirror table{width:100%;margin:14px 0;border-collapse:collapse;table-layout:fixed;overflow:hidden;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm)}
.tbe-pm .ProseMirror th,.tbe-pm .ProseMirror td{position:relative;min-width:64px;padding:7px 10px;border:.5px solid var(--dsw-alias-border-l2);vertical-align:top;text-align:left;box-sizing:border-box}
.tbe-pm .ProseMirror th{font-weight:600;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}
.tbe-pm .ProseMirror th>p,.tbe-pm .ProseMirror td>p{margin:0}
.tbe-pm .ProseMirror .selectedCell::after{content:'';position:absolute;inset:0;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 14%,transparent);pointer-events:none}
.tbe-pm .ProseMirror .is-editor-empty:first-child::before,.tbe-pm .ProseMirror p.is-empty::before{content:attr(data-placeholder);float:left;height:0;color:var(--dsw-alias-label-tertiary);pointer-events:none}
.tbe-gutter{position:absolute;left:-4px;z-index:1;display:inline-flex;align-items:center;gap:1px;width:36px;height:24px;transition:top var(--ds-transition-duration-fast) ease-out}
.tbe-gutter-btn{display:inline-flex;align-items:center;justify-content:center;width:17px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.tbe-gutter-btn.is-drag{cursor:grab;touch-action:none}
.tbe-gutter-btn.is-drag:active{cursor:grabbing}
.tbe-drop-line{position:absolute;left:32px;right:-4px;height:2.5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:2}
.tbe-drop-line::before{content:'';position:absolute;left:-3px;top:-2.5px;width:7px;height:7px;border-radius:var(--tbe-radius-pill);background:var(--dsw-alias-state-business-primary)}
.tbe-drop-overlay{position:absolute;inset:8px;z-index:4;display:flex;align-items:center;justify-content:center;border:1.5px dashed var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-md);background:color-mix(in srgb,var(--dsw-alias-bg-base) 88%,var(--dsw-alias-state-business-primary));color:var(--dsw-alias-state-business-primary);font-size:var(--dsw-font-xs-13-font-size);font-weight:600;pointer-events:none}
.tbe-bubble{position:fixed;z-index:5;display:inline-flex;align-items:center;gap:2px;padding:4px 5px;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);transform:translateX(-50%);max-width:calc(100vw - 24px)}
.tbe-bubble-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:26px;height:26px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);cursor:pointer;white-space:nowrap}
.tbe-bubble-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.tbe-bubble-sep{width:.5px;height:15px;margin:0 2px;background:var(--dsw-alias-border-l2);flex:none}
.tbe-link-row{display:flex;align-items:center;gap:4px;padding:2px}
.tbe-link-in{width:200px;max-width:52vw;height:26px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsw-font-xs-13-font-size)}
.tbe-link-in:focus{border-color:var(--dsw-alias-state-business-primary)}
.tbe-slash{position:fixed;z-index:6;width:min(290px,calc(100vw - 24px));max-height:min(310px,60dvh);display:flex;flex-direction:column;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);overflow:hidden}
.tbe-slash-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1);font-size:var(--dsw-font-xxs-12-font-size);font-weight:600;color:var(--dsw-alias-label-tertiary)}
.tbe-slash-list{overflow-y:auto;overscroll-behavior-y:contain;padding:4px;display:flex;flex-direction:column;gap:2px}
.tbe-slash-item{display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.tbe-slash-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
.tbe-slash-badge{flex:none;width:26px;height:26px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;font:600 11px/1 var(--ds-font-family-code)}
.tbe-slash-meta{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.tbe-slash-title{font-size:var(--dsw-font-xs-13-font-size);font-weight:500;color:var(--dsw-alias-label-primary)}
.tbe-slash-desc{font-size:var(--dsw-font-xxxs-11-font-size);color:var(--dsw-alias-label-tertiary);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbe-slash-empty{padding:14px 12px;font-size:var(--dsw-font-xxs-12-font-size);color:var(--dsw-alias-label-tertiary);text-align:center}
.tbe-block-menu{position:fixed;z-index:7;width:210px;max-height:min(340px,60dvh);overflow-y:auto;overscroll-behavior-y:contain;padding:5px;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:2px}
.tbe-block-menu-lbl{padding:5px 8px 3px;font-size:var(--dsw-font-xxxs-11-font-size);font-weight:600;color:var(--dsw-alias-label-tertiary)}
.tbe-block-menu-sep{height:.5px;margin:4px;background:var(--dsw-alias-border-l1)}
.tbe-block-menu-btn{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsw-font-xs-13-font-size);text-align:left;cursor:pointer}
.tbe-block-menu-btn.is-danger{color:var(--dsw-alias-state-error-primary)}
.tbe-source-ta{display:block;width:100%;min-height:360px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:var(--dsw-font-markdown-code-block);tab-size:2;overscroll-behavior-y:contain;resize:vertical;box-sizing:border-box}
.tbe-source-ta:focus{border-color:var(--dsw-alias-state-business-primary)}
.tbe-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 12px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:var(--dsw-font-xxxs-11-font-size);color:var(--dsw-alias-label-tertiary)}
@media (hover: hover){
  .tbe-tool-btn:hover:not(:disabled),.tbe-template-btn:hover,.tbe-gutter-btn:hover,.tbe-bubble-btn:hover,.tbe-slash-item:hover,.tbe-block-menu-btn:hover,.tbe-ctx-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .tbe-block-menu-btn.is-danger:hover,.tbe-ctx-chip.is-danger:hover{color:var(--dsw-alias-state-error-primary)}
}
@media (max-width: 768px), (pointer: coarse){
  .tbe-foot{display:none}
}
@media (max-width: 600px), (pointer: coarse){
  .tbe-bar{padding:6px 8px;gap:6px}
  .tbe-body{padding:14px 12px 20px 32px}
  .tbe-body.is-source{padding:10px}
  .tbe-canvas{padding-left:24px;margin-left:-24px}
  .tbe-gutter{left:-2px;width:28px}
}
.tbe-shell :is(button,input,textarea,a,.ProseMirror,[role="tab"]):focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
@media (pointer: coarse){
  .tbe-foot{display:none}
  .tbe-bar-left{flex:1 1 100%;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain}
  .tbe-bar button,.tbe-shell [role="tab"],.tbe-bubble button,.tbe-alt-in,.tbe-link-in{min-height:36px}
  .tbe-bar-left>*,.tbe-bubble>*{flex-shrink:0}
  .tbe-link-in,.tbe-source-ta,.tbe-alt-in,.tbe-pm .ProseMirror{font-size:max(16px,1em)}
  .tbe-bubble{box-sizing:border-box;max-width:min(288px,calc(100vw - 24px));overflow-x:auto;overscroll-behavior-x:contain}
}
@media (prefers-reduced-motion: reduce){
  .tbe-tool-btn,.tbe-pm .ProseMirror img,.tbe-gutter{transition:none}
}
`
