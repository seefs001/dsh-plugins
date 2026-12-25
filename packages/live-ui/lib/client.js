window.__ModuleLoader__.load({id:"dsh-live-ui",factory(w){const t=w("react");let U=null;try{U=w("@deepseek-ai/dsh-client-ui-primitives")}catch{}const o=t.createElement,X="conversation.chat.markdown.fence",Y="liveUi",ee=60,we=/(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i,re={"data-text-interaction-exclude":""},te={title:"Live UI",streaming:"Streaming\u2026",preview:"Preview",code:"Code",reset:"Reset",copyCode:"Copy source",copied:"Copied",copyFailed:"Copy failed",draftFilled:"Draft filled, review and press Enter to send",openFileFallback:"File path copied",stateResetNotice:"Interactive state was reset, please try again",renderError:"Unable to render Live UI",showCode:"View source",prev:"Previous",next:"Next",stepOf:"Step {current} of {total}",doneOf:"{done} / {total} done",searchPlaceholder:"Filter rows\u2026",noRows:"No matching rows",removed:"Removed",added:"Added",before:"Before",after:"After"},ve={title:"\u5B9E\u65F6\u4EA4\u4E92\u754C\u9762",streaming:"\u6D41\u5F0F\u6784\u5EFA\u4E2D\u2026",preview:"\u9884\u89C8",code:"\u6E90\u7801",reset:"\u91CD\u7F6E",copyCode:"\u590D\u5236\u6E90\u7801",copied:"\u5DF2\u590D\u5236",copyFailed:"\u590D\u5236\u5931\u8D25",draftFilled:"\u5DF2\u586B\u5165\u8F93\u5165\u6846\u8349\u7A3F\uFF0C\u786E\u8BA4\u540E\u6309\u56DE\u8F66\u53D1\u9001",openFileFallback:"\u5DF2\u590D\u5236\u6587\u4EF6\u8DEF\u5F84",stateResetNotice:"\u4EA4\u4E92\u72B6\u6001\u5DF2\u91CD\u7F6E\uFF0C\u8BF7\u91CD\u65B0\u64CD\u4F5C",renderError:"\u65E0\u6CD5\u6E32\u67D3\u4EA4\u4E92\u754C\u9762",showCode:"\u67E5\u770B\u6E90\u7801",prev:"\u4E0A\u4E00\u6B65",next:"\u4E0B\u4E00\u6B65",stepOf:"\u7B2C {current} / {total} \u6B65",doneOf:"\u5DF2\u5B8C\u6210 {done} / {total}",searchPlaceholder:"\u7B5B\u9009\u884C\u2026",noRows:"\u65E0\u5339\u914D\u884C",removed:"\u5DF2\u5220\u9664",added:"\u5DF2\u65B0\u589E",before:"\u4FEE\u6539\u524D",after:"\u4FEE\u6539\u540E"};let ye=0;function ge(){if(typeof globalThis<"u"&&typeof globalThis.crypto?.randomUUID=="function")return globalThis.crypto.randomUUID().replace(/-/g,"").slice(0,24);if(typeof globalThis<"u"&&typeof globalThis.crypto?.getRandomValues=="function"){const u=new Uint8Array(12);return globalThis.crypto.getRandomValues(u),Array.from(u,v=>v.toString(16).padStart(2,"0")).join("")}return`${Date.now().toString(36)}${Math.random().toString(36).slice(2,10)}`}function z(u){return U?.writeClipboard?U.writeClipboard(u):typeof navigator<"u"&&navigator.clipboard?.writeText?navigator.clipboard.writeText(u).then(()=>!0,()=>!1):Promise.resolve(!1)}function ne(u){return encodeURIComponent(u).replace(/%3A/gi,":")}function xe(u){if(typeof u!="string")return"";const v=/(?:^|[\s,;])title\s*[:=]\s*(?:"([^"]+)"|'([^']+)'|([^\s,;]+))/i.exec(u);return(v?.[1]||v?.[2]||v?.[3]||"").trim()}return{inject:["slots","locale"],apply(u){u.effect(()=>u.locale.register(Y,{en:te,zh:ve}),"live-ui: locale");const v={current:null};u.inject?.(["sidebarRight"],s=>{v.current=s.sidebarRight,s.effect(()=>()=>{v.current===s.sidebarRight&&(v.current=null)},"live-ui: sidebarRight")});let y=null,D=null,S=null,Z=!1;const se=ge(),I=new Set;function oe(){if(typeof w.syncChunk!="function")return null;const s=w.syncChunk("./client.compiler.js"),d=w.syncChunk("./client.sandbox.js"),l=w.syncChunk("./client.renderer.js");return s&&d&&l?{compiler:s,sandbox:d,renderer:l}:null}function Re(){if(y)return Promise.resolve(y);const s=oe();return s?(y=s,Promise.resolve(y)):(!D&&typeof w.async=="function"&&(D=Promise.all([w.async("./client.compiler.js"),w.async("./client.sandbox.js"),w.async("./client.renderer.js")]).then(([d,l,m])=>{if(!Z&&d&&l&&m){y={compiler:d,sandbox:l,renderer:m};for(const f of I)f();I.clear()}return y}).catch(()=>(D=null,null))),D||Promise.resolve(null))}function O(s){return Z||!s?.createSandboxPool?null:(S||(S=s.createSandboxPool({clientId:se})),S)}u.effect(()=>()=>{Z=!0,I.clear(),S&&(S.destroy(),S=null)},"live-ui: dispose sandbox pool");function ie(s,d,l,m){const f=v.current;if(!f||typeof f.openResource!="function"||typeof l!="string")return!1;const g=l.trim();if(!g)return!1;const P=g.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(g);let N=g;for(;N.startsWith("./");)N=N.slice(2);const T=P?g:d?`${String(d).replace(/[\\/]+$/,"")}/${N}`:"";if(!T||!s)return!1;const i=T.replace(/\\/g,"/").split("/").map(ne),ae=["dsh-resource:","","file","session",ne(s),...i].join("/"),k={},c=Number.isInteger(m?.line)?m.line:void 0,A=Number.isInteger(m?.column)?m.column:void 0;return c!=null&&(k.params=A!=null?{line:c,column:A}:{line:c}),f.openResource(ae,Object.keys(k).length?k:void 0),!0}function ke(){const[,s]=t.useState(0);if(t.useEffect(()=>{if(y)return;const d=()=>s(l=>l+1);return I.add(d),Re(),()=>{I.delete(d)}},[]),!y){const d=oe();d&&(y=d)}return y}function Ce({renderFactorySlot:s,code:d,fallback:l}){const[m,f]=t.useState(!1),g=t.useCallback(()=>f(!0),[]);return m||typeof s!="function"||typeof d!="string"?o("div",{className:"dsh-lui-code-stage"},l):o("div",{className:"dsh-lui-code-stage"},s("code.viewer",{code:d,path:"live-ui.jsx",wrap:!0,partial:!1,onLoadFailure:g},{fallback:l}))}function Se({code:s,meta:d,streaming:l,children:m,sessionId:f,useSessions:g,inputActions:P,renderFactorySlot:N,t:T}){const i=t.useCallback((e,n)=>{if(typeof T=="function"){const r=T(e,n);if(r&&r!==e)return r}const a=te[e]||e;return n?a.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g,(r,h,p)=>{const L=h||p;return n[L]!=null?String(n[L]):""}):a},[T]),k=(typeof g=="function"?g:()=>"")(e=>e.byId?.[f]?.cwd??"")??"",c=ke(),A=typeof d=="string"&&we.test(d),le=t.useMemo(()=>xe(d),[d]),C=t.useRef("");C.current||(C.current=`lui_${se}_${++ye}`);const B=t.useRef(0),de=t.useRef(0),E=t.useRef(null),V=t.useRef(!!l);V.current=!!l;const b=t.useRef(null),G=t.useRef(0),_=t.useRef(null),$=t.useRef(null),Ne=t.useRef(0),[F,H]=t.useState("preview"),[Te,q]=t.useState(!1),[Ee,ce]=t.useState(!1),[M,ue]=t.useState(null),[x,j]=t.useState(()=>({phase:l?"streaming-empty":"booting",tree:null,error:"",title:le})),R=t.useCallback((e,n)=>{const a=++Ne.current;ue({id:a,text:e,tone:n||"success"})},[]),J=t.useCallback(e=>{if(!(!e||typeof e!="object")){if(e.kind==="copy"){const n=typeof e.text=="string"?e.text:"";z(n).then(a=>{R(i(a?"copied":"copyFailed"),a?"success":"warning")});return}if(e.kind==="openFile"){const n=typeof e.path=="string"?e.path:"",a=Number.isInteger(e.line)?e.line:Number.isInteger(e.opts?.line)?e.opts.line:void 0,r=Number.isInteger(e.column)?e.column:Number.isInteger(e.opts?.column)?e.opts.column:void 0;if(ie(f,k,n,{line:a,column:r}))return;const h=a!=null?`${n}:${a}`:n;z(h).then(()=>{R(i("openFileFallback"),"success")});return}if(e.kind==="fillPrompt"){const n=typeof e.text=="string"?e.text:"";if(!n)return;if(typeof P?.setDraft=="function"){P.setDraft(n),R(i("draftFilled"),"success");return}z(n).then(a=>{R(i(a?"copied":"copyFailed"),a?"success":"warning")})}}},[f,k,P,R,i]),pe=t.useRef(J);pe.current=J;const K=t.useRef(i);K.current=i;const fe=t.useRef(R);fe.current=R,t.useEffect(()=>()=>{b.current&&clearTimeout(b.current),$.current&&clearTimeout($.current)},[]),t.useEffect(()=>{if(!c)return;const e=O(c.sandbox);if(!e)return;const n=C.current,a=e.mount(n,r=>{if(!(!r||typeof r!="object")){if(r.type==="render"){if(typeof r.seq=="number"){if(r.seq<de.current)return;de.current=r.seq}r.tree!==void 0&&(E.current=r.tree),typeof r.dirty=="boolean"&&q(r.dirty);const h=E.current;if(j(p=>({...p,phase:h!=null?"ready":V.current?"streaming-empty":"ready",tree:h,error:""})),r.recovered&&fe.current(K.current("stateResetNotice"),"warning"),Array.isArray(r.intents))for(const p of r.intents)pe.current(p)}else if(r.type==="error"){if(typeof r.seq=="number"&&r.seq<B.current)return;if(V.current){if(E.current!=null)return;j(h=>({...h,phase:"streaming-empty"}));return}j(h=>({...h,phase:"error",tree:E.current,error:typeof r.error=="string"?r.error:K.current("renderError")}))}}});return()=>{a(),e.dispose(n)}},[c]);const W=t.useCallback((e,n)=>{if(!c)return;const a=O(c.sandbox);if(!a||typeof c.compiler?.compileLiveUi!="function")return;const r=c.compiler.compileLiveUi(typeof e=="string"?e:"",{streaming:n});if(r&&r.ok){r.title&&j(L=>L.title===r.title?L:{...L,title:r.title});const p=++B.current;a.update(C.current,r.code,p);return}if(n){E.current==null&&j(p=>p.phase==="streaming-empty"?p:{...p,phase:"streaming-empty"});return}const h=r?.error?r.line?`L${r.line}: ${r.error}`:r.error:i("renderError");j(p=>({...p,phase:"error",tree:E.current,error:h}))},[c,i]);t.useEffect(()=>{if(!c)return;const e=typeof s=="string"?s:"";if(!l){b.current&&(clearTimeout(b.current),b.current=null),_.current=null,G.current=Date.now(),W(e,!1);return}const n=Date.now(),a=n-G.current;a>=ee?(b.current&&(clearTimeout(b.current),b.current=null),_.current=null,G.current=n,W(e,!0)):(_.current=e,b.current||(b.current=setTimeout(()=>{b.current=null;const r=_.current;_.current=null,G.current=Date.now(),r!==null&&W(r,V.current)},Math.max(8,ee-a))))},[c,s,l,W]);const Fe=t.useCallback((e,n)=>{if(!c||!e)return;const a=O(c.sandbox);a&&(q(!0),a.dispatchEvent(C.current,e,n,++B.current))},[c]),je=t.useCallback(()=>{if(!c)return;const e=O(c.sandbox);e&&(q(!1),e.reset(C.current,++B.current))},[c]),Le=t.useCallback(()=>{z(typeof s=="string"?s:"").then(n=>{if(!n){R(i("copyFailed"),"warning");return}ce(!0),$.current&&clearTimeout($.current),$.current=setTimeout(()=>ce(!1),1400)})},[s,R,i]),Q=x.title||le||i("title"),he=c?.renderer?.LiveUiRenderer,me=U?.SegmentedControl,be=U?.Toast,Ue=!A&&o("header",{className:"dsh-lui-head"},o("div",{className:"dsh-lui-head-left"},o("span",{className:"dsh-lui-dot","data-streaming":l?"1":"0","aria-hidden":"true"}),o("span",{className:"dsh-lui-head-title",title:Q},Q),l&&o("span",{className:"dsh-lui-head-stream"},i("streaming"))),o("div",{className:"dsh-lui-head-actions",...re},Te&&o("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:je},i("reset")),me?o(me,{id:`dsh-lui-mode-${C.current}`,value:F,label:Q,options:[{value:"preview",label:i("preview")},{value:"code",label:i("code")}],onChange:H}):o("div",{className:"dsh-lui-mode-bar",role:"radiogroup"},o("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":F==="preview","data-active":F==="preview"?"1":void 0,onClick:()=>H("preview")},i("preview")),o("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":F==="code","data-active":F==="code"?"1":void 0,onClick:()=>H("code")},i("code"))),o("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:Le},Ee?`\u2713 ${i("copied")}`:i("copyCode")))),Ie=!l&&x.phase==="error"&&o("div",{className:"dsh-lui-error",role:"alert"},o("div",{className:"dsh-lui-error-msg"},o("strong",null,i("renderError")),x.error?o("span",null,x.error):null),o("button",{type:"button",className:"dsh-lui-chrome-btn",...re,onClick:()=>H("code")},i("showCode"))),Pe=he?x.tree!=null?o(he,{tree:x.tree,onEvent:Fe,onAction:J,openFile:(e,n)=>ie(f,k,e,n),cwd:k,t:i}):x.phase==="streaming-empty"||x.phase==="booting"?o("div",{className:"dsh-lui-empty"},i("streaming")):null:o("div",{className:"dsh-lui-empty"},i("streaming"));return o("section",{className:"dsh-lui-root","data-dsh-live-ui-state":x.phase,"data-dsh-live-ui-streaming":l?"1":"0","data-frameless":A?"1":void 0},Ue,F==="code"?o(Ce,{renderFactorySlot:N,code:s,fallback:m||o("pre",{className:"dsh-lui-raw-pre"},o("code",null,typeof s=="string"?s:""))}):o("div",{className:"dsh-lui-stage"},Ie,Pe),M&&(be?o(be,{key:`lui-toast-${M.id}`,text:M.text,tone:M.tone==="warning"?void 0:"success",onDone:()=>ue(null)}):o("div",{className:"dsh-lui-toast-fallback",role:"status"},M.text)))}u.slots.inject(X,()=>[u.slots.register({name:X,key:"live-ui",id:"dsh-live-ui",order:-20,locale:Y},Se)])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
