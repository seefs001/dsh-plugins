window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(ee){const l=ee("react");let w=null;try{w=ee("@deepseek-ai/dsh-client-ui-primitives")}catch{}const o=l.createElement,te="conversation.chat.markdown.fence",re="diagramPreview",ae={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},we={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},ye=.25,xe=4,q=.25,ve=64,Ce=25,ke=12,Se=new Set(["math","action-card"]),Ee=/<br\s*\/?>/i,Me=/^<br\s*\/?>$/i,Te=new Set(["div","blockquote","ul","ol","li","section"]),ze=new Set(["table","thead","tbody","tfoot","tr"]),Be=new Set(["th","td"]),Ne=new Set(["code","pre","svg","math","script","style"]);function Re(){try{if(typeof document>"u"||!document.body)return"";const e=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return e||getComputedStyle(document.body).fontFamily||""}catch{return""}}function ue(e){if(typeof e!="string")return"";const t=e.trim();if(!t)return"";const c=t.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return c;try{const a=new DOMParser().parseFromString(c,"image/svg+xml");if(a.querySelector("parsererror"))return c;const i=a.documentElement;if(!i||i.localName.toLowerCase()!=="svg")return c;i.getAttribute("xmlns")||i.setAttribute("xmlns","http://www.w3.org/2000/svg");const p=i.getAttribute("viewBox");if(p){const n=p.trim().split(/[\s,]+/).map(Number);if(n.length===4&&n[2]>0&&n[3]>0&&n.every(Number.isFinite)){const u=i.getAttribute("width"),d=i.getAttribute("height");(!u||u.endsWith("%"))&&i.setAttribute("width",String(Math.ceil(n[2]))),(!d||d.endsWith("%"))&&i.setAttribute("height",String(Math.ceil(n[3])));const b=i.getAttribute("style");if(b&&/max-width\s*:/i.test(b)){const r=b.replace(/max-width\s*:[^;]+;?/gi,"").trim();r?i.setAttribute("style",r):i.removeAttribute("style")}}}return new XMLSerializer().serializeToString(i)}catch{return c}}function Le(e){return w?.writeClipboard?w.writeClipboard(e):navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function J(e,t){return new Promise((c,a)=>{const i=new Image;i.addEventListener("load",()=>{const p=Math.max(1,i.naturalWidth||800),n=Math.max(1,i.naturalHeight||600),u=Math.min(2,4096/Math.max(p,n)),d=document.createElement("canvas");d.width=Math.round(p*u),d.height=Math.round(n*u);const b=d.getContext("2d");if(!b){a(new Error("Canvas unavailable"));return}t&&(b.fillStyle="#ffffff",b.fillRect(0,0,d.width,d.height)),b.scale(u,u),b.drawImage(i,0,0,p,n),d.toBlob(r=>r?c(r):a(new Error("PNG export failed")),"image/png")},{once:!0}),i.addEventListener("error",()=>a(new Error("Image decode failed")),{once:!0}),i.src=e})}function Q(e,t){const c=URL.createObjectURL(e),a=document.createElement("a");a.href=c,a.download=t,document.body.append(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(c),1e3)}function ge({label:e,disabled:t=!1,side:c="top",children:a}){const i=w?.Tooltip;return i&&l.isValidElement(a)?o(i,{label:e,disabled:t,side:c,portal:!0},a):a}function U({label:e,icon:t,onClick:c,disabled:a,tipDisabled:i=!1,side:p="top",...n}){const u=w?.Button,d=u?o(u,{variant:"ghost",size:"sm",className:"dsh-diagram-icon-btn",icon:t,disabled:a,"aria-label":e,title:w?.Tooltip?void 0:e,onClick:c,...n}):o("button",{type:"button",className:"dsh-diagram-icon-btn",disabled:a,"aria-label":e,title:e,onClick:c,...n},t);return o(ge,{label:e,disabled:i,side:p},d)}function me(e,t){if(!e)return null;const c=w?.Toast;return c?o(c,{key:e.id,text:e.text,tone:e.tone,icon:e.tone==="success"?void 0:o(R,{Comp:w?.IconWarningOutlineRegular,fallback:"!",size:16}),holdMs:2200,onDone:t}):null}function Ie(e){if(typeof e!="string"||!e)return 0;const t=e.endsWith(`
`)?e.length-1:e.length;if(t<=0)return 0;let c=1;for(let a=0;a<t;a++)e.charCodeAt(a)===10&&c++;return c}function R({Comp:e,fallback:t,size:c=14}){return e?o(e,{size:c,"aria-hidden":"true"}):o("span",{"aria-hidden":"true"},t)}function Ae({picture:e,svgText:t,engine:c,title:a,paper:i,natural:p,t:n,dismiss:u}){const[d,b]=l.useState("fit"),[r,y]=l.useState(1),[v,E]=l.useState(null),[C,s]=l.useState(!1),g=l.useRef(null),m=l.useRef(null),k=l.useRef(0),x=w?.Modal,I=w?.Button,T=w?.ZoomControls,L=p.width>0&&p.height>0?p.width/p.height:1,B=l.useCallback((f,h)=>{E({id:++k.current,text:f,tone:h})},[]),O=l.useCallback(()=>E(null),[]);l.useEffect(()=>{if(!v||w?.Toast)return;const f=setTimeout(O,2500);return()=>clearTimeout(f)},[v,O]);const S=l.useCallback(f=>{const h=Math.round(Math.min(xe,Math.max(ye,f))*100)/100;b("scale"),y(h)},[]),M=l.useCallback(()=>{b("fit"),y(1)},[]);l.useEffect(()=>{const f=h=>{h.defaultPrevented||h.metaKey||h.ctrlKey||h.altKey||(h.key==="+"||h.key==="="?(h.preventDefault(),S((d==="fit"?1:r)+q)):h.key==="-"?(h.preventDefault(),S((d==="fit"?1:r)-q)):h.key==="0"&&(h.preventDefault(),M()))};return window.addEventListener("keydown",f),()=>window.removeEventListener("keydown",f)},[S,M,d,r]);const P=async()=>{E(null);try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const f=await J(e,i);await navigator.clipboard.write([new ClipboardItem({"image/png":f})]),B(n("copiedImage"),"success")}catch{B(n("copyFailed"))}},G=()=>{t&&Q(new Blob([t],{type:"image/svg+xml;charset=utf-8"}),`${c}-diagram.svg`)},A=async()=>{E(null);try{const f=await J(e,i);Q(f,`${c}-diagram.png`)}catch{B(n("copyFailed"))}},D=f=>{if(!f.ctrlKey&&!f.metaKey)return;f.preventDefault();const h=f.deltaY<0?q:-q;S((d==="fit"?1:r)+h)},$=f=>{if(f.button!==0||d==="fit")return;const h=g.current;if(h&&!(h.scrollWidth<=h.clientWidth&&h.scrollHeight<=h.clientHeight)){m.current={x:f.clientX,y:f.clientY,left:h.scrollLeft,top:h.scrollTop},s(!0);try{h.setPointerCapture(f.pointerId)}catch{}}},W=f=>{const h=m.current,F=g.current;!h||!F||(F.scrollLeft=h.left-(f.clientX-h.x),F.scrollTop=h.top-(f.clientY-h.y))},_=f=>{if(m.current){m.current=null,s(!1);try{g.current?.releasePointerCapture(f.pointerId)}catch{}}},N=d==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${L}))`}:p.width>0?{width:`${Math.round(p.width*r)}px`}:{width:`min(calc(${Math.round(r*100)}cqw - 56px), calc((${Math.round(r*100)}cqh - 96px) * ${L}))`},V=(f,h,F,Y)=>o(ge,{label:f,side:"bottom"},I?o(I,{variant:"ghost",size:"sm",icon:o(R,{Comp:h,fallback:F,size:14}),"aria-label":f,onClick:Y},o("span",{className:"dsh-diagram-lightbox-btn-text"},f)):o("button",{type:"button",className:"dsh-diagram-icon-btn",title:f,"aria-label":f,onClick:Y},o(R,{Comp:h,fallback:F,size:14}))),de=l.useMemo(()=>({controls:n("zoom"),out:n("zoomOut"),into:n("zoomIn"),menu:n("zoom"),value:f=>`${Math.round(f)}%`}),[n]),le=l.useMemo(()=>({label:n("fit"),selected:d==="fit",onSelect:M}),[n,d,M]),X=l.useCallback(()=>{},[]),K=o("div",{className:"dsh-diagram-lightbox-shell"},o("div",{className:"dsh-diagram-lightbox-bar"},o("h2",{className:"dsh-diagram-lightbox-title"},a),o("div",{className:"dsh-diagram-lightbox-tools"},V(n("copyImage"),w?.IconCopyOutlineRegular,"PNG",P),V(n("downloadPng"),w?.IconDownloadOutlineRegular,"PNG",A),t&&V(n("downloadSvg"),w?.IconDownloadOutlineRegular,"SVG",G),U({label:n("close"),icon:o(R,{Comp:w?.IconCloseOutlineRegular,fallback:"\xD7",size:16}),side:"bottom",onClick:u}))),o("div",{className:"dsh-diagram-lightbox-stage"},o("div",{ref:g,className:"dsh-diagram-viewport","data-pannable":d!=="fit","data-dragging":C,tabIndex:0,role:"region","aria-label":`${a} \xB7 ${n("enlarge")}`,onWheel:D,onPointerDown:$,onPointerMove:W,onPointerUp:_,onPointerCancel:_},o("div",{className:"dsh-diagram-sheet"},o("div",{className:"dsh-diagram-sheet-frame","data-paper":i},o("img",{src:e,alt:a,style:N,draggable:!1})))),T?o(T,{zoom:r,fit:le,labels:de,visible:!0,onZoom:S,onActiveChange:X}):o("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":n("zoom")},o("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":n("zoomOut"),onClick:()=>S((d==="fit"?1:r)-q)},"\u2212"),o("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:M},d==="fit"?n("fit"):`${Math.round(r*100)}%`),o("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":n("zoomIn"),onClick:()=>S((d==="fit"?1:r)+q)},"+")))),H=me(v,O);return x?o(l.Fragment,null,o(x,{open:!0,headless:!0,title:`${a} \xB7 ${n("enlarge")}`,closeLabel:n("close"),className:"dsh-diagram-lightbox",onClose:u},K),H):o(l.Fragment,null,K,H)}function Oe(){const e=document.currentScript.nonce,t=a=>{if(typeof a!="string")return"";const i=a.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const p=new DOMParser().parseFromString(i,"image/svg+xml");if(p.querySelector("parsererror"))return i;const n=p.documentElement;if(!n||n.localName.toLowerCase()!=="svg")return i;n.getAttribute("xmlns")||n.setAttribute("xmlns","http://www.w3.org/2000/svg");const u=n.getAttribute("viewBox");if(u){const d=u.trim().split(/[\s,]+/).map(Number);if(d.length===4&&d[2]>0&&d[3]>0&&d.every(Number.isFinite)){const b=n.getAttribute("width"),r=n.getAttribute("height");(!b||b.endsWith("%"))&&n.setAttribute("width",String(Math.ceil(d[2]))),(!r||r.endsWith("%"))&&n.setAttribute("height",String(Math.ceil(d[3])));const y=n.getAttribute("style");if(y&&/max-width\s*:/i.test(y)){const v=y.replace(/max-width\s*:[^;]+;?/gi,"").trim();v?n.setAttribute("style",v):n.removeAttribute("style")}}}return new XMLSerializer().serializeToString(n)}catch{return i}},c=(a,i)=>{const p=i||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return a==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:p,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:p,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function a(i){if(i.source!==window.parent||!i.ports[0])return;window.removeEventListener("message",a);const p=i.ports[0],{library:n,engine:u}=i.data;let d=null,b=null;try{const r=document.createElement("script");r.nonce=e,r.textContent=n,document.head.append(r),p.postMessage({ready:!0})}catch(r){p.postMessage({ready:!1,error:String(r?.message||r).slice(0,360)}),p.close();return}p.addEventListener("message",async({data:r})=>{const{id:y,code:v,scheme:E,font:C}=r;try{let s;if(u==="mermaid"){const g=`${E}\0${C||""}`;b!==g&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:c(E,C),flowchart:{useMaxWidth:!0,padding:14,nodeSpacing:40,rankSpacing:44,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:44,boxMargin:10,messageMargin:32},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),b=g);const m=`diagram-${y}`;try{s=(await window.mermaid.render(m,v,document.body)).svg}finally{document.getElementById(m)?.remove(),document.getElementById(`d${m}`)?.remove()}}else if(u==="graphviz")d||(d=window.Viz.instance()),s=(await d).renderString(v,{format:"svg"});else{const g=JSON.parse(v);if(!g||typeof g!="object"||Array.isArray(g)||!("series"in g||"baseOption"in g))throw new Error("Expected an ECharts option object with series or baseOption");const m=window.echarts.init(null,E==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{m.setOption({backgroundColor:"transparent",...g,animation:!1}),s=m.renderToSVGString()}finally{m.dispose()}}p.postMessage({id:y,svg:t(s)})}catch(s){p.postMessage({id:y,error:String(s?.message||s).slice(0,360)})}}),p.start()})}function Pe(){const e=new Map,t=new Map,c=new Map;let a=null,i=1,p=!1;const n=()=>(a?.isConnected||(a=document.createElement("div"),a.className="dsh-diagram-stage",a.setAttribute("aria-hidden","true"),document.body.append(a)),a),u=s=>{const g=e.get(s);if(g!==void 0)return e.delete(s),e.set(s,g),g},d=(s,g)=>{if(e.delete(s),e.set(s,g),e.size>ve){const m=e.keys().next().value;m!==void 0&&e.delete(m)}},b=s=>{let g=c.get(s);return g||(g=ee.async(`./client.${s}.js`).catch(m=>{throw c.delete(s),m}),c.set(s,g)),g},r=s=>{const g=t.get(s);g&&(t.delete(s),g.destroyed=!0,g.port1?.close(),g.port2?.close(),g.frame?.remove())},y=async(s,g,m)=>{const k=await b(s);if(p||m.destroyed)throw new Error(g);const x=document.createElement("iframe");x.sandbox="allow-scripts",x.tabIndex=-1,x.setAttribute("aria-hidden","true");const I=Array.from(crypto.getRandomValues(new Uint32Array(4)),S=>S.toString(16).padStart(8,"0")).join(""),T=`default-src 'none'; script-src 'nonce-${I}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;x.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${T}"><body><script nonce="${I}">(${Oe.toString()})();<\/script>`;const{port1:L,port2:B}=new MessageChannel,O={frame:x,port1:L,port2:B};return await new Promise((S,M)=>{const P=setTimeout(()=>M(new Error(g)),2e4),G=({data:A})=>{clearTimeout(P),p||m.destroyed?M(new Error(g)):A?.ready?S():M(new Error(A?.error||"Renderer failed to initialize"))};L.addEventListener("message",G,{once:!0}),L.start(),x.addEventListener("load",()=>{if(p||m.destroyed){clearTimeout(P),M(new Error(g));return}try{x.contentWindow.postMessage({engine:s,library:k},"*",[B])}catch(A){clearTimeout(P),M(A)}},{once:!0}),n().append(x)}).catch(S=>{throw L.close(),B.close(),x.remove(),S}),O},v=(s,g)=>{let m=t.get(s);return(!m||m.destroyed)&&(m={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},t.set(s,m),m.pending=y(s,g,m).then(k=>{if(p||m.destroyed||t.get(s)!==m)throw k.port1.close(),k.port2.close(),k.frame.remove(),new Error(g);return m.frame=k.frame,m.port1=k.port1,m.port2=k.port2,m.pending=null,m}).catch(k=>{throw t.get(s)===m&&t.delete(s),k})),m};return{getCached:u,render:(s,g,m,k,x,I)=>{const T=`${s}\0${m}\0${k}\0${g}`,L=u(T);if(L!==void 0)return Promise.resolve(L);const B=v(s,I),O=async()=>{if(x.aborted)throw x.reason;const M=B.pending?await B.pending:B;if(M.destroyed)throw new Error(I);if(x.aborted)throw x.reason;const P=i++;return await new Promise((G,A)=>{const D=()=>{clearTimeout(_),x.removeEventListener("abort",$),M.port1.removeEventListener("message",W)},$=()=>{D(),A(x.reason)},W=({data:N})=>{N?.id===P&&(D(),typeof N.svg=="string"&&N.svg?(d(T,N.svg),G(N.svg)):A(new Error(N?.error||"Renderer failed")))},_=setTimeout(()=>{D(),r(s),A(new Error(I))},2e4);x.addEventListener("abort",$,{once:!0}),M.port1.addEventListener("message",W);try{M.port1.postMessage({id:P,code:g,scheme:m,font:k})}catch(N){D(),r(s),A(N)}})},S=B.queue.then(O,O);return B.queue=S.catch(()=>{}),S},dispose:()=>{p=!0;for(const s of t.keys())r(s);t.clear(),e.clear(),a?.remove(),a=null}}}function Z(e,t){return Array.isArray(t)&&t.length>0?l.cloneElement(e,void 0,...t):l.cloneElement(e,void 0,t)}function oe(e,t){let c=!1,a=null;for(let i=0;i<e.length;i+=1){const p=e[i],n=t(p,i);n!==p&&!c&&(c=!0,a=e.slice(0,i)),c&&a.push(n)}return c?a:e}function ie(e,t,c){if(typeof e=="string")return Me.test(e)?o(l.Fragment,c!==void 0?{key:c}:null,o("br"),`
`):e;if(Array.isArray(e))return oe(e,(p,n)=>ie(p,t,`dsh-tbr-${n}`));if(!l.isValidElement(e)||typeof e.type=="string"&&Ne.has(e.type)||e.props?.dangerouslySetInnerHTML!=null||e.props?.children==null)return e;if(t.has(e))return t.get(e);const a=ie(e.props.children,t),i=a===e.props.children?e:Z(e,a);return t.set(e,i),i}function ne(e,t,c){if(Array.isArray(e))return oe(e,i=>ne(i,t,c));if(!l.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let a=e;if(typeof e.type=="string"&&Be.has(e.type)){const i=ie(e.props.children,c);i!==e.props.children&&(a=Z(e,i))}else if(e.type===l.Fragment||typeof e.type=="string"&&ze.has(e.type)){const i=ne(e.props.children,t,c);i!==e.props.children&&(a=Z(e,i))}return t.set(e,a),a}function se(e,t,c,a){if(Array.isArray(e)){if(t.has(e))return t.get(e);const p=oe(e,n=>se(n,t,c,a));return t.set(e,p),p}if(!l.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let i=e;if(e.type==="table")i=ne(e,c,a);else if(e.type===l.Fragment||typeof e.type=="string"&&Te.has(e.type)){const p=se(e.props.children,t,c,a);p!==e.props.children&&(i=Z(e,p))}return t.set(e,i),i}function $e(e){const t=e?.MarkdownText;if(!t||typeof t!="object"||typeof t.type!="function")return;const c=Object.getOwnPropertyDescriptor(t,"type");if(c&&!c.writable&&!c.set)return;const a=t.type;if(a.__dshTableBrPatched)return;const i=new WeakMap,p=new WeakMap,n=new WeakMap;function u(...d){const b=d[0],r=a.apply(this,d);if(b?.omitHtml||typeof b?.text=="string"&&(!b.text.includes("|")||!Ee.test(b.text))||!l.isValidElement(r)||r.props?.children==null)return r;const y=se(r.props.children,i,p,n);return y===r.props.children?r:Z(r,y)}return u.__dshTableBrPatched=!0,(a.displayName||a.name)&&(u.displayName=a.displayName||a.name),t.type=u,()=>{t.type===u&&(t.type=a)}}return{inject:["slots","locale","theme"],apply(e){e.effect(()=>e.locale.register(re,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801"}}));const t=Pe();e.effect(()=>()=>t.dispose(),"diagram-preview: renderer pool"),e.effect(()=>$e(w),"diagram-preview: markdown table br");const c={getSnapshot:()=>e.theme.getTheme(),subscribe:u=>e.on("theme/change",u)},a=u=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(u)}`;function i({lang:u,code:d,children:b,t:r,scheme:y,themeRevision:v,reserveHeight:E}){const C=ae[u],s=E>0?Math.min(440,Math.max(112,Math.round(E))):void 0,[g,m]=l.useState(!1),k=l.useMemo(()=>Re(),[y,v]),[x,I]=l.useState(!1),[T,L]=l.useState(null),[B,O]=l.useState(!1),[S,M]=l.useState(!1),[P,G]=l.useState(null),A=l.useRef(0),D=l.useRef(null),[$,W]=l.useState(()=>C==="svg"?ue(d):t.getCached(`${C}\0${y}\0${k}\0${d}`)??""),_=$?a($):"",[N,V]=l.useState(""),[de,le]=l.useReducer(z=>z+1,0);l.useEffect(()=>{if(V(""),C==="svg"){W(ue(d));return}const z=t.getCached(`${C}\0${y}\0${k}\0${d}`);if(z!==void 0){W(z);return}const j=new AbortController,{signal:ce}=j;return t.render(C,d,y,k,ce,r("timeout")).then(pe=>{ce.aborted||W(pe)}).catch(pe=>{ce.aborted||V(pe?.message||r("invalid"))}),()=>j.abort()},[C,d,y,k,de,r]),l.useEffect(()=>{if(!S)return;const z=setTimeout(()=>M(!1),1200);return()=>clearTimeout(z)},[S]);const X=l.useCallback((z,j)=>{G({id:++A.current,text:z,tone:j})},[]),K=l.useCallback(()=>G(null),[]);l.useEffect(()=>{if(!P||w?.Toast)return;const z=setTimeout(K,2200);return()=>clearTimeout(z)},[P,K]);const H=x||!!N,f=we[C],h=C==="svg"||C==="graphviz",F=w?.Menu;function Y(){I(!1),N&&(V(""),W(""),le())}const fe=()=>{L({width:D.current?.naturalWidth||0,height:D.current?.naturalHeight||0})},_e=()=>{Le(d).then(z=>{z&&M(!0)})},he=async z=>{if(O(!1),z==="svg"){if(!$)return;Q(new Blob([$],{type:"image/svg+xml;charset=utf-8"}),`${C}-diagram.svg`);return}if(z==="png"){try{const j=await J(_,h);Q(j,`${C}-diagram.png`)}catch{X(r("copyFailed"))}return}if(z==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const j=await J(_,h);await navigator.clipboard.write([new ClipboardItem({"image/png":j})]),X(r("copiedImage"),"success")}catch{X(r("copyFailed"))}},Fe=l.useMemo(()=>[{id:"copy-png",label:r("copyImage"),icon:o(R,{Comp:w?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:r("downloadPng"),icon:o(R,{Comp:w?.IconDownloadOutlineRegular,fallback:"P",size:14})},...$?[{id:"svg",label:r("downloadSvg"),icon:o(R,{Comp:w?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[r,$]),be=U({label:r("export"),icon:o(R,{Comp:w?.IconDownloadOutlineRegular,fallback:"\u2193",size:14}),tipDisabled:B,"aria-haspopup":F?"menu":void 0,"aria-expanded":F?B:void 0,onClick:()=>{F?O(z=>!z):he("svg")}});return o("section",{className:"dsh-diagram","aria-label":f},o("header",{className:"dsh-diagram-header"},o("span",{className:"dsh-diagram-title"},u||f),o("div",{className:"dsh-diagram-actions"},o("div",{className:"dsh-diagram-segment",role:"group","aria-label":f},o("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!H,onClick:Y},r("preview")),o("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":H,onClick:()=>I(!0)},r("code"))),o("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!H&&_&&(F?o(F,{open:B,anchor:be,items:Fe,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:he,onClose:()=>O(!1)}):be),!H&&_&&U({label:r("enlarge"),icon:o(R,{Comp:w?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:fe}),U({label:r(S?"copiedCode":"copyCode"),icon:o(R,{Comp:S?w?.IconCheckOutlineRegular:w?.IconCopyOutlineRegular,fallback:S?"\u2713":"\u29C9",size:14}),onClick:_e}))),N&&o("div",{className:"dsh-diagram-error",role:"status","data-failed":""},o("div",{className:"dsh-diagram-error-main"},o("span",{className:"dsh-diagram-error-icon"},o(R,{Comp:w?.IconWarningOutlineRegular,fallback:"!",size:14})),o("span",{className:"dsh-diagram-error-text"},`${r("failed")} ${N}`)),U({label:r("retry"),icon:o(R,{Comp:w?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14}),onClick:Y})),H?o("div",{className:"dsh-diagram-code"},b):_?o("div",{className:"dsh-diagram-body",style:g||!s?void 0:{minHeight:s,boxSizing:"border-box"}},o("button",{type:"button",className:"dsh-diagram-canvas","data-paper":h,"aria-label":`${f} \xB7 ${r("enlarge")}`,"aria-haspopup":"dialog",onClick:fe},o("img",{ref:D,src:_,alt:f,onLoad:()=>m(!0),onError:()=>V(r("invalid"))}))):o("div",{className:"dsh-diagram-loading",role:"status",style:s?{minHeight:s,boxSizing:"border-box"}:void 0},o("span",{className:"dsh-diagram-spin"},o(R,{Comp:w?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),o("span",null,r("loading"))),T!==null&&o(Ae,{title:f,picture:_,svgText:$,engine:C,paper:h,natural:T,t:r,dismiss:()=>L(null)}),me(P,K))}function p(u){const d=typeof u.useTheme=="function"?u.useTheme(s=>`${s.active.colorScheme}\0${s.revision??0}`):`${e.theme.getTheme()?.active?.colorScheme??"light"}\0${e.theme.getTheme()?.revision??0}`,b=l.useRef(null),r=l.useRef(0);if((l.useLayoutEffect??l.useEffect)(()=>{const s=b.current?.offsetHeight;u.streaming&&s>0&&(r.current=s)}),u.streaming)return o("div",{ref:b,className:"dsh-diagram-stream"},u.children);const v=d.indexOf("\0"),E=v>0?d.slice(0,v):"light",C=v>0?d.slice(v+1):"0";return o(i,{...u,scheme:E,themeRevision:C,reserveHeight:r.current,key:`${u.lang}:${u.code}`})}function n({lang:u,code:d,streaming:b,children:r,t:y}){const v=typeof u=="string"?u.trim().toLowerCase():"",[E,C]=l.useState(!1),s=l.useRef(null),g=l.useMemo(()=>Ie(d),[d]);if(Se.has(v)||Object.hasOwn(ae,v))return r;const m=!b&&g>Ce,k=m&&!E,x=g-ke;return o("div",{ref:s,className:"dsh-code-fold","data-foldable":m?"true":void 0,"data-collapsed":k?"true":void 0},r,m&&o("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":E,"data-text-interaction-exclude":"",onClick:()=>{if(E){const T=s.current;T&&typeof T.getBoundingClientRect=="function"&&T.getBoundingClientRect().top<0&&typeof T.scrollIntoView=="function"&&T.scrollIntoView({block:"nearest"})}C(T=>!T)}},o(R,{Comp:E?w?.IconChevronUpOutlineRegular:w?.IconChevronDownOutlineRegular,fallback:E?"\u25B4":"\u25BE",size:14}),o("span",null,E?y("collapseCode"):y("expandCode",{n:x}))))}e.slots.inject(te,()=>[e.slots.register({name:te,id:"dsh-diagram-preview",order:-10,locale:re},n),...Object.keys(ae).map(u=>e.slots.register({name:te,key:u,id:"dsh-diagram-preview",locale:re,inject:()=>({hooks:{theme:c}})},p))])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
.dsh-diagram-icon-btn.dsh-diagram-icon-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  color: var(--dsw-alias-label-secondary);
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
  background: var(--dsw-static-neutral-00);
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
  max-height: 100%;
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
  background: var(--dsw-static-neutral-00);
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
  border: 0;
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  box-shadow: var(--dsw-elevation-prominent);
}
.dsh-diagram-stage iframe {
  position: absolute;
  left: 0;
  top: 0;
  width: min(960px, 100%);
  max-width: 100%;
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
}
@media (max-width: 600px) {
  [role="presentation"]:has(> .dsh-diagram-lightbox) {
    padding: 0;
  }
  .dsh-diagram-lightbox {
    width: 100vw !important;
    height: 100dvh;
    max-height: 100dvh;
    border-radius: 0 !important;
    border: 0;
  }
  .dsh-diagram-lightbox-shell {
    padding-bottom: env(safe-area-inset-bottom);
    box-sizing: border-box;
  }
  .dsh-diagram-lightbox-bar {
    padding-top: max(10px, env(safe-area-inset-top));
  }
  .dsh-diagram-lightbox-btn-text { display: none; }
  .dsh-diagram-body { padding: 14px 10px; }
}
@media (pointer: coarse) {
  .dsh-diagram-icon-btn.dsh-diagram-icon-btn { width: 30px; height: 30px; }
  .dsh-diagram-seg-btn { height: 26px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-diagram-seg-btn { transition: none; }
  .dsh-diagram-spin { animation: none; }
}
`}}})});
