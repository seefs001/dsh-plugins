window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(Y){const f=Y("react");let x=null;try{x=Y("@deepseek-ai/dsh-client-ui-primitives")}catch{}const t=f.createElement,ee="conversation.chat.markdown.fence",te="diagramPreview",re={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},ie={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},ne=.25,se=4,j=.25,de=64,le=`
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
`;function ce(){try{if(typeof document>"u"||!document.body)return"";const i=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return i||getComputedStyle(document.body).fontFamily||""}catch{return""}}function ae(i){if(typeof i!="string")return"";const u=i.trim();if(!u)return"";const b=u.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return b;try{const c=new DOMParser().parseFromString(b,"image/svg+xml");if(c.querySelector("parsererror"))return b;const l=c.documentElement;if(!l||l.localName.toLowerCase()!=="svg")return b;l.getAttribute("xmlns")||l.setAttribute("xmlns","http://www.w3.org/2000/svg");const m=l.getAttribute("viewBox");if(m){const e=m.trim().split(/[\s,]+/).map(Number);if(e.length===4&&e[2]>0&&e[3]>0&&e.every(Number.isFinite)){const h=l.getAttribute("width"),s=l.getAttribute("height");(!h||h.endsWith("%"))&&l.setAttribute("width",String(Math.ceil(e[2]))),(!s||s.endsWith("%"))&&l.setAttribute("height",String(Math.ceil(e[3])));const r=l.getAttribute("style");if(r&&/max-width\s*:/i.test(r)){const d=r.replace(/max-width\s*:[^;]+;?/gi,"").trim();d?l.setAttribute("style",d):l.removeAttribute("style")}}}return new XMLSerializer().serializeToString(l)}catch{return b}}function me(i){return x?.writeClipboard?x.writeClipboard(i):navigator.clipboard?.writeText?navigator.clipboard.writeText(i).then(()=>!0,()=>!1):Promise.resolve(!1)}function q(i,u){return new Promise((b,c)=>{const l=new Image;l.addEventListener("load",()=>{const m=Math.max(1,l.naturalWidth||800),e=Math.max(1,l.naturalHeight||600),h=Math.min(2,4096/Math.max(m,e)),s=document.createElement("canvas");s.width=Math.round(m*h),s.height=Math.round(e*h);const r=s.getContext("2d");if(!r){c(new Error("Canvas unavailable"));return}u&&(r.fillStyle="#ffffff",r.fillRect(0,0,s.width,s.height)),r.scale(h,h),r.drawImage(l,0,0,m,e),s.toBlob(d=>d?b(d):c(new Error("PNG export failed")),"image/png")},{once:!0}),l.addEventListener("error",()=>c(new Error("Image decode failed")),{once:!0}),l.src=i})}function U(i,u){const b=URL.createObjectURL(i),c=document.createElement("a");c.href=b,c.download=u,document.body.append(c),c.click(),c.remove(),setTimeout(()=>URL.revokeObjectURL(b),1e3)}function K({label:i,disabled:u=!1,children:b}){const c=x?.Tooltip;return c&&f.isValidElement(b)?t(c,{label:i,disabled:u,side:"top",portal:!0},b):b}function T({Comp:i,fallback:u,size:b=14}){return i?t(i,{size:b,"aria-hidden":"true"}):t("span",{"aria-hidden":"true"},u)}function pe({picture:i,svgText:u,engine:b,title:c,paper:l,natural:m,t:e,dismiss:h}){const[s,r]=f.useState("fit"),[d,z]=f.useState(1),[w,N]=f.useState(""),[W,o]=f.useState(!1),a=f.useRef(null),n=f.useRef(null),v=x?.Modal,y=x?.Button,E=x?.ZoomControls,R=m.width>0&&m.height>0?m.width/m.height:1;f.useEffect(()=>{if(!w)return;const p=setTimeout(()=>N(""),2500);return()=>clearTimeout(p)},[w]);const C=f.useCallback(p=>{const g=Math.round(Math.min(se,Math.max(ne,p))*100)/100;r("scale"),z(g)},[]),k=f.useCallback(()=>{r("fit"),z(1)},[]);f.useEffect(()=>{const p=g=>{g.defaultPrevented||g.metaKey||g.ctrlKey||g.altKey||(g.key==="+"||g.key==="="?(g.preventDefault(),C((s==="fit"?1:d)+j)):g.key==="-"?(g.preventDefault(),C((s==="fit"?1:d)-j)):g.key==="0"&&(g.preventDefault(),k()))};return window.addEventListener("keydown",p),()=>window.removeEventListener("keydown",p)},[C,k,s,d]);const L=async()=>{N("");try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const p=await q(i,l);await navigator.clipboard.write([new ClipboardItem({"image/png":p})]),N(e("copiedImage"))}catch{N(e("copyFailed"))}},S=()=>{u&&U(new Blob([u],{type:"image/svg+xml;charset=utf-8"}),`${b}-diagram.svg`)},M=async()=>{N("");try{const p=await q(i,l);U(p,`${b}-diagram.png`)}catch{N(e("copyFailed"))}},B=p=>{if(!p.ctrlKey&&!p.metaKey)return;p.preventDefault();const g=p.deltaY<0?j:-j;C((s==="fit"?1:d)+g)},A=p=>{if(p.button!==0||s==="fit")return;const g=a.current;if(g&&!(g.scrollWidth<=g.clientWidth&&g.scrollHeight<=g.clientHeight)){n.current={x:p.clientX,y:p.clientY,left:g.scrollLeft,top:g.scrollTop},o(!0);try{g.setPointerCapture(p.pointerId)}catch{}}},P=p=>{const g=n.current,G=a.current;!g||!G||(G.scrollLeft=g.left-(p.clientX-g.x),G.scrollTop=g.top-(p.clientY-g.y))},D=p=>{if(n.current){n.current=null,o(!1);try{a.current?.releasePointerCapture(p.pointerId)}catch{}}},_=s==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${R}))`}:m.width>0?{width:`${Math.round(m.width*d)}px`}:{width:`min(calc(${Math.round(d*100)}cqw - 56px), calc((${Math.round(d*100)}cqh - 96px) * ${R}))`},O=(p,g,G,X)=>y?t(y,{variant:"ghost",size:"sm",icon:t(T,{Comp:g,fallback:G,size:14}),"aria-label":p,onClick:X},t("span",{className:"dsh-diagram-lightbox-btn-text"},p)):t("button",{type:"button",className:"dsh-diagram-icon-btn",title:p,"aria-label":p,onClick:X},t(T,{Comp:g,fallback:G,size:14})),F=f.useMemo(()=>({controls:e("zoom"),out:e("zoomOut"),into:e("zoomIn"),menu:e("zoom"),value:p=>`${Math.round(p)}%`}),[e]),I=f.useMemo(()=>({label:e("fit"),selected:s==="fit",onSelect:k}),[e,s,k]),V=f.useCallback(()=>{},[]),Z=t("div",{className:"dsh-diagram-lightbox-shell"},t("div",{className:"dsh-diagram-lightbox-bar"},t("h2",{className:"dsh-diagram-lightbox-title"},c),t("div",{className:"dsh-diagram-lightbox-tools"},w&&t("span",{className:"dsh-diagram-toast",role:"status"},w),O(e("copyImage"),x?.IconCopyOutlineRegular,"PNG",L),O(e("downloadPng"),x?.IconDownloadOutlineRegular,"PNG",M),u&&O(e("downloadSvg"),x?.IconDownloadOutlineRegular,"SVG",S),t(K,{label:e("close")},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":e("close"),onClick:h},t(T,{Comp:x?.IconCloseOutlineRegular,fallback:"\xD7",size:16}))))),t("div",{className:"dsh-diagram-lightbox-stage"},t("div",{ref:a,className:"dsh-diagram-viewport","data-pannable":s!=="fit","data-dragging":W,tabIndex:0,role:"region","aria-label":`${c} \xB7 ${e("enlarge")}`,onWheel:B,onPointerDown:A,onPointerMove:P,onPointerUp:D,onPointerCancel:D},t("div",{className:"dsh-diagram-sheet"},t("div",{className:"dsh-diagram-sheet-frame","data-paper":l},t("img",{src:i,alt:c,style:_,draggable:!1})))),E?t(E,{zoom:d,fit:I,labels:F,visible:!0,onZoom:C,onActiveChange:V}):t("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":e("zoom")},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":e("zoomOut"),onClick:()=>C((s==="fit"?1:d)-j)},"\u2212"),t("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:k},s==="fit"?e("fit"):`${Math.round(d*100)}%`),t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":e("zoomIn"),onClick:()=>C((s==="fit"?1:d)+j)},"+"))));return v?t(v,{open:!0,headless:!0,title:`${c} \xB7 ${e("enlarge")}`,closeLabel:e("close"),className:"dsh-diagram-lightbox",onClose:h},Z):Z}function ge(){const i=document.currentScript.nonce,u=c=>{if(typeof c!="string")return"";const l=c.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const m=new DOMParser().parseFromString(l,"image/svg+xml");if(m.querySelector("parsererror"))return l;const e=m.documentElement;if(!e||e.localName.toLowerCase()!=="svg")return l;e.getAttribute("xmlns")||e.setAttribute("xmlns","http://www.w3.org/2000/svg");const h=e.getAttribute("viewBox");if(h){const s=h.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s[2]>0&&s[3]>0&&s.every(Number.isFinite)){const r=e.getAttribute("width"),d=e.getAttribute("height");(!r||r.endsWith("%"))&&e.setAttribute("width",String(Math.ceil(s[2]))),(!d||d.endsWith("%"))&&e.setAttribute("height",String(Math.ceil(s[3])));const z=e.getAttribute("style");if(z&&/max-width\s*:/i.test(z)){const w=z.replace(/max-width\s*:[^;]+;?/gi,"").trim();w?e.setAttribute("style",w):e.removeAttribute("style")}}}return new XMLSerializer().serializeToString(e)}catch{return l}},b=(c,l)=>{const m=l||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return c==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:m,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:m,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function c(l){if(l.source!==window.parent||!l.ports[0])return;window.removeEventListener("message",c);const m=l.ports[0],{library:e,engine:h}=l.data;let s=null,r=null;try{const d=document.createElement("script");d.nonce=i,d.textContent=e,document.head.append(d),m.postMessage({ready:!0})}catch(d){m.postMessage({ready:!1,error:String(d?.message||d).slice(0,360)}),m.close();return}m.addEventListener("message",async({data:d})=>{const{id:z,code:w,scheme:N,font:W}=d;try{let o;if(h==="mermaid"){const a=`${N}\0${W||""}`;r!==a&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:b(N,W),flowchart:{useMaxWidth:!0,padding:14,nodeSpacing:40,rankSpacing:44,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:44,boxMargin:10,messageMargin:32},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),r=a);const n=`diagram-${z}`;try{o=(await window.mermaid.render(n,w,document.body)).svg}finally{document.getElementById(n)?.remove(),document.getElementById(`d${n}`)?.remove()}}else if(h==="graphviz")s||(s=window.Viz.instance()),o=(await s).renderString(w,{format:"svg"});else{const a=JSON.parse(w);if(!a||typeof a!="object"||Array.isArray(a)||!("series"in a||"baseOption"in a))throw new Error("Expected an ECharts option object with series or baseOption");const n=window.echarts.init(null,N==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{n.setOption({backgroundColor:"transparent",...a,animation:!1}),o=n.renderToSVGString()}finally{n.dispose()}}m.postMessage({id:z,svg:u(o)})}catch(o){m.postMessage({id:z,error:String(o?.message||o).slice(0,360)})}}),m.start()})}function ue(){const i=new Map,u=new Map,b=new Map;let c=null,l=1,m=!1;const e=()=>(c?.isConnected||(c=document.createElement("div"),c.className="dsh-diagram-stage",c.setAttribute("aria-hidden","true"),document.body.append(c)),c),h=o=>{const a=i.get(o);if(a!==void 0)return i.delete(o),i.set(o,a),a},s=(o,a)=>{if(i.delete(o),i.set(o,a),i.size>de){const n=i.keys().next().value;n!==void 0&&i.delete(n)}},r=o=>{let a=b.get(o);return a||(a=Y.async(`./client.${o}.js`).catch(n=>{throw b.delete(o),n}),b.set(o,a)),a},d=o=>{const a=u.get(o);a&&(u.delete(o),a.destroyed=!0,a.port1?.close(),a.port2?.close(),a.frame?.remove())},z=async(o,a,n)=>{const v=await r(o);if(m||n.destroyed)throw new Error(a);const y=document.createElement("iframe");y.sandbox="allow-scripts",y.tabIndex=-1,y.setAttribute("aria-hidden","true");const E=Array.from(crypto.getRandomValues(new Uint32Array(4)),S=>S.toString(16).padStart(8,"0")).join(""),R=`default-src 'none'; script-src 'nonce-${E}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;y.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${R}"><body><script nonce="${E}">(${ge.toString()})();<\/script>`;const{port1:C,port2:k}=new MessageChannel,L={frame:y,port1:C,port2:k};return await new Promise((S,M)=>{const B=setTimeout(()=>M(new Error(a)),2e4),A=({data:P})=>{clearTimeout(B),m||n.destroyed?M(new Error(a)):P?.ready?S():M(new Error(P?.error||"Renderer failed to initialize"))};C.addEventListener("message",A,{once:!0}),C.start(),y.addEventListener("load",()=>{if(m||n.destroyed){clearTimeout(B),M(new Error(a));return}try{y.contentWindow.postMessage({engine:o,library:v},"*",[k])}catch(P){clearTimeout(B),M(P)}},{once:!0}),e().append(y)}).catch(S=>{throw C.close(),k.close(),y.remove(),S}),L},w=(o,a)=>{let n=u.get(o);return(!n||n.destroyed)&&(n={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},u.set(o,n),n.pending=z(o,a,n).then(v=>{if(m||n.destroyed||u.get(o)!==n)throw v.port1.close(),v.port2.close(),v.frame.remove(),new Error(a);return n.frame=v.frame,n.port1=v.port1,n.port2=v.port2,n.pending=null,n}).catch(v=>{throw u.get(o)===n&&u.delete(o),v})),n};return{getCached:h,render:(o,a,n,v,y,E)=>{const R=`${o}\0${n}\0${v}\0${a}`,C=h(R);if(C!==void 0)return Promise.resolve(C);const k=w(o,E),L=async()=>{if(y.aborted)throw y.reason;const M=k.pending?await k.pending:k;if(M.destroyed)throw new Error(E);if(y.aborted)throw y.reason;const B=l++;return await new Promise((A,P)=>{const D=()=>{clearTimeout(F),y.removeEventListener("abort",_),M.port1.removeEventListener("message",O)},_=()=>{D(),P(y.reason)},O=({data:I})=>{I?.id===B&&(D(),typeof I.svg=="string"&&I.svg?(s(R,I.svg),A(I.svg)):P(new Error(I?.error||"Renderer failed")))},F=setTimeout(()=>{D(),d(o),P(new Error(E))},2e4);y.addEventListener("abort",_,{once:!0}),M.port1.addEventListener("message",O);try{M.port1.postMessage({id:B,code:a,scheme:n,font:v})}catch(I){D(),d(o),P(I)}})},S=k.queue.then(L,L);return k.queue=S.catch(()=>{}),S},dispose:()=>{m=!0;for(const o of u.keys())d(o);u.clear(),i.clear(),c?.remove(),c=null}}}return{inject:["slots","locale","theme"],apply(i){i.effect(()=>i.locale.register(te,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG"}})),i.effect(()=>{if(typeof document>"u")return;const e=document.createElement("style");return e.textContent=le,document.head.append(e),()=>e.remove()});const u=ue();i.effect(()=>()=>u.dispose(),"diagram-preview: renderer pool");const b={getSnapshot:()=>i.theme.getTheme(),subscribe:e=>i.on("theme/change",e)},c=e=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(e)}`;function l({lang:e,code:h,children:s,t:r,scheme:d,themeRevision:z}){const w=re[e],N=f.useMemo(()=>ce(),[d,z]),[W,o]=f.useState(!1),[a,n]=f.useState(null),[v,y]=f.useState(!1),[E,R]=f.useState(!1),[C,k]=f.useState(""),L=f.useRef(null),[S,M]=f.useState(()=>w==="svg"?ae(h):u.getCached(`${w}\0${d}\0${N}\0${h}`)??""),B=S?c(S):"",[A,P]=f.useState(""),[D,_]=f.useReducer($=>$+1,0);f.useEffect(()=>{if(P(""),w==="svg"){M(ae(h));return}const $=u.getCached(`${w}\0${d}\0${N}\0${h}`);if($!==void 0){M($);return}const H=new AbortController,{signal:J}=H;return u.render(w,h,d,N,J,r("timeout")).then(Q=>{J.aborted||M(Q)}).catch(Q=>{J.aborted||P(Q?.message||r("invalid"))}),()=>H.abort()},[w,h,d,N,D,r]),f.useEffect(()=>{if(!E)return;const $=setTimeout(()=>R(!1),1200);return()=>clearTimeout($)},[E]),f.useEffect(()=>{if(!C)return;const $=setTimeout(()=>k(""),2200);return()=>clearTimeout($)},[C]);const O=W||!!A,F=ie[w],I=w==="svg"||w==="graphviz",V=x?.Menu;function Z(){o(!1),A&&(P(""),M(""),_())}const p=()=>{n({width:L.current?.naturalWidth||0,height:L.current?.naturalHeight||0})},g=()=>{me(h).then($=>{$&&R(!0)})},G=async $=>{if(y(!1),$==="svg"){if(!S)return;U(new Blob([S],{type:"image/svg+xml;charset=utf-8"}),`${w}-diagram.svg`);return}if($==="png"){try{const H=await q(B,I);U(H,`${w}-diagram.png`)}catch{k(r("copyFailed"))}return}if($==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const H=await q(B,I);await navigator.clipboard.write([new ClipboardItem({"image/png":H})]),k(r("copiedImage"))}catch{k(r("copyFailed"))}},X=f.useMemo(()=>[{id:"copy-png",label:r("copyImage"),icon:t(T,{Comp:x?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:r("downloadPng"),icon:t(T,{Comp:x?.IconDownloadOutlineRegular,fallback:"P",size:14})},...S?[{id:"svg",label:r("downloadSvg"),icon:t(T,{Comp:x?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[r,S]),oe=t(K,{label:r("export"),disabled:v},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":r("export"),"aria-haspopup":V?"menu":void 0,"aria-expanded":V?v:void 0,onClick:()=>{V?y($=>!$):G("svg")}},t(T,{Comp:x?.IconDownloadOutlineRegular,fallback:"\u2193",size:14})));return t("section",{className:"dsh-diagram","aria-label":F},t("header",{className:"dsh-diagram-header"},t("span",{className:"dsh-diagram-title"},e||F),t("div",{className:"dsh-diagram-actions"},C&&t("span",{className:"dsh-diagram-toast",role:"status"},C),t("div",{className:"dsh-diagram-segment",role:"group","aria-label":F},t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!O,onClick:Z},r("preview")),t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":O,onClick:()=>o(!0)},r("code"))),t("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!O&&B&&(V?t(V,{open:v,anchor:oe,items:X,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:G,onClose:()=>y(!1)}):oe),!O&&B&&t(K,{label:r("enlarge")},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":r("enlarge"),"aria-haspopup":"dialog",onClick:p},t(T,{Comp:x?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}))),t(K,{label:r(E?"copiedCode":"copyCode")},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":r(E?"copiedCode":"copyCode"),onClick:g},t(T,{Comp:E?x?.IconCheckOutlineRegular:x?.IconCopyOutlineRegular,fallback:E?"\u2713":"\u29C9",size:14}))))),A&&t("div",{className:"dsh-diagram-error",role:"status","data-failed":""},t("div",{className:"dsh-diagram-error-main"},t("span",{className:"dsh-diagram-error-icon"},t(T,{Comp:x?.IconWarningOutlineRegular,fallback:"!",size:14})),t("span",{className:"dsh-diagram-error-text"},`${r("failed")} ${A}`)),t(K,{label:r("retry")},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":r("retry"),onClick:Z},t(T,{Comp:x?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14})))),O?t("div",{className:"dsh-diagram-code"},s):B?t("div",{className:"dsh-diagram-body"},t("button",{type:"button",className:"dsh-diagram-canvas","data-paper":I,"aria-label":`${F} \xB7 ${r("enlarge")}`,"aria-haspopup":"dialog",onClick:p},t("img",{ref:L,src:B,alt:F,onError:()=>P(r("invalid"))}))):t("div",{className:"dsh-diagram-loading",role:"status"},t("span",{className:"dsh-diagram-spin"},t(T,{Comp:x?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),t("span",null,r("loading"))),a!==null&&t(pe,{title:F,picture:B,svgText:S,engine:w,paper:I,natural:a,t:r,dismiss:()=>n(null)}))}function m(e){const h=typeof e.useTheme=="function"?e.useTheme(z=>`${z.active.colorScheme}\0${z.revision??0}`):`${i.theme.getTheme()?.active?.colorScheme??"light"}\0${i.theme.getTheme()?.revision??0}`;if(e.streaming)return e.children;const s=h.indexOf("\0"),r=s>0?h.slice(0,s):"light",d=s>0?h.slice(s+1):"0";return t(l,{...e,scheme:r,themeRevision:d,key:`${e.lang}:${e.code}`})}i.slots.inject(ee,()=>Object.keys(re).map(e=>i.slots.register({name:ee,key:e,id:"dsh-diagram-preview",locale:te,inject:()=>({hooks:{theme:b}})},m)))}}}});
