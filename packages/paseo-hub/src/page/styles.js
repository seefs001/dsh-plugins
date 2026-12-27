export const PAGE_CSS = `
.ph-page{--ph-mono:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);container-type:inline-size;height:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.ph-page *,.ph-page *::before,.ph-page *::after{box-sizing:border-box}
.ph-page :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.ph-inner{display:flex;flex-direction:column;gap:20px;width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px}
[data-platform=darwin] .ph-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
@media (max-width:768px){.ph-inner,[data-platform=darwin] .ph-inner{padding:8px 16px calc(36px + env(safe-area-inset-bottom,0px));gap:14px}}
.ph-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px 16px}
.ph-heading{min-width:0;flex:1 1 300px;display:flex;flex-direction:column;gap:4px}
.ph-titlerow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ph-h1{margin:0;font-size:20px;line-height:28px;font-weight:600}
.ph-intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.ph-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none}
.ph-toolbar button{white-space:nowrap;flex-shrink:0}
@media (max-width:768px){.ph-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px}.ph-heading,.ph-toolbar{display:contents}.ph-toolbar button{grid-column:2;grid-row:1}.ph-intro,.ph-updated{grid-column:1/-1}.ph-intro{grid-row:2}}
.ph-updated{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.ph-stack{display:flex;flex-direction:column;gap:16px;min-width:0}
.ph-hero{display:flex;flex-direction:column;gap:14px;padding:16px 18px;border-radius:var(--dsw-radius-xl,16px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);min-width:0}
.ph-hero-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.ph-hero-title{display:flex;flex-direction:column;gap:4px;min-width:0;flex:0 0 auto}
.ph-hero-top>.ph-hero-title{flex:1 1 240px;min-width:0}
.ph-hero-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.ph-hero-h2{margin:0;font-size:16px;line-height:22px;font-weight:500;overflow-wrap:anywhere}
.ph-box{display:flex;flex-direction:column;border-radius:var(--dsw-radius-xl,16px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);min-width:0}
.ph-box-pad{padding:16px 18px;gap:12px}
.ph-box-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 16px;border-bottom:.5px solid var(--dsw-alias-border-l1);border-top-left-radius:inherit;border-top-right-radius:inherit;background:var(--dsw-alias-bg-layer-1)}
.ph-box-title{display:flex;align-items:center;gap:8px;min-width:0}
.ph-box-title h2,.ph-box-title h3{margin:0;font-size:14px;line-height:20px;font-weight:500}
.ph-note{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ph-error{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.ph-banner{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l1);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.ph-banner[data-tone=error]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,transparent);background:var(--dsw-alias-interactive-bg-hover-danger)}
.ph-banner[data-tone=warn]{border-color:var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary)}
.ph-banner[data-tone=warn]>svg{color:var(--dsw-alias-state-warn-primary)}
.ph-banner[data-tone=ok]{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent);background:var(--dsw-alias-state-success-tertiary)}
.ph-banner>svg{flex:none;margin-top:2px}
.ph-banner-body{flex:1;min-width:0;margin:0;overflow-wrap:anywhere;white-space:pre-wrap;font:inherit}
.ph-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ph-facts-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));gap:10px 16px;margin:0;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l1)}
.ph-status-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;padding:7px 10px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:0}
.ph-status-item{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:100%}
.ph-status-item>svg{flex:none;color:var(--dsw-alias-label-tertiary)}
.ph-status-strong{color:var(--dsw-alias-label-primary);font-weight:500;white-space:nowrap}
.ph-status-muted{min-width:0;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ph-status-proto{padding:0 5px;border-radius:var(--dsw-radius-xs,4px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-family:var(--ph-mono);font-size:10.5px;line-height:16px;text-transform:uppercase;color:var(--dsw-alias-label-secondary);flex:none}
.ph-status-latency{margin-left:auto;padding:1px 8px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);font-variant-numeric:tabular-nums;white-space:nowrap}
.ph-status-latency[data-tone=ok]{color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-tertiary)}
.ph-status-latency[data-tone=warn]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));background:var(--dsw-alias-state-warn-tertiary)}
.ph-status-latency>svg{color:inherit}
.ph-status-latency[data-tone=slow]{color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover-danger)}
.ph-status-latency[data-tone=idle]{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-interactive-bg-hover)}
@container (max-width:560px){.ph-status-latency{margin-left:0}}
.ph-fact{display:flex;flex-direction:column;gap:3px;min-width:0}
.ph-fact dt{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.ph-fact dd{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin:0;font-size:12.5px;line-height:18px;min-width:0;overflow-wrap:anywhere}
.ph-fact .ph-daemon-id{display:flex;align-items:center;flex-wrap:nowrap;white-space:nowrap;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.ph-daemon-id code{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ph-daemon-id button{flex:none}
.ph-code{padding:1px 6px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-markdown-inline-code);font-family:var(--ph-mono);font-size:12px;box-decoration-break:clone;overflow-wrap:anywhere}
.ph-link{display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));text-decoration:none;font-size:12px;overflow-wrap:anywhere}
@media (hover:hover){.ph-link:hover{text-decoration:underline;text-underline-offset:3px}}
.ph-extbtn{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;text-decoration:none;white-space:nowrap;transition:background-color .15s}
@media (hover:hover){.ph-extbtn:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.ph-extbtn[data-primary=true]{border-color:transparent;background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));height:32px;padding:0 14px;font-size:13px}
.ph-page button[data-primary=true]:disabled{opacity:1;background:color-mix(in srgb,var(--dsw-alias-label-primary) 10%,var(--dsw-alias-bg-base));color:color-mix(in srgb,var(--dsw-alias-label-primary) 70%,var(--dsw-alias-bg-base));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4)}
.ph-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr));gap:10px}
.ph-stat{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill);color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color .15s,border-color .15s}
@media (hover:hover){.ph-stat:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2))}}
.ph-stat b{font-size:20px;line-height:28px;font-weight:600;font-variant-numeric:tabular-nums}
.ph-stat span{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.ph-stat[data-tone=danger] b{color:var(--dsw-alias-state-error-primary)}
.ph-stat[data-tone=info] b{color:var(--dsw-alias-state-business-primary)}
.ph-stat[data-tone=warn]{border-color:var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary)}
.ph-stat[data-tone=warn] b{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.ph-filters{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ph-search-wrap{position:relative;display:grid;grid-template-columns:minmax(0,1fr);flex:1 1 240px;min-width:180px;max-width:360px}
.ph-search-wrap>:first-child,.ph-search-input.ph-search-input{display:flex;width:100%;max-width:none;min-width:0;box-sizing:border-box}
.ph-search-wrap input{width:100%;min-width:0;padding-right:32px;box-sizing:border-box}
.ph-search-end{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:flex;align-items:center}
@media (pointer:coarse){.ph-kbd{display:none}}
.ph-kbd{min-width:18px;padding:0 5px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xs,4px);font-size:11px;line-height:17px;text-align:center;color:var(--dsw-alias-label-tertiary);pointer-events:none}
.ph-select-wrap{display:inline-flex;min-width:0}
.ph-select-wrap-full.ph-select-wrap-full{display:block;width:100%}
.ph-select-btn.ph-select-btn{gap:6px;min-width:0}
.ph-select-btn[data-full=true]{width:100%;justify-content:space-between}
.ph-select-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ph-select-btn[data-placeholder=true] .ph-select-label{color:var(--dsw-alias-label-tertiary)}
.ph-chips{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.ph-chip{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .15s,border-color .15s,color .15s}
@media (hover:hover){.ph-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.ph-chip[aria-pressed=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary);font-weight:500}
.ph-chip.ph-run-filter{height:auto;min-height:26px;max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:left}
.ph-event-meta .ph-textlink{max-width:100%;overflow-wrap:anywhere;text-align:left}
.ph-chip b{font-weight:400;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.ph-rows{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}
.ph-row{padding:11px 16px;border-top:.5px solid var(--dsw-alias-border-l1)}
.ph-row:first-child{border-top:0}
.ph-rowline{display:flex;align-items:center;gap:12px;min-width:0}
.ph-rowmain{display:flex;flex:1;flex-direction:column;gap:2px;min-width:0}
.ph-rowtitle{display:flex;align-items:center;gap:6px;min-width:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.ph-rowtitle>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;line-height:20px;font-weight:500}
@media (hover:hover){.ph-rowtitle:hover>span{text-decoration:underline;text-underline-offset:3px}}
.ph-rowmeta{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden}
.ph-rowmeta>span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.ph-rowmeta>span:last-child{flex:1;min-width:0}
.ph-sep{flex:none}
.ph-rowend{display:flex;align-items:center;gap:6px;flex:none}
.ph-rowerror{margin:5px 0 0 18px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.ph-rowattention{margin:5px 0 0 18px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));overflow-wrap:anywhere}
.ph-detail{margin:10px 0 2px;padding:12px 14px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l1)}
.ph-detail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:10px 18px;margin:0}
.ph-detail-span{grid-column:1 / -1}
.ph-event{display:flex;align-items:flex-start;gap:10px;padding:11px 16px;border-top:.5px solid var(--dsw-alias-border-l1)}
.ph-event:first-child{border-top:0}
.ph-event-dot{flex:none;margin-top:6px}
.ph-event-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.ph-event-msg{margin:0;font-size:13px;line-height:20px;overflow-wrap:anywhere}
.ph-event[data-level=error] .ph-event-msg{color:var(--dsw-alias-state-error-primary)}
.ph-event-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.ph-event-time{flex:none;font-size:12px;line-height:20px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;font-variant-numeric:tabular-nums}
.ph-textlink{padding:0;border:0;background:none;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;font-family:var(--ph-mono)}
@media (hover:hover){.ph-textlink:hover{color:var(--dsw-alias-label-primary);text-decoration:underline;text-underline-offset:3px}}
.ph-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:48px 20px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:14px}
.ph-empty p{margin:0}
.ph-pager{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:4px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.ph-pager-side{display:flex;align-items:center;gap:6px}
.ph-pages{display:flex;align-items:center;gap:2px}
.ph-page-btn{min-width:28px;height:28px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-variant-numeric:tabular-nums;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
@media (hover:hover){.ph-page-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.ph-page-btn:disabled{opacity:.35;cursor:default}
.ph-page-btn[aria-current=page]{background:var(--dsw-specific-sidebar-nav-item-active);color:var(--dsw-alias-label-primary);font-weight:500}
.ph-gap{min-width:20px;text-align:center;color:var(--dsw-alias-label-tertiary)}
.ph-form{display:flex;flex-direction:column;gap:14px}
.ph-form-narrow{max-width:560px}
.ph-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
@container (max-width:640px){.ph-form-grid{grid-template-columns:minmax(0,1fr)}}
.ph-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.ph-field>*{width:100%;max-width:100%}
.ph-field>label,.ph-field-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);font-weight:500}
.ph-inline-row{display:flex;align-items:center;gap:8px;min-width:0}
.ph-inline-row>:first-child{flex:1;min-width:0}
.ph-secret{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:var(--dsw-radius-lg,12px);border:.5px solid var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary)}
.ph-secret-row{display:flex;flex-direction:column;gap:4px;min-width:0}
.ph-secret-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);font-weight:500}
.ph-secret-value{display:block;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);font-family:var(--ph-mono);font-size:13px;overflow-wrap:anywhere;user-select:all}
.ph-switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.ph-switch-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.ph-switch-copy strong{font-size:13px;font-weight:500}
.ph-usercode-box{display:inline-flex;align-items:center;gap:10px;padding:10px 14px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l2)}
.ph-usercode{margin:0;font-family:var(--ph-mono);font-size:26px;line-height:34px;letter-spacing:4px;font-weight:500}
.ph-editor{width:100%;min-height:320px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:12px/1.6 var(--ph-mono);resize:vertical;tab-size:2;white-space:pre}
.ph-editor:focus{border-color:var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary))}
.ph-editor:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.ph-editor-short{min-height:120px;white-space:pre-wrap}
.ph-api-split{display:grid;grid-template-columns:minmax(260px,330px) minmax(0,1fr);gap:16px;align-items:start}
@container (max-width:780px){.ph-api-split{grid-template-columns:minmax(0,1fr)}}
.ph-api-rail{display:flex;flex-direction:column;gap:10px;min-width:0}
.ph-trig-list{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}
.ph-trig-item{display:flex;align-items:center;gap:8px;width:100%;padding:9px 11px;border:.5px solid transparent;border-radius:var(--dsw-radius-md,10px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color .15s,border-color .15s}
@media (hover:hover){.ph-trig-item:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.ph-trig-item[aria-current=true]{background:var(--dsw-specific-sidebar-nav-item-active)}
.ph-trig-item:disabled{opacity:.5;cursor:default}
.ph-trig-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ph-trig-name{min-width:0;font-weight:500;font-size:13px;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ph-mode{display:flex;align-items:center;gap:12px;padding:10px 16px;border-top:.5px solid var(--dsw-alias-border-l1)}
.ph-mode:first-child{border-top:0}
.ph-mode-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ph-mode-main b{font-size:13px;line-height:20px;font-weight:500}
.ph-mode-main span{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);font-family:var(--ph-mono)}
.ph-tag-inner{display:inline-flex;align-items:center;gap:5px}
.ph-danger-text{color:var(--dsw-alias-state-error-primary)}
.ph-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
.ph-diff-modal{width:min(720px,100%);max-height:100%}
.ph-diff-wrap{display:flex;flex-direction:column;gap:8px;min-width:0}
.ph-diff-stat{display:inline-flex;align-items:center;gap:4px;margin-left:4px;font-size:11.5px;font-variant-numeric:tabular-nums}
.ph-diff-add{color:var(--dsw-alias-state-success-primary)}
.ph-diff-rem{color:var(--dsw-alias-state-error-primary)}
.ph-diff-changes{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base)}
.ph-diff-changes-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ph-mono{font-family:var(--ph-mono);font-size:12px;overflow-wrap:anywhere}
.ph-mono-input input{font-family:var(--ph-mono);font-size:12.5px}
.ph-mcp-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.ph-mcp-info{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1 1 220px}
.ph-mcp-title{font-size:12px;font-weight:500;color:var(--dsw-alias-label-primary)}
.ph-mcp-url{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ph-input-meta{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.ph-input-meta-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ph-input-meta-head strong{font-size:12px;font-weight:500}
.ph-input-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.ph-input-item{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:18px}
.ph-res-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:12px}
.ph-res-card{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:var(--dsw-radius-lg,12px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);min-width:0}
.ph-res-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ph-res-head strong{font-size:13px;font-weight:500}
.ph-res-list{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
.ph-res-item{display:flex;flex-direction:column;gap:4px;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l1);min-width:0}
.ph-res-item:first-child{padding-top:0;border-top:0}
.ph-res-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.ph-res-name{font-size:12.5px;font-weight:500;min-width:0;overflow-wrap:anywhere}
.ph-res-tags{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.ph-res-copy{display:inline-flex;align-items:center;gap:4px;min-width:0;padding:1px 6px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-secondary);font-family:var(--ph-mono);font-size:11.5px;line-height:16px;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (hover:hover){.ph-res-copy:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.ph-path-list{display:flex;flex-direction:column;gap:4px;min-width:0;width:100%}
.ph-path-item{display:flex;align-items:center;gap:4px;min-width:0}
@media (max-width:640px){.ph-rowmeta>span:not(:first-child),.ph-rowmeta .ph-sep,.ph-kbd{display:none}}
@media (max-width:600px){.ph-rowline{flex-wrap:wrap;row-gap:6px}.ph-rowmain{flex:1 1 200px}.ph-rowend{width:100%;justify-content:flex-end;flex-wrap:wrap}}
.ph-tabs{width:fit-content;max-width:100%;overflow-x:auto;scrollbar-width:none}
.ph-tabs::-webkit-scrollbar{display:none}
.ph-tabs [role=tablist]{width:max-content}
.ph-page [role=tab]{white-space:nowrap;flex:none}
@media (max-width:768px){.ph-tabs,.ph-tabs [role=tablist]{width:100%}.ph-tabs [role=tab]{flex:1 1 auto;min-width:0;padding-inline:6px;font-size:12px;justify-content:center}}
.ph-menu[data-anchor-side]{margin-bottom:env(safe-area-inset-bottom,0px)}
@media (pointer:coarse){.ph-menu[data-anchor-side]{--dsh-menu-row-height:36px}.ph-page button:not(.ph-textlink):not(.ph-search-clear),.ph-page [role=tab],.ph-extbtn,.ph-modal button{min-height:36px;min-width:36px}.ph-page [data-primary=true],.ph-modal [data-primary=true]{min-height:40px}.ph-page input,.ph-page textarea,.ph-page select,.ph-page .ph-mono-input input,.ph-page .ph-select-btn{font-size:16px}}
@media (prefers-reduced-motion:reduce){.ph-stat,.ph-chip,.ph-extbtn,.ph-trig-item{transition:none}}
`
