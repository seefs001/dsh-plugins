export const PAGE_CSS = `
.erp-page,.erp-modal{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--b3:var(--dsw-alias-border-l3);--bg0:var(--dsw-alias-bg-base);--bg1:var(--dsw-alias-bg-layer-1);--bg2:var(--dsw-alias-bg-layer-2);--hv:var(--dsw-alias-interactive-bg-hover);--pr:var(--dsw-alias-state-business-primary);--ok:var(--dsw-alias-state-success-primary);--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--rs:var(--dsw-radius-sm,8px);--rm:var(--dsw-radius-md,10px);--rl:var(--dsw-radius-lg,12px);--rx:var(--dsw-radius-xs,6px)}
.erp-page{container-type:inline-size;height:100%;overflow-x:clip;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--bg0);color:var(--c1);font-size:13px;line-height:20px}
.erp-page *,.erp-page *::before,.erp-page *::after,.erp-modal *,.erp-modal *::before,.erp-modal *::after{box-sizing:border-box}
.erp-inner{display:flex;flex-direction:column;gap:16px;max-width:960px;margin:0 auto;padding:20px 28px 48px;min-width:0;overflow-x:clip}
.erp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;min-width:0}
.erp-heading{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 260px}
.erp-titlerow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.erp-h1{margin:0;font-size:20px;line-height:28px;font-weight:600;letter-spacing:-.01em}
.erp-intro{margin:0;color:var(--c2);font-size:13px}
.erp-head-ctl{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex-shrink:0}
.erp-mode-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:var(--rl);border:.5px solid var(--b1);background:var(--dsw-alias-card-fill,var(--bg1))}
.erp-mode-bar.is-quiet{border-color:color-mix(in srgb,var(--wn) 34%,var(--b1));background:color-mix(in srgb,var(--wn) 6%,var(--dsw-alias-card-fill,var(--bg1)))}
.erp-mode-bar.is-freeze{border-color:color-mix(in srgb,var(--er) 38%,var(--b1));background:color-mix(in srgb,var(--er) 6%,var(--dsw-alias-card-fill,var(--bg1)))}
.erp-mode-copy{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 240px}
.erp-mode-lbl{font-weight:600;font-size:13px}
.erp-mode-desc{color:var(--c2);font-size:12.5px}
.erp-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;border-radius:var(--rm);background:color-mix(in srgb,var(--er) 8%,var(--dsw-alias-card-fill,var(--bg1)));color:var(--c1);font-size:12.5px}
.erp-banner-body{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 240px}
.erp-banner-ic{flex:none;color:var(--er)}
.erp-tabs-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0}
.erp-tabs-row [role="tab"]{font-variant-numeric:tabular-nums;white-space:nowrap}
.erp-stack{display:flex;flex-direction:column;gap:14px;min-width:0}
.erp-card{display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:var(--rl);border:.5px solid var(--b1);background:var(--dsw-alias-card-fill,var(--bg1));min-width:0}
.erp-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0;font-variant-numeric:tabular-nums}
.erp-card-title{margin:0;font-size:14px;line-height:20px;font-weight:600}
.erp-card-sub{margin:0;color:var(--c2);font-size:12px;line-height:18px}
.erp-snooze-card{border-color:color-mix(in srgb,var(--wn) 30%,var(--b1));background:color-mix(in srgb,var(--wn) 5%,var(--dsw-alias-card-fill,var(--bg1)))}
.erp-list{display:flex;flex-direction:column;gap:0;min-width:0}
.erp-rule-row{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;align-items:start;padding:11px 10px;border-radius:var(--rs);border-bottom:.5px solid var(--b1);background:transparent;min-width:0;overflow-x:clip;transition:background-color 120ms ease}
.erp-rule-toggle{display:inline-flex;align-items:center;justify-content:center;min-height:24px;min-width:36px;cursor:pointer}
.erp-rule-toggle:has([role=switch]:disabled){cursor:default}
.erp-rule-main{display:flex;flex-direction:column;gap:6px;min-width:0}
.erp-rule-row:last-child{border-bottom:0}
.erp-rule-row.is-focus,.erp-ev-row.is-focus{background:var(--hv);box-shadow:inset 2px 0 0 var(--pr)}
.erp-rule-row.is-off{opacity:.68}
.erp-rule-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
.erp-rule-title{font-size:13.5px;font-weight:500;line-height:20px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.erp-rule-bot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-width:0}
.erp-rule-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1 1 200px;min-width:0;max-width:100%}
.erp-rule-meta .erp-scope-tag.erp-scope-tag{max-width:100%;white-space:normal;overflow-wrap:anywhere;height:auto;line-height:1.4;padding-block:3px;border-radius:var(--rx)}
.erp-rule-ops{display:flex;align-items:center;gap:6px;flex-shrink:0;margin-left:auto}
.erp-hits{font-size:12px;color:var(--c3);font-variant-numeric:tabular-nums}
.erp-snooze-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 10px;border-radius:var(--rs);border-bottom:.5px solid var(--b1);background:transparent;min-width:0;transition:background-color 120ms ease}
.erp-snooze-row:last-child{border-bottom:0}
.erp-snooze-main{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 220px}
.erp-snooze-name{min-width:0;font-weight:500;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.erp-snooze-meta{font-size:12px;color:var(--c2);font-variant-numeric:tabular-nums}
.erp-filter-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-width:0}
.erp-filter-bar>[role="tablist"]{flex:none}
.erp-filter-right{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex:1 1 320px;min-width:0}
.erp-card-head .erp-filter-right{flex:0 1 auto;flex-wrap:wrap}
.erp-search-in{min-width:140px;max-width:240px;flex:1 1 160px}
.erp-filter-right .erp-select-menu{width:auto;flex:0 1 164px;min-width:128px;max-width:184px}
.erp-src-select{min-width:128px;max-width:184px}
.erp-filter-right>button{flex:none;white-space:nowrap}
.erp-ev-card{padding:6px 8px}
.erp-ev-row{display:flex;align-items:flex-start;gap:10px;padding:11px 10px;border-radius:var(--rs);border-bottom:.5px solid var(--b1);background:transparent;min-width:0;transition:background-color 120ms ease}
.erp-ev-row:last-child{border-bottom:0}
.erp-dot{width:8px;height:8px;border-radius:999px;flex:none;margin-top:6px}
.erp-dot.is-wake{background:var(--er)}
.erp-dot.is-digest{background:var(--pr)}
.erp-dot.is-auto{background:var(--ok)}
.erp-dot.is-silent{background:var(--c3)}
.erp-ev-main{display:flex;flex-direction:column;gap:6px;min-width:0;flex:1 1 auto}
.erp-ev-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;min-width:0}
.erp-ev-summary{font-size:13.5px;font-weight:500;line-height:20px;color:var(--c1);overflow-wrap:anywhere;min-width:0;flex:1 1 220px}
.erp-ev-time{font-size:12px;color:var(--c3);font-variant-numeric:tabular-nums;white-space:nowrap;flex-shrink:0}
.erp-ev-tags{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%}
.erp-ev-tags>*{max-width:100%;white-space:normal;overflow-wrap:anywhere;height:auto;line-height:1.4}
.erp-ev-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px}
.erp-ev-detail{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:12px;row-gap:4px;margin-top:6px;padding:10px 12px;border-radius:var(--rs);background:var(--bg2);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
.erp-dk{color:var(--c3);white-space:nowrap}
.erp-dv{color:var(--c2);min-width:0;overflow-wrap:anywhere;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-variant-numeric:tabular-nums}
.erp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:36px 20px;border-radius:var(--rl);background:var(--dsw-alias-card-fill,var(--bg1));text-align:center;color:var(--c2)}
.erp-empty-ic{color:var(--c3);margin-bottom:2px}
.erp-empty-title{margin:0;font-size:14px;font-weight:600;color:var(--c1)}
.erp-empty-hint{margin:0;font-size:12.5px;color:var(--c2);max-width:420px}
.erp-form{display:flex;flex-direction:column;gap:12px;min-width:0;padding-bottom:2px}
.erp-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.erp-field-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(160px,54%);gap:12px;align-items:center;min-width:0}
.erp-field-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}
.erp-label{font-size:12.5px;font-weight:500;color:var(--c1)}
.erp-hint{font-size:12px;color:var(--c2);line-height:18px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.erp-switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:32px;cursor:pointer}
.erp-switch-row>[role=switch]{flex-shrink:0}
.erp-switch-row:has([role=switch]:disabled){cursor:default}
.erp-divider{height:.5px;background:var(--b2);margin:2px 0}
.erp-two-col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0}
.erp-textarea{width:100%;min-height:108px;padding:8px 10px;border-radius:var(--rs);border:.5px solid var(--b3);background:var(--bg0);color:var(--c1);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;resize:vertical}
.erp-textarea:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--pr));outline-offset:-1px}
.erp-select-menu{width:100%;min-width:0}
.erp-select-btn.erp-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.erp-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.erp-select-chev{flex:none;color:var(--c3)}
.erp-disc-body{display:flex;flex-direction:column;gap:10px;padding:10px 0 2px;min-width:0}
.erp-actions-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.erp-log-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 10px;border-radius:var(--rs);border-bottom:.5px solid var(--b1);background:transparent;font-size:12.5px;min-width:0;transition:background-color 120ms ease}
.erp-log-row:last-child{border-bottom:0}
.erp-log-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;flex:1 1 240px;font-variant-numeric:tabular-nums}
.erp-log-right{display:flex;align-items:center;gap:8px;flex-shrink:0;color:var(--c3);font-size:12px;font-variant-numeric:tabular-nums}
.erp-log-err{width:100%;color:var(--er);font-size:12px;overflow-wrap:anywhere}
.erp-err-box{padding:8px 10px;border-radius:var(--rs);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er);font-size:12.5px}
.erp-danger.erp-danger{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}

.erp-modal.erp-modal{width:min(500px,100%);max-height:100%}
.erp-modal.erp-confirm-modal{width:min(380px,100%)}
.erp-modal-content{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.erp-modal [role="tab"]{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.erp-modal-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px}
@media (hover:hover){.erp-rule-row:hover,.erp-ev-row:hover,.erp-log-row:hover,.erp-snooze-row:hover{background:var(--hv)}}
@container (max-width:680px){.erp-filter-right{flex-wrap:wrap;justify-content:flex-start}}
@container (max-width:520px){.erp-field-row,.erp-two-col{grid-template-columns:minmax(0,1fr);gap:6px}.erp-ev-detail{grid-template-columns:minmax(0,1fr)}}
@media (max-width:600px){.erp-inner{padding:14px 16px 36px;gap:12px}.erp-tabs-row{max-width:100%;overflow-x:auto;scrollbar-width:none}.erp-tabs-row::-webkit-scrollbar{display:none}.erp-tabs-row [role="tablist"]{width:max-content;min-width:100%}.erp-tabs-row [role="tab"]{padding:0 8px;font-size:12px;white-space:nowrap}.erp-modal [role="tab"]{padding:0 8px;font-size:12px}.erp-field-row,.erp-two-col{grid-template-columns:minmax(0,1fr);gap:6px}.erp-filter-right{flex:1 1 100%;flex-wrap:wrap;justify-content:flex-start}.erp-filter-right .erp-select-menu{flex:1 1 140px;max-width:none;width:100%}.erp-src-select,.erp-search-in{max-width:none;width:100%}.erp-card-head .erp-filter-right{flex:1 1 100%;flex-wrap:nowrap}.erp-card-head .erp-search-in{flex:1 1 0;min-width:0}}
@media (pointer:coarse){.erp-page button:not([role=switch]),.erp-switch-row,.erp-rule-toggle{min-height:44px}.erp-page [data-disclosure-row],.erp-modal [data-disclosure-row]{min-height:44px;height:auto}.erp-page input,.erp-page textarea,.erp-modal input,.erp-modal textarea,.erp-select-btn.erp-select-btn{font-size:16px}}
@media (prefers-reduced-motion:reduce){.erp-page *{animation:none;transition:none}}
.er-set{display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0 28px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.er-min{min-width:0}
.er-h2{margin:0;font-size:18px;line-height:24px;font-weight:600}
.er-sub,.er-note{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.er-note.ok{color:var(--dsw-alias-state-success-primary)}
.er-note.err{color:var(--dsw-alias-state-error-primary)}
.er-card{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2))}
.er-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0}
.er-act{display:flex;align-items:center;gap:8px;flex-shrink:0}
.er-wrap{flex-wrap:wrap}
.er-lbl{font-weight:500}
@media (pointer:coarse){.er-set button{min-height:44px}}
`
