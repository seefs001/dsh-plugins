window.__ModuleLoader__.load({id:"dsh-mobile-boost",factory(){const o="dsh-mobile-boost",i=`@media (max-width:768px),(pointer:coarse){
:root,body,body[data-ds-dark-theme]{--dsw-menu-backdrop-filter:none;--dsw-menu-surface-fill:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-mask-blur:none;--dsw-specific-menu:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-corner-shape:round}
[data-sidebar-drawer][data-animating],[data-sidebar-drawer] [data-shortcut-modal="sidebar"]{transition:none!important}
[data-sidebar-drawer]>[data-sidebar-mask]+div{will-change:transform;contain:layout style paint}
[data-sidebar-drawer] [data-sidebar-mask]{will-change:opacity;contain:strict;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
[data-sidebar-drawer] [data-sidebar-list-area]{contain:layout style}
[data-sidebar-drawer] [data-sidebar-list-area] [data-row-key],[data-sidebar-drawer] [data-sidebar-list-area] .sgs-row{content-visibility:auto;contain-intrinsic-size:auto 32px}
[data-chat-flow] [data-chat-flow-key]:not([hidden]):not([data-turn-process-hidden]):not([data-chat-motion]):not([data-chat-flow-kind="compaction"]):not(:nth-last-child(-n+4)){content-visibility:auto;contain-intrinsic-size:auto 96px}
[data-chat-flow][data-chat-motion]>*{transition:none!important}
[data-composer-card],[data-composer-input],[data-sidebar-list-area] [data-row-key]{touch-action:manipulation}
[data-composer-card]{box-shadow:0 0 0 .5px var(--dsw-elevation-stroke-color,var(--dsw-alias-border-l2))}
}
@media (prefers-reduced-motion:reduce){
[data-sidebar-drawer],[data-sidebar-drawer] *,[data-chat-flow]>*{transition:none!important;animation:none!important}
}`;function d(a=typeof document<"u"?document:null){if(!a?.head)return;const e=a.createElement("style");return e.dataset.plugin=o,e.textContent=i,a.head.appendChild(e),()=>e.remove()}function s(a,e=typeof document<"u"?document:null){if(typeof a?.get!="function"||!e)return;let t=null;const l=()=>{if(t)return!0;const n=a.get("uiWorkspace"),c=a.get("layout");if(typeof n?.startSession!="function"||typeof c?.selectPanel!="function")return!1;const u=n.startSession,p=function(...b){if(e.querySelector("[data-sidebar-drawer]:not([data-sidebar-collapsed])")!==null)try{c.selectPanel(null)}catch{}return u.apply(this,b)};return n.startSession=p,t={uiWorkspace:n,original:u,wrapped:p},!0};let f=0;const r=l()?null:setInterval(()=>{(l()||++f>40)&&clearInterval(r)},250);return()=>{r&&clearInterval(r),t&&t.uiWorkspace.startSession===t.wrapped&&(t.uiWorkspace.startSession=t.original),t=null}}return{inject:[],apply(a){a.effect(()=>{const e=d(),t=s(a);return()=>{t?.(),e?.()}},"mobile-boost: styles and drawer handoff")},_internal:{STYLE_ATTR:o,CSS:i,mountStyles:d,patchStartSession:s}}}});
