window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(te){const l=te("react");let b=null;try{b=te("@deepseek-ai/dsh-client-ui-primitives")}catch{}const r=l.createElement,re="conversation.chat.markdown.fence",ae="diagramPreview",oe={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},we={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},ye=.25,xe=4,K=.25,ve=64,Ce=25,ke=12,Se=new Set(["math","action-card"]),Ee=/<br\s*\/?>/i,Te=/^<br\s*\/?>$/i,Me=new Set(["div","blockquote","ul","ol","li","section"]),ze=new Set(["table","thead","tbody","tfoot","tr"]),Ne=new Set(["th","td"]),Be=new Set(["code","pre","svg","math","script","style"]);function Re(){try{if(typeof document>"u"||!document.body)return"";const e=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return e||getComputedStyle(document.body).fontFamily||""}catch{return""}}function ge(e){if(typeof e!="string")return"";const t=e.trim();if(!t)return"";const c=t.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return c;try{const o=new DOMParser().parseFromString(c,"image/svg+xml");if(o.querySelector("parsererror"))return c;const n=o.documentElement;if(!n||n.localName.toLowerCase()!=="svg")return c;n.getAttribute("xmlns")||n.setAttribute("xmlns","http://www.w3.org/2000/svg");const p=n.getAttribute("viewBox");if(p){const i=p.trim().split(/[\s,]+/).map(Number);if(i.length===4&&i[2]>0&&i[3]>0&&i.every(Number.isFinite)){const u=n.getAttribute("width"),d=n.getAttribute("height");(!u||u.endsWith("%"))&&n.setAttribute("width",String(Math.ceil(i[2]))),(!d||d.endsWith("%"))&&n.setAttribute("height",String(Math.ceil(i[3])));const w=n.getAttribute("style");if(w&&/max-width\s*:/i.test(w)){const a=w.replace(/max-width\s*:[^;]+;?/gi,"").trim();a?n.setAttribute("style",a):n.removeAttribute("style")}}}return new XMLSerializer().serializeToString(n)}catch{return c}}function Ie(e){return b?.writeClipboard?b.writeClipboard(e):navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function Q(e,t){return new Promise((c,o)=>{const n=new Image;n.addEventListener("load",()=>{const p=Math.max(1,n.naturalWidth||800),i=Math.max(1,n.naturalHeight||600),u=Math.min(2,4096/Math.max(p,i)),d=document.createElement("canvas");d.width=Math.round(p*u),d.height=Math.round(i*u);const w=d.getContext("2d");if(!w){o(new Error("Canvas unavailable"));return}t&&(w.fillStyle="#ffffff",w.fillRect(0,0,d.width,d.height)),w.scale(u,u),w.drawImage(n,0,0,p,i),d.toBlob(a=>a?c(a):o(new Error("PNG export failed")),"image/png")},{once:!0}),n.addEventListener("error",()=>o(new Error("Image decode failed")),{once:!0}),n.src=e})}function ee(e,t){const c=URL.createObjectURL(e),o=document.createElement("a");o.href=c,o.download=t,document.body.append(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(c),1e3)}function me({label:e,disabled:t=!1,side:c="top",children:o}){const n=b?.Tooltip;return n&&l.isValidElement(o)?r(n,{label:e,disabled:t,side:c,portal:!0},o):o}function Z({label:e,icon:t,onClick:c,disabled:o,tipDisabled:n=!1,side:p="top",...i}){const u=b?.Button,d=u?r(u,{variant:"ghost",size:"sm",className:"dsh-diagram-icon-btn",icon:t,disabled:o,"aria-label":e,title:b?.Tooltip?void 0:e,onClick:c,...i}):r("button",{type:"button",className:"dsh-diagram-icon-btn",disabled:o,"aria-label":e,title:e,onClick:c,...i},t);return r(me,{label:e,disabled:n,side:p},d)}function fe(e,t){if(!e)return null;const c=b?.Toast;return c?r(c,{key:e.id,text:e.text,tone:e.tone,icon:e.tone==="success"?void 0:r(I,{Comp:b?.IconWarningOutlineRegular,fallback:"!",size:16}),holdMs:2200,onDone:t}):null}function Ae(e){if(typeof e!="string"||!e)return 0;const t=e.endsWith(`
`)?e.length-1:e.length;if(t<=0)return 0;let c=1;for(let o=0;o<t;o++)e.charCodeAt(o)===10&&c++;return c}function I({Comp:e,fallback:t,size:c=14}){return e?r(e,{size:c,"aria-hidden":"true"}):r("span",{"aria-hidden":"true"},t)}function Le({picture:e,svgText:t,engine:c,title:o,paper:n,natural:p,t:i,dismiss:u}){const[d,w]=l.useState("fit"),[a,y]=l.useState(1),[v,E]=l.useState(null),[C,s]=l.useState(!1),g=l.useRef(null),m=l.useRef(null),k=l.useRef(0),x=b?.Modal,L=b?.Button,M=b?.ZoomControls,A=p.width>0&&p.height>0?p.width/p.height:1,N=l.useCallback((f,h)=>{E({id:++k.current,text:f,tone:h})},[]),O=l.useCallback(()=>E(null),[]);l.useEffect(()=>{if(!v||b?.Toast)return;const f=setTimeout(O,2500);return()=>clearTimeout(f)},[v,O]);const S=l.useCallback(f=>{const h=Math.round(Math.min(xe,Math.max(ye,f))*100)/100;w("scale"),y(h)},[]),T=l.useCallback(()=>{w("fit"),y(1)},[]);l.useEffect(()=>{const f=h=>{if(h.defaultPrevented||h.metaKey||h.ctrlKey||h.altKey)return;const B=h.target;B instanceof HTMLElement&&(B.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(B.tagName))||(h.key==="+"||h.key==="="?(h.preventDefault(),S((d==="fit"?1:a)+K)):h.key==="-"?(h.preventDefault(),S((d==="fit"?1:a)-K)):h.key==="0"&&(h.preventDefault(),T()))};return window.addEventListener("keydown",f),()=>window.removeEventListener("keydown",f)},[S,T,d,a]);const $=async()=>{E(null);try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const f=await Q(e,n);await navigator.clipboard.write([new ClipboardItem({"image/png":f})]),N(i("copiedImage"),"success")}catch{N(i("copyFailed"))}},W=()=>{t&&ee(new Blob([t],{type:"image/svg+xml;charset=utf-8"}),`${c}-diagram.svg`)},P=async()=>{E(null);try{const f=await Q(e,n);ee(f,`${c}-diagram.png`)}catch{N(i("copyFailed"))}},D=f=>{if(!f.ctrlKey&&!f.metaKey)return;f.preventDefault();const h=f.deltaY<0?K:-K;S((d==="fit"?1:a)+h)},_=f=>{if(f.button!==0||d==="fit")return;const h=g.current;if(h&&!(h.scrollWidth<=h.clientWidth&&h.scrollHeight<=h.clientHeight)){m.current={x:f.clientX,y:f.clientY,left:h.scrollLeft,top:h.scrollTop},s(!0);try{h.setPointerCapture(f.pointerId)}catch{}}},G=f=>{const h=m.current,B=g.current;!h||!B||(B.scrollLeft=h.left-(f.clientX-h.x),B.scrollTop=h.top-(f.clientY-h.y))},F=f=>{if(m.current){m.current=null,s(!1);try{g.current?.releasePointerCapture(f.pointerId)}catch{}}},R=d==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${A}))`}:p.width>0?{width:`${Math.round(p.width*a)}px`}:{width:`min(calc(${Math.round(a*100)}cqw - 56px), calc((${Math.round(a*100)}cqh - 96px) * ${A}))`},V=(f,h,B,J,q)=>r(me,{label:f,side:"bottom"},L?r(L,{variant:"ghost",size:"sm",icon:r(I,{Comp:h,fallback:B,size:14}),"aria-label":f,onClick:J},r("span",{className:"dsh-diagram-lightbox-btn-text"},f),q?r("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},q):null):r("button",{type:"button",className:"dsh-diagram-icon-btn",title:f,"aria-label":f,onClick:J},r(I,{Comp:h,fallback:B,size:14}),q?r("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},q):null)),le=l.useMemo(()=>({controls:i("zoom"),out:i("zoomOut"),into:i("zoomIn"),menu:i("zoom"),value:f=>`${Math.round(f)}%`}),[i]),ce=l.useMemo(()=>({label:i("fit"),selected:d==="fit",onSelect:T}),[i,d,T]),Y=l.useCallback(()=>{},[]),U=r("div",{className:"dsh-diagram-lightbox-shell"},r("div",{className:"dsh-diagram-lightbox-bar"},r("h2",{className:"dsh-diagram-lightbox-title"},o),r("div",{className:"dsh-diagram-lightbox-tools"},V(i("copyImage"),b?.IconCopyOutlineRegular,"PNG",$),V(i("downloadPng"),b?.IconDownloadOutlineRegular,"PNG",P,"PNG"),t&&V(i("downloadSvg"),b?.IconDownloadOutlineRegular,"SVG",W,"SVG"),Z({label:i("close"),icon:r(I,{Comp:b?.IconCloseOutlineRegular,fallback:"\xD7",size:16}),side:"bottom",onClick:u}))),r("div",{className:"dsh-diagram-lightbox-stage"},r("div",{ref:g,className:"dsh-diagram-viewport","data-pannable":d!=="fit","data-dragging":C,tabIndex:0,role:"region","aria-label":`${o} \xB7 ${i("enlarge")}`,onWheel:D,onPointerDown:_,onPointerMove:G,onPointerUp:F,onPointerCancel:F},r("div",{className:"dsh-diagram-sheet"},r("div",{className:"dsh-diagram-sheet-frame","data-paper":n},r("img",{src:e,alt:o,style:R,draggable:!1})))),M?r(M,{zoom:a,fit:ce,labels:le,visible:!0,onZoom:S,onActiveChange:Y}):r("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":i("zoom")},r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":i("zoomOut"),onClick:()=>S((d==="fit"?1:a)-K)},"\u2212"),r("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:T},d==="fit"?i("fit"):`${Math.round(a*100)}%`),r("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":i("zoomIn"),onClick:()=>S((d==="fit"?1:a)+K)},"+")))),H=fe(v,O);return x?r(l.Fragment,null,r(x,{open:!0,headless:!0,title:`${o} \xB7 ${i("enlarge")}`,className:"dsh-diagram-lightbox",onClose:u},U),H):r(l.Fragment,null,U,H)}function Pe(){const e=document.currentScript.nonce,t=o=>{if(typeof o!="string")return"";const n=o.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const p=new DOMParser().parseFromString(n,"image/svg+xml");if(p.querySelector("parsererror"))return n;const i=p.documentElement;if(!i||i.localName.toLowerCase()!=="svg")return n;i.getAttribute("xmlns")||i.setAttribute("xmlns","http://www.w3.org/2000/svg");const u=i.getAttribute("viewBox");if(u){const d=u.trim().split(/[\s,]+/).map(Number);if(d.length===4&&d[2]>0&&d[3]>0&&d.every(Number.isFinite)){const w=i.getAttribute("width"),a=i.getAttribute("height");(!w||w.endsWith("%"))&&i.setAttribute("width",String(Math.ceil(d[2]))),(!a||a.endsWith("%"))&&i.setAttribute("height",String(Math.ceil(d[3])));const y=i.getAttribute("style");if(y&&/max-width\s*:/i.test(y)){const v=y.replace(/max-width\s*:[^;]+;?/gi,"").trim();v?i.setAttribute("style",v):i.removeAttribute("style")}}}return new XMLSerializer().serializeToString(i)}catch{return n}},c=(o,n)=>{const p=n||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return o==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:p,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:p,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function o(n){if(n.source!==window.parent||!n.ports[0])return;window.removeEventListener("message",o);const p=n.ports[0],{library:i,engine:u}=n.data;let d=null,w=null;try{const a=document.createElement("script");a.nonce=e,a.textContent=i,document.head.append(a),p.postMessage({ready:!0})}catch(a){p.postMessage({ready:!1,error:String(a?.message||a).slice(0,360)}),p.close();return}p.addEventListener("message",async({data:a})=>{const{id:y,code:v,scheme:E,font:C}=a;try{let s;if(u==="mermaid"){const g=`${E}\0${C||""}`;w!==g&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:c(E,C),flowchart:{useMaxWidth:!0,padding:16,nodeSpacing:56,rankSpacing:60,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:56,boxMargin:12,messageMargin:38},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),w=g);const m=`diagram-${y}`;try{s=(await window.mermaid.render(m,v,document.body)).svg}finally{document.getElementById(m)?.remove(),document.getElementById(`d${m}`)?.remove()}}else if(u==="graphviz")d||(d=window.Viz.instance()),s=(await d).renderString(v,{format:"svg"});else{const g=JSON.parse(v);if(!g||typeof g!="object"||Array.isArray(g)||!("series"in g||"baseOption"in g))throw new Error("Expected an ECharts option object with series or baseOption");const m=window.echarts.init(null,E==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{m.setOption({backgroundColor:"transparent",...g,animation:!1}),s=m.renderToSVGString()}finally{m.dispose()}}p.postMessage({id:y,svg:t(s)})}catch(s){p.postMessage({id:y,error:String(s?.message||s).slice(0,360)})}}),p.start()})}function Oe(){const e=new Map,t=new Map,c=new Map;let o=null,n=1,p=!1;const i=()=>(o?.isConnected||(o=document.createElement("div"),o.className="dsh-diagram-stage",o.setAttribute("aria-hidden","true"),document.body.append(o)),o),u=s=>{const g=e.get(s);if(g!==void 0)return e.delete(s),e.set(s,g),g},d=(s,g)=>{if(e.delete(s),e.set(s,g),e.size>ve){const m=e.keys().next().value;m!==void 0&&e.delete(m)}},w=s=>{let g=c.get(s);return g||(g=te.async(`./client.${s}.js`).catch(m=>{throw c.delete(s),m}),c.set(s,g)),g},a=s=>{const g=t.get(s);g&&(t.delete(s),g.destroyed=!0,g.port1?.close(),g.port2?.close(),g.frame?.remove())},y=async(s,g,m)=>{const k=await w(s);if(p||m.destroyed)throw new Error(g);const x=document.createElement("iframe");x.sandbox="allow-scripts",x.tabIndex=-1,x.setAttribute("aria-hidden","true");const L=Array.from(crypto.getRandomValues(new Uint32Array(4)),S=>S.toString(16).padStart(8,"0")).join(""),M=`default-src 'none'; script-src 'nonce-${L}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;x.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${M}"><body><script nonce="${L}">(${Pe.toString()})();<\/script>`;const{port1:A,port2:N}=new MessageChannel,O={frame:x,port1:A,port2:N};return await new Promise((S,T)=>{const $=setTimeout(()=>T(new Error(g)),2e4),W=({data:P})=>{clearTimeout($),p||m.destroyed?T(new Error(g)):P?.ready?S():T(new Error(P?.error||"Renderer failed to initialize"))};A.addEventListener("message",W,{once:!0}),A.start(),x.addEventListener("load",()=>{if(p||m.destroyed){clearTimeout($),T(new Error(g));return}try{x.contentWindow.postMessage({engine:s,library:k},"*",[N])}catch(P){clearTimeout($),T(P)}},{once:!0}),i().append(x)}).catch(S=>{throw A.close(),N.close(),x.remove(),S}),O},v=(s,g)=>{let m=t.get(s);return(!m||m.destroyed)&&(m={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},t.set(s,m),m.pending=y(s,g,m).then(k=>{if(p||m.destroyed||t.get(s)!==m)throw k.port1.close(),k.port2.close(),k.frame.remove(),new Error(g);return m.frame=k.frame,m.port1=k.port1,m.port2=k.port2,m.pending=null,m}).catch(k=>{throw t.get(s)===m&&t.delete(s),k})),m};return{getCached:u,render:(s,g,m,k,x,L)=>{const M=`${s}\0${m}\0${k}\0${g}`,A=u(M);if(A!==void 0)return Promise.resolve(A);const N=v(s,L),O=async()=>{if(x.aborted)throw x.reason;const T=N.pending?await N.pending:N;if(T.destroyed)throw new Error(L);if(x.aborted)throw x.reason;const $=n++;return await new Promise((W,P)=>{const D=()=>{clearTimeout(F),x.removeEventListener("abort",_),T.port1.removeEventListener("message",G)},_=()=>{D(),P(x.reason)},G=({data:R})=>{R?.id===$&&(D(),typeof R.svg=="string"&&R.svg?(d(M,R.svg),W(R.svg)):P(new Error(R?.error||"Renderer failed")))},F=setTimeout(()=>{D(),a(s),P(new Error(L))},2e4);x.addEventListener("abort",_,{once:!0}),T.port1.addEventListener("message",G);try{T.port1.postMessage({id:$,code:g,scheme:m,font:k})}catch(R){D(),a(s),P(R)}})},S=N.queue.then(O,O);return N.queue=S.catch(()=>{}),S},dispose:()=>{p=!0;for(const s of t.keys())a(s);t.clear(),e.clear(),o?.remove(),o=null}}}function X(e,t){return Array.isArray(t)&&t.length>0?l.cloneElement(e,void 0,...t):l.cloneElement(e,void 0,t)}function ne(e,t){let c=!1,o=null;for(let n=0;n<e.length;n+=1){const p=e[n],i=t(p,n);i!==p&&!c&&(c=!0,o=e.slice(0,n)),c&&o.push(i)}return c?o:e}function ie(e,t,c){if(typeof e=="string")return Te.test(e)?r(l.Fragment,c!==void 0?{key:c}:null,r("br"),`
`):e;if(Array.isArray(e))return ne(e,(p,i)=>ie(p,t,`dsh-tbr-${i}`));if(!l.isValidElement(e)||typeof e.type=="string"&&Be.has(e.type)||e.props?.dangerouslySetInnerHTML!=null||e.props?.children==null)return e;if(t.has(e))return t.get(e);const o=ie(e.props.children,t),n=o===e.props.children?e:X(e,o);return t.set(e,n),n}function se(e,t,c){if(Array.isArray(e))return ne(e,n=>se(n,t,c));if(!l.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let o=e;if(typeof e.type=="string"&&Ne.has(e.type)){const n=ie(e.props.children,c);n!==e.props.children&&(o=X(e,n))}else if(e.type===l.Fragment||typeof e.type=="string"&&ze.has(e.type)){const n=se(e.props.children,t,c);n!==e.props.children&&(o=X(e,n))}return t.set(e,o),o}function de(e,t,c,o){if(Array.isArray(e)){if(t.has(e))return t.get(e);const p=ne(e,i=>de(i,t,c,o));return t.set(e,p),p}if(!l.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let n=e;if(e.type==="table")n=se(e,c,o);else if(e.type===l.Fragment||typeof e.type=="string"&&Me.has(e.type)){const p=de(e.props.children,t,c,o);p!==e.props.children&&(n=X(e,p))}return t.set(e,n),n}function $e(e){const t=e?.MarkdownText;if(!t||typeof t!="object"||typeof t.type!="function")return;const c=Object.getOwnPropertyDescriptor(t,"type");if(c&&!c.writable&&!c.set)return;const o=t.type;if(o.__dshTableBrPatched)return;const n=new WeakMap,p=new WeakMap,i=new WeakMap;function u(...d){const w=d[0],a=o.apply(this,d);if(w?.omitHtml||typeof w?.text=="string"&&(!w.text.includes("|")||!Ee.test(w.text))||!l.isValidElement(a)||a.props?.children==null)return a;const y=de(a.props.children,n,p,i);return y===a.props.children?a:X(a,y)}return u.__dshTableBrPatched=!0,(o.displayName||o.name)&&(u.displayName=o.displayName||o.name),t.type=u,()=>{t.type===u&&(t.type=o)}}return{inject:["slots","locale","theme"],apply(e){e.effect(()=>e.locale.register(ae,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801"}}));const t=Oe();e.effect(()=>()=>t.dispose(),"diagram-preview: renderer pool"),e.effect(()=>$e(b),"diagram-preview: markdown table br");const c={getSnapshot:()=>e.theme.getTheme(),subscribe:u=>e.on("theme/change",u)},o=u=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(u)}`;function n({lang:u,code:d,children:w,t:a,scheme:y,themeRevision:v,reserveHeight:E}){const C=oe[u],s=E>0?Math.min(440,Math.max(112,Math.round(E))):void 0,[g,m]=l.useState(!1),k=l.useMemo(()=>Re(),[y,v]),[x,L]=l.useState(!1),[M,A]=l.useState(null),[N,O]=l.useState(!1),[S,T]=l.useState(!1),[$,W]=l.useState(null),P=l.useRef(0),D=l.useRef(null),[_,G]=l.useState(()=>C==="svg"?ge(d):t.getCached(`${C}\0${y}\0${k}\0${d}`)??""),F=_?o(_):"",[R,V]=l.useState(""),[le,ce]=l.useReducer(z=>z+1,0);l.useEffect(()=>{if(V(""),C==="svg"){G(ge(d));return}const z=t.getCached(`${C}\0${y}\0${k}\0${d}`);if(z!==void 0){G(z);return}const j=new AbortController,{signal:pe}=j;return t.render(C,d,y,k,pe,a("timeout")).then(ue=>{pe.aborted||G(ue)}).catch(ue=>{pe.aborted||V(ue?.message||a("invalid"))}),()=>j.abort()},[C,d,y,k,le,a]),l.useEffect(()=>{if(!S)return;const z=setTimeout(()=>T(!1),1200);return()=>clearTimeout(z)},[S]);const Y=l.useCallback((z,j)=>{W({id:++P.current,text:z,tone:j})},[]),U=l.useCallback(()=>W(null),[]);l.useEffect(()=>{if(!$||b?.Toast)return;const z=setTimeout(U,2200);return()=>clearTimeout(z)},[$,U]);const H=x||!!R,f=we[C],h=C==="svg"||C==="graphviz",B=b?.Menu;function J(){L(!1),R&&(V(""),G(""),ce())}const q=()=>{A({width:D.current?.naturalWidth||0,height:D.current?.naturalHeight||0})},_e=()=>{Ie(d).then(z=>{z&&T(!0)})},he=async z=>{if(O(!1),z==="svg"){if(!_)return;ee(new Blob([_],{type:"image/svg+xml;charset=utf-8"}),`${C}-diagram.svg`);return}if(z==="png"){try{const j=await Q(F,h);ee(j,`${C}-diagram.png`)}catch{Y(a("copyFailed"))}return}if(z==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const j=await Q(F,h);await navigator.clipboard.write([new ClipboardItem({"image/png":j})]),Y(a("copiedImage"),"success")}catch{Y(a("copyFailed"))}},Fe=l.useMemo(()=>[{id:"copy-png",label:a("copyImage"),icon:r(I,{Comp:b?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:a("downloadPng"),icon:r(I,{Comp:b?.IconDownloadOutlineRegular,fallback:"P",size:14})},..._?[{id:"svg",label:a("downloadSvg"),icon:r(I,{Comp:b?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[a,_]),be=Z({label:a("export"),icon:r(I,{Comp:b?.IconDownloadOutlineRegular,fallback:"\u2193",size:14}),tipDisabled:N,"aria-haspopup":B?"menu":void 0,"aria-expanded":B?N:void 0,onClick:()=>{B?O(z=>!z):he("svg")}});return r("section",{className:"dsh-diagram","aria-label":f},r("header",{className:"dsh-diagram-header"},r("span",{className:"dsh-diagram-title"},u||f),r("div",{className:"dsh-diagram-actions"},r("div",{className:"dsh-diagram-segment",role:"group","aria-label":f},r("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!H,onClick:J},a("preview")),r("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":H,onClick:()=>L(!0)},a("code"))),r("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!H&&F&&(B?r(B,{open:N,anchor:be,items:Fe,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:he,onClose:()=>O(!1)}):be),!H&&F&&Z({label:a("enlarge"),icon:r(I,{Comp:b?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:q}),Z({label:a(S?"copiedCode":"copyCode"),icon:r(I,{Comp:S?b?.IconCheckOutlineRegular:b?.IconCopyOutlineRegular,fallback:S?"\u2713":"\u29C9",size:14}),onClick:_e}))),R&&r("div",{className:"dsh-diagram-error",role:"status","data-failed":""},r("div",{className:"dsh-diagram-error-main"},r("span",{className:"dsh-diagram-error-icon"},r(I,{Comp:b?.IconWarningOutlineRegular,fallback:"!",size:14})),r("span",{className:"dsh-diagram-error-text"},`${a("failed")} ${R}`)),Z({label:a("retry"),icon:r(I,{Comp:b?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14}),onClick:J})),H?r("div",{className:"dsh-diagram-code"},w):F?r("div",{className:"dsh-diagram-body",style:g||!s?void 0:{minHeight:s,boxSizing:"border-box"}},r("button",{type:"button",className:"dsh-diagram-canvas","data-paper":h,"aria-label":`${f} \xB7 ${a("enlarge")}`,"aria-haspopup":"dialog",onClick:q},r("img",{ref:D,src:F,alt:f,onLoad:()=>m(!0),onError:()=>V(a("invalid"))}))):r("div",{className:"dsh-diagram-loading",role:"status",style:s?{minHeight:s,boxSizing:"border-box"}:void 0},b?.StateDot?r(b.StateDot,{state:"ongoing"}):r("span",{className:"dsh-diagram-spin"},r(I,{Comp:b?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),r("span",null,a("loading"))),M!==null&&r(Le,{title:f,picture:F,svgText:_,engine:C,paper:h,natural:M,t:a,dismiss:()=>A(null)}),fe($,U))}function p(u){const d=typeof u.useTheme=="function"?u.useTheme(s=>`${s.active.colorScheme}\0${s.revision??0}`):`${e.theme.getTheme()?.active?.colorScheme??"light"}\0${e.theme.getTheme()?.revision??0}`,w=l.useRef(null),a=l.useRef(0);if((l.useLayoutEffect??l.useEffect)(()=>{const s=w.current?.offsetHeight;u.streaming&&s>0&&(a.current=s)}),u.streaming)return r("div",{ref:w,className:"dsh-diagram-stream"},u.children);const v=d.indexOf("\0"),E=v>0?d.slice(0,v):"light",C=v>0?d.slice(v+1):"0";return r(n,{...u,scheme:E,themeRevision:C,reserveHeight:a.current,key:`${u.lang}:${u.code}`})}function i({lang:u,code:d,streaming:w,children:a,t:y}){const v=typeof u=="string"?u.trim().toLowerCase():"",[E,C]=l.useState(!1),s=l.useRef(null),g=l.useMemo(()=>Ae(d),[d]);if(Se.has(v)||Object.hasOwn(oe,v))return a;const m=!w&&g>Ce,k=m&&!E,x=g-ke;return r("div",{ref:s,className:"dsh-code-fold","data-foldable":m?"true":void 0,"data-collapsed":k?"true":void 0},a,m&&r("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":E,"data-text-interaction-exclude":"",onClick:()=>{if(E){const M=s.current;M&&typeof M.getBoundingClientRect=="function"&&M.getBoundingClientRect().top<0&&typeof M.scrollIntoView=="function"&&M.scrollIntoView({block:"nearest"})}C(M=>!M)}},r(I,{Comp:E?b?.IconChevronUpOutlineRegular:b?.IconChevronDownOutlineRegular,fallback:E?"\u25B4":"\u25BE",size:14}),r("span",null,E?y("collapseCode"):y("expandCode",{n:x}))))}e.slots.inject(re,()=>[e.slots.register({name:re,id:"dsh-diagram-preview",order:-10,locale:ae},i),...Object.keys(oe).map(u=>e.slots.register({name:re,key:u,id:"dsh-diagram-preview",locale:ae,inject:()=>({hooks:{theme:c}})},p))])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  flex: none;
  transform-origin: center;
  will-change: transform;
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
.dsh-diagram-lightbox-btn-short {
  display: none;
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
  .dsh-diagram-lightbox-btn-short { display: inline; font-size: 11px; font-weight: 500; }
  .dsh-diagram-body { padding: 14px 10px; }
}
@media (pointer: coarse) {
  .dsh-diagram-icon-btn.dsh-diagram-icon-btn { width: 36px; height: 36px; }
  .dsh-diagram-seg-btn { height: auto; min-height: 36px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-diagram-seg-btn { transition: none; }
  .dsh-diagram-spin { animation: none; }
}
`}}})});
