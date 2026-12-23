window.__ModuleLoader__.load({id:"dsh-live-ui",factory(v){const t=v("react");let P=null;try{P=v("@deepseek-ai/dsh-client-ui-primitives")}catch{}const i=t.createElement,X="conversation.chat.markdown.fence",Y="liveUi",q=60,fe=/(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i,ee={"data-text-interaction-exclude":""},re={title:"Live UI",streaming:"Streaming\u2026",preview:"Preview",code:"Code",reset:"Reset",copyCode:"Copy source",copied:"Copied",copyFailed:"Copy failed",draftFilled:"Draft filled, review and press Enter to send",openFileFallback:"File path copied",renderError:"Unable to render Live UI",showCode:"View source",prev:"Previous",next:"Next",stepOf:"Step {current} of {total}",doneOf:"{done} / {total} done",searchPlaceholder:"Filter rows\u2026",noRows:"No matching rows",removed:"Removed",added:"Added",before:"Before",after:"After"},he={title:"\u5B9E\u65F6\u4EA4\u4E92\u754C\u9762",streaming:"\u6D41\u5F0F\u6784\u5EFA\u4E2D\u2026",preview:"\u9884\u89C8",code:"\u6E90\u7801",reset:"\u91CD\u7F6E",copyCode:"\u590D\u5236\u6E90\u7801",copied:"\u5DF2\u590D\u5236",copyFailed:"\u590D\u5236\u5931\u8D25",draftFilled:"\u5DF2\u586B\u5165\u8F93\u5165\u6846\u8349\u7A3F\uFF0C\u786E\u8BA4\u540E\u6309\u56DE\u8F66\u53D1\u9001",openFileFallback:"\u5DF2\u590D\u5236\u6587\u4EF6\u8DEF\u5F84",renderError:"\u65E0\u6CD5\u6E32\u67D3\u4EA4\u4E92\u754C\u9762",showCode:"\u67E5\u770B\u6E90\u7801",prev:"\u4E0A\u4E00\u6B65",next:"\u4E0B\u4E00\u6B65",stepOf:"\u7B2C {current} / {total} \u6B65",doneOf:"\u5DF2\u5B8C\u6210 {done} / {total}",searchPlaceholder:"\u7B5B\u9009\u884C\u2026",noRows:"\u65E0\u5339\u914D\u884C",removed:"\u5DF2\u5220\u9664",added:"\u5DF2\u65B0\u589E",before:"\u4FEE\u6539\u524D",after:"\u4FEE\u6539\u540E"};let me=0;function I(u){return P?.writeClipboard?P.writeClipboard(u):typeof navigator<"u"&&navigator.clipboard?.writeText?navigator.clipboard.writeText(u).then(()=>!0,()=>!1):Promise.resolve(!1)}function te(u){return encodeURIComponent(u).replace(/%3A/gi,":")}function be(u){if(typeof u!="string")return"";const x=/(?:^|[\s,;])title\s*[:=]\s*(?:"([^"]+)"|'([^']+)'|([^\s,;]+))/i.exec(u);return(x?.[1]||x?.[2]||x?.[3]||"").trim()}return{inject:["slots","locale"],apply(u){u.effect(()=>u.locale.register(Y,{en:re,zh:he}),"live-ui: locale");const x={current:null};u.inject?.(["sidebarRight"],s=>{x.current=s.sidebarRight,s.effect(()=>()=>{x.current===s.sidebarRight&&(x.current=null)},"live-ui: sidebarRight")});let w=null,O=null,N=null,Z=!1;const _=new Set;function ne(){if(typeof v.syncChunk!="function")return null;const s=v.syncChunk("./client.compiler.js"),d=v.syncChunk("./client.sandbox.js"),l=v.syncChunk("./client.renderer.js");return s&&d&&l?{compiler:s,sandbox:d,renderer:l}:null}function ve(){if(w)return Promise.resolve(w);const s=ne();return s?(w=s,Promise.resolve(w)):(!O&&typeof v.async=="function"&&(O=Promise.all([v.async("./client.compiler.js"),v.async("./client.sandbox.js"),v.async("./client.renderer.js")]).then(([d,l,m])=>{if(!Z&&d&&l&&m){w={compiler:d,sandbox:l,renderer:m};for(const f of _)f();_.clear()}return w}).catch(()=>(O=null,null))),O||Promise.resolve(null))}function D(s){return Z||!s?.createSandboxPool?null:(N||(N=s.createSandboxPool()),N)}u.effect(()=>()=>{Z=!0,_.clear(),N&&(N.destroy(),N=null)},"live-ui: dispose sandbox pool");function se(s,d,l,m){const f=x.current;if(!f||typeof f.openResource!="function"||typeof l!="string")return!1;const y=l.trim();if(!y)return!1;const A=y.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(y);let S=y;for(;S.startsWith("./");)S=S.slice(2);const T=A?y:d?`${String(d).replace(/[\\/]+$/,"")}/${S}`:"";if(!T||!s)return!1;const o=T.replace(/\\/g,"/").split("/").map(te),ie=["dsh-resource:","","file","session",te(s),...o].join("/"),k={},c=Number.isInteger(m?.line)?m.line:void 0,U=Number.isInteger(m?.column)?m.column:void 0;return c!=null&&(k.params=U!=null?{line:c,column:U}:{line:c}),f.openResource(ie,Object.keys(k).length?k:void 0),!0}function we(){const[,s]=t.useState(0);if(t.useEffect(()=>{if(w)return;const d=()=>s(l=>l+1);return _.add(d),ve(),()=>{_.delete(d)}},[]),!w){const d=ne();d&&(w=d)}return w}function ye({renderFactorySlot:s,code:d,fallback:l}){const[m,f]=t.useState(!1),y=t.useCallback(()=>f(!0),[]);return m||typeof s!="function"||typeof d!="string"?i("div",{className:"dsh-lui-code-stage"},l):i("div",{className:"dsh-lui-code-stage"},s("code.viewer",{code:d,path:"live-ui.jsx",wrap:!0,partial:!1,onLoadFailure:y},{fallback:l}))}function ge({code:s,meta:d,streaming:l,children:m,sessionId:f,useSessions:y,inputActions:A,renderFactorySlot:S,t:T}){const o=t.useCallback((e,n)=>{if(typeof T=="function"){const r=T(e,n);if(r&&r!==e)return r}const a=re[e]||e;return n?a.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g,(r,h,p)=>{const L=h||p;return n[L]!=null?String(n[L]):""}):a},[T]),k=(typeof y=="function"?y:()=>"")(e=>e.byId?.[f]?.cwd??"")??"",c=we(),U=typeof d=="string"&&fe.test(d),oe=t.useMemo(()=>be(d),[d]),R=t.useRef("");R.current||(R.current=`lui_${++me}`);const B=t.useRef(0),E=t.useRef(null),G=t.useRef(!!l);G.current=!!l;const b=t.useRef(null),H=t.useRef(0),$=t.useRef(null),z=t.useRef(null),xe=t.useRef(0),[F,V]=t.useState("preview"),[ke,J]=t.useState(!1),[Re,ae]=t.useState(!1),[M,le]=t.useState(null),[g,j]=t.useState(()=>({phase:l?"streaming-empty":"booting",tree:null,error:"",title:oe})),C=t.useCallback((e,n)=>{const a=++xe.current;le({id:a,text:e,tone:n||"success"})},[]),K=t.useCallback(e=>{if(!(!e||typeof e!="object")){if(e.kind==="copy"){const n=typeof e.text=="string"?e.text:"";I(n).then(a=>{C(o(a?"copied":"copyFailed"),a?"success":"warning")});return}if(e.kind==="openFile"){const n=typeof e.path=="string"?e.path:"",a=Number.isInteger(e.line)?e.line:Number.isInteger(e.opts?.line)?e.opts.line:void 0,r=Number.isInteger(e.column)?e.column:Number.isInteger(e.opts?.column)?e.opts.column:void 0;if(se(f,k,n,{line:a,column:r}))return;const h=a!=null?`${n}:${a}`:n;I(h).then(()=>{C(o("openFileFallback"),"success")});return}if(e.kind==="fillPrompt"){const n=typeof e.text=="string"?e.text:"";if(!n)return;if(typeof A?.setDraft=="function"){A.setDraft(n),C(o("draftFilled"),"success");return}I(n).then(a=>{C(o(a?"copied":"copyFailed"),a?"success":"warning")})}}},[f,k,A,C,o]),de=t.useRef(K);de.current=K,t.useEffect(()=>()=>{b.current&&clearTimeout(b.current),z.current&&clearTimeout(z.current)},[]),t.useEffect(()=>{if(!c)return;const e=D(c.sandbox);if(!e)return;const n=R.current,a=e.mount(n,r=>{if(!(!r||typeof r!="object")&&!(typeof r.seq=="number"&&r.seq<B.current)){if(r.type==="render"){r.tree!==void 0&&(E.current=r.tree),typeof r.dirty=="boolean"&&J(r.dirty);const h=E.current;if(j(p=>({...p,phase:h!=null?"ready":G.current?"streaming-empty":"ready",tree:h,error:""})),Array.isArray(r.intents))for(const p of r.intents)de.current(p)}else if(r.type==="error"){if(G.current){if(E.current!=null)return;j(h=>({...h,phase:"streaming-empty"}));return}j(h=>({...h,phase:"error",tree:E.current,error:typeof r.error=="string"?r.error:o("renderError")}))}}});return()=>{a(),e.dispose(n)}},[c,o]);const W=t.useCallback((e,n)=>{if(!c)return;const a=D(c.sandbox);if(!a||typeof c.compiler?.compileLiveUi!="function")return;const r=c.compiler.compileLiveUi(typeof e=="string"?e:"",{streaming:n});if(r&&r.ok){r.title&&j(L=>L.title===r.title?L:{...L,title:r.title});const p=++B.current;a.update(R.current,r.code,p);return}if(n){E.current==null&&j(p=>p.phase==="streaming-empty"?p:{...p,phase:"streaming-empty"});return}const h=r?.error?r.line?`L${r.line}: ${r.error}`:r.error:o("renderError");j(p=>({...p,phase:"error",tree:E.current,error:h}))},[c,o]);t.useEffect(()=>{if(!c)return;const e=typeof s=="string"?s:"";if(!l){b.current&&(clearTimeout(b.current),b.current=null),$.current=null,H.current=Date.now(),W(e,!1);return}const n=Date.now(),a=n-H.current;a>=q?(b.current&&(clearTimeout(b.current),b.current=null),$.current=null,H.current=n,W(e,!0)):($.current=e,b.current||(b.current=setTimeout(()=>{b.current=null;const r=$.current;$.current=null,H.current=Date.now(),r!==null&&W(r,G.current)},Math.max(8,q-a))))},[c,s,l,W]);const Ce=t.useCallback((e,n)=>{if(!c||!e)return;const a=D(c.sandbox);a&&(J(!0),a.dispatchEvent(R.current,e,n,++B.current))},[c]),Ne=t.useCallback(()=>{if(!c)return;const e=D(c.sandbox);e&&(J(!1),e.reset(R.current,++B.current))},[c]),Se=t.useCallback(()=>{I(typeof s=="string"?s:"").then(n=>{if(!n){C(o("copyFailed"),"warning");return}ae(!0),z.current&&clearTimeout(z.current),z.current=setTimeout(()=>ae(!1),1400)})},[s,C,o]),Q=g.title||oe||o("title"),ce=c?.renderer?.LiveUiRenderer,ue=P?.SegmentedControl,pe=P?.Toast,Te=!U&&i("header",{className:"dsh-lui-head"},i("div",{className:"dsh-lui-head-left"},i("span",{className:"dsh-lui-dot","data-streaming":l?"1":"0","aria-hidden":"true"}),i("span",{className:"dsh-lui-head-title",title:Q},Q),l&&i("span",{className:"dsh-lui-head-stream"},o("streaming"))),i("div",{className:"dsh-lui-head-actions",...ee},ke&&i("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:Ne},o("reset")),ue?i(ue,{id:`dsh-lui-mode-${R.current}`,value:F,label:Q,options:[{value:"preview",label:o("preview")},{value:"code",label:o("code")}],onChange:V}):i("div",{className:"dsh-lui-mode-bar",role:"radiogroup"},i("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":F==="preview","data-active":F==="preview"?"1":void 0,onClick:()=>V("preview")},o("preview")),i("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":F==="code","data-active":F==="code"?"1":void 0,onClick:()=>V("code")},o("code"))),i("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:Se},Re?`\u2713 ${o("copied")}`:o("copyCode")))),Ee=!l&&g.phase==="error"&&i("div",{className:"dsh-lui-error",role:"alert"},i("div",{className:"dsh-lui-error-msg"},i("strong",null,o("renderError")),g.error?i("span",null,g.error):null),i("button",{type:"button",className:"dsh-lui-chrome-btn",...ee,onClick:()=>V("code")},o("showCode"))),Fe=ce?g.tree!=null?i(ce,{tree:g.tree,onEvent:Ce,onAction:K,openFile:(e,n)=>se(f,k,e,n),cwd:k,t:o}):g.phase==="streaming-empty"||g.phase==="booting"?i("div",{className:"dsh-lui-empty"},o("streaming")):null:i("div",{className:"dsh-lui-empty"},o("streaming"));return i("section",{className:"dsh-lui-root","data-dsh-live-ui-state":g.phase,"data-dsh-live-ui-streaming":l?"1":"0","data-frameless":U?"1":void 0},Te,F==="code"?i(ye,{renderFactorySlot:S,code:s,fallback:m||i("pre",{className:"dsh-lui-raw-pre"},i("code",null,typeof s=="string"?s:""))}):i("div",{className:"dsh-lui-stage"},Ee,Fe),M&&(pe?i(pe,{key:`lui-toast-${M.id}`,text:M.text,tone:M.tone==="warning"?void 0:"success",onDone:()=>le(null)}):i("div",{className:"dsh-lui-toast-fallback",role:"status"},M.text)))}u.slots.inject(X,()=>[u.slots.register({name:X,key:"live-ui",id:"dsh-live-ui",order:-20,locale:Y},ge)])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
.dsh-lui-code-stage:has([data-code-viewer], [data-code-viewer-loading]) {
  display: flex;
  flex-direction: column;
  height: clamp(200px, 44dvh, 460px);
  background: var(--dsw-alias-markdown-code-block);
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
