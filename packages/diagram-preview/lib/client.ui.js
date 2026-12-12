window.__ModuleLoader__.load({id:"dsh-diagram-preview",chunk:"client.ui.js",factory(J){const g=J("react");let h=null;try{h=J("@deepseek-ai/dsh-client-ui-primitives")}catch{}const a=g.createElement,te=128*1024,se=6,ie=120,re=new Set(["outline","solid","neutral","quiet","success","info","warning","danger"]),ne=new Set(["ongoing","done","error","warning","idle","pending","interrupted"]),le=new Set(["primary","ghost","outline","toolbar"]),oe=new Set(["info","success","warning","danger"]),de=new Set(["neutral","accent","success","warning","danger"]);function ue(e){let i="",r=0;const s=e.length;let n=!1,c=!1;for(;r<s;){const u=e[r],d=e[r+1];if(n){i+=u,c?c=!1:u==="\\"?c=!0:u==='"'&&(n=!1),r++;continue}if(u==='"'){n=!0,i+=u,r++;continue}if(u==="/"&&d==="/"){for(r+=2;r<s&&e[r]!==`
`;)r++;continue}if(u==="/"&&d==="*"){for(r+=2;r<s&&!(e[r]==="*"&&e[r+1]==="/");)r++;r+=2;continue}i+=u,r++}return i.replace(/,\s*([}\]])/g,"$1")}function _(e){if(typeof e!="string")return null;const i=e.trim();if(!i||i.length>te||!i.startsWith("{")&&!i.startsWith("["))return null;try{const r=JSON.parse(ue(i));if(Array.isArray(r)){const s=r.filter(n=>n&&typeof n=="object"&&typeof n.type=="string");return s.length>0?{nodes:s}:null}if(r&&typeof r=="object"){if(typeof r.type=="string")return{nodes:[r]};const s=Array.isArray(r.items)?r.items:Array.isArray(r.children)?r.children:null;if(s){const n=s.filter(c=>c&&typeof c=="object"&&typeof c.type=="string");return n.length>0?{nodes:n}:null}}}catch{}return null}function R(e){return h?.writeClipboard?h.writeClipboard(e):typeof navigator<"u"&&navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function D(e){const i=String(e??"").trim().toLowerCase();return i==="running"||i==="active"||i==="loading"?"ongoing":i==="ok"||i==="success"||i==="passed"||i==="completed"?"done":i==="fail"||i==="failed"||i==="danger"?"error":i==="warn"?"warning":i==="stopped"?"interrupted":ne.has(i)?i:"idle"}function ce(e){const i=String(e??"").trim().toLowerCase();return i==="accent"||i==="primary"?"info":i==="error"?"danger":i==="warn"?"warning":re.has(i)?i:"neutral"}function U({size:e=13}){return a("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none",stroke:"currentColor",strokeWidth:1.15,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},a("path",{d:"M5.5 4.5 2 8l3.5 3.5"}),a("path",{d:"M10.5 4.5 14 8l-3.5 3.5"}),a("path",{d:"M9 3 7 13"}))}function pe({size:e=14}){return a("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none",stroke:"currentColor",strokeWidth:1.15,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},a("path",{d:"M6 4l4 4-4 4"}))}const he=typeof g.Component=="function"?class extends g.Component{constructor(i){super(i),this.state={failed:!1}}static getDerivedStateFromError(){return{failed:!0}}render(){return this.state.failed?this.props.fallback??null:this.props.children}}:({children:e})=>e;function $(e,i){const r=h?.Tag,s=typeof e=="string"?e:String(e?.label??e?.text??"").trim();if(!s)return null;const n=typeof e=="object"&&e?ce(e.tone):"neutral";return r?a(r,{key:i,tone:n},s):a("span",{key:i,className:"dsh-ui-tag","data-tone":n},s)}function fe({node:e,renderChild:i,ctx:r}){const[s,n]=g.useState(()=>!!(e.open??e.defaultOpen)),c=h?.DisclosureRow,u=h?.StateDot,d=h?.FileTypeIcon,b=h?.PathLabel,y=String(e.title??e.label??"").trim();if(!y)return null;const v=typeof e.summary=="string"?e.summary.trim():typeof e.subtitle=="string"?e.subtitle.trim():"",w=e.status?D(e.status):null,C=typeof e.path=="string"?e.path.trim():"",o=e.children??e.content??e.body,N=o!=null&&o!==""&&(!Array.isArray(o)||o.length>0),T=w&&u?a(u,{state:w,size:w==="ongoing"?14:9}):C&&d?a(d,{path:C,size:15}):h?.IconChevronRightOutlineRegular?a(h.IconChevronRightOutlineRegular,{size:14}):a(pe,{size:14}),A=[];if(e.tag){const k=$(e.tag,"tag");k&&A.push(k)}if(C){const k=Number.isInteger(e.line)?e.line:void 0;A.push(a("button",{key:"path",type:"button",className:"dsh-ui-path-btn",onClick:F=>{F.stopPropagation(),r.openFile(C,{line:k})}},b?a(b,{path:C}):a("span",null,C),k?a("span",{className:"dsh-ui-line"},`:${k}`):null))}const I=A.length>0?a("span",{className:"dsh-ui-acc","data-text-interaction-exclude":""},A):void 0;return c?a(c,{icon:T,title:y,open:N?s:!1,expandable:N,running:w==="ongoing",expandOnRowClick:N,previewChevron:!w&&N,keepContentWhenOpen:!!v,onToggle:()=>{N&&n(k=>!k)},collapsedContent:v?a(g.Fragment,null,a("span",{className:"dsh-ui-sep","aria-hidden":"true"}),a("span",{className:"dsh-ui-disc-sum"},v)):void 0,headerAccessory:I},N&&s?a("div",{className:"dsh-ui-disc-body"},i(o)):null):a("div",{className:"dsh-ui-details"},a("button",{type:"button",className:"dsh-ui-summary","aria-expanded":N?s:void 0,disabled:!N,onClick:()=>{N&&n(k=>!k)}},y,v?a("span",{className:"dsh-ui-muted"},` \xB7 ${v}`):null),N&&s&&a("div",{className:"dsh-ui-disc-body"},i(o)))}function me({node:e,renderChild:i}){const r=g.useId().replace(/[^A-Za-z0-9_-]/g,""),n=(Array.isArray(e.items)?e.items:Array.isArray(e.tabs)?e.tabs:[]).filter(o=>o&&typeof o=="object").map((o,N)=>{const T=String(o.value??o.id??N),A=String(o.label??o.title??T);return{value:T,label:A,id:`du-t-${r}-${N}`,panelId:`du-p-${r}-${N}`,content:o.content??o.children??o.body??o.text??null}}),c=n.some(o=>o.value===String(e.defaultValue??e.value??""))?String(e.defaultValue??e.value):n[0]?.value??"",[u,d]=g.useState(c);if(n.length===0)return null;const b=n.find(o=>o.value===u)??n[0],y=e.type==="segmented"||e.variant==="control",v=h?.SegmentedTabs,w=h?.SegmentedControl,C=y&&w?a(w,{id:`du-seg-${r}`,value:b.value,label:String(e.label??"Tabs"),options:n.map(o=>({value:o.value,label:o.label})),onChange:d}):v?a(v,{items:n.map(o=>({value:o.value,label:o.label,id:o.id,panelId:o.panelId})),value:b.value,label:String(e.label??"Tabs"),onChange:d}):a("div",{className:"dsh-ui-tabs-fallback",role:"tablist"},n.map(o=>a("button",{key:o.value,type:"button",role:"tab",id:o.id,"aria-selected":o.value===b.value,"aria-controls":o.panelId,className:"dsh-ui-tab-btn",onClick:()=>d(o.value)},o.label)));return a("div",{className:"dsh-ui-tabs"},a("div",{className:"dsh-ui-tabs-bar","data-text-interaction-exclude":""},C),b.content!=null&&a("div",{id:b.panelId,role:"tabpanel","aria-labelledby":b.id,className:"dsh-ui-tabs-panel"},i(b.content)))}function ge({node:e}){const i=h?.Pill,r=Array.isArray(e.items)?e.items:[],[s,n]=g.useState(()=>typeof e.defaultValue=="string"?e.defaultValue:"");if(r.length===0)return null;const c=!!e.selectable;return a("div",{className:"dsh-ui-wrap","data-text-interaction-exclude":""},r.map((u,d)=>{const b=u&&typeof u=="object",y=String(b?u.label??u.text??"":u??"");if(!y)return null;const v=b?String(u.value??y):y,w=c?s===v:!!(b&&u.active),C=c?()=>n(v):void 0;return i?a(i,{key:`${v}-${d}`,active:w,onClick:C},y):a("span",{key:`${v}-${d}`,className:"dsh-ui-tag","data-tone":w?"solid":"neutral"},y)}))}function V({item:e,ctx:i}){const r=h?.FileTypeIcon,s=h?.PathLabel,n=typeof e=="string"?e.trim():String(e?.path??"").trim();if(!n)return null;const c=e&&typeof e=="object",u=c&&Number.isInteger(e.line)?e.line:void 0,d=c&&Number.isInteger(e.column)?e.column:void 0,b=c&&(e.destination==="sidebar"||e.destination==="float")?e.destination:void 0,y=c&&typeof e.label=="string"?e.label.trim():"",v=c&&typeof e.summary=="string"?e.summary.trim():"",w=c&&e.tag?$(e.tag,"tag"):null;return a("div",{className:"dsh-ui-file-row","data-text-interaction-exclude":""},a("button",{type:"button",className:"dsh-ui-file-btn",onClick:()=>i.openFile(n,{line:u,column:d,destination:b})},r?a(r,{path:n,size:15,className:"dsh-ui-file-ic"}):null,y?a("span",{className:"dsh-ui-file-lbl"},y):s?a(s,{path:n,className:"dsh-ui-file-path"}):a("span",{className:"dsh-ui-file-path"},n),u?a("span",{className:"dsh-ui-line"},`:${u}${d?`:${d}`:""}`):null),w,v?a("span",{className:"dsh-ui-file-sum"},v):null)}function be({node:e,ctx:i}){const r=h?.ReadBlock,s=Array.isArray(e.lines)?e.lines:typeof e.content=="string"?e.content.split(/\r?\n/):typeof e.code=="string"?e.code.split(/\r?\n/):[];if(s.length===0)return null;const n=Number.isInteger(e.startLine)&&e.startLine>0?e.startLine:1,c=s.map((d,b)=>d&&typeof d=="object"&&typeof d.text=="string"?{number:Number.isInteger(d.number)?d.number:n+b,text:d.text}:{number:n+b,text:String(d??"")}),u=Number.isInteger(e.totalLines)&&e.totalLines>=c.length?e.totalLines:c.length;return r?a(r,{label:typeof e.label=="string"?e.label:typeof e.path=="string"?e.path:void 0,lines:c,totalLines:u,lang:typeof e.lang=="string"?e.lang:typeof e.path=="string"&&h?.languageForPath?h.languageForPath(e.path):void 0,maxLines:Number.isInteger(e.maxLines)?e.maxLines:void 0,labels:i.readLabels}):a("pre",{className:"dsh-ui-pre"},c.map(d=>`${d.number}  ${d.text}`).join(`
`))}function ye({node:e,ctx:i}){const r=h?.Button,s=String(e.label??e.text??"").trim();if(!s)return null;const n=le.has(e.variant)?e.variant:"outline",c=e.size==="md"?"md":"sm",u=e.action&&typeof e.action=="object"?e.action:null,d=()=>i.runAction(u);return r?a(r,{variant:n,size:c,disabled:!u,onClick:d},s):a("button",{type:"button",className:"dsh-ui-btn-fallback",disabled:!u,onClick:d},s)}function ve({node:e,renderChild:i}){const r=h?.HoverCard,s=e.anchor??e.trigger,n=e.content??e.body;if(s==null||n==null)return null;const c=typeof s=="string"?a("span",{className:"dsh-ui-hover-anchor"},s):i(s);return r?a(r,{anchor:c,surface:"theme",content:a("div",{className:"dsh-ui-hover-body"},i(n)),openDelayMs:Number.isFinite(e.delayMs)?e.delayMs:250}):c}function xe({code:e,children:i,openFile:r,t:s}){const n=g.useMemo(()=>_(e),[e]),[c,u]=g.useState(!1),[d,b]=g.useState(!1),[y,v]=g.useState(null),[w,C]=g.useState(null),[o,N]=g.useState(null),T=g.useRef(0);g.useEffect(()=>{if(!d)return;const t=setTimeout(()=>b(!1),1200);return()=>clearTimeout(t)},[d]);const A=g.useCallback((t,x="success")=>{v({id:++T.current,text:String(t??""),tone:x})},[]),I=g.useMemo(()=>({copyValue:s("copyValue"),copyJson:s("copyJson"),copyPath:s("copyPath"),copyPrettyJson:s("copyPrettyJson"),copyCompactJson:s("copyCompactJson"),copied:s("copiedCode"),copyFailed:s("copyFailedSimple"),collapseNode:s("collapseNode"),expandNode:s("expandNode"),copyButtonTitle:t=>t}),[s]),k=g.useMemo(()=>({codeLabel:s("code"),wrapLabel:s("uiWrap"),unwrapLabel:s("uiUnwrap"),window:(t,x)=>`${t}/${x}`,copy:s("copyCode"),copied:s("copiedCode"),collapseAria:s("collapseCode"),expandAria:t=>s("expandCode",{n:t}),collapse:s("collapseCode"),expand:t=>s("expandCode",{n:t})}),[s]),F=g.useMemo(()=>({dialog:s("enlarge"),close:s("close"),zoom:s("zoom"),zoomIn:s("zoomIn"),zoomOut:s("zoomOut"),fit:s("fit")}),[s]),O=g.useCallback((t,x)=>{t&&(typeof r=="function"&&r(t,x)||R(t).then(p=>{p&&A(s("copiedCode"),"success")}))},[r,A,s]),W=g.useCallback(t=>{if(!(!t||typeof t!="object"))if(t.type==="copy"&&typeof t.text=="string")R(t.text).then(x=>{A(s(x?"copiedCode":"copyFailedSimple"),x?"success":"warning")});else if(t.type==="openFile"&&typeof t.path=="string")O(t.path,{line:Number.isInteger(t.line)?t.line:void 0,column:Number.isInteger(t.column)?t.column:void 0,destination:t.destination==="sidebar"||t.destination==="float"?t.destination:void 0});else if(t.type==="inspectJson"&&t.data!=null&&typeof t.data=="object")C({title:String(t.title??s("jsonInspect")),data:t.data});else if(t.type==="previewImage"&&typeof t.src=="string"){const x=t.src.trim();/^(?:data:image\/|https?:\/\/)/i.test(x)&&N({src:x,alt:String(t.alt??"")})}else t.type==="toast"&&typeof t.text=="string"&&A(t.text.slice(0,200),t.tone==="warning"?"warning":"success")},[A,O,s]),j=g.useMemo(()=>({openFile:O,runAction:W,jsonLabels:I,readLabels:k,t:s}),[O,W,I,k,s]);if(!n)return i;let H=0;const B=(t,x,p)=>{if(t==null||x>se||H>=ie)return null;if(typeof t=="string"||typeof t=="number")return a("span",{key:p,className:"dsh-ui-text"},String(t));if(Array.isArray(t))return t.map((f,l)=>B(f,x,`${p}-${l}`));if(typeof t!="object")return null;H+=1;const m=String(t.type??"").trim().toLowerCase(),P=f=>B(f,x+1,`${p}-c`);if(m==="disclosure")return a(fe,{key:p,node:t,renderChild:P,ctx:j});if(m==="disclosures"&&Array.isArray(t.items))return a("div",{key:p,className:"dsh-ui-stack",style:{gap:4}},t.items.map((f,l)=>B({...f,type:"disclosure"},x+1,`${p}-d-${l}`)));if(m==="tabs"||m==="segmented")return a(me,{key:p,node:t,renderChild:P});if(m==="json"&&t.data!=null&&typeof t.data=="object"){const f=h?.JsonTree;if(!f)return a("pre",{key:p,className:"dsh-ui-pre"},JSON.stringify(t.data,null,2));const l=String(t.label??"JSON");return a("div",{key:p,className:"dsh-ui-json","data-text-interaction-exclude":""},a(f,{data:t.data,label:l,expandTopLevel:t.expandTopLevel!==!1,copyable:t.copyable!==!1,collapsedStringLines:Number.isInteger(t.collapsedStringLines)?t.collapsedStringLines:3,labels:I}))}if(m==="file")return a(V,{key:p,item:t,ctx:j});if(m==="files"&&Array.isArray(t.items))return a("div",{key:p,className:"dsh-ui-files"},t.items.map((f,l)=>a(V,{key:`${p}-f-${l}`,item:f,ctx:j})));if(m==="tags"&&Array.isArray(t.items))return a("div",{key:p,className:"dsh-ui-wrap","data-text-interaction-exclude":""},t.items.map((f,l)=>$(f,`${p}-t-${l}`)));if(m==="tag")return $(t,p);if(m==="pills")return a(ge,{key:p,node:t});if(m==="status"){const f=h?.StateDot,l=D(t.state??t.status),S=t.appearance==="step"?"step":"dot",L=String(t.label??t.title??"").trim(),ae=typeof t.detail=="string"?t.detail.trim():"";return a("div",{key:p,className:"dsh-ui-status"},f?a(f,{state:l,appearance:S,size:l==="ongoing"||S==="step"?14:9}):a("span",{className:"dsh-ui-dot","data-state":l,"aria-hidden":"true"}),L?a("span",{className:"dsh-ui-status-lbl"},L):null,t.tag?$(t.tag,`${p}-st`):null,ae?a("span",{className:"dsh-ui-muted"},ae):null)}if(m==="shortcuts"&&Array.isArray(t.keys)){const f=h?.ShortcutKeys,l=t.keys.map(S=>String(S??"")).filter(Boolean);return l.length===0?null:f?a(f,{key:p,keys:l,variant:t.variant==="tooltip"?"tooltip":"plain"}):a("span",{key:p,className:"dsh-ui-keys"},l.map((S,L)=>a("kbd",{key:L},S)))}if(m==="read")return a(be,{key:p,node:t,ctx:j});if(m==="button")return a(ye,{key:p,node:t,ctx:j});if(m==="hover")return a(ve,{key:p,node:t,renderChild:P});if(m==="metrics"&&Array.isArray(t.items)){const f=t.items.filter(l=>l&&typeof l=="object");return f.length===0?null:a("div",{key:p,className:"dsh-ui-metrics"},f.map((l,S)=>{const L=de.has(l.tone)?l.tone:"neutral";return a("div",{key:`${p}-m-${S}`,className:"dsh-ui-metric"},a("span",{className:"dsh-ui-metric-lbl"},String(l.label??"")),a("span",{className:"dsh-ui-metric-val","data-tone":L},String(l.value??"")),l.detail?a("span",{className:"dsh-ui-metric-det"},String(l.detail)):null)}))}if(m==="kv"&&Array.isArray(t.items)){const f=t.items.filter(l=>l&&typeof l=="object");return f.length===0?null:a("dl",{key:p,className:"dsh-ui-kv"},f.map((l,S)=>a("div",{key:`${p}-kv-${S}`,className:"dsh-ui-kv-row"},a("dt",{className:"dsh-ui-kv-k"},String(l.key??l.label??"")),a("dd",{className:`dsh-ui-kv-v${l.mono?" is-mono":""}`},String(l.value??"")))))}if(m==="callout"){const f=oe.has(t.tone)?t.tone:"info",l=typeof t.title=="string"?t.title.trim():"",S=t.children??t.text??t.content;return a("div",{key:p,className:"dsh-ui-callout","data-tone":f},l?a("div",{className:"dsh-ui-callout-title"},l):null,S!=null?a("div",{className:"dsh-ui-callout-body"},P(S)):null)}if(m==="row"||m==="stack"){const f=Array.isArray(t.children)?t.children:Array.isArray(t.items)?t.items:[],l=Number.isFinite(t.gap)?Math.min(24,Math.max(2,t.gap)):8;return a("div",{key:p,className:m==="row"?"dsh-ui-row":"dsh-ui-stack",style:{gap:l,...m==="row"&&t.wrap===!1?{flexWrap:"nowrap"}:{}}},f.map((S,L)=>B(S,x+1,`${p}-${L}`)))}if(m==="text"||m==="markdown"){const f=String(t.text??t.content??"");if(!f)return null;const l=t.tone==="secondary"||t.tone==="tertiary"?t.tone:"primary";return a("p",{key:p,className:"dsh-ui-p","data-tone":l},f)}return null},X=n.nodes.map((t,x)=>B(t,0,`n-${x}`)).filter(Boolean);if(X.length===0)return i;const E=h?.Tooltip,z=h?.Button,K=h?.Modal,G=h?.JsonTree,Y=h?.Toast,Z=h?.ImageLightbox,q=d?h?.IconCheckOutlineRegular:h?.IconCopyOutlineRegular,M=s("code"),Q=z?a(z,{size:"sm",variant:"ghost",className:"dsh-ui-src-btn",icon:a(U,{size:13}),"aria-label":M,title:E?void 0:M,onClick:()=>u(!0)}):a("button",{type:"button",className:"dsh-ui-src-btn","aria-label":M,title:M,onClick:()=>u(!0)},a(U,{size:13})),ee=()=>{R(e).then(t=>{t&&b(!0)})};return c?a("section",{className:"dsh-diagram","aria-label":"dsh-ui"},a("header",{className:"dsh-diagram-header","data-text-interaction-exclude":""},a("div",{className:"dsh-diagram-title-row"},a("span",{className:"dsh-diagram-title"},"dsh-ui")),a("div",{className:"dsh-diagram-actions"},a("div",{className:"dsh-diagram-segment",role:"group","aria-label":s("uiPreview")},a("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!1,onClick:()=>u(!1)},s("uiPreview")),a("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!0,onClick:()=>u(!0)},s("code"))),a("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),z?a(z,{size:"sm",variant:"ghost",className:"dsh-diagram-icon-btn",icon:q?a(q,{size:14}):a("span",{"aria-hidden":"true"},d?"\u2713":"\u29C9"),"aria-label":s(d?"copiedCode":"copyCode"),title:s(d?"copiedCode":"copyCode"),onClick:ee}):a("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s(d?"copiedCode":"copyCode"),title:s(d?"copiedCode":"copyCode"),onClick:ee},d?"\u2713":"\u29C9"))),a("div",{className:"dsh-diagram-code"},i)):a("div",{className:"dsh-ui-root"},a(he,{fallback:i},a("div",{className:"dsh-ui-flow"},X)),a("div",{className:"dsh-ui-float","data-text-interaction-exclude":""},E?a(E,{label:M,side:"top",portal:!0},Q):Q),w&&K&&G&&a(K,{open:!0,title:w.title,closeLabel:s("close"),className:"dsh-diagram-json-modal",contentClassName:"dsh-diagram-json-modal-body",onClose:()=>C(null),footer:z?a(z,{variant:"primary",size:"sm",onClick:()=>C(null)},s("close")):a("button",{type:"button",onClick:()=>C(null)},s("close"))},a(G,{data:w.data,label:w.title,expandTopLevel:!0,copyable:!0,collapsedStringLines:4,labels:I})),o&&Z&&a(Z,{src:o.src,alt:o.alt,labels:F,onClose:()=>N(null)}),y&&Y&&a(Y,{key:`du-toast-${y.id}`,text:y.text,tone:y.tone==="warning"?void 0:"success",onDone:()=>v(null)}))}return{DshUiBlock:xe,parseUiSpec:_}},meta:()=>({stylesheets:{"client.ui.css":{text:()=>`
.dsh-ui-root {
  position: relative;
  min-width: 0;
  margin: 8px 0;
}
.dsh-ui-flow {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-ui-float {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 7;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-base);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l2);
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease;
}
.dsh-ui-root:focus-within > .dsh-ui-float {
  opacity: 1;
  pointer-events: auto;
}
.dsh-ui-src-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.dsh-ui-src-btn:focus-visible,
.dsh-ui-file-btn:focus-visible,
.dsh-ui-path-btn:focus-visible,
.dsh-ui-tab-btn:focus-visible,
.dsh-ui-btn-fallback:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-ui-stack {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.dsh-ui-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  min-width: 0;
}
.dsh-ui-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.dsh-ui-sep {
  flex: none;
  width: 2px;
  height: 2px;
  margin: 0 8px;
  border-radius: 50%;
  background: var(--dsw-alias-label-caption);
}
.dsh-ui-disc-sum {
  font-size: var(--dsh-content-font-size-secondary, 13px);
  color: var(--dsw-alias-label-secondary);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-ui-disc-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 0 4px 22px;
  min-width: 0;
}
.dsh-ui-acc {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}
.dsh-ui-tabs {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-ui-tabs-bar {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow-x: auto;
}
.dsh-ui-tabs-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-ui-tabs-fallback {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsh-ui-tab-btn {
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
.dsh-ui-tab-btn[aria-selected="true"] {
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-ui-json {
  min-width: 0;
  overflow-x: auto;
}
.dsh-ui-files {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-ui-file-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.dsh-ui-file-btn,
.dsh-ui-path-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  height: 24px;
  padding: 0 7px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dsh-ui-file-ic {
  flex: none;
}
.dsh-ui-file-path,
.dsh-ui-file-lbl {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-ui-line {
  flex: none;
  font-family: var(--ds-font-family-code, ui-monospace, monospace);
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-ui-file-sum,
.dsh-ui-muted {
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ui-status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  min-width: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-status-lbl {
  font-weight: 500;
}
.dsh-ui-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dsw-alias-label-tertiary);
}
.dsh-ui-dot[data-state="done"] { background: var(--dsw-alias-state-success-primary); }
.dsh-ui-dot[data-state="warning"] { background: var(--dsw-alias-state-warn-primary); }
.dsh-ui-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }
.dsh-ui-dot[data-state="ongoing"] { background: var(--dsw-alias-state-business-primary); }
.dsh-ui-tag {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
}
.dsh-ui-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
  min-width: 0;
}
.dsh-ui-metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-1);
  min-width: 0;
}
.dsh-ui-metric-lbl {
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-ui-metric-val {
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-metric-val[data-tone="accent"] { color: var(--dsw-alias-state-business-primary); }
.dsh-ui-metric-val[data-tone="success"] { color: var(--dsw-alias-state-success-primary); }
.dsh-ui-metric-val[data-tone="warning"] { color: var(--dsw-alias-state-warn-primary); }
.dsh-ui-metric-val[data-tone="danger"] { color: var(--dsw-alias-state-error-primary); }
.dsh-ui-metric-det {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ui-kv {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  column-gap: 14px;
  row-gap: 4px;
  margin: 0;
  font-size: 13px;
  line-height: 20px;
}
.dsh-ui-kv-row {
  display: contents;
}
.dsh-ui-kv-k {
  color: var(--dsw-alias-label-tertiary);
}
.dsh-ui-kv-v {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-ui-kv-v.is-mono {
  font-family: var(--ds-font-family-code, ui-monospace, monospace);
  font-size: 12px;
}
.dsh-ui-callout {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 12px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  border-left: 2px solid var(--dsw-alias-state-business-primary);
  border-radius: 0 var(--dsw-radius-sm, 8px) var(--dsw-radius-sm, 8px) 0;
  background: var(--dsw-alias-bg-layer-1);
  font-size: 13px;
  line-height: 20px;
}
.dsh-ui-callout[data-tone="success"] { border-left-color: var(--dsw-alias-state-success-primary); }
.dsh-ui-callout[data-tone="warning"] { border-left-color: var(--dsw-alias-state-warn-primary); }
.dsh-ui-callout[data-tone="danger"] { border-left-color: var(--dsw-alias-state-error-primary); }
.dsh-ui-callout-title {
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-callout-body {
  color: var(--dsw-alias-label-secondary);
}
.dsh-ui-p {
  margin: 0;
  font-size: 13.5px;
  line-height: 21px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-p[data-tone="secondary"] { color: var(--dsw-alias-label-secondary); }
.dsh-ui-p[data-tone="tertiary"] { color: var(--dsw-alias-label-tertiary); }
.dsh-ui-text {
  font-size: 13.5px;
  line-height: 21px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-hover-anchor {
  display: inline-flex;
  align-items: center;
  border-bottom: 1px dashed var(--dsw-alias-border-l3);
  cursor: help;
}
.dsh-ui-hover-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 320px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-pre {
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-markdown-code-block);
  font-family: var(--ds-font-family-code, ui-monospace, monospace);
  font-size: 12px;
  overflow-x: auto;
}
.dsh-ui-btn-fallback {
  height: 28px;
  padding: 0 10px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
@media (hover:hover) {
  .dsh-ui-root:hover > .dsh-ui-float {
    opacity: 1;
    pointer-events: auto;
  }
  .dsh-ui-file-btn:hover,
  .dsh-ui-path-btn:hover,
  .dsh-ui-src-btn:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
@media (hover:none) {
  .dsh-ui-float {
    opacity: .72;
    pointer-events: auto;
  }
}
@media (pointer:coarse) {
  .dsh-ui-file-btn,
  .dsh-ui-path-btn,
  .dsh-ui-src-btn {
    min-height: 34px;
    min-width: 34px;
  }
}
@media (prefers-reduced-motion:reduce) {
  .dsh-ui-float {
    transition: none;
  }
}
`}}})});
