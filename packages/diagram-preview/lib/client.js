window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(Y){const h=Y("react");let x=null;try{x=Y("@deepseek-ai/dsh-client-ui-primitives")}catch{}const e=h.createElement,J="conversation.chat.markdown.fence",Q="diagramPreview",ee={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},ie={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},ne=.25,se=4,V=.25,de=64,le=25,ce=12,pe=new Set(["math","action-card"]),ge=`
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
`;function me(){try{if(typeof document>"u"||!document.body)return"";const r=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return r||getComputedStyle(document.body).fontFamily||""}catch{return""}}function re(r){if(typeof r!="string")return"";const u=r.trim();if(!u)return"";const b=u.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return b;try{const d=new DOMParser().parseFromString(b,"image/svg+xml");if(d.querySelector("parsererror"))return b;const c=d.documentElement;if(!c||c.localName.toLowerCase()!=="svg")return b;c.getAttribute("xmlns")||c.setAttribute("xmlns","http://www.w3.org/2000/svg");const g=c.getAttribute("viewBox");if(g){const a=g.trim().split(/[\s,]+/).map(Number);if(a.length===4&&a[2]>0&&a[3]>0&&a.every(Number.isFinite)){const l=c.getAttribute("width"),o=c.getAttribute("height");(!l||l.endsWith("%"))&&c.setAttribute("width",String(Math.ceil(a[2]))),(!o||o.endsWith("%"))&&c.setAttribute("height",String(Math.ceil(a[3])));const w=c.getAttribute("style");if(w&&/max-width\s*:/i.test(w)){const t=w.replace(/max-width\s*:[^;]+;?/gi,"").trim();t?c.setAttribute("style",t):c.removeAttribute("style")}}}return new XMLSerializer().serializeToString(c)}catch{return b}}function ue(r){return x?.writeClipboard?x.writeClipboard(r):navigator.clipboard?.writeText?navigator.clipboard.writeText(r).then(()=>!0,()=>!1):Promise.resolve(!1)}function q(r,u){return new Promise((b,d)=>{const c=new Image;c.addEventListener("load",()=>{const g=Math.max(1,c.naturalWidth||800),a=Math.max(1,c.naturalHeight||600),l=Math.min(2,4096/Math.max(g,a)),o=document.createElement("canvas");o.width=Math.round(g*l),o.height=Math.round(a*l);const w=o.getContext("2d");if(!w){d(new Error("Canvas unavailable"));return}u&&(w.fillStyle="#ffffff",w.fillRect(0,0,o.width,o.height)),w.scale(l,l),w.drawImage(c,0,0,g,a),o.toBlob(t=>t?b(t):d(new Error("PNG export failed")),"image/png")},{once:!0}),c.addEventListener("error",()=>d(new Error("Image decode failed")),{once:!0}),c.src=r})}function X(r,u){const b=URL.createObjectURL(r),d=document.createElement("a");d.href=b,d.download=u,document.body.append(d),d.click(),d.remove(),setTimeout(()=>URL.revokeObjectURL(b),1e3)}function U({label:r,disabled:u=!1,children:b}){const d=x?.Tooltip;return d&&h.isValidElement(b)?e(d,{label:r,disabled:u,side:"top",portal:!0},b):b}function he(r){if(typeof r!="string"||!r)return 0;const u=r.endsWith(`
`)?r.length-1:r.length;if(u<=0)return 0;let b=1;for(let d=0;d<u;d++)r.charCodeAt(d)===10&&b++;return b}function L({Comp:r,fallback:u,size:b=14}){return r?e(r,{size:b,"aria-hidden":"true"}):e("span",{"aria-hidden":"true"},u)}function fe({picture:r,svgText:u,engine:b,title:d,paper:c,natural:g,t:a,dismiss:l}){const[o,w]=h.useState("fit"),[t,y]=h.useState(1),[k,f]=h.useState(""),[T,n]=h.useState(!1),i=h.useRef(null),s=h.useRef(null),S=x?.Modal,v=x?.Button,O=x?.ZoomControls,C=g.width>0&&g.height>0?g.width/g.height:1;h.useEffect(()=>{if(!k)return;const m=setTimeout(()=>f(""),2500);return()=>clearTimeout(m)},[k]);const N=h.useCallback(m=>{const p=Math.round(Math.min(se,Math.max(ne,m))*100)/100;w("scale"),y(p)},[]),z=h.useCallback(()=>{w("fit"),y(1)},[]);h.useEffect(()=>{const m=p=>{p.defaultPrevented||p.metaKey||p.ctrlKey||p.altKey||(p.key==="+"||p.key==="="?(p.preventDefault(),N((o==="fit"?1:t)+V)):p.key==="-"?(p.preventDefault(),N((o==="fit"?1:t)-V)):p.key==="0"&&(p.preventDefault(),z()))};return window.addEventListener("keydown",m),()=>window.removeEventListener("keydown",m)},[N,z,o,t]);const D=async()=>{f("");try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const m=await q(r,c);await navigator.clipboard.write([new ClipboardItem({"image/png":m})]),f(a("copiedImage"))}catch{f(a("copyFailed"))}},P=()=>{u&&X(new Blob([u],{type:"image/svg+xml;charset=utf-8"}),`${b}-diagram.svg`)},E=async()=>{f("");try{const m=await q(r,c);X(m,`${b}-diagram.png`)}catch{f(a("copyFailed"))}},R=m=>{if(!m.ctrlKey&&!m.metaKey)return;m.preventDefault();const p=m.deltaY<0?V:-V;N((o==="fit"?1:t)+p)},$=m=>{if(m.button!==0||o==="fit")return;const p=i.current;if(p&&!(p.scrollWidth<=p.clientWidth&&p.scrollHeight<=p.clientHeight)){s.current={x:m.clientX,y:m.clientY,left:p.scrollLeft,top:p.scrollTop},n(!0);try{p.setPointerCapture(m.pointerId)}catch{}}},I=m=>{const p=s.current,_=i.current;!p||!_||(_.scrollLeft=p.left-(m.clientX-p.x),_.scrollTop=p.top-(m.clientY-p.y))},A=m=>{if(s.current){s.current=null,n(!1);try{i.current?.releasePointerCapture(m.pointerId)}catch{}}},j=o==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${C}))`}:g.width>0?{width:`${Math.round(g.width*t)}px`}:{width:`min(calc(${Math.round(t*100)}cqw - 56px), calc((${Math.round(t*100)}cqh - 96px) * ${C}))`},W=(m,p,_,Z)=>v?e(v,{variant:"ghost",size:"sm",icon:e(L,{Comp:p,fallback:_,size:14}),"aria-label":m,onClick:Z},e("span",{className:"dsh-diagram-lightbox-btn-text"},m)):e("button",{type:"button",className:"dsh-diagram-icon-btn",title:m,"aria-label":m,onClick:Z},e(L,{Comp:p,fallback:_,size:14})),F=h.useMemo(()=>({controls:a("zoom"),out:a("zoomOut"),into:a("zoomIn"),menu:a("zoom"),value:m=>`${Math.round(m)}%`}),[a]),M=h.useMemo(()=>({label:a("fit"),selected:o==="fit",onSelect:z}),[a,o,z]),H=h.useCallback(()=>{},[]),G=e("div",{className:"dsh-diagram-lightbox-shell"},e("div",{className:"dsh-diagram-lightbox-bar"},e("h2",{className:"dsh-diagram-lightbox-title"},d),e("div",{className:"dsh-diagram-lightbox-tools"},k&&e("span",{className:"dsh-diagram-toast",role:"status"},k),W(a("copyImage"),x?.IconCopyOutlineRegular,"PNG",D),W(a("downloadPng"),x?.IconDownloadOutlineRegular,"PNG",E),u&&W(a("downloadSvg"),x?.IconDownloadOutlineRegular,"SVG",P),e(U,{label:a("close")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":a("close"),onClick:l},e(L,{Comp:x?.IconCloseOutlineRegular,fallback:"\xD7",size:16}))))),e("div",{className:"dsh-diagram-lightbox-stage"},e("div",{ref:i,className:"dsh-diagram-viewport","data-pannable":o!=="fit","data-dragging":T,tabIndex:0,role:"region","aria-label":`${d} \xB7 ${a("enlarge")}`,onWheel:R,onPointerDown:$,onPointerMove:I,onPointerUp:A,onPointerCancel:A},e("div",{className:"dsh-diagram-sheet"},e("div",{className:"dsh-diagram-sheet-frame","data-paper":c},e("img",{src:r,alt:d,style:j,draggable:!1})))),O?e(O,{zoom:t,fit:M,labels:F,visible:!0,onZoom:N,onActiveChange:H}):e("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":a("zoom")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":a("zoomOut"),onClick:()=>N((o==="fit"?1:t)-V)},"\u2212"),e("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:z},o==="fit"?a("fit"):`${Math.round(t*100)}%`),e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":a("zoomIn"),onClick:()=>N((o==="fit"?1:t)+V)},"+"))));return S?e(S,{open:!0,headless:!0,title:`${d} \xB7 ${a("enlarge")}`,closeLabel:a("close"),className:"dsh-diagram-lightbox",onClose:l},G):G}function be(){const r=document.currentScript.nonce,u=d=>{if(typeof d!="string")return"";const c=d.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const g=new DOMParser().parseFromString(c,"image/svg+xml");if(g.querySelector("parsererror"))return c;const a=g.documentElement;if(!a||a.localName.toLowerCase()!=="svg")return c;a.getAttribute("xmlns")||a.setAttribute("xmlns","http://www.w3.org/2000/svg");const l=a.getAttribute("viewBox");if(l){const o=l.trim().split(/[\s,]+/).map(Number);if(o.length===4&&o[2]>0&&o[3]>0&&o.every(Number.isFinite)){const w=a.getAttribute("width"),t=a.getAttribute("height");(!w||w.endsWith("%"))&&a.setAttribute("width",String(Math.ceil(o[2]))),(!t||t.endsWith("%"))&&a.setAttribute("height",String(Math.ceil(o[3])));const y=a.getAttribute("style");if(y&&/max-width\s*:/i.test(y)){const k=y.replace(/max-width\s*:[^;]+;?/gi,"").trim();k?a.setAttribute("style",k):a.removeAttribute("style")}}}return new XMLSerializer().serializeToString(a)}catch{return c}},b=(d,c)=>{const g=c||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return d==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:g,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:g,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function d(c){if(c.source!==window.parent||!c.ports[0])return;window.removeEventListener("message",d);const g=c.ports[0],{library:a,engine:l}=c.data;let o=null,w=null;try{const t=document.createElement("script");t.nonce=r,t.textContent=a,document.head.append(t),g.postMessage({ready:!0})}catch(t){g.postMessage({ready:!1,error:String(t?.message||t).slice(0,360)}),g.close();return}g.addEventListener("message",async({data:t})=>{const{id:y,code:k,scheme:f,font:T}=t;try{let n;if(l==="mermaid"){const i=`${f}\0${T||""}`;w!==i&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:b(f,T),flowchart:{useMaxWidth:!0,padding:14,nodeSpacing:40,rankSpacing:44,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:44,boxMargin:10,messageMargin:32},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),w=i);const s=`diagram-${y}`;try{n=(await window.mermaid.render(s,k,document.body)).svg}finally{document.getElementById(s)?.remove(),document.getElementById(`d${s}`)?.remove()}}else if(l==="graphviz")o||(o=window.Viz.instance()),n=(await o).renderString(k,{format:"svg"});else{const i=JSON.parse(k);if(!i||typeof i!="object"||Array.isArray(i)||!("series"in i||"baseOption"in i))throw new Error("Expected an ECharts option object with series or baseOption");const s=window.echarts.init(null,f==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{s.setOption({backgroundColor:"transparent",...i,animation:!1}),n=s.renderToSVGString()}finally{s.dispose()}}g.postMessage({id:y,svg:u(n)})}catch(n){g.postMessage({id:y,error:String(n?.message||n).slice(0,360)})}}),g.start()})}function we(){const r=new Map,u=new Map,b=new Map;let d=null,c=1,g=!1;const a=()=>(d?.isConnected||(d=document.createElement("div"),d.className="dsh-diagram-stage",d.setAttribute("aria-hidden","true"),document.body.append(d)),d),l=n=>{const i=r.get(n);if(i!==void 0)return r.delete(n),r.set(n,i),i},o=(n,i)=>{if(r.delete(n),r.set(n,i),r.size>de){const s=r.keys().next().value;s!==void 0&&r.delete(s)}},w=n=>{let i=b.get(n);return i||(i=Y.async(`./client.${n}.js`).catch(s=>{throw b.delete(n),s}),b.set(n,i)),i},t=n=>{const i=u.get(n);i&&(u.delete(n),i.destroyed=!0,i.port1?.close(),i.port2?.close(),i.frame?.remove())},y=async(n,i,s)=>{const S=await w(n);if(g||s.destroyed)throw new Error(i);const v=document.createElement("iframe");v.sandbox="allow-scripts",v.tabIndex=-1,v.setAttribute("aria-hidden","true");const O=Array.from(crypto.getRandomValues(new Uint32Array(4)),P=>P.toString(16).padStart(8,"0")).join(""),C=`default-src 'none'; script-src 'nonce-${O}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;v.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${C}"><body><script nonce="${O}">(${be.toString()})();<\/script>`;const{port1:N,port2:z}=new MessageChannel,D={frame:v,port1:N,port2:z};return await new Promise((P,E)=>{const R=setTimeout(()=>E(new Error(i)),2e4),$=({data:I})=>{clearTimeout(R),g||s.destroyed?E(new Error(i)):I?.ready?P():E(new Error(I?.error||"Renderer failed to initialize"))};N.addEventListener("message",$,{once:!0}),N.start(),v.addEventListener("load",()=>{if(g||s.destroyed){clearTimeout(R),E(new Error(i));return}try{v.contentWindow.postMessage({engine:n,library:S},"*",[z])}catch(I){clearTimeout(R),E(I)}},{once:!0}),a().append(v)}).catch(P=>{throw N.close(),z.close(),v.remove(),P}),D},k=(n,i)=>{let s=u.get(n);return(!s||s.destroyed)&&(s={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},u.set(n,s),s.pending=y(n,i,s).then(S=>{if(g||s.destroyed||u.get(n)!==s)throw S.port1.close(),S.port2.close(),S.frame.remove(),new Error(i);return s.frame=S.frame,s.port1=S.port1,s.port2=S.port2,s.pending=null,s}).catch(S=>{throw u.get(n)===s&&u.delete(n),S})),s};return{getCached:l,render:(n,i,s,S,v,O)=>{const C=`${n}\0${s}\0${S}\0${i}`,N=l(C);if(N!==void 0)return Promise.resolve(N);const z=k(n,O),D=async()=>{if(v.aborted)throw v.reason;const E=z.pending?await z.pending:z;if(E.destroyed)throw new Error(O);if(v.aborted)throw v.reason;const R=c++;return await new Promise(($,I)=>{const A=()=>{clearTimeout(F),v.removeEventListener("abort",j),E.port1.removeEventListener("message",W)},j=()=>{A(),I(v.reason)},W=({data:M})=>{M?.id===R&&(A(),typeof M.svg=="string"&&M.svg?(o(C,M.svg),$(M.svg)):I(new Error(M?.error||"Renderer failed")))},F=setTimeout(()=>{A(),t(n),I(new Error(O))},2e4);v.addEventListener("abort",j,{once:!0}),E.port1.addEventListener("message",W);try{E.port1.postMessage({id:R,code:i,scheme:s,font:S})}catch(M){A(),t(n),I(M)}})},P=z.queue.then(D,D);return z.queue=P.catch(()=>{}),P},dispose:()=>{g=!0;for(const n of u.keys())t(n);u.clear(),r.clear(),d?.remove(),d=null}}}return{inject:["slots","locale","theme"],apply(r){r.effect(()=>r.locale.register(Q,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801"}})),r.effect(()=>{if(typeof document>"u")return;const l=document.createElement("style");return l.textContent=ge,document.head.append(l),()=>l.remove()});const u=we();r.effect(()=>()=>u.dispose(),"diagram-preview: renderer pool");const b={getSnapshot:()=>r.theme.getTheme(),subscribe:l=>r.on("theme/change",l)},d=l=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(l)}`;function c({lang:l,code:o,children:w,t,scheme:y,themeRevision:k}){const f=ee[l],T=h.useMemo(()=>me(),[y,k]),[n,i]=h.useState(!1),[s,S]=h.useState(null),[v,O]=h.useState(!1),[C,N]=h.useState(!1),[z,D]=h.useState(""),P=h.useRef(null),[E,R]=h.useState(()=>f==="svg"?re(o):u.getCached(`${f}\0${y}\0${T}\0${o}`)??""),$=E?d(E):"",[I,A]=h.useState(""),[j,W]=h.useReducer(B=>B+1,0);h.useEffect(()=>{if(A(""),f==="svg"){R(re(o));return}const B=u.getCached(`${f}\0${y}\0${T}\0${o}`);if(B!==void 0){R(B);return}const K=new AbortController,{signal:te}=K;return u.render(f,o,y,T,te,t("timeout")).then(ae=>{te.aborted||R(ae)}).catch(ae=>{te.aborted||A(ae?.message||t("invalid"))}),()=>K.abort()},[f,o,y,T,j,t]),h.useEffect(()=>{if(!C)return;const B=setTimeout(()=>N(!1),1200);return()=>clearTimeout(B)},[C]),h.useEffect(()=>{if(!z)return;const B=setTimeout(()=>D(""),2200);return()=>clearTimeout(B)},[z]);const F=n||!!I,M=ie[f],H=f==="svg"||f==="graphviz",G=x?.Menu;function m(){i(!1),I&&(A(""),R(""),W())}const p=()=>{S({width:P.current?.naturalWidth||0,height:P.current?.naturalHeight||0})},_=()=>{ue(o).then(B=>{B&&N(!0)})},Z=async B=>{if(O(!1),B==="svg"){if(!E)return;X(new Blob([E],{type:"image/svg+xml;charset=utf-8"}),`${f}-diagram.svg`);return}if(B==="png"){try{const K=await q($,H);X(K,`${f}-diagram.png`)}catch{D(t("copyFailed"))}return}if(B==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const K=await q($,H);await navigator.clipboard.write([new ClipboardItem({"image/png":K})]),D(t("copiedImage"))}catch{D(t("copyFailed"))}},ve=h.useMemo(()=>[{id:"copy-png",label:t("copyImage"),icon:e(L,{Comp:x?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:t("downloadPng"),icon:e(L,{Comp:x?.IconDownloadOutlineRegular,fallback:"P",size:14})},...E?[{id:"svg",label:t("downloadSvg"),icon:e(L,{Comp:x?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[t,E]),oe=e(U,{label:t("export"),disabled:v},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("export"),"aria-haspopup":G?"menu":void 0,"aria-expanded":G?v:void 0,onClick:()=>{G?O(B=>!B):Z("svg")}},e(L,{Comp:x?.IconDownloadOutlineRegular,fallback:"\u2193",size:14})));return e("section",{className:"dsh-diagram","aria-label":M},e("header",{className:"dsh-diagram-header"},e("span",{className:"dsh-diagram-title"},l||M),e("div",{className:"dsh-diagram-actions"},z&&e("span",{className:"dsh-diagram-toast",role:"status"},z),e("div",{className:"dsh-diagram-segment",role:"group","aria-label":M},e("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!F,onClick:m},t("preview")),e("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":F,onClick:()=>i(!0)},t("code"))),e("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!F&&$&&(G?e(G,{open:v,anchor:oe,items:ve,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:Z,onClose:()=>O(!1)}):oe),!F&&$&&e(U,{label:t("enlarge")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("enlarge"),"aria-haspopup":"dialog",onClick:p},e(L,{Comp:x?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}))),e(U,{label:t(C?"copiedCode":"copyCode")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t(C?"copiedCode":"copyCode"),onClick:_},e(L,{Comp:C?x?.IconCheckOutlineRegular:x?.IconCopyOutlineRegular,fallback:C?"\u2713":"\u29C9",size:14}))))),I&&e("div",{className:"dsh-diagram-error",role:"status","data-failed":""},e("div",{className:"dsh-diagram-error-main"},e("span",{className:"dsh-diagram-error-icon"},e(L,{Comp:x?.IconWarningOutlineRegular,fallback:"!",size:14})),e("span",{className:"dsh-diagram-error-text"},`${t("failed")} ${I}`)),e(U,{label:t("retry")},e("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":t("retry"),onClick:m},e(L,{Comp:x?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14})))),F?e("div",{className:"dsh-diagram-code"},w):$?e("div",{className:"dsh-diagram-body"},e("button",{type:"button",className:"dsh-diagram-canvas","data-paper":H,"aria-label":`${M} \xB7 ${t("enlarge")}`,"aria-haspopup":"dialog",onClick:p},e("img",{ref:P,src:$,alt:M,onError:()=>A(t("invalid"))}))):e("div",{className:"dsh-diagram-loading",role:"status"},e("span",{className:"dsh-diagram-spin"},e(L,{Comp:x?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),e("span",null,t("loading"))),s!==null&&e(fe,{title:M,picture:$,svgText:E,engine:f,paper:H,natural:s,t,dismiss:()=>S(null)}))}function g(l){const o=typeof l.useTheme=="function"?l.useTheme(k=>`${k.active.colorScheme}\0${k.revision??0}`):`${r.theme.getTheme()?.active?.colorScheme??"light"}\0${r.theme.getTheme()?.revision??0}`;if(l.streaming)return l.children;const w=o.indexOf("\0"),t=w>0?o.slice(0,w):"light",y=w>0?o.slice(w+1):"0";return e(c,{...l,scheme:t,themeRevision:y,key:`${l.lang}:${l.code}`})}function a({lang:l,code:o,streaming:w,children:t,t:y}){const k=typeof l=="string"?l.trim().toLowerCase():"",[f,T]=h.useState(!1),n=h.useRef(null),i=h.useMemo(()=>he(o),[o]);if(pe.has(k)||Object.hasOwn(ee,k))return t;const s=!w&&i>le,S=s&&!f,v=i-ce;return e("div",{ref:n,className:"dsh-code-fold","data-foldable":s?"true":void 0,"data-collapsed":S?"true":void 0},t,s&&e("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":f,"data-text-interaction-exclude":"",onClick:()=>{if(f){const C=n.current;C&&typeof C.getBoundingClientRect=="function"&&C.getBoundingClientRect().top<0&&typeof C.scrollIntoView=="function"&&C.scrollIntoView({block:"nearest"})}T(C=>!C)}},e(L,{Comp:f?x?.IconChevronUpOutlineRegular:x?.IconChevronDownOutlineRegular,fallback:f?"\u25B4":"\u25BE",size:14}),e("span",null,f?y("collapseCode"):y("expandCode",{n:v}))))}r.slots.inject(J,()=>[r.slots.register({name:J,id:"dsh-diagram-preview",order:-10,locale:Q},a),...Object.keys(ee).map(l=>r.slots.register({name:J,key:l,id:"dsh-diagram-preview",locale:Q,inject:()=>({hooks:{theme:b}})},g))])}}}});
