window.__ModuleLoader__.load({id:"dsh-live-ui",factory(y){const t=y("react");let N=null;try{N=y("@deepseek-ai/dsh-client-ui-primitives")}catch{}const i=t.createElement,re="conversation.chat.markdown.fence",te="liveUi",ne=60,ye=/(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i,se={"data-text-interaction-exclude":""},ie={title:"Live UI",streaming:"Streaming\u2026",preview:"Preview",code:"Code",reset:"Reset",copyCode:"Copy source",copied:"Copied",copyFailed:"Copy failed",draftFilled:"Draft filled, review and press Enter to send",openFileFallback:"File path copied",stateResetNotice:"Interactive state was reset, please try again",renderError:"Unable to render Live UI",showCode:"View source",prev:"Previous",next:"Next",stepOf:"Step {current} of {total}",doneOf:"{done} / {total} done",searchPlaceholder:"Filter rows\u2026",noRows:"No matching rows",removed:"Removed",added:"Added",before:"Before",after:"After",diffTruncated:"Showing first 250 changed lines ({count} omitted)"},ge={title:"\u5B9E\u65F6\u4EA4\u4E92\u754C\u9762",streaming:"\u6D41\u5F0F\u6784\u5EFA\u4E2D\u2026",preview:"\u9884\u89C8",code:"\u6E90\u7801",reset:"\u91CD\u7F6E",copyCode:"\u590D\u5236\u6E90\u7801",copied:"\u5DF2\u590D\u5236",copyFailed:"\u590D\u5236\u5931\u8D25",draftFilled:"\u5DF2\u586B\u5165\u8F93\u5165\u6846\u8349\u7A3F\uFF0C\u786E\u8BA4\u540E\u6309\u56DE\u8F66\u53D1\u9001",openFileFallback:"\u5DF2\u590D\u5236\u6587\u4EF6\u8DEF\u5F84",stateResetNotice:"\u4EA4\u4E92\u72B6\u6001\u5DF2\u91CD\u7F6E\uFF0C\u8BF7\u91CD\u65B0\u64CD\u4F5C",renderError:"\u65E0\u6CD5\u6E32\u67D3\u4EA4\u4E92\u754C\u9762",showCode:"\u67E5\u770B\u6E90\u7801",prev:"\u4E0A\u4E00\u6B65",next:"\u4E0B\u4E00\u6B65",stepOf:"\u7B2C {current} / {total} \u6B65",doneOf:"\u5DF2\u5B8C\u6210 {done} / {total}",searchPlaceholder:"\u7B5B\u9009\u884C\u2026",noRows:"\u65E0\u5339\u914D\u884C",removed:"\u5DF2\u5220\u9664",added:"\u5DF2\u65B0\u589E",before:"\u4FEE\u6539\u524D",after:"\u4FEE\u6539\u540E",diffTruncated:"\u4EC5\u663E\u793A\u524D 250 \u884C\u53D8\u66F4\uFF08\u5176\u4F59 {count} \u884C\u5DF2\u7701\u7565\uFF09"};let ve=0;function xe(){if(typeof globalThis<"u"&&typeof globalThis.crypto?.randomUUID=="function")return globalThis.crypto.randomUUID().replace(/-/g,"").slice(0,24);if(typeof globalThis<"u"&&typeof globalThis.crypto?.getRandomValues=="function"){const u=new Uint8Array(12);return globalThis.crypto.getRandomValues(u),Array.from(u,g=>g.toString(16).padStart(2,"0")).join("")}return`${Date.now().toString(36)}${Math.random().toString(36).slice(2,10)}`}function B(u){return N?.writeClipboard?N.writeClipboard(u):typeof navigator<"u"&&navigator.clipboard?.writeText?navigator.clipboard.writeText(u).then(()=>!0,()=>!1):Promise.resolve(!1)}function oe(u){return encodeURIComponent(u).replace(/%3A/gi,":")}function Re(u){if(typeof u!="string")return"";const g=/(?:^|[\s,;])title\s*[:=]\s*(?:"([^"]+)"|'([^']+)'|([^\s,;]+))/i.exec(u);return(g?.[1]||g?.[2]||g?.[3]||"").trim()}return{inject:["slots","locale"],apply(u){u.effect(()=>u.locale.register(te,{en:ie,zh:ge}),"live-ui: locale");const g={current:null};u.inject?.(["sidebarRight"],s=>{g.current=s.sidebarRight,s.effect(()=>()=>{g.current===s.sidebarRight&&(g.current=null)},"live-ui: sidebarRight")});let v=null,A=null,E=null,J=!1;const ae=xe(),C=new Set;function le(){if(typeof y.syncChunk!="function")return null;const s=y.syncChunk("./client.compiler.js"),d=y.syncChunk("./client.sandbox.js"),l=y.syncChunk("./client.renderer.js");return s&&d&&l?{compiler:s,sandbox:d,renderer:l}:null}function ke(){if(v)return Promise.resolve(v);const s=le();return s?(v=s,Promise.resolve(v)):(!A&&typeof y.async=="function"&&(A=Promise.all([y.async("./client.compiler.js"),y.async("./client.sandbox.js"),y.async("./client.renderer.js")]).then(([d,l,b])=>{if(!J&&d&&l&&b){v={compiler:d,sandbox:l,renderer:b};const h=[...C];C.clear();for(const p of h)try{p()}catch{}return v}return A=null,C.clear(),null}).catch(()=>(A=null,C.clear(),null))),A||Promise.resolve(null))}function V(s){return J||!s?.createSandboxPool?null:(E||(E=s.createSandboxPool({clientId:ae})),E)}u.effect(()=>()=>{J=!0,C.clear(),E&&(E.destroy(),E=null)},"live-ui: dispose sandbox pool");function de(s,d,l,b){const h=g.current;if(!h||typeof h.openResource!="function"||typeof l!="string")return!1;const p=l.trim();if(!p)return!1;const _=p.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(p)||/^dshfs:\/\/(?:fs|ro|run)(?:\/|$)/u.test(p)||p.startsWith("~/");let F=p;for(;F.startsWith("./");)F=F.slice(2);const j=_?p:d?`${String(d).replace(/[\\/]+$/,"")}/${F}`:"";if(!j||!s)return!1;const o=j.replace(/\\/g,"/").split("/").map(oe),ce=["dsh-resource:","","file","session",oe(s),...o].join("/"),R={},c=Number.isInteger(b?.line)?b.line:void 0,M=Number.isInteger(b?.column)?b.column:void 0;return c!=null&&(R.params=M!=null?{line:c,column:M}:{line:c}),h.openResource(ce,Object.keys(R).length?R:void 0),!0}function Ce(){const[,s]=t.useState(0);if(t.useEffect(()=>{if(v)return;const d=()=>s(l=>l+1);return C.add(d),ke(),()=>{C.delete(d)}},[]),!v){const d=le();d&&(v=d)}return v}function Se({renderFactorySlot:s,code:d,fallback:l}){const[b,h]=t.useState(!1),p=t.useCallback(()=>h(!0),[]);return b||typeof s!="function"||typeof d!="string"?i("div",{className:"dsh-lui-code-stage"},l):i("div",{className:"dsh-lui-code-stage"},s("code.viewer",{code:d,path:"live-ui.jsx",wrap:!0,partial:!1,onLoadFailure:p},{fallback:l}))}function Te({code:s,meta:d,streaming:l,children:b,sessionId:h,useSessions:p,inputActions:_,renderFactorySlot:F,t:j}){const o=t.useCallback((e,n)=>{if(typeof j=="function"){const r=j(e,n);if(r&&r!==e)return r}const a=ie[e]||e;return n?a.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g,(r,m,f)=>{const $=m||f;return n[$]!=null?String(n[$]):""}):a},[j]),R=(typeof p=="function"?p:()=>"")(e=>e.byId?.[h]?.cwd??"")??"",c=Ce(),M=typeof d=="string"&&ye.test(d),ue=t.useMemo(()=>Re(d),[d]),S=t.useRef("");S.current||(S.current=`lui_${ae}_${++ve}`);const W=t.useRef(0),fe=t.useRef(0),L=t.useRef(null),G=t.useRef(!!l);G.current=!!l;const w=t.useRef(null),H=t.useRef(0),z=t.useRef(null),U=t.useRef(null),Ne=t.useRef(0),[I,Z]=t.useState("preview"),[Ee,K]=t.useState(!1),[Fe,pe]=t.useState(!1),[k,Q]=t.useState(null),[x,P]=t.useState(()=>({phase:l?"streaming-empty":"booting",tree:null,error:"",title:ue})),T=t.useCallback((e,n)=>{const a=++Ne.current;Q({id:a,text:e,tone:n||"success"})},[]),X=t.useCallback(e=>{if(!(!e||typeof e!="object")){if(e.kind==="copy"){const n=typeof e.text=="string"?e.text:"";B(n).then(a=>{T(o(a?"copied":"copyFailed"),a?"success":"warning")});return}if(e.kind==="openFile"){const n=typeof e.path=="string"?e.path:"",a=Number.isInteger(e.line)?e.line:Number.isInteger(e.opts?.line)?e.opts.line:void 0,r=Number.isInteger(e.column)?e.column:Number.isInteger(e.opts?.column)?e.opts.column:void 0;if(de(h,R,n,{line:a,column:r}))return;const m=a!=null?`${n}:${a}`:n;B(m).then(f=>{T(o(f?"openFileFallback":"copyFailed"),f?"success":"warning")});return}if(e.kind==="fillPrompt"){const n=typeof e.text=="string"?e.text:"";if(!n)return;if(typeof _?.setDraft=="function"){_.setDraft(n),T(o("draftFilled"),"success");return}B(n).then(a=>{T(o(a?"copied":"copyFailed"),a?"success":"warning")})}}},[h,R,_,T,o]),he=t.useRef(X);he.current=X;const D=t.useRef(o);D.current=o;const Y=t.useRef(T);Y.current=T;const O=t.useRef(!0);t.useEffect(()=>(O.current=!0,()=>{O.current=!1,w.current&&clearTimeout(w.current),U.current&&clearTimeout(U.current)}),[]),t.useEffect(()=>{if(!k||N?.Toast)return;const e=setTimeout(()=>{O.current&&Q(n=>n&&n.id===k.id?null:n)},2600);return()=>clearTimeout(e)},[k]),t.useEffect(()=>{if(!c)return;const e=V(c.sandbox);if(!e)return;const n=S.current,a=e.mount(n,r=>{if(!(!r||typeof r!="object")){if(r.type==="render"){if(typeof r.seq=="number"){if(r.seq<fe.current)return;fe.current=r.seq}r.tree!==void 0&&(L.current=r.tree),typeof r.dirty=="boolean"&&K(r.dirty);const m=L.current;if(P(f=>({...f,phase:m!=null?"ready":G.current?"streaming-empty":"ready",tree:m,error:""})),r.recovered&&Y.current(D.current("stateResetNotice"),"warning"),Array.isArray(r.intents))for(const f of r.intents)he.current(f)}else if(r.type==="error"){if(typeof r.seq=="number"&&r.seq<W.current)return;if(G.current){if(L.current!=null)return;P(m=>({...m,phase:"streaming-empty"}));return}P(m=>({...m,phase:"error",tree:L.current,error:typeof r.error=="string"?r.error:D.current("renderError")}))}}});return()=>{a(),e.dispose(n)}},[c]);const q=t.useRef(null);q.current=(e,n)=>{if(!c)return;const a=V(c.sandbox);if(!a||typeof c.compiler?.compileLiveUi!="function")return;const r=c.compiler.compileLiveUi(typeof e=="string"?e:"",{streaming:n});if(r&&r.ok){r.title&&P($=>$.title===r.title?$:{...$,title:r.title});const f=++W.current;a.update(S.current,r.code,f,{repaired:!!r.repaired});return}if(n){L.current==null&&P(f=>f.phase==="streaming-empty"?f:{...f,phase:"streaming-empty"});return}const m=r?.error?r.line?`L${r.line}: ${r.error}`:r.error:D.current("renderError");P(f=>({...f,phase:"error",tree:L.current,error:m}))},t.useEffect(()=>{if(!c)return;const e=typeof s=="string"?s:"";if(!l){w.current&&(clearTimeout(w.current),w.current=null),z.current=null,H.current=Date.now(),q.current?.(e,!1);return}const n=Date.now(),a=n-H.current;a>=ne?(w.current&&(clearTimeout(w.current),w.current=null),z.current=null,H.current=n,q.current?.(e,!0)):(z.current=e,w.current||(w.current=setTimeout(()=>{w.current=null;const r=z.current;z.current=null,H.current=Date.now(),r!==null&&q.current?.(r,G.current)},Math.max(8,ne-a))))},[c,s,l]);const je=t.useCallback((e,n)=>{if(!c||!e)return;const a=V(c.sandbox);a&&(K(!0),a.dispatchEvent(S.current,e,n,++W.current))},[c]),Le=t.useCallback(()=>{if(!c)return;const e=V(c.sandbox);e&&(K(!1),e.reset(S.current,++W.current))},[c]),Ue=t.useCallback(()=>{B(typeof s=="string"?s:"").then(n=>{if(O.current){if(!n){Y.current(D.current("copyFailed"),"warning");return}pe(!0),U.current&&clearTimeout(U.current),U.current=setTimeout(()=>{U.current=null,O.current&&pe(!1)},1400)}})},[s]),ee=x.title||ue||o("title"),me=c?.renderer?.LiveUiRenderer,be=N?.SegmentedControl,we=N?.Toast,Ie=!M&&i("header",{className:"dsh-lui-head"},i("div",{className:"dsh-lui-head-left"},i("span",{className:"dsh-lui-dot","data-streaming":l?"1":"0","aria-hidden":"true"}),i("span",{className:"dsh-lui-head-title",title:ee},ee),l&&i("span",{className:"dsh-lui-head-stream"},o("streaming"))),i("div",{className:"dsh-lui-head-actions",...se},Ee&&i("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:Le},o("reset")),be?i(be,{id:`dsh-lui-mode-${S.current}`,value:I,label:ee,options:[{value:"preview",label:o("preview")},{value:"code",label:o("code")}],onChange:Z}):i("div",{className:"dsh-lui-mode-bar",role:"radiogroup"},i("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":I==="preview","data-active":I==="preview"?"1":void 0,onClick:()=>Z("preview")},o("preview")),i("button",{type:"button",role:"radio",className:"dsh-lui-mode-btn","aria-checked":I==="code","data-active":I==="code"?"1":void 0,onClick:()=>Z("code")},o("code"))),i("button",{type:"button",className:"dsh-lui-chrome-btn",onClick:Ue},Fe?`\u2713 ${o("copied")}`:o("copyCode")))),Pe=!l&&x.phase==="error"&&i("div",{className:"dsh-lui-error",role:"alert"},i("div",{className:"dsh-lui-error-msg"},i("strong",null,o("renderError")),x.error?i("span",null,x.error):null),i("button",{type:"button",className:"dsh-lui-chrome-btn",...se,onClick:()=>Z("code")},o("showCode"))),$e=me?x.tree!=null?i(me,{tree:x.tree,onEvent:je,onAction:X,openFile:(e,n)=>de(h,R,e,n),cwd:R,t:o}):x.phase==="streaming-empty"||x.phase==="booting"?i("div",{className:"dsh-lui-empty"},o("streaming")):null:i("div",{className:"dsh-lui-empty"},o("streaming"));return i("section",{className:"dsh-lui-root","data-dsh-live-ui-state":x.phase,"data-dsh-live-ui-streaming":l?"1":"0","data-frameless":M?"1":void 0},Ie,I==="code"?i(Se,{renderFactorySlot:F,code:s,fallback:b||i("pre",{className:"dsh-lui-raw-pre"},i("code",null,typeof s=="string"?s:""))}):i("div",{className:"dsh-lui-stage"},Pe,$e),k&&(we?i(we,{key:`lui-toast-${k.id}`,text:k.text,tone:k.tone==="warning"?void 0:"success",onDone:()=>Q(null)}):i("div",{className:"dsh-lui-toast-fallback",role:"status"},k.text)))}u.slots.inject(re,()=>[u.slots.register({name:re,key:"live-ui",id:"dsh-live-ui",order:-20,locale:te},Te)])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
