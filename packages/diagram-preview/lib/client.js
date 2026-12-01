window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(X){const m=X("react");let w=null;try{w=X("@deepseek-ai/dsh-client-ui-primitives")}catch{}const e=m.createElement,Y="conversation.chat.markdown.fence",J="diagramPreview",Q={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},de={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},le=.25,ce=4,H=.25,pe=64,ge=25,me=12,ue=new Set(["math","action-card"]),he=`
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
`;function fe(){try{if(typeof document>"u"||!document.body)return"";const o=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return o||getComputedStyle(document.body).fontFamily||""}catch{return""}}function re(o){if(typeof o!="string")return"";const h=o.trim();if(!h)return"";const f=h.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return f;try{const l=new DOMParser().parseFromString(f,"image/svg+xml");if(l.querySelector("parsererror"))return f;const c=l.documentElement;if(!c||c.localName.toLowerCase()!=="svg")return f;c.getAttribute("xmlns")||c.setAttribute("xmlns","http://www.w3.org/2000/svg");const u=c.getAttribute("viewBox");if(u){const r=u.trim().split(/[\s,]+/).map(Number);if(r.length===4&&r[2]>0&&r[3]>0&&r.every(Number.isFinite)){const d=c.getAttribute("width"),i=c.getAttribute("height");(!d||d.endsWith("%"))&&c.setAttribute("width",String(Math.ceil(r[2]))),(!i||i.endsWith("%"))&&c.setAttribute("height",String(Math.ceil(r[3])));const b=c.getAttribute("style");if(b&&/max-width\s*:/i.test(b)){const t=b.replace(/max-width\s*:[^;]+;?/gi,"").trim();t?c.setAttribute("style",t):c.removeAttribute("style")}}}return new XMLSerializer().serializeToString(c)}catch{return f}}function be(o){return w?.writeClipboard?w.writeClipboard(o):navigator.clipboard?.writeText?navigator.clipboard.writeText(o).then(()=>!0,()=>!1):Promise.resolve(!1)}function U(o,h){return new Promise((f,l)=>{const c=new Image;c.addEventListener("load",()=>{const u=Math.max(1,c.naturalWidth||800),r=Math.max(1,c.naturalHeight||600),d=Math.min(2,4096/Math.max(u,r)),i=document.createElement("canvas");i.width=Math.round(u*d),i.height=Math.round(r*d);const b=i.getContext("2d");if(!b){l(new Error("Canvas unavailable"));return}h&&(b.fillStyle="#ffffff",b.fillRect(0,0,i.width,i.height)),b.scale(d,d),b.drawImage(c,0,0,u,r),i.toBlob(t=>t?f(t):l(new Error("PNG export failed")),"image/png")},{once:!0}),c.addEventListener("error",()=>l(new Error("Image decode failed")),{once:!0}),c.src=o})}function Z(o,h){const f=URL.createObjectURL(o),l=document.createElement("a");l.href=f,l.download=h,document.body.append(l),l.click(),l.remove(),setTimeout(()=>URL.revokeObjectURL(f),1e3)}function K({label:o,disabled:h=!1,children:f}){const l=w?.Tooltip;return l&&m.isValidElement(f)?e(l,{label:o,disabled:h,side:"top",portal:!0},f):f}function we(o){if(typeof o!="string"||!o)return 0;const h=o.endsWith(`
`)?o.length-1:o.length;if(h<=0)return 0;let f=1;for(let l=0;l<h;l++)o.charCodeAt(l)===10&&f++;return f}function $({Comp:o,fallback:h,size:f=14}){return o?e(o,{size:f,"aria-hidden":"true"}):e("span",{"aria-hidden":"true"},h)}function ve({picture:o,svgText:h,engine:f,title:l,paper:c,natural:u,t:r,dismiss:d}){const[i,b]=m.useState("fit"),[t,k]=m.useState(1),[x,y]=m.useState(""),[S,a]=m.useState(!1),n=m.useRef(null),s=m.useRef(null),C=w?.Modal,v=w?.Button,T=w?.ZoomControls,M=u.width>0&&u.height>0?u.width/u.height:1;m.useEffect(()=>{if(!x)return;const g=setTimeout(()=>y(""),2500);return()=>clearTimeout(g)},[x]);const z=m.useCallback(g=>{const p=Math.round(Math.min(ce,Math.max(le,g))*100)/100;b("scale"),k(p)},[]),E=m.useCallback(()=>{b("fit"),k(1)},[]);m.useEffect(()=>{const g=p=>{p.defaultPrevented||p.metaKey||p.ctrlKey||p.altKey||(p.key==="+"||p.key==="="?(p.preventDefault(),z((i==="fit"?1:t)+H)):p.key==="-"?(p.preventDefault(),z((i==="fit"?1:t)-H)):p.key==="0"&&(p.preventDefault(),E()))};return window.addEventListener("keydown",g),()=>window.removeEventListener("keydown",g)},[z,E,i,t]);const F=async()=>{y("");try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const g=await U(o,c);await navigator.clipboard.write([new ClipboardItem({"image/png":g})]),y(r("copiedImage"))}catch{y(r("copyFailed"))}},N=()=>{h&&Z(new Blob([h],{type:"image/svg+xml;charset=utf-8"}),`${f}-diagram.svg`)},B=async()=>{y("");try{const g=await U(o,c);Z(g,`${f}-diagram.png`)}catch{y(r("copyFailed"))}},A=g=>{if(!g.ctrlKey&&!g.metaKey)return;g.preventDefault();const p=g.deltaY<0?H:-H;z((i==="fit"?1:t)+p)},W=g=>{if(g.button!==0||i==="fit")return;const p=n.current;if(p&&!(p.scrollWidth<=p.clientWidth&&p.scrollHeight<=p.clientHeight)){s.current={x:g.clientX,y:g.clientY,left:p.scrollLeft,top:p.scrollTop},a(!0);try{p.setPointerCapture(g.pointerId)}catch{}}},L=g=>{const p=s.current,D=n.current;!p||!D||(D.scrollLeft=p.left-(g.clientX-p.x),D.scrollTop=p.top-(g.clientY-p.y))},R=g=>{if(s.current){s.current=null,a(!1);try{n.current?.releasePointerCapture(g.pointerId)}catch{}}},G=i==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${M}))`}:u.width>0?{width:`${Math.round(u.width*t)}px`}:{width:`min(calc(${Math.round(t*100)}cqw - 56px), calc((${Math.round(t*100)}cqh - 96px) * ${M}))`},P=(g,p,D,V)=>v?e(v,{variant:"ghost",size:"sm",icon:e($,{Comp:p,fallback:D,size:14}),"aria-label":g,onClick:V},e("span",{className:"dsh-diagram-lightbox-btn-text"},g)):e("button",{type:"button",className:"dsh-diagram-icon-btn",title:g,"aria-label":g,onClick:V},e($,{Comp:p,fallback:D,size:14})),_=m.useMemo(()=>({controls:r("zoom"),out:r("zoomOut"),into:r("zoomIn"),menu:r("zoom"),value:g=>`${Math.round(g)}%`}),[r]),O=m.useMemo(()=>({label:r("fit"),selected:i==="fit",onSelect:E}),[r,i,E]),ee=m.useCallback(()=>{},[]),q=e("div",{className:"dsh-diagram-lightbox-shell"},e("div",{className:"dsh-diagram-lightbox-bar"},e("h2",{className:"dsh-diagram-lightbox-title"},l),e("div",{className:"dsh-diagram-lightbox-tools"},x&&e("span",{className:"dsh-diagram-toast",role:"status"},x),P(r("copyImage"),w?.IconCopyOutlineRegular,"PNG",F),P(r("downloadPng"),w?.IconDownloadOutlineRegular,"PNG",B),h&&P(r("downloadSvg"),w?.IconDownloadOutlineRegular,"SVG",N),e(K,{label:r("close")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":r("close"),onClick:d},e($,{Comp:w?.IconCloseOutlineRegular,fallback:"\xD7",size:16}))))),e("div",{className:"dsh-diagram-lightbox-stage"},e("div",{ref:n,className:"dsh-diagram-viewport","data-pannable":i!=="fit","data-dragging":S,tabIndex:0,role:"region","aria-label":`${l} \xB7 ${r("enlarge")}`,onWheel:A,onPointerDown:W,onPointerMove:L,onPointerUp:R,onPointerCancel:R},e("div",{className:"dsh-diagram-sheet"},e("div",{className:"dsh-diagram-sheet-frame","data-paper":c},e("img",{src:o,alt:l,style:G,draggable:!1})))),T?e(T,{zoom:t,fit:O,labels:_,visible:!0,onZoom:z,onActiveChange:ee}):e("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":r("zoom")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":r("zoomOut"),onClick:()=>z((i==="fit"?1:t)-H)},"\u2212"),e("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:E},i==="fit"?r("fit"):`${Math.round(t*100)}%`),e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":r("zoomIn"),onClick:()=>z((i==="fit"?1:t)+H)},"+"))));return C?e(C,{open:!0,headless:!0,title:`${l} \xB7 ${r("enlarge")}`,closeLabel:r("close"),className:"dsh-diagram-lightbox",onClose:d},q):q}function xe(){const o=document.currentScript.nonce,h=l=>{if(typeof l!="string")return"";const c=l.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const u=new DOMParser().parseFromString(c,"image/svg+xml");if(u.querySelector("parsererror"))return c;const r=u.documentElement;if(!r||r.localName.toLowerCase()!=="svg")return c;r.getAttribute("xmlns")||r.setAttribute("xmlns","http://www.w3.org/2000/svg");const d=r.getAttribute("viewBox");if(d){const i=d.trim().split(/[\s,]+/).map(Number);if(i.length===4&&i[2]>0&&i[3]>0&&i.every(Number.isFinite)){const b=r.getAttribute("width"),t=r.getAttribute("height");(!b||b.endsWith("%"))&&r.setAttribute("width",String(Math.ceil(i[2]))),(!t||t.endsWith("%"))&&r.setAttribute("height",String(Math.ceil(i[3])));const k=r.getAttribute("style");if(k&&/max-width\s*:/i.test(k)){const x=k.replace(/max-width\s*:[^;]+;?/gi,"").trim();x?r.setAttribute("style",x):r.removeAttribute("style")}}}return new XMLSerializer().serializeToString(r)}catch{return c}},f=(l,c)=>{const u=c||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return l==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:u,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:u,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function l(c){if(c.source!==window.parent||!c.ports[0])return;window.removeEventListener("message",l);const u=c.ports[0],{library:r,engine:d}=c.data;let i=null,b=null;try{const t=document.createElement("script");t.nonce=o,t.textContent=r,document.head.append(t),u.postMessage({ready:!0})}catch(t){u.postMessage({ready:!1,error:String(t?.message||t).slice(0,360)}),u.close();return}u.addEventListener("message",async({data:t})=>{const{id:k,code:x,scheme:y,font:S}=t;try{let a;if(d==="mermaid"){const n=`${y}\0${S||""}`;b!==n&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:f(y,S),flowchart:{useMaxWidth:!0,padding:14,nodeSpacing:40,rankSpacing:44,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:44,boxMargin:10,messageMargin:32},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),b=n);const s=`diagram-${k}`;try{a=(await window.mermaid.render(s,x,document.body)).svg}finally{document.getElementById(s)?.remove(),document.getElementById(`d${s}`)?.remove()}}else if(d==="graphviz")i||(i=window.Viz.instance()),a=(await i).renderString(x,{format:"svg"});else{const n=JSON.parse(x);if(!n||typeof n!="object"||Array.isArray(n)||!("series"in n||"baseOption"in n))throw new Error("Expected an ECharts option object with series or baseOption");const s=window.echarts.init(null,y==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{s.setOption({backgroundColor:"transparent",...n,animation:!1}),a=s.renderToSVGString()}finally{s.dispose()}}u.postMessage({id:k,svg:h(a)})}catch(a){u.postMessage({id:k,error:String(a?.message||a).slice(0,360)})}}),u.start()})}function ye(){const o=new Map,h=new Map,f=new Map;let l=null,c=1,u=!1;const r=()=>(l?.isConnected||(l=document.createElement("div"),l.className="dsh-diagram-stage",l.setAttribute("aria-hidden","true"),document.body.append(l)),l),d=a=>{const n=o.get(a);if(n!==void 0)return o.delete(a),o.set(a,n),n},i=(a,n)=>{if(o.delete(a),o.set(a,n),o.size>pe){const s=o.keys().next().value;s!==void 0&&o.delete(s)}},b=a=>{let n=f.get(a);return n||(n=X.async(`./client.${a}.js`).catch(s=>{throw f.delete(a),s}),f.set(a,n)),n},t=a=>{const n=h.get(a);n&&(h.delete(a),n.destroyed=!0,n.port1?.close(),n.port2?.close(),n.frame?.remove())},k=async(a,n,s)=>{const C=await b(a);if(u||s.destroyed)throw new Error(n);const v=document.createElement("iframe");v.sandbox="allow-scripts",v.tabIndex=-1,v.setAttribute("aria-hidden","true");const T=Array.from(crypto.getRandomValues(new Uint32Array(4)),N=>N.toString(16).padStart(8,"0")).join(""),M=`default-src 'none'; script-src 'nonce-${T}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;v.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${M}"><body><script nonce="${T}">(${xe.toString()})();<\/script>`;const{port1:z,port2:E}=new MessageChannel,F={frame:v,port1:z,port2:E};return await new Promise((N,B)=>{const A=setTimeout(()=>B(new Error(n)),2e4),W=({data:L})=>{clearTimeout(A),u||s.destroyed?B(new Error(n)):L?.ready?N():B(new Error(L?.error||"Renderer failed to initialize"))};z.addEventListener("message",W,{once:!0}),z.start(),v.addEventListener("load",()=>{if(u||s.destroyed){clearTimeout(A),B(new Error(n));return}try{v.contentWindow.postMessage({engine:a,library:C},"*",[E])}catch(L){clearTimeout(A),B(L)}},{once:!0}),r().append(v)}).catch(N=>{throw z.close(),E.close(),v.remove(),N}),F},x=(a,n)=>{let s=h.get(a);return(!s||s.destroyed)&&(s={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},h.set(a,s),s.pending=k(a,n,s).then(C=>{if(u||s.destroyed||h.get(a)!==s)throw C.port1.close(),C.port2.close(),C.frame.remove(),new Error(n);return s.frame=C.frame,s.port1=C.port1,s.port2=C.port2,s.pending=null,s}).catch(C=>{throw h.get(a)===s&&h.delete(a),C})),s};return{getCached:d,render:(a,n,s,C,v,T)=>{const M=`${a}\0${s}\0${C}\0${n}`,z=d(M);if(z!==void 0)return Promise.resolve(z);const E=x(a,T),F=async()=>{if(v.aborted)throw v.reason;const B=E.pending?await E.pending:E;if(B.destroyed)throw new Error(T);if(v.aborted)throw v.reason;const A=c++;return await new Promise((W,L)=>{const R=()=>{clearTimeout(_),v.removeEventListener("abort",G),B.port1.removeEventListener("message",P)},G=()=>{R(),L(v.reason)},P=({data:O})=>{O?.id===A&&(R(),typeof O.svg=="string"&&O.svg?(i(M,O.svg),W(O.svg)):L(new Error(O?.error||"Renderer failed")))},_=setTimeout(()=>{R(),t(a),L(new Error(T))},2e4);v.addEventListener("abort",G,{once:!0}),B.port1.addEventListener("message",P);try{B.port1.postMessage({id:A,code:n,scheme:s,font:C})}catch(O){R(),t(a),L(O)}})},N=E.queue.then(F,F);return E.queue=N.catch(()=>{}),N},dispose:()=>{u=!0;for(const a of h.keys())t(a);h.clear(),o.clear(),l?.remove(),l=null}}}return{inject:["slots","locale","theme"],apply(o){o.effect(()=>o.locale.register(J,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801"}})),o.effect(()=>{if(typeof document>"u")return;const d=document.createElement("style");return d.textContent=he,document.head.append(d),()=>d.remove()});const h=ye();o.effect(()=>()=>h.dispose(),"diagram-preview: renderer pool");const f={getSnapshot:()=>o.theme.getTheme(),subscribe:d=>o.on("theme/change",d)},l=d=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(d)}`;function c({lang:d,code:i,children:b,t,scheme:k,themeRevision:x,reserveHeight:y}){const S=Q[d],a=y>0?Math.min(440,Math.max(112,Math.round(y))):void 0,[n,s]=m.useState(!1),C=m.useMemo(()=>fe(),[k,x]),[v,T]=m.useState(!1),[M,z]=m.useState(null),[E,F]=m.useState(!1),[N,B]=m.useState(!1),[A,W]=m.useState(""),L=m.useRef(null),[R,G]=m.useState(()=>S==="svg"?re(i):h.getCached(`${S}\0${k}\0${C}\0${i}`)??""),P=R?l(R):"",[_,O]=m.useState(""),[ee,q]=m.useReducer(I=>I+1,0);m.useEffect(()=>{if(O(""),S==="svg"){G(re(i));return}const I=h.getCached(`${S}\0${k}\0${C}\0${i}`);if(I!==void 0){G(I);return}const j=new AbortController,{signal:te}=j;return h.render(S,i,k,C,te,t("timeout")).then(ae=>{te.aborted||G(ae)}).catch(ae=>{te.aborted||O(ae?.message||t("invalid"))}),()=>j.abort()},[S,i,k,C,ee,t]),m.useEffect(()=>{if(!N)return;const I=setTimeout(()=>B(!1),1200);return()=>clearTimeout(I)},[N]),m.useEffect(()=>{if(!A)return;const I=setTimeout(()=>W(""),2200);return()=>clearTimeout(I)},[A]);const g=v||!!_,p=de[S],D=S==="svg"||S==="graphviz",V=w?.Menu;function oe(){T(!1),_&&(O(""),G(""),q())}const ie=()=>{z({width:L.current?.naturalWidth||0,height:L.current?.naturalHeight||0})},Ce=()=>{be(i).then(I=>{I&&B(!0)})},ne=async I=>{if(F(!1),I==="svg"){if(!R)return;Z(new Blob([R],{type:"image/svg+xml;charset=utf-8"}),`${S}-diagram.svg`);return}if(I==="png"){try{const j=await U(P,D);Z(j,`${S}-diagram.png`)}catch{W(t("copyFailed"))}return}if(I==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const j=await U(P,D);await navigator.clipboard.write([new ClipboardItem({"image/png":j})]),W(t("copiedImage"))}catch{W(t("copyFailed"))}},ke=m.useMemo(()=>[{id:"copy-png",label:t("copyImage"),icon:e($,{Comp:w?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:t("downloadPng"),icon:e($,{Comp:w?.IconDownloadOutlineRegular,fallback:"P",size:14})},...R?[{id:"svg",label:t("downloadSvg"),icon:e($,{Comp:w?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[t,R]),se=e(K,{label:t("export"),disabled:E},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("export"),"aria-haspopup":V?"menu":void 0,"aria-expanded":V?E:void 0,onClick:()=>{V?F(I=>!I):ne("svg")}},e($,{Comp:w?.IconDownloadOutlineRegular,fallback:"\u2193",size:14})));return e("section",{className:"dsh-diagram","aria-label":p},e("header",{className:"dsh-diagram-header"},e("span",{className:"dsh-diagram-title"},d||p),e("div",{className:"dsh-diagram-actions"},A&&e("span",{className:"dsh-diagram-toast",role:"status"},A),e("div",{className:"dsh-diagram-segment",role:"group","aria-label":p},e("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!g,onClick:oe},t("preview")),e("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":g,onClick:()=>T(!0)},t("code"))),e("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!g&&P&&(V?e(V,{open:E,anchor:se,items:ke,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:ne,onClose:()=>F(!1)}):se),!g&&P&&e(K,{label:t("enlarge")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("enlarge"),"aria-haspopup":"dialog",onClick:ie},e($,{Comp:w?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}))),e(K,{label:t(N?"copiedCode":"copyCode")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t(N?"copiedCode":"copyCode"),onClick:Ce},e($,{Comp:N?w?.IconCheckOutlineRegular:w?.IconCopyOutlineRegular,fallback:N?"\u2713":"\u29C9",size:14}))))),_&&e("div",{className:"dsh-diagram-error",role:"status","data-failed":""},e("div",{className:"dsh-diagram-error-main"},e("span",{className:"dsh-diagram-error-icon"},e($,{Comp:w?.IconWarningOutlineRegular,fallback:"!",size:14})),e("span",{className:"dsh-diagram-error-text"},`${t("failed")} ${_}`)),e(K,{label:t("retry")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("retry"),onClick:oe},e($,{Comp:w?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14})))),g?e("div",{className:"dsh-diagram-code"},b):P?e("div",{className:"dsh-diagram-body",style:n||!a?void 0:{minHeight:a,boxSizing:"border-box"}},e("button",{type:"button",className:"dsh-diagram-canvas","data-paper":D,"aria-label":`${p} \xB7 ${t("enlarge")}`,"aria-haspopup":"dialog",onClick:ie},e("img",{ref:L,src:P,alt:p,onLoad:()=>s(!0),onError:()=>O(t("invalid"))}))):e("div",{className:"dsh-diagram-loading",role:"status",style:a?{minHeight:a,boxSizing:"border-box"}:void 0},e("span",{className:"dsh-diagram-spin"},e($,{Comp:w?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),e("span",null,t("loading"))),M!==null&&e(ve,{title:p,picture:P,svgText:R,engine:S,paper:D,natural:M,t,dismiss:()=>z(null)}))}function u(d){const i=typeof d.useTheme=="function"?d.useTheme(a=>`${a.active.colorScheme}\0${a.revision??0}`):`${o.theme.getTheme()?.active?.colorScheme??"light"}\0${o.theme.getTheme()?.revision??0}`,b=m.useRef(null),t=m.useRef(0);if((m.useLayoutEffect??m.useEffect)(()=>{const a=b.current?.offsetHeight;d.streaming&&a>0&&(t.current=a)}),d.streaming)return e("div",{ref:b,className:"dsh-diagram-stream"},d.children);const x=i.indexOf("\0"),y=x>0?i.slice(0,x):"light",S=x>0?i.slice(x+1):"0";return e(c,{...d,scheme:y,themeRevision:S,reserveHeight:t.current,key:`${d.lang}:${d.code}`})}function r({lang:d,code:i,streaming:b,children:t,t:k}){const x=typeof d=="string"?d.trim().toLowerCase():"",[y,S]=m.useState(!1),a=m.useRef(null),n=m.useMemo(()=>we(i),[i]);if(ue.has(x)||Object.hasOwn(Q,x))return t;const s=!b&&n>ge,C=s&&!y,v=n-me;return e("div",{ref:a,className:"dsh-code-fold","data-foldable":s?"true":void 0,"data-collapsed":C?"true":void 0},t,s&&e("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":y,"data-text-interaction-exclude":"",onClick:()=>{if(y){const M=a.current;M&&typeof M.getBoundingClientRect=="function"&&M.getBoundingClientRect().top<0&&typeof M.scrollIntoView=="function"&&M.scrollIntoView({block:"nearest"})}S(M=>!M)}},e($,{Comp:y?w?.IconChevronUpOutlineRegular:w?.IconChevronDownOutlineRegular,fallback:y?"\u25B4":"\u25BE",size:14}),e("span",null,y?k("collapseCode"):k("expandCode",{n:v}))))}o.slots.inject(Y,()=>[o.slots.register({name:Y,id:"dsh-diagram-preview",order:-10,locale:J},r),...Object.keys(Q).map(d=>o.slots.register({name:Y,key:d,id:"dsh-diagram-preview",locale:J,inject:()=>({hooks:{theme:f}})},u))])}}}});
