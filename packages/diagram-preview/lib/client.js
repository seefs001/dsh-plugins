window.__ModuleLoader__.load({id:"dsh-diagram-preview",factory(q){const m=q("react");let S=null;try{S=q("@deepseek-ai/dsh-client-ui-primitives")}catch{}const i=m.createElement,re="conversation.chat.markdown.fence",oe="diagramPreview",ye={mermaid:"mermaid",mmd:"mermaid",dot:"graphviz",graphviz:"graphviz",echarts:"echarts",svg:"svg"},We={mermaid:"Mermaid",graphviz:"Graphviz",echarts:"ECharts",svg:"SVG"},Je=.25,Ge=4,Y=.25,Ve=64,He=25,Ue=12,Ae=new Set(["json","jsonc"]),Ke=new Set(["dsh-ui","dsh-components"]),qe=/(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i,Ze=512*1024,Xe=32,Q=new Map,Ye=new Set(["math","action-card","canvas-card","dsh-canvas","board-card","dsh-board","dsh-ui","dsh-components"]),Qe=/<br\s*\/?>/i,et=/^<br\s*\/?>$/i,tt=new Set(["div","blockquote","ul","ol","li","section"]),rt=new Set(["table","thead","tbody","tfoot","tr"]),ot=new Set(["th","td"]),at=new Set(["code","pre","svg","math","script","style"]);function nt(){try{if(typeof document>"u"||!document.body)return"";const e=getComputedStyle(document.body).getPropertyValue("--dsw-font-family").trim();return e||getComputedStyle(document.body).fontFamily||""}catch{return""}}function Te(e){if(typeof e!="string")return"";const t=e.trim();if(!t)return"";const a=t.replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");if(typeof DOMParser>"u"||typeof XMLSerializer>"u")return a;try{const r=new DOMParser().parseFromString(a,"image/svg+xml");if(r.querySelector("parsererror"))return a;const o=r.documentElement;if(!o||o.localName.toLowerCase()!=="svg")return a;o.getAttribute("xmlns")||o.setAttribute("xmlns","http://www.w3.org/2000/svg");const n=o.getAttribute("viewBox");if(n){const s=n.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s[2]>0&&s[3]>0&&s.every(Number.isFinite)){const b=o.getAttribute("width"),c=o.getAttribute("height");(!b||b.endsWith("%"))&&o.setAttribute("width",String(Math.ceil(s[2]))),(!c||c.endsWith("%"))&&o.setAttribute("height",String(Math.ceil(s[3])));const g=o.getAttribute("style");if(g&&/max-width\s*:/i.test(g)){const f=g.replace(/max-width\s*:[^;]+;?/gi,"").trim();f?o.setAttribute("style",f):o.removeAttribute("style")}}}return new XMLSerializer().serializeToString(o)}catch{return a}}const Le={black:[0,0,0],white:[255,255,255],navy:[0,0,128],darkblue:[0,0,139],midnightblue:[25,25,112],darkgreen:[0,100,0],darkred:[139,0,0],maroon:[128,0,0],indigo:[75,0,130],darkslategray:[47,79,79],darkslategrey:[47,79,79],dimgray:[105,105,105],dimgrey:[105,105,105]};function ae(e){if(typeof e!="string")return null;const t=e.trim().toLowerCase().replace(/\s*!important\s*$/,"");if(!t||t==="none"||t==="transparent"||t==="inherit"||t==="initial"||t==="unset"||t==="currentcolor"||t.startsWith("url(")||t.startsWith("var("))return null;if(Object.hasOwn(Le,t)){const[n,s,b]=Le[t];return{r:n,g:s,b,a:1}}const a=/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(t);if(a){const n=a[1];if(n.length===3||n.length===4){const f=parseInt(n[0]+n[0],16),A=parseInt(n[1]+n[1],16),z=parseInt(n[2]+n[2],16),P=n.length===4?parseInt(n[3]+n[3],16)/255:1;return{r:f,g:A,b:z,a:P}}const s=parseInt(n.slice(0,2),16),b=parseInt(n.slice(2,4),16),c=parseInt(n.slice(4,6),16),g=n.length===8?parseInt(n.slice(6,8),16)/255:1;return{r:s,g:b,b:c,a:g}}const r=/^rgba?\(\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(t);if(r){const n=A=>A.endsWith("%")?parseFloat(A)/100*255:parseFloat(A),s=A=>A?A.endsWith("%")?parseFloat(A)/100:parseFloat(A):1,b=n(r[1]),c=n(r[2]),g=n(r[3]),f=s(r[4]);if([b,c,g,f].every(Number.isFinite))return{r:b,g:c,b:g,a:f}}const o=/^hsla?\(\s*([0-9.]+)(?:deg)?\s*[,\s]\s*([0-9.]+)%\s*[,\s]\s*([0-9.]+)%(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(t);if(o){const n=(parseFloat(o[1])%360+360)%360,s=Math.max(0,Math.min(1,parseFloat(o[2])/100)),b=Math.max(0,Math.min(1,parseFloat(o[3])/100)),c=o[4]?o[4].endsWith("%")?parseFloat(o[4])/100:parseFloat(o[4]):1;if([n,s,b,c].every(Number.isFinite)){const g=(1-Math.abs(2*b-1))*s,f=g*(1-Math.abs(n/60%2-1)),A=b-g/2,[z,P,W]=n<60?[g,f,0]:n<120?[f,g,0]:n<180?[0,g,f]:n<240?[0,f,g]:n<300?[f,0,g]:[g,0,f];return{r:(z+A)*255,g:(P+A)*255,b:(W+A)*255,a:c}}}return null}const ze=e=>.299*e.r+.587*e.g+.114*e.b,we=e=>typeof e=="string"&&/(?:currentcolor|var\(\s*--)/i.test(e),ne=e=>{if(typeof e!="string")return!0;const t=e.trim().toLowerCase().replace(/\s*!important\s*$/,"");if(!t||t==="none"||t==="transparent"||t==="inherit"||t==="initial"||t==="unset")return!0;const a=ae(t);return a!==null&&a.a<=.01},Re=e=>{const t=ae(e);return t!==null&&t.a>=.95&&t.r>=252&&t.g>=252&&t.b>=252},it=e=>{const t=ae(e);return t!==null&&t.a>=.45&&ze(t)<=56&&Math.max(t.r,t.g,t.b)<=68},st=e=>{const t=ae(e);return t!==null&&t.a>=.45&&ze(t)>=165};function Oe(e){const t={};if(typeof e!="string"||!e)return t;for(const a of e.split(";")){const r=a.indexOf(":");if(r<=0)continue;const o=a.slice(0,r).trim().toLowerCase(),n=a.slice(r+1).trim();o&&n&&(t[o]=n)}return t}function lt(e){const t=(e["background-color"]??e.background??"").trim().replace(/\s*!important\s*$/i,"");if(!t||/^(?:none|transparent|inherit|initial|unset)$/i.test(t))return"";if(/gradient\(/i.test(t)||we(t)||ae(t)!==null||/^[a-z]+$/i.test(t))return t;const a=/(?:rgba?|hsla?)\([^)]*\)|#[0-9a-f]{3,8}\b/i.exec(t);return a?a[0]:""}function dt(e){const t=[],a=e.querySelectorAll("style");for(const r of a){const o=(r.textContent||"").replace(/\/\*[\s\S]*?\*\//g,""),n=/([^{}]+)\{([^{}]+)\}/g;let s;for(;(s=n.exec(o))!==null;){const b=s[1].split(",").map(g=>g.trim()).filter(Boolean),c=Oe(s[2]);b.length&&Object.keys(c).length&&t.push({selectors:b,decls:c})}}return t}function ct(e,t){if(typeof t.matches=="function")try{return t.matches(e)}catch{}const a=t.localName.toLowerCase(),r=e.trim().toLowerCase();if(r===a)return!0;const o=t.getAttribute("id");if(o&&(r===`#${o.toLowerCase()}`||r===`${a}#${o.toLowerCase()}`))return!0;const n=(t.getAttribute("class")||"").trim().split(/\s+/).filter(Boolean).map(s=>s.toLowerCase());for(const s of n)if(r===`.${s}`||r===`${a}.${s}`)return!0;return!1}function ue(e,t){const a={};for(const r of t)r.selectors.some(o=>ct(o,e))&&Object.assign(a,r.decls);return Object.assign(a,Oe(e.getAttribute("style")||"")),a}function ee(e,t){if(typeof e!="string")return NaN;const a=e.trim();if(!a)return NaN;if(a.endsWith("%")){const n=parseFloat(a);return Number.isFinite(n)&&t>0?n/100*t:NaN}const r=/^(-?[0-9.]+)(?:px|pt)?$/i.exec(a);if(!r)return NaN;const o=parseFloat(r[1]);return a.toLowerCase().endsWith("pt")?o*(4/3):o}function ut(e,t){const a=(e.getAttribute("width")||"").trim(),r=(e.getAttribute("height")||"").trim();if(!a||!r)return!1;const o=a.endsWith("%")?parseFloat(a):NaN,n=r.endsWith("%")?parseFloat(r):NaN,s=ee(a,t.w),b=ee(r,t.h),c=Number.isFinite(o)&&o>=85||t.w>0&&Number.isFinite(s)&&s>=t.w*.85,g=Number.isFinite(n)&&n>=85||t.h>0&&Number.isFinite(b)&&b>=t.h*.85;if(!c||!g)return!1;const f=ee(e.getAttribute("x")||"0",t.w),A=ee(e.getAttribute("y")||"0",t.h);return!(t.w>0&&Number.isFinite(f)&&Math.abs(f-t.x)>t.w*.15||t.h>0&&Number.isFinite(A)&&Math.abs(A-t.y)>t.h*.15)}const pe=new Set(["defs","style","title","desc","metadata","lineargradient","radialgradient","filter","clippath","mask"]),pt=new Set(["path","circle","ellipse","polygon","polyline","line","rect","text","tspan"]);function fe(e,t,a){const r=t.opacity??e.getAttribute("opacity"),o=t[a]??e.getAttribute(a);return r!=null&&parseFloat(r)<=.01||o!=null&&parseFloat(o)<=.01}function ft(e,t){if(t!=="svg"&&t!=="graphviz")return!1;if(typeof e!="string"||!e.trim()||typeof DOMParser>"u")return t==="graphviz";try{const a=new DOMParser().parseFromString(e,"image/svg+xml");if(a.querySelector("parsererror"))return t==="graphviz";const r=a.documentElement;if(!r||r.localName.toLowerCase()!=="svg")return t==="graphviz";const o=dt(r),n=ue(r,o),s=lt(n);if(t==="graphviz"){if(s&&!ne(s)&&!Re(s))return!1;const u=r.querySelector("g.graph, g#graph0")??r;for(const d of u.children){const y=d.localName.toLowerCase();if(!pe.has(y)){if(y==="polygon"||y==="rect"){const p=ue(d,o),M=p.fill??d.getAttribute("fill")??"";if(M&&!ne(M)&&!fe(d,p,"fill-opacity")&&!Re(M))return!1}break}}return!0}if(s&&!ne(s))return!1;const b=r.getAttribute("viewBox");let c={x:0,y:0,w:0,h:0};if(b){const u=b.trim().split(/[\s,]+/).map(Number);u.length===4&&u[2]>0&&u[3]>0&&u.every(Number.isFinite)&&(c={x:u[0],y:u[1],w:u[2],h:u[3]})}if(c.w<=0||c.h<=0){const u=ee(r.getAttribute("width")||"",0),d=ee(r.getAttribute("height")||"",0);u>0&&d>0&&(c={x:0,y:0,w:u,h:d})}const g=[];let f=0;for(const u of r.children){const d=u.localName.toLowerCase();if(!pe.has(d)){if(f++,d==="rect")g.push(u);else if(d==="g"&&f===1){let y=0;for(const p of u.children){const M=p.localName.toLowerCase();if(!pe.has(M)&&(y++,M==="rect"&&g.push(p),y>=2))break}}if(f>=2)break}}for(const u of g){if(!ut(u,c))continue;const d=ue(u,o),y=d.fill??u.getAttribute("fill")??"";if(y&&!ne(y)&&!fe(u,d,"fill-opacity"))return!1}let A=!1,z=!1,P=!1,W=!1,x=!1,w=!1,N=!1;const l=(u,d,y)=>{if(u){if(w=!0,we(u)){x=!0;return}ne(u)||(st(u)&&(W=!0),it(u)&&(d==="stroke"?A=!0:y==="rect"?P=!0:z=!0))}},h=u=>{const d=u.localName.toLowerCase();if(pe.has(d))return;pt.has(d)&&(N=!0);const y=ue(u,o),p=y.fill??u.getAttribute("fill"),M=y.stroke??u.getAttribute("stroke"),v=y.color??u.getAttribute("color");v&&we(v)&&(x=!0),p&&!fe(u,y,"fill-opacity")&&l(p,"fill",d);const k=y["stroke-width"]??u.getAttribute("stroke-width");M&&!fe(u,y,"stroke-opacity")&&(k==null||parseFloat(k)!==0)&&l(M,"stroke",d);for(const T of u.children)h(T)};return h(r),A||z||P&&!W?!0:x?!1:!!(!w&&N)}catch{return t==="graphviz"}}function Ie(e){return S?.writeClipboard?S.writeClipboard(e):navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>!0,()=>!1):Promise.resolve(!1)}function me(e,t){return new Promise((a,r)=>{const o=new Image;o.addEventListener("load",()=>{const n=Math.max(1,o.naturalWidth||800),s=Math.max(1,o.naturalHeight||600),b=Math.min(2,4096/Math.max(n,s)),c=document.createElement("canvas");c.width=Math.round(n*b),c.height=Math.round(s*b);const g=c.getContext("2d");if(!g){r(new Error("Canvas unavailable"));return}t&&(g.fillStyle="#ffffff",g.fillRect(0,0,c.width,c.height)),g.scale(b,b),g.drawImage(o,0,0,n,s),c.toBlob(f=>f?a(f):r(new Error("PNG export failed")),"image/png")},{once:!0}),o.addEventListener("error",()=>r(new Error("Image decode failed")),{once:!0}),o.src=e})}function ge(e,t){const a=URL.createObjectURL(e),r=document.createElement("a");r.href=a,r.download=t,document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}function Pe({label:e,disabled:t=!1,side:a="top",children:r}){const o=S?.Tooltip;return o&&m.isValidElement(r)?i(o,{label:e,disabled:t,side:a,portal:!0},r):r}function H({label:e,icon:t,onClick:a,disabled:r,tipDisabled:o=!1,side:n="top",...s}){const b=S?.Button,c=b?i(b,{variant:"ghost",size:"sm",className:"dsh-diagram-icon-btn",icon:t,disabled:r,"aria-label":e,title:S?.Tooltip?void 0:e,onClick:a,...s}):i("button",{type:"button",className:"dsh-diagram-icon-btn",disabled:r,"aria-label":e,title:e,onClick:a,...s},t);return i(Pe,{label:e,disabled:o,side:n},c)}function $e(e,t){if(!e)return null;const a=S?.Toast;return a?i(a,{key:e.id,text:e.text,tone:e.tone,icon:e.tone==="success"?void 0:i(I,{Comp:S?.IconWarningOutlineRegular,fallback:"!",size:16}),holdMs:2200,onDone:t}):null}function mt(e){if(typeof e!="string"||!e)return 0;const t=e.endsWith(`
`)?e.length-1:e.length;if(t<=0)return 0;let a=1;for(let r=0;r<t;r++)e.charCodeAt(r)===10&&a++;return a}function gt(e){let t="",a=0,r=!1,o=!1;const n=e.length;for(;a<n;){const c=e[a];if(r){t+=c,o?o=!1:c==="\\"?o=!0:c==='"'&&(r=!1),a++;continue}if(c==='"'){r=!0,t+=c,a++;continue}if(c==="/"&&e[a+1]==="/"){for(a+=2;a<n&&e[a]!==`
`;)a++;continue}if(c==="/"&&e[a+1]==="*"){for(a+=2;a<n&&!(e[a]==="*"&&e[a+1]==="/");)a++;a+=2;continue}t+=c,a++}let s="";r=!1,o=!1;const b=t.length;for(let c=0;c<b;c++){const g=t[c];if(r){s+=g,o?o=!1:g==="\\"?o=!0:g==='"'&&(r=!1);continue}if(g==='"'){r=!0,s+=g;continue}if(g===","){let f=c+1;for(;f<b&&/\s/.test(t[f]);)f++;if(t[f]==="}"||t[f]==="]")continue}s+=g}return s}function Be(e,t){if(typeof e!="string"||!e||e.length>Ze)return null;const a=`${t}\0${e}`;if(Q.has(a))return Q.get(a);let r=null;try{const o=t==="jsonc"?gt(e):e,n=JSON.parse(o);if(n!==null&&typeof n=="object"){const s=Array.isArray(n),b=s?n.length:Object.keys(n).length;b>0&&(r={data:n,kind:s?"array":"object",count:b})}}catch{r=null}if(Q.size>=Xe){const o=Q.keys().next().value;o!==void 0&&Q.delete(o)}return Q.set(a,r),r}function I({Comp:e,fallback:t,size:a=14}){return e?i(e,{size:a,"aria-hidden":"true"}):i("span",{"aria-hidden":"true"},t)}function ht({picture:e,svgText:t,engine:a,title:r,paper:o,natural:n,t:s,dismiss:b}){const[c,g]=m.useState("fit"),[f,A]=m.useState(1),[z,P]=m.useState(null),[W,x]=m.useState(!1),w=m.useRef(null),N=m.useRef(null),l=m.useRef(0),h=S?.Modal,u=S?.Button,d=S?.ZoomControls,y=n.width>0&&n.height>0?n.width/n.height:1,p=m.useCallback((E,C)=>{P({id:++l.current,text:E,tone:C})},[]),M=m.useCallback(()=>P(null),[]);m.useEffect(()=>{if(!z||S?.Toast)return;const E=setTimeout(M,2500);return()=>clearTimeout(E)},[z,M]);const v=m.useCallback(E=>{const C=Math.round(Math.min(Ge,Math.max(Je,E))*100)/100;g("scale"),A(C)},[]),k=m.useCallback(()=>{g("fit"),A(1)},[]);m.useEffect(()=>{const E=C=>{if(C.defaultPrevented||C.isComposing||C.keyCode===229||C.metaKey||C.ctrlKey||C.altKey)return;const _=C.target;if(_ instanceof HTMLElement&&(_.isContentEditable||_.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm')))return;const D=w.current;if(!D||!D.isConnected||typeof S?.isBehindModal=="function"&&S.isBehindModal(D)||document.querySelector('[data-menu-popup], [role="menu"]'))return;const V=D.closest('[role="dialog"][aria-modal="true"]'),Z=document.querySelectorAll('[role="dialog"][aria-modal="true"]');(V?Z.length>1&&Z[Z.length-1]!==V:Z.length>0)||(C.key==="+"||C.key==="="?(C.preventDefault(),v((c==="fit"?1:f)+Y)):C.key==="-"?(C.preventDefault(),v((c==="fit"?1:f)-Y)):C.key==="0"&&(C.preventDefault(),k()))};return window.addEventListener("keydown",E),()=>window.removeEventListener("keydown",E)},[v,k,c,f]);const T=async()=>{P(null);try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const E=await me(e,o);await navigator.clipboard.write([new ClipboardItem({"image/png":E})]),p(s("copiedImage"),"success")}catch{p(s("copyFailed"))}},F=()=>{t&&ge(new Blob([t],{type:"image/svg+xml;charset=utf-8"}),`${a}-diagram.svg`)},R=async()=>{P(null);try{const E=await me(e,o);ge(E,`${a}-diagram.png`)}catch{p(s("copyFailed"))}},j=E=>{if(!E.ctrlKey&&!E.metaKey)return;E.preventDefault();const C=E.deltaY<0?Y:-Y;v((c==="fit"?1:f)+C)},O=E=>{if(E.button!==0||c==="fit")return;const C=w.current;if(C&&!(C.scrollWidth<=C.clientWidth&&C.scrollHeight<=C.clientHeight)){N.current={x:E.clientX,y:E.clientY,left:C.scrollLeft,top:C.scrollTop},x(!0);try{C.setPointerCapture(E.pointerId)}catch{}}},$=E=>{const C=N.current,_=w.current;!C||!_||(_.scrollLeft=C.left-(E.clientX-C.x),_.scrollTop=C.top-(E.clientY-C.y))},J=E=>{if(N.current){N.current=null,x(!1);try{w.current?.releasePointerCapture(E.pointerId)}catch{}}},L=c==="fit"?{width:`min(calc(100cqw - 56px), calc((100cqh - 96px) * ${y}))`}:n.width>0?{width:`${Math.round(n.width*f)}px`}:{width:`min(calc(${Math.round(f*100)}cqw - 56px), calc((${Math.round(f*100)}cqh - 96px) * ${y}))`},G=(E,C,_,D,V)=>i(Pe,{label:E,side:"bottom"},u?i(u,{variant:"ghost",size:"sm",icon:i(I,{Comp:C,fallback:_,size:14}),"aria-label":E,onClick:D},i("span",{className:"dsh-diagram-lightbox-btn-text"},E),V?i("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},V):null):i("button",{type:"button",className:"dsh-diagram-icon-btn",title:E,"aria-label":E,onClick:D},i(I,{Comp:C,fallback:_,size:14}),V?i("span",{className:"dsh-diagram-lightbox-btn-short","aria-hidden":"true"},V):null)),U=m.useMemo(()=>({controls:s("zoom"),out:s("zoomOut"),into:s("zoomIn"),menu:s("zoom"),value:E=>`${Math.round(E)}%`}),[s]),K=m.useMemo(()=>({label:s("fit"),selected:c==="fit",onSelect:k}),[s,c,k]),se=m.useCallback(()=>{},[]),le=i("div",{className:"dsh-diagram-lightbox-shell"},i("div",{className:"dsh-diagram-lightbox-bar"},i("h2",{className:"dsh-diagram-lightbox-title",title:r},r),i("div",{className:"dsh-diagram-lightbox-tools"},G(s("copyImage"),S?.IconCopyOutlineRegular,"PNG",T),G(s("downloadPng"),S?.IconDownloadOutlineRegular,"PNG",R,"PNG"),t&&G(s("downloadSvg"),S?.IconDownloadOutlineRegular,"SVG",F,"SVG"),H({label:s("close"),icon:i(I,{Comp:S?.IconCloseOutlineRegular,fallback:"\xD7",size:16}),side:"bottom",onClick:b}))),i("div",{className:"dsh-diagram-lightbox-stage"},i("div",{ref:w,className:"dsh-diagram-viewport","data-pannable":c!=="fit","data-dragging":W,tabIndex:0,role:"region","aria-label":`${r} \xB7 ${s("enlarge")}`,onWheel:j,onPointerDown:O,onPointerMove:$,onPointerUp:J,onPointerCancel:J},i("div",{className:"dsh-diagram-sheet"},i("div",{className:"dsh-diagram-sheet-frame","data-paper":o},i("img",{src:e,alt:r,style:L,draggable:!1})))),d?i(d,{zoom:f,fit:K,labels:U,visible:!0,onZoom:v,onActiveChange:se}):i("div",{className:"dsh-diagram-zoom-fallback",role:"toolbar","aria-label":s("zoom")},i("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s("zoomOut"),onClick:()=>v((c==="fit"?1:f)-Y)},"\u2212"),i("button",{type:"button",className:"dsh-diagram-seg-btn",onClick:k},c==="fit"?s("fit"):`${Math.round(f*100)}%`),i("button",{type:"button",className:"dsh-diagram-icon-btn","aria-label":s("zoomIn"),onClick:()=>v((c==="fit"?1:f)+Y)},"+")))),he=$e(z,M);return h?i(m.Fragment,null,i(h,{open:!0,headless:!0,title:`${r} \xB7 ${s("enlarge")}`,className:"dsh-diagram-lightbox",onClose:b},le),he):i(m.Fragment,null,le,he)}function bt(){const e=document.currentScript.nonce,t=r=>{if(typeof r!="string")return"";const o=r.trim().replace(/&nbsp;/g,"&#160;").replace(/<br\s*>/gi,"<br/>");try{const n=new DOMParser().parseFromString(o,"image/svg+xml");if(n.querySelector("parsererror"))return o;const s=n.documentElement;if(!s||s.localName.toLowerCase()!=="svg")return o;s.getAttribute("xmlns")||s.setAttribute("xmlns","http://www.w3.org/2000/svg");const b=s.getAttribute("viewBox");if(b){const c=b.trim().split(/[\s,]+/).map(Number);if(c.length===4&&c[2]>0&&c[3]>0&&c.every(Number.isFinite)){const g=s.getAttribute("width"),f=s.getAttribute("height");(!g||g.endsWith("%"))&&s.setAttribute("width",String(Math.ceil(c[2]))),(!f||f.endsWith("%"))&&s.setAttribute("height",String(Math.ceil(c[3])));const A=s.getAttribute("style");if(A&&/max-width\s*:/i.test(A)){const z=A.replace(/max-width\s*:[^;]+;?/gi,"").trim();z?s.setAttribute("style",z):s.removeAttribute("style")}}}return new XMLSerializer().serializeToString(s)}catch{return o}},a=(r,o)=>{const n=o||'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';return r==="dark"?{darkMode:!0,background:"#1b1b1c",fontFamily:n,fontSize:"13px",primaryColor:"#2c2c2e",primaryTextColor:"#f9fafb",primaryBorderColor:"#43454a",secondaryColor:"#283142",secondaryTextColor:"#f9fafb",secondaryBorderColor:"#4868b2",tertiaryColor:"#232324",tertiaryTextColor:"#cfd3d6",tertiaryBorderColor:"#353638",lineColor:"#81858c",textColor:"#f9fafb",mainBkg:"#2c2c2e",nodeBorder:"#43454a",clusterBkg:"#232324",clusterBorder:"#353638",edgeLabelBackground:"#1b1b1c",titleColor:"#f9fafb",actorBkg:"#2c2c2e",actorBorder:"#43454a",actorTextColor:"#f9fafb",actorLineColor:"#43454a",signalColor:"#adb2b8",signalTextColor:"#f9fafb",labelBoxBkgColor:"#232324",labelBoxBorderColor:"#43454a",labelTextColor:"#f9fafb",loopTextColor:"#cfd3d6",activationBkgColor:"#34415b",activationBorderColor:"#7aaaff",noteBkgColor:"#27241f",noteBorderColor:"#dd8629",noteTextColor:"#f9fafb",pie1:"#7aaaff",pie2:"#a78bfa",pie3:"#4ed17e",pie4:"#f7ad31",pie5:"#f25a5a",pie6:"#60a5fa",pie7:"#adb2b8"}:{darkMode:!1,background:"#f9fafb",fontFamily:n,fontSize:"13px",primaryColor:"#ffffff",primaryTextColor:"#0f1115",primaryBorderColor:"#cad2db",secondaryColor:"#edf3fe",secondaryTextColor:"#0f1115",secondaryBorderColor:"#b7c8fe",tertiaryColor:"#f1f3f5",tertiaryTextColor:"#61666b",tertiaryBorderColor:"#e1e5ee",lineColor:"#81858c",textColor:"#0f1115",mainBkg:"#ffffff",nodeBorder:"#cad2db",clusterBkg:"#f1f3f5",clusterBorder:"#cfd3d6",edgeLabelBackground:"#f9fafb",titleColor:"#0f1115",actorBkg:"#ffffff",actorBorder:"#cad2db",actorTextColor:"#0f1115",actorLineColor:"#cfd3d6",signalColor:"#61666b",signalTextColor:"#0f1115",labelBoxBkgColor:"#f1f3f5",labelBoxBorderColor:"#cad2db",labelTextColor:"#0f1115",loopTextColor:"#61666b",activationBkgColor:"#e4edfd",activationBorderColor:"#4176e6",noteBkgColor:"#fef5e7",noteBorderColor:"#f7ad31",noteTextColor:"#0f1115",pie1:"#4176e6",pie2:"#7c3aed",pie3:"#22c55e",pie4:"#f59e0b",pie5:"#ef4444",pie6:"#3b82f6",pie7:"#61666b"}};window.addEventListener("message",function r(o){if(o.source!==window.parent||!o.ports[0])return;window.removeEventListener("message",r);const n=o.ports[0],{library:s,engine:b}=o.data;let c=null,g=null;try{const f=document.createElement("script");f.nonce=e,f.textContent=s,document.head.append(f),n.postMessage({ready:!0})}catch(f){n.postMessage({ready:!1,error:String(f?.message||f).slice(0,360)}),n.close();return}n.addEventListener("message",async({data:f})=>{const{id:A,code:z,scheme:P,font:W}=f;try{let x;if(b==="mermaid"){const w=`${P}\0${W||""}`;g!==w&&(window.mermaid.initialize({startOnLoad:!1,securityLevel:"strict",htmlLabels:!1,suppressErrorRendering:!0,theme:"base",themeVariables:a(P,W),flowchart:{useMaxWidth:!0,padding:16,nodeSpacing:56,rankSpacing:60,curve:"basis"},sequence:{useMaxWidth:!0,actorMargin:56,boxMargin:12,messageMargin:38},themeCSS:".node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}"}),g=w);const N=`diagram-${A}`;try{x=(await window.mermaid.render(N,z,document.body)).svg}finally{document.getElementById(N)?.remove(),document.getElementById(`d${N}`)?.remove()}}else if(b==="graphviz")c||(c=window.Viz.instance()),x=(await c).renderString(z,{format:"svg"});else{const w=JSON.parse(z);if(!w||typeof w!="object"||Array.isArray(w)||!("series"in w||"baseOption"in w))throw new Error("Expected an ECharts option object with series or baseOption");const N=window.echarts.init(null,P==="dark"?"dark":void 0,{renderer:"svg",ssr:!0,width:760,height:420});try{N.setOption({backgroundColor:"transparent",...w,animation:!1}),x=N.renderToSVGString()}finally{N.dispose()}}n.postMessage({id:A,svg:t(x)})}catch(x){n.postMessage({id:A,error:String(x?.message||x).slice(0,360)})}}),n.start()})}function yt(){const e=new Map,t=new Map,a=new Map;let r=null,o=1,n=!1;const s=()=>(r?.isConnected||(r=document.createElement("div"),r.className="dsh-diagram-stage",r.setAttribute("aria-hidden","true"),document.body.append(r)),r),b=x=>{const w=e.get(x);if(w!==void 0)return e.delete(x),e.set(x,w),w},c=(x,w)=>{if(e.delete(x),e.set(x,w),e.size>Ve){const N=e.keys().next().value;N!==void 0&&e.delete(N)}},g=x=>{let w=a.get(x);return w||(w=q.async(`./client.${x}.js`).catch(N=>{throw a.delete(x),N}),a.set(x,w)),w},f=x=>{const w=t.get(x);w&&(t.delete(x),w.destroyed=!0,w.port1?.close(),w.port2?.close(),w.frame?.remove())},A=async(x,w,N)=>{const l=await g(x);if(n||N.destroyed)throw new Error(w);const h=document.createElement("iframe");h.sandbox="allow-scripts",h.tabIndex=-1,h.setAttribute("aria-hidden","true");const u=Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,"0")).join(""),d=`default-src 'none'; script-src 'nonce-${u}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;h.srcdoc=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${d}"><body><script nonce="${u}">(${bt.toString()})();<\/script>`;const{port1:y,port2:p}=new MessageChannel,M={frame:h,port1:y,port2:p};return await new Promise((v,k)=>{const T=setTimeout(()=>k(new Error(w)),2e4),F=({data:R})=>{clearTimeout(T),n||N.destroyed?k(new Error(w)):R?.ready?v():k(new Error(R?.error||"Renderer failed to initialize"))};y.addEventListener("message",F,{once:!0}),y.start(),h.addEventListener("load",()=>{if(n||N.destroyed){clearTimeout(T),k(new Error(w));return}try{h.contentWindow.postMessage({engine:x,library:l},"*",[p])}catch(R){clearTimeout(T),k(R)}},{once:!0}),s().append(h)}).catch(v=>{throw y.close(),p.close(),h.remove(),v}),M},z=(x,w)=>{let N=t.get(x);return(!N||N.destroyed)&&(N={frame:null,port1:null,port2:null,pending:null,queue:Promise.resolve(),destroyed:!1},t.set(x,N),N.pending=A(x,w,N).then(l=>{if(n||N.destroyed||t.get(x)!==N)throw l.port1.close(),l.port2.close(),l.frame.remove(),new Error(w);return N.frame=l.frame,N.port1=l.port1,N.port2=l.port2,N.pending=null,N}).catch(l=>{throw t.get(x)===N&&t.delete(x),l})),N};return{getCached:b,render:(x,w,N,l,h,u)=>{const d=`${x}\0${N}\0${l}\0${w}`,y=b(d);if(y!==void 0)return Promise.resolve(y);const p=z(x,u),M=async()=>{if(h.aborted)throw h.reason;const k=p.pending?await p.pending:p;if(k.destroyed)throw new Error(u);if(h.aborted)throw h.reason;const T=o++;return await new Promise((F,R)=>{const j=()=>{clearTimeout(J),h.removeEventListener("abort",O),k.port1.removeEventListener("message",$)},O=()=>{j(),R(h.reason)},$=({data:L})=>{L?.id===T&&(j(),typeof L.svg=="string"&&L.svg?(c(d,L.svg),F(L.svg)):R(new Error(L?.error||"Renderer failed")))},J=setTimeout(()=>{j(),f(x),R(new Error(u))},2e4);h.addEventListener("abort",O,{once:!0}),k.port1.addEventListener("message",$);try{k.port1.postMessage({id:T,code:w,scheme:N,font:l})}catch(L){j(),f(x),R(L)}})},v=p.queue.then(M,M);return p.queue=v.catch(()=>{}),v},dispose:()=>{n=!0;for(const x of t.keys())f(x);t.clear(),e.clear(),r?.remove(),r=null}}}function ie(e,t){return Array.isArray(t)&&t.length>0?m.cloneElement(e,void 0,...t):m.cloneElement(e,void 0,t)}function xe(e,t){let a=!1,r=null;for(let o=0;o<e.length;o+=1){const n=e[o],s=t(n,o);s!==n&&!a&&(a=!0,r=e.slice(0,o)),a&&r.push(s)}return a?r:e}function ve(e,t,a){if(typeof e=="string")return et.test(e)?i(m.Fragment,a!==void 0?{key:a}:null,i("br"),`
`):e;if(Array.isArray(e))return xe(e,(n,s)=>ve(n,t,`dsh-tbr-${s}`));if(!m.isValidElement(e)||typeof e.type=="string"&&at.has(e.type)||e.props?.dangerouslySetInnerHTML!=null||e.props?.children==null)return e;if(t.has(e))return t.get(e);const r=ve(e.props.children,t),o=r===e.props.children?e:ie(e,r);return t.set(e,o),o}function Ce(e,t,a){if(Array.isArray(e))return xe(e,o=>Ce(o,t,a));if(!m.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let r=e;if(typeof e.type=="string"&&ot.has(e.type)){const o=ve(e.props.children,a);o!==e.props.children&&(r=ie(e,o))}else if(e.type===m.Fragment||typeof e.type=="string"&&rt.has(e.type)){const o=Ce(e.props.children,t,a);o!==e.props.children&&(r=ie(e,o))}return t.set(e,r),r}function ke(e,t,a,r){if(Array.isArray(e)){if(t.has(e))return t.get(e);const n=xe(e,s=>ke(s,t,a,r));return t.set(e,n),n}if(!m.isValidElement(e)||e.props?.children==null)return e;if(t.has(e))return t.get(e);let o=e;if(e.type==="table")o=Ce(e,a,r);else if(e.type===m.Fragment||typeof e.type=="string"&&tt.has(e.type)){const n=ke(e.props.children,t,a,r);n!==e.props.children&&(o=ie(e,n))}return t.set(e,o),o}function wt(e){const t=e?.MarkdownText;if(!t||typeof t!="object"||typeof t.type!="function")return;const a=Object.getOwnPropertyDescriptor(t,"type");if(a&&!a.writable&&!a.set)return;const r=t.type;if(r.__dshTableBrPatched)return;const o=new WeakMap,n=new WeakMap,s=new WeakMap;function b(...c){const g=c[0],f=r.apply(this,c);if(g?.omitHtml||typeof g?.text=="string"&&(!g.text.includes("|")||!Qe.test(g.text))||!m.isValidElement(f)||f.props?.children==null)return f;const A=ke(f.props.children,o,n,s);return A===f.props.children?f:ie(f,A)}return b.__dshTableBrPatched=!0,(r.displayName||r.name)&&(b.displayName=r.displayName||r.name),t.type=b,()=>{t.type===b&&(t.type=r)}}return{inject:["slots","locale","theme"],apply(e){e.effect(()=>{if(typeof document>"u")return;const l=()=>{document.hidden?document.documentElement?.setAttribute?.("data-dsh-diagram-hidden",""):document.documentElement?.removeAttribute?.("data-dsh-diagram-hidden")};return l(),document.addEventListener("visibilitychange",l),()=>{document.removeEventListener("visibilitychange",l),document.documentElement?.removeAttribute("data-dsh-diagram-hidden")}},"diagram-preview: visibility"),e.effect(()=>e.locale.register(oe,{en:{preview:"Preview",code:"Code",loading:"Rendering diagram\u2026",failed:"Preview unavailable.",timeout:"Renderer timed out.",invalid:"Invalid SVG image.",retry:"Retry",copyCode:"Copy code",copiedCode:"Copied",export:"Export",enlarge:"View larger",zoom:"Zoom",zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Fit to window",close:"Close",copyImage:"Copy PNG",copiedImage:"PNG copied",copyFailed:"Export failed",downloadSvg:"Download SVG",downloadPng:"Download PNG",expandCode:"Show {n} more lines",collapseCode:"Collapse code",tree:"Tree",jsonInspect:"Inspect JSON",jsonArray:"{n} items",jsonObject:"{n} keys",copyValue:"Copy value",copyJson:"Copy JSON",copyPath:"Copy path",copyPrettyJson:"Copy formatted JSON",copyCompactJson:"Copy compact JSON",copyFailedSimple:"Copy failed",collapseNode:"Collapse node",expandNode:"Expand node",uiPreview:"Component view",uiWrap:"Wrap lines",uiUnwrap:"Unwrap lines"},zh:{preview:"\u9884\u89C8",code:"\u4EE3\u7801",loading:"\u6B63\u5728\u6E32\u67D3\u56FE\u8868\u2026",failed:"\u65E0\u6CD5\u9884\u89C8\u56FE\u8868\u3002",timeout:"\u6E32\u67D3\u8D85\u65F6\u3002",invalid:"\u65E0\u6548\u7684 SVG \u56FE\u50CF\u3002",retry:"\u91CD\u8BD5",copyCode:"\u590D\u5236\u4EE3\u7801",copiedCode:"\u5DF2\u590D\u5236",export:"\u5BFC\u51FA",enlarge:"\u67E5\u770B\u5927\u56FE",zoom:"\u7F29\u653E",zoomIn:"\u653E\u5927",zoomOut:"\u7F29\u5C0F",fit:"\u9002\u5E94\u7A97\u53E3",close:"\u5173\u95ED",copyImage:"\u590D\u5236 PNG",copiedImage:"\u5DF2\u590D\u5236 PNG",copyFailed:"\u5BFC\u51FA\u5931\u8D25",downloadSvg:"\u4E0B\u8F7D SVG",downloadPng:"\u4E0B\u8F7D PNG",expandCode:"\u5C55\u5F00\u5176\u4F59 {n} \u884C",collapseCode:"\u6536\u8D77\u4EE3\u7801",tree:"\u6811\u89C6\u56FE",jsonInspect:"\u68C0\u67E5 JSON",jsonArray:"{n} \u9879",jsonObject:"{n} \u952E",copyValue:"\u590D\u5236\u503C",copyJson:"\u590D\u5236 JSON",copyPath:"\u590D\u5236\u8DEF\u5F84",copyPrettyJson:"\u590D\u5236\u683C\u5F0F\u5316 JSON",copyCompactJson:"\u590D\u5236\u538B\u7F29 JSON",copyFailedSimple:"\u590D\u5236\u5931\u8D25",collapseNode:"\u6536\u8D77\u8282\u70B9",expandNode:"\u5C55\u5F00\u8282\u70B9",uiPreview:"\u7EC4\u4EF6\u89C6\u56FE",uiWrap:"\u81EA\u52A8\u6362\u884C",uiUnwrap:"\u53D6\u6D88\u6362\u884C"}}));const t=yt();e.effect(()=>()=>t.dispose(),"diagram-preview: renderer pool");const a={current:null};e.inject?.(["sidebarRight"],l=>{a.current=l.sidebarRight,l.effect(()=>()=>{a.current===l.sidebarRight&&(a.current=null)},"diagram-preview: sidebarRight")});let r=null,o=null;const n=new Set,s=()=>{if(r)return Promise.resolve(r);if(typeof q.syncChunk=="function"){const l=q.syncChunk("./client.ui.js");if(l)return r=l,Promise.resolve(r)}return!o&&typeof q.async=="function"&&(o=q.async("./client.ui.js").then(l=>{r=l;for(const h of n)h();return l},()=>(o=null,null))),o},b=l=>{const[,h]=m.useState(0);return m.useEffect(()=>{if(!l||r)return;const u=()=>h(d=>d+1);return n.add(u),s(),()=>{n.delete(u)}},[l]),!r&&l&&typeof q.syncChunk=="function"&&(r=q.syncChunk("./client.ui.js")??null),r},c=l=>encodeURIComponent(l).replace(/%3A/gi,":"),g=(l,h,u,d)=>{const y=a.current;if(!y||typeof y.openResource!="function"||typeof u!="string")return!1;const p=u.trim();if(!p)return!1;const v=p.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(p)?p:h?`${String(h).replace(/[\\/]+$/,"")}/${p.replace(/^\.\//,"")}`:"";if(!v||!l)return!1;const k=`dsh-resource://file/session/${c(l)}/${v.replace(/\\/g,"/").split("/").map(c).join("/")}`,T={};return(d?.destination==="sidebar"||d?.destination==="float")&&(T.destination=d.destination),Number.isInteger(d?.line)&&(T.params={line:d.line,...Number.isInteger(d?.column)?{column:d.column}:{}}),y.openResource(k,Object.keys(T).length?T:void 0),!0};e.effect(()=>wt(S),"diagram-preview: markdown table br");const f={getSnapshot:()=>e.theme.getTheme(),subscribe:l=>e.on("theme/change",l)},A=l=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(l)}`;function z({lang:l,code:h,children:u,t:d,scheme:y,themeRevision:p,reserveHeight:M}){const v=ye[l],k=M>0?Math.min(440,Math.max(112,Math.round(M))):void 0,[T,F]=m.useState(!1),R=m.useMemo(()=>nt(),[y,p]),[j,O]=m.useState(!1),[$,J]=m.useState(null),[L,G]=m.useState(!1),[U,K]=m.useState(!1),[se,le]=m.useState(null),he=m.useRef(0),E=m.useRef(null),[C,_]=m.useState(()=>v==="svg"?Te(h):t.getCached(`${v}\0${y}\0${R}\0${h}`)??""),D=C?A(C):"",[V,Z]=m.useState(""),[xt,vt]=m.useReducer(B=>B+1,0);m.useEffect(()=>{if(Z(""),v==="svg"){_(Te(h));return}const B=t.getCached(`${v}\0${y}\0${R}\0${h}`);if(B!==void 0){_(B);return}const X=new AbortController,{signal:Me}=X;return t.render(v,h,y,R,Me,d("timeout")).then(Ee=>{Me.aborted||_(Ee)}).catch(Ee=>{Me.aborted||Z(Ee?.message||d("invalid"))}),()=>X.abort()},[v,h,y,R,xt,d]),m.useEffect(()=>{if(!U)return;const B=setTimeout(()=>K(!1),1200);return()=>clearTimeout(B)},[U]);const Se=m.useCallback((B,X)=>{le({id:++he.current,text:B,tone:X})},[]),Ne=m.useCallback(()=>le(null),[]);m.useEffect(()=>{if(!se||S?.Toast)return;const B=setTimeout(Ne,2200);return()=>clearTimeout(B)},[se,Ne]);const de=j||!!V,te=We[v],be=m.useMemo(()=>ft(C,v),[C,v]),ce=S?.Menu;function Fe(){O(!1),V&&(Z(""),_(""),vt())}const je=()=>{J({width:E.current?.naturalWidth||0,height:E.current?.naturalHeight||0})},Ct=()=>{Ie(h).then(B=>{B&&K(!0)})},_e=async B=>{if(G(!1),B==="svg"){if(!C)return;ge(new Blob([C],{type:"image/svg+xml;charset=utf-8"}),`${v}-diagram.svg`);return}if(B==="png"){try{const X=await me(D,be);ge(X,`${v}-diagram.png`)}catch{Se(d("copyFailed"))}return}if(B==="copy-png")try{if(typeof ClipboardItem!="function"||!navigator.clipboard?.write)throw new Error("Clipboard image unsupported");const X=await me(D,be);await navigator.clipboard.write([new ClipboardItem({"image/png":X})]),Se(d("copiedImage"),"success")}catch{Se(d("copyFailed"))}},kt=m.useMemo(()=>[{id:"copy-png",label:d("copyImage"),icon:i(I,{Comp:S?.IconCopyOutlineRegular,fallback:"C",size:14})},{id:"png",label:d("downloadPng"),icon:i(I,{Comp:S?.IconDownloadOutlineRegular,fallback:"P",size:14})},...C?[{id:"svg",label:d("downloadSvg"),icon:i(I,{Comp:S?.IconDownloadOutlineRegular,fallback:"S",size:14})}]:[]],[d,C]),De=H({label:d("export"),icon:i(I,{Comp:S?.IconDownloadOutlineRegular,fallback:"\u2193",size:14}),tipDisabled:L,"aria-haspopup":ce?"menu":void 0,"aria-expanded":ce?L:void 0,onClick:()=>{ce?G(B=>!B):_e("svg")}});return i("section",{className:"dsh-diagram","aria-label":te},i("header",{className:"dsh-diagram-header"},i("span",{className:"dsh-diagram-title"},l||te),i("div",{className:"dsh-diagram-actions"},i("div",{className:"dsh-diagram-segment",role:"group","aria-label":te},i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!de,onClick:Fe},d("preview")),i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":de,onClick:()=>O(!0)},d("code"))),i("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!de&&D&&(ce?i(ce,{open:L,anchor:De,items:kt,side:"bottom",align:"end",portal:!0,compact:!0,onSelect:_e,onClose:()=>G(!1)}):De),!de&&D&&H({label:d("enlarge"),icon:i(I,{Comp:S?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:je}),H({label:d(U?"copiedCode":"copyCode"),icon:i(I,{Comp:U?S?.IconCheckOutlineRegular:S?.IconCopyOutlineRegular,fallback:U?"\u2713":"\u29C9",size:14}),onClick:Ct}))),V&&i("div",{className:"dsh-diagram-error",role:"status","data-failed":""},i("div",{className:"dsh-diagram-error-main"},i("span",{className:"dsh-diagram-error-icon"},i(I,{Comp:S?.IconWarningOutlineRegular,fallback:"!",size:14})),i("span",{className:"dsh-diagram-error-text"},`${d("failed")} ${V}`)),H({label:d("retry"),icon:i(I,{Comp:S?.IconRefreshOutlineRegular,fallback:"\u21BB",size:14}),onClick:Fe})),de?i("div",{className:"dsh-diagram-code"},u):D?i("div",{className:"dsh-diagram-body",style:T||!k?void 0:{minHeight:k,boxSizing:"border-box"}},i("button",{type:"button",className:"dsh-diagram-canvas","data-paper":be,"aria-label":`${te} \xB7 ${d("enlarge")}`,"aria-haspopup":"dialog",onClick:je},i("img",{ref:E,src:D,alt:te,onLoad:()=>F(!0),onError:()=>Z(d("invalid"))}))):i("div",{className:"dsh-diagram-loading",role:"status",style:k?{minHeight:k,boxSizing:"border-box"}:void 0},S?.StateDot?i(S.StateDot,{state:"ongoing"}):i("span",{className:"dsh-diagram-spin"},i(I,{Comp:S?.IconLoadingOutlineRegular,fallback:"\u25CC",size:14})),i("span",null,d("loading"))),$!==null&&i(ht,{title:te,picture:D,svgText:C,engine:v,paper:be,natural:$,t:d,dismiss:()=>J(null)}),$e(se,Ne))}function P(l){const h=typeof l.useTheme=="function"?l.useTheme(k=>`${k.active.colorScheme}\0${k.revision??0}`):`${e.theme.getTheme()?.active?.colorScheme??"light"}\0${e.theme.getTheme()?.revision??0}`,u=m.useRef(null),d=m.useRef(0);if((m.useLayoutEffect??m.useEffect)(()=>{const k=u.current?.offsetHeight;l.streaming&&k>0&&(d.current=k)}),l.streaming)return i("div",{ref:u,className:"dsh-diagram-stream"},l.children);const p=h.indexOf("\0"),M=p>0?h.slice(0,p):"light",v=p>0?h.slice(p+1):"0";return i(z,{...l,scheme:M,themeRevision:v,reserveHeight:d.current,key:`${l.lang}:${l.code}`})}function W({lang:l,code:h,parsed:u,frameless:d=!1,children:y,t:p}){const M=S?.JsonTree,v=S?.Modal,k=S?.Button,[T,F]=m.useState(!1),[R,j]=m.useState(!1),[O,$]=m.useState(!1);m.useEffect(()=>{if(!O)return;const K=setTimeout(()=>$(!1),1200);return()=>clearTimeout(K)},[O]);const J=m.useMemo(()=>({copyValue:p("copyValue"),copyJson:p("copyJson"),copyPath:p("copyPath"),copyPrettyJson:p("copyPrettyJson"),copyCompactJson:p("copyCompactJson"),copied:p("copiedCode"),copyFailed:p("copyFailedSimple"),collapseNode:p("collapseNode"),expandNode:p("expandNode"),copyButtonTitle:K=>K}),[p]);if(!M)return y;const L=u.kind==="array"?p("jsonArray",{n:u.count}):p("jsonObject",{n:u.count}),G=()=>{Ie(h).then(K=>{K&&$(!0)})},U=R&&v&&i(v,{open:!0,title:`${l.toUpperCase()} \xB7 ${L}`,closeLabel:p("close"),className:"dsh-diagram-json-modal",contentClassName:"dsh-diagram-json-modal-body",onClose:()=>j(!1),footer:i("div",{className:"dsh-diagram-json-modal-foot"},k?i(k,{variant:"outline",size:"sm",onClick:G},p(O?"copiedCode":"copyJson")):i("button",{type:"button",onClick:G},p(O?"copiedCode":"copyJson")),k?i(k,{variant:"primary",size:"sm",onClick:()=>j(!1)},p("close")):i("button",{type:"button",onClick:()=>j(!1)},p("close")))},i(M,{data:u.data,label:`${l} \xB7 ${L}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:4,labels:J}));return d&&!T?i("div",{className:"dsh-json-bare"},i("div",{className:"dsh-json-bare-body","data-text-interaction-exclude":""},i(M,{data:u.data,label:`${l} \xB7 ${L}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:3,labels:J})),i("div",{className:"dsh-json-bare-float","data-text-interaction-exclude":""},v&&H({label:p("jsonInspect"),icon:i(I,{Comp:S?.IconFullscreenOutlineRegular,fallback:"\u2922",size:13}),"aria-haspopup":"dialog",onClick:()=>j(!0)}),H({label:p(O?"copiedCode":"copyCode"),icon:i(I,{Comp:O?S?.IconCheckOutlineRegular:S?.IconCopyOutlineRegular,fallback:O?"\u2713":"\u29C9",size:13}),onClick:G}),H({label:p("code"),icon:i("svg",{width:13,height:13,viewBox:"0 0 16 16",fill:"none",stroke:"currentColor",strokeWidth:1.15,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},i("path",{d:"M5.5 4.5 2 8l3.5 3.5"}),i("path",{d:"M10.5 4.5 14 8l-3.5 3.5"}),i("path",{d:"M9 3 7 13"})),onClick:()=>F(!0)})),U):i("section",{className:"dsh-diagram","aria-label":`${l} \xB7 ${L}`},i("header",{className:"dsh-diagram-header","data-text-interaction-exclude":""},i("div",{className:"dsh-diagram-title-row"},i("span",{className:"dsh-diagram-title"},l),i("span",{className:"dsh-diagram-meta",title:L},L)),i("div",{className:"dsh-diagram-actions"},i("div",{className:"dsh-diagram-segment",role:"group","aria-label":p("jsonInspect")},i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":!T,onClick:()=>F(!1)},p("tree")),i("button",{type:"button",className:"dsh-diagram-seg-btn","aria-pressed":T,onClick:()=>F(!0)},p("code"))),i("span",{className:"dsh-diagram-sep","aria-hidden":"true"}),!T&&v&&H({label:p("jsonInspect"),icon:i(I,{Comp:S?.IconFullscreenOutlineRegular,fallback:"\u2922",size:14}),"aria-haspopup":"dialog",onClick:()=>j(!0)}),H({label:p(O?"copiedCode":"copyCode"),icon:i(I,{Comp:O?S?.IconCheckOutlineRegular:S?.IconCopyOutlineRegular,fallback:O?"\u2713":"\u29C9",size:14}),onClick:G}))),T?i("div",{className:"dsh-diagram-code"},y):i("div",{className:"dsh-diagram-json-body","data-text-interaction-exclude":""},i(M,{data:u.data,label:`${l} \xB7 ${L}`,expandTopLevel:!0,copyable:!0,collapsedStringLines:3,labels:J})),U)}function x({lang:l,code:h,meta:u,streaming:d,children:y,t:p}){const M=typeof l=="string"?l.trim().toLowerCase():"",v=m.useMemo(()=>d||!S?.JsonTree?null:Be(h,M),[h,M,d]);if(!v)return y;const k=typeof u=="string"&&qe.test(u);return i(W,{lang:M||"json",code:h,parsed:v,frameless:k,children:y,t:p,key:`${M}:${k?1:0}:${h}`})}function w({code:l,streaming:h,children:u,sessionId:d,useSessions:y,t:p}){const M=b(!h),k=(typeof y=="function"?y:()=>"")(T=>T.byId?.[d]?.cwd??"")??"";return h||!M?.DshUiBlock?u:i(M.DshUiBlock,{code:l,children:u,cwd:k,openFile:(T,F)=>g(d,k,T,F),t:p,key:l})}function N({lang:l,code:h,streaming:u,children:d,t:y}){const p=typeof l=="string"?l.trim().toLowerCase():"",[M,v]=m.useState(!1),k=m.useRef(null),T=m.useMemo(()=>mt(h),[h]);if(Ye.has(p)||Object.hasOwn(ye,p)||!u&&Ae.has(p)&&S?.JsonTree&&Be(h,p))return d;const F=!u&&T>He,R=F&&!M,j=T-Ue;return i("div",{ref:k,className:"dsh-code-fold","data-foldable":F?"true":void 0,"data-collapsed":R?"true":void 0},d,F&&i("button",{type:"button",className:"dsh-code-fold-toggle","aria-expanded":M,"data-text-interaction-exclude":"",onClick:()=>{if(M){const $=k.current;$&&typeof $.getBoundingClientRect=="function"&&$.getBoundingClientRect().top<0&&typeof $.scrollIntoView=="function"&&$.scrollIntoView({block:"nearest"})}v($=>!$)}},i(I,{Comp:M?S?.IconChevronUpOutlineRegular:S?.IconChevronDownOutlineRegular,fallback:M?"\u25B4":"\u25BE",size:14}),i("span",null,M?y("collapseCode"):y("expandCode",{n:j}))))}e.slots.inject(re,()=>[e.slots.register({name:re,id:"dsh-diagram-preview",order:-10,locale:oe},N),...Object.keys(ye).map(l=>e.slots.register({name:re,key:l,id:"dsh-diagram-preview",locale:oe,inject:()=>({hooks:{theme:f}})},P)),...Array.from(Ae,l=>e.slots.register({name:re,key:l,id:"dsh-diagram-preview",locale:oe},x)),...Array.from(Ke,l=>e.slots.register({name:re,key:l,id:"dsh-diagram-preview",locale:oe},w))])}}},meta:()=>({stylesheets:{"client.css":{text:()=>`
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
