window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(X){const m=X("react");let C=null;try{C=X("@deepseek-ai/dsh-client-ui-primitives")}catch{}const i=m.createElement,ie="conversation.chat.markdown.fence",se="diagramPreview",ve={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},Ve={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},He=.25,Ue=4,re=.25,Ke=64,qe=25,Ze=12,ze=new Set(["json","jsonc"]),Xe=new Set(["dsh-ui","dsh-components"]),Ye=/(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i,Qe=512*1024,et=32,oe=new Map,tt=new Set(["math","action-card","canvas-card","dsh-canvas","board-card","dsh-board","dsh-ui","dsh-components"]),rt=/<br\s*\/?>/i,ot=/^<br\s*\/?>$/i,at=new Set(["div","blockquote","ul","ol","li","section"]),nt=new Set(["table","thead","tbody","tfoot","tr"]),it=new Set(["th","td"]),st=new Set(["code","pre","svg","math","script","style"]);function lt(){try{if(typeof document>"u"||!document.body)return"";const e=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return e||getComputedStyle(document.body).fontFamily||""}catch{return""}}function Re(e){if(typeof e!="string")return"";const t=e.trim();if(!t)return"";const a=t.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return a;try{const r=new DOMParser().parseFromString(a,"image/svg+xml");if(r.querySelector("parsererror"))return a;const o=r.documentElement;if(!o||o.localName.toLowerCase()!=="svg")return a;o.getAttribute("xmlns")||o.setAttribute("xmlns","http://www.w3.org/2000/svg");const s=o.getAttribute("viewBox");if(s){const l=s.trim().split(/[\s,]+/).map(Number);if(l.length===4&&l[2]>0&&l[3]>0&&l.every(Number.isFinite)){const b=o.getAttribute("width"),d=o.getAttribute("height");(!b||b.endsWith("%"))&&o.setAttribute("width",String(Math.ceil(l[2]))),(!d||d.endsWith("%"))&&o.setAttribute("height",String(Math.ceil(l[3])));const h=o.getAttribute("style");if(h&&/max-width\s*:/i.test(h)){const u=h.replace(/max-width\s*:[^;]+;?/gi,"").trim();u?o.setAttribute("style",u):o.removeAttribute("style")}}}return new XMLSerializer().serializeToString(o)}catch{return a}}const Oe={black:[0,0,0],white:[255,255,255],navy:[0,0,128],darkblue:[0,0,139],midnightblue:[25,25,112],darkgreen:[0,100,0],darkred:[139,0,0],maroon:[128,0,0],indigo:[75,0,130],darkslategray:[47,79,79],darkslategrey:[47,79,79],dimgray:[105,105,105],dimgrey:[105,105,105]};function le(e){if(typeof e!="string")return null;const t=e.trim().toLowerCase().replace(/\s*!important\s*$/,"");if(!t||t==="none"||t==="transparent"||t==="inherit"||t==="initial"||t==="unset"||t==="currentcolor"||t.startsWith("url(")||t.startsWith("var("))return null;if(Object.hasOwn(Oe,t)){const[s,l,b]=Oe[t];return{r:s,g:l,b,a:1}}const a=/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(t);if(a){const s=a[1];if(s.length===3||s.length===4){const u=parseInt(s[0]+s[0],16),E=parseInt(s[1]+s[1],16),R=parseInt(s[2]+s[2],16),$=s.length===4?parseInt(s[3]+s[3],16)/255:1;return{r:u,g:E,b:R,a:$}}const l=parseInt(s.slice(0,2),16),b=parseInt(s.slice(2,4),16),d=parseInt(s.slice(4,6),16),h=s.length===8?parseInt(s.slice(6,8),16)/255:1;return{r:l,g:b,b:d,a:h}}const r=/^rgba?\(\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(t);if(r){const s=E=>E.endsWith("%")?parseFloat(E)/100*255:parseFloat(E),l=E=>E?E.endsWith("%")?parseFloat(E)/100:parseFloat(E):1,b=s(r[1]),d=s(r[2]),h=s(r[3]),u=l(r[4]);if([b,d,h,u].every(Number.isFinite))return{r:b,g:d,b:h,a:u}}const o=/^hsla?\(\s*([0-9.]+)(?:deg)?\s*[,\s]\s*([0-9.]+)%\s*[,\s]\s*([0-9.]+)%(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(t);if(o){const s=(parseFloat(o[1])%360+360)%360,l=Math.max(0,Math.min(1,parseFloat(o[2])/100)),b=Math.max(0,Math.min(1,parseFloat(o[3])/100)),d=o[4]?o[4].endsWith("%")?parseFloat(o[4])/100:parseFloat(o[4]):1;if([s,l,b,d].every(Number.isFinite)){const h=(1-Math.abs(2*b-1))*l,u=h*(1-Math.abs(s/60%2-1)),E=b-h/2,[R,$,W]=s<60?[h,u,0]:s<120?[u,h,0]:s<180?[0,h,u]:s<240?[0,u,h]:s<300?[u,0,h]:[h,0,u];return{r:(R+E)*255,g:($+E)*255,b:(W+E)*255,a:d}}}return null}const Pe=e=>.299*e.r+.587*e.g+.114*e.b,Ce=e=>typeof e=="string"&&/(?:currentcolor|var\(\s*--)/i.test(e),de=e=>{if(typeof e!="string")return!0;const t=e.trim().toLowerCase().replace(/\s*!important\s*$/,"");if(!t||t==="none"||t==="transparent"||t==="inherit"||t==="initial"||t==="unset")return!0;const a=le(t);return a!==null&&a.a<=.01},$e=e=>{const t=le(e);return t!==null&&t.a>=.95&&t.r>=252&&t.g>=252&&t.b>=252},dt=e=>{const t=le(e);return t!==null&&t.a>=.45&&Pe(t)<=56&&Math.max(t.r,t.g,t.b)<=68},ct=e=>{const t=le(e);return t!==null&&t.a>=.45&&Pe(t)>=165};function Ie(e){const t={};if(typeof e!="string"||!e)return t;for(const a of e.split(";")){const r=a.indexOf(":");if(r<=0)continue;const o=a.slice(0,r).trim().toLowerCase(),s=a.slice(r+1).trim();o&&s&&(t[o]=s)}return t}function ut(e){const t=(e["background-color"]??e.background??"").trim().replace(/\s*!important\s*$/i,"");if(!t||/^(?:none|transparent|inherit|initial|unset)$/i.test(t))return"";if(/gradient\(/i.test(t)||Ce(t)||le(t)!==null||/^[a-z]+$/i.test(t))return t;const a=/(?:rgba?|hsla?)\([^)]*\)|#[0-9a-f]{3,8}\b/i.exec(t);return a?a[0]:""}function pt(e){const t=[],a=e.querySelectorAll("style");for(const r of a){const o=(r.textContent||"").replace(/\/\*[\s\S]*?\*\//g,""),s=/([^{}]+)\{([^{}]+)\}/g;let l;for(;(l=s.exec(o))!==null;){const b=l[1].split(",").map(h=>h.trim()).filter(Boolean),d=Ie(l[2]);b.length&&Object.keys(d).length&&t.push({selectors:b,decls:d})}}return t}function ft(e,t){if(typeof t.matches=="function")try{return t.matches(e)}catch{}const a=t.localName.toLowerCase(),r=e.trim().toLowerCase();if(r===a)return!0;const o=t.getAttribute("id");if(o&&(r===`#${o.toLowerCase()}`||r===`${a}#${o.toLowerCase()}`))return!0;const s=(t.getAttribute("class")||"").trim().split(/\s+/).filter(Boolean).map(l=>l.toLowerCase());for(const l of s)if(r===`.${l}`||r===`${a}.${l}`)return!0;return!1}function fe(e,t){const a={};for(const r of t)r.selectors.some(o=>ft(o,e))&&Object.assign(a,r.decls);return Object.assign(a,Ie(e.getAttribute("style")||"")),a}function ae(e,t){if(typeof e!="string")return NaN;const a=e.trim();if(!a)return NaN;if(a.endsWith("%")){const s=parseFloat(a);return Number.isFinite(s)&&t>0?s/100*t:NaN}const r=/^(-?[0-9.]+)(?:px|pt)?$/i.exec(a);if(!r)return NaN;const o=parseFloat(r[1]);return a.toLowerCase().endsWith("pt")?o*(4/3):o}function mt(e,t){const a=(e.getAttribute("width")||"").trim(),r=(e.getAttribute("height")||"").trim();if(!a||!r)return!1;const o=a.endsWith("%")?parseFloat(a):NaN,s=r.endsWith("%")?parseFloat(r):NaN,l=ae(a,t.w),b=ae(r,t.h),d=Number.isFinite(o)&&o>=85||t.w>0&&Number.isFinite(l)&&l>=t.w*.85,h=Number.isFinite(s)&&s>=85||t.h>0&&Number.isFinite(b)&&b>=t.h*.85;if(!d||!h)return!1;const u=ae(e.getAttribute("x")||"0",t.w),E=ae(e.getAttribute("y")||"0",t.h);return!(t.w>0&&Number.isFinite(u)&&Math.abs(u-t.x)>t.w*.15||t.h>0&&Number.isFinite(E)&&Math.abs(E-t.y)>t.h*.15)}const me=new Set(["defs","style","title","desc","metadata","lineargradient","radialgradient","filter","clippath","mask"]),gt=new Set(["path","circle","ellipse","polygon","polyline","line","rect","text","tspan"]);function ge(e,t,a){const r=t.opacity??e.getAttribute("opacity"),o=t[a]??e.getAttribute(a);return r!=null&&parseFloat(r)<=.01||o!=null&&parseFloat(o)<=.01}function ht(e,t){if(t!=="svg"&&t!=="graphviz")return!1;if(typeof e!="string"||!e.trim()||typeof DOMParser>"u")return t==="graphviz";try{const a=new DOMParser().parseFromString(e,"image/svg+xml");if(a.querySelector("parsererror"))return t==="graphviz";const r=a.documentElement;if(!r||r.localName.toLowerCase()!=="svg")return t==="graphviz";const o=pt(r),s=fe(r,o),l=ut(s);if(t==="graphviz"){if(l&&!de(l)&&!$e(l))return!1;const n=r.querySelector("g.graph, g#graph0")??r;for(const c of n.children){const f=c.localName.toLowerCase();if(!me.has(f)){if(f==="polygon"||f==="rect"){const y=fe(c,o),g=y.fill??c.getAttribute("fill")??"";if(g&&!de(g)&&!ge(c,y,"fill-opacity")&&!$e(g))return!1}break}}return!0}if(l&&!de(l))return!1;const b=r.getAttribute("viewBox");let d={x:0,y:0,w:0,h:0};if(b){const n=b.trim().split(/[\s,]+/).map(Number);n.length===4&&n[2]>0&&n[3]>0&&n.every(Number.isFinite)&&(d={x:n[0],y:n[1],w:n[2],h:n[3]})}if(d.w<=0||d.h<=0){const n=ae(r.getAttribute("width")||"",0),c=ae(r.getAttribute("height")||"",0);n>0&&c>0&&(d={x:0,y:0,w:n,h:c})}const h=[];let u=0;for(const n of r.children){const c=n.localName.toLowerCase();if(!me.has(c)){if(u++,c==="rect")h.push(n);else if(c==="g"&&u===1){let f=0;for(const y of n.children){const g=y.localName.toLowerCase();if(!me.has(g)&&(f++,g==="rect"&&h.push(y),f>=2))break}}if(u>=2)break}}for(const n of h){if(!mt(n,d))continue;const c=fe(n,o),f=c.fill??n.getAttribute("fill")??"";if(f&&!de(f)&&!ge(n,c,"fill-opacity"))return!1}let E=!1,R=!1,$=!1,W=!1,v=!1,w=!1,k=!1;const O=(n,c,f)=>{if(n){if(w=!0,Ce(n)){v=!0;return}de(n)||(ct(n)&&(W=!0),dt(n)&&(c==="stroke"?E=!0:f==="rect"?$=!0:R=!0))}},z=n=>{const c=n.localName.toLowerCase();if(me.has(c))return;gt.has(c)&&(k=!0);const f=fe(n,o),y=f.fill??n.getAttribute("fill"),g=f.stroke??n.getAttribute("stroke"),x=f.color??n.getAttribute("color");x&&Ce(x)&&(v=!0),y&&!ge(n,f,"fill-opacity")&&O(y,"fill",c);const p=f["stroke-width"]??n.getAttribute("stroke-width");g&&!ge(n,f,"stroke-opacity")&&(p==null||parseFloat(p)!==0)&&O(g,"stroke",c);for(const L of n.children)z(L)};return z(r),E||R||$&&!W?!0:v?!1:!!(!w&&k)}catch{return t==="graphviz"}}function Be(e){return C?.writeClipboard?C.writeClipboard(e):navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function he(e,t){return new Promise((a,r)=>{const o=new Image;o.addEventListener("load",()=>{const s=Math.max(1,o.naturalWidth||800),l=Math.max(1,o.naturalHeight||600),b=Math.min(2,4096/Math.max(s,l)),d=document.createElement("canvas");d.width=Math.round(s*b),d.height=Math.round(l*b);const h=d.getContext("2d");if(!h){r(new Error("Canvas unavailable"));return}t&&(h.fillStyle="#ffffff",h.fillRect(0,0,d.width,d.height)),h.scale(b,b),h.drawImage(o,0,0,s,l),d.toBlob(u=>u?a(u):r(new Error("PNG export failed")),"image/png")},{once:!0}),o.addEventListener("error",()=>r(new Error("Image decode failed")),{once:!0}),o.src=e})}function be(e,t){const a=URL.createObjectURL(e),r=document.createElement("a");r.href=a,r.download=t,document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}function Fe({label:e,disabled:t=!1,side:a="top",children:r}){const o=C?.Tooltip;return o&&m.isValidElement(r)?i(o,{label:e,disabled:t,side:a,portal:!0},r):r}function K({label:e,icon:t,onClick:a,disabled:r,tipDisabled:o=!1,side:s="top",...l}){const b=C?.Button,d=b?i(b,{variant:"ghost",size:"sm",className:"dsh-diagram-icon-btn",icon:t,disabled:r,"aria-label":e,title:C?.Tooltip?void 0:e,onClick:a,...l}):i("button",{type:"button",className:"dsh-diagram-icon-btn",disabled:r,"aria-label":e,title:e,onClick:a,...l},t);return i(Fe,{label:e,disabled:o,side:s},d)}function je(e,t){if(!e)return null;const a=C?.Toast;return a?i(a,{key:e.id,text:e.text,tone:e.tone,icon:e.tone==="success"?void 0:i(I,{Comp:C?.IconWarningOutlineRegular,fallback:"!",size:16}),holdMs:2200,onDone:t}):null}function bt(e){if(typeof e!="string"||!e)return 0;const t=e.endsWith(`
`)?e.length-1:e.length;if(t<=0)return 0;let a=1;for(let r=0;r<t;r++)e.charCodeAt(r)===10&&a++;return a}function yt(e){let t="",a=0,r=!1,o=!1;const s=e.length;for(;a<s;){const d=e[a];if(r){t+=d,o?o=!1:d==="\\"?o=!0:d==='"'&&(r=!1),a++;continue}if(d==='"'){r=!0,t+=d,a++;continue}if(d==="/"&&e[a+1]==="/"){for(a+=2;a<s&&e[a]!==`
`;)a++;continue}if(d==="/"&&e[a+1]==="*"){for(a+=2;a<s&&!(e[a]==="*"&&e[a+1]==="/");)a++;a+=2;continue}t+=d,a++}let l="";r=!1,o=!1;const b=t.length;for(let d=0;d<b;d++){const h=t[d];if(r){l+=h,o?o=!1:h==="\\"?o=!0:h==='"'&&(r=!1);continue}if(h==='"'){r=!0,l+=h;continue}if(h===","){let u=d+1;for(;u<b&&/\s/.test(t[u]);)u++;if(t[u]==="}"||t[u]==="]")continue}l+=h}return l}function _e(e,t){if(typeof e!="string"||!e||e.length>Qe)return null;const a=`${t}\0${e}`;if(oe.has(a))return oe.get(a);let r=null;try{const o=t==="jsonc"?yt(e):e,s=JSON.parse(o);if(s!==null&&typeof s=="object"){const l=Array.isArray(s),b=l?s.length:Object.keys(s).length;b>0&&(r={data:s,kind:l?"array":"object",count:b})}}catch{r=null}if(oe.size>=et){const o=oe.keys().next().value;o!==void 0&&oe.delete(o)}return oe.set(a,r),r}function I({Comp:e,fallback:t,size:a=14}){return e?i(e,{size:a,"aria-hidden":"true"}):i("span",{"aria-hidden":"true"},t)}function wt({picture:e,svgText:t,engine:a,title:r,paper:o,natural:s,t:l,dismiss:b}){const[d,h]=m.useState("fit"),[u,E]=m.useState(1),[R,$]=m.useState(null),[W,v]=m.useState(!1),w=m.useRef(null),k=m.useRef(null),O=m.useRef(0),z=C?.Modal,n=C?.Button,c=C?.ZoomControls,f=s.width>0&&s.height>0?s.width/s.height:1,y=m.useCallback((M,N)=>{$({id:++O.current,text:M,tone:N})},[]),g=m.useCallback(()=>$(null),[]);m.useEffect(()=>{if(!R||C?.Toast)return;const M=setTimeout(g,2500);return()=>clearTimeout(M)},[R,g]);const x=m.useCallback(M=>{const N=Math.round(Math.min(Ue,Math.max(He,M))*100)/100;h("scale"),E(N)},[]),p=m.useCallback(()=>{h("fit"),E(1)},[]);m.useEffect(()=>{const M=N=>{if(N.defaultPrevented||N.isComposing||N.keyCode===229||N.metaKey||N.ctrlKey||N.altKey)return;const G=N.target;if(G instanceof HTMLElement&&(G.isContentEditable||G.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm')))return;const U=w.current;if(!U||!U.isConnected||typeof C?.isBehindModal=="function"&&C.isBehindModal(U)||document.querySelector('[data-menu-popup], [role="menu"]'))return;const F=U.closest('[role="dialog"][aria-modal="true"]'),Y=document.querySelectorAll('[role="dialog"][aria-modal="true"]');(F?Y.length>1&&Y[Y.length-1]!==F:Y.length>0)||(N.key==="+"||N.key==="="?(N.preventDefault(),x((d==="fit"?1:u)+re)):N.key==="-"?(N.preventDefault(),x((d==="fit"?1:u)-re)):N.key==="0"&&(N.preventDefault(),p()))};return window.addEventListener("keydown",M),()=>window.removeEventListener("keydown",M)},[x,p,d,u]);const L=async()=>{$(null);try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const M=await he(e,o);await navigator.clipboard.write([new ClipboardItem({"image/png":M})]),y(l("copiedImage"),"success")}catch{y(l("copyFailed"))}},S=()=>{t&&be(new Blob([t],{type:"image/svg+xml;charset=utf-8"}),`${a}-diagram.svg`)},A=async()=>{$(null);try{const M=await he(e,o);be(M,`${a}-diagram.png`)}catch{y(l("copyFailed"))}},P=M=>{if(!M.ctrlKey&&!M.metaKey)return;M.preventDefault();const N=M.deltaY<0?re:-re;x((d==="fit"?1:u)+N)},J=M=>{if(M.button!==0||d==="fit")return;const N=w.current;if(N&&!(N.scrollWidth<=N.clientWidth&&N.scrollHeight<=N.clientHeight)){k.current={x:M.clientX,y:M.clientY,left:N.scrollLeft,top:N.scrollTop},v(!0);try{N.setPointerCapture(M.pointerId)}catch{}}},j=M=>{const N=k.current,G=w.current;!N||!G||(G.scrollLeft=N.left-(M.clientX-N.x),G.scrollTop=N.top-(M.clientY-N.y))},_=M=>{if(k.current){k.current=null,v(!1);try{w.current?.releasePointerCapture(M.pointerId)}catch{}}},T=d==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${f}))`}:s.width>0?{width:`${Math.round(s.width*u)}px`}:{width:`min(calc(${Math.round(u*100)}cqw - 56px), calc((${Math.round(u*100)}cqh - 96px) * ${f}))`},q=(M,N,G,U,F)=>i(Fe,{label:M,side:"bottom"},n?i(n,{variant:"ghost",size:"sm",icon:i(I,{Comp:N,fallback:G,size:14}),"aria-label":M,onClick:U},i("span",{className:"dsh-diagram-lightbox-btn-text"},M),F?i("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},F):null):i("button",{type:"button",className:"dsh-diagram-icon-btn",title:M,"aria-label":M,onClick:U},i(I,{Comp:N,fallback:G,size:14}),F?i("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},F):null)),Q=m.useMemo(()=>({controls:l("zoom"),out:l("zoomOut"),into:l("zoomIn"),menu:l("zoom"),value:M=>`${Math.round(M)}%`}),[l]),D=m.useMemo(()=>({label:l("fit"),selected:d==="fit",onSelect:p}),[l,d,p]),Z=m.useCallback(()=>{},[]),V=i("div",{className:"dsh-diagram-lightbox-shell"},i("div",{className:"dsh-diagram-lightbox-bar"},i("h2",{className:"dsh-diagram-lightbox-title",title:r},r),i("div",{className:"dsh-diagram-lightbox-tools"},q(l("copyImage"),C?.IconCopyOutlineRegular,"PNG",L),q(l("downloadPng"),C?.IconDownloadOutlineRegular,"PNG",A,"PNG"),t&&q(l("downloadSvg"),C?.IconDownloadOutlineRegular,"SVG",S,"SVG"),K({label:l("close"),icon:i(I,{Comp:C?.IconCloseOutlineRegular,fallback:"\xD7",size:16}),side:"bottom",onClick:b}))),i("div",{className:"dsh-diagram-lightbox-stage"},i("div",{ref:w,className:"dsh-diagram-viewport","data-pannable":d!=="fit","data-dragging":W,tabIndex:0,role:"region","aria-label":`${r} \xB7 ${l("enlarge")}`,onWheel:P,onPointerDown:J,onPointerMove:j,onPointerUp:_,onPointerCancel:_},i("div",{className:"dsh-diagram-sheet"},i("div",{className:"dsh-diagram-sheet-frame","data-paper":o},i("img",{src:e,alt:r,style:T,draggable:!1})))),c?i(c,{zoom:u,fit:D,labels:Q,visible:!0,onZoom:x,onActiveChange:Z}):i("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":l("zoom")},i("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":l("zoomOut"),onClick:()=>x((d==="fit"?1:u)-re)},"\u2212"),i("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:p},d==="fit"?l("fit"):`${Math.round(u*100)}%`),i("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":l("zoomIn"),onClick:()=>x((d==="fit"?1:u)+re)},"+")))),H=je(R,g);return z?i(m.Fragment,null,i(z,{open:!0,headless:!0,title:`${r} \xB7 ${l("enlarge")}`,className:"dsh-diagram-lightbox",onClose:b},V),H):i(m.Fragment,null,V,H)}function xt(){const e=document.currentScript.nonce,t=r=>{if(typeof r!="string")return"";const o=r.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const s=new DOMParser().parseFromString(o,"image/svg+xml");if(s.querySelector("parsererror"))return o;const l=s.documentElement;if(!l||l.localName.toLowerCase()!=="svg")return o;l.getAttribute("xmlns")||l.setAttribute("xmlns","http://www.w3.org/2000/svg");const b=l.getAttribute("viewBox");if(b){const d=b.trim().split(/[\s,]+/).map(Number);if(d.length===4&&d[2]>0&&d[3]>0&&d.every(Number.isFinite)){const h=l.getAttribute("width"),u=l.getAttribute("height");(!h||h.endsWith("%"))&&l.setAttribute("width",String(Math.ceil(d[2]))),(!u||u.endsWith("%"))&&l.setAttribute("height",String(Math.ceil(d[3])));const E=l.getAttribute("style");if(E&&/max-width\s*:/i.test(E)){const R=E.replace(/max-width\s*:[^;]+;?/gi,"").trim();R?l.setAttribute("style",R):l.removeAttribute("style")}}}return new XMLSerializer().serializeToString(l)}catch{return o}},a=(r,o)=>{const s=o||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return r==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:s,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:s,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function r(o){if(o.source!==window.parent||!o.ports[0])return;window.removeEventListener("message",r);const s=o.ports[0],{library:l,engine:b}=o.data;let d=null,h=null;try{const u=document.createElement("script");u.nonce=e,u.textContent=l,document.head.append(u),s.postMessage({ready:!0})}catch(u){s.postMessage({ready:!1,error:String(u?.message||u).slice(0,360)}),s.close();return}s.addEventListener("message",async({data:u})=>{const{id:E,code:R,scheme:$,font:W}=u;try{let v;if(b==="mermaid"){const w=`${$}\0${W||""}`;h!==w&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:a($,W),flowchart:{useMaxWidth:!0,padding:16,nodeSpacing:56,rankSpacing:60,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:56,boxMargin:12,messageMargin:38},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),h=w);const k=`diagram-${E}`;try{v=(await window.mermaid.render(k,R,document.body)).svg}finally{document.getElementById(k)?.remove(),document.getElementById(`d${k}`)?.remove()}}else if(b==="graphviz")d||(d=window.Viz.instance()),v=(await d).renderString(R,{format:"svg"});else{const w=JSON.parse(R);if(!w||typeof w!="object"||Array.isArray(w)||!("series"in w||"baseOption"in w))throw new Error("Expected an ECharts option object with series or baseOption");const k=window.echarts.init(null,$==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{k.setOption({backgroundColor:"transparent",...w,animation:!1}),v=k.renderToSVGString()}finally{k.dispose()}}s.postMessage({id:E,svg:t(v)})}catch(v){s.postMessage({id:E,error:String(v?.message||v).slice(0,360)})}}),s.start()})}function vt(){const e=new Map,t=new Map,a=new Map;let r=null,o=1,s=!1;const l=()=>(r?.isConnected||(r=document.createElement("div"),r.className="dsh-diagram-stage",r.setAttribute("aria-hidden","true"),document.body.append(r)),r),b=v=>{const w=e.get(v);if(w!==void 0)return e.delete(v),e.set(v,w),w},d=(v,w)=>{if(e.delete(v),e.set(v,w),e.size>Ke){const k=e.keys().next().value;k!==void 0&&e.delete(k)}},h=v=>{let w=a.get(v);return w||(w=X.async(`./client.${v}.js`).catch(k=>{throw a.delete(v),k}),a.set(v,w)),w},u=v=>{const w=t.get(v);w&&(t.delete(v),w.destroyed=!0,w.port1?.close(),w.port2?.close(),w.frame?.remove())},E=async(v,w,k)=>{const O=await h(v);if(s||k.destroyed)throw new Error(w);const z=document.createElement("iframe");z.sandbox="allow-scripts",z.tabIndex=-1,z.setAttribute("aria-hidden","true");const n=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join(""),c=`default-src 'none'; script-src 'nonce-${n}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;z.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${c}"><body><script nonce="${n}">(${xt.toString()})();<\/script>`;const{port1:f,port2:y}=new MessageChannel,g={frame:z,port1:f,port2:y};return await new Promise((x,p)=>{const L=setTimeout(()=>p(new Error(w)),2e4),S=({data:A})=>{clearTimeout(L),s||k.destroyed?p(new Error(w)):A?.ready?x():p(new Error(A?.error||"Renderer failed to initialize"))};f.addEventListener("message",S,{once:!0}),f.start(),z.addEventListener("load",()=>{if(s||k.destroyed){clearTimeout(L),p(new Error(w));return}try{z.contentWindow.postMessage({engine:v,library:O},"*",[y])}catch(A){clearTimeout(L),p(A)}},{once:!0}),l().append(z)}).catch(x=>{throw f.close(),y.close(),z.remove(),x}),g},R=(v,w)=>{let k=t.get(v);return(!k||k.destroyed)&&(k={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},t.set(v,k),k.pending=E(v,w,k).then(O=>{if(s||k.destroyed||t.get(v)!==k)throw O.port1.close(),O.port2.close(),O.frame.remove(),new Error(w);return k.frame=O.frame,k.port1=O.port1,k.port2=O.port2,k.pending=null,k}).catch(O=>{throw t.get(v)===k&&t.delete(v),O})),k};return{getCached:b,render:(v,w,k,O,z,n)=>{const c=`${v}\0${k}\0${O}\0${w}`,f=b(c);if(f!==void 0)return Promise.resolve(f);const y=R(v,n),g=async()=>{if(z.aborted)throw z.reason;const p=y.pending?await y.pending:y;if(p.destroyed)throw new Error(n);if(z.aborted)throw z.reason;const L=o++;return await new Promise((S,A)=>{const P=()=>{clearTimeout(_),z.removeEventListener("abort",J),p.port1.removeEventListener("message",j)},J=()=>{P(),A(z.reason)},j=({data:T})=>{T?.id===L&&(P(),typeof T.svg=="string"&&T.svg?(d(c,T.svg),S(T.svg)):A(new Error(T?.error||"Renderer failed")))},_=setTimeout(()=>{P(),u(v),A(new Error(n))},2e4);z.addEventListener("abort",J,{once:!0}),p.port1.addEventListener("message",j);try{p.port1.postMessage({id:L,code:w,scheme:k,font:O})}catch(T){P(),u(v),A(T)}})},x=y.queue.then(g,g);return y.queue=x.catch(()=>{}),x},dispose:()=>{s=!0;for(const v of t.keys())u(v);t.clear(),e.clear(),r?.remove(),r=null}}}function ce(e,t){return Array.isArray(t)&&t.length>0?m.cloneElement(e,void 0,...t):m.cloneElement(e,void 0,t)}function ke(e,t){let a=!1,r=null;for(let o=0;o<e.length;o+=1){const s=e[o],l=t(s,o);l!==s&&!a&&(a=!0,r=e.slice(0,o)),a&&r.push(l)}return a?r:e}function Se(e,t,a){if(typeof e=="string")return ot.test(e)?i(m.Fragment,a!==void 0?{key:a}:null,i("br"),`
`):e;if(Array.isArray(e))return ke(e,(s,l)=>Se(s,t,`dsh-tbr-${l}`));if(!m.isValidElement(e)||typeof e.type=="string"&&st.has(e.type)||e.props?.dangerouslySetInnerHTML!=null||e.props?.children==null)return e;if(t.has(e))return t.get(e);const r=Se(e.props.children,t),o=r===e.props.children?e:ce(e,r);return t.set(e,o),o}function Ne(e,t,a){if(Array.isArray(e))return ke(e,o=>Ne(o,t,a));if(!m.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let r=e;if(typeof e.type=="string"&&it.has(e.type)){const o=Se(e.props.children,a);o!==e.props.children&&(r=ce(e,o))}else if(e.type===m.Fragment||typeof e.type=="string"&&nt.has(e.type)){const o=Ne(e.props.children,t,a);o!==e.props.children&&(r=ce(e,o))}return t.set(e,r),r}function Me(e,t,a,r){if(Array.isArray(e)){if(t.has(e))return t.get(e);const s=ke(e,l=>Me(l,t,a,r));return t.set(e,s),s}if(!m.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let o=e;if(e.type==="table")o=Ne(e,a,r);else if(e.type===m.Fragment||typeof e.type=="string"&&at.has(e.type)){const s=Me(e.props.children,t,a,r);s!==e.props.children&&(o=ce(e,s))}return t.set(e,o),o}function Ct(e){const t=e?.MarkdownText;if(!t||typeof t!="object"||typeof t.type!="function")return;const a=Object.getOwnPropertyDescriptor(t,"type");if(a&&!a.writable&&!a.set)return;const r=t.type;if(r.__dshTableBrPatched)return;const o=new WeakMap,s=new WeakMap,l=new WeakMap;function b(...d){const h=d[0],u=r.apply(this,d);if(h?.omitHtml||typeof h?.text=="string"&&(!h.text.includes("|")||!rt.test(h.text))||!m.isValidElement(u)||u.props?.children==null)return u;const E=Me(u.props.children,o,s,l);return E===u.props.children?u:ce(u,E)}return b.__dshTableBrPatched=!0,(r.displayName||r.name)&&(b.displayName=r.displayName||r.name),t.type=b,()=>{t.type===b&&(t.type=r)}}return{inject:["slots","locale","theme"],apply(e){e.effect(()=>{if(typeof document>"u")return;const n=()=>{document.hidden?document.documentElement?.setAttribute?.("data-dsh-diagram-hidden",""):document.documentElement?.removeAttribute?.("data-dsh-diagram-hidden")};return n(),document.addEventListener("visibilitychange",n),()=>{document.removeEventListener("visibilitychange",n),document.documentElement?.removeAttribute("data-dsh-diagram-hidden")}},"diagram-preview: visibility"),e.effect(()=>e.locale.register(se,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code",tree:"Tree",jsonInspect:"Inspect JSON",jsonArray:"{n} items",jsonObject:"{n} keys",copyValue:"Copy value",copyJson:"Copy JSON",copyPath:"Copy path",copyPrettyJson:"Copy formatted JSON",copyCompactJson:"Copy compact JSON",copyFailedSimple:"Copy failed",collapseNode:"Collapse node",expandNode:"Expand node",uiPreview:"Component view",uiWrap:"Wrap lines",uiUnwrap:"Unwrap lines"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801",tree:"\u6811\u89C6\u56FE",jsonInspect:"\u68C0\u67E5 JSON",jsonArray:"{n} \u9879",jsonObject:"{n} \u952E",copyValue:"\u590D\u5236\u503C",copyJson:"\u590D\u5236 JSON",copyPath:"\u590D\u5236\u8DEF\u5F84",copyPrettyJson:"\u590D\u5236\u683C\u5F0F\u5316 JSON",copyCompactJson:"\u590D\u5236\u538B\u7F29 JSON",copyFailedSimple:"\u590D\u5236\u5931\u8D25",collapseNode:"\u6536\u8D77\u8282\u70B9",expandNode:"\u5C55\u5F00\u8282\u70B9",uiPreview:"\u7EC4\u4EF6\u89C6\u56FE",uiWrap:"\u81EA\u52A8\u6362\u884C",uiUnwrap:"\u53D6\u6D88\u6362\u884C"}}));const t=vt();e.effect(()=>()=>t.dispose(),"diagram-preview: renderer pool");const a={current:null};e.inject?.(["sidebarRight"],n=>{a.current=n.sidebarRight,n.effect(()=>()=>{a.current===n.sidebarRight&&(a.current=null)},"diagram-preview: sidebarRight")});let r=null,o=null;const s=new Set,l=()=>{if(r)return Promise.resolve(r);if(typeof X.syncChunk=="function"){const n=X.syncChunk("./client.ui.js");if(n)return r=n,Promise.resolve(r)}return!o&&typeof X.async=="function"&&(o=X.async("./client.ui.js").then(n=>{r=n;for(const c of s)c();return n},()=>(o=null,null))),o},b=n=>{const[,c]=m.useState(0);return m.useEffect(()=>{if(!n||r)return;const f=()=>c(y=>y+1);return s.add(f),l(),()=>{s.delete(f)}},[n]),!r&&n&&typeof X.syncChunk=="function"&&(r=X.syncChunk("./client.ui.js")??null),r},d=n=>encodeURIComponent(n).replace(/%3A/gi,":"),h=(n,c,f,y)=>{const g=a.current;if(!g||typeof g.openResource!="function"||typeof f!="string")return!1;const x=f.trim();if(!x)return!1;const L=x.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(x)?x:c?`${String(c).replace(/[\\/]+$/,"")}/${x.replace(/^\.\//,"")}`:"";if(!L||!n)return!1;const S=`dsh-resource://file/session/${d(n)}/${L.replace(/\\/g,"/").split("/").map(d).join("/")}`,A={};return(y?.destination==="sidebar"||y?.destination==="float")&&(A.destination=y.destination),Number.isInteger(y?.line)&&(A.params={line:y.line,...Number.isInteger(y?.column)?{column:y.column}:{}}),g.openResource(S,Object.keys(A).length?A:void 0),!0};e.effect(()=>Ct(C),"diagram-preview: markdown table br");const u={getSnapshot:()=>e.theme.getTheme(),subscribe:n=>e.on("theme/change",n)},E=n=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(n)}`;function R(n,c){const f=typeof n=="string"?n.trim().toLowerCase():"";return c==="svg"||f==="svg"?"diagram.svg":c==="echarts"||f==="echarts"||f==="json"?"diagram.json":f==="jsonc"||f==="json5"?"diagram.jsonc":f==="yaml"||f==="yml"?"diagram.yaml":f==="dot"||c==="graphviz"?"diagram.dot":`diagram.${f||c||"txt"}`}function $({renderFactorySlot:n,code:c,path:f,fallback:y}){const[g,x]=m.useState(!1),p=m.useCallback(()=>x(!0),[]);return g||typeof n!="function"||typeof c!="string"?i("div",{className:"dsh-diagram-code"},y):i("div",{className:"dsh-diagram-code"},n("code.viewer",{code:c,path:f,wrap:!0,partial:!1,onLoadFailure:p},{fallback:y}))}function W({lang:n,code:c,children:f,renderFactorySlot:y,t:g,scheme:x,themeRevision:p,reserveHeight:L}){const S=ve[n],A=L>0?Math.min(440,Math.max(112,Math.round(L))):void 0,[P,J]=m.useState(!1),j=m.useMemo(()=>lt(),[x,p]),[_,T]=m.useState(!1),[q,Q]=m.useState(null),[D,Z]=m.useState(!1),[V,H]=m.useState(!1),[M,N]=m.useState(null),G=m.useRef(0),U=m.useRef(null),[F,Y]=m.useState(()=>S==="svg"?Re(c):t.getCached(`${S}\0${x}\0${j}\0${c}`)??""),te=F?E(F):"",[ye,we]=m.useState(""),[kt,St]=m.useReducer(B=>B+1,0);m.useEffect(()=>{if(we(""),S==="svg"){Y(Re(c));return}const B=t.getCached(`${S}\0${x}\0${j}\0${c}`);if(B!==void 0){Y(B);return}const ee=new AbortController,{signal:Te}=ee;return t.render(S,c,x,j,Te,g("timeout")).then(Le=>{Te.aborted||Y(Le)}).catch(Le=>{Te.aborted||we(Le?.message||g("invalid"))}),()=>ee.abort()},[S,c,x,j,kt,g]),m.useEffect(()=>{if(!V)return;const B=setTimeout(()=>H(!1),1200);return()=>clearTimeout(B)},[V]);const Ee=m.useCallback((B,ee)=>{N({id:++G.current,text:B,tone:ee})},[]),Ae=m.useCallback(()=>N(null),[]);m.useEffect(()=>{if(!M||C?.Toast)return;const B=setTimeout(Ae,2200);return()=>clearTimeout(B)},[M,Ae]);const ue=_||!!ye,ne=Ve[S],xe=m.useMemo(()=>ht(F,S),[F,S]),pe=C?.Menu;function De(){T(!1),ye&&(we(""),Y(""),St())}const We=()=>{Q({width:U.current?.naturalWidth||0,height:U.current?.naturalHeight||0})},Nt=()=>{Be(c).then(B=>{B&&H(!0)})},Je=async B=>{if(Z(!1),B==="svg"){if(!F)return;be(new Blob([F],{type:"image/svg+xml;charset=utf-8"}),`${S}-diagram.svg`);return}if(B==="png"){try{const ee=await he(te,xe);be(ee,`${S}-diagram.png`)}catch{Ee(g("copyFailed"))}return}if(B==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const ee=await he(te,xe);await navigator.clipboard.write([new ClipboardItem({"image/png":ee})]),Ee(g("copiedImage"),"success")}catch{Ee(g("copyFailed"))}},Mt=m.useMemo(()=>[{id:"copy-png",label:g("copyImage"),icon:i(I,{Comp:C?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:g("downloadPng"),icon:i(I,{Comp:C?.IconDownloadOutlineRegular,fallback:"P",size:14})},...F?[{id:"svg",label:g("downloadSvg"),icon:i(I,{Comp:C?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[g,F]),Ge=K({label:g("export"),icon:i(I,{Comp:C?.IconDownloadOutlineRegular,fallback:"\u2193",size:14}),tipDisabled:D,"aria-haspopup":pe?"menu":void 0,"aria-expanded":pe?D:void 0,onClick:()=>{pe?Z(B=>!B):Je("svg")}});return i("section",{className:"dsh-diagram","aria-label":ne},i("header",{className:"dsh-diagram-header"},i("span",{className:"dsh-diagram-title"},n||ne),i("div",{className:"dsh-diagram-actions"},i("div",{className:"dsh-diagram-segment",role:"group","aria-label":ne},i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!ue,onClick:De},g("preview")),i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":ue,onClick:()=>T(!0)},g("code"))),i("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!ue&&te&&(pe?i(pe,{open:D,anchor:Ge,items:Mt,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:Je,onClose:()=>Z(!1)}):Ge),!ue&&te&&K({label:g("enlarge"),icon:i(I,{Comp:C?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:We}),K({label:g(V?"copiedCode":"copyCode"),icon:i(I,{Comp:V?C?.IconCheckOutlineRegular:C?.IconCopyOutlineRegular,fallback:V?"\u2713":"\u29C9",size:14}),onClick:Nt}))),ye&&i("div",{className:"dsh-diagram-error",role:"status","data-failed":""},i("div",{className:"dsh-diagram-error-main"},i("span",{className:"dsh-diagram-error-icon"},i(I,{Comp:C?.IconWarningOutlineRegular,fallback:"!",size:14})),i("span",{className:"dsh-diagram-error-text"},`${g("failed")} ${ye}`)),K({label:g("retry"),icon:i(I,{Comp:C?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14}),onClick:De})),ue?i($,{renderFactorySlot:y,code:c,path:R(n,S),fallback:f}):te?i("div",{className:"dsh-diagram-body",style:P||!A?void 0:{minHeight:A,boxSizing:"border-box"}},i("button",{type:"button",className:"dsh-diagram-canvas","data-paper":xe,"aria-label":`${ne} \xB7 ${g("enlarge")}`,"aria-haspopup":"dialog",onClick:We},i("img",{ref:U,src:te,alt:ne,onLoad:()=>J(!0),onError:()=>we(g("invalid"))}))):i("div",{className:"dsh-diagram-loading",role:"status",style:A?{minHeight:A,boxSizing:"border-box"}:void 0},C?.StateDot?i(C.StateDot,{state:"ongoing"}):i("span",{className:"dsh-diagram-spin"},i(I,{Comp:C?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),i("span",null,g("loading"))),q!==null&&i(wt,{title:ne,picture:te,svgText:F,engine:S,paper:xe,natural:q,t:g,dismiss:()=>Q(null)}),je(M,Ae))}function v(n){const c=typeof n.useTheme=="function"?n.useTheme(S=>`${S.active.colorScheme}\0${S.revision??0}`):`${e.theme.getTheme()?.active?.colorScheme??"light"}\0${e.theme.getTheme()?.revision??0}`,f=m.useRef(null),y=m.useRef(0);if((m.useLayoutEffect??m.useEffect)(()=>{const S=f.current?.offsetHeight;n.streaming&&S>0&&(y.current=S)}),n.streaming)return i("div",{ref:f,className:"dsh-diagram-stream"},n.children);const x=c.indexOf("\0"),p=x>0?c.slice(0,x):"light",L=x>0?c.slice(x+1):"0";return i(W,{...n,scheme:p,themeRevision:L,reserveHeight:y.current,key:`${n.lang}:${n.code}`})}function w({lang:n,code:c,parsed:f,frameless:y=!1,children:g,renderFactorySlot:x,t:p}){const L=C?.JsonTree,S=C?.Modal,A=C?.Button,[P,J]=m.useState(!1),[j,_]=m.useState(!1),[T,q]=m.useState(!1);m.useEffect(()=>{if(!T)return;const H=setTimeout(()=>q(!1),1200);return()=>clearTimeout(H)},[T]);const Q=m.useMemo(()=>({copyValue:p("copyValue"),copyJson:p("copyJson"),copyPath:p("copyPath"),copyPrettyJson:p("copyPrettyJson"),copyCompactJson:p("copyCompactJson"),copied:p("copiedCode"),copyFailed:p("copyFailedSimple"),collapseNode:p("collapseNode"),expandNode:p("expandNode"),copyButtonTitle:H=>H}),[p]);if(!L)return g;const D=f.kind==="array"?p("jsonArray",{n:f.count}):p("jsonObject",{n:f.count}),Z=()=>{Be(c).then(H=>{H&&q(!0)})},V=j&&S&&i(S,{open:!0,title:`${n.toUpperCase()} \xB7 ${D}`,closeLabel:p("close"),className:"dsh-diagram-json-modal",contentClassName:"dsh-diagram-json-modal-body",onClose:()=>_(!1),footer:i("div",{className:"dsh-diagram-json-modal-foot"},A?i(A,{variant:"outline",size:"sm",onClick:Z},p(T?"copiedCode":"copyJson")):i("button",{type:"button",onClick:Z},p(T?"copiedCode":"copyJson")),A?i(A,{variant:"primary",size:"sm",onClick:()=>_(!1)},p("close")):i("button",{type:"button",onClick:()=>_(!1)},p("close")))},i(L,{data:f.data,label:`${n} \xB7 ${D}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:4,labels:Q}));return y&&!P?i("div",{className:"dsh-json-bare"},i("div",{className:"dsh-json-bare-body","data-text-interaction-exclude":""},i(L,{data:f.data,label:`${n} \xB7 ${D}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:3,labels:Q})),i("div",{className:"dsh-json-bare-float","data-text-interaction-exclude":""},S&&K({label:p("jsonInspect"),icon:i(I,{Comp:C?.IconFullscreenOutlineRegular,fallback:"\u2922",size:13}),"aria-haspopup":"dialog",onClick:()=>_(!0)}),K({label:p(T?"copiedCode":"copyCode"),icon:i(I,{Comp:T?C?.IconCheckOutlineRegular:C?.IconCopyOutlineRegular,fallback:T?"\u2713":"\u29C9",size:13}),onClick:Z}),K({label:p("code"),icon:i("svg",{width:13,height:13,viewBox:"0 0 16 16",fill:"none",stroke:"currentColor",strokeWidth:1.15,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},i("path",{d:"M5.5 4.5 2 8l3.5 3.5"}),i("path",{d:"M10.5 4.5 14 8l-3.5 3.5"}),i("path",{d:"M9 3 7 13"})),onClick:()=>J(!0)})),V):i("section",{className:"dsh-diagram","aria-label":`${n} \xB7 ${D}`},i("header",{className:"dsh-diagram-header","data-text-interaction-exclude":""},i("div",{className:"dsh-diagram-title-row"},i("span",{className:"dsh-diagram-title"},n),i("span",{className:"dsh-diagram-meta",title:D},D)),i("div",{className:"dsh-diagram-actions"},i("div",{className:"dsh-diagram-segment",role:"group","aria-label":p("jsonInspect")},i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!P,onClick:()=>J(!1)},p("tree")),i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":P,onClick:()=>J(!0)},p("code"))),i("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!P&&S&&K({label:p("jsonInspect"),icon:i(I,{Comp:C?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:()=>_(!0)}),K({label:p(T?"copiedCode":"copyCode"),icon:i(I,{Comp:T?C?.IconCheckOutlineRegular:C?.IconCopyOutlineRegular,fallback:T?"\u2713":"\u29C9",size:14}),onClick:Z}))),P?i($,{renderFactorySlot:x,code:c,path:R(n,""),fallback:g}):i("div",{className:"dsh-diagram-json-body","data-text-interaction-exclude":""},i(L,{data:f.data,label:`${n} \xB7 ${D}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:3,labels:Q})),V)}function k({lang:n,code:c,meta:f,streaming:y,children:g,renderFactorySlot:x,t:p}){const L=typeof n=="string"?n.trim().toLowerCase():"",S=m.useMemo(()=>y||!C?.JsonTree?null:_e(c,L),[c,L,y]);if(!S)return g;const A=typeof f=="string"&&Ye.test(f);return i(w,{lang:L||"json",code:c,parsed:S,frameless:A,children:g,renderFactorySlot:x,t:p,key:`${L}:${A?1:0}:${c}`})}function O({code:n,streaming:c,children:f,sessionId:y,useSessions:g,t:x}){const p=b(!c),S=(typeof g=="function"?g:()=>"")(A=>A.byId?.[y]?.cwd??"")??"";return c||!p?.DshUiBlock?f:i(p.DshUiBlock,{code:n,children:f,cwd:S,openFile:(A,P)=>h(y,S,A,P),t:x,key:n})}function z({lang:n,code:c,streaming:f,children:y,t:g}){const x=typeof n=="string"?n.trim().toLowerCase():"",[p,L]=m.useState(!1),S=m.useRef(null),A=m.useMemo(()=>bt(c),[c]);if(tt.has(x)||Object.hasOwn(ve,x)||!f&&ze.has(x)&&C?.JsonTree&&_e(c,x))return y;const P=!f&&A>qe,J=P&&!p,j=A-Ze;return i("div",{ref:S,className:"dsh-code-fold","data-foldable":P?"true":void 0,"data-collapsed":J?"true":void 0},y,P&&i("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":p,"data-text-interaction-exclude":"",onClick:()=>{if(p){const T=S.current;T&&typeof T.getBoundingClientRect=="function"&&T.getBoundingClientRect().top<0&&typeof T.scrollIntoView=="function"&&T.scrollIntoView({block:"nearest"})}L(T=>!T)}},i(I,{Comp:p?C?.IconChevronUpOutlineRegular:C?.IconChevronDownOutlineRegular,fallback:p?"\u25B4":"\u25BE",size:14}),i("span",null,p?g("collapseCode"):g("expandCode",{n:j}))))}e.slots.inject(ie,()=>[e.slots.register({name:ie,id:"dsh-diagram-preview",order:-10,locale:se},z),...Object.keys(ve).map(n=>e.slots.register({name:ie,key:n,id:"dsh-diagram-preview",locale:se,inject:()=>({hooks:{theme:u}})},v)),...Array.from(ze,n=>e.slots.register({name:ie,key:n,id:"dsh-diagram-preview",locale:se},k)),...Array.from(Xe,n=>e.slots.register({name:ie,key:n,id:"dsh-diagram-preview",locale:se},O))])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
  box-shadow: inset 0 0 0 .5px var(--dsw-alias-border-l2);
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
.dsh-diagram-code:has([data-code-viewer], [data-code-viewer-loading]) {
  display: flex;
  flex-direction: column;
  height: clamp(180px, 42dvh, 440px);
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
  font-variant-numeric: tabular-nums;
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
html[data-dsh-diagram-hidden] .dsh-diagram-spin {
  animation-play-state: paused;
}
`}}})});
