window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(Y){const g=Y("react");let w=null;try{w=Y("@deepseek-ai/dsh-client-ui-primitives")}catch{}const r=g.createElement,J="conversation.chat.markdown.fence",Q="diagramPreview",ee={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},ge={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},me=.25,fe=4,H=.25,he=64,be=25,we=12,ye=new Set(["math","action-card"]),xe=/<br\s*\/?>/i,ve=/^<br\s*\/?>$/i,Ce=new Set(["div","blockquote","ul","ol","li","section"]),ke=new Set(["table","thead","tbody","tfoot","tr"]),Se=new Set(["th","td"]),Ee=new Set(["code","pre","svg","math","script","style"]),Me=`
.dsh-diagram {
  min-width: 0;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block);
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l1);
  overflow: hidden;
  container-type: inline-size;
}
.dsh-diagram-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 6px 10px 6px 14px;
  background: var(--dsw-alias-markdown-code-block-banner);
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
}
.dsh-diagram-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--ds-font-family-code);
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-diagram-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
.dsh-diagram-segment {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-markdown-code-segment-unselected);
}
.dsh-diagram-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border: 0;
  border-radius: calc(var(--dsw-radius-sm, 8px) - 2px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: color .12s, background-color .12s;
}
.dsh-diagram-seg-btn[aria-pressed=true] {
  background: var(--dsw-alias-markdown-code-segment-selected);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .06);
}
@media (hover:hover) {
  .dsh-diagram-seg-btn:not([aria-pressed=true]):hover {
    color: var(--dsw-alias-label-primary);
  }
}
.dsh-diagram-sep {
  width: 1px;
  height: 12px;
  margin: 0 2px;
  background: var(--dsw-alias-border-l2);
  flex: none;
}
.dsh-diagram-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: color .12s, background-color .12s;
}
@media (hover:hover) {
  .dsh-diagram-icon-btn:hover:not(:disabled) {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsh-diagram-icon-btn:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-diagram-icon-btn:disabled {
  opacity: .4;
  cursor: not-allowed;
}
.dsh-diagram :is(button):focus-visible,
.dsh-diagram-lightbox :is(button):focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-diagram-body {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px 16px;
  overflow-x: auto;
}
.dsh-diagram-canvas {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: var(--dsw-radius-md, 10px);
  cursor: zoom-in;
}
.dsh-diagram-canvas[data-paper=true] {
  color-scheme: only light;
  background: #ffffff;
  padding: 14px;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) rgba(15, 17, 21, .08);
}
.dsh-diagram-canvas img {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: 440px;
  height: auto;
  object-fit: contain;
}
.dsh-diagram-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 112px;
  padding: 16px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-diagram-spin {
  display: inline-flex;
  animation: dsh-diagram-spin 1s linear infinite;
}
@keyframes dsh-diagram-spin {
  to { transform: rotate(360deg); }
}
.dsh-diagram-error {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px 8px 14px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent);
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
}
.dsh-diagram-error-main {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  flex: 1;
}
.dsh-diagram-error-icon {
  flex: none;
  margin-top: 2px;
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-diagram-error-text {
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-diagram-toast {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  padding: 0 4px;
  white-space: nowrap;
}
.dsh-diagram-code .md-code-block {
  margin: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
}
.dsh-diagram-code [data-code-block-banner] {
  display: none !important;
}
.dsh-diagram-code .md-code-block > div:has(> [data-code-block-banner]) {
  display: none !important;
}
.dsh-diagram-code .md-code-block pre {
  border-radius: 0 !important;
  background: transparent !important;
}
.dsh-code-fold {
  display: contents;
}
.dsh-code-fold[data-foldable=true] {
  display: block;
  position: relative;
  margin: 16px 0;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block);
}
.dsh-code-fold[data-foldable=true] .md-code-block {
  margin: 0 !important;
  border-bottom-left-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}
.dsh-code-fold[data-foldable=true] .md-code-block :where(pre) {
  border-bottom-left-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}
.dsh-code-fold[data-collapsed=true] [data-code-block-content] {
  display: block;
  position: relative;
  max-height: calc(12 * var(--dsw-font-markdown-code-block-line-height, 19px) + 12px);
  overflow: hidden;
}
.dsh-code-fold[data-collapsed=true] [data-code-block-content]::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 44px;
  pointer-events: none;
  background: linear-gradient(to bottom, transparent, var(--dsw-alias-markdown-code-block));
}
.dsh-code-fold-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  min-height: 32px;
  padding: 6px 12px;
  border: 0;
  border-top: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  border-radius: 0 0 var(--dsw-radius-lg, 12px) var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: color .12s, background-color .12s;
}
@media (hover:hover) {
  .dsh-code-fold-toggle:hover {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsh-code-fold-toggle:active {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-code-fold-toggle:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}
.dsh-diagram-lightbox {
  width: min(92vw, 1280px) !important;
  height: min(86dvh, 880px);
  max-width: 100%;
  max-height: calc(100dvh - 48px);
  padding: 0 !important;
  gap: 0 !important;
  background: var(--dsw-alias-bg-layer-2);
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l2);
}
.dsh-diagram-lightbox-shell {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
}
.dsh-diagram-lightbox-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 10px 14px 10px 18px;
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-diagram-lightbox-title {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}
.dsh-diagram-lightbox-tools {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
}
.dsh-diagram-lightbox-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  background: var(--dsw-alias-markdown-code-block);
  overflow: hidden;
}
.dsh-diagram-viewport {
  width: 100%;
  height: 100%;
  container-type: size;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-diagram-viewport[data-pannable=true] {
  cursor: grab;
}
.dsh-diagram-viewport[data-dragging=true] {
  cursor: grabbing;
  user-select: none;
}
.dsh-diagram-sheet {
  display: grid;
  place-items: center;
  width: max-content;
  min-width: 100%;
  min-height: 100%;
  padding: 28px 28px 68px;
  box-sizing: border-box;
}
.dsh-diagram-sheet-frame {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--dsw-radius-md, 10px);
}
.dsh-diagram-sheet-frame[data-paper=true] {
  color-scheme: only light;
  background: #ffffff;
  padding: 18px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, .08);
}
.dsh-diagram-sheet img {
  display: block;
  height: auto;
  max-width: none;
  pointer-events: none;
  user-select: none;
}
.dsh-diagram-zoom-fallback {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  border-radius: var(--dsw-radius-lg, 12px);
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  box-shadow: var(--dsw-elevation-prominent);
}
.dsh-diagram-stage iframe {
  position: absolute;
  left: 0;
  top: 0;
  width: 960px;
  height: 640px;
  border: 0;
  visibility: hidden;
  pointer-events: none;
}
.dsh-diagram-stage {
  position: relative;
  height: 0;
  overflow: hidden;
}
@container (max-width: 420px) {
  .dsh-diagram-header { padding: 6px 8px 6px 10px; }
  .dsh-diagram-seg-btn { padding: 0 6px; }
  .dsh-diagram-toast { display: none; }
}
@media (max-width: 600px) {
  .dsh-diagram-lightbox {
    width: 100vw !important;
    height: 100dvh;
    max-height: 100dvh;
    border-radius: 0 !important;
    border: 0;
  }
  .dsh-diagram-lightbox-btn-text { display: none; }
  .dsh-diagram-body { padding: 14px 10px; }
}
@media (pointer: coarse) {
  .dsh-diagram-icon-btn { width: 30px; height: 30px; }
  .dsh-diagram-seg-btn { height: 26px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-diagram-seg-btn,
  .dsh-diagram-icon-btn { transition: none; }
  .dsh-diagram-spin { animation: none; }
}
`;function Ne(){try{if(typeof document>"u"||!document.body)return"";const e=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return e||getComputedStyle(document.body).fontFamily||""}catch{return""}}function de(e){if(typeof e!="string")return"";const a=e.trim();if(!a)return"";const l=a.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return l;try{const o=new DOMParser().parseFromString(l,"image/svg+xml");if(o.querySelector("parsererror"))return l;const i=o.documentElement;if(!i||i.localName.toLowerCase()!=="svg")return l;i.getAttribute("xmlns")||i.setAttribute("xmlns","http://www.w3.org/2000/svg");const p=i.getAttribute("viewBox");if(p){const n=p.trim().split(/[\s,]+/).map(Number);if(n.length===4&&n[2]>0&&n[3]>0&&n.every(Number.isFinite)){const c=i.getAttribute("width"),d=i.getAttribute("height");(!c||c.endsWith("%"))&&i.setAttribute("width",String(Math.ceil(n[2]))),(!d||d.endsWith("%"))&&i.setAttribute("height",String(Math.ceil(n[3])));const b=i.getAttribute("style");if(b&&/max-width\s*:/i.test(b)){const t=b.replace(/max-width\s*:[^;]+;?/gi,"").trim();t?i.setAttribute("style",t):i.removeAttribute("style")}}}return new XMLSerializer().serializeToString(i)}catch{return l}}function ze(e){return w?.writeClipboard?w.writeClipboard(e):navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function U(e,a){return new Promise((l,o)=>{const i=new Image;i.addEventListener("load",()=>{const p=Math.max(1,i.naturalWidth||800),n=Math.max(1,i.naturalHeight||600),c=Math.min(2,4096/Math.max(p,n)),d=document.createElement("canvas");d.width=Math.round(p*c),d.height=Math.round(n*c);const b=d.getContext("2d");if(!b){o(new Error("Canvas unavailable"));return}a&&(b.fillStyle="#ffffff",b.fillRect(0,0,d.width,d.height)),b.scale(c,c),b.drawImage(i,0,0,p,n),d.toBlob(t=>t?l(t):o(new Error("PNG export failed")),"image/png")},{once:!0}),i.addEventListener("error",()=>o(new Error("Image decode failed")),{once:!0}),i.src=e})}function Z(e,a){const l=URL.createObjectURL(e),o=document.createElement("a");o.href=l,o.download=a,document.body.append(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(l),1e3)}function K({label:e,disabled:a=!1,children:l}){const o=w?.Tooltip;return o&&g.isValidElement(l)?r(o,{label:e,disabled:a,side:"top",portal:!0},l):l}function Te(e){if(typeof e!="string"||!e)return 0;const a=e.endsWith(`
`)?e.length-1:e.length;if(a<=0)return 0;let l=1;for(let o=0;o<a;o++)e.charCodeAt(o)===10&&l++;return l}function P({Comp:e,fallback:a,size:l=14}){return e?r(e,{size:l,"aria-hidden":"true"}):r("span",{"aria-hidden":"true"},a)}function Be({picture:e,svgText:a,engine:l,title:o,paper:i,natural:p,t:n,dismiss:c}){const[d,b]=g.useState("fit"),[t,y]=g.useState(1),[v,C]=g.useState(""),[S,s]=g.useState(!1),u=g.useRef(null),m=g.useRef(null),k=w?.Modal,x=w?.Button,O=w?.ZoomControls,N=p.width>0&&p.height>0?p.width/p.height:1;g.useEffect(()=>{if(!v)return;const h=setTimeout(()=>C(""),2500);return()=>clearTimeout(h)},[v]);const E=g.useCallback(h=>{const f=Math.round(Math.min(fe,Math.max(me,h))*100)/100;b("scale"),y(f)},[]),M=g.useCallback(()=>{b("fit"),y(1)},[]);g.useEffect(()=>{const h=f=>{f.defaultPrevented||f.metaKey||f.ctrlKey||f.altKey||(f.key==="+"||f.key==="="?(f.preventDefault(),E((d==="fit"?1:t)+H)):f.key==="-"?(f.preventDefault(),E((d==="fit"?1:t)-H)):f.key==="0"&&(f.preventDefault(),M()))};return window.addEventListener("keydown",h),()=>window.removeEventListener("keydown",h)},[E,M,d,t]);const F=async()=>{C("");try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const h=await U(e,i);await navigator.clipboard.write([new ClipboardItem({"image/png":h})]),C(n("copiedImage"))}catch{C(n("copyFailed"))}},z=()=>{a&&Z(new Blob([a],{type:"image/svg+xml;charset=utf-8"}),`${l}-diagram.svg`)},B=async()=>{C("");try{const h=await U(e,i);Z(h,`${l}-diagram.png`)}catch{C(n("copyFailed"))}},$=h=>{if(!h.ctrlKey&&!h.metaKey)return;h.preventDefault();const f=h.deltaY<0?H:-H;E((d==="fit"?1:t)+f)},D=h=>{if(h.button!==0||d==="fit")return;const f=u.current;if(f&&!(f.scrollWidth<=f.clientWidth&&f.scrollHeight<=f.clientHeight)){m.current={x:h.clientX,y:h.clientY,left:f.scrollLeft,top:f.scrollTop},s(!0);try{f.setPointerCapture(h.pointerId)}catch{}}},L=h=>{const f=m.current,_=u.current;!f||!_||(_.scrollLeft=f.left-(h.clientX-f.x),_.scrollTop=f.top-(h.clientY-f.y))},I=h=>{if(m.current){m.current=null,s(!1);try{u.current?.releasePointerCapture(h.pointerId)}catch{}}},G=d==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${N}))`}:p.width>0?{width:`${Math.round(p.width*t)}px`}:{width:`min(calc(${Math.round(t*100)}cqw - 56px), calc((${Math.round(t*100)}cqh - 96px) * ${N}))`},A=(h,f,_,V)=>x?r(x,{variant:"ghost",size:"sm",icon:r(P,{Comp:f,fallback:_,size:14}),"aria-label":h,onClick:V},r("span",{className:"dsh-diagram-lightbox-btn-text"},h)):r("button",{type:"button",className:"dsh-diagram-icon-btn",title:h,"aria-label":h,onClick:V},r(P,{Comp:f,fallback:_,size:14})),W=g.useMemo(()=>({controls:n("zoom"),out:n("zoomOut"),into:n("zoomIn"),menu:n("zoom"),value:h=>`${Math.round(h)}%`}),[n]),R=g.useMemo(()=>({label:n("fit"),selected:d==="fit",onSelect:M}),[n,d,M]),ie=g.useCallback(()=>{},[]),X=r("div",{className:"dsh-diagram-lightbox-shell"},r("div",{className:"dsh-diagram-lightbox-bar"},r("h2",{className:"dsh-diagram-lightbox-title"},o),r("div",{className:"dsh-diagram-lightbox-tools"},v&&r("span",{className:"dsh-diagram-toast",role:"status"},v),A(n("copyImage"),w?.IconCopyOutlineRegular,"PNG",F),A(n("downloadPng"),w?.IconDownloadOutlineRegular,"PNG",B),a&&A(n("downloadSvg"),w?.IconDownloadOutlineRegular,"SVG",z),r(K,{label:n("close")},r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":n("close"),onClick:c},r(P,{Comp:w?.IconCloseOutlineRegular,fallback:"\xD7",size:16}))))),r("div",{className:"dsh-diagram-lightbox-stage"},r("div",{ref:u,className:"dsh-diagram-viewport","data-pannable":d!=="fit","data-dragging":S,tabIndex:0,role:"region","aria-label":`${o} \xB7 ${n("enlarge")}`,onWheel:$,onPointerDown:D,onPointerMove:L,onPointerUp:I,onPointerCancel:I},r("div",{className:"dsh-diagram-sheet"},r("div",{className:"dsh-diagram-sheet-frame","data-paper":i},r("img",{src:e,alt:o,style:G,draggable:!1})))),O?r(O,{zoom:t,fit:R,labels:W,visible:!0,onZoom:E,onActiveChange:ie}):r("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":n("zoom")},r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":n("zoomOut"),onClick:()=>E((d==="fit"?1:t)-H)},"\u2212"),r("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:M},d==="fit"?n("fit"):`${Math.round(t*100)}%`),r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":n("zoomIn"),onClick:()=>E((d==="fit"?1:t)+H)},"+"))));return k?r(k,{open:!0,headless:!0,title:`${o} \xB7 ${n("enlarge")}`,closeLabel:n("close"),className:"dsh-diagram-lightbox",onClose:c},X):X}function Le(){const e=document.currentScript.nonce,a=o=>{if(typeof o!="string")return"";const i=o.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const p=new DOMParser().parseFromString(i,"image/svg+xml");if(p.querySelector("parsererror"))return i;const n=p.documentElement;if(!n||n.localName.toLowerCase()!=="svg")return i;n.getAttribute("xmlns")||n.setAttribute("xmlns","http://www.w3.org/2000/svg");const c=n.getAttribute("viewBox");if(c){const d=c.trim().split(/[\s,]+/).map(Number);if(d.length===4&&d[2]>0&&d[3]>0&&d.every(Number.isFinite)){const b=n.getAttribute("width"),t=n.getAttribute("height");(!b||b.endsWith("%"))&&n.setAttribute("width",String(Math.ceil(d[2]))),(!t||t.endsWith("%"))&&n.setAttribute("height",String(Math.ceil(d[3])));const y=n.getAttribute("style");if(y&&/max-width\s*:/i.test(y)){const v=y.replace(/max-width\s*:[^;]+;?/gi,"").trim();v?n.setAttribute("style",v):n.removeAttribute("style")}}}return new XMLSerializer().serializeToString(n)}catch{return i}},l=(o,i)=>{const p=i||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return o==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:p,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:p,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function o(i){if(i.source!==window.parent||!i.ports[0])return;window.removeEventListener("message",o);const p=i.ports[0],{library:n,engine:c}=i.data;let d=null,b=null;try{const t=document.createElement("script");t.nonce=e,t.textContent=n,document.head.append(t),p.postMessage({ready:!0})}catch(t){p.postMessage({ready:!1,error:String(t?.message||t).slice(0,360)}),p.close();return}p.addEventListener("message",async({data:t})=>{const{id:y,code:v,scheme:C,font:S}=t;try{let s;if(c==="mermaid"){const u=`${C}\0${S||""}`;b!==u&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:l(C,S),flowchart:{useMaxWidth:!0,padding:14,nodeSpacing:40,rankSpacing:44,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:44,boxMargin:10,messageMargin:32},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),b=u);const m=`diagram-${y}`;try{s=(await window.mermaid.render(m,v,document.body)).svg}finally{document.getElementById(m)?.remove(),document.getElementById(`d${m}`)?.remove()}}else if(c==="graphviz")d||(d=window.Viz.instance()),s=(await d).renderString(v,{format:"svg"});else{const u=JSON.parse(v);if(!u||typeof u!="object"||Array.isArray(u)||!("series"in u||"baseOption"in u))throw new Error("Expected an ECharts option object with series or baseOption");const m=window.echarts.init(null,C==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{m.setOption({backgroundColor:"transparent",...u,animation:!1}),s=m.renderToSVGString()}finally{m.dispose()}}p.postMessage({id:y,svg:a(s)})}catch(s){p.postMessage({id:y,error:String(s?.message||s).slice(0,360)})}}),p.start()})}function Ie(){const e=new Map,a=new Map,l=new Map;let o=null,i=1,p=!1;const n=()=>(o?.isConnected||(o=document.createElement("div"),o.className="dsh-diagram-stage",o.setAttribute("aria-hidden","true"),document.body.append(o)),o),c=s=>{const u=e.get(s);if(u!==void 0)return e.delete(s),e.set(s,u),u},d=(s,u)=>{if(e.delete(s),e.set(s,u),e.size>he){const m=e.keys().next().value;m!==void 0&&e.delete(m)}},b=s=>{let u=l.get(s);return u||(u=Y.async(`./client.${s}.js`).catch(m=>{throw l.delete(s),m}),l.set(s,u)),u},t=s=>{const u=a.get(s);u&&(a.delete(s),u.destroyed=!0,u.port1?.close(),u.port2?.close(),u.frame?.remove())},y=async(s,u,m)=>{const k=await b(s);if(p||m.destroyed)throw new Error(u);const x=document.createElement("iframe");x.sandbox="allow-scripts",x.tabIndex=-1,x.setAttribute("aria-hidden","true");const O=Array.from(crypto.getRandomValues(new Uint32Array(4)),z=>z.toString(16).padStart(8,"0")).join(""),N=`default-src 'none'; script-src 'nonce-${O}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;x.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${N}"><body><script nonce="${O}">(${Le.toString()})();<\/script>`;const{port1:E,port2:M}=new MessageChannel,F={frame:x,port1:E,port2:M};return await new Promise((z,B)=>{const $=setTimeout(()=>B(new Error(u)),2e4),D=({data:L})=>{clearTimeout($),p||m.destroyed?B(new Error(u)):L?.ready?z():B(new Error(L?.error||"Renderer failed to initialize"))};E.addEventListener("message",D,{once:!0}),E.start(),x.addEventListener("load",()=>{if(p||m.destroyed){clearTimeout($),B(new Error(u));return}try{x.contentWindow.postMessage({engine:s,library:k},"*",[M])}catch(L){clearTimeout($),B(L)}},{once:!0}),n().append(x)}).catch(z=>{throw E.close(),M.close(),x.remove(),z}),F},v=(s,u)=>{let m=a.get(s);return(!m||m.destroyed)&&(m={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},a.set(s,m),m.pending=y(s,u,m).then(k=>{if(p||m.destroyed||a.get(s)!==m)throw k.port1.close(),k.port2.close(),k.frame.remove(),new Error(u);return m.frame=k.frame,m.port1=k.port1,m.port2=k.port2,m.pending=null,m}).catch(k=>{throw a.get(s)===m&&a.delete(s),k})),m};return{getCached:c,render:(s,u,m,k,x,O)=>{const N=`${s}\0${m}\0${k}\0${u}`,E=c(N);if(E!==void 0)return Promise.resolve(E);const M=v(s,O),F=async()=>{if(x.aborted)throw x.reason;const B=M.pending?await M.pending:M;if(B.destroyed)throw new Error(O);if(x.aborted)throw x.reason;const $=i++;return await new Promise((D,L)=>{const I=()=>{clearTimeout(W),x.removeEventListener("abort",G),B.port1.removeEventListener("message",A)},G=()=>{I(),L(x.reason)},A=({data:R})=>{R?.id===$&&(I(),typeof R.svg=="string"&&R.svg?(d(N,R.svg),D(R.svg)):L(new Error(R?.error||"Renderer failed")))},W=setTimeout(()=>{I(),t(s),L(new Error(O))},2e4);x.addEventListener("abort",G,{once:!0}),B.port1.addEventListener("message",A);try{B.port1.postMessage({id:$,code:u,scheme:m,font:k})}catch(R){I(),t(s),L(R)}})},z=M.queue.then(F,F);return M.queue=z.catch(()=>{}),z},dispose:()=>{p=!0;for(const s of a.keys())t(s);a.clear(),e.clear(),o?.remove(),o=null}}}function q(e,a){return Array.isArray(a)&&a.length>0?g.cloneElement(e,void 0,...a):g.cloneElement(e,void 0,a)}function te(e,a){let l=!1,o=null;for(let i=0;i<e.length;i+=1){const p=e[i],n=a(p,i);n!==p&&!l&&(l=!0,o=e.slice(0,i)),l&&o.push(n)}return l?o:e}function re(e,a,l){if(typeof e=="string")return ve.test(e)?r(g.Fragment,l!==void 0?{key:l}:null,r("br"),`
`):e;if(Array.isArray(e))return te(e,(p,n)=>re(p,a,`dsh-tbr-${n}`));if(!g.isValidElement(e)||typeof e.type=="string"&&Ee.has(e.type)||e.props?.dangerouslySetInnerHTML!=null||e.props?.children==null)return e;if(a.has(e))return a.get(e);const o=re(e.props.children,a),i=o===e.props.children?e:q(e,o);return a.set(e,i),i}function ae(e,a,l){if(Array.isArray(e))return te(e,i=>ae(i,a,l));if(!g.isValidElement(e)||e.props?.children==null)return e;if(a.has(e))return a.get(e);let o=e;if(typeof e.type=="string"&&Se.has(e.type)){const i=re(e.props.children,l);i!==e.props.children&&(o=q(e,i))}else if(e.type===g.Fragment||typeof e.type=="string"&&ke.has(e.type)){const i=ae(e.props.children,a,l);i!==e.props.children&&(o=q(e,i))}return a.set(e,o),o}function oe(e,a,l,o){if(Array.isArray(e)){if(a.has(e))return a.get(e);const p=te(e,n=>oe(n,a,l,o));return a.set(e,p),p}if(!g.isValidElement(e)||e.props?.children==null)return e;if(a.has(e))return a.get(e);let i=e;if(e.type==="table")i=ae(e,l,o);else if(e.type===g.Fragment||typeof e.type=="string"&&Ce.has(e.type)){const p=oe(e.props.children,a,l,o);p!==e.props.children&&(i=q(e,p))}return a.set(e,i),i}function Re(e){const a=e?.MarkdownText;if(!a||typeof a!="object"||typeof a.type!="function")return;const l=Object.getOwnPropertyDescriptor(a,"type");if(l&&!l.writable&&!l.set)return;const o=a.type;if(o.__dshTableBrPatched)return;const i=new WeakMap,p=new WeakMap,n=new WeakMap;function c(...d){const b=d[0],t=o.apply(this,d);if(b?.omitHtml||typeof b?.text=="string"&&(!b.text.includes("|")||!xe.test(b.text))||!g.isValidElement(t)||t.props?.children==null)return t;const y=oe(t.props.children,i,p,n);return y===t.props.children?t:q(t,y)}return c.__dshTableBrPatched=!0,(o.displayName||o.name)&&(c.displayName=o.displayName||o.name),a.type=c,()=>{a.type===c&&(a.type=o)}}return{inject:["slots","locale","theme"],apply(e){e.effect(()=>e.locale.register(Q,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801"}})),e.effect(()=>{if(typeof document>"u")return;const c=document.createElement("style");return c.textContent=Me,document.head.append(c),()=>c.remove()});const a=Ie();e.effect(()=>()=>a.dispose(),"diagram-preview: renderer pool"),e.effect(()=>Re(w),"diagram-preview: markdown table br");const l={getSnapshot:()=>e.theme.getTheme(),subscribe:c=>e.on("theme/change",c)},o=c=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(c)}`;function i({lang:c,code:d,children:b,t,scheme:y,themeRevision:v,reserveHeight:C}){const S=ee[c],s=C>0?Math.min(440,Math.max(112,Math.round(C))):void 0,[u,m]=g.useState(!1),k=g.useMemo(()=>Ne(),[y,v]),[x,O]=g.useState(!1),[N,E]=g.useState(null),[M,F]=g.useState(!1),[z,B]=g.useState(!1),[$,D]=g.useState(""),L=g.useRef(null),[I,G]=g.useState(()=>S==="svg"?de(d):a.getCached(`${S}\0${y}\0${k}\0${d}`)??""),A=I?o(I):"",[W,R]=g.useState(""),[ie,X]=g.useReducer(T=>T+1,0);g.useEffect(()=>{if(R(""),S==="svg"){G(de(d));return}const T=a.getCached(`${S}\0${y}\0${k}\0${d}`);if(T!==void 0){G(T);return}const j=new AbortController,{signal:ne}=j;return a.render(S,d,y,k,ne,t("timeout")).then(se=>{ne.aborted||G(se)}).catch(se=>{ne.aborted||R(se?.message||t("invalid"))}),()=>j.abort()},[S,d,y,k,ie,t]),g.useEffect(()=>{if(!z)return;const T=setTimeout(()=>B(!1),1200);return()=>clearTimeout(T)},[z]),g.useEffect(()=>{if(!$)return;const T=setTimeout(()=>D(""),2200);return()=>clearTimeout(T)},[$]);const h=x||!!W,f=ge[S],_=S==="svg"||S==="graphviz",V=w?.Menu;function le(){O(!1),W&&(R(""),G(""),X())}const ce=()=>{E({width:L.current?.naturalWidth||0,height:L.current?.naturalHeight||0})},Ae=()=>{ze(d).then(T=>{T&&B(!0)})},pe=async T=>{if(F(!1),T==="svg"){if(!I)return;Z(new Blob([I],{type:"image/svg+xml;charset=utf-8"}),`${S}-diagram.svg`);return}if(T==="png"){try{const j=await U(A,_);Z(j,`${S}-diagram.png`)}catch{D(t("copyFailed"))}return}if(T==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const j=await U(A,_);await navigator.clipboard.write([new ClipboardItem({"image/png":j})]),D(t("copiedImage"))}catch{D(t("copyFailed"))}},Pe=g.useMemo(()=>[{id:"copy-png",label:t("copyImage"),icon:r(P,{Comp:w?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:t("downloadPng"),icon:r(P,{Comp:w?.IconDownloadOutlineRegular,fallback:"P",size:14})},...I?[{id:"svg",label:t("downloadSvg"),icon:r(P,{Comp:w?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[t,I]),ue=r(K,{label:t("export"),disabled:M},r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("export"),"aria-haspopup":V?"menu":void 0,"aria-expanded":V?M:void 0,onClick:()=>{V?F(T=>!T):pe("svg")}},r(P,{Comp:w?.IconDownloadOutlineRegular,fallback:"\u2193",size:14})));return r("section",{className:"dsh-diagram","aria-label":f},r("header",{className:"dsh-diagram-header"},r("span",{className:"dsh-diagram-title"},c||f),r("div",{className:"dsh-diagram-actions"},$&&r("span",{className:"dsh-diagram-toast",role:"status"},$),r("div",{className:"dsh-diagram-segment",role:"group","aria-label":f},r("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!h,onClick:le},t("preview")),r("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":h,onClick:()=>O(!0)},t("code"))),r("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!h&&A&&(V?r(V,{open:M,anchor:ue,items:Pe,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:pe,onClose:()=>F(!1)}):ue),!h&&A&&r(K,{label:t("enlarge")},r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("enlarge"),"aria-haspopup":"dialog",onClick:ce},r(P,{Comp:w?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}))),r(K,{label:t(z?"copiedCode":"copyCode")},r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t(z?"copiedCode":"copyCode"),onClick:Ae},r(P,{Comp:z?w?.IconCheckOutlineRegular:w?.IconCopyOutlineRegular,fallback:z?"\u2713":"\u29C9",size:14}))))),W&&r("div",{className:"dsh-diagram-error",role:"status","data-failed":""},r("div",{className:"dsh-diagram-error-main"},r("span",{className:"dsh-diagram-error-icon"},r(P,{Comp:w?.IconWarningOutlineRegular,fallback:"!",size:14})),r("span",{className:"dsh-diagram-error-text"},`${t("failed")} ${W}`)),r(K,{label:t("retry")},r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("retry"),onClick:le},r(P,{Comp:w?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14})))),h?r("div",{className:"dsh-diagram-code"},b):A?r("div",{className:"dsh-diagram-body",style:u||!s?void 0:{minHeight:s,boxSizing:"border-box"}},r("button",{type:"button",className:"dsh-diagram-canvas","data-paper":_,"aria-label":`${f} \xB7 ${t("enlarge")}`,"aria-haspopup":"dialog",onClick:ce},r("img",{ref:L,src:A,alt:f,onLoad:()=>m(!0),onError:()=>R(t("invalid"))}))):r("div",{className:"dsh-diagram-loading",role:"status",style:s?{minHeight:s,boxSizing:"border-box"}:void 0},r("span",{className:"dsh-diagram-spin"},r(P,{Comp:w?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),r("span",null,t("loading"))),N!==null&&r(Be,{title:f,picture:A,svgText:I,engine:S,paper:_,natural:N,t,dismiss:()=>E(null)}))}function p(c){const d=typeof c.useTheme=="function"?c.useTheme(s=>`${s.active.colorScheme}\0${s.revision??0}`):`${e.theme.getTheme()?.active?.colorScheme??"light"}\0${e.theme.getTheme()?.revision??0}`,b=g.useRef(null),t=g.useRef(0);if((g.useLayoutEffect??g.useEffect)(()=>{const s=b.current?.offsetHeight;c.streaming&&s>0&&(t.current=s)}),c.streaming)return r("div",{ref:b,className:"dsh-diagram-stream"},c.children);const v=d.indexOf("\0"),C=v>0?d.slice(0,v):"light",S=v>0?d.slice(v+1):"0";return r(i,{...c,scheme:C,themeRevision:S,reserveHeight:t.current,key:`${c.lang}:${c.code}`})}function n({lang:c,code:d,streaming:b,children:t,t:y}){const v=typeof c=="string"?c.trim().toLowerCase():"",[C,S]=g.useState(!1),s=g.useRef(null),u=g.useMemo(()=>Te(d),[d]);if(ye.has(v)||Object.hasOwn(ee,v))return t;const m=!b&&u>be,k=m&&!C,x=u-we;return r("div",{ref:s,className:"dsh-code-fold","data-foldable":m?"true":void 0,"data-collapsed":k?"true":void 0},t,m&&r("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":C,"data-text-interaction-exclude":"",onClick:()=>{if(C){const N=s.current;N&&typeof N.getBoundingClientRect=="function"&&N.getBoundingClientRect().top<0&&typeof N.scrollIntoView=="function"&&N.scrollIntoView({block:"nearest"})}S(N=>!N)}},r(P,{Comp:C?w?.IconChevronUpOutlineRegular:w?.IconChevronDownOutlineRegular,fallback:C?"\u25B4":"\u25BE",size:14}),r("span",null,C?y("collapseCode"):y("expandCode",{n:x}))))}e.slots.inject(J,()=>[e.slots.register({name:J,id:"dsh-diagram-preview",order:-10,locale:Q},n),...Object.keys(ee).map(c=>e.slots.register({name:J,key:c,id:"dsh-diagram-preview",locale:Q,inject:()=>({hooks:{theme:l}})},p))])}}}});
