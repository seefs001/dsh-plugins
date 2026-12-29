export const BOARD_CSS = `
.tbp-root,.tbp-modal,.tbp-tpl-card,.tbp-lbl-pop,.tbp-hover-card,.tbc-set{--tbp-mono:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);--tbp-t1:var(--dsw-alias-label-primary);--tbp-t2:var(--dsw-alias-label-secondary);--tbp-t3:var(--dsw-alias-label-tertiary);--tbp-b1:var(--dsw-alias-border-l1);--tbp-b2:var(--dsw-alias-border-l2);--tbp-b3:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));--tbp-hv:var(--dsw-alias-interactive-bg-hover);--tbp-act:var(--dsw-specific-sidebar-nav-item-active);--tbp-ac:var(--dsw-alias-state-business-primary);--tbp-ac-bg:var(--dsw-alias-state-business-tertiary);--tbp-wn:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));--tbp-wn-bg:var(--dsw-alias-state-warn-tertiary);--tbp-ok:var(--dsw-alias-state-success-primary);--tbp-ok-bg:var(--dsw-alias-state-success-tertiary);--tbp-er:var(--dsw-alias-state-error-primary);--tbp-er-bg:var(--dsw-alias-interactive-bg-hover-danger);--tbp-col-bg:color-mix(in srgb,var(--dsw-alias-label-primary) 3.5%,var(--dsw-alias-bg-base));--tbp-card:var(--dsw-alias-bg-layer-2);--tbp-mp:var(--dsw-alias-bg-layer-1);--tbp-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
.tbc-set{container:tbc-settings / inline-size;--c1:var(--tbp-t1);--c2:var(--tbp-t2);--c3:var(--tbp-t3);--b1:var(--tbp-b1);--b2:var(--tbp-b2);--bg1:var(--dsw-alias-bg-layer-1);--hv:var(--tbp-hv);--er:var(--tbp-er);display:flex;flex-direction:column;min-width:0;gap:14px;max-width:640px}
.tbc-set-head,.tbc-set-copy{display:flex;flex-direction:column;min-width:0}
.tbc-set-head{gap:4px}.tbc-set-head h3{margin:0;font-size:18px;font-weight:700;color:var(--c1)}.tbc-set-head p{margin:0;font-size:13px;color:var(--c2)}
.tbc-set-card{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 14px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l4));border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}
.tbc-set-card.is-wrap{flex-wrap:wrap}
.tbp-set-row,.tbc-set-card.tbp-set-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(180px,240px);gap:14px;align-items:center;min-width:0}
.tbp-set-lbl{font-size:13px;font-weight:500;color:var(--tbp-t1)}
.tbp-set-select{width:100%;min-width:0}
.tbc-set-copy{gap:3px}.tbc-set-copy strong{font-size:13px;font-weight:500;color:var(--c1)}.tbc-set-copy span{font-size:12px;color:var(--c3);line-height:1.45}
.tbc-fl>span,.tbc-g2>span{width:100%;min-width:0}
.tbc-in{box-sizing:border-box;width:100%;min-width:0;height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.tbc-in:focus{border-color:var(--dsw-alias-state-business-primary);outline:none}
textarea.tbc-in{height:auto;min-height:88px;padding:8px 10px;resize:vertical;line-height:20px}
.tbc-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.tbc-md{gap:12px;padding-bottom:4px}.tbc-fl{gap:5px;font-size:12px;color:var(--dsw-alias-label-secondary)}.tbc-fl-lbl{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}.tbc-mt{margin:0;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.tbp-root{position:relative;container-type:inline-size;display:flex;flex-direction:column;height:100%;width:100%;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font-size:13px;line-height:19px}

[role="dialog"].tbp-modal{max-height:100%;overscroll-behavior:contain;color:var(--tbp-t1);font-size:13px;line-height:19px}
[role="dialog"].tbp-modal.tbp-modal-md{width:min(460px,100%)}
[role="dialog"].tbp-modal.tbp-modal-lg{width:min(540px,100%)}
[role="dialog"].tbp-modal.tbp-modal-xl{width:min(600px,100%)}
[role="dialog"].tbp-modal.tbp-modal-gen{width:min(680px,100%)}
.tbp-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.tbp-root *,.tbp-root *::before,.tbp-root *::after,.tbp-modal *,.tbp-modal *::before,.tbp-modal *::after,.tbp-tpl-card,.tbp-tpl-card *,.tbp-tpl-card *::before,.tbp-tpl-card *::after,.tbp-lbl-pop,.tbp-lbl-pop *,.tbp-lbl-pop *::before,.tbp-lbl-pop *::after{box-sizing:border-box}
.tbp-proj-pill:focus-visible,.tbp-wait-pill:focus-visible,.tbp-attn-pill:focus-visible,.tbp-btn:focus-visible,.tbp-select-trigger:focus-visible,.tbp-chip:focus-visible,.tbp-col.is-collapsed:focus-visible,.tbp-col-quick-btn:focus-visible,.tbp-add-stage-col:focus-visible,.tbp-more-btn:focus-visible,.tbp-focus-closed-toggle:focus-visible,.tbp-lane-head:focus-visible,.tbp-inline-trigger:focus-visible,.tbp-parent-crumb:focus-visible,.tbp-card-title-btn:focus-visible,.tbp-meta-btn:focus-visible,.tbp-sub-toggle:focus-visible,.tbp-card-sub-title:focus-visible,.tbp-sub-chat-btn:focus-visible,.tbp-sub-del-btn:focus-visible,.tbp-rt-pill.is-clickable:focus-visible,.tbp-sub-del-yes:focus-visible,.tbp-sub-del-no:focus-visible,.tbp-list-gtoggle:focus-visible,.tbp-list-title-btn:focus-visible,.tbp-embed-tab:focus-visible,.tbp-embed-switcher:focus-visible,.tbp-focus-item:focus-visible,.tbp-focus-item-title-btn:focus-visible,.tbp-crumb-btn:focus-visible,.tbp-sess-focus-btn:focus-visible,.tbp-sess-more-btn:focus-visible,.tbp-label-toggle:focus-visible,.tbp-sub-btn:focus-visible,.tbp-sub-stage-btn:focus-visible,.tbp-sec-collapse-btn:focus-visible,.tbp-ghost-bar-btn:focus-visible,.tbp-kv-ghost-add:focus-visible,.tbp-dep-item-jump:focus-visible,.tbp-dep-item-x:focus-visible,.tbp-dep-item.is-blocking:focus-visible,.tbp-swatch:focus-visible,.tbp-switch-card:focus-visible,.tbp-link-main:focus-visible,.tbp-res-item:focus-visible,.tbp-tpl-trigger:focus-visible,.tbp-tpl-var-chip:focus-visible,.tbp-tpl-preview-btn:focus-visible,.tbp-composer-slash-btn:focus-visible,.tbp-composer-ai-btn:focus-visible,.tbp-id-pill:focus-visible,.tbp-spec-live-btn:focus-visible,.tbp-pipe-step:focus-visible,.tbp-pipe-cur-btn:focus-visible,.tbp-pipe-next:focus-visible,.tbp-pulse-pill:focus-visible,.tbp-kv-btn:focus-visible,.tbp-kv-clear:focus-visible,.tbp-kv-label-x:focus-visible,.tbp-kv-add-lbl:focus-visible,.tbp-prop-pill:focus-visible,.tbp-lbl-pop-toggle:focus-visible,.tbp-lbl-pop-del:focus-visible,.tbp-lbl-pop-create:focus-visible,.tbp-spec-preview-empty:focus-visible,.tbp-empty-action-row:focus-visible,.tbp-ghost-add-btn:focus-visible,.tbp-chain-pill:focus-visible,.tbp-spec-thumb-btn:focus-visible,.tbp-tl-sess-chip:focus-visible,.tbp-ev-missing-btn:focus-visible,.tbp-ev-uri:focus-visible,.tbp-ev-kind-btn:focus-visible,.tbp-kv-due-wrap:has(:focus-visible),.tbp-prop-pill.is-due:has(:focus-visible),.tbp-gen-tab-btn:focus-visible,.tbp-gen-revert:focus-visible,.tbp-gen-add-btn:focus-visible,.tbp-gen-del-btn:focus-visible,.tbp-rc-body-btn:focus-visible,.tbp-rc-active-chip:focus-visible,.tbp-starter-body-btn:focus-visible,.tbp-rd-run-row:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--tbp-ring);outline-offset:-1px}
.tbp-root input[type=search]{-webkit-appearance:none;appearance:none}
.tbp-root input[type=search]::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
.tbp-input.tbp-input{display:flex;width:100%;min-width:0}
.tbp-search-input{display:flex;width:100%;min-width:0;padding-right:30px}
.tbp-col-quick .tbp-input,.tbp-inline-add .tbp-input{flex:1 1 0;width:auto}
.tbp-top{flex:none;display:flex;flex-direction:column;gap:6px;padding:10px 16px 8px;border-bottom:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base)}
.tbp-top[hidden],.tbp-mobile-cols[hidden],.tbp-body[hidden]{display:none}
[data-platform=darwin] .tbp-top{padding-top:calc(10px + var(--dsh-frame-top-clearance,0px))}
.tbp-row-head{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;min-width:0}
.tbp-row-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.tbp-brand{display:inline-flex;align-items:center;gap:8px;flex:none}
.tbp-brand-title{margin:0;font-size:20px;line-height:28px;font-weight:500;letter-spacing:-.015em;white-space:nowrap}
.tbp-projects{display:flex;align-items:center;gap:4px;flex:1 1 0;min-width:0;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:1px 20px 1px 0;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 20px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 20px),transparent)}
.tbp-projects::-webkit-scrollbar{display:none}
.tbp-projects>*{flex:none}
.tbp-proj-pill{display:inline-flex;align-items:center;gap:5px;height:28px;max-width:180px;min-width:0;padding:0 10px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;overflow:hidden;transition:background-color .12s,border-color .12s,color .12s}
.tbp-proj-menu-btn{max-width:200px;background:var(--tbp-col-bg);border-color:var(--tbp-b2);color:var(--tbp-t1)}
.tbp-mob-opts-btn{flex:none;padding:0 8px}
.tbp-desk-pill{display:inline-flex;align-items:center;gap:5px;height:28px;max-width:170px;min-width:0;padding:0 9px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;overflow:hidden;transition:background-color .12s,border-color .12s,color .12s}
.tbp-desk-pill[aria-pressed=true]{background:color-mix(in srgb,var(--tbp-ac) 12%,var(--tbp-col-bg));border-color:color-mix(in srgb,var(--tbp-ac) 42%,var(--tbp-b2));color:var(--tbp-t1);font-weight:500}
.tbp-proj-pill[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-proj-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-proj-key{font-family:var(--tbp-mono);font-size:10px;color:var(--tbp-t3);flex:none}
.tbp-dot{width:7px;height:7px;border-radius:50%;corner-shape:round;flex:none}
.tbp-dot.is-global{border:1.5px solid var(--dsw-alias-label-tertiary);background:transparent}
.tbp-head-right{display:flex;align-items:center;gap:6px;margin-left:auto;flex:none;flex-wrap:nowrap}
.tbp-search-wrap{position:relative;flex:1 1 180px;min-width:140px;max-width:260px}
.tbp-search-end{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:flex;align-items:center}
.tbp-kbd{min-width:18px;padding:0 5px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,4px);font-family:var(--tbp-mono);font-size:10.5px;line-height:16px;text-align:center;color:var(--tbp-t3);pointer-events:none}
.tbp-controls{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.tbp-controls[hidden]{display:none}
.tbp-wait-pill{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:var(--tbp-mp);color:var(--tbp-t1);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-wait-pill[aria-pressed=true]{border-color:var(--tbp-wn);background:var(--tbp-wn-bg);color:var(--tbp-wn);box-shadow:inset 0 0 0 .5px var(--tbp-wn)}
@media (hover: hover){.tbp-wait-pill:hover{background:var(--tbp-hv);border-color:var(--tbp-b3)}.tbp-wait-pill[aria-pressed=true]:hover{background:var(--tbp-wn-bg);border-color:var(--tbp-wn)}}
.tbp-attn-pill{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:.5px solid color-mix(in srgb,var(--tbp-wn) 38%,transparent);border-radius:999px;corner-shape:round;background:var(--tbp-wn-bg);color:var(--tbp-wn);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-attn-pill[aria-pressed=true]{border-color:var(--tbp-wn);box-shadow:inset 0 0 0 .5px var(--tbp-wn)}
.tbp-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;min-width:28px;padding:0 9px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s,border-color .12s}
.tbp-btn:disabled{opacity:.4;cursor:default}
.tbp-btn[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1)}
.tbp-btn[data-ghost=true]{border-color:transparent;padding:0 5px;height:24px;min-width:24px}
.tbp-btn.tbp-shortcuts{width:28px;height:28px;min-width:28px;padding:0;color:var(--tbp-t2)}
.tbp-density-btn{padding:0 7px}
span.tbp-select-menu{display:flex;width:100%;min-width:0}
.tbp-select-trigger{display:flex;align-items:center;justify-content:space-between;gap:6px;height:32px;width:100%;min-width:0;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s}
.tbp-select-trigger[aria-expanded=true]{border-color:var(--tbp-ac)}
.tbp-select-trigger:disabled{opacity:.5;cursor:default}
.tbp-select-val{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap}
.tbp-select-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-select-chev{flex:none;color:var(--tbp-t3);transition:transform .14s}
.tbp-select-trigger[aria-expanded=true] .tbp-select-chev{transform:rotate(180deg)}
.tbp-badge-n{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:10px;font-weight:600;font-variant-numeric:tabular-nums}
.tbp-count-pill{font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;white-space:nowrap}
.tbp-filters{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;padding-top:8px;border-top:.5px solid var(--tbp-b1);font-size:12px}
.tbp-filter-group{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-filter-label{font-size:11px;font-weight:500;color:var(--tbp-t3);margin-right:2px}
.tbp-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-chip[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-switch-row{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:var(--tbp-t2);user-select:none}
.tbp-filter-end{display:inline-flex;align-items:center;gap:12px;margin-left:auto;flex-wrap:wrap}
.tbp-mobile-cols{display:none;flex-wrap:wrap;gap:5px;padding:8px 12px 6px;border-bottom:.5px solid var(--tbp-b1);flex:none}
.tbp-mobile-cols::-webkit-scrollbar{display:none}
.tbp-body{flex:1;min-height:0;display:flex;overflow:hidden;position:relative}
.tbp-body::before,.tbp-body::after{content:'';position:absolute;top:0;bottom:0;width:28px;pointer-events:none;z-index:4;opacity:0;transition:opacity .16s ease}
.tbp-body::before{left:0;background:linear-gradient(to right,var(--dsw-alias-bg-base),transparent)}
.tbp-body::after{right:0;background:linear-gradient(to left,var(--dsw-alias-bg-base),transparent)}
.tbp-body[data-scroll-x-left=true]::before,.tbp-body[data-scroll-x-right=true]::after{opacity:1}
.tbp-main{flex:1;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;position:relative}
.tbp-main.is-board{display:flex;flex-direction:column;align-items:flex-start;overflow-x:auto;overflow-y:hidden;scrollbar-gutter:auto;scroll-behavior:smooth;scrollbar-width:thin;scrollbar-color:var(--dsw-alias-scrollbar-bg-l2) transparent}
.tbp-main.is-board>.tbp-error-wrap{width:100%;flex:none}
.tbp-board{display:flex;align-items:stretch;gap:10px;padding:12px 16px 14px;flex:1 1 0;min-height:0;width:max-content;min-width:100%}
.tbp-col{display:flex;flex-direction:column;width:clamp(210px,calc((100cqw - 72px) / 5),290px);min-width:0;flex:0 0 auto;height:100%;max-height:100%;min-height:0;overflow:hidden;border-radius:var(--dsw-radius-md,12px);background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);transition:border-color .14s,background-color .14s,box-shadow .14s}
.tbp-col[data-drop-active=target]{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 10%,var(--tbp-col-bg));box-shadow:inset 0 0 0 1.5px var(--tbp-ac),0 0 0 2px color-mix(in srgb,var(--tbp-ac) 16%,transparent)}
.tbp-col[data-drop-active=target] .tbp-col-head{background:color-mix(in srgb,var(--tbp-ac) 12%,transparent);border-bottom-color:color-mix(in srgb,var(--tbp-ac) 35%,transparent)}
.tbp-col[data-drop-active=same]{border-color:color-mix(in srgb,var(--tbp-ac) 55%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tbp-ac) 40%,transparent)}
.tbp-col.is-collapsed{width:42px;flex:0 0 42px;align-items:center;cursor:pointer;padding:10px 0;gap:10px}
.tbp-col.is-collapsed[data-drop-active=target]{color:var(--tbp-ac)}
.tbp-col.is-collapsed[data-drop-active=target] .tbp-col-vert{color:var(--tbp-ac);font-weight:600}
.tbp-col-vert{writing-mode:vertical-rl;text-orientation:mixed;font-size:12px;font-weight:500;color:var(--tbp-t2);white-space:nowrap;max-height:180px;overflow:hidden;text-overflow:ellipsis}
.tbp-col-head{display:flex;align-items:center;gap:6px;height:38px;padding:0 8px 0 11px;border-bottom:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px) var(--dsw-radius-md,12px) 0 0;flex:none;min-width:0;transition:background-color .14s,border-color .14s}
.tbp-col-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:600;color:var(--tbp-t1)}
.tbp-col-count{flex:none;font-size:11px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;padding:0 4px}
.tbp-col-acts{display:flex;align-items:center;gap:2px;flex:none}
.tbp-col-body{flex:0 1 auto;display:flex;flex-direction:column;gap:6px;padding:8px;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-gutter:stable;transition:background-color .12s,box-shadow .12s}
.tbp-col-body[data-drop=append]{background:color-mix(in srgb,var(--tbp-ac) 7%,transparent)}
.tbp-col-empty{padding:18px 8px;text-align:center;font-size:11.5px;color:var(--tbp-t3)}
.tbp-col-quick{flex:none;display:flex;align-items:center;gap:5px;padding:6px 8px 8px}
.tbp-col-quick.has-items{border-top:.5px solid var(--tbp-b1)}
.tbp-col-quick-btn{display:flex;align-items:center;gap:5px;width:100%;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;cursor:pointer;text-align:left;transition:background-color .12s,color .12s}
.tbp-add-stage-col{flex:0 0 180px;align-self:flex-start;height:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:.5px dashed var(--tbp-b2);border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12.5px;cursor:pointer;transition:background-color .12s,color .12s,border-color .12s}
.tbp-more-bar{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;padding:4px 2px 2px}
.tbp-more-bar.is-list{justify-content:flex-start;padding:6px 10px;border-top:.5px solid var(--tbp-b1);background:color-mix(in srgb,var(--tbp-col-bg) 55%,var(--tbp-card))}
.tbp-more-btn{display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 10px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:var(--tbp-card);color:var(--tbp-t2);font:inherit;font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-more-btn.is-muted{border-color:transparent;background:transparent;color:var(--tbp-t3);font-weight:400;padding:0 7px}
.tbp-focus-clear-note{padding:12px 10px;text-align:center;font-size:12px;color:var(--tbp-t3)}
.tbp-focus-closed-toggle{display:flex;align-items:center;gap:6px;width:100%;height:32px;margin-top:4px;padding:0 8px;border:0;border-top:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;font-weight:500;text-align:left;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-swim-wrap{display:flex;flex-direction:column;min-width:max-content;padding:12px 16px 24px;gap:10px}
.tbp-swim-cols-head{display:flex;gap:10px;position:sticky;top:0;z-index:5;background:var(--dsw-alias-bg-base);padding:4px 0 8px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-swim-col-h{width:clamp(220px,calc((100cqw - 136px) / 4),300px);flex:0 0 auto;display:flex;align-items:center;gap:6px;height:34px;padding:0 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);min-width:0;transition:border-color .14s,background-color .14s}
.tbp-swim-col-h[data-drop-active=target]{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 12%,var(--tbp-col-bg))}
.tbp-swim-col-h.is-collapsed{width:42px;flex:0 0 42px;justify-content:center;padding:0}
.tbp-lane{display:flex;flex-direction:column;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-col-bg)}
.tbp-lane-head{display:flex;align-items:center;gap:7px;height:36px;padding:0 12px;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer;border-bottom:.5px solid var(--tbp-b1)}
.tbp-lane.is-collapsed .tbp-lane-head{border-bottom:0}
.tbp-lane-row{display:flex;gap:10px;padding:8px}
.tbp-lane-cell{width:clamp(220px,calc((100cqw - 136px) / 4),300px);flex:0 0 auto;min-height:86px;max-height:460px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base);transition:border-color .14s,background-color .14s,box-shadow .14s}
.tbp-lane-cell.is-collapsed{width:42px;flex:0 0 42px;align-items:center;justify-content:center;color:var(--tbp-t3);font-size:11px}
.tbp-lane-cell[data-drop-active=target]{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 11%,var(--dsw-alias-bg-base));box-shadow:inset 0 0 0 1.5px var(--tbp-ac),0 0 0 2px color-mix(in srgb,var(--tbp-ac) 15%,transparent)}
.tbp-lane-cell[data-drop-active=same]{border-color:color-mix(in srgb,var(--tbp-ac) 55%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tbp-ac) 40%,transparent)}
.tbp-lane-cell[data-drop=append]{background:color-mix(in srgb,var(--tbp-ac) 12%,var(--dsw-alias-bg-base))}
.tbp-card{position:relative;display:flex;flex-direction:column;gap:4px;padding:8px 10px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-card);cursor:pointer;user-select:none;transition:border-color .12s,background-color .12s,box-shadow .12s,opacity .12s}
.tbp-card.is-dragging{opacity:.42}
.tbp-card.is-selected{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 6%,var(--tbp-card))}
.tbp-card.is-focused{box-shadow:0 0 0 1.5px var(--tbp-ac)}
.tbp-card[data-drop=nest]{box-shadow:inset 0 0 0 1.5px var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 10%,var(--tbp-card))}
.tbp-card[data-drop=before]::before,.tbp-card[data-drop=after]::after{content:'';position:absolute;left:2px;right:2px;height:2.5px;border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-ac);box-shadow:0 0 0 1px color-mix(in srgb,var(--tbp-ac) 24%,transparent);pointer-events:none;z-index:4}
.tbp-card[data-drop=before]::before{top:-4px}
.tbp-card[data-drop=after]::after{bottom:-4px}
.tbp-nest-chip{position:absolute;right:6px;bottom:6px;z-index:5;padding:1px 8px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:10.5px;font-weight:600;line-height:16px;pointer-events:none;white-space:nowrap}
.tbp-card-top{display:flex;align-items:center;gap:5px;min-width:0;font-size:11px;line-height:16px;color:var(--tbp-t3)}
.tbp-card-id{font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3);flex:none}
.tbp-card-top-right{display:flex;align-items:center;gap:2px;margin-left:auto;flex:none}
.tbp-inline-trigger{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:inherit;cursor:pointer;flex:none;transition:background-color .12s}
.tbp-quick-chat{transition:opacity .12s,background-color .12s}
.tbp-rt-pill{display:inline-flex;align-items:center;gap:4px;padding:0 7px;min-height:24px;height:24px;border-radius:999px;corner-shape:round;font-size:10.5px;font-weight:500;line-height:16px;white-space:nowrap;flex:none}
.tbp-rt-pill[data-rt=running]{background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-rt-pill[data-rt=needs_attention]{background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-rt-pill[data-rt=error]{background:var(--tbp-er-bg);color:var(--tbp-er)}
.tbp-rt-pill[data-rt=ready]{background:var(--tbp-ok-bg);color:var(--tbp-ok)}
.tbp-rt-pill.is-clickable{border:0;font-family:inherit;cursor:pointer;transition:filter .12s}
.tbp-parent-crumb{display:inline-flex;align-items:center;gap:3px;max-width:100%;min-width:0;min-height:24px;padding:0;border:0;background:none;color:var(--tbp-t3);font:inherit;font-size:11px;line-height:15px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-card-title-btn{display:block;width:100%;min-height:24px;padding:3px 0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:13px;line-height:18px;font-weight:500;text-align:left;cursor:pointer;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-card-labels{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.tbp-label-pill{display:inline-flex;align-items:center;gap:4px;height:18px;max-width:140px;min-width:0;padding:0 6px;border-radius:999px;corner-shape:round;border:.5px solid color-mix(in srgb,var(--lbl-c) 35%,transparent);background:color-mix(in srgb,var(--lbl-c) 12%,transparent);color:var(--tbp-t1);font-size:10.5px;line-height:16px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-label-dot{width:5.5px;height:5.5px;border-radius:50%;corner-shape:round;flex:none;background:var(--lbl-c)}
.tbp-card-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px;font-size:11px;line-height:16px;color:var(--tbp-t3)}
.tbp-meta-item{display:inline-flex;align-items:center;gap:3px;white-space:nowrap;font-variant-numeric:tabular-nums}
.tbp-meta-item[data-tone=danger]{color:var(--tbp-er);font-weight:500}
.tbp-meta-item[data-tone=warn]{color:var(--tbp-wn);font-weight:500}
.tbp-meta-item[data-tone=ok]{color:var(--tbp-ok)}
.tbp-dep-chip{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 6px;border-radius:999px;corner-shape:round;font-size:10.5px;font-weight:500;line-height:16px;white-space:nowrap;flex:none;font-variant-numeric:tabular-nums}
.tbp-dep-chip[data-tone=warn]{background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-dep-chip[data-tone=danger]{background:var(--tbp-er-bg);color:var(--tbp-er)}
.tbp-dep-hover{gap:6px;min-width:220px;max-width:300px}
.tbp-dep-hover-head{font-size:11.5px;font-weight:600;color:var(--tbp-t1)}
.tbp-dep-hover-head.is-danger{color:var(--tbp-er)}
.tbp-dep-hover-list{display:flex;flex-direction:column;gap:4px}
.tbp-dep-hover-row{display:flex;align-items:center;gap:6px;min-width:0;font-size:11.5px;line-height:16px;color:var(--tbp-t2)}
.tbp-dep-hover-row.is-cancelled{color:var(--tbp-er)}
.tbp-dep-hover-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-dep-hover-stage{flex:none;font-size:10.5px;color:var(--tbp-t3)}
.tbp-dep-hover-stage.is-cancelled{color:var(--tbp-er);font-weight:500}
.tbp-dep-field{display:flex;flex-direction:column;gap:4px;min-width:0;width:100%}
.tbp-dep-list{display:flex;flex-direction:column;gap:2px;min-width:0}
.tbp-dep-item{display:flex;align-items:center;gap:6px;min-height:28px;padding:3px 6px;margin:0 -6px;border-radius:var(--dsw-radius-sm,6px);color:var(--tbp-t1);font-size:12px;line-height:17px;min-width:0;overflow:hidden;transition:background-color .12s,opacity .12s}
.tbp-dep-item.is-done{opacity:.68;color:var(--tbp-t3)}
.tbp-dep-item.is-done .tbp-dep-item-title{text-decoration:line-through}
.tbp-dep-item.is-cancelled{color:var(--tbp-er)}
.tbp-dep-item.is-blocking{width:calc(100% + 12px);border:0;background:transparent;font:inherit;font-size:12px;text-align:left;cursor:pointer}
.tbp-dep-item-jump{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;min-height:24px;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:12px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-dep-item-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-dep-done-ico{display:inline-flex;align-items:center;justify-content:center;color:var(--tbp-ok);flex:none}
.tbp-dep-item-x{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:opacity .12s,background-color .12s,color .12s}
.tbp-dep-sub{display:flex;flex-direction:column;gap:4px;padding-top:8px;min-width:0}
.tbp-compact-deps{display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:.5px solid var(--tbp-b1);min-width:0}
.tbp-compact-deps-grp{display:flex;flex-direction:column;gap:3px;min-width:0}
.tbp-dep-pills{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.tbp-dep-pill{display:inline-flex;align-items:center;gap:2px;max-width:100%;min-width:0;height:24px;padding:0 4px 0 7px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font-size:11.5px;line-height:16px}
.tbp-dep-pill.is-done{border-color:color-mix(in srgb,var(--tbp-ok) 34%,transparent);background:var(--tbp-ok-bg)}
.tbp-dep-pill.is-cancelled{border-color:color-mix(in srgb,var(--tbp-er) 42%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er)}
.tbp-dep-pill-jump{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:220px;min-height:24px;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-dep-pill-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-dep-warn-note{display:flex;align-items:flex-start;gap:5px;font-size:11.5px;line-height:16px;color:var(--tbp-er)}
.tbp-dep-warn-note>svg{flex:none;margin-top:2px}
.tbp-drawer-deps-row{display:flex;align-items:flex-start;gap:8px;padding-top:6px;border-top:.5px solid var(--tbp-b1);min-width:0}
.tbp-drawer-deps-key{flex:none;font-size:11.5px;line-height:24px;color:var(--tbp-t3);white-space:nowrap}
.tbp-dep-down-list{display:flex;flex-direction:column;gap:4px}
.tbp-dep-down-row{display:flex;align-items:center;gap:7px;width:100%;min-height:32px;padding:5px 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);color:var(--tbp-t1);font:inherit;font-size:12px;text-align:left;cursor:pointer;min-width:0;overflow:hidden;transition:background-color .12s,border-color .12s}
.tbp-dep-down-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-dep-warn-box{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:.5px solid color-mix(in srgb,var(--tbp-wn) 40%,transparent);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-wn-bg)}
.tbp-dep-warn-head{display:flex;align-items:flex-start;gap:6px;font-size:12.5px;line-height:18px;font-weight:500;color:var(--tbp-wn)}
.tbp-dep-warn-head>svg{flex:none;margin-top:2px}
.tbp-dep-warn-list{display:flex;flex-direction:column;gap:5px;min-width:0}
.tbp-dep-warn-item{display:flex;align-items:center;gap:7px;min-width:0;padding:5px 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-xs,6px);background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--tbp-t1)}
.tbp-dep-warn-item.is-cancelled{border-color:color-mix(in srgb,var(--tbp-er) 38%,transparent);background:var(--tbp-er-bg)}
.tbp-dep-warn-item-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-meta-btn{display:inline-flex;align-items:center;gap:3px;min-height:24px;height:24px;padding:0 7px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:10.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s}
.tbp-sub-toggle{display:inline-flex;align-items:center;gap:3px;min-height:24px;height:24px;padding:0 7px 0 5px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:10.5px;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-sub-toggle[data-tone=ok]{color:var(--tbp-ok);border-color:color-mix(in srgb,var(--tbp-ok) 32%,transparent);background:var(--tbp-ok-bg)}
.tbp-sub-toggle[aria-expanded=true]{border-color:var(--tbp-b3);color:var(--tbp-t1)}
.tbp-card-subs{display:flex;flex-direction:column;gap:1px;margin-top:4px;padding-top:6px;border-top:.5px solid var(--tbp-b1);max-height:240px;overflow-y:auto;overscroll-behavior:contain}
.tbp-card-sub-row{display:flex;align-items:center;gap:5px;min-height:24px;padding:2px 4px;margin:0 -4px;border-radius:var(--dsw-radius-xs,4px);min-width:0;transition:background-color .1s}
.tbp-card-sub-row.is-selected{background:color-mix(in srgb,var(--tbp-ac) 10%,transparent)}
.tbp-card-sub-row.is-cancelled{opacity:.65}
.tbp-card-sub-chk{display:inline-flex;align-items:center;justify-content:center;flex:none}
.tbp-card-sub-id{font-family:var(--tbp-mono);font-size:10px;color:var(--tbp-t3);flex:none}
.tbp-card-sub-title{flex:1 1 auto;min-width:0;min-height:24px;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:11.5px;line-height:24px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-card-sub-title.is-done,.tbp-list-title-btn.is-done{color:var(--tbp-t3);text-decoration:line-through}
.tbp-sub-chat-btn,.tbp-sub-del-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:opacity .12s,background-color .12s,color .12s}
.tbp-sub-del-confirm{display:inline-flex;align-items:center;gap:3px;flex:none}
.tbp-sub-del-yes{min-height:24px;height:24px;padding:0 7px;border:0;border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-er);color:var(--dsw-alias-label-on-color);font:inherit;font-size:10.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer}
.tbp-sub-del-no{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-card);color:var(--tbp-t2);cursor:pointer}
.tbp-list-subs{display:flex;flex-direction:column;position:relative;background:color-mix(in srgb,var(--tbp-col-bg) 55%,var(--tbp-card))}
.tbp-list-subs::before{content:'';position:absolute;left:18px;top:0;bottom:8px;width:1px;background:var(--tbp-b1);pointer-events:none}
.tbp-list-row.is-subtask{min-height:32px;padding:3px 10px 3px 32px}
.tbp-list-row.is-subtask.is-cancelled{opacity:.65}
.tbp-focus-group{display:flex;flex-direction:column;gap:2px}
.tbp-focus-item-title-btn{width:100%;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;line-height:17px;font-weight:500;text-align:left;cursor:pointer;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-focus-subs{display:flex;flex-direction:column;gap:1px;margin:0 2px 2px 14px;padding:4px 6px 4px 10px;border-left:1px solid var(--tbp-b2)}
.tbp-focus-sub-row{min-height:26px}
.tbp-sub-entry{display:flex;flex-direction:column;gap:4px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-sub-entry:last-child{border-bottom:0}
.tbp-sub-entry>.tbp-sub-row{border-bottom:0}
.tbp-list{display:flex;flex-direction:column;padding:12px 16px 32px;gap:12px;max-width:1180px;margin:0 auto;width:100%}
.tbp-list-group{border:0;border-radius:0;background:transparent;transition:background-color 120ms ease}
.tbp-list-group[data-drop-active=target]{background:color-mix(in srgb,var(--tbp-ac) 7%,transparent);box-shadow:inset 0 0 0 1px var(--tbp-ac)}
.tbp-list-group[data-drop-active=target] .tbp-list-ghead{background:color-mix(in srgb,var(--tbp-ac) 12%,var(--tbp-col-bg));border-bottom-color:color-mix(in srgb,var(--tbp-ac) 35%,transparent)}
.tbp-list-group[data-drop-active=same]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tbp-ac) 35%,transparent)}
.tbp-list-ghead{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:7px;height:34px;padding:0 12px;background:var(--dsw-alias-bg-base);border-bottom:.5px solid var(--tbp-b1);border-radius:0;transition:background-color 120ms ease,border-color 120ms ease}
.tbp-list-group.is-collapsed .tbp-list-ghead{border-bottom:.5px solid var(--tbp-b1);border-radius:0}
.tbp-list-gtoggle{display:inline-flex;align-items:center;gap:7px;flex:1;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-list-rows{display:flex;flex-direction:column}
.tbp-list-row{position:relative;display:flex;align-items:center;gap:8px;min-height:38px;padding:5px 12px;border-top:0;border-bottom:.5px solid var(--tbp-b1);cursor:pointer;user-select:none;transition:background-color 100ms ease,opacity 120ms ease}
.tbp-list-id{width:72px;flex:0 0 72px;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-list-due{min-width:84px;justify-content:flex-end;font-variant-numeric:tabular-nums}
.tbp-list-lbl-more{flex:none;padding:0 5px;height:18px;border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t3);font-size:10.5px;line-height:18px;font-variant-numeric:tabular-nums}
.tbp-list-live-dot{flex:none;width:8px;height:8px;padding:0;border:0;border-radius:50%;corner-shape:round;cursor:pointer;background:var(--dsw-alias-state-business-primary)}
.tbp-list-live-dot.is-running{background:var(--dsw-alias-state-business-primary);animation:tbp-live-pulse 1.6s ease-in-out infinite}
.tbp-list-live-dot.is-warn{background:var(--dsw-alias-state-warn-primary)}
.tbp-list-live-dot.is-error{background:var(--dsw-alias-state-error-primary)}
@keyframes tbp-live-pulse{0%,100%{opacity:.35}50%{opacity:1}}
.tbp-list-top-action{display:flex;align-items:center;padding:4px 12px 2px}
.tbp-list-quick-trigger{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;cursor:pointer;transition:background-color 100ms ease,color 100ms ease}
.tbp-list-quick-bar{display:flex;align-items:center;gap:8px;margin:8px 12px 4px;padding:6px 10px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill);color:var(--tbp-t2)}
.tbp-list-quick-in{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:13px;outline:none}
.tbp-list-quick-in::placeholder{color:var(--tbp-t3)}
.tbp-list-quick-hint{flex:none;font-size:11px;color:var(--tbp-t3);white-space:nowrap}
.tbp-card-id,.tbp-col-count,.tbp-sec-cnt,.tbp-ev-meta,.tbp-tl-time,.tbp-meta-item,.tbp-id-pill,.tbp-kv-mono{font-variant-numeric:tabular-nums}
.tbp-sub-drag-handle{display:inline-flex;align-items:center;justify-content:center;width:14px;height:18px;flex:none;color:var(--tbp-t3);cursor:grab;opacity:.45;transition:opacity 110ms ease,color 110ms ease}
.tbp-sub-entry.is-dragging{opacity:.48}
.tbp-sub-entry.is-drop-over{box-shadow:inset 0 2px 0 var(--tbp-ac)}
.tbp-sub-row.is-done{opacity:.72}
.tbp-sub-row,.tbp-sub-btn{transition:background-color 120ms ease,opacity 120ms ease,color 120ms ease}
.tbp-ev-thumbs.tbp-ev-gallery{display:flex;flex-wrap:wrap;gap:6px;padding-top:4px}
.tbp-ev-thumbs.tbp-ev-gallery .tbp-ev-thumb-btn{width:64px;height:48px;flex:none;aspect-ratio:auto;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b1)}
.tbp-drawer-primary-act{flex:none}
@media (hover:hover){.tbp-list-quick-trigger:hover{background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-sub-row:hover .tbp-sub-drag-handle{opacity:1;color:var(--tbp-t2)}}
.tbp-list-row.is-dragging{opacity:.42}
.tbp-list-row[data-drop=nest]{box-shadow:inset 0 0 0 1.5px var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 10%,var(--tbp-card))}
.tbp-list-row[data-drop=before]::before,.tbp-list-row[data-drop=after]::after{content:'';position:absolute;left:8px;right:8px;height:2.5px;border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-ac);box-shadow:0 0 0 1px color-mix(in srgb,var(--tbp-ac) 24%,transparent);pointer-events:none;z-index:4}
.tbp-list-row[data-drop=before]::before{top:-1px}
.tbp-list-row[data-drop=after]::after{bottom:-1px}
.tbp-list-row.is-selected{background:color-mix(in srgb,var(--tbp-ac) 8%,transparent)}
.tbp-list-row.is-focused{box-shadow:inset 2px 0 0 var(--tbp-ac)}
.tbp-list-main{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow:hidden}
.tbp-list-title-btn{flex:1 1 auto;min-width:0;min-height:24px;line-height:24px;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:13px;font-weight:500;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-list-end{display:flex;align-items:center;gap:6px;flex:none}
.tbp-drawer{width:clamp(370px,40vw,540px);flex:none;display:flex;flex-direction:column;border-left:.5px solid var(--tbp-b2);background:var(--dsw-alias-bg-base);overflow:hidden;z-index:20}
.tbp-drawer.is-chat{width:clamp(420px,46vw,680px)}
.tbp-drawer.is-split{width:clamp(680px,58vw,960px)}
.tbp-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:46px;padding:8px 12px 8px 14px;border-bottom:.5px solid var(--tbp-b1);flex:none}
.tbp-drawer-head-end{display:flex;align-items:center;gap:4px;flex:none}
.tbp-tab-lbl{display:inline-flex;align-items:center;gap:5px}
.tbp-tab-cnt{font-size:10.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-drawer-split{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-drawer-split-details{width:min(340px,100%);flex:none;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-right:.5px solid var(--tbp-b1);padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px}
.tbp-drawer-split-chat{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.tbp-embed{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base)}
.tbp-embed-bar{flex:none;display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 10px;border-bottom:.5px solid var(--tbp-b1);background:var(--tbp-col-bg)}
.tbp-embed-sessions{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none}
.tbp-embed-sessions::-webkit-scrollbar{display:none}
.tbp-embed-tab{display:inline-flex;align-items:center;gap:5px;flex:none;max-width:190px;min-width:0;height:26px;padding:0 9px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-embed-tab[aria-selected=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-embed-tab-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-embed-single{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--tbp-t1)}
.tbp-embed-switcher-wrap{min-width:0;max-width:100%;flex:0 1 auto;display:inline-flex}
.tbp-embed-switcher{display:inline-flex;align-items:center;gap:6px;max-width:min(280px,100%);min-width:0;height:28px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:12px;font-weight:500;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-embed-count{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:17px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--tbp-act);color:var(--tbp-t2);font-size:10.5px;font-weight:500;font-variant-numeric:tabular-nums}
.tbp-embed-primary-tag{flex:none;display:inline-flex;align-items:center;height:17px;padding:0 5px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;font-size:10px;line-height:15px;color:var(--tbp-t3);white-space:nowrap}
.tbp-embed-chev{flex:none;color:var(--tbp-t3)}
.tbp-picker-menu{width:min(340px,calc(100vw - 24px))}
.tbp-menu-row{display:flex;align-items:center;gap:6px;width:100%;min-width:0;overflow:hidden}
.tbp-menu-row.is-closed{opacity:.72}
.tbp-menu-mono{flex:none;font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3)}
.tbp-menu-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-menu-title.is-mono{font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t2)}
.tbp-menu-meta{flex:none;max-width:116px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-menu-badge{flex:none;display:inline-flex;align-items:center;height:17px;padding:0 5px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;font-size:10px;line-height:15px;color:var(--tbp-t3);white-space:nowrap}
.tbp-menu-badge.is-warn{border-color:color-mix(in srgb,var(--tbp-wn) 40%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-stage-dot{width:8px;height:8px;border-radius:50%;corner-shape:round;flex:none}
.tbp-kv-parent-menu{flex:1 1 auto;min-width:0;display:flex}
.tbp-embed-tools{display:inline-flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.tbp-embed-body{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;position:relative}
.tbp-embed-body>*{flex:1;min-height:0}
.tbp-embed-empty{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px 24px;text-align:center;color:var(--tbp-t2)}
.tbp-embed-empty p{margin:0;max-width:340px;font-size:12.5px;color:var(--tbp-t3)}
.tbp-embed-empty-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px}
.tbp-embed-status{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:28px 20px;text-align:center;color:var(--tbp-t3);font-size:12.5px}
.tbp-sess-focus-btn{flex:1;min-width:0;min-height:24px;line-height:24px;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-sess-focus-btn[data-mono=true]{font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t2)}
.tbp-main.is-focus{overflow:hidden;display:flex;flex-direction:column}
.tbp-focus{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-focus-rail{width:clamp(260px,26vw,340px);flex:0 0 clamp(260px,26vw,340px);min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-right:.5px solid var(--tbp-b1);background:var(--tbp-col-bg);padding:8px;display:flex;flex-direction:column;gap:6px}
.tbp-focus-item{display:flex;flex-direction:column;gap:4px;width:100%;padding:9px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-card);color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s,box-shadow .12s}
.tbp-focus-item.is-selected{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 7%,var(--tbp-card))}
.tbp-focus-item.is-focused{box-shadow:0 0 0 1px var(--tbp-ac)}
.tbp-focus-item-top{display:flex;align-items:center;gap:5px;min-width:0}
.tbp-focus-item-top-end{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex:none}
.tbp-focus-item-title{font-size:12.5px;line-height:17px;font-weight:500;color:var(--tbp-t1);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-focus-item-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11px;line-height:15px;color:var(--tbp-t3)}
.tbp-focus-work{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base)}
.tbp-focus-bar{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 12px;border-bottom:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base)}
.tbp-focus-back{display:none}
.tbp-focus-head-info{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:7px;overflow:hidden}
.tbp-focus-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;font-weight:600;color:var(--tbp-t1)}
.tbp-focus-acts{display:flex;align-items:center;gap:5px;flex:none;flex-wrap:wrap}
.tbp-focus-main{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-focus-details-side{width:min(340px,100%);flex:none;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-left:.5px solid var(--tbp-b1);padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px;background:var(--dsw-alias-bg-base)}
.tbp-focus-details-full{flex:1;min-width:0;min-height:0;overflow-y:auto;scrollbar-gutter:stable;padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px;background:var(--dsw-alias-bg-base)}
.tbp-crumb{display:flex;align-items:center;gap:5px;flex:1 1 auto;min-width:0;font-size:12px;color:var(--tbp-t3);overflow:hidden;white-space:nowrap}
.tbp-crumb-project{display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden}
.tbp-crumb-project>span:last-child{overflow:hidden;text-overflow:ellipsis}
.tbp-crumb-key{flex:none;white-space:nowrap;font-family:var(--tbp-mono);color:var(--tbp-t1);font-weight:500}
.tbp-crumb-btn{display:inline-flex;align-items:center;min-height:24px;padding:0;border:0;background:none;color:var(--tbp-t2);font:inherit;cursor:pointer;max-width:130px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-drawer-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px}
.tbp-drawer-body.is-sticky-host{padding:0;gap:0}
.tbp-drawer-inner{padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px;min-width:0}
.tbp-confirm-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 11px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er);font-size:12px}
.tbp-banner{display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b2);background:var(--tbp-col-bg);font-size:12px;color:var(--tbp-t2)}
.tbp-banner[data-tone=warn]{border-color:color-mix(in srgb,var(--tbp-wn) 40%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-banner[data-tone=error]{border-color:color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er)}
.tbp-title-row{display:flex;align-items:flex-start;gap:8px;min-width:0}
.tbp-title-input{flex:1 1 auto;min-width:0;width:100%;padding:3px 5px;margin:0 -5px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:20px;line-height:1.32;font-weight:660;letter-spacing:-.016em;resize:none;height:auto;min-height:34px;overflow:hidden;overflow-wrap:anywhere;cursor:text;transition:background-color .12s,border-color .12s}
.tbp-title-input.is-drawer{font-size:22px;line-height:1.3;font-weight:680;letter-spacing:-.018em}
.tbp-title-input.is-spec{font-size:27px;line-height:1.28;font-weight:700;letter-spacing:-.022em;min-height:40px;padding:3px 6px;margin:0 -6px}
.tbp-title-input:focus{border-color:var(--tbp-ac);background:var(--tbp-col-bg);outline:none;box-shadow:0 0 0 1px color-mix(in srgb,var(--tbp-ring) 35%,transparent)}
.tbp-title-input:focus-visible{border-color:var(--tbp-ac);box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) var(--tbp-ring)}
.tbp-drawer-title-wrap,.tbp-spec-title-wrap{display:flex;flex:none;flex-direction:column;gap:4px;min-width:0}
.tbp-spec-title-wrap{padding-bottom:4px}
.tbp-save-pill{display:inline-flex;align-items:center;gap:4px;flex:none;height:20px;padding:0 6px;border-radius:999px;corner-shape:round;font-size:11px;line-height:16px;color:var(--tbp-t3);white-space:nowrap}
.tbp-save-pill.is-saved{color:var(--tbp-ok)}
.tbp-save-pill.is-error{color:var(--tbp-er);font-weight:500}
.tbp-save-dot{width:5px;height:5px;border-radius:50%;corner-shape:round;background:var(--tbp-ac);flex:none;animation:tbp-save-pulse 1.2s ease-in-out infinite}
@keyframes tbp-save-pulse{0%,100%{opacity:.3}50%{opacity:1}}
.tbp-vsep{width:.5px;height:14px;background:var(--tbp-b2);flex:none}
.tbp-spec-back-btn{padding:0 7px 0 4px;height:26px;font-weight:500;color:var(--tbp-t2)}
.tbp-back-chat-btn{padding:0 8px 0 5px;height:26px;font-weight:500;color:var(--tbp-t2)}
.tbp-drawer-back-chat{display:none}
.tbp-peek-body{display:flex;flex-direction:column;gap:14px}
.tbp-peek-hist{display:flex;align-items:center;padding-bottom:8px;margin-bottom:4px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-peek-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;flex-wrap:wrap}
.tbp-peek-foot-l,.tbp-peek-foot-r{display:flex;align-items:center;gap:6px}
.tbp-peek-foot-r{margin-left:auto}
.tbp-peek-empty{padding:20px 0;text-align:center;color:var(--tbp-t2);font-size:13px}
.tbp-id-pill{display:inline-flex;align-items:center;flex:none;min-height:24px;height:24px;padding:0 7px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-col-bg);color:var(--tbp-t1);font-family:var(--tbp-mono);font-size:11px;font-weight:550;letter-spacing:.01em;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-spec-live-btn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;corner-shape:round;border:.5px solid transparent;font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-spec-live-btn[data-rt=running]{background:var(--tbp-ac-bg);border-color:color-mix(in srgb,var(--tbp-ac) 32%,transparent);color:var(--tbp-ac)}
.tbp-spec-live-btn[data-rt=needs_attention]{background:var(--tbp-wn-bg);border-color:color-mix(in srgb,var(--tbp-wn) 38%,transparent);color:var(--tbp-wn)}
.tbp-spec-live-btn[data-rt=error]{background:var(--tbp-er-bg);border-color:color-mix(in srgb,var(--tbp-er) 38%,transparent);color:var(--tbp-er)}
.tbp-spec-preview{display:flex;flex-direction:column;gap:10px;padding:4px 0 8px;min-width:0}
.tbp-spec-drawer-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;padding-bottom:2px}
.tbp-spec-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.tbp-spec-preview-head-l,.tbp-spec-preview-head-r{display:inline-flex;align-items:center;gap:5px;min-width:0}
.tbp-spec-meta-pill{display:inline-flex;align-items:center;gap:3px;height:19px;padding:0 6px;border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);font-size:10.5px;font-variant-numeric:tabular-nums;color:var(--tbp-t2);white-space:nowrap}
.tbp-spec-meta-pill[data-tone=ok]{color:var(--tbp-ok);background:var(--tbp-ok-bg);border-color:color-mix(in srgb,var(--tbp-ok) 30%,transparent)}
.tbp-spec-preview-md{font-size:14px;line-height:1.72;color:var(--tbp-t1);min-width:0;overflow-wrap:anywhere}
.tbp-spec-preview-md.is-chk-interactive input[type="checkbox"]{cursor:pointer;pointer-events:auto;accent-color:var(--tbp-ac)}
.tbp-spec-preview-md.is-asbuilt-flash{border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-state-business-tertiary);transition:background-color .6s ease}
.tbp-spec-preview-md img,.tbp-spec-doc-md img,.tbp-note-md img{max-width:100%;height:auto;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b1);cursor:zoom-in}
.tbp-spec-preview-md img{max-height:220px}
.tbp-note-md img{max-height:280px;margin:6px 0}
.tbp-spec-doc-md img{max-height:520px;margin:10px 0}
:is(.tbp-spec-preview-md,.tbp-note-md,.tbp-spec-md) a[href^="dsh-resource://"]{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;margin:0 1px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,6px);background:var(--tbp-col-bg);color:var(--tbp-t1);text-decoration:none;font-size:.92em;line-height:1.45;cursor:pointer;vertical-align:baseline;transition:background-color .12s,border-color .12s,color .12s}
.tbp-drawer-full-btn{padding:0 7px;gap:4px;font-size:12px;font-weight:500}
.tbp-spec-preview-empty{display:inline-flex;align-items:center;gap:6px;width:100%;padding:8px 6px;margin:0 -6px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-spec-view{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;background:var(--dsw-alias-bg-base);overflow:hidden}
.tbp-spec-top{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px;min-height:48px;padding:7px 14px;border-bottom:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base)}
[data-platform=darwin] .tbp-spec-top{padding-top:calc(8px + var(--dsh-frame-top-clearance,0px))}
.tbp-spec-top-left{grid-column:1;display:flex;align-items:center;gap:8px;min-width:0}
.tbp-spec-top-center{grid-column:2;justify-self:center;display:flex;align-items:center}
.tbp-spec-top-right{grid-column:3;justify-self:end;display:flex;align-items:center;gap:4px;flex:none}
.tbp-spec-panel{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-spec-work-pane{flex:1 1 auto;min-width:0;min-height:0;display:flex;overflow:hidden}
.tbp-spec-panel.is-split .tbp-spec-work-pane{flex:1 1 54%;min-width:0}
.tbp-spec-panel.is-split .tbp-spec-paper{max-width:calc(740px + 76px);padding:20px 38px 56px}
.tbp-spec-split-chat{flex:1 1 46%;min-width:min(380px,100%);min-height:0;display:flex;flex-direction:column;overflow:hidden;border-left:.5px solid var(--tbp-b1)}
.tbp-spec-chat-wrap{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.tbp-spec-body{flex:1;min-height:0;display:flex;overflow:hidden;width:100%}
.tbp-spec-main-wrap{position:relative;flex:1 1 auto;min-width:0;min-height:0;display:flex;overflow:hidden}
.tbp-spec-main{flex:1 1 auto;min-width:0;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable;padding:0}
.tbp-spec-paper{width:100%;max-width:calc(740px + 2 * clamp(20px,4vw,48px));margin:0 auto;padding:28px clamp(20px,4vw,48px) 88px;box-sizing:border-box;display:flex;flex-direction:column;gap:22px;min-width:0}
.tbp-spec-rail{width:min(272px,100%);flex:0 0 min(272px,100%);min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable;border-left:.5px solid var(--tbp-b1);background:color-mix(in srgb,var(--dsw-alias-label-primary) 1.8%,var(--dsw-alias-bg-base));padding:18px 16px 40px;display:flex;flex-direction:column;gap:16px}
.tbp-rail-group{display:flex;flex-direction:column;gap:6px;padding-top:14px;border-top:.5px solid var(--tbp-b1);min-width:0}
.tbp-rail-subhead{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:500;color:var(--tbp-t3);user-select:none}
.tbp-kv-ghost-add{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;height:26px;padding:0 7px;margin-left:-7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s}
.tbp-kv-ghost-add.is-inline{height:24px;font-size:11.5px}
.tbp-kv-ghost-add:disabled{opacity:.45;cursor:default}
.tbp-skill-chip{display:inline-flex;align-items:center;gap:4px;height:22px;max-width:100%;min-width:0;padding:0 4px 0 7px;border-radius:999px;corner-shape:round;border:.5px solid color-mix(in srgb,var(--tbp-ac) 30%,transparent);background:var(--tbp-ac-bg);color:var(--tbp-ac);font-size:11.5px;line-height:16px}
.tbp-skill-chip-name{font-family:var(--tbp-mono);font-size:11px;min-width:0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-narrow-assoc{display:flex;flex-direction:column;gap:10px;padding-top:6px;min-width:0}
.tbp-narrow-assoc-btn{align-self:flex-start;color:var(--tbp-t3);font-weight:500}
.tbp-narrow-assoc-body{display:flex;flex-direction:column;gap:14px;min-width:0}
.tbp-sc-groups{display:flex;flex-direction:column;gap:14px;padding-bottom:4px}
.tbp-sc-group{display:flex;flex-direction:column;gap:6px}
.tbp-sc-group-title{font-size:11.5px;font-weight:600;color:var(--tbp-t3)}
.tbp-sc-list{display:flex;flex-direction:column;gap:2px}
.tbp-sc-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:30px;padding:4px 8px;border-radius:var(--dsw-radius-sm,6px);background:var(--tbp-col-bg)}
.tbp-sc-lbl{font-size:12.5px;color:var(--tbp-t1)}
.tbp-sc-keys{flex:none}
.tbp-ws-nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-bottom:8px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-ws-nav-btn{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-ws-nav-btn[data-tone=warn]{border-color:color-mix(in srgb,var(--tbp-wn) 42%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-ws-nav-btn[data-tone=ok]{border-color:color-mix(in srgb,var(--tbp-ok) 34%,transparent);background:var(--tbp-ok-bg);color:var(--tbp-ok)}
.tbp-ws-nav-cnt{font-size:10.5px;font-variant-numeric:tabular-nums;color:var(--tbp-t3)}
.tbp-ws-nav-cnt[data-tone=warn]{color:var(--tbp-wn)}
.tbp-ws-nav-cnt[data-tone=ok]{color:var(--tbp-ok)}
.tbp-ws-acceptance{display:flex;flex-direction:column;gap:16px}
.tbp-spec-doc-sec{display:flex;flex-direction:column;gap:10px}
.tbp-spec-doc-md{font-size:14.5px;line-height:1.72;color:var(--tbp-t1)}
.tbp-spec-loading{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 16px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-col-bg);color:var(--tbp-t2);font-size:13px}
.tbp-inspector-top{display:flex;flex-direction:column;gap:12px}
.tbp-pipeline{display:flex;flex-direction:column;gap:7px}
.tbp-pipeline.is-compact{gap:5px}
.tbp-pipe-track{display:flex;align-items:center;gap:3px;width:100%;margin:-8px 0}
.tbp-pipe-step{position:relative;flex:1 1 0;min-height:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;cursor:pointer}
.tbp-pipe-step::before{content:'';position:absolute;left:0;right:0;top:50%;height:5px;transform:translateY(-50%);border-radius:999px;corner-shape:round;background:var(--tbp-b2);transition:background-color .14s,height .12s,opacity .14s}
.tbp-pipe-step[data-state=done]::before{background:color-mix(in srgb,var(--stg-c) 46%,var(--tbp-b2))}
.tbp-pipe-step[data-state=active]::before{background:var(--stg-c);height:6px}
.tbp-pipe-step:disabled{opacity:.5;cursor:default}
.tbp-pipe-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.tbp-pipe-cur{display:inline-flex;align-items:center;gap:5px;min-width:0;font-size:12px;font-weight:550;color:var(--tbp-t1)}
.tbp-pipe-cur-btn{display:inline-flex;align-items:center;gap:5px;min-width:0;height:24px;padding:0 6px;margin-left:-6px;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:12px;font-weight:550;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s}
.tbp-pipe-cur-btn:disabled{opacity:.5;cursor:default}
.tbp-pipe-cur-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-pipe-next{display:inline-flex;align-items:center;gap:3px;flex:none;min-height:24px;height:24px;padding:0 7px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s,border-color .12s}
.tbp-pipe-next:disabled{opacity:.45;cursor:default}
.tbp-pulse{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-pulse-pill{display:inline-flex;align-items:center;gap:4px;min-height:24px;height:24px;padding:0 7px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:11px;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-pulse-pill[data-tone=ok]{color:var(--tbp-ok);background:var(--tbp-ok-bg);border-color:color-mix(in srgb,var(--tbp-ok) 30%,transparent)}
.tbp-pulse-pill[data-tone=warn]{color:var(--tbp-wn);background:var(--tbp-wn-bg);border-color:color-mix(in srgb,var(--tbp-wn) 34%,transparent)}
.tbp-pulse-pill[data-tone=danger]{color:var(--tbp-er);background:var(--tbp-er-bg);border-color:color-mix(in srgb,var(--tbp-er) 34%,transparent)}
.tbp-pulse-pill[data-tone=info]{color:var(--tbp-ac);background:var(--tbp-ac-bg);border-color:color-mix(in srgb,var(--tbp-ac) 30%,transparent)}
.tbp-kv-list{display:flex;flex-direction:column;gap:2px}
.tbp-kv-row{display:grid;grid-template-columns:72px minmax(0,1fr);align-items:center;gap:6px;min-height:30px}
.tbp-kv-row.is-labels{align-items:start;padding-top:3px}
.tbp-kv-key{font-size:11.5px;font-weight:500;color:var(--tbp-t3);line-height:24px;user-select:none}
.tbp-kv-val{display:flex;align-items:center;gap:4px;min-width:0}
.tbp-kv-val:not(.tbp-kv-labels):not(.tbp-kv-due):not(.tbp-kv-parent)>span{display:flex;width:100%;min-width:0}
.tbp-kv-btn{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;width:100%;min-width:0;height:28px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,color .12s}
.tbp-kv-btn.is-empty{color:var(--tbp-t3)}
.tbp-kv-btn:disabled{opacity:.5;cursor:default}
.tbp-kv-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-kv-mono{font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3);flex:none}
.tbp-kv-due-wrap{position:relative;display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;height:28px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font-size:12.5px;overflow:hidden;white-space:nowrap;transition:background-color .12s}
.tbp-kv-due-wrap.is-empty{color:var(--tbp-t3)}
.tbp-kv-due-wrap[data-tone=danger]{color:var(--tbp-er);font-weight:500}
.tbp-kv-due-wrap[data-tone=warn]{color:var(--tbp-wn);font-weight:500}
.tbp-kv-date-native{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;margin:0;padding:0;border:0}
.tbp-kv-clear{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:opacity .12s,background-color .12s,color .12s}
.tbp-kv-labels{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-height:28px;padding:2px 0}
.tbp-kv-label-pill{display:inline-flex;align-items:center;gap:4px;height:22px;max-width:100%;min-width:0;padding:0 5px 0 7px;border-radius:999px;corner-shape:round;border:.5px solid color-mix(in srgb,var(--lbl-c) 38%,transparent);background:color-mix(in srgb,var(--lbl-c) 12%,transparent);color:var(--tbp-t1);font-size:11.5px;line-height:16px}
.tbp-kv-label-name{min-width:0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-kv-label-x{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;margin:-5px -5px -5px 0;padding:0;border:0;border-radius:999px;corner-shape:round;background:transparent;color:var(--tbp-t3);cursor:pointer;opacity:.55;transition:opacity .12s,background-color .12s,color .12s}
.tbp-kv-label-x.is-due-x{position:relative;z-index:2}
.tbp-kv-add-lbl{display:inline-flex;align-items:center;gap:4px;min-height:24px;height:24px;padding:0 7px;border:.5px dashed var(--tbp-b2);border-radius:999px;corner-shape:round;background:transparent;color:var(--tbp-t3);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-kv-strip{display:flex;flex-direction:column;gap:8px}
.tbp-prop-pills{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-prop-pill-group{display:inline-flex;align-items:center;gap:2px}
.tbp-prop-pill{display:inline-flex;align-items:center;gap:4px;height:25px;max-width:100%;min-width:0;padding:0 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap;overflow:hidden;transition:background-color .12s,border-color .12s,color .12s}
.tbp-prop-pill.is-stage{background:var(--tbp-col-bg);font-weight:500}
.tbp-prop-pill.is-empty{color:var(--tbp-t3)}
.tbp-prop-pill.is-icon{padding:0 5px;color:var(--tbp-t3)}
.tbp-prop-pill.is-add{border-style:dashed;color:var(--tbp-t3)}
.tbp-prop-pill.is-due{position:relative}
.tbp-prop-pill.is-due[data-tone=danger]{color:var(--tbp-er);border-color:color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg)}
.tbp-prop-pill.is-due[data-tone=warn]{color:var(--tbp-wn);border-color:color-mix(in srgb,var(--tbp-wn) 38%,transparent);background:var(--tbp-wn-bg)}
.tbp-lbl-pop{position:fixed;z-index:86;display:flex;flex-direction:column;gap:6px;width:min(248px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:min(360px,calc(100dvh - 32px));overflow:hidden;padding:8px;border:0;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--tbp-t1);--dsw-elevation-stroke-color:var(--tbp-b2);box-shadow:var(--dsw-elevation-prominent);font-size:12.5px}
.tbp-lbl-pop.is-in-modal{z-index:1020}
.tbp-lbl-pop-search{display:flex;min-width:0}
.tbp-lbl-pop-list{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:1px;max-height:200px;overflow-y:auto;overscroll-behavior:contain}
.tbp-lbl-pop-row{display:flex;align-items:center;gap:3px;border-radius:var(--dsw-radius-sm,6px);min-width:0}
.tbp-lbl-pop-row.is-active,.tbp-lbl-pop-create.is-active{background:var(--tbp-hv);color:var(--tbp-t1)}
.tbp-lbl-pop-toggle{display:flex;align-items:center;gap:7px;flex:1 1 auto;min-width:0;height:28px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:12px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-lbl-pop-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-lbl-pop-chk{flex:none;color:var(--tbp-ac);display:inline-flex}
.tbp-lbl-pop-del{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:opacity .12s,background-color .12s,color .12s}
.tbp-lbl-pop-create{display:flex;align-items:center;gap:6px;width:100%;height:28px;padding:0 8px;border:0;border-top:.5px solid var(--tbp-b1);border-radius:0 0 var(--dsw-radius-sm,6px) var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-ac);font:inherit;font-size:12px;font-weight:500;text-align:left;cursor:pointer}
.tbp-lbl-pop-empty{padding:10px 6px;text-align:center;font-size:11.5px;color:var(--tbp-t3)}
.tbp-lbl-pop-confirm{display:flex;flex-direction:column;gap:6px;padding:7px 8px;border-radius:var(--dsw-radius-sm,6px);border:.5px solid color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er);font-size:11.5px;line-height:1.4}
.tbp-lbl-pop-confirm-acts{display:flex;justify-content:flex-end;gap:5px}
.tbp-composer-imgs{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 10px 8px;border-top:.5px solid var(--tbp-b1)}
.tbp-composer-thumb{position:relative;width:54px;height:54px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b2);background:var(--tbp-col-bg);overflow:hidden;flex:none}
.tbp-composer-thumb-img{display:block;width:100%;height:100%;padding:0;border:0;background:none;cursor:zoom-in}
.tbp-composer-thumb-img img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-composer-thumb-del{position:absolute;top:2px;right:2px;width:24px;height:24px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.tbp-start-images-hint{display:flex;align-items:center;gap:6px;margin-top:4px;padding:6px 9px;border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);color:var(--tbp-t2);font-size:11.5px}
.tbp-composer-box{position:relative;display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);transition:border-color .14s,box-shadow .14s}
.tbp-composer-box:focus-within{border-color:var(--tbp-ring);box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) var(--tbp-ring)}
.tbp-composer-title-row{display:flex;align-items:center;gap:6px;padding-right:8px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-composer-title{flex:1 1 auto;min-width:0;width:100%;padding:10px 4px 6px 12px;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:14px;font-weight:600;line-height:20px;outline:none}
.tbp-composer-title::placeholder{color:var(--tbp-t3);font-weight:400}
.tbp-composer-ai-wrap{display:inline-flex;flex:none}
.tbp-composer-ai-btn{display:inline-flex;align-items:center;gap:4px;flex:none;height:26px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-composer-ai-btn.is-busy{border-color:color-mix(in srgb,var(--tbp-ac) 45%,transparent);background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-composer-ai-btn:disabled{opacity:.78;border-color:var(--tbp-b2);background:var(--tbp-col-bg);color:var(--tbp-t2);cursor:default}
@media (hover: hover){.tbp-composer-ai-btn:hover:not(:disabled){border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-composer-ai-btn.is-busy:hover:not(:disabled){border-color:var(--tbp-ac);background:var(--tbp-ac-bg);color:var(--tbp-ac)}}
.tbp-composer-area{position:relative;display:flex;flex-direction:column}
.tbp-composer-input{width:100%;min-height:112px;max-height:280px;padding:10px 12px;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:13.5px;line-height:21px;resize:none;outline:none}
.tbp-composer-input::placeholder{color:var(--tbp-t3)}
.tbp-composer-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-top:.5px solid var(--tbp-b1)}
.tbp-composer-loading{margin:0;font-size:12px;color:var(--tbp-t3)}
.tbp-bind-row{display:flex;flex-direction:column;gap:4px;padding-top:2px}
.tbp-bind-hint{margin:0;font-size:11.5px;color:var(--tbp-t3);padding-left:22px}
.tbp-composer-slash-btn{display:inline-flex;align-items:center;gap:6px;min-height:24px;padding:3px 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,color .12s}
@media (hover: hover){.tbp-composer-slash-btn:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}}
.tbp-composer-hint{font-size:11px;color:var(--tbp-t3);font-family:var(--tbp-mono)}
.tbp-skill-menu{position:fixed;max-height:220px;overflow-y:auto;overscroll-behavior:contain;padding:4px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font-size:13px;line-height:19px;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);z-index:86;display:flex;flex-direction:column;gap:2px;box-sizing:border-box}
.tbp-skill-menu.is-in-modal{z-index:1010}
.tbp-skill-item{display:flex;align-items:baseline;gap:8px;width:100%;padding:6px 9px;border:0;border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;text-align:left;cursor:pointer}
.tbp-skill-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
@media (hover: hover){.tbp-skill-item:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.tbp-skill-name{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-weight:600;color:var(--dsw-alias-state-business-primary);flex:none}
.tbp-skill-desc{color:var(--dsw-alias-label-secondary);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.tbp-skill-empty{padding:8px 10px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.tbp-desc{width:100%;min-height:96px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:13px;line-height:20px;resize:vertical}
.tbp-desc::placeholder{color:var(--tbp-t3)}
.tbp-desc:focus{border-color:var(--tbp-ac);outline:none}
.tbp-due-row{display:flex;align-items:center;gap:4px}
.tbp-date-input{flex:1;width:100%;min-width:0;height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:13px;line-height:30px;font-variant-numeric:tabular-nums;color-scheme:inherit;transition:border-color .12s,background-color .12s,color .12s}
.tbp-date-input[data-empty=true]{color:var(--tbp-t3)}
.tbp-date-input::-webkit-calendar-picker-indicator{opacity:.52;cursor:pointer}
.tbp-date-input:focus{border-color:var(--tbp-ac);outline:none}
@media (hover:hover){.tbp-date-input:hover:not(:disabled){border-color:var(--tbp-b3)}.tbp-date-input::-webkit-calendar-picker-indicator:hover{opacity:.85}}
.tbp-labels-grid{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-label-toggle{display:inline-flex;align-items:center;gap:5px;min-height:24px;max-width:100%;padding:3px 9px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;line-height:1.35;text-align:left;overflow-wrap:anywhere;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-label-toggle[aria-pressed=true]{border-color:color-mix(in srgb,var(--lbl-c) 55%,transparent);background:color-mix(in srgb,var(--lbl-c) 16%,transparent);color:var(--tbp-t1);font-weight:500}
.tbp-label-toggle.is-suggested{border-style:dashed;color:var(--tbp-t2)}
.tbp-label-toggle.is-suggested[aria-pressed=true]{border-style:solid;border-color:color-mix(in srgb,var(--tbp-ac) 50%,transparent);background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-gen-body{display:flex;flex-direction:column;gap:12px;min-width:0;padding-bottom:4px}
.tbp-gen-running{display:flex;flex-direction:column;align-items:center;gap:10px;padding:28px 16px;text-align:center}
.tbp-gen-run-head{display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:500;color:var(--tbp-t1)}
.tbp-gen-spark{display:inline-flex;color:var(--tbp-ac)}
.tbp-gen-focus-echo{max-width:100%;padding:6px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);color:var(--tbp-t2);font-size:12px;overflow-wrap:anywhere}
.tbp-gen-hint{margin:0;font-size:12px;color:var(--tbp-t3);max-width:420px;line-height:1.5}
.tbp-gen-alert{display:flex;align-items:center;gap:8px;padding:8px 10px;border:.5px solid color-mix(in srgb,var(--tbp-er) 35%,transparent);border-radius:var(--dsw-radius-md,10px);background:var(--tbp-er-bg);color:var(--tbp-er);font-size:12.5px;line-height:1.45}
.tbp-gen-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,10px);background:var(--tbp-col-bg)}
.tbp-gen-route{flex:none}
.tbp-gen-route-in{display:inline-flex;align-items:center;gap:4px}
.tbp-gen-summary{flex:1 1 200px;min-width:0;font-size:12px;color:var(--tbp-t2);line-height:1.45}
.tbp-gen-refine{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.tbp-gen-refine-in{flex:1 1 200px;min-width:0}
.tbp-gen-subopt{flex:none}
.tbp-gen-empty{padding:24px 12px;text-align:center;color:var(--tbp-t3);font-size:12.5px}
.tbp-gen-strip-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}
.tbp-gen-strip-meta{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-gen-strip{display:flex;align-items:center;gap:6px;overflow-x:auto;padding-bottom:2px;overscroll-behavior-x:contain}
.tbp-gen-tab{display:inline-flex;align-items:center;gap:6px;flex:none;max-width:220px;min-width:0;height:30px;padding:0 9px 0 7px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);transition:border-color .12s,background-color .12s}
.tbp-gen-tab[data-active=true]{border-color:var(--tbp-ac);background:var(--tbp-ac-bg)}
.tbp-gen-tab[data-excluded=true]{opacity:.55}
.tbp-gen-tab-btn{flex:1 1 auto;min-width:0;padding:0;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:12px;font-weight:500;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-gen-editor{gap:12px}
.tbp-gen-spec{min-height:132px;font-family:var(--tbp-mono);font-size:12.5px}
.tbp-gen-sec{display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:.5px solid var(--tbp-b1)}
.tbp-gen-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px}
.tbp-gen-add-btn{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-gen-add-btn:disabled{opacity:.45;cursor:default}
.tbp-gen-sublist,.tbp-gen-linklist{display:flex;flex-direction:column;gap:6px}
.tbp-gen-subrow{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-gen-subrow.is-off,.tbp-gen-linkrow.is-off{opacity:.55}
.tbp-gen-sub-in{flex:1 1 0;min-width:0}
.tbp-gen-sub-prio{flex:none;width:116px}
.tbp-gen-del-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:background-color .12s,color .12s}
.tbp-gen-del-btn:disabled{opacity:.4;cursor:default}
.tbp-gen-linkrow{display:flex;align-items:center;gap:8px;padding:6px 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);min-width:0}
.tbp-gen-link-txt{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;gap:1px}
.tbp-gen-link-title{font-size:12.5px;color:var(--tbp-t1);min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-gen-link-ref{font-size:11px;font-family:var(--tbp-mono);color:var(--tbp-t3);min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-gen-bind{display:flex;flex-direction:column;gap:4px;padding-top:6px;border-top:.5px solid var(--tbp-b1)}
.tbp-gen-warn{margin:0;font-size:11.5px;color:var(--tbp-wn)}
.tbp-gen-upd-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tbp-gen-chips{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-gen-chips-lbl{font-size:11.5px;color:var(--tbp-t3)}
.tbp-gen-fhead{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:18px}
.tbp-gen-fhead-acts{display:inline-flex;align-items:center;gap:6px;flex:none}
.tbp-gen-flbl{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:500;color:var(--tbp-t2)}
.tbp-gen-mod-dot{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--tbp-ac);flex:none}
.tbp-gen-delta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11px;line-height:1.4;color:var(--tbp-t3);min-width:0}
.tbp-gen-delta-old{text-decoration:line-through;color:var(--dsw-alias-state-error-primary);opacity:.85;word-break:break-word}
.tbp-gen-delta-arr{color:var(--tbp-t3);flex:none}
.tbp-gen-delta-new{color:var(--dsw-alias-state-success-primary);font-weight:500;word-break:break-word}
.tbp-gen-mode-tabs{display:inline-flex;align-items:center;padding:1px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,5px);background:var(--tbp-col-bg)}
.tbp-gen-mode-btn{padding:1px 7px;min-height:24px;height:24px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11px;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-gen-mode-btn.is-active{background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font-weight:500}
.tbp-diff-stats{display:inline-flex;align-items:center;gap:4px;font-family:var(--tbp-mono);font-size:11px;font-variant-numeric:tabular-nums}
.tbp-diff-add{color:var(--dsw-alias-state-success-primary)}
.tbp-diff-del{color:var(--dsw-alias-state-error-primary)}
.tbp-diff-wrap{margin-top:4px;min-width:0;max-width:100%}
.tbp-gen-revert{padding:0 5px;min-height:24px;height:24px;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-ac);font:inherit;font-size:11px;cursor:pointer;transition:background-color .12s}
.tbp-gen-revert:disabled{opacity:.45;cursor:default}
.tbp-gen-discard{margin-right:auto}
.tbp-compact-check{flex:none;padding:4px;margin:-4px}
.tbp-compact-check>span:last-child{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.tbp-section{display:flex;flex-direction:column;gap:8px;padding-top:14px;border-top:.5px solid var(--tbp-b1);min-width:0}
.tbp-stage-sec{padding-top:18px;gap:10px}
.tbp-rail-section{padding-top:14px;gap:8px}
.tbp-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px;flex-wrap:wrap;min-width:0}
.tbp-sec-collapse-btn{display:inline-flex;align-items:center;gap:6px;min-height:24px;padding:2px 6px 2px 2px;margin-left:-4px;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;min-width:0;transition:background-color .12s,color .12s}
.tbp-sec-title-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-sub-prog-inline{display:inline-flex;align-items:center;gap:6px;margin-left:2px;flex:none}
.tbp-progress-inline{display:inline-block;width:48px;height:4px;border-radius:999px;corner-shape:round;background:var(--tbp-b2);overflow:hidden;flex:none}
.tbp-sec-cnt.is-ok{color:var(--tbp-ok);font-weight:600}
.tbp-ghost-bar{display:flex;align-items:center;gap:4px 8px;flex-wrap:wrap;padding-top:14px;border-top:.5px solid var(--tbp-b1)}
.tbp-ghost-bar-btn{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 8px;margin-left:-4px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s,border-color .12s}
.tbp-ghost-bar-btn:disabled{opacity:.45;cursor:default}
.tbp-sub-stage-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;cursor:pointer;transition:background-color .12s}
.tbp-sub-rename-in{flex:1 1 auto;min-width:0;height:24px;padding:0 6px;border:.5px solid var(--tbp-ac);border-radius:var(--dsw-radius-xs,5px);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:12.5px;outline:none}
.tbp-sub-rename-in:focus-visible{box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) color-mix(in srgb,var(--tbp-ring) 26%,transparent)}
.tbp-sec-title{margin:0;font-size:12px;font-weight:600;color:var(--tbp-t2);display:inline-flex;align-items:center;gap:6px}
.tbp-sec-cnt{font-size:11px;font-weight:500;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-sec-acts{display:inline-flex;align-items:center;gap:2px;flex:none}
.tbp-row-hover-acts{display:inline-flex;align-items:center;gap:1px;flex:none;transition:opacity .12s}
.tbp-empty-action-row{display:inline-flex;align-items:center;gap:6px;width:100%;padding:7px 9px;border:.5px dashed var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;text-align:left;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-ghost-add-btn{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;height:26px;padding:0 7px;margin-left:-7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-chain-pill{display:inline-flex;align-items:center;gap:4px;min-height:24px;height:24px;padding:0 8px;border:.5px solid color-mix(in srgb,var(--tbp-ac) 38%,transparent);border-radius:999px;corner-shape:round;background:var(--tbp-ac-bg);color:var(--tbp-ac);font:inherit;font-size:11px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-chain-pill:disabled{opacity:.45;cursor:default}
.tbp-sess-list{display:flex;flex-direction:column;gap:2px}
.tbp-sess-row{display:flex;flex-direction:column;gap:4px;padding:6px 7px;margin:0 -7px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,7px);background:transparent;min-width:0;transition:background-color .12s,border-color .12s}
.tbp-sess-row.is-active{border-color:color-mix(in srgb,var(--tbp-ac) 38%,transparent);background:var(--tbp-ac-bg)}
.tbp-sess-top{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-sess-badges{display:flex;align-items:center;gap:4px;flex-wrap:wrap;padding-left:17px}
.tbp-sess-id{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--tbp-t1)}
.tbp-sess-id[data-mono=true]{font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t2)}
.tbp-sess-more-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;width:100%;height:28px;margin-top:2px;padding:0 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-links-list{display:flex;flex-direction:column;gap:2px}
.tbp-links-list.is-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tbp-links-list.is-grid .tbp-link-row{margin:0;padding:8px 10px;border-color:var(--tbp-b1);background:var(--tbp-col-bg)}
.tbp-link-row{display:flex;align-items:center;gap:6px;padding:6px 7px;margin:0 -7px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,7px);background:transparent;min-width:0;transition:border-color .12s,background-color .12s}
.tbp-spec-thumbs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.tbp-spec-thumb-btn{display:block;width:100%;aspect-ratio:16/10;padding:0;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,7px);background:var(--tbp-col-bg);overflow:hidden;cursor:zoom-in;transition:border-color .12s,transform .12s}
.tbp-spec-thumb-btn img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-link-main{flex:1 1 auto;min-width:0;min-height:24px;display:flex;align-items:center;gap:8px;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;overflow:hidden}
.tbp-link-ico{flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--tbp-t2)}
.tbp-link-copy{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;overflow:hidden}
.tbp-link-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--tbp-t1)}
.tbp-link-ref{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3)}
.tbp-picker{display:flex;flex-direction:column;gap:10px;min-width:0}
.tbp-picker-search{display:flex;min-width:0}
.tbp-picker-list{display:flex;flex-direction:column;gap:4px;max-height:280px;overflow-y:auto;overscroll-behavior:contain;padding:2px}
.tbp-picker-empty{padding:28px 12px;text-align:center;font-size:12.5px;color:var(--tbp-t3)}
.tbp-res-item{display:flex;align-items:center;gap:9px;width:100%;padding:7px 9px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;min-width:0;transition:border-color .12s,background-color .12s}
.tbp-res-item:disabled{opacity:.55;cursor:default}
.tbp-res-item.is-linked{border-color:color-mix(in srgb,var(--tbp-ok) 45%,transparent);background:color-mix(in srgb,var(--tbp-ok) 6%,var(--dsw-alias-bg-layer-1))}
.tbp-res-ico{flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--tbp-t2)}
.tbp-res-thumb{flex:none;width:34px;height:24px;border-radius:var(--dsw-radius-xs,4px);border:.5px solid var(--tbp-b1);background:var(--tbp-col-bg);overflow:hidden;display:inline-flex;align-items:center;justify-content:center}
.tbp-res-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-res-copy{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;overflow:hidden}
.tbp-res-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--tbp-t1)}
.tbp-res-sub{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3)}
.tbp-res-tail{display:inline-flex;align-items:center;gap:5px;flex:none}
.tbp-preview-wrap{display:flex;flex-direction:column;gap:10px;min-width:0}
.tbp-preview-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.tbp-preview-path{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t3)}
.tbp-preview-body{max-height:min(60dvh,520px);overflow:auto;overscroll-behavior:contain;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg)}
.tbp-preview-md{padding:14px 16px;font-size:13px;line-height:20px}
.tbp-preview-pre{margin:0;padding:12px 14px;font-family:var(--tbp-mono);font-size:12px;line-height:18px;color:var(--tbp-t1);white-space:pre-wrap;overflow-wrap:anywhere}
.tbp-preview-img-wrap{display:flex;align-items:center;justify-content:center;padding:16px;min-height:220px;background:var(--tbp-col-bg)}
.tbp-preview-img{max-width:100%;max-height:min(56dvh,480px);width:auto;height:auto;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b1);cursor:zoom-in;display:block}
.tbp-preview-empty{padding:28px 12px;text-align:center;font-size:12.5px;color:var(--tbp-t3)}
.tbp-progress{height:3px;width:100%;border-radius:999px;corner-shape:round;background:var(--tbp-b1);overflow:hidden}
.tbp-progress-fill{height:100%;border-radius:999px;corner-shape:round;background:var(--tbp-ok);transition:width .18s}
.tbp-sub-list{display:flex;flex-direction:column;gap:0}
.tbp-sub-row{display:flex;align-items:center;gap:7px;padding:6px;margin:0 -6px;border:0;border-bottom:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-xs,5px);background:transparent;min-width:0;transition:background-color .1s}
.tbp-sub-row:last-child{border-bottom:0}
.tbp-sub-btn{flex:1;min-width:0;min-height:24px;line-height:24px;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-sub-btn.is-done{color:var(--tbp-t3);text-decoration:line-through}
.tbp-inline-add{display:flex;align-items:center;gap:6px}
.tbp-timeline{position:relative;display:flex;flex-direction:column;gap:12px;padding-left:16px}
.tbp-timeline::before{content:'';position:absolute;left:4px;top:8px;bottom:8px;width:1px;background:var(--tbp-b1)}
.tbp-tl-item{position:relative;display:flex;flex-direction:column;gap:4px;min-width:0}
.tbp-tl-dot{position:absolute;left:-15px;top:6px;width:7px;height:7px;border-radius:50%;corner-shape:round;background:var(--tbp-t3);box-shadow:0 0 0 2.5px var(--dsw-alias-bg-base)}
.tbp-tl-dot[data-author=agent]{background:var(--tbp-ac)}
.tbp-tl-main{display:flex;flex-direction:column;gap:4px;min-width:0}
.tbp-tl-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-height:20px;font-size:11.5px;color:var(--tbp-t3)}
.tbp-tl-author{font-weight:600;color:var(--tbp-t2)}
.tbp-tl-author[data-author=agent]{color:var(--tbp-ac)}
.tbp-tl-time{font-size:11px;color:var(--tbp-t3)}
.tbp-tl-sess-chip{display:inline-flex;align-items:center;gap:3px;max-width:180px;min-width:0;min-height:24px;height:24px;padding:0 7px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:10.5px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-tl-sess-chip>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-tl-acts{margin-left:auto}
.tbp-note-body{margin:0;font-size:12.5px;line-height:18px;color:var(--tbp-t1);white-space:pre-wrap;overflow-wrap:anywhere}
.tbp-note-composer{display:flex;flex-direction:column;gap:6px}
.tbp-note-composer-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tbp-form{display:flex;flex-direction:column;gap:14px;padding-bottom:4px}
.tbp-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.tbp-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.tbp-field>span,.tbp-form-grid>span,.tbp-manage-input-row>span,.tbp-manage-edit>span{width:100%;min-width:0}
.tbp-field>label,.tbp-field-label{font-size:12px;font-weight:500;color:var(--tbp-t2)}
.tbp-swatches{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tbp-swatch{width:20px;height:20px;border-radius:50%;corner-shape:round;border:2px solid transparent;padding:0;cursor:pointer}
.tbp-swatch[aria-pressed=true]{box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1),0 0 0 3.5px var(--tbp-t1)}
.tbp-manage-list{display:flex;flex-direction:column;gap:6px;max-height:300px;overflow-y:auto;padding-right:2px}
.tbp-manage-row{display:flex;flex-direction:column;gap:10px;padding:9px 10px 9px 12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.tbp-manage-row-top{display:flex;align-items:center;gap:8px;min-width:0}
.tbp-manage-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;font-size:13px;color:var(--tbp-t1)}
.tbp-manage-meta{display:inline-flex;align-items:center;gap:8px;flex:none}
.tbp-manage-count{min-width:54px;text-align:right;font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;white-space:nowrap}
.tbp-manage-acts{display:inline-flex;align-items:center;gap:2px;flex:none}
.tbp-manage-edit{display:flex;flex-direction:column;gap:10px;padding-top:10px;border-top:.5px solid var(--tbp-b1)}
.tbp-manage-add{display:flex;flex-direction:column;gap:10px;padding:12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.tbp-manage-input-row{display:grid;grid-template-columns:minmax(0,1fr) 156px;gap:8px;align-items:center}
.tbp-manage-foot-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.tbp-switch-card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);cursor:pointer}
.tbp-switch-card.is-select{cursor:default;flex-wrap:wrap}
.tbp-switch-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
.tbp-switch-copy strong{font-size:13px;font-weight:500}
.tbp-switch-copy span{font-size:12px;color:var(--tbp-t2)}
.tbp-field-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.tbp-field-head>label{font-size:12px;font-weight:500;color:var(--tbp-t2)}
.tbp-tpl-trigger{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-tpl-trigger.is-open{background:var(--tbp-hv);border-color:var(--tbp-b3);color:var(--tbp-t1)}
.tbp-tpl-trigger:disabled{opacity:.5;cursor:default}
.tbp-tpl-dot{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--tbp-ac);flex:none}
.tbp-tpl-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--tbp-b1));border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1));color:var(--tbp-t1);font-size:13px;line-height:19px}
.tbp-tpl-card.is-compact{padding:10px 12px;border-radius:var(--dsw-radius-md,10px);background:var(--tbp-col-bg)}
.tbp-tpl-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:10px;border-top:.5px solid var(--tbp-b1)}
.tbp-tpl-head{display:flex;flex-direction:column;gap:3px;min-width:0}
.tbp-tpl-head-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tbp-tpl-head-row strong{font-size:13px;font-weight:500;color:var(--tbp-t1)}
.tbp-tpl-sub{font-size:12px;color:var(--tbp-t3);line-height:1.45}
.tbp-tpl-badge{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;corner-shape:round;border:.5px solid var(--tbp-b2);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t3);font-size:11px;font-weight:500;white-space:nowrap}
.tbp-tpl-badge.is-custom{border-color:color-mix(in srgb,var(--tbp-ac) 40%,transparent);background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-tpl-vars{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-tpl-var-chip{display:inline-flex;align-items:center;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-tpl-var-chip.is-toggle{border-style:dashed;background:transparent;color:var(--tbp-t3)}
.tbp-tpl-var-chip:disabled{opacity:.45;cursor:default}
.tbp-tpl-hint{font-size:11.5px;color:var(--tbp-t3);line-height:1.45}
.tbp-tpl-preview{margin:0;padding:10px 12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:12px;line-height:18px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:180px;overflow-y:auto;overscroll-behavior:contain}
.tbp-tpl-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tbp-tpl-acts{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.tbp-tpl-preview-btn{display:inline-flex;align-items:center;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-tpl-preview-btn:disabled{opacity:.45;cursor:default}
@media (hover:hover){.tbp-tpl-trigger:hover:not(:disabled),.tbp-tpl-var-chip:hover:not(:disabled),.tbp-gen-add-btn:hover:not(:disabled),.tbp-gen-tab:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-tpl-preview-btn:hover:not(:disabled),.tbp-gen-revert:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-gen-del-btn:hover:not(:disabled){background:var(--tbp-er-bg);color:var(--tbp-er)}}
.tbp-sk{display:inline-flex;align-items:center;gap:2px}
.tbp-preview-code{margin:0;border:0;border-radius:0}
.tbp-preview-json{padding:10px 12px;font-size:12px}
.tbp-preview-bin{display:flex;flex-direction:column;align-items:center;gap:10px}
.tbp-inline-editor{width:100%;min-width:0}
.tbp-pill-chip{height:24px;font-size:11.5px}
.tbp-hover-card{display:flex;flex-direction:column;gap:5px;min-width:0;color:var(--tbp-t1)}
.tbp-hover-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;line-height:15px;color:var(--tbp-t3)}
.tbp-hover-id{font-family:var(--tbp-mono)}
.tbp-hover-title{font-size:12.5px;line-height:18px;font-weight:600;color:var(--tbp-t1);overflow-wrap:anywhere}
.tbp-hover-desc{margin:0;font-size:11.5px;line-height:17px;color:var(--tbp-t2);overflow-wrap:anywhere}
.tbp-hover-rt{display:inline-flex;align-items:center;gap:5px;font-size:11px;line-height:16px;color:var(--tbp-t2)}
.tbp-hover-links{display:flex;flex-direction:column;gap:2px;padding-top:2px;font-size:11px;line-height:16px;color:var(--tbp-t3)}
.tbp-hover-link{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-vcol-scroll{max-height:min(74dvh,760px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.tbp-vlist-scroll{max-height:min(64dvh,640px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.tbp-routine-vscroll{max-height:min(74dvh,760px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding-right:2px}
.tbp-vstage{position:relative;width:100%;flex:none}
.tbp-vitem{position:absolute;top:0;left:0;width:100%}
.tbp-vlist-sep .tbp-list-row{border-top:.5px solid var(--tbp-b1)}
.tbp-vgrid-row{display:grid;gap:12px;align-items:stretch}
.tbp-dock-split{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.tbp-dock-pane{flex:1;min-width:0;min-height:0;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden}
.tbp-dock-tab-title{display:inline-flex;align-items:center;gap:5px;min-width:0}
.tbp-dock-tab-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-spec-dock .tbp-spec-paper{max-width:calc(740px + 64px);padding:20px 32px 56px}
.tbp-empty-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:56px 20px;text-align:center;color:var(--tbp-t3)}
.tbp-empty-state p{margin:0}
.tbp-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
.tbp-policy-box{display:flex;flex-direction:column;gap:12px;padding:10px 12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--tbp-col-bg)}
.tbp-policy-chips{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-ev-chip{font-family:var(--tbp-mono);font-size:11px}
.tbp-policy-hint{font-size:11.5px;color:var(--tbp-t3);line-height:1.45}
.tbp-policy-err{font-size:11.5px;color:var(--tbp-er)}
.tbp-missing-ev-list{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:4px}
.tbp-sync-spec-btn{border-color:color-mix(in srgb,var(--tbp-wn) 45%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-ev-missing-bar{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-ev-missing-btn{display:inline-flex;align-items:center;gap:3px;min-height:24px;height:24px;padding:0 7px;border:.5px dashed color-mix(in srgb,var(--tbp-wn) 48%,transparent);border-radius:999px;corner-shape:round;background:var(--tbp-wn-bg);color:var(--tbp-wn);font:inherit;font-family:var(--tbp-mono);font-size:10.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-ev-missing-btn:disabled{opacity:.45;cursor:default}
.tbp-ev-list{display:flex;flex-direction:column;gap:4px}
.tbp-ev-row{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,7px);background:var(--tbp-col-bg);min-width:0;transition:border-color .12s,background-color .12s}
.tbp-ev-row.is-editing{border-color:var(--tbp-ac)}
.tbp-ev-top{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-ev-meta{font-size:11px;color:var(--tbp-t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tbp-ev-summary{font-size:12.5px;line-height:18px;color:var(--tbp-t1);white-space:pre-wrap;overflow-wrap:anywhere}
.tbp-ev-summary-in{min-height:56px}
.tbp-ev-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px;padding-top:3px}
.tbp-ev-thumbs.is-wide{grid-template-columns:repeat(auto-fill,minmax(136px,1fr));gap:8px}
.tbp-ev-thumb-btn{display:block;width:100%;aspect-ratio:16/10;padding:0;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,7px);background:var(--dsw-alias-bg-base);overflow:hidden;cursor:zoom-in;transition:border-color .12s}
.tbp-ev-thumb-btn img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-ev-atts{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:3px}
.tbp-ev-att-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-width:0;padding:4px 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font:inherit;font-size:12px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:border-color .12s,background-color .12s}
.tbp-ev-att-title{min-width:0;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-ev-staged{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px}
.tbp-ev-stage-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;min-width:0;height:26px;padding:0 5px 0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font-size:11.5px;overflow:hidden;white-space:nowrap}
.tbp-ev-stage-title{min-width:0;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-ev-stage-del{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:999px;corner-shape:round;background:transparent;color:var(--tbp-t3);cursor:pointer}
.tbp-composer-tools{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.tbp-ev-uri{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;max-width:100%;min-width:0;min-height:24px;padding:0;border:0;background:none;color:var(--tbp-ac);font:inherit;font-family:var(--tbp-mono);font-size:11px;text-decoration:none;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-ev-uri>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-ev-composer{display:flex;flex-direction:column;gap:7px;padding:8px 9px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg)}
.tbp-ev-form-row{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-ev-kind-btn{flex:none;height:30px;padding:0 8px}
.tbp-asbuilt-row{display:flex;align-items:center;gap:6px;padding-top:4px;flex-wrap:wrap}
.tbp-routine-due-dot{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--tbp-wn);flex:none}
.tbp-routines{display:flex;flex-direction:column;gap:14px;padding:16px 16px 36px;max-width:1180px;margin:0 auto;width:100%}
.tbp-routines-hero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:34px 20px 26px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-lg,14px);background:var(--tbp-col-bg)}
.tbp-routines-hero-ico{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:var(--dsw-radius-md,12px);border:.5px solid var(--tbp-b2);background:var(--tbp-card);color:var(--tbp-t2)}
.tbp-routines-hero-title{margin:0;font-size:16px;line-height:22px;font-weight:600;color:var(--tbp-t1)}
.tbp-routines-hero-hint{margin:0;max-width:480px;font-size:13px;line-height:20px;color:var(--tbp-t2)}
.tbp-starter-sec{display:flex;flex-direction:column;gap:10px}
.tbp-starter-heading{margin:0;font-size:12px;font-weight:600;color:var(--tbp-t2)}
.tbp-starter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(290px,100%),1fr));gap:12px}
.tbp-starter-card{display:flex;flex-direction:column;gap:10px;padding:14px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-card);transition:border-color .12s,background-color .12s}
.tbp-starter-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.tbp-starter-body-btn{display:flex;flex-direction:column;gap:5px;min-width:0;width:100%;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;flex:1 1 auto}
.tbp-starter-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px;padding-top:8px;border-top:.5px solid var(--tbp-b1)}
.tbp-routines-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tbp-routines-strip-l{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.tbp-strip-cnt{font-size:10.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-routines-proj-only{margin-left:auto}
.tbp-routine-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:12px}
.tbp-routine-card{display:flex;flex-direction:column;gap:10px;padding:13px 14px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-card);cursor:pointer;transition:border-color .12s,background-color .12s,box-shadow .12s}
.tbp-routine-card.is-due{border-color:color-mix(in srgb,var(--tbp-wn) 36%,var(--tbp-b2))}
.tbp-routine-card.is-selected{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 6%,var(--tbp-card))}
.tbp-rc-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.tbp-rc-top-l{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow:hidden}
.tbp-rc-top-r{display:flex;align-items:center;gap:2px;flex:none;color:var(--tbp-t3)}
.tbp-rc-scope{display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden;white-space:nowrap;font-size:11.5px;color:var(--tbp-t2)}
.tbp-rc-scope-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-rc-prio{display:inline-flex;align-items:center;flex:none}
.tbp-rc-cadence{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;corner-shape:round;font-size:11px;font-weight:500;line-height:16px;white-space:nowrap;flex:none}
.tbp-rc-cadence[data-state=due]{background:var(--tbp-wn-bg);border:.5px solid color-mix(in srgb,var(--tbp-wn) 38%,transparent);color:var(--tbp-wn)}
.tbp-rc-cadence[data-state=fresh]{background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);color:var(--tbp-t3)}
.tbp-rc-pin{transition:opacity .12s,background-color .12s,color .12s}
.tbp-rc-pin.is-pinned{color:var(--tbp-ac)}
.tbp-btn.is-pinned{color:var(--tbp-ac)}
.tbp-rc-body-btn{display:flex;flex-direction:column;gap:4px;min-width:0;width:100%;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;flex:1 1 auto}
.tbp-rc-title{font-size:14px;line-height:20px;font-weight:600;color:var(--tbp-t1);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-rc-snippet{font-size:12.5px;line-height:18px;color:var(--tbp-t2);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-rc-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.tbp-rc-pill{display:inline-flex;align-items:center;gap:4px;height:19px;max-width:160px;min-width:0;padding:0 6px;border:.5px solid var(--tbp-b1);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t2);font-size:10.5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-rc-pill.is-mono{font-family:var(--tbp-mono);font-size:10px}
.tbp-rc-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:9px;border-top:.5px solid var(--tbp-b1);min-width:0}
.tbp-rc-foot-l{display:flex;align-items:center;gap:5px;flex:1 1 auto;min-width:0;overflow:hidden}
.tbp-rc-recency{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-rc-active-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;min-width:0;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;corner-shape:round;background:var(--tbp-col-bg);color:var(--tbp-t1);font:inherit;font-size:11.5px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-rc-active-more{font-size:10.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;flex:none}
.tbp-switch-card.is-compact{height:32px;padding:0 10px;border-color:var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md)}
.tbp-switch-inline-copy{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;font-size:12.5px;color:var(--tbp-t1)}
.tbp-routine-active-banner{justify-content:space-between;flex-wrap:wrap}
.tbp-routine-active-copy{flex:1 1 200px;min-width:0}
.tbp-rd-title{margin:0;font-size:17px;line-height:1.35;font-weight:640;letter-spacing:-.012em;color:var(--tbp-t1);overflow-wrap:anywhere}
.tbp-rd-meta{padding-top:10px}
.tbp-rd-kv-static{gap:6px;font-size:12.5px;color:var(--tbp-t1);min-height:28px;overflow:hidden}
.tbp-rd-sub-note{font-size:11.5px;color:var(--tbp-t3);white-space:nowrap;flex:none}
.tbp-rd-model-val{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tbp-t1)}
.tbp-rd-md{font-size:13px;line-height:20px}
.tbp-rd-empty-runs{margin:0;font-size:12px;color:var(--tbp-t3)}
.tbp-rd-runs{display:flex;flex-direction:column;gap:4px}
.tbp-rd-run-row{display:flex;align-items:center;gap:7px;width:100%;min-height:34px;padding:5px 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;min-width:0;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-rd-run-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-rd-run-time{flex:none;font-size:11px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;white-space:nowrap}
@media (hover:hover){.tbp-routine-card:hover,.tbp-starter-card:hover{border-color:var(--tbp-b3)}.tbp-rc-pin{opacity:0}.tbp-rc-pin.is-pinned,.tbp-routine-card:hover .tbp-rc-pin,.tbp-routine-card:focus-within .tbp-rc-pin{opacity:1}.tbp-rc-active-chip:hover,.tbp-rd-run-row:hover{border-color:var(--tbp-b3);background:var(--tbp-hv)}}
@container (max-width:720px){.tbp-routine-grid,.tbp-starter-grid,.tbp-links-list.is-grid{grid-template-columns:minmax(0,1fr)}}
@media (hover:hover){.tbp-ev-row:hover{border-color:var(--tbp-b3)}.tbp-ev-row:hover .tbp-row-hover-acts{opacity:1}.tbp-ev-missing-btn:hover:not(:disabled){border-color:var(--tbp-wn)}.tbp-ev-uri:hover{text-decoration:underline}.tbp-ws-nav-btn:hover,.tbp-ev-att-chip:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-ev-thumb-btn:hover{border-color:var(--tbp-b3)}.tbp-ev-stage-del:hover{background:var(--tbp-er-bg);color:var(--tbp-er)}:is(.tbp-spec-preview-md,.tbp-note-md,.tbp-spec-md) a[href^="dsh-resource://"]:hover{background:var(--tbp-hv);border-color:var(--tbp-b3);color:var(--tbp-ac)}}
.tbp-root[data-density=compact] .tbp-col-body{gap:4px;padding:6px}
.tbp-root[data-density=compact] .tbp-lane-cell{gap:4px;padding:5px}
.tbp-root[data-density=compact] .tbp-card{padding:6px 8px;gap:2px}
.tbp-root[data-density=compact] .tbp-card-top{gap:4px;font-size:10.5px;line-height:15px}
.tbp-root[data-density=compact] .tbp-card .tbp-inline-trigger{width:24px;height:24px}
.tbp-root[data-density=compact] .tbp-card-title-btn{font-size:12.5px;line-height:16.5px;-webkit-line-clamp:1}
.tbp-root[data-density=compact] .tbp-card-labels{gap:3px}
.tbp-root[data-density=compact] .tbp-label-pill{height:16px;padding:0 5px;font-size:10px;line-height:14px}
.tbp-root[data-density=compact] .tbp-card-meta{gap:5px;padding-top:1px;font-size:10.5px;line-height:14px}
.tbp-root[data-density=compact] .tbp-list-row{min-height:30px;padding:2px 10px;gap:6px}
.tbp-root[data-density=compact] .tbp-list-row.is-subtask{min-height:26px;padding:2px 10px 2px 30px}
.tbp-root[data-density=compact] .tbp-focus-rail{gap:4px;padding:6px}
.tbp-root[data-density=compact] .tbp-focus-item{padding:6px 8px;gap:2px}
.tbp-root[data-density=compact] .tbp-focus-item-title-btn{font-size:12px;line-height:16px;-webkit-line-clamp:1}
@media (hover:hover){.tbp-dep-pill:hover{border-color:var(--tbp-b3)}.tbp-dep-pill-jump:hover .tbp-dep-pill-title{text-decoration:underline}.tbp-dep-item:hover,.tbp-dep-item.is-blocking:hover,.tbp-sec-collapse-btn:hover,.tbp-ghost-bar-btn:hover:not(:disabled),.tbp-kv-ghost-add:hover:not(:disabled),.tbp-sub-stage-btn:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-dep-item:hover .tbp-dep-item-title{text-decoration:underline}.tbp-dep-item-x{opacity:0}.tbp-dep-item:hover .tbp-dep-item-x,.tbp-dep-item:focus-within .tbp-dep-item-x{opacity:1}.tbp-dep-item-x:hover:not(:disabled){background:var(--tbp-er-bg);color:var(--tbp-er)}.tbp-dep-down-row:hover{border-color:var(--tbp-b3);background:var(--tbp-hv)}.tbp-more-btn:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-more-btn.is-muted:hover{border-color:transparent;background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-focus-closed-toggle:hover{background:var(--tbp-hv);color:var(--tbp-t1)}}
@media (hover:hover){.tbp-proj-pill:hover,.tbp-btn:hover:not(:disabled),.tbp-chip:hover,.tbp-col.is-collapsed:hover,.tbp-col-quick-btn:hover,.tbp-add-stage-col:hover,.tbp-inline-trigger:hover,.tbp-meta-btn:hover,.tbp-sub-toggle:hover,.tbp-card-sub-row:hover,.tbp-list-row:hover,.tbp-embed-tab:hover,.tbp-res-item:hover:not(:disabled),.tbp-kv-btn:hover:not(:disabled),.tbp-kv-due-wrap:hover,.tbp-lbl-pop-row:hover,.tbp-lbl-pop-create:hover:not(:disabled),.tbp-spec-preview-empty:hover:not(:disabled),.tbp-ghost-add-btn:hover:not(:disabled),.tbp-sub-row:hover,.tbp-sess-row:hover,.tbp-link-row:hover,.tbp-pipe-cur-btn:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-select-trigger:hover:not(:disabled),.tbp-embed-switcher:hover:not(:disabled),.tbp-sess-more-btn:hover:not(:disabled),.tbp-id-pill:hover,.tbp-pipe-next:hover:not(:disabled),.tbp-pulse-pill:hover,.tbp-prop-pill:hover:not(:disabled),.tbp-kv-add-lbl:hover:not(:disabled),.tbp-empty-action-row:hover:not(:disabled),.tbp-tl-sess-chip:hover,.tbp-sub-del-no:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-spec-live-btn:hover,.tbp-rt-pill.is-clickable:hover,.tbp-chain-pill:hover:not(:disabled){filter:brightness(1.06)}.tbp-pipe-step:hover:not(:disabled){opacity:.85;height:6px}.tbp-card:hover,.tbp-focus-item:hover,.tbp-res-item:hover:not(:disabled),.tbp-spec-thumb-btn:hover{border-color:var(--tbp-b3)}.tbp-link-main:hover .tbp-link-title{text-decoration:underline}.tbp-quick-chat,.tbp-sub-chat-btn,.tbp-sub-del-btn,.tbp-kv-clear,.tbp-lbl-pop-del,.tbp-row-hover-acts{opacity:0}.tbp-card:hover .tbp-quick-chat,.tbp-card:focus-within .tbp-quick-chat,.tbp-list-row:hover .tbp-quick-chat,.tbp-list-row:focus-within .tbp-quick-chat,.tbp-card-sub-row:hover .tbp-sub-chat-btn,.tbp-card-sub-row:focus-within .tbp-sub-chat-btn,.tbp-card-sub-row:hover .tbp-sub-del-btn,.tbp-card-sub-row:focus-within .tbp-sub-del-btn,.tbp-list-row.is-subtask:hover .tbp-sub-del-btn,.tbp-list-row.is-subtask:focus-within .tbp-sub-del-btn,.tbp-sub-row:hover .tbp-row-hover-acts,.tbp-sub-row:focus-within .tbp-row-hover-acts,.tbp-sess-row:hover .tbp-row-hover-acts,.tbp-sess-row:focus-within .tbp-row-hover-acts,.tbp-link-row:hover .tbp-row-hover-acts,.tbp-link-row:focus-within .tbp-row-hover-acts,.tbp-tl-item:hover .tbp-row-hover-acts,.tbp-tl-item:focus-within .tbp-row-hover-acts,.tbp-ev-row:hover .tbp-row-hover-acts,.tbp-ev-row:focus-within .tbp-row-hover-acts,.tbp-kv-row:hover .tbp-kv-clear,.tbp-kv-row:focus-within .tbp-kv-clear,.tbp-lbl-pop-row:hover .tbp-lbl-pop-del,.tbp-lbl-pop-row:focus-within .tbp-lbl-pop-del{opacity:1}.tbp-sub-chat-btn:hover,.tbp-kv-clear:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-kv-label-x:hover:not(:disabled),.tbp-lbl-pop-del:hover:not(:disabled),.tbp-sub-del-btn:hover,.tbp-sub-del-ghost:hover:not(:disabled){opacity:1;background:var(--tbp-er-bg);color:var(--tbp-er)}.tbp-parent-crumb:hover,.tbp-crumb-btn:hover,.tbp-sess-focus-btn:hover{color:var(--tbp-t1);text-decoration:underline}.tbp-title-input:hover:not(:focus):not(:disabled){background:var(--tbp-hv)}}
@container (max-width:1120px){.tbp-spec-top{display:flex;flex-wrap:wrap;justify-content:space-between}.tbp-spec-split-chat{min-width:0}}
@container (max-width:960px){.tbp-row-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}.tbp-projects{grid-column:1/-1;grid-row:2}.tbp-head-right{grid-column:2;grid-row:1}}
@container (max-width:920px){.tbp-spec-body{flex-direction:column}.tbp-spec-paper{padding:18px 16px 56px}.tbp-spec-rail{width:100%;flex:none;border-left:0;border-top:.5px solid var(--tbp-b1);max-height:46dvh}}
@container (max-width:768px){.tbp-focus-rail{width:100%;flex:1 1 auto;border-right:0}.tbp-focus.is-mobile-work .tbp-focus-rail{display:none}.tbp-focus.is-mobile-queue .tbp-focus-work{display:none}.tbp-focus-back{display:inline-flex}.tbp-focus-bar{flex-wrap:wrap;gap:6px}.tbp-col,.tbp-swim-col-h,.tbp-lane-cell{width:min(280px,calc(100cqw - 32px))}}
@media (max-width:768px),(pointer:coarse){.tbp-select-trigger,.tbp-date-input,.tbp-desc,.tbp-title-input,.tbp-composer-input,.tbp-composer-title,.tbc-in{font-size:16px}.tbp-select-trigger,.tbp-date-input,.tbp-desc,.tbp-title-input,.tbc-in{min-height:36px}.tbp-shortcuts,.tbp-kbd,.tbp-sk,.tbp-composer-hint{display:none}}
@container tbc-settings (max-width:460px){.tbp-set-row,.tbc-set-card.tbp-set-row{grid-template-columns:minmax(0,1fr);gap:8px}}
@media (max-width:520px){.tbp-form-grid,.tbp-manage-input-row,.tbc-g2,.tbp-set-row,.tbc-set-card.tbp-set-row{grid-template-columns:minmax(0,1fr);gap:8px}.tbp-gen-subrow{flex-wrap:wrap}.tbp-gen-sub-prio{width:100%}}
@media (max-width:600px){.tbp-lbl-pop{left:8px !important;right:8px;bottom:max(8px,env(safe-area-inset-bottom)) !important;top:auto !important;width:auto !important;max-width:none;max-height:55dvh;border-radius:var(--dsw-radius-lg,14px)}.tbp-routines{padding:10px 10px 28px}.tbp-mobile-cols{display:flex}.tbp-main.is-board{overflow:hidden}.tbp-board{width:100%;min-width:0;padding:8px 10px 10px}.tbp-col,.tbp-col.is-collapsed{width:100%;flex:1 0 100%;padding:0;align-items:stretch}.tbp-col.is-mobile-hidden,.tbp-swim-col-h.is-mobile-hidden,.tbp-lane-cell.is-mobile-hidden,.tbp-add-stage-col,.tbp-spec-collapse-btn,.tbp-spec-close-btn{display:none}.tbp-swim-wrap{min-width:100%;padding:10px}.tbp-swim-col-h,.tbp-lane-cell{width:100%;flex:1 0 100%}.tbp-btn,.tbp-proj-pill,.tbp-chip{min-height:34px}.tbp-kbd,.tbp-sk{display:none}.tbp-list-end .tbp-label-pill{display:none}.tbp-spec-top{gap:6px}.tbp-spec-top-left{gap:6px}.tbp-drawer-head{gap:4px;padding:max(8px,env(safe-area-inset-top)) 10px 8px 10px}.tbp-drawer-head-end{gap:3px;flex-wrap:nowrap}.tbp-drawer-back-chat span{display:none}}
@container (max-width:600px){.tbp-mobile-cols{display:flex}.tbp-main.is-board{overflow:hidden}.tbp-board{width:100%;min-width:0;padding:8px 10px 10px}.tbp-col,.tbp-col.is-collapsed{width:100%;flex:1 0 100%;padding:0;align-items:stretch}.tbp-col.is-mobile-hidden,.tbp-swim-col-h.is-mobile-hidden,.tbp-lane-cell.is-mobile-hidden,.tbp-add-stage-col{display:none}.tbp-drawer,.tbp-drawer.is-chat,.tbp-drawer.is-split{position:absolute;inset:0;width:100%;border-left:0;z-index:35}.tbp-drawer-back-chat{display:inline-flex}.tbp-kbd,.tbp-sk{display:none}}
@media (max-width:768px){
.tbp-root{container-type:normal}
.tbp-top,[data-platform=darwin] .tbp-top{padding:8px 10px;gap:6px;max-height:60dvh;overflow-y:auto;overscroll-behavior:contain}
.tbp-top[data-focus-work=true]{display:none}
.tbp-focus-bar{display:grid;grid-template-columns:auto minmax(0,1fr)}
.tbp-focus-title{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.35}
.tbp-focus-acts{grid-column:1/-1;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none}
.tbp-focus-acts>*{flex:none}
.tbp-row-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}
.tbp-brand-title{font-size:18px}
.tbp-projects{grid-column:1/-1;grid-row:2;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:1px 24px 1px 1px;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}
.tbp-projects::-webkit-scrollbar{display:none}
.tbp-projects>*{flex:none}
.tbp-head-right{grid-column:2;grid-row:1;flex-wrap:nowrap}
.tbp-wait-pill,.tbp-attn-pill{padding-inline:8px}
.tbp-search-wrap{min-width:0;max-width:none;flex:1 1 0}
.tbp-controls{margin:0;flex:0 0 100%;padding:8px;background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md)}
.tbp-drawer,.tbp-drawer.is-chat,.tbp-drawer.is-split{position:fixed;inset:0;width:100%;height:100dvh;z-index:65;padding-bottom:env(safe-area-inset-bottom);border-left:0;overscroll-behavior:contain}
.tbp-drawer-head{flex-wrap:wrap;padding:max(10px,env(safe-area-inset-top)) 12px 10px 12px}
html[data-platform="darwin"] .tbp-drawer-head{padding-left:max(12px,var(--dsh-frame-leading-clearance,0px))}
.tbp-drawer-head-end{margin-left:auto;flex-wrap:wrap;min-width:0;max-width:100%}
.tbp-spec-view{position:fixed;inset:0;width:100%;height:100dvh;z-index:66;padding-bottom:env(safe-area-inset-bottom);overscroll-behavior:contain}
.tbp-spec-top{display:flex;flex-wrap:wrap;padding:max(10px,env(safe-area-inset-top)) 12px 10px 12px}
html[data-platform="darwin"] .tbp-spec-top{padding-top:max(10px,env(safe-area-inset-top));padding-left:max(12px,var(--dsh-frame-leading-clearance,0px))}
.tbp-spec-top-right{flex-wrap:wrap;max-width:100%;justify-content:flex-end;margin-left:auto}
.tbp-spec-top-center{order:3;width:100%;display:flex;justify-content:center}
.tbp-routine-grid,.tbp-starter-grid,.tbp-links-list.is-grid{grid-template-columns:minmax(0,1fr)}
.tbp-routines{padding:12px 10px 28px}
}
@media (max-width:600px){.tbp-top,[data-platform=darwin] .tbp-top{padding:4px 10px 5px;gap:4px}.tbp-row-head{gap:4px 6px}.tbp-row-tools{gap:4px;flex-wrap:nowrap}.tbp-brand-title{font-size:16px;line-height:22px}.tbp-proj-menu-btn{max-width:132px;height:30px;padding:0 8px;flex:none}.tbp-projects{gap:4px;padding:0 24px 0 0;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}.tbp-filters{padding:6px 0 2px;gap:6px}.tbp-controls{padding:6px;gap:4px}.tbp-mobile-cols{padding:4px 24px 4px 10px;gap:4px;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}.tbp-mobile-cols .tbp-chip{min-height:28px;height:28px;padding:0 8px}.tbp-form-grid.tbp-create-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}}
@media (max-width:460px){.tbp-drawer:not(.tbp-routine-drawer) .tbp-crumb-project,.tbp-drawer:not(.tbp-routine-drawer) .tbp-crumb-project-sep,.tbp-spec-top .tbp-crumb-project,.tbp-spec-top .tbp-crumb-project-sep,.tbp-drawer-full-lbl{display:none}}
@media (pointer:coarse){
.tbp-shortcuts,.tbp-kbd,.tbp-sk,.tbp-composer-hint{display:none}
.tbp-quick-chat,.tbp-row-hover-acts,.tbp-kv-clear,.tbp-lbl-pop-del,.tbp-rc-pin,.tbp-sub-chat-btn,.tbp-sub-del-btn,.tbp-dep-item-x{opacity:1}
.tbp-switch-card.is-compact{min-height:36px;height:auto}
.tbp-lbl-pop-del{min-width:36px}
.tbp-top button,.tbp-mobile-cols button,.tbp-drawer-head button,.tbp-spec-top button,.tbp-focus-bar button,.tbp-modal button:not(.tbp-swatch):not(.tbp-composer-thumb-del),.tbp-lbl-pop button,.tbp-embed-tab,.tbp-embed-switcher,.tbp-sess-more-btn,.tbp-kv-btn,.tbp-prop-pill:not(.is-icon),.tbp-rc-active-chip,.tbp-rd-run-row,.tbp-routines-strip button,.tbp-rc-foot button,.tbp-starter-foot button{min-height:36px}
.tbp-root :is(input,textarea),.tbp-modal :is(input,textarea),.tbp-tpl-card :is(input,textarea),.tbp-lbl-pop :is(input,textarea){font-size:16px}
}
@media (prefers-reduced-motion:reduce){.tbp-root *,.tbp-root *::before,.tbp-root *::after,.tbp-modal *,.tbp-modal *::before,.tbp-modal *::after,.tbp-lbl-pop *,.tbp-lbl-pop *::before,.tbp-lbl-pop *::after{transition-duration:0.01ms !important;animation-duration:0.01ms !important}}
[role=dialog].tbc-modal,.tbc-modal :is(*,*::before,*::after){box-sizing:border-box}

[role=dialog].tbc-modal{width:min(500px,100%);max-height:100%}
[role=dialog].tbc-modal.tbc-modal-sm{width:min(420px,100%)}
.tbc-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
.tbc-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
`
