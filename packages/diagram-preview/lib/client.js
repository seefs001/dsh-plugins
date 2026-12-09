window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(ne){const u=ne("react");let y=null;try{y=ne("@deepseek-ai/dsh-client-ui-primitives")}catch{}const t=u.createElement,ee="conversation.chat.markdown.fence",te="diagramPreview",ie={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},Se={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},Ne=.25,Ee=4,q=.25,Te=64,Me=25,ze=12,ge=new Set(["json","jsonc"]),Oe=512*1024,Be=32,K=new Map,Ae=new Set(["math","action-card","canvas-card","dsh-canvas","board-card","dsh-board"]),Ie=/<br\s*\/?>/i,Le=/^<br\s*\/?>$/i,Re=new Set(["div","blockquote","ul","ol","li","section"]),Pe=new Set(["table","thead","tbody","tfoot","tr"]),$e=new Set(["th","td"]),je=new Set(["code","pre","svg","math","script","style"]);function _e(){try{if(typeof document>"u"||!document.body)return"";const e=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return e||getComputedStyle(document.body).fontFamily||""}catch{return""}}function fe(e){if(typeof e!="string")return"";const r=e.trim();if(!r)return"";const n=r.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return n;try{const a=new DOMParser().parseFromString(n,"image/svg+xml");if(a.querySelector("parsererror"))return n;const o=a.documentElement;if(!o||o.localName.toLowerCase()!=="svg")return n;o.getAttribute("xmlns")||o.setAttribute("xmlns","http://www.w3.org/2000/svg");const c=o.getAttribute("viewBox");if(c){const s=c.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s[2]>0&&s[3]>0&&s.every(Number.isFinite)){const x=o.getAttribute("width"),g=o.getAttribute("height");(!x||x.endsWith("%"))&&o.setAttribute("width",String(Math.ceil(s[2]))),(!g||g.endsWith("%"))&&o.setAttribute("height",String(Math.ceil(s[3])));const d=o.getAttribute("style");if(d&&/max-width\s*:/i.test(d)){const i=d.replace(/max-width\s*:[^;]+;?/gi,"").trim();i?o.setAttribute("style",i):o.removeAttribute("style")}}}return new XMLSerializer().serializeToString(o)}catch{return n}}function he(e){return y?.writeClipboard?y.writeClipboard(e):navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function re(e,r){return new Promise((n,a)=>{const o=new Image;o.addEventListener("load",()=>{const c=Math.max(1,o.naturalWidth||800),s=Math.max(1,o.naturalHeight||600),x=Math.min(2,4096/Math.max(c,s)),g=document.createElement("canvas");g.width=Math.round(c*x),g.height=Math.round(s*x);const d=g.getContext("2d");if(!d){a(new Error("Canvas unavailable"));return}r&&(d.fillStyle="#ffffff",d.fillRect(0,0,g.width,g.height)),d.scale(x,x),d.drawImage(o,0,0,c,s),g.toBlob(i=>i?n(i):a(new Error("PNG export failed")),"image/png")},{once:!0}),o.addEventListener("error",()=>a(new Error("Image decode failed")),{once:!0}),o.src=e})}function ae(e,r){const n=URL.createObjectURL(e),a=document.createElement("a");a.href=n,a.download=r,document.body.append(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}function be({label:e,disabled:r=!1,side:n="top",children:a}){const o=y?.Tooltip;return o&&u.isValidElement(a)?t(o,{label:e,disabled:r,side:n,portal:!0},a):a}function W({label:e,icon:r,onClick:n,disabled:a,tipDisabled:o=!1,side:c="top",...s}){const x=y?.Button,g=x?t(x,{variant:"ghost",size:"sm",className:"dsh-diagram-icon-btn",icon:r,disabled:a,"aria-label":e,title:y?.Tooltip?void 0:e,onClick:n,...s}):t("button",{type:"button",className:"dsh-diagram-icon-btn",disabled:a,"aria-label":e,title:e,onClick:n,...s},r);return t(be,{label:e,disabled:o,side:c},g)}function ye(e,r){if(!e)return null;const n=y?.Toast;return n?t(n,{key:e.id,text:e.text,tone:e.tone,icon:e.tone==="success"?void 0:t(L,{Comp:y?.IconWarningOutlineRegular,fallback:"!",size:16}),holdMs:2200,onDone:r}):null}function Fe(e){if(typeof e!="string"||!e)return 0;const r=e.endsWith(`
`)?e.length-1:e.length;if(r<=0)return 0;let n=1;for(let a=0;a<r;a++)e.charCodeAt(a)===10&&n++;return n}function Je(e){let r="",n=0,a=!1,o=!1;const c=e.length;for(;n<c;){const g=e[n];if(a){r+=g,o?o=!1:g==="\\"?o=!0:g==='"'&&(a=!1),n++;continue}if(g==='"'){a=!0,r+=g,n++;continue}if(g==="/"&&e[n+1]==="/"){for(n+=2;n<c&&e[n]!==`
`;)n++;continue}if(g==="/"&&e[n+1]==="*"){for(n+=2;n<c&&!(e[n]==="*"&&e[n+1]==="/");)n++;n+=2;continue}r+=g,n++}let s="";a=!1,o=!1;const x=r.length;for(let g=0;g<x;g++){const d=r[g];if(a){s+=d,o?o=!1:d==="\\"?o=!0:d==='"'&&(a=!1);continue}if(d==='"'){a=!0,s+=d;continue}if(d===","){let i=g+1;for(;i<x&&/\s/.test(r[i]);)i++;if(r[i]==="}"||r[i]==="]")continue}s+=d}return s}function we(e,r){if(typeof e!="string"||!e||e.length>Oe)return null;const n=`${r}\0${e}`;if(K.has(n))return K.get(n);let a=null;try{const o=r==="jsonc"?Je(e):e,c=JSON.parse(o);if(c!==null&&typeof c=="object"){const s=Array.isArray(c),x=s?c.length:Object.keys(c).length;x>0&&(a={data:c,kind:s?"array":"object",count:x})}}catch{a=null}if(K.size>=Be){const o=K.keys().next().value;o!==void 0&&K.delete(o)}return K.set(n,a),a}function L({Comp:e,fallback:r,size:n=14}){return e?t(e,{size:n,"aria-hidden":"true"}):t("span",{"aria-hidden":"true"},r)}function De({picture:e,svgText:r,engine:n,title:a,paper:o,natural:c,t:s,dismiss:x}){const[g,d]=u.useState("fit"),[i,v]=u.useState(1),[f,h]=u.useState(null),[S,p]=u.useState(!1),l=u.useRef(null),m=u.useRef(null),T=u.useRef(0),C=y?.Modal,M=y?.Button,z=y?.ZoomControls,A=c.width>0&&c.height>0?c.width/c.height:1,k=u.useCallback((w,b)=>{h({id:++T.current,text:w,tone:b})},[]),O=u.useCallback(()=>h(null),[]);u.useEffect(()=>{if(!f||y?.Toast)return;const w=setTimeout(O,2500);return()=>clearTimeout(w)},[f,O]);const E=u.useCallback(w=>{const b=Math.round(Math.min(Ee,Math.max(Ne,w))*100)/100;d("scale"),v(b)},[]),N=u.useCallback(()=>{d("fit"),v(1)},[]);u.useEffect(()=>{const w=b=>{if(b.defaultPrevented||b.metaKey||b.ctrlKey||b.altKey)return;const I=b.target;I instanceof HTMLElement&&(I.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(I.tagName))||(b.key==="+"||b.key==="="?(b.preventDefault(),E((g==="fit"?1:i)+q)):b.key==="-"?(b.preventDefault(),E((g==="fit"?1:i)-q)):b.key==="0"&&(b.preventDefault(),N()))};return window.addEventListener("keydown",w),()=>window.removeEventListener("keydown",w)},[E,N,g,i]);const $=async()=>{h(null);try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const w=await re(e,o);await navigator.clipboard.write([new ClipboardItem({"image/png":w})]),k(s("copiedImage"),"success")}catch{k(s("copyFailed"))}},D=()=>{r&&ae(new Blob([r],{type:"image/svg+xml;charset=utf-8"}),`${n}-diagram.svg`)},R=async()=>{h(null);try{const w=await re(e,o);ae(w,`${n}-diagram.png`)}catch{k(s("copyFailed"))}},J=w=>{if(!w.ctrlKey&&!w.metaKey)return;w.preventDefault();const b=w.deltaY<0?q:-q;E((g==="fit"?1:i)+b)},U=w=>{if(w.button!==0||g==="fit")return;const b=l.current;if(b&&!(b.scrollWidth<=b.clientWidth&&b.scrollHeight<=b.clientHeight)){m.current={x:w.clientX,y:w.clientY,left:b.scrollLeft,top:b.scrollTop},p(!0);try{b.setPointerCapture(w.pointerId)}catch{}}},G=w=>{const b=m.current,I=l.current;!b||!I||(I.scrollLeft=b.left-(w.clientX-b.x),I.scrollTop=b.top-(w.clientY-b.y))},j=w=>{if(m.current){m.current=null,p(!1);try{l.current?.releasePointerCapture(w.pointerId)}catch{}}},P=g==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${A}))`}:c.width>0?{width:`${Math.round(c.width*i)}px`}:{width:`min(calc(${Math.round(i*100)}cqw - 56px), calc((${Math.round(i*100)}cqh - 96px) * ${A}))`},_=(w,b,I,H,F)=>t(be,{label:w,side:"bottom"},M?t(M,{variant:"ghost",size:"sm",icon:t(L,{Comp:b,fallback:I,size:14}),"aria-label":w,onClick:H},t("span",{className:"dsh-diagram-lightbox-btn-text"},w),F?t("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},F):null):t("button",{type:"button",className:"dsh-diagram-icon-btn",title:w,"aria-label":w,onClick:H},t(L,{Comp:b,fallback:I,size:14}),F?t("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},F):null)),X=u.useMemo(()=>({controls:s("zoom"),out:s("zoomOut"),into:s("zoomIn"),menu:s("zoom"),value:w=>`${Math.round(w)}%`}),[s]),Z=u.useMemo(()=>({label:s("fit"),selected:g==="fit",onSelect:N}),[s,g,N]),pe=u.useCallback(()=>{},[]),oe=t("div",{className:"dsh-diagram-lightbox-shell"},t("div",{className:"dsh-diagram-lightbox-bar"},t("h2",{className:"dsh-diagram-lightbox-title"},a),t("div",{className:"dsh-diagram-lightbox-tools"},_(s("copyImage"),y?.IconCopyOutlineRegular,"PNG",$),_(s("downloadPng"),y?.IconDownloadOutlineRegular,"PNG",R,"PNG"),r&&_(s("downloadSvg"),y?.IconDownloadOutlineRegular,"SVG",D,"SVG"),W({label:s("close"),icon:t(L,{Comp:y?.IconCloseOutlineRegular,fallback:"\xD7",size:16}),side:"bottom",onClick:x}))),t("div",{className:"dsh-diagram-lightbox-stage"},t("div",{ref:l,className:"dsh-diagram-viewport","data-pannable":g!=="fit","data-dragging":S,tabIndex:0,role:"region","aria-label":`${a} \xB7 ${s("enlarge")}`,onWheel:J,onPointerDown:U,onPointerMove:G,onPointerUp:j,onPointerCancel:j},t("div",{className:"dsh-diagram-sheet"},t("div",{className:"dsh-diagram-sheet-frame","data-paper":o},t("img",{src:e,alt:a,style:P,draggable:!1})))),z?t(z,{zoom:i,fit:Z,labels:X,visible:!0,onZoom:E,onActiveChange:pe}):t("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":s("zoom")},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s("zoomOut"),onClick:()=>E((g==="fit"?1:i)-q)},"\u2212"),t("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:N},g==="fit"?s("fit"):`${Math.round(i*100)}%`),t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s("zoomIn"),onClick:()=>E((g==="fit"?1:i)+q)},"+")))),Y=ye(f,O);return C?t(u.Fragment,null,t(C,{open:!0,headless:!0,title:`${a} \xB7 ${s("enlarge")}`,className:"dsh-diagram-lightbox",onClose:x},oe),Y):t(u.Fragment,null,oe,Y)}function Ge(){const e=document.currentScript.nonce,r=a=>{if(typeof a!="string")return"";const o=a.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const c=new DOMParser().parseFromString(o,"image/svg+xml");if(c.querySelector("parsererror"))return o;const s=c.documentElement;if(!s||s.localName.toLowerCase()!=="svg")return o;s.getAttribute("xmlns")||s.setAttribute("xmlns","http://www.w3.org/2000/svg");const x=s.getAttribute("viewBox");if(x){const g=x.trim().split(/[\s,]+/).map(Number);if(g.length===4&&g[2]>0&&g[3]>0&&g.every(Number.isFinite)){const d=s.getAttribute("width"),i=s.getAttribute("height");(!d||d.endsWith("%"))&&s.setAttribute("width",String(Math.ceil(g[2]))),(!i||i.endsWith("%"))&&s.setAttribute("height",String(Math.ceil(g[3])));const v=s.getAttribute("style");if(v&&/max-width\s*:/i.test(v)){const f=v.replace(/max-width\s*:[^;]+;?/gi,"").trim();f?s.setAttribute("style",f):s.removeAttribute("style")}}}return new XMLSerializer().serializeToString(s)}catch{return o}},n=(a,o)=>{const c=o||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return a==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:c,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:c,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function a(o){if(o.source!==window.parent||!o.ports[0])return;window.removeEventListener("message",a);const c=o.ports[0],{library:s,engine:x}=o.data;let g=null,d=null;try{const i=document.createElement("script");i.nonce=e,i.textContent=s,document.head.append(i),c.postMessage({ready:!0})}catch(i){c.postMessage({ready:!1,error:String(i?.message||i).slice(0,360)}),c.close();return}c.addEventListener("message",async({data:i})=>{const{id:v,code:f,scheme:h,font:S}=i;try{let p;if(x==="mermaid"){const l=`${h}\0${S||""}`;d!==l&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:n(h,S),flowchart:{useMaxWidth:!0,padding:16,nodeSpacing:56,rankSpacing:60,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:56,boxMargin:12,messageMargin:38},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),d=l);const m=`diagram-${v}`;try{p=(await window.mermaid.render(m,f,document.body)).svg}finally{document.getElementById(m)?.remove(),document.getElementById(`d${m}`)?.remove()}}else if(x==="graphviz")g||(g=window.Viz.instance()),p=(await g).renderString(f,{format:"svg"});else{const l=JSON.parse(f);if(!l||typeof l!="object"||Array.isArray(l)||!("series"in l||"baseOption"in l))throw new Error("Expected an ECharts option object with series or baseOption");const m=window.echarts.init(null,h==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{m.setOption({backgroundColor:"transparent",...l,animation:!1}),p=m.renderToSVGString()}finally{m.dispose()}}c.postMessage({id:v,svg:r(p)})}catch(p){c.postMessage({id:v,error:String(p?.message||p).slice(0,360)})}}),c.start()})}function Ve(){const e=new Map,r=new Map,n=new Map;let a=null,o=1,c=!1;const s=()=>(a?.isConnected||(a=document.createElement("div"),a.className="dsh-diagram-stage",a.setAttribute("aria-hidden","true"),document.body.append(a)),a),x=p=>{const l=e.get(p);if(l!==void 0)return e.delete(p),e.set(p,l),l},g=(p,l)=>{if(e.delete(p),e.set(p,l),e.size>Te){const m=e.keys().next().value;m!==void 0&&e.delete(m)}},d=p=>{let l=n.get(p);return l||(l=ne.async(`./client.${p}.js`).catch(m=>{throw n.delete(p),m}),n.set(p,l)),l},i=p=>{const l=r.get(p);l&&(r.delete(p),l.destroyed=!0,l.port1?.close(),l.port2?.close(),l.frame?.remove())},v=async(p,l,m)=>{const T=await d(p);if(c||m.destroyed)throw new Error(l);const C=document.createElement("iframe");C.sandbox="allow-scripts",C.tabIndex=-1,C.setAttribute("aria-hidden","true");const M=Array.from(crypto.getRandomValues(new Uint32Array(4)),E=>E.toString(16).padStart(8,"0")).join(""),z=`default-src 'none'; script-src 'nonce-${M}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;C.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${z}"><body><script nonce="${M}">(${Ge.toString()})();<\/script>`;const{port1:A,port2:k}=new MessageChannel,O={frame:C,port1:A,port2:k};return await new Promise((E,N)=>{const $=setTimeout(()=>N(new Error(l)),2e4),D=({data:R})=>{clearTimeout($),c||m.destroyed?N(new Error(l)):R?.ready?E():N(new Error(R?.error||"Renderer failed to initialize"))};A.addEventListener("message",D,{once:!0}),A.start(),C.addEventListener("load",()=>{if(c||m.destroyed){clearTimeout($),N(new Error(l));return}try{C.contentWindow.postMessage({engine:p,library:T},"*",[k])}catch(R){clearTimeout($),N(R)}},{once:!0}),s().append(C)}).catch(E=>{throw A.close(),k.close(),C.remove(),E}),O},f=(p,l)=>{let m=r.get(p);return(!m||m.destroyed)&&(m={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},r.set(p,m),m.pending=v(p,l,m).then(T=>{if(c||m.destroyed||r.get(p)!==m)throw T.port1.close(),T.port2.close(),T.frame.remove(),new Error(l);return m.frame=T.frame,m.port1=T.port1,m.port2=T.port2,m.pending=null,m}).catch(T=>{throw r.get(p)===m&&r.delete(p),T})),m};return{getCached:x,render:(p,l,m,T,C,M)=>{const z=`${p}\0${m}\0${T}\0${l}`,A=x(z);if(A!==void 0)return Promise.resolve(A);const k=f(p,M),O=async()=>{if(C.aborted)throw C.reason;const N=k.pending?await k.pending:k;if(N.destroyed)throw new Error(M);if(C.aborted)throw C.reason;const $=o++;return await new Promise((D,R)=>{const J=()=>{clearTimeout(j),C.removeEventListener("abort",U),N.port1.removeEventListener("message",G)},U=()=>{J(),R(C.reason)},G=({data:P})=>{P?.id===$&&(J(),typeof P.svg=="string"&&P.svg?(g(z,P.svg),D(P.svg)):R(new Error(P?.error||"Renderer failed")))},j=setTimeout(()=>{J(),i(p),R(new Error(M))},2e4);C.addEventListener("abort",U,{once:!0}),N.port1.addEventListener("message",G);try{N.port1.postMessage({id:$,code:l,scheme:m,font:T})}catch(P){J(),i(p),R(P)}})},E=k.queue.then(O,O);return k.queue=E.catch(()=>{}),E},dispose:()=>{c=!0;for(const p of r.keys())i(p);r.clear(),e.clear(),a?.remove(),a=null}}}function Q(e,r){return Array.isArray(r)&&r.length>0?u.cloneElement(e,void 0,...r):u.cloneElement(e,void 0,r)}function se(e,r){let n=!1,a=null;for(let o=0;o<e.length;o+=1){const c=e[o],s=r(c,o);s!==c&&!n&&(n=!0,a=e.slice(0,o)),n&&a.push(s)}return n?a:e}function de(e,r,n){if(typeof e=="string")return Le.test(e)?t(u.Fragment,n!==void 0?{key:n}:null,t("br"),`
`):e;if(Array.isArray(e))return se(e,(c,s)=>de(c,r,`dsh-tbr-${s}`));if(!u.isValidElement(e)||typeof e.type=="string"&&je.has(e.type)||e.props?.dangerouslySetInnerHTML!=null||e.props?.children==null)return e;if(r.has(e))return r.get(e);const a=de(e.props.children,r),o=a===e.props.children?e:Q(e,a);return r.set(e,o),o}function le(e,r,n){if(Array.isArray(e))return se(e,o=>le(o,r,n));if(!u.isValidElement(e)||e.props?.children==null)return e;if(r.has(e))return r.get(e);let a=e;if(typeof e.type=="string"&&$e.has(e.type)){const o=de(e.props.children,n);o!==e.props.children&&(a=Q(e,o))}else if(e.type===u.Fragment||typeof e.type=="string"&&Pe.has(e.type)){const o=le(e.props.children,r,n);o!==e.props.children&&(a=Q(e,o))}return r.set(e,a),a}function ce(e,r,n,a){if(Array.isArray(e)){if(r.has(e))return r.get(e);const c=se(e,s=>ce(s,r,n,a));return r.set(e,c),c}if(!u.isValidElement(e)||e.props?.children==null)return e;if(r.has(e))return r.get(e);let o=e;if(e.type==="table")o=le(e,n,a);else if(e.type===u.Fragment||typeof e.type=="string"&&Re.has(e.type)){const c=ce(e.props.children,r,n,a);c!==e.props.children&&(o=Q(e,c))}return r.set(e,o),o}function We(e){const r=e?.MarkdownText;if(!r||typeof r!="object"||typeof r.type!="function")return;const n=Object.getOwnPropertyDescriptor(r,"type");if(n&&!n.writable&&!n.set)return;const a=r.type;if(a.__dshTableBrPatched)return;const o=new WeakMap,c=new WeakMap,s=new WeakMap;function x(...g){const d=g[0],i=a.apply(this,g);if(d?.omitHtml||typeof d?.text=="string"&&(!d.text.includes("|")||!Ie.test(d.text))||!u.isValidElement(i)||i.props?.children==null)return i;const v=ce(i.props.children,o,c,s);return v===i.props.children?i:Q(i,v)}return x.__dshTableBrPatched=!0,(a.displayName||a.name)&&(x.displayName=a.displayName||a.name),r.type=x,()=>{r.type===x&&(r.type=a)}}return{inject:["slots","locale","theme"],apply(e){e.effect(()=>e.locale.register(te,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code",tree:"Tree",jsonInspect:"Inspect JSON",jsonArray:"{n} items",jsonObject:"{n} keys",copyValue:"Copy value",copyJson:"Copy JSON",copyPath:"Copy path",copyPrettyJson:"Copy formatted JSON",copyCompactJson:"Copy compact JSON",copyFailedSimple:"Copy failed",collapseNode:"Collapse node",expandNode:"Expand node"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801",tree:"\u6811\u89C6\u56FE",jsonInspect:"\u68C0\u67E5 JSON",jsonArray:"{n} \u9879",jsonObject:"{n} \u952E",copyValue:"\u590D\u5236\u503C",copyJson:"\u590D\u5236 JSON",copyPath:"\u590D\u5236\u8DEF\u5F84",copyPrettyJson:"\u590D\u5236\u683C\u5F0F\u5316 JSON",copyCompactJson:"\u590D\u5236\u538B\u7F29 JSON",copyFailedSimple:"\u590D\u5236\u5931\u8D25",collapseNode:"\u6536\u8D77\u8282\u70B9",expandNode:"\u5C55\u5F00\u8282\u70B9"}}));const r=Ve();e.effect(()=>()=>r.dispose(),"diagram-preview: renderer pool"),e.effect(()=>We(y),"diagram-preview: markdown table br");const n={getSnapshot:()=>e.theme.getTheme(),subscribe:d=>e.on("theme/change",d)},a=d=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(d)}`;function o({lang:d,code:i,children:v,t:f,scheme:h,themeRevision:S,reserveHeight:p}){const l=ie[d],m=p>0?Math.min(440,Math.max(112,Math.round(p))):void 0,[T,C]=u.useState(!1),M=u.useMemo(()=>_e(),[h,S]),[z,A]=u.useState(!1),[k,O]=u.useState(null),[E,N]=u.useState(!1),[$,D]=u.useState(!1),[R,J]=u.useState(null),U=u.useRef(0),G=u.useRef(null),[j,P]=u.useState(()=>l==="svg"?fe(i):r.getCached(`${l}\0${h}\0${M}\0${i}`)??""),_=j?a(j):"",[X,Z]=u.useState(""),[pe,oe]=u.useReducer(B=>B+1,0);u.useEffect(()=>{if(Z(""),l==="svg"){P(fe(i));return}const B=r.getCached(`${l}\0${h}\0${M}\0${i}`);if(B!==void 0){P(B);return}const V=new AbortController,{signal:ue}=V;return r.render(l,i,h,M,ue,f("timeout")).then(me=>{ue.aborted||P(me)}).catch(me=>{ue.aborted||Z(me?.message||f("invalid"))}),()=>V.abort()},[l,i,h,M,pe,f]),u.useEffect(()=>{if(!$)return;const B=setTimeout(()=>D(!1),1200);return()=>clearTimeout(B)},[$]);const Y=u.useCallback((B,V)=>{J({id:++U.current,text:B,tone:V})},[]),w=u.useCallback(()=>J(null),[]);u.useEffect(()=>{if(!R||y?.Toast)return;const B=setTimeout(w,2200);return()=>clearTimeout(B)},[R,w]);const b=z||!!X,I=Se[l],H=l==="svg"||l==="graphviz",F=y?.Menu;function xe(){A(!1),X&&(Z(""),P(""),oe())}const ve=()=>{O({width:G.current?.naturalWidth||0,height:G.current?.naturalHeight||0})},He=()=>{he(i).then(B=>{B&&D(!0)})},Ce=async B=>{if(N(!1),B==="svg"){if(!j)return;ae(new Blob([j],{type:"image/svg+xml;charset=utf-8"}),`${l}-diagram.svg`);return}if(B==="png"){try{const V=await re(_,H);ae(V,`${l}-diagram.png`)}catch{Y(f("copyFailed"))}return}if(B==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const V=await re(_,H);await navigator.clipboard.write([new ClipboardItem({"image/png":V})]),Y(f("copiedImage"),"success")}catch{Y(f("copyFailed"))}},qe=u.useMemo(()=>[{id:"copy-png",label:f("copyImage"),icon:t(L,{Comp:y?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:f("downloadPng"),icon:t(L,{Comp:y?.IconDownloadOutlineRegular,fallback:"P",size:14})},...j?[{id:"svg",label:f("downloadSvg"),icon:t(L,{Comp:y?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[f,j]),ke=W({label:f("export"),icon:t(L,{Comp:y?.IconDownloadOutlineRegular,fallback:"\u2193",size:14}),tipDisabled:E,"aria-haspopup":F?"menu":void 0,"aria-expanded":F?E:void 0,onClick:()=>{F?N(B=>!B):Ce("svg")}});return t("section",{className:"dsh-diagram","aria-label":I},t("header",{className:"dsh-diagram-header"},t("span",{className:"dsh-diagram-title"},d||I),t("div",{className:"dsh-diagram-actions"},t("div",{className:"dsh-diagram-segment",role:"group","aria-label":I},t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!b,onClick:xe},f("preview")),t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":b,onClick:()=>A(!0)},f("code"))),t("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!b&&_&&(F?t(F,{open:E,anchor:ke,items:qe,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:Ce,onClose:()=>N(!1)}):ke),!b&&_&&W({label:f("enlarge"),icon:t(L,{Comp:y?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:ve}),W({label:f($?"copiedCode":"copyCode"),icon:t(L,{Comp:$?y?.IconCheckOutlineRegular:y?.IconCopyOutlineRegular,fallback:$?"\u2713":"\u29C9",size:14}),onClick:He}))),X&&t("div",{className:"dsh-diagram-error",role:"status","data-failed":""},t("div",{className:"dsh-diagram-error-main"},t("span",{className:"dsh-diagram-error-icon"},t(L,{Comp:y?.IconWarningOutlineRegular,fallback:"!",size:14})),t("span",{className:"dsh-diagram-error-text"},`${f("failed")} ${X}`)),W({label:f("retry"),icon:t(L,{Comp:y?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14}),onClick:xe})),b?t("div",{className:"dsh-diagram-code"},v):_?t("div",{className:"dsh-diagram-body",style:T||!m?void 0:{minHeight:m,boxSizing:"border-box"}},t("button",{type:"button",className:"dsh-diagram-canvas","data-paper":H,"aria-label":`${I} \xB7 ${f("enlarge")}`,"aria-haspopup":"dialog",onClick:ve},t("img",{ref:G,src:_,alt:I,onLoad:()=>C(!0),onError:()=>Z(f("invalid"))}))):t("div",{className:"dsh-diagram-loading",role:"status",style:m?{minHeight:m,boxSizing:"border-box"}:void 0},y?.StateDot?t(y.StateDot,{state:"ongoing"}):t("span",{className:"dsh-diagram-spin"},t(L,{Comp:y?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),t("span",null,f("loading"))),k!==null&&t(De,{title:I,picture:_,svgText:j,engine:l,paper:H,natural:k,t:f,dismiss:()=>O(null)}),ye(R,w))}function c(d){const i=typeof d.useTheme=="function"?d.useTheme(m=>`${m.active.colorScheme}\0${m.revision??0}`):`${e.theme.getTheme()?.active?.colorScheme??"light"}\0${e.theme.getTheme()?.revision??0}`,v=u.useRef(null),f=u.useRef(0);if((u.useLayoutEffect??u.useEffect)(()=>{const m=v.current?.offsetHeight;d.streaming&&m>0&&(f.current=m)}),d.streaming)return t("div",{ref:v,className:"dsh-diagram-stream"},d.children);const S=i.indexOf("\0"),p=S>0?i.slice(0,S):"light",l=S>0?i.slice(S+1):"0";return t(o,{...d,scheme:p,themeRevision:l,reserveHeight:f.current,key:`${d.lang}:${d.code}`})}function s({lang:d,code:i,parsed:v,children:f,t:h}){const S=y?.JsonTree,p=y?.Modal,l=y?.Button,[m,T]=u.useState(!1),[C,M]=u.useState(!1),[z,A]=u.useState(!1);u.useEffect(()=>{if(!z)return;const N=setTimeout(()=>A(!1),1200);return()=>clearTimeout(N)},[z]);const k=u.useMemo(()=>({copyValue:h("copyValue"),copyJson:h("copyJson"),copyPath:h("copyPath"),copyPrettyJson:h("copyPrettyJson"),copyCompactJson:h("copyCompactJson"),copied:h("copiedCode"),copyFailed:h("copyFailedSimple"),collapseNode:h("collapseNode"),expandNode:h("expandNode"),copyButtonTitle:N=>N}),[h]);if(!S)return f;const O=v.kind==="array"?h("jsonArray",{n:v.count}):h("jsonObject",{n:v.count}),E=()=>{he(i).then(N=>{N&&A(!0)})};return t("section",{className:"dsh-diagram","aria-label":`${d} \xB7 ${O}`},t("header",{className:"dsh-diagram-header","data-text-interaction-exclude":""},t("div",{className:"dsh-diagram-title-row"},t("span",{className:"dsh-diagram-title"},d),t("span",{className:"dsh-diagram-meta"},O)),t("div",{className:"dsh-diagram-actions"},t("div",{className:"dsh-diagram-segment",role:"group","aria-label":h("jsonInspect")},t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!m,onClick:()=>T(!1)},h("tree")),t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":m,onClick:()=>T(!0)},h("code"))),t("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!m&&p&&W({label:h("jsonInspect"),icon:t(L,{Comp:y?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:()=>M(!0)}),W({label:h(z?"copiedCode":"copyCode"),icon:t(L,{Comp:z?y?.IconCheckOutlineRegular:y?.IconCopyOutlineRegular,fallback:z?"\u2713":"\u29C9",size:14}),onClick:E}))),m?t("div",{className:"dsh-diagram-code"},f):t("div",{className:"dsh-diagram-json-body","data-text-interaction-exclude":""},t(S,{data:v.data,label:`${d} \xB7 ${O}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:3,labels:k})),C&&p&&t(p,{open:!0,title:`${d.toUpperCase()} \xB7 ${O}`,closeLabel:h("close"),className:"dsh-diagram-json-modal",contentClassName:"dsh-diagram-json-modal-body",onClose:()=>M(!1),footer:t("div",{className:"dsh-diagram-json-modal-foot"},l?t(l,{variant:"outline",size:"sm",onClick:E},h(z?"copiedCode":"copyJson")):t("button",{type:"button",onClick:E},h(z?"copiedCode":"copyJson")),l?t(l,{variant:"primary",size:"sm",onClick:()=>M(!1)},h("close")):t("button",{type:"button",onClick:()=>M(!1)},h("close")))},t(S,{data:v.data,label:`${d} \xB7 ${O}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:4,labels:k})))}function x({lang:d,code:i,streaming:v,children:f,t:h}){const S=typeof d=="string"?d.trim().toLowerCase():"",p=u.useMemo(()=>v||!y?.JsonTree?null:we(i,S),[i,S,v]);return p?t(s,{lang:S||"json",code:i,parsed:p,children:f,t:h,key:`${S}:${i}`}):f}function g({lang:d,code:i,streaming:v,children:f,t:h}){const S=typeof d=="string"?d.trim().toLowerCase():"",[p,l]=u.useState(!1),m=u.useRef(null),T=u.useMemo(()=>Fe(i),[i]);if(Ae.has(S)||Object.hasOwn(ie,S)||!v&&ge.has(S)&&y?.JsonTree&&we(i,S))return f;const C=!v&&T>Me,M=C&&!p,z=T-ze;return t("div",{ref:m,className:"dsh-code-fold","data-foldable":C?"true":void 0,"data-collapsed":M?"true":void 0},f,C&&t("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":p,"data-text-interaction-exclude":"",onClick:()=>{if(p){const k=m.current;k&&typeof k.getBoundingClientRect=="function"&&k.getBoundingClientRect().top<0&&typeof k.scrollIntoView=="function"&&k.scrollIntoView({block:"nearest"})}l(k=>!k)}},t(L,{Comp:p?y?.IconChevronUpOutlineRegular:y?.IconChevronDownOutlineRegular,fallback:p?"\u25B4":"\u25BE",size:14}),t("span",null,p?h("collapseCode"):h("expandCode",{n:z}))))}e.slots.inject(ee,()=>[e.slots.register({name:ee,id:"dsh-diagram-preview",order:-10,locale:te},g),...Object.keys(ie).map(d=>e.slots.register({name:ee,key:d,id:"dsh-diagram-preview",locale:te,inject:()=>({hooks:{theme:n}})},c)),...Array.from(ge,d=>e.slots.register({name:ee,key:d,id:"dsh-diagram-preview",locale:te},x))])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
.dsh-diagram-title-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}
.dsh-diagram-meta {
  flex: none;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dsh-diagram-json-body {
  max-height: 440px;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 12px 14px;
}
.dsh-diagram-json-modal {
  width: min(860px, 100%);
  max-height: 100%;
}
.dsh-diagram-json-modal-body {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-diagram-json-modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
@container (max-width: 420px) {
  .dsh-diagram-header { padding: 6px 8px 6px 10px; }
  .dsh-diagram-seg-btn { padding: 0 6px; }
  .dsh-diagram-meta { display: none; }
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
