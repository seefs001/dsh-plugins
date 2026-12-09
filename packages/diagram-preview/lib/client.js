window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(H){const c=H("react");let b=null;try{b=H("@deepseek-ai/dsh-client-ui-primitives")}catch{}const t=c.createElement,ee="conversation.chat.markdown.fence",te="diagramPreview",ue={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},Oe={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},Ae=.25,Ie=4,q=.25,Be=64,Le=25,$e=12,ve=new Set(["json","jsonc"]),Pe=new Set(["dsh-ui","dsh-components"]),je=/(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i,Fe=512*1024,_e=32,Y=new Map,Je=new Set(["math","action-card","canvas-card","dsh-canvas","board-card","dsh-board","dsh-ui","dsh-components"]),De=/<br\s*\/?>/i,We=/^<br\s*\/?>$/i,Ge=new Set(["div","blockquote","ul","ol","li","section"]),Ve=new Set(["table","thead","tbody","tfoot","tr"]),Ue=new Set(["th","td"]),He=new Set(["code","pre","svg","math","script","style"]);function Ke(){try{if(typeof document>"u"||!document.body)return"";const e=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return e||getComputedStyle(document.body).fontFamily||""}catch{return""}}function Ce(e){if(typeof e!="string")return"";const a=e.trim();if(!a)return"";const n=a.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return n;try{const r=new DOMParser().parseFromString(n,"image/svg+xml");if(r.querySelector("parsererror"))return n;const o=r.documentElement;if(!o||o.localName.toLowerCase()!=="svg")return n;o.getAttribute("xmlns")||o.setAttribute("xmlns","http://www.w3.org/2000/svg");const d=o.getAttribute("viewBox");if(d){const s=d.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s[2]>0&&s[3]>0&&s.every(Number.isFinite)){const S=o.getAttribute("width"),p=o.getAttribute("height");(!S||S.endsWith("%"))&&o.setAttribute("width",String(Math.ceil(s[2]))),(!p||p.endsWith("%"))&&o.setAttribute("height",String(Math.ceil(s[3])));const N=o.getAttribute("style");if(N&&/max-width\s*:/i.test(N)){const f=N.replace(/max-width\s*:[^;]+;?/gi,"").trim();f?o.setAttribute("style",f):o.removeAttribute("style")}}}return new XMLSerializer().serializeToString(o)}catch{return n}}function ke(e){return b?.writeClipboard?b.writeClipboard(e):navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function se(e,a){return new Promise((n,r)=>{const o=new Image;o.addEventListener("load",()=>{const d=Math.max(1,o.naturalWidth||800),s=Math.max(1,o.naturalHeight||600),S=Math.min(2,4096/Math.max(d,s)),p=document.createElement("canvas");p.width=Math.round(d*S),p.height=Math.round(s*S);const N=p.getContext("2d");if(!N){r(new Error("Canvas unavailable"));return}a&&(N.fillStyle="#ffffff",N.fillRect(0,0,p.width,p.height)),N.scale(S,S),N.drawImage(o,0,0,d,s),p.toBlob(f=>f?n(f):r(new Error("PNG export failed")),"image/png")},{once:!0}),o.addEventListener("error",()=>r(new Error("Image decode failed")),{once:!0}),o.src=e})}function le(e,a){const n=URL.createObjectURL(e),r=document.createElement("a");r.href=n,r.download=a,document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}function Se({label:e,disabled:a=!1,side:n="top",children:r}){const o=b?.Tooltip;return o&&c.isValidElement(r)?t(o,{label:e,disabled:a,side:n,portal:!0},r):r}function W({label:e,icon:a,onClick:n,disabled:r,tipDisabled:o=!1,side:d="top",...s}){const S=b?.Button,p=S?t(S,{variant:"ghost",size:"sm",className:"dsh-diagram-icon-btn",icon:a,disabled:r,"aria-label":e,title:b?.Tooltip?void 0:e,onClick:n,...s}):t("button",{type:"button",className:"dsh-diagram-icon-btn",disabled:r,"aria-label":e,title:e,onClick:n,...s},a);return t(Se,{label:e,disabled:o,side:d},p)}function Ne(e,a){if(!e)return null;const n=b?.Toast;return n?t(n,{key:e.id,text:e.text,tone:e.tone,icon:e.tone==="success"?void 0:t(A,{Comp:b?.IconWarningOutlineRegular,fallback:"!",size:16}),holdMs:2200,onDone:a}):null}function Xe(e){if(typeof e!="string"||!e)return 0;const a=e.endsWith(`
`)?e.length-1:e.length;if(a<=0)return 0;let n=1;for(let r=0;r<a;r++)e.charCodeAt(r)===10&&n++;return n}function Ze(e){let a="",n=0,r=!1,o=!1;const d=e.length;for(;n<d;){const p=e[n];if(r){a+=p,o?o=!1:p==="\\"?o=!0:p==='"'&&(r=!1),n++;continue}if(p==='"'){r=!0,a+=p,n++;continue}if(p==="/"&&e[n+1]==="/"){for(n+=2;n<d&&e[n]!==`
`;)n++;continue}if(p==="/"&&e[n+1]==="*"){for(n+=2;n<d&&!(e[n]==="*"&&e[n+1]==="/");)n++;n+=2;continue}a+=p,n++}let s="";r=!1,o=!1;const S=a.length;for(let p=0;p<S;p++){const N=a[p];if(r){s+=N,o?o=!1:N==="\\"?o=!0:N==='"'&&(r=!1);continue}if(N==='"'){r=!0,s+=N;continue}if(N===","){let f=p+1;for(;f<S&&/\s/.test(a[f]);)f++;if(a[f]==="}"||a[f]==="]")continue}s+=N}return s}function Ee(e,a){if(typeof e!="string"||!e||e.length>Fe)return null;const n=`${a}\0${e}`;if(Y.has(n))return Y.get(n);let r=null;try{const o=a==="jsonc"?Ze(e):e,d=JSON.parse(o);if(d!==null&&typeof d=="object"){const s=Array.isArray(d),S=s?d.length:Object.keys(d).length;S>0&&(r={data:d,kind:s?"array":"object",count:S})}}catch{r=null}if(Y.size>=_e){const o=Y.keys().next().value;o!==void 0&&Y.delete(o)}return Y.set(n,r),r}function A({Comp:e,fallback:a,size:n=14}){return e?t(e,{size:n,"aria-hidden":"true"}):t("span",{"aria-hidden":"true"},a)}function qe({picture:e,svgText:a,engine:n,title:r,paper:o,natural:d,t:s,dismiss:S}){const[p,N]=c.useState("fit"),[f,L]=c.useState(1),[F,D]=c.useState(null),[Z,y]=c.useState(!1),h=c.useRef(null),v=c.useRef(null),i=c.useRef(0),m=b?.Modal,k=b?.Button,u=b?.ZoomControls,T=d.width>0&&d.height>0?d.width/d.height:1,l=c.useCallback((C,x)=>{D({id:++i.current,text:C,tone:x})},[]),E=c.useCallback(()=>D(null),[]);c.useEffect(()=>{if(!F||b?.Toast)return;const C=setTimeout(E,2500);return()=>clearTimeout(C)},[F,E]);const g=c.useCallback(C=>{const x=Math.round(Math.min(Ie,Math.max(Ae,C))*100)/100;N("scale"),L(x)},[]),w=c.useCallback(()=>{N("fit"),L(1)},[]);c.useEffect(()=>{const C=x=>{if(x.defaultPrevented||x.metaKey||x.ctrlKey||x.altKey)return;const j=x.target;j instanceof HTMLElement&&(j.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(j.tagName))||(x.key==="+"||x.key==="="?(x.preventDefault(),g((p==="fit"?1:f)+q)):x.key==="-"?(x.preventDefault(),g((p==="fit"?1:f)-q)):x.key==="0"&&(x.preventDefault(),w()))};return window.addEventListener("keydown",C),()=>window.removeEventListener("keydown",C)},[g,w,p,f]);const M=async()=>{D(null);try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const C=await se(e,o);await navigator.clipboard.write([new ClipboardItem({"image/png":C})]),l(s("copiedImage"),"success")}catch{l(s("copyFailed"))}},P=()=>{a&&le(new Blob([a],{type:"image/svg+xml;charset=utf-8"}),`${n}-diagram.svg`)},R=async()=>{D(null);try{const C=await se(e,o);le(C,`${n}-diagram.png`)}catch{l(s("copyFailed"))}},$=C=>{if(!C.ctrlKey&&!C.metaKey)return;C.preventDefault();const x=C.deltaY<0?q:-q;g((p==="fit"?1:f)+x)},O=C=>{if(C.button!==0||p==="fit")return;const x=h.current;if(x&&!(x.scrollWidth<=x.clientWidth&&x.scrollHeight<=x.clientHeight)){v.current={x:C.clientX,y:C.clientY,left:x.scrollLeft,top:x.scrollTop},y(!0);try{x.setPointerCapture(C.pointerId)}catch{}}},I=C=>{const x=v.current,j=h.current;!x||!j||(j.scrollLeft=x.left-(C.clientX-x.x),j.scrollTop=x.top-(C.clientY-x.y))},_=C=>{if(v.current){v.current=null,y(!1);try{h.current?.releasePointerCapture(C.pointerId)}catch{}}},z=p==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${T}))`}:d.width>0?{width:`${Math.round(d.width*f)}px`}:{width:`min(calc(${Math.round(f*100)}cqw - 56px), calc((${Math.round(f*100)}cqh - 96px) * ${T}))`},J=(C,x,j,U,K)=>t(Se,{label:C,side:"bottom"},k?t(k,{variant:"ghost",size:"sm",icon:t(A,{Comp:x,fallback:j,size:14}),"aria-label":C,onClick:U},t("span",{className:"dsh-diagram-lightbox-btn-text"},C),K?t("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},K):null):t("button",{type:"button",className:"dsh-diagram-icon-btn",title:C,"aria-label":C,onClick:U},t(A,{Comp:x,fallback:j,size:14}),K?t("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},K):null)),G=c.useMemo(()=>({controls:s("zoom"),out:s("zoomOut"),into:s("zoomIn"),menu:s("zoom"),value:C=>`${Math.round(C)}%`}),[s]),V=c.useMemo(()=>({label:s("fit"),selected:p==="fit",onSelect:w}),[s,p,w]),ae=c.useCallback(()=>{},[]),oe=t("div",{className:"dsh-diagram-lightbox-shell"},t("div",{className:"dsh-diagram-lightbox-bar"},t("h2",{className:"dsh-diagram-lightbox-title"},r),t("div",{className:"dsh-diagram-lightbox-tools"},J(s("copyImage"),b?.IconCopyOutlineRegular,"PNG",M),J(s("downloadPng"),b?.IconDownloadOutlineRegular,"PNG",R,"PNG"),a&&J(s("downloadSvg"),b?.IconDownloadOutlineRegular,"SVG",P,"SVG"),W({label:s("close"),icon:t(A,{Comp:b?.IconCloseOutlineRegular,fallback:"\xD7",size:16}),side:"bottom",onClick:S}))),t("div",{className:"dsh-diagram-lightbox-stage"},t("div",{ref:h,className:"dsh-diagram-viewport","data-pannable":p!=="fit","data-dragging":Z,tabIndex:0,role:"region","aria-label":`${r} \xB7 ${s("enlarge")}`,onWheel:$,onPointerDown:O,onPointerMove:I,onPointerUp:_,onPointerCancel:_},t("div",{className:"dsh-diagram-sheet"},t("div",{className:"dsh-diagram-sheet-frame","data-paper":o},t("img",{src:e,alt:r,style:z,draggable:!1})))),u?t(u,{zoom:f,fit:V,labels:G,visible:!0,onZoom:g,onActiveChange:ae}):t("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":s("zoom")},t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s("zoomOut"),onClick:()=>g((p==="fit"?1:f)-q)},"\u2212"),t("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:w},p==="fit"?s("fit"):`${Math.round(f*100)}%`),t("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s("zoomIn"),onClick:()=>g((p==="fit"?1:f)+q)},"+")))),de=Ne(F,E);return m?t(c.Fragment,null,t(m,{open:!0,headless:!0,title:`${r} \xB7 ${s("enlarge")}`,className:"dsh-diagram-lightbox",onClose:S},oe),de):t(c.Fragment,null,oe,de)}function Ye(){const e=document.currentScript.nonce,a=r=>{if(typeof r!="string")return"";const o=r.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const d=new DOMParser().parseFromString(o,"image/svg+xml");if(d.querySelector("parsererror"))return o;const s=d.documentElement;if(!s||s.localName.toLowerCase()!=="svg")return o;s.getAttribute("xmlns")||s.setAttribute("xmlns","http://www.w3.org/2000/svg");const S=s.getAttribute("viewBox");if(S){const p=S.trim().split(/[\s,]+/).map(Number);if(p.length===4&&p[2]>0&&p[3]>0&&p.every(Number.isFinite)){const N=s.getAttribute("width"),f=s.getAttribute("height");(!N||N.endsWith("%"))&&s.setAttribute("width",String(Math.ceil(p[2]))),(!f||f.endsWith("%"))&&s.setAttribute("height",String(Math.ceil(p[3])));const L=s.getAttribute("style");if(L&&/max-width\s*:/i.test(L)){const F=L.replace(/max-width\s*:[^;]+;?/gi,"").trim();F?s.setAttribute("style",F):s.removeAttribute("style")}}}return new XMLSerializer().serializeToString(s)}catch{return o}},n=(r,o)=>{const d=o||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return r==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:d,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:d,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function r(o){if(o.source!==window.parent||!o.ports[0])return;window.removeEventListener("message",r);const d=o.ports[0],{library:s,engine:S}=o.data;let p=null,N=null;try{const f=document.createElement("script");f.nonce=e,f.textContent=s,document.head.append(f),d.postMessage({ready:!0})}catch(f){d.postMessage({ready:!1,error:String(f?.message||f).slice(0,360)}),d.close();return}d.addEventListener("message",async({data:f})=>{const{id:L,code:F,scheme:D,font:Z}=f;try{let y;if(S==="mermaid"){const h=`${D}\0${Z||""}`;N!==h&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:n(D,Z),flowchart:{useMaxWidth:!0,padding:16,nodeSpacing:56,rankSpacing:60,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:56,boxMargin:12,messageMargin:38},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),N=h);const v=`diagram-${L}`;try{y=(await window.mermaid.render(v,F,document.body)).svg}finally{document.getElementById(v)?.remove(),document.getElementById(`d${v}`)?.remove()}}else if(S==="graphviz")p||(p=window.Viz.instance()),y=(await p).renderString(F,{format:"svg"});else{const h=JSON.parse(F);if(!h||typeof h!="object"||Array.isArray(h)||!("series"in h||"baseOption"in h))throw new Error("Expected an ECharts option object with series or baseOption");const v=window.echarts.init(null,D==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{v.setOption({backgroundColor:"transparent",...h,animation:!1}),y=v.renderToSVGString()}finally{v.dispose()}}d.postMessage({id:L,svg:a(y)})}catch(y){d.postMessage({id:L,error:String(y?.message||y).slice(0,360)})}}),d.start()})}function Qe(){const e=new Map,a=new Map,n=new Map;let r=null,o=1,d=!1;const s=()=>(r?.isConnected||(r=document.createElement("div"),r.className="dsh-diagram-stage",r.setAttribute("aria-hidden","true"),document.body.append(r)),r),S=y=>{const h=e.get(y);if(h!==void 0)return e.delete(y),e.set(y,h),h},p=(y,h)=>{if(e.delete(y),e.set(y,h),e.size>Be){const v=e.keys().next().value;v!==void 0&&e.delete(v)}},N=y=>{let h=n.get(y);return h||(h=H.async(`./client.${y}.js`).catch(v=>{throw n.delete(y),v}),n.set(y,h)),h},f=y=>{const h=a.get(y);h&&(a.delete(y),h.destroyed=!0,h.port1?.close(),h.port2?.close(),h.frame?.remove())},L=async(y,h,v)=>{const i=await N(y);if(d||v.destroyed)throw new Error(h);const m=document.createElement("iframe");m.sandbox="allow-scripts",m.tabIndex=-1,m.setAttribute("aria-hidden","true");const k=Array.from(crypto.getRandomValues(new Uint32Array(4)),g=>g.toString(16).padStart(8,"0")).join(""),u=`default-src 'none'; script-src 'nonce-${k}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;m.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${u}"><body><script nonce="${k}">(${Ye.toString()})();<\/script>`;const{port1:T,port2:l}=new MessageChannel,E={frame:m,port1:T,port2:l};return await new Promise((g,w)=>{const M=setTimeout(()=>w(new Error(h)),2e4),P=({data:R})=>{clearTimeout(M),d||v.destroyed?w(new Error(h)):R?.ready?g():w(new Error(R?.error||"Renderer failed to initialize"))};T.addEventListener("message",P,{once:!0}),T.start(),m.addEventListener("load",()=>{if(d||v.destroyed){clearTimeout(M),w(new Error(h));return}try{m.contentWindow.postMessage({engine:y,library:i},"*",[l])}catch(R){clearTimeout(M),w(R)}},{once:!0}),s().append(m)}).catch(g=>{throw T.close(),l.close(),m.remove(),g}),E},F=(y,h)=>{let v=a.get(y);return(!v||v.destroyed)&&(v={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},a.set(y,v),v.pending=L(y,h,v).then(i=>{if(d||v.destroyed||a.get(y)!==v)throw i.port1.close(),i.port2.close(),i.frame.remove(),new Error(h);return v.frame=i.frame,v.port1=i.port1,v.port2=i.port2,v.pending=null,v}).catch(i=>{throw a.get(y)===v&&a.delete(y),i})),v};return{getCached:S,render:(y,h,v,i,m,k)=>{const u=`${y}\0${v}\0${i}\0${h}`,T=S(u);if(T!==void 0)return Promise.resolve(T);const l=F(y,k),E=async()=>{if(m.aborted)throw m.reason;const w=l.pending?await l.pending:l;if(w.destroyed)throw new Error(k);if(m.aborted)throw m.reason;const M=o++;return await new Promise((P,R)=>{const $=()=>{clearTimeout(_),m.removeEventListener("abort",O),w.port1.removeEventListener("message",I)},O=()=>{$(),R(m.reason)},I=({data:z})=>{z?.id===M&&($(),typeof z.svg=="string"&&z.svg?(p(u,z.svg),P(z.svg)):R(new Error(z?.error||"Renderer failed")))},_=setTimeout(()=>{$(),f(y),R(new Error(k))},2e4);m.addEventListener("abort",O,{once:!0}),w.port1.addEventListener("message",I);try{w.port1.postMessage({id:M,code:h,scheme:v,font:i})}catch(z){$(),f(y),R(z)}})},g=l.queue.then(E,E);return l.queue=g.catch(()=>{}),g},dispose:()=>{d=!0;for(const y of a.keys())f(y);a.clear(),e.clear(),r?.remove(),r=null}}}function re(e,a){return Array.isArray(a)&&a.length>0?c.cloneElement(e,void 0,...a):c.cloneElement(e,void 0,a)}function me(e,a){let n=!1,r=null;for(let o=0;o<e.length;o+=1){const d=e[o],s=a(d,o);s!==d&&!n&&(n=!0,r=e.slice(0,o)),n&&r.push(s)}return n?r:e}function fe(e,a,n){if(typeof e=="string")return We.test(e)?t(c.Fragment,n!==void 0?{key:n}:null,t("br"),`
`):e;if(Array.isArray(e))return me(e,(d,s)=>fe(d,a,`dsh-tbr-${s}`));if(!c.isValidElement(e)||typeof e.type=="string"&&He.has(e.type)||e.props?.dangerouslySetInnerHTML!=null||e.props?.children==null)return e;if(a.has(e))return a.get(e);const r=fe(e.props.children,a),o=r===e.props.children?e:re(e,r);return a.set(e,o),o}function ge(e,a,n){if(Array.isArray(e))return me(e,o=>ge(o,a,n));if(!c.isValidElement(e)||e.props?.children==null)return e;if(a.has(e))return a.get(e);let r=e;if(typeof e.type=="string"&&Ue.has(e.type)){const o=fe(e.props.children,n);o!==e.props.children&&(r=re(e,o))}else if(e.type===c.Fragment||typeof e.type=="string"&&Ve.has(e.type)){const o=ge(e.props.children,a,n);o!==e.props.children&&(r=re(e,o))}return a.set(e,r),r}function he(e,a,n,r){if(Array.isArray(e)){if(a.has(e))return a.get(e);const d=me(e,s=>he(s,a,n,r));return a.set(e,d),d}if(!c.isValidElement(e)||e.props?.children==null)return e;if(a.has(e))return a.get(e);let o=e;if(e.type==="table")o=ge(e,n,r);else if(e.type===c.Fragment||typeof e.type=="string"&&Ge.has(e.type)){const d=he(e.props.children,a,n,r);d!==e.props.children&&(o=re(e,d))}return a.set(e,o),o}function et(e){const a=e?.MarkdownText;if(!a||typeof a!="object"||typeof a.type!="function")return;const n=Object.getOwnPropertyDescriptor(a,"type");if(n&&!n.writable&&!n.set)return;const r=a.type;if(r.__dshTableBrPatched)return;const o=new WeakMap,d=new WeakMap,s=new WeakMap;function S(...p){const N=p[0],f=r.apply(this,p);if(N?.omitHtml||typeof N?.text=="string"&&(!N.text.includes("|")||!De.test(N.text))||!c.isValidElement(f)||f.props?.children==null)return f;const L=he(f.props.children,o,d,s);return L===f.props.children?f:re(f,L)}return S.__dshTableBrPatched=!0,(r.displayName||r.name)&&(S.displayName=r.displayName||r.name),a.type=S,()=>{a.type===S&&(a.type=r)}}return{inject:["slots","locale","theme"],apply(e){e.effect(()=>e.locale.register(te,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code",tree:"Tree",jsonInspect:"Inspect JSON",jsonArray:"{n} items",jsonObject:"{n} keys",copyValue:"Copy value",copyJson:"Copy JSON",copyPath:"Copy path",copyPrettyJson:"Copy formatted JSON",copyCompactJson:"Copy compact JSON",copyFailedSimple:"Copy failed",collapseNode:"Collapse node",expandNode:"Expand node",uiPreview:"Component view",uiWrap:"Wrap lines",uiUnwrap:"Unwrap lines"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801",tree:"\u6811\u89C6\u56FE",jsonInspect:"\u68C0\u67E5 JSON",jsonArray:"{n} \u9879",jsonObject:"{n} \u952E",copyValue:"\u590D\u5236\u503C",copyJson:"\u590D\u5236 JSON",copyPath:"\u590D\u5236\u8DEF\u5F84",copyPrettyJson:"\u590D\u5236\u683C\u5F0F\u5316 JSON",copyCompactJson:"\u590D\u5236\u538B\u7F29 JSON",copyFailedSimple:"\u590D\u5236\u5931\u8D25",collapseNode:"\u6536\u8D77\u8282\u70B9",expandNode:"\u5C55\u5F00\u8282\u70B9",uiPreview:"\u7EC4\u4EF6\u89C6\u56FE",uiWrap:"\u81EA\u52A8\u6362\u884C",uiUnwrap:"\u53D6\u6D88\u6362\u884C"}}));const a=Qe();e.effect(()=>()=>a.dispose(),"diagram-preview: renderer pool");const n={current:null};e.inject?.(["sidebarRight"],i=>{n.current=i.sidebarRight,i.effect(()=>()=>{n.current===i.sidebarRight&&(n.current=null)},"diagram-preview: sidebarRight")});let r=null,o=null;const d=new Set,s=()=>{if(r)return Promise.resolve(r);if(typeof H.syncChunk=="function"){const i=H.syncChunk("./client.ui.js");if(i)return r=i,Promise.resolve(r)}return!o&&typeof H.async=="function"&&(o=H.async("./client.ui.js").then(i=>{r=i;for(const m of d)m();return i},()=>(o=null,null))),o},S=i=>{const[,m]=c.useState(0);return c.useEffect(()=>{if(!i||r)return;const k=()=>m(u=>u+1);return d.add(k),s(),()=>{d.delete(k)}},[i]),!r&&i&&typeof H.syncChunk=="function"&&(r=H.syncChunk("./client.ui.js")??null),r},p=i=>encodeURIComponent(i).replace(/%3A/gi,":"),N=(i,m,k,u)=>{const T=n.current;if(!T||typeof T.openResource!="function"||typeof k!="string")return!1;const l=k.trim();if(!l)return!1;const g=l.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(l)?l:m?`${String(m).replace(/[\\/]+$/,"")}/${l.replace(/^\.\//,"")}`:"";if(!g||!i)return!1;const w=`dsh-resource://file/session/${p(i)}/${g.replace(/\\/g,"/").split("/").map(p).join("/")}`,M={};return(u?.destination==="sidebar"||u?.destination==="float")&&(M.destination=u.destination),Number.isInteger(u?.line)&&(M.params={line:u.line,...Number.isInteger(u?.column)?{column:u.column}:{}}),T.openResource(w,Object.keys(M).length?M:void 0),!0};e.effect(()=>et(b),"diagram-preview: markdown table br");const f={getSnapshot:()=>e.theme.getTheme(),subscribe:i=>e.on("theme/change",i)},L=i=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(i)}`;function F({lang:i,code:m,children:k,t:u,scheme:T,themeRevision:l,reserveHeight:E}){const g=ue[i],w=E>0?Math.min(440,Math.max(112,Math.round(E))):void 0,[M,P]=c.useState(!1),R=c.useMemo(()=>Ke(),[T,l]),[$,O]=c.useState(!1),[I,_]=c.useState(null),[z,J]=c.useState(!1),[G,V]=c.useState(!1),[ae,oe]=c.useState(null),de=c.useRef(0),C=c.useRef(null),[x,j]=c.useState(()=>g==="svg"?Ce(m):a.getCached(`${g}\0${T}\0${R}\0${m}`)??""),U=x?L(x):"",[K,ce]=c.useState(""),[tt,rt]=c.useReducer(B=>B+1,0);c.useEffect(()=>{if(ce(""),g==="svg"){j(Ce(m));return}const B=a.getCached(`${g}\0${T}\0${R}\0${m}`);if(B!==void 0){j(B);return}const X=new AbortController,{signal:we}=X;return a.render(g,m,T,R,we,u("timeout")).then(xe=>{we.aborted||j(xe)}).catch(xe=>{we.aborted||ce(xe?.message||u("invalid"))}),()=>X.abort()},[g,m,T,R,tt,u]),c.useEffect(()=>{if(!G)return;const B=setTimeout(()=>V(!1),1200);return()=>clearTimeout(B)},[G]);const be=c.useCallback((B,X)=>{oe({id:++de.current,text:B,tone:X})},[]),ye=c.useCallback(()=>oe(null),[]);c.useEffect(()=>{if(!ae||b?.Toast)return;const B=setTimeout(ye,2200);return()=>clearTimeout(B)},[ae,ye]);const ne=$||!!K,Q=Oe[g],pe=g==="svg"||g==="graphviz",ie=b?.Menu;function Te(){O(!1),K&&(ce(""),j(""),rt())}const Me=()=>{_({width:C.current?.naturalWidth||0,height:C.current?.naturalHeight||0})},at=()=>{ke(m).then(B=>{B&&V(!0)})},ze=async B=>{if(J(!1),B==="svg"){if(!x)return;le(new Blob([x],{type:"image/svg+xml;charset=utf-8"}),`${g}-diagram.svg`);return}if(B==="png"){try{const X=await se(U,pe);le(X,`${g}-diagram.png`)}catch{be(u("copyFailed"))}return}if(B==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const X=await se(U,pe);await navigator.clipboard.write([new ClipboardItem({"image/png":X})]),be(u("copiedImage"),"success")}catch{be(u("copyFailed"))}},ot=c.useMemo(()=>[{id:"copy-png",label:u("copyImage"),icon:t(A,{Comp:b?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:u("downloadPng"),icon:t(A,{Comp:b?.IconDownloadOutlineRegular,fallback:"P",size:14})},...x?[{id:"svg",label:u("downloadSvg"),icon:t(A,{Comp:b?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[u,x]),Re=W({label:u("export"),icon:t(A,{Comp:b?.IconDownloadOutlineRegular,fallback:"\u2193",size:14}),tipDisabled:z,"aria-haspopup":ie?"menu":void 0,"aria-expanded":ie?z:void 0,onClick:()=>{ie?J(B=>!B):ze("svg")}});return t("section",{className:"dsh-diagram","aria-label":Q},t("header",{className:"dsh-diagram-header"},t("span",{className:"dsh-diagram-title"},i||Q),t("div",{className:"dsh-diagram-actions"},t("div",{className:"dsh-diagram-segment",role:"group","aria-label":Q},t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!ne,onClick:Te},u("preview")),t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":ne,onClick:()=>O(!0)},u("code"))),t("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!ne&&U&&(ie?t(ie,{open:z,anchor:Re,items:ot,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:ze,onClose:()=>J(!1)}):Re),!ne&&U&&W({label:u("enlarge"),icon:t(A,{Comp:b?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:Me}),W({label:u(G?"copiedCode":"copyCode"),icon:t(A,{Comp:G?b?.IconCheckOutlineRegular:b?.IconCopyOutlineRegular,fallback:G?"\u2713":"\u29C9",size:14}),onClick:at}))),K&&t("div",{className:"dsh-diagram-error",role:"status","data-failed":""},t("div",{className:"dsh-diagram-error-main"},t("span",{className:"dsh-diagram-error-icon"},t(A,{Comp:b?.IconWarningOutlineRegular,fallback:"!",size:14})),t("span",{className:"dsh-diagram-error-text"},`${u("failed")} ${K}`)),W({label:u("retry"),icon:t(A,{Comp:b?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14}),onClick:Te})),ne?t("div",{className:"dsh-diagram-code"},k):U?t("div",{className:"dsh-diagram-body",style:M||!w?void 0:{minHeight:w,boxSizing:"border-box"}},t("button",{type:"button",className:"dsh-diagram-canvas","data-paper":pe,"aria-label":`${Q} \xB7 ${u("enlarge")}`,"aria-haspopup":"dialog",onClick:Me},t("img",{ref:C,src:U,alt:Q,onLoad:()=>P(!0),onError:()=>ce(u("invalid"))}))):t("div",{className:"dsh-diagram-loading",role:"status",style:w?{minHeight:w,boxSizing:"border-box"}:void 0},b?.StateDot?t(b.StateDot,{state:"ongoing"}):t("span",{className:"dsh-diagram-spin"},t(A,{Comp:b?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),t("span",null,u("loading"))),I!==null&&t(qe,{title:Q,picture:U,svgText:x,engine:g,paper:pe,natural:I,t:u,dismiss:()=>_(null)}),Ne(ae,ye))}function D(i){const m=typeof i.useTheme=="function"?i.useTheme(w=>`${w.active.colorScheme}\0${w.revision??0}`):`${e.theme.getTheme()?.active?.colorScheme??"light"}\0${e.theme.getTheme()?.revision??0}`,k=c.useRef(null),u=c.useRef(0);if((c.useLayoutEffect??c.useEffect)(()=>{const w=k.current?.offsetHeight;i.streaming&&w>0&&(u.current=w)}),i.streaming)return t("div",{ref:k,className:"dsh-diagram-stream"},i.children);const l=m.indexOf("\0"),E=l>0?m.slice(0,l):"light",g=l>0?m.slice(l+1):"0";return t(F,{...i,scheme:E,themeRevision:g,reserveHeight:u.current,key:`${i.lang}:${i.code}`})}function Z({lang:i,code:m,parsed:k,frameless:u=!1,children:T,t:l}){const E=b?.JsonTree,g=b?.Modal,w=b?.Button,[M,P]=c.useState(!1),[R,$]=c.useState(!1),[O,I]=c.useState(!1);c.useEffect(()=>{if(!O)return;const V=setTimeout(()=>I(!1),1200);return()=>clearTimeout(V)},[O]);const _=c.useMemo(()=>({copyValue:l("copyValue"),copyJson:l("copyJson"),copyPath:l("copyPath"),copyPrettyJson:l("copyPrettyJson"),copyCompactJson:l("copyCompactJson"),copied:l("copiedCode"),copyFailed:l("copyFailedSimple"),collapseNode:l("collapseNode"),expandNode:l("expandNode"),copyButtonTitle:V=>V}),[l]);if(!E)return T;const z=k.kind==="array"?l("jsonArray",{n:k.count}):l("jsonObject",{n:k.count}),J=()=>{ke(m).then(V=>{V&&I(!0)})},G=R&&g&&t(g,{open:!0,title:`${i.toUpperCase()} \xB7 ${z}`,closeLabel:l("close"),className:"dsh-diagram-json-modal",contentClassName:"dsh-diagram-json-modal-body",onClose:()=>$(!1),footer:t("div",{className:"dsh-diagram-json-modal-foot"},w?t(w,{variant:"outline",size:"sm",onClick:J},l(O?"copiedCode":"copyJson")):t("button",{type:"button",onClick:J},l(O?"copiedCode":"copyJson")),w?t(w,{variant:"primary",size:"sm",onClick:()=>$(!1)},l("close")):t("button",{type:"button",onClick:()=>$(!1)},l("close")))},t(E,{data:k.data,label:`${i} \xB7 ${z}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:4,labels:_}));return u&&!M?t("div",{className:"dsh-json-bare"},t("div",{className:"dsh-json-bare-body","data-text-interaction-exclude":""},t(E,{data:k.data,label:`${i} \xB7 ${z}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:3,labels:_})),t("div",{className:"dsh-json-bare-float","data-text-interaction-exclude":""},g&&W({label:l("jsonInspect"),icon:t(A,{Comp:b?.IconFullscreenOutlineRegular,fallback:"\u2922",size:13}),"aria-haspopup":"dialog",onClick:()=>$(!0)}),W({label:l(O?"copiedCode":"copyCode"),icon:t(A,{Comp:O?b?.IconCheckOutlineRegular:b?.IconCopyOutlineRegular,fallback:O?"\u2713":"\u29C9",size:13}),onClick:J}),W({label:l("code"),icon:t("svg",{width:13,height:13,viewBox:"0 0 16 16",fill:"none",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},t("path",{d:"M5.5 4.5 2 8l3.5 3.5"}),t("path",{d:"M10.5 4.5 14 8l-3.5 3.5"}),t("path",{d:"M9 3 7 13"})),onClick:()=>P(!0)})),G):t("section",{className:"dsh-diagram","aria-label":`${i} \xB7 ${z}`},t("header",{className:"dsh-diagram-header","data-text-interaction-exclude":""},t("div",{className:"dsh-diagram-title-row"},t("span",{className:"dsh-diagram-title"},i),t("span",{className:"dsh-diagram-meta"},z)),t("div",{className:"dsh-diagram-actions"},t("div",{className:"dsh-diagram-segment",role:"group","aria-label":l("jsonInspect")},t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!M,onClick:()=>P(!1)},l("tree")),t("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":M,onClick:()=>P(!0)},l("code"))),t("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!M&&g&&W({label:l("jsonInspect"),icon:t(A,{Comp:b?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:()=>$(!0)}),W({label:l(O?"copiedCode":"copyCode"),icon:t(A,{Comp:O?b?.IconCheckOutlineRegular:b?.IconCopyOutlineRegular,fallback:O?"\u2713":"\u29C9",size:14}),onClick:J}))),M?t("div",{className:"dsh-diagram-code"},T):t("div",{className:"dsh-diagram-json-body","data-text-interaction-exclude":""},t(E,{data:k.data,label:`${i} \xB7 ${z}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:3,labels:_})),G)}function y({lang:i,code:m,meta:k,streaming:u,children:T,t:l}){const E=typeof i=="string"?i.trim().toLowerCase():"",g=c.useMemo(()=>u||!b?.JsonTree?null:Ee(m,E),[m,E,u]);if(!g)return T;const w=typeof k=="string"&&je.test(k);return t(Z,{lang:E||"json",code:m,parsed:g,frameless:w,children:T,t:l,key:`${E}:${w?1:0}:${m}`})}function h({code:i,streaming:m,children:k,sessionId:u,useSessions:T,t:l}){const E=S(!m),g=T?T(w=>w.byId?.[u]?.cwd??"")??"":"";return m||!E?.DshUiBlock?k:t(E.DshUiBlock,{code:i,children:k,openFile:(w,M)=>N(u,g,w,M),t:l,key:i})}function v({lang:i,code:m,streaming:k,children:u,t:T}){const l=typeof i=="string"?i.trim().toLowerCase():"",[E,g]=c.useState(!1),w=c.useRef(null),M=c.useMemo(()=>Xe(m),[m]);if(Je.has(l)||Object.hasOwn(ue,l)||!k&&ve.has(l)&&b?.JsonTree&&Ee(m,l))return u;const P=!k&&M>Le,R=P&&!E,$=M-$e;return t("div",{ref:w,className:"dsh-code-fold","data-foldable":P?"true":void 0,"data-collapsed":R?"true":void 0},u,P&&t("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":E,"data-text-interaction-exclude":"",onClick:()=>{if(E){const I=w.current;I&&typeof I.getBoundingClientRect=="function"&&I.getBoundingClientRect().top<0&&typeof I.scrollIntoView=="function"&&I.scrollIntoView({block:"nearest"})}g(I=>!I)}},t(A,{Comp:E?b?.IconChevronUpOutlineRegular:b?.IconChevronDownOutlineRegular,fallback:E?"\u25B4":"\u25BE",size:14}),t("span",null,E?T("collapseCode"):T("expandCode",{n:$}))))}e.slots.inject(ee,()=>[e.slots.register({name:ee,id:"dsh-diagram-preview",order:-10,locale:te},v),...Object.keys(ue).map(i=>e.slots.register({name:ee,key:i,id:"dsh-diagram-preview",locale:te,inject:()=>({hooks:{theme:f}})},D)),...Array.from(ve,i=>e.slots.register({name:ee,key:i,id:"dsh-diagram-preview",locale:te},y)),...Array.from(Pe,i=>e.slots.register({name:ee,key:i,id:"dsh-diagram-preview",locale:te},h))])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
.dsh-json-bare {
  position: relative;
  min-width: 0;
  margin: 8px 0;
}
.dsh-json-bare-body {
  max-height: 440px;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-json-bare-float {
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
.dsh-json-bare:focus-within > .dsh-json-bare-float {
  opacity: 1;
  pointer-events: auto;
}
@media (hover: hover) {
  .dsh-json-bare:hover > .dsh-json-bare-float {
    opacity: 1;
    pointer-events: auto;
  }
}
@media (hover: none) {
  .dsh-json-bare-float {
    opacity: .78;
    pointer-events: auto;
  }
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
  .dsh-json-bare-float { transition: none; }
}
`}}})});
