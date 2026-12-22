window.__ModuleLoader__.load({id:"dsh-live-ui",factory(m){const s=m("react");let L=null;try{L=m("@deepseek-ai/dsh-client-ui-primitives")}catch{}const o=s.createElement,X="conversation.chat.markdown.fence",Y="liveUi",q=60,pe=/(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i,ee={"data-text-interaction-exclude":""},re={title:"Live UI",streaming:"Streaming\u2026",preview:"Preview",code:"Code",reset:"Reset",copyCode:"Copy source",copied:"Copied",copyFailed:"Copy failed",draftFilled:"Draft filled, review and press Enter to send",openFileFallback:"File path copied",renderError:"Unable to render Live UI",showCode:"View source",prev:"Previous",next:"Next",stepOf:"Step {current} of {total}",doneOf:"{done} / {total} done",searchPlaceholder:"Filter rows\u2026",noRows:"No matching rows",removed:"Removed",added:"Added",before:"Before",after:"After"},fe={title:"\u5B9E\u65F6\u4EA4\u4E92\u754C\u9762",streaming:"\u6D41\u5F0F\u6784\u5EFA\u4E2D\u2026",preview:"\u9884\u89C8",code:"\u6E90\u7801",reset:"\u91CD\u7F6E",copyCode:"\u590D\u5236\u6E90\u7801",copied:"\u5DF2\u590D\u5236",copyFailed:"\u590D\u5236\u5931\u8D25",draftFilled:"\u5DF2\u586B\u5165\u8F93\u5165\u6846\u8349\u7A3F\uFF0C\u786E\u8BA4\u540E\u6309\u56DE\u8F66\u53D1\u9001",openFileFallback:"\u5DF2\u590D\u5236\u6587\u4EF6\u8DEF\u5F84",renderError:"\u65E0\u6CD5\u6E32\u67D3\u4EA4\u4E92\u754C\u9762",showCode:"\u67E5\u770B\u6E90\u7801",prev:"\u4E0A\u4E00\u6B65",next:"\u4E0B\u4E00\u6B65",stepOf:"\u7B2C {current} / {total} \u6B65",doneOf:"\u5DF2\u5B8C\u6210 {done} / {total}",searchPlaceholder:"\u7B5B\u9009\u884C\u2026",noRows:"\u65E0\u5339\u914D\u884C",removed:"\u5DF2\u5220\u9664",added:"\u5DF2\u65B0\u589E",before:"\u4FEE\u6539\u524D",after:"\u4FEE\u6539\u540E"};let he=0;function I(u){return L?.writeClipboard?L.writeClipboard(u):typeof navigator<"u"&&navigator.clipboard?.writeText?navigator.clipboard.writeText(u).then(()=>!0,()=>!1):Promise.resolve(!1)}function te(u){return encodeURIComponent(u).replace(/%3A/gi,":")}function me(u){if(typeof u!="string")return"";const x=/(?:^|[\s,;])title\s*[:=]\s*(?:"([^"]+)"|'([^']+)'|([^\s,;]+))/i.exec(u);return(x?.[1]||x?.[2]||x?.[3]||"").trim()}return{inject:["slots","locale"],apply(u){u.effect(()=>u.locale.register(Y,{en:re,zh:fe}),"live-ui: locale");const x={current:null};u.inject?.(["sidebarRight"],i=>{x.current=i.sidebarRight,i.effect(()=>()=>{x.current===i.sidebarRight&&(x.current=null)},"live-ui: sidebarRight")});let b=null,O=null,N=null,Z=!1;const _=new Set;function ne(){if(typeof m.syncChunk!="function")return null;const i=m.syncChunk("./client.compiler.js"),c=m.syncChunk("./client.sandbox.js"),d=m.syncChunk("./client.renderer.js");return i&&c&&d?{compiler:i,sandbox:c,renderer:d}:null}function be(){if(b)return Promise.resolve(b);const i=ne();return i?(b=i,Promise.resolve(b)):(!O&&typeof m.async=="function"&&(O=Promise.all([m.async("./client.compiler.js"),m.async("./client.sandbox.js"),m.async("./client.renderer.js")]).then(([c,d,v])=>{if(!Z&&c&&d&&v){b={compiler:c,sandbox:d,renderer:v};for(const w of _)w();_.clear()}return b}).catch(()=>(O=null,null))),O||Promise.resolve(null))}function D(i){return Z||!i?.createSandboxPool?null:(N||(N=i.createSandboxPool()),N)}u.effect(()=>()=>{Z=!0,_.clear(),N&&(N.destroy(),N=null)},"live-ui: dispose sandbox pool");function se(i,c,d,v){const w=x.current;if(!w||typeof w.openResource!="function"||typeof d!="string")return!1;const g=d.trim();if(!g)return!1;const A=g.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(g);let k=g;for(;k.startsWith("./");)k=k.slice(2);const n=A?g:c?`${String(c).replace(/[\\/]+$/,"")}/${k}`:"";if(!n||!i)return!1;const oe=n.replace(/\\/g,"/").split("/").map(te),S=["dsh-resource:","","file","session",te(i),...oe].join("/"),l={},T=Number.isInteger(v?.line)?v.line:void 0,$=Number.isInteger(v?.column)?v.column:void 0;return T!=null&&(l.params=$!=null?{line:T,column:$}:{line:T}),w.openResource(S,Object.keys(l).length?l:void 0),!0}function we(){const[,i]=s.useState(0);if(s.useEffect(()=>{if(b)return;const c=()=>i(d=>d+1);return _.add(c),be(),()=>{_.delete(c)}},[]),!b){const c=ne();c&&(b=c)}return b}function ve({code:i,meta:c,streaming:d,children:v,sessionId:w,useSessions:g,inputActions:A,t:k}){const n=s.useCallback((e,t)=>{if(typeof k=="function"){const r=k(e,t);if(r&&r!==e)return r}const a=re[e]||e;return t?a.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g,(r,f,p)=>{const P=f||p;return t[P]!=null?String(t[P]):""}):a},[k]),S=(typeof g=="function"?g:()=>"")(e=>e.byId?.[w]?.cwd??"")??"",l=we(),T=typeof c=="string"&&pe.test(c),$=s.useMemo(()=>me(c),[c]),R=s.useRef("");R.current||(R.current=`lui_${++he}`);const B=s.useRef(0),E=s.useRef(null),G=s.useRef(!!d);G.current=!!d;const h=s.useRef(null),H=s.useRef(0),z=s.useRef(null),M=s.useRef(null),ye=s.useRef(0),[F,V]=s.useState("preview"),[xe,J]=s.useState(!1),[ge,ie]=s.useState(!1),[U,ae]=s.useState(null),[y,j]=s.useState(()=>({phase:d?"streaming-empty":"booting",tree:null,error:"",title:$})),C=s.useCallback((e,t)=>{const a=++ye.current;ae({id:a,text:e,tone:t||"success"})},[]),K=s.useCallback(e=>{if(!(!e||typeof e!="object")){if(e.kind==="copy"){const t=typeof e.text=="string"?e.text:"";I(t).then(a=>{C(n(a?"copied":"copyFailed"),a?"success":"warning")});return}if(e.kind==="openFile"){const t=typeof e.path=="string"?e.path:"",a=Number.isInteger(e.line)?e.line:Number.isInteger(e.opts?.line)?e.opts.line:void 0,r=Number.isInteger(e.column)?e.column:Number.isInteger(e.opts?.column)?e.opts.column:void 0;if(se(w,S,t,{line:a,column:r}))return;const f=a!=null?`${t}:${a}`:t;I(f).then(()=>{C(n("openFileFallback"),"success")});return}if(e.kind==="fillPrompt"){const t=typeof e.text=="string"?e.text:"";if(!t)return;if(typeof A?.setDraft=="function"){A.setDraft(t),C(n("draftFilled"),"success");return}I(t).then(a=>{C(n(a?"copied":"copyFailed"),a?"success":"warning")})}}},[w,S,A,C,n]),le=s.useRef(K);le.current=K,s.useEffect(()=>()=>{h.current&&clearTimeout(h.current),M.current&&clearTimeout(M.current)},[]),s.useEffect(()=>{if(!l)return;const e=D(l.sandbox);if(!e)return;const t=R.current,a=e.mount(t,r=>{if(!(!r||typeof r!="object")&&!(typeof r.seq=="number"&&r.seq<B.current)){if(r.type==="render"){r.tree!==void 0&&(E.current=r.tree),typeof r.dirty=="boolean"&&J(r.dirty);const f=E.current;if(j(p=>({...p,phase:f!=null?"ready":G.current?"streaming-empty":"ready",tree:f,error:""})),Array.isArray(r.intents))for(const p of r.intents)le.current(p)}else if(r.type==="error"){if(G.current){if(E.current!=null)return;j(f=>({...f,phase:"streaming-empty"}));return}j(f=>({...f,phase:"error",tree:E.current,error:typeof r.error=="string"?r.error:n("renderError")}))}}});return()=>{a(),e.dispose(t)}},[l,n]);const W=s.useCallback((e,t)=>{if(!l)return;const a=D(l.sandbox);if(!a||typeof l.compiler?.compileLiveUi!="function")return;const r=l.compiler.compileLiveUi(typeof e=="string"?e:"",{streaming:t});if(r&&r.ok){r.title&&j(P=>P.title===r.title?P:{...P,title:r.title});const p=++B.current;a.update(R.current,r.code,p);return}if(t){E.current==null&&j(p=>p.phase==="streaming-empty"?p:{...p,phase:"streaming-empty"});return}const f=r?.error?r.line?`L${r.line}: ${r.error}`:r.error:n("renderError");j(p=>({...p,phase:"error",tree:E.current,error:f}))},[l,n]);s.useEffect(()=>{if(!l)return;const e=typeof i=="string"?i:"";if(!d){h.current&&(clearTimeout(h.current),h.current=null),z.current=null,H.current=Date.now(),W(e,!1);return}const t=Date.now(),a=t-H.current;a>=q?(h.current&&(clearTimeout(h.current),h.current=null),z.current=null,H.current=t,W(e,!0)):(z.current=e,h.current||(h.current=setTimeout(()=>{h.current=null;const r=z.current;z.current=null,H.current=Date.now(),r!==null&&W(r,G.current)},Math.max(8,q-a))))},[l,i,d,W]);const ke=s.useCallback((e,t)=>{if(!l||!e)return;const a=D(l.sandbox);a&&(J(!0),a.dispatchEvent(R.current,e,t,++B.current))},[l]),Re=s.useCallback(()=>{if(!l)return;const e=D(l.sandbox);e&&(J(!1),e.reset(R.current,++B.current))},[l]),Ce=s.useCallback(()=>{I(typeof i=="string"?i:"").then(t=>{if(!t){C(n("copyFailed"),"warning");return}ie(!0),M.current&&clearTimeout(M.current),M.current=setTimeout(()=>ie(!1),1400)})},[i,C,n]),Q=y.title||$||n("title"),de=l?.renderer?.LiveUiRenderer,ce=L?.SegmentedControl,ue=L?.Toast,Ne=!T&&o("header",{className:"dsh-lui-head"},o("div",{className:"dsh-lui-head-left"},o("span",{className:"dsh-lui-dot","data-streaming":d?"1":"0","aria-hidden":"true"}),o("span",{className:"dsh-lui-head-title",title:Q},Q),d&&o("span",{className:"dsh-lui-head-stream"},n("streaming"))),o("div",{className:"dsh-lui-head-actions",...ee},xe&&o("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:Re},n("reset")),ce?o(ce,{id:`dsh-lui-mode-${R.current}`,value:F,label:Q,options:[{value:"preview",label:n("preview")},{value:"code",label:n("code")}],onChange:V}):o("div",{className:"dsh-lui-mode-bar",role:"radiogroup"},o("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":F==="preview","data-active":F==="preview"?"1":void 0,onClick:()=>V("preview")},n("preview")),o("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":F==="code","data-active":F==="code"?"1":void 0,onClick:()=>V("code")},n("code"))),o("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:Ce},ge?`\u2713 ${n("copied")}`:n("copyCode")))),Se=!d&&y.phase==="error"&&o("div",{className:"dsh-lui-error",role:"alert"},o("div",{className:"dsh-lui-error-msg"},o("strong",null,n("renderError")),y.error?o("span",null,y.error):null),o("button",{type:"button",className:"dsh-lui-chrome-btn",...ee,onClick:()=>V("code")},n("showCode"))),Te=de?y.tree!=null?o(de,{tree:y.tree,onEvent:ke,onAction:K,openFile:(e,t)=>se(w,S,e,t),cwd:S,t:n}):y.phase==="streaming-empty"||y.phase==="booting"?o("div",{className:"dsh-lui-empty"},n("streaming")):null:o("div",{className:"dsh-lui-empty"},n("streaming"));return o("section",{className:"dsh-lui-root","data-dsh-live-ui-state":y.phase,"data-dsh-live-ui-streaming":d?"1":"0","data-frameless":T?"1":void 0},Ne,F==="code"?o("div",{className:"dsh-lui-code-stage"},v||o("pre",{className:"dsh-lui-raw-pre"},o("code",null,typeof i=="string"?i:""))):o("div",{className:"dsh-lui-stage"},Se,Te),U&&(ue?o(ue,{key:`lui-toast-${U.id}`,text:U.text,tone:U.tone==="warning"?void 0:"success",onDone:()=>ae(null)}):o("div",{className:"dsh-lui-toast-fallback",role:"status"},U.text)))}u.slots.inject(X,()=>[u.slots.register({name:X,key:"live-ui",id:"dsh-live-ui",order:-20,locale:Y},ve)])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
.dsh-lui-root {
  position: relative;
  min-width: 0;
  margin: 8px 0;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l2);
  overflow: hidden;
  container-type: inline-size;
}
.dsh-lui-root[data-frameless="1"] {
  background: transparent;
  box-shadow: none;
  border-radius: 0;
  overflow: visible;
}
.dsh-lui-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 6px 10px 6px 12px;
  background: var(--dsw-alias-markdown-code-block-banner);
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
}
.dsh-lui-head-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  overflow: hidden;
}
.dsh-lui-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-state-done-primary, var(--dsw-alias-brand-primary));
}
.dsh-lui-dot[data-streaming="1"] {
  background: var(--dsw-alias-brand-primary);
  animation: dsh-lui-pulse 1.2s ease-in-out infinite;
}
@keyframes dsh-lui-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}
.dsh-lui-head-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-head-stream {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary));
}
.dsh-lui-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}
.dsh-lui-chrome-btn {
  padding: 3px 8px;
  border-radius: var(--dsw-radius-xs, 6px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 16px;
  cursor: pointer;
}
.dsh-lui-chrome-btn:focus-visible,
.dsh-lui-mode-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-lui-mode-bar {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dsw-radius-xs, 6px);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
}
.dsh-lui-mode-btn {
  padding: 2px 7px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
}
.dsh-lui-mode-btn[data-active="1"] {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-lui-stage {
  padding: 14px;
  min-width: 0;
}
.dsh-lui-root[data-frameless="1"] > .dsh-lui-stage {
  padding: 2px 0;
}
.dsh-lui-code-stage {
  min-width: 0;
}
.dsh-lui-raw-pre {
  margin: 0;
  padding: 12px 14px;
  overflow-x: auto;
  background: var(--dsw-alias-markdown-code-block);
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 1.5;
}
.dsh-lui-empty {
  padding: 18px 8px;
  text-align: center;
  font-size: 12.5px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lui-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  padding: 9px 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
}
.dsh-lui-error-msg {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  word-break: break-word;
}
.dsh-lui-error-msg strong {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-lui-toast-fallback {
  position: sticky;
  bottom: 8px;
  margin: 0 12px 10px;
  padding: 6px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) {
  .dsh-lui-chrome-btn:hover,
  .dsh-lui-mode-btn:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
@container (max-width: 460px) {
  .dsh-lui-head {
    flex-wrap: wrap;
    padding: 6px 10px;
  }
  .dsh-lui-head-actions {
    width: 100%;
    justify-content: flex-end;
  }
  .dsh-lui-stage {
    padding: 10px;
  }
}
@media (max-width: 600px) {
  .dsh-lui-head {
    flex-wrap: wrap;
  }
}
`}}})});
