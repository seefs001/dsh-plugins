window.__ModuleLoader__.load({id:"dsh-diagram-preview",chunk:"client.ui.js",factory(J){const b=J("react");let h=null;try{h=J("@deepseek-ai/dsh-client-ui-primitives")}catch{}const a=b.createElement,te=128*1024,se=6,ie=120,re=new Set(["outline","solid","neutral","quiet","success","info","warning","danger"]),ne=new Set(["ongoing","done","error","warning","idle","pending","interrupted"]),le=new Set(["primary","ghost","outline","toolbar"]),oe=new Set(["info","success","warning","danger"]),de=new Set(["neutral","accent","success","warning","danger"]);function ue(e){let i="",r=0;const l=e.length;let s=!1,d=!1;for(;r<l;){const c=e[r],u=e[r+1];if(s){i+=c,d?d=!1:c==="\\"?d=!0:c==='"'&&(s=!1),r++;continue}if(c==='"'){s=!0,i+=c,r++;continue}if(c==="/"&&u==="/"){for(r+=2;r<l&&e[r]!==`
`;)r++;continue}if(c==="/"&&u==="*"){for(r+=2;r<l&&!(e[r]==="*"&&e[r+1]==="/");)r++;r+=2;continue}i+=c,r++}return i.replace(/,\s*([}\]])/g,"$1")}function _(e){if(typeof e!="string")return null;const i=e.trim();if(!i||i.length>te||!i.startsWith("{")&&!i.startsWith("["))return null;try{const r=JSON.parse(ue(i));if(Array.isArray(r)){const l=r.filter(s=>s&&typeof s=="object"&&typeof s.type=="string");return l.length>0?{nodes:l}:null}if(r&&typeof r=="object"){if(typeof r.type=="string")return{nodes:[r]};const l=Array.isArray(r.items)?r.items:Array.isArray(r.children)?r.children:null;if(l){const s=l.filter(d=>d&&typeof d=="object"&&typeof d.type=="string");return s.length>0?{nodes:s}:null}}}catch{}return null}function F(e){return h?.writeClipboard?h.writeClipboard(e):typeof navigator<"u"&&navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function D(e){const i=String(e??"").trim().toLowerCase();return i==="running"||i==="active"||i==="loading"?"ongoing":i==="ok"||i==="success"||i==="passed"||i==="completed"?"done":i==="fail"||i==="failed"||i==="danger"?"error":i==="warn"?"warning":i==="stopped"?"interrupted":ne.has(i)?i:"idle"}function ce(e){const i=String(e??"").trim().toLowerCase();return i==="accent"||i==="primary"?"info":i==="error"?"danger":i==="warn"?"warning":re.has(i)?i:"neutral"}function U({size:e=13}){return a("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none",stroke:"currentColor",strokeWidth:1.15,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},a("path",{d:"M5.5 4.5 2 8l3.5 3.5"}),a("path",{d:"M10.5 4.5 14 8l-3.5 3.5"}),a("path",{d:"M9 3 7 13"}))}function pe({size:e=14}){return a("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none",stroke:"currentColor",strokeWidth:1.15,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},a("path",{d:"M6 4l4 4-4 4"}))}const he=typeof b.Component=="function"?class extends b.Component{constructor(i){super(i),this.state={failed:!1}}static getDerivedStateFromError(){return{failed:!0}}render(){return this.state.failed?this.props.fallback??null:this.props.children}}:({children:e})=>e;function $(e,i){const r=h?.Tag,l=typeof e=="string"?e:String(e?.label??e?.text??"").trim();if(!l)return null;const s=typeof e=="object"&&e?ce(e.tone):"neutral";return r?a(r,{key:i,tone:s},l):a("span",{key:i,className:"dsh-ui-tag","data-tone":s},l)}function fe({node:e,renderChild:i,ctx:r}){const[l,s]=b.useState(()=>!!(e.open??e.defaultOpen)),d=h?.DisclosureRow,c=h?.StateDot,u=h?.FileTypeIcon,m=h?.PathLabel,v=String(e.title??e.label??"").trim();if(!v)return null;const y=typeof e.summary=="string"?e.summary.trim():typeof e.subtitle=="string"?e.subtitle.trim():"",S=e.status?D(e.status):null,x=typeof e.path=="string"?e.path.trim():"",n=e.children??e.content??e.body,N=n!=null&&n!==""&&(!Array.isArray(n)||n.length>0),T=S&&c?a(c,{state:S,size:S==="ongoing"?14:9}):x&&u?a(u,{path:x,size:15}):h?.IconChevronRightOutlineRegular?a(h.IconChevronRightOutlineRegular,{size:14}):a(pe,{size:14}),A=[];if(e.tag){const C=$(e.tag,"tag");C&&A.push(C)}if(x){const C=Number.isInteger(e.line)?e.line:void 0;A.push(a("button",{key:"path",type:"button",className:"dsh-ui-path-btn",onClick:O=>{O.stopPropagation(),r.openFile(x,{line:C})}},m?a(m,{path:x}):a("span",null,x),C?a("span",{className:"dsh-ui-line"},`:${C}`):null))}const z=A.length>0?a("span",{className:"dsh-ui-acc","data-text-interaction-exclude":""},A):void 0;return d?a(d,{icon:T,title:v,open:N?l:!1,expandable:N,running:S==="ongoing",expandOnRowClick:N,previewChevron:!S&&N,keepContentWhenOpen:!!y,onToggle:()=>{N&&s(C=>!C)},collapsedContent:y?a(b.Fragment,null,a("span",{className:"dsh-ui-sep","aria-hidden":"true"}),a("span",{className:"dsh-ui-disc-sum",title:y},y)):void 0,headerAccessory:z},N&&l?a("div",{className:"dsh-ui-disc-body"},i(n)):null):a("div",{className:"dsh-ui-details"},a("button",{type:"button",className:"dsh-ui-summary","aria-expanded":N?l:void 0,disabled:!N,onClick:()=>{N&&s(C=>!C)}},v,y?a("span",{className:"dsh-ui-muted"},` \xB7 ${y}`):null),N&&l&&a("div",{className:"dsh-ui-disc-body"},i(n)))}function me({node:e,renderChild:i}){const r=b.useId().replace(/[^A-Za-z0-9_-]/g,""),s=(Array.isArray(e.items)?e.items:Array.isArray(e.tabs)?e.tabs:[]).filter(n=>n&&typeof n=="object").map((n,N)=>{const T=String(n.value??n.id??N),A=String(n.label??n.title??T);return{value:T,label:A,id:`du-t-${r}-${N}`,panelId:`du-p-${r}-${N}`,content:n.content??n.children??n.body??n.text??null}}),d=s.some(n=>n.value===String(e.defaultValue??e.value??""))?String(e.defaultValue??e.value):s[0]?.value??"",[c,u]=b.useState(d);if(s.length===0)return null;const m=s.find(n=>n.value===c)??s[0],v=e.type==="segmented"||e.variant==="control",y=h?.SegmentedTabs,S=h?.SegmentedControl,x=v&&S?a(S,{id:`du-seg-${r}`,value:m.value,label:String(e.label??"Tabs"),options:s.map(n=>({value:n.value,label:n.label})),onChange:u}):y?a(y,{items:s.map(n=>({value:n.value,label:n.label,id:n.id,panelId:n.panelId})),value:m.value,label:String(e.label??"Tabs"),onChange:u}):a("div",{className:"dsh-ui-tabs-fallback",role:"tablist"},s.map(n=>a("button",{key:n.value,type:"button",role:"tab",id:n.id,"aria-selected":n.value===m.value,"aria-controls":n.panelId,className:"dsh-ui-tab-btn",onClick:()=>u(n.value)},n.label)));return a("div",{className:"dsh-ui-tabs"},a("div",{className:"dsh-ui-tabs-bar","data-text-interaction-exclude":""},x),m.content!=null&&a("div",{id:m.panelId,role:"tabpanel","aria-labelledby":m.id,className:"dsh-ui-tabs-panel"},i(m.content)))}function ge({node:e}){const i=h?.Pill,r=Array.isArray(e.items)?e.items:[],[l,s]=b.useState(()=>typeof e.defaultValue=="string"?e.defaultValue:"");if(r.length===0)return null;const d=!!e.selectable;return a("div",{className:"dsh-ui-wrap","data-text-interaction-exclude":""},r.map((c,u)=>{const m=c&&typeof c=="object",v=String(m?c.label??c.text??"":c??"");if(!v)return null;const y=m?String(c.value??v):v,S=d?l===y:!!(m&&c.active),x=d?()=>s(y):void 0;return i?a(i,{key:`${y}-${u}`,active:S,onClick:x},v):a("span",{key:`${y}-${u}`,className:"dsh-ui-tag","data-tone":S?"solid":"neutral"},v)}))}function be(e,i){const r=e.replace(/\\/g,"/"),l=i&&String(i).replace(/\\/g,"/").replace(/\/+$/,"")+"/";return l&&r.startsWith(l)?r.slice(l.length)||".":e}function V({item:e,ctx:i}){const r=h?.FileTypeIcon,l=h?.PathLabel,s=typeof e=="string"?e.trim():String(e?.path??"").trim();if(!s)return null;const d=e&&typeof e=="object",c=d&&Number.isInteger(e.line)?e.line:void 0,u=d&&Number.isInteger(e.column)?e.column:void 0,m=d&&(e.destination==="sidebar"||e.destination==="float")?e.destination:void 0,v=d&&typeof e.label=="string"?e.label.trim():"",y=d&&typeof e.summary=="string"?e.summary.trim():"",S=d&&e.tag?$(e.tag,"tag"):null,x=be(s,i.cwd),n=c==null?"":":"+c+(u==null?"":":"+u);return a("div",{className:"dsh-ui-file-row","data-text-interaction-exclude":""},a("button",{type:"button",className:"dsh-ui-file-btn",title:s+n,onClick:()=>i.openFile(s,{line:c,column:u,destination:m})},r?a(r,{path:s,size:15,className:"dsh-ui-file-ic"}):null,v&&v!==x?a("span",{className:"dsh-ui-file-lbl",title:v},v):null,!v&&l?a(l,{path:x,className:"dsh-ui-file-path"}):a("span",{className:"dsh-ui-file-path"},x),n?a("span",{className:"dsh-ui-line"},n):null),S,y?a("span",{className:"dsh-ui-file-sum"},y):null)}function ye({node:e,ctx:i}){const r=h?.ReadBlock,l=Array.isArray(e.lines)?e.lines:typeof e.content=="string"?e.content.split(/\r?\n/):typeof e.code=="string"?e.code.split(/\r?\n/):[];if(l.length===0)return null;const s=Number.isInteger(e.startLine)&&e.startLine>0?e.startLine:1,d=l.map((u,m)=>u&&typeof u=="object"&&typeof u.text=="string"?{number:Number.isInteger(u.number)?u.number:s+m,text:u.text}:{number:s+m,text:String(u??"")}),c=Number.isInteger(e.totalLines)&&e.totalLines>=d.length?e.totalLines:d.length;return r?a(r,{label:typeof e.label=="string"?e.label:typeof e.path=="string"?e.path:void 0,lines:d,totalLines:c,lang:typeof e.lang=="string"?e.lang:typeof e.path=="string"&&h?.languageForPath?h.languageForPath(e.path):void 0,maxLines:Number.isInteger(e.maxLines)?e.maxLines:void 0,labels:i.readLabels}):a("pre",{className:"dsh-ui-pre"},d.map(u=>`${u.number}  ${u.text}`).join(`
`))}function ve({node:e,ctx:i}){const r=h?.Button,l=String(e.label??e.text??"").trim();if(!l)return null;const s=le.has(e.variant)?e.variant:"outline",d=e.size==="md"?"md":"sm",c=e.action&&typeof e.action=="object"?e.action:null,u=()=>i.runAction(c);return r?a(r,{variant:s,size:d,disabled:!c,onClick:u},l):a("button",{type:"button",className:"dsh-ui-btn-fallback",disabled:!c,onClick:u},l)}function xe({node:e,renderChild:i}){const r=h?.HoverCard,l=e.anchor??e.trigger,s=e.content??e.body;if(l==null||s==null)return null;const d=typeof l=="string"?a("span",{className:"dsh-ui-hover-anchor"},l):i(l);return r?a(r,{anchor:d,surface:"theme",content:a("div",{className:"dsh-ui-hover-body"},i(s)),openDelayMs:Number.isFinite(e.delayMs)?e.delayMs:250}):d}function we({code:e,children:i,cwd:r,openFile:l,t:s}){const d=b.useMemo(()=>_(e),[e]),[c,u]=b.useState(!1),[m,v]=b.useState(!1),[y,S]=b.useState(null),[x,n]=b.useState(null),[N,T]=b.useState(null),A=b.useRef(0);b.useEffect(()=>{if(!m)return;const t=setTimeout(()=>v(!1),1200);return()=>clearTimeout(t)},[m]);const z=b.useCallback((t,w="success")=>{S({id:++A.current,text:String(t??""),tone:w})},[]),C=b.useMemo(()=>({copyValue:s("copyValue"),copyJson:s("copyJson"),copyPath:s("copyPath"),copyPrettyJson:s("copyPrettyJson"),copyCompactJson:s("copyCompactJson"),copied:s("copiedCode"),copyFailed:s("copyFailedSimple"),collapseNode:s("collapseNode"),expandNode:s("expandNode"),copyButtonTitle:t=>t}),[s]),O=b.useMemo(()=>({codeLabel:s("code"),wrapLabel:s("uiWrap"),unwrapLabel:s("uiUnwrap"),window:(t,w)=>`${t}/${w}`,copy:s("copyCode"),copied:s("copiedCode"),collapseAria:s("collapseCode"),expandAria:t=>s("expandCode",{n:t}),collapse:s("collapseCode"),expand:t=>s("expandCode",{n:t})}),[s]),Ne=b.useMemo(()=>({dialog:s("enlarge"),close:s("close"),zoom:s("zoom"),zoomIn:s("zoomIn"),zoomOut:s("zoomOut"),fit:s("fit")}),[s]),P=b.useCallback((t,w)=>{t&&(typeof l=="function"&&l(t,w)||F(t).then(p=>{p&&z(s("copiedCode"),"success")}))},[l,z,s]),W=b.useCallback(t=>{if(!(!t||typeof t!="object"))if(t.type==="copy"&&typeof t.text=="string")F(t.text).then(w=>{z(s(w?"copiedCode":"copyFailedSimple"),w?"success":"warning")});else if(t.type==="openFile"&&typeof t.path=="string")P(t.path,{line:Number.isInteger(t.line)?t.line:void 0,column:Number.isInteger(t.column)?t.column:void 0,destination:t.destination==="sidebar"||t.destination==="float"?t.destination:void 0});else if(t.type==="inspectJson"&&t.data!=null&&typeof t.data=="object")n({title:String(t.title??s("jsonInspect")),data:t.data});else if(t.type==="previewImage"&&typeof t.src=="string"){const w=t.src.trim();/^(?:data:image\/|https?:\/\/)/i.test(w)&&T({src:w,alt:String(t.alt??"")})}else t.type==="toast"&&typeof t.text=="string"&&z(t.text.slice(0,200),t.tone==="warning"?"warning":"success")},[z,P,s]),j=b.useMemo(()=>({cwd:r,openFile:P,runAction:W,jsonLabels:C,readLabels:O,t:s}),[r,P,W,C,O,s]);if(!d)return i;let H=0;const B=(t,w,p)=>{if(t==null||w>se||H>=ie)return null;if(typeof t=="string"||typeof t=="number")return a("span",{key:p,className:"dsh-ui-text"},String(t));if(Array.isArray(t))return t.map((f,o)=>B(f,w,`${p}-${o}`));if(typeof t!="object")return null;H+=1;const g=String(t.type??"").trim().toLowerCase(),R=f=>B(f,w+1,`${p}-c`);if(g==="disclosure")return a(fe,{key:p,node:t,renderChild:R,ctx:j});if(g==="disclosures"&&Array.isArray(t.items))return a("div",{key:p,className:"dsh-ui-stack",style:{gap:4}},t.items.map((f,o)=>B({...f,type:"disclosure"},w+1,`${p}-d-${o}`)));if(g==="tabs"||g==="segmented")return a(me,{key:p,node:t,renderChild:R});if(g==="json"&&t.data!=null&&typeof t.data=="object"){const f=h?.JsonTree;if(!f)return a("pre",{key:p,className:"dsh-ui-pre"},JSON.stringify(t.data,null,2));const o=String(t.label??"JSON");return a("div",{key:p,className:"dsh-ui-json","data-text-interaction-exclude":""},a(f,{data:t.data,label:o,expandTopLevel:t.expandTopLevel!==!1,copyable:t.copyable!==!1,collapsedStringLines:Number.isInteger(t.collapsedStringLines)?t.collapsedStringLines:3,labels:C}))}if(g==="file")return a(V,{key:p,item:t,ctx:j});if(g==="files"&&Array.isArray(t.items))return a("div",{key:p,className:"dsh-ui-files"},t.items.map((f,o)=>a(V,{key:`${p}-f-${o}`,item:f,ctx:j})));if(g==="tags"&&Array.isArray(t.items))return a("div",{key:p,className:"dsh-ui-wrap","data-text-interaction-exclude":""},t.items.map((f,o)=>$(f,`${p}-t-${o}`)));if(g==="tag")return $(t,p);if(g==="pills")return a(ge,{key:p,node:t});if(g==="status"){const f=h?.StateDot,o=D(t.state??t.status),k=t.appearance==="step"?"step":"dot",L=String(t.label??t.title??"").trim(),ae=typeof t.detail=="string"?t.detail.trim():"";return a("div",{key:p,className:"dsh-ui-status"},f?a(f,{state:o,appearance:k,size:o==="ongoing"||k==="step"?14:9}):a("span",{className:"dsh-ui-dot","data-state":o,"aria-hidden":"true"}),L?a("span",{className:"dsh-ui-status-lbl"},L):null,t.tag?$(t.tag,`${p}-st`):null,ae?a("span",{className:"dsh-ui-muted"},ae):null)}if(g==="shortcuts"&&Array.isArray(t.keys)){const f=h?.ShortcutKeys,o=t.keys.map(k=>String(k??"")).filter(Boolean);return o.length===0?null:f?a(f,{key:p,keys:o,variant:t.variant==="tooltip"?"tooltip":"plain"}):a("span",{key:p,className:"dsh-ui-keys"},o.map((k,L)=>a("kbd",{key:L},k)))}if(g==="read")return a(ye,{key:p,node:t,ctx:j});if(g==="button")return a(ve,{key:p,node:t,ctx:j});if(g==="hover")return a(xe,{key:p,node:t,renderChild:R});if(g==="metrics"&&Array.isArray(t.items)){const f=t.items.filter(o=>o&&typeof o=="object");return f.length===0?null:a("div",{key:p,className:"dsh-ui-metrics"},f.map((o,k)=>{const L=de.has(o.tone)?o.tone:"neutral";return a("div",{key:`${p}-m-${k}`,className:"dsh-ui-metric"},a("span",{className:"dsh-ui-metric-lbl"},String(o.label??"")),a("span",{className:"dsh-ui-metric-val","data-tone":L},String(o.value??"")),o.detail?a("span",{className:"dsh-ui-metric-det"},String(o.detail)):null)}))}if(g==="kv"&&Array.isArray(t.items)){const f=t.items.filter(o=>o&&typeof o=="object");return f.length===0?null:a("dl",{key:p,className:"dsh-ui-kv"},f.map((o,k)=>a("div",{key:`${p}-kv-${k}`,className:"dsh-ui-kv-row"},a("dt",{className:"dsh-ui-kv-k"},String(o.key??o.label??"")),a("dd",{className:`dsh-ui-kv-v${o.mono?" is-mono":""}`},String(o.value??"")))))}if(g==="callout"){const f=oe.has(t.tone)?t.tone:"info",o=typeof t.title=="string"?t.title.trim():"",k=t.children??t.text??t.content;return a("div",{key:p,className:"dsh-ui-callout","data-tone":f},o?a("div",{className:"dsh-ui-callout-title"},o):null,k!=null?a("div",{className:"dsh-ui-callout-body"},R(k)):null)}if(g==="row"||g==="stack"){const f=Array.isArray(t.children)?t.children:Array.isArray(t.items)?t.items:[],o=Number.isFinite(t.gap)?Math.min(24,Math.max(2,t.gap)):8;return a("div",{key:p,className:g==="row"?"dsh-ui-row":"dsh-ui-stack",style:{gap:o,...g==="row"&&t.wrap===!1?{flexWrap:"nowrap"}:{}}},f.map((k,L)=>B(k,w+1,`${p}-${L}`)))}if(g==="text"||g==="markdown"){const f=String(t.text??t.content??"");if(!f)return null;const o=t.tone==="secondary"||t.tone==="tertiary"?t.tone:"primary";return a("p",{key:p,className:"dsh-ui-p","data-tone":o},f)}return null},X=d.nodes.map((t,w)=>B(t,0,`n-${w}`)).filter(Boolean);if(X.length===0)return i;const E=h?.Tooltip,I=h?.Button,K=h?.Modal,G=h?.JsonTree,Y=h?.Toast,Z=h?.ImageLightbox,q=m?h?.IconCheckOutlineRegular:h?.IconCopyOutlineRegular,M=s("code"),Q=I?a(I,{size:"sm",variant:"ghost",className:"dsh-ui-src-btn",icon:a(U,{size:13}),"aria-label":M,title:E?void 0:M,onClick:()=>u(!0)}):a("button",{type:"button",className:"dsh-ui-src-btn","aria-label":M,title:M,onClick:()=>u(!0)},a(U,{size:13})),ee=()=>{F(e).then(t=>{t&&v(!0)})};return c?a("section",{className:"dsh-diagram","aria-label":"dsh-ui"},a("header",{className:"dsh-diagram-header","data-text-interaction-exclude":""},a("div",{className:"dsh-diagram-title-row"},a("span",{className:"dsh-diagram-title"},"dsh-ui")),a("div",{className:"dsh-diagram-actions"},a("div",{className:"dsh-diagram-segment",role:"group","aria-label":s("uiPreview")},a("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!1,onClick:()=>u(!1)},s("uiPreview")),a("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!0,onClick:()=>u(!0)},s("code"))),a("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),I?a(I,{size:"sm",variant:"ghost",className:"dsh-diagram-icon-btn",icon:q?a(q,{size:14}):a("span",{"aria-hidden":"true"},m?"\u2713":"\u29C9"),"aria-label":s(m?"copiedCode":"copyCode"),title:s(m?"copiedCode":"copyCode"),onClick:ee}):a("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s(m?"copiedCode":"copyCode"),title:s(m?"copiedCode":"copyCode"),onClick:ee},m?"\u2713":"\u29C9"))),a("div",{className:"dsh-diagram-code"},i)):a("div",{className:"dsh-ui-root"},a(he,{fallback:i},a("div",{className:"dsh-ui-flow"},X)),a("div",{className:"dsh-ui-float","data-text-interaction-exclude":""},E?a(E,{label:M,side:"top",portal:!0},Q):Q),x&&K&&G&&a(K,{open:!0,title:x.title,closeLabel:s("close"),className:"dsh-diagram-json-modal",contentClassName:"dsh-diagram-json-modal-body",onClose:()=>n(null),footer:I?a(I,{variant:"primary",size:"sm",onClick:()=>n(null)},s("close")):a("button",{type:"button",onClick:()=>n(null)},s("close"))},a(G,{data:x.data,label:x.title,expandTopLevel:!0,copyable:!0,collapsedStringLines:4,labels:C})),N&&Z&&a(Z,{src:N.src,alt:N.alt,labels:Ne,onClose:()=>T(null)}),y&&Y&&a(Y,{key:`du-toast-${y.id}`,text:y.text,tone:y.tone==="warning"?void 0:"success",onDone:()=>S(null)}))}return{DshUiBlock:we,parseUiSpec:_}},meta:()=>({stylesheets:{"client.ui.css":{text:()=>`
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
  border-radius: 50%; corner-shape: round;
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
.dsh-ui-file-lbl + .dsh-ui-file-path {
  color: var(--dsw-alias-label-secondary);
}
@media (pointer:coarse) {
  .dsh-ui-file-btn {
    height: auto;
    min-height: 36px;
    flex-wrap: wrap;
    text-align: start;
  }
  .dsh-ui-file-btn .dsh-ui-file-path {
    white-space: normal;
    overflow-wrap: anywhere;
  }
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
  border-radius: 50%; corner-shape: round;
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
  border-radius: 999px; corner-shape: round;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
}
.dsh-ui-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(120px, 100%), 1fr));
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
