export const DETAIL_CSS = `
.tbd-num{font-variant-numeric:tabular-nums}

.tbd-cmd-modal{width:min(560px,100%);max-height:100%}
.tbd-cmd-shell{display:flex;flex-direction:column;width:100%;max-height:min(460px,76dvh);background:var(--dsw-alias-bg-layer-3);border-radius:var(--dsw-radius-lg,16px);overflow:hidden}
.tbd-cmd-head{display:flex;align-items:center;gap:8px;padding:11px 14px;border-bottom:.5px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-tertiary)}
.tbd-cmd-input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-s-14);outline:none}
.tbd-cmd-input::placeholder{color:var(--dsw-alias-label-tertiary)}
.tbd-cmd-id{flex:none;padding:2px 6px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
.tbd-cmd-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px}
.tbd-cmd-group{display:flex;flex-direction:column;gap:1px;margin-bottom:6px}
.tbd-cmd-group:last-child{margin-bottom:0}
.tbd-cmd-group-lbl{padding:5px 8px 3px;font-size:11px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-tertiary)}
.tbd-cmd-item{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;padding:6px 9px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);text-align:left;cursor:pointer;transition:background-color 100ms ease,color 100ms ease}
.tbd-cmd-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
.tbd-cmd-item.is-danger{color:var(--dsw-alias-state-error-primary)}
.tbd-cmd-item.is-danger.is-active{background:var(--dsw-alias-interactive-bg-hover-danger)}
.tbd-cmd-ico{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;color:var(--dsw-alias-label-secondary)}
.tbd-cmd-item.is-danger .tbd-cmd-ico{color:var(--dsw-alias-state-error-primary)}
.tbd-cmd-lbl{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbd-cmd-kbd{flex:none;opacity:.72}
.tbd-cmd-kbd-txt{flex:none;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.tbd-cmd-empty{padding:24px 12px;text-align:center;font-size:12.5px;color:var(--dsw-alias-label-tertiary)}
.tbd-cmd-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 14px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-tertiary)}

.tbd-live-pill{display:inline-flex;align-items:center;gap:5px;min-height:24px;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxxs-11);font-weight:500;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;flex:none;transition:background-color 120ms ease,border-color 120ms ease}
.tbd-live-pill.is-running{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 30%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,var(--dsw-alias-card-fill));color:var(--dsw-alias-state-business-primary)}
.tbd-live-pill.is-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 38%,transparent);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.tbd-live-pill.is-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}
.tbd-live-dot{width:6px;height:6px;border-radius:50%;flex:none;background:currentColor}
.tbd-live-pill.is-running .tbd-live-dot{animation:tbd-breathe 1.6s ease-in-out infinite}
@keyframes tbd-breathe{0%,100%{opacity:.4}50%{opacity:1}}
.tbd-live-txt{font-variant-numeric:tabular-nums;line-height:1}
.tbd-live-hc{display:flex;flex-direction:column;gap:5px;width:252px;max-width:100%;padding:2px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}
.tbd-live-hc-top{display:flex;align-items:center;gap:6px;font-weight:600}
.tbd-live-hc-top .tbd-live-dot.is-running{color:var(--dsw-alias-state-business-primary)}
.tbd-live-hc-top .tbd-live-dot.is-warn{color:var(--dsw-alias-state-warn-primary)}
.tbd-live-hc-top .tbd-live-dot.is-error{color:var(--dsw-alias-state-error-primary)}
.tbd-live-hc-state{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbd-live-hc-time{flex:none;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.tbd-live-hc-sess{display:flex;align-items:center;gap:5px;min-width:0;color:var(--dsw-alias-label-secondary)}
.tbd-live-hc-sess>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbd-live-hc-detail{color:var(--dsw-alias-label-tertiary);font-size:11.5px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.tbd-live-hc-hint{padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-tertiary)}

.tbd-sticky-bar{position:sticky;top:0;z-index:16;flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;height:40px;min-height:40px;padding:0 20px;margin:0 0 -40px 0;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);opacity:0;pointer-events:none;overflow:hidden;transform:translateY(-6px);transition:opacity 120ms ease,transform 120ms ease}
.tbd-sticky-bar.is-visible{opacity:1;pointer-events:auto;transform:translateY(0)}
.tbd-sticky-left{display:flex;align-items:center;gap:7px;flex:1 1 auto;min-width:0;overflow:hidden}
.tbd-sticky-dot{width:8px;height:8px;border-radius:50%;flex:none}
.tbd-sticky-id{flex:none;padding:1px 5px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:background-color 110ms ease,color 110ms ease}
.tbd-sticky-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.tbd-sticky-right{display:flex;align-items:center;gap:6px;flex:none}
.tbd-sticky-act{height:26px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}
.tbd-primary-kbd.tbd-primary-kbd{margin-left:5px;color:currentColor;opacity:.76}
.tbd-primary-kbd.is-on-primary{color:var(--dsw-alias-label-primary-foreground);opacity:.82}

.tbd-ring{flex:none;display:inline-block;vertical-align:middle}
.tbd-ring-track{stroke:var(--dsw-alias-border-l2)}
.tbd-ring-fill{stroke:var(--dsw-alias-state-business-primary);transition:stroke-dashoffset 120ms ease,stroke 120ms ease}
.tbd-ring.is-done .tbd-ring-fill{stroke:var(--dsw-alias-state-success-primary)}

.tbd-toc{position:absolute;right:14px;top:50%;transform:translateY(-50%);z-index:26;display:flex;align-items:center}
.tbd-toc-ticks{display:flex;flex-direction:column;align-items:flex-end;gap:7px;padding:10px 4px;cursor:pointer}
.tbd-toc-tick{display:block;height:2px;border-radius:999px;background:var(--dsw-alias-border-l3);transition:background-color 120ms ease,width 120ms ease}
.tbd-toc-tick.is-d0{width:14px}
.tbd-toc-tick.is-d1{width:10px}
.tbd-toc-tick.is-d2{width:7px}
.tbd-toc-tick.is-active{background:var(--dsw-alias-label-primary)}
.tbd-toc-panel{position:absolute;right:0;top:50%;transform:translateY(-50%) translateX(6px);width:228px;max-height:min(360px,62dvh);display:flex;flex-direction:column;padding:8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-3));box-shadow:var(--dsw-elevation-panel);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;pointer-events:none;transition:opacity 120ms ease,transform 120ms ease}
.tbd-toc.is-open .tbd-toc-panel,.tbd-toc:focus-within .tbd-toc-panel{opacity:1;pointer-events:auto;transform:translateY(-50%) translateX(0)}
.tbd-toc-head{padding:2px 8px 6px;font-size:11px;font-weight:600;color:var(--dsw-alias-label-tertiary)}
.tbd-toc-list{display:flex;flex-direction:column;gap:1px;overflow-y:auto;overscroll-behavior:contain}
.tbd-toc-item{display:block;width:100%;padding:5px 8px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px;text-align:left;cursor:pointer;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:background-color 100ms ease,color 100ms ease}
.tbd-toc-item.is-d1{padding-left:16px}
.tbd-toc-item.is-d2{padding-left:24px;font-size:11.5px}
.tbd-toc-item.is-active{color:var(--dsw-alias-label-primary);font-weight:600;background:var(--dsw-alias-interactive-bg-hover)}

.tbd-due-btn{width:100%;border:0;background:transparent;text-align:left;font:inherit;cursor:pointer;appearance:none;-webkit-appearance:none}
.tbd-due-trigger-inline{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:0;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer}
.tbd-due-pop{position:fixed;z-index:86;width:236px;padding:6px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-3);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:6px}
.tbd-due-pop.is-in-modal{z-index:1020}
.tbd-due-presets{display:flex;flex-direction:column;gap:1px}
.tbd-due-preset{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;height:30px;padding:0 9px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);cursor:pointer;transition:background-color 100ms ease,color 100ms ease}
.tbd-due-preset.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary);font-weight:500}
.tbd-due-preset.is-clear{color:var(--dsw-alias-label-tertiary);margin-top:2px;border-top:.5px solid var(--dsw-alias-border-l1);border-radius:0 0 var(--dsw-radius-sm,8px) var(--dsw-radius-sm,8px)}
.tbd-due-preset-date{font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.tbd-due-custom{display:flex;flex-direction:column;gap:4px;padding:6px 4px 2px;border-top:.5px solid var(--dsw-alias-border-l1)}
.tbd-due-custom-lbl{font-size:11px;color:var(--dsw-alias-label-tertiary);padding:0 4px}
.tbd-due-input{width:100%;height:30px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12.5px;font-variant-numeric:tabular-nums;box-sizing:border-box}

.tbd-rev-strip{margin:6px 0 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill);overflow:hidden;transition:border-color 120ms ease}
.tbd-rev-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px;padding:4px 10px}
.tbd-rev-toggle{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;padding:4px 0;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);cursor:pointer;text-align:left;overflow:hidden;white-space:nowrap}
.tbd-rev-dot{width:6px;height:6px;border-radius:50%;flex:none;background:var(--dsw-alias-state-warn-primary)}
.tbd-rev-lbl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.tbd-rev-stats{display:inline-flex;align-items:center;gap:5px;flex:none;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;font-weight:500;font-variant-numeric:tabular-nums}
.tbd-rev-add{color:var(--dsw-alias-state-success-primary)}
.tbd-rev-del{color:var(--dsw-alias-state-error-primary)}
.tbd-rev-actions{display:inline-flex;align-items:center;gap:6px;flex:none}
.tbd-rev-diff-btn{height:24px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color 100ms ease,color 100ms ease}
.tbd-rev-pub-btn{height:24px;padding:0 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer;white-space:nowrap}
.tbd-rev-diff-body{padding:0 10px 10px;border-top:.5px solid var(--dsw-alias-border-l1)}
.tbd-rev-nodiff{padding:10px 4px 2px;font-size:12px;color:var(--dsw-alias-label-tertiary)}

.tbd-res-item{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;padding:3px 4px;border-radius:var(--dsw-radius-sm,8px);transition:background-color 110ms ease}
.tbd-res-pill{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;height:28px;padding:0 9px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color 110ms ease,border-color 110ms ease}
.tbd-res-ico{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-secondary)}
.tbd-res-num{flex:none;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.tbd-res-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.tbd-res-badge{flex:none;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.tbd-res-acts{flex:none}
.tbd-res-hc{display:flex;flex-direction:column;gap:6px;width:276px;max-width:100%;padding:2px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}
.tbd-res-hc-head{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:11px}
.tbd-res-hc-kind{font-weight:600}
.tbd-res-hc-title{font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.tbd-res-hc-ref{min-width:0;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.tbd-res-hc-acts{display:flex;align-items:center;gap:6px;padding-top:6px;border-top:.5px solid var(--dsw-alias-border-l1)}
.tbd-res-hc-btn{height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer}

.tbd-lb-nav{position:fixed;left:50%;bottom:max(20px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:1005;display:inline-flex;align-items:center;gap:8px;padding:4px 8px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-3);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary)}
.tbd-lb-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;transition:background-color 110ms ease}
.tbd-lb-count{min-width:44px;text-align:center;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}

.tbd-paste-banner{position:fixed;right:18px;bottom:max(18px,env(safe-area-inset-bottom));z-index:88;display:inline-flex;align-items:center;gap:8px;max-width:min(420px,calc(100vw - 24px));padding:8px 10px 8px 12px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-3);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary);font-size:12.5px}
body:has([data-sidebar-right-open]) .tbd-paste-banner{right:min(420px,calc(32vw + 18px))}
.tbd-paste-ico{flex:none;display:inline-flex;color:var(--dsw-alias-state-business-primary)}
.tbd-paste-copy{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbd-paste-act{min-height:24px;height:24px;padding:0 9px;border:0;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}
.tbd-paste-close{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;flex:none}

.tbd-patch-strip{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}
.tbd-patch-chip{min-width:0;display:inline-flex;align-items:center;gap:5px;max-width:220px;height:26px;padding:0 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color 110ms ease,border-color 110ms ease,color 110ms ease}
.tbd-patch-chip:disabled{opacity:.55;cursor:default}
.tbd-patch-chip.is-action{background:transparent;color:var(--dsw-alias-label-secondary)}
.tbd-patch-chip.is-more{border-style:dashed;color:var(--dsw-alias-label-tertiary)}
.tbd-patch-chip.is-active{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}
.tbd-patch-chip-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.tbd-patch-pane{flex:1;min-width:0;min-height:0;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base)}
.tbd-patch-viewer{flex:1;min-width:0;min-height:0}
.tbd-patch-acts{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px;min-width:0}
.tbd-patch-mode-group{display:inline-flex;align-items:center;padding:2px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);gap:2px}
.tbd-patch-mode-btn{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border:0;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color 110ms ease,color 110ms ease}
.tbd-patch-mode-btn:disabled{opacity:.55;cursor:default}
.tbd-patch-mode-btn.is-active{background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-shadow-lv1,0 1px 2px rgba(0,0,0,.06))}
.tbd-patch-mode-cnt{font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:10.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.tbd-patch-ico-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;flex:none;transition:background-color 110ms ease,color 110ms ease}
.tbd-patch-ico-btn:disabled{opacity:.45;cursor:default}
.tbd-patch-fb-head{flex:none;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.tbd-patch-fb-meta{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:1 1 160px;color:var(--dsw-alias-label-primary)}
.tbd-patch-fb-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:600}
.tbd-patch-fb-stat{flex:none;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.tbd-patch-trunc-bar summary{cursor:pointer}
.tbd-patch-trunc-bar ul{margin:4px 0 0;padding-inline-start:18px}
.tbd-patch-trunc-bar{flex:none;max-height:30%;overflow:auto;overflow-wrap:anywhere;padding:6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-size:12px}
.tbd-patch-fb-body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:10px 12px 24px}
.tbd-patch-code{margin:0}
.tbd-patch-pre{margin:0;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;line-height:1.5;white-space:pre;overflow:auto}
.tbd-patch-status{flex:1;min-height:140px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px 16px;color:var(--dsw-alias-label-tertiary);font-size:12.5px;text-align:center}
.tbd-patch-err-box{display:flex;align-items:flex-start;gap:8px;max-width:420px;padding:10px 12px;border:.5px solid var(--dsw-alias-state-error-primary);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);text-align:left}
.tbd-patch-err-copy{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:12px;line-height:1.45;overflow-wrap:anywhere}
.tbd-patch-err-acts{display:flex;align-items:center;gap:8px}

.tbd-cmd-item:focus-visible,.tbd-live-pill:focus-visible,.tbd-sticky-id:focus-visible,.tbd-toc-item:focus-visible,.tbd-due-preset:focus-visible,.tbd-rev-toggle:focus-visible,.tbd-rev-diff-btn:focus-visible,.tbd-res-pill:focus-visible,.tbd-lb-btn:focus-visible,.tbd-paste-close:focus-visible,.tbd-patch-chip:focus-visible,.tbd-patch-mode-btn:focus-visible,.tbd-patch-ico-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}

@media (hover: hover){
  .tbd-cmd-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .tbd-cmd-item.is-danger:hover{background:var(--dsw-alias-interactive-bg-hover-danger)}
  .tbd-live-pill:hover{border-color:var(--dsw-alias-border-l3)}
  .tbd-sticky-id:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .tbd-toc-item:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .tbd-due-preset:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .tbd-rev-diff-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .tbd-res-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .tbd-res-item:hover .tbd-res-acts{opacity:1}
  .tbd-res-pill:hover{border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}
  .tbd-lb-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .tbd-paste-close:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .tbd-patch-chip:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}
  .tbd-patch-chip.is-active:hover:not(:disabled){border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary)}
  .tbd-patch-mode-btn:hover:not(:disabled):not(.is-active){color:var(--dsw-alias-label-primary)}
  .tbd-patch-ico-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
}
@media (hover: none), (pointer: coarse){
  .tbd-res-acts{opacity:1}
}
@media (max-width: 1119px){
  .tbd-toc{display:none}
}
@media (max-width: 768px), (pointer: coarse){
  .tbd-toc-panel{backdrop-filter:none;-webkit-backdrop-filter:none;background:var(--dsw-alias-bg-layer-3)}
  .tbd-cmd-input,.tbd-due-input{font-size:max(16px,1em)}
}
@media (max-width: 600px){
  .tbd-primary-kbd,.tbd-cmd-kbd,.tbd-cmd-kbd-txt{display:none}
  .tbd-due-pop{left:8px !important;right:8px;bottom:max(8px,env(safe-area-inset-bottom)) !important;top:auto !important;width:auto}
  .tbd-sticky-bar{padding:0 12px}
  .tbd-paste-banner{left:12px;right:12px;max-width:none}
}
@media (pointer: coarse){
  .tbd-cmd-item,.tbd-due-preset,.tbd-lb-btn,.tbd-res-pill,.tbd-patch-chip,.tbd-patch-ico-btn{min-height:36px}
  .tbd-patch-ico-btn{min-width:36px}
}
@media (prefers-reduced-motion: reduce){
  .tbd-live-pill.is-running .tbd-live-dot{animation:none}
  .tbd-cmd-item,.tbd-live-pill,.tbd-sticky-bar,.tbd-sticky-id,.tbd-ring-fill,.tbd-toc-tick,.tbd-toc-panel,.tbd-toc-item,.tbd-due-preset,.tbd-rev-strip,.tbd-rev-diff-btn,.tbd-res-item,.tbd-res-pill,.tbd-lb-btn,.tbd-patch-chip,.tbd-patch-mode-btn,.tbd-patch-ico-btn{transition:none}
}
`
