window.__ModuleLoader__.load({id:"dsh-patch-preview",chunk:"client.viewer.js",factory(ne){const h=ne("react"),{Button:B,FileTypeIcon:ie,Input:ge,SegmentedTabs:we,Tooltip:T,languageForPath:be,useCodeHighlighter:xe,writeClipboard:le,IconCheckOutlineRegular:de,IconChevronDownOutlineRegular:J,IconChevronRightOutlineRegular:K,IconCloseOutlineRegular:ve,IconCopyOutlineRegular:oe,IconFlatListOutlineRegular:ye,IconNowrapFillRegular:ke,IconRightUpOutlineRegular:Ne,IconSearchOutlineRegular:Ce,IconWrapFillRegular:Pe}=ne("@deepseek-ai/dsh-client-ui-primitives"),e=h.createElement,Me=600,Le=25,re=400,pe=400,Se=16e4,Fe=/^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@(.*)$/,Q={filesCount:"{n} files",fileSingle:"1 file",filesButton:"Files ({n})",viewMode:"Diff layout",unified:"Unified",split:"Split",wrapLines:"Wrap lines",unwrapLines:"No wrap",collapseAll:"Collapse all",expandAll:"Expand all",copyPatch:"Copy raw patch",copied:"Copied",copyPath:"Copy file path",openFile:"Open file",filterPlaceholder:"Filter files by path...",clearFilter:"Clear filter",noMatches:'No files match "{q}".',emptyPatch:"Empty patch.",rawFallbackNote:"No unified diff hunks detected; showing raw patch content.",partialLoadNote:"Showing loaded portion of a large file. Scroll down or click Load more below for remaining content.",binaryFile:"Binary file changed",renamedNoDiff:"File renamed without content changes.",copiedNoDiff:"File copied without content changes.",addedEmpty:"Empty file created.",deletedEmpty:"Empty file deleted.",modeOnly:"File mode changed ({mode}).",noHunks:"No text hunks in this file.",largeCollapsed:"Large diff ({n} lines)",expandFile:"Expand diff",collapseFile:"Collapse diff",showingLines:"Showing {shown} of {total} lines",showMoreLines:"Show +{n} lines",showAllLines:"Show all",patchHeader:"Patch header",statusAdded:"Added",statusModified:"Modified",statusDeleted:"Deleted",statusRenamed:"Renamed",statusCopied:"Copied",statusBinary:"Binary",similarity:"{n}% similar"},Re={en:Q,zh:{filesCount:"{n} \u4E2A\u6587\u4EF6",fileSingle:"1 \u4E2A\u6587\u4EF6",filesButton:"\u6587\u4EF6\u5217\u8868 ({n})",viewMode:"\u5BF9\u6BD4\u89C6\u56FE",unified:"\u884C\u5185",split:"\u5E76\u6392",wrapLines:"\u81EA\u52A8\u6362\u884C",unwrapLines:"\u5355\u884C\u6EDA\u52A8",collapseAll:"\u5168\u90E8\u6298\u53E0",expandAll:"\u5168\u90E8\u5C55\u5F00",copyPatch:"\u590D\u5236\u539F\u59CB\u8865\u4E01",copied:"\u5DF2\u590D\u5236",copyPath:"\u590D\u5236\u6587\u4EF6\u8DEF\u5F84",openFile:"\u6253\u5F00\u6587\u4EF6",filterPlaceholder:"\u6309\u8DEF\u5F84\u7B5B\u9009\u6587\u4EF6...",clearFilter:"\u6E05\u9664\u7B5B\u9009",noMatches:"\u6CA1\u6709\u5339\u914D\u300C{q}\u300D\u7684\u6587\u4EF6\u3002",emptyPatch:"\u8865\u4E01\u5185\u5BB9\u4E3A\u7A7A\u3002",rawFallbackNote:"\u672A\u8BC6\u522B\u5230\u6807\u51C6 Unified Diff \u53D8\u66F4\u5757\uFF0C\u4EE5\u4E0B\u663E\u793A\u539F\u59CB\u5185\u5BB9\u3002",partialLoadNote:"\u5F53\u524D\u4EC5\u52A0\u8F7D\u5927\u6587\u4EF6\u7684\u90E8\u5206\u5185\u5BB9\uFF0C\u5411\u4E0B\u6EDA\u52A8\u6216\u70B9\u51FB\u4E0B\u65B9\u201C\u52A0\u8F7D\u66F4\u591A\u201D\u7EE7\u7EED\u8BFB\u53D6\u3002",binaryFile:"\u4E8C\u8FDB\u5236\u6587\u4EF6\u5DF2\u53D8\u66F4",renamedNoDiff:"\u6587\u4EF6\u5DF2\u91CD\u547D\u540D\uFF0C\u5185\u5BB9\u65E0\u53D8\u66F4\u3002",copiedNoDiff:"\u6587\u4EF6\u5DF2\u590D\u5236\uFF0C\u5185\u5BB9\u65E0\u53D8\u66F4\u3002",addedEmpty:"\u65B0\u5EFA\u7A7A\u6587\u4EF6\u3002",deletedEmpty:"\u5220\u9664\u7A7A\u6587\u4EF6\u3002",modeOnly:"\u6587\u4EF6\u6743\u9650\u5DF2\u53D8\u66F4\uFF08{mode}\uFF09\u3002",noHunks:"\u8BE5\u6587\u4EF6\u6CA1\u6709\u6587\u672C\u53D8\u66F4\u5757\u3002",largeCollapsed:"\u5927\u6539\u52A8\uFF08{n} \u884C\uFF09",expandFile:"\u5C55\u5F00\u5DEE\u5F02",collapseFile:"\u6298\u53E0\u5DEE\u5F02",showingLines:"\u5DF2\u663E\u793A {shown} / {total} \u884C",showMoreLines:"\u518D\u663E\u793A {n} \u884C",showAllLines:"\u663E\u793A\u5168\u90E8",patchHeader:"\u8865\u4E01\u5934\u4FE1\u606F",statusAdded:"\u65B0\u589E",statusModified:"\u4FEE\u6539",statusDeleted:"\u5220\u9664",statusRenamed:"\u91CD\u547D\u540D",statusCopied:"\u590D\u5236",statusBinary:"\u4E8C\u8FDB\u5236",similarity:"\u76F8\u4F3C\u5EA6 {n}%"}};function $e(t){const s=typeof t=="string"&&t.toLowerCase().startsWith("zh")?"zh":"en",i=Re[s]??Q;return(d,c)=>{let a=i[d]??Q[d]??d;if(c&&typeof c=="object")for(const[n,l]of Object.entries(c))a=a.replaceAll(`{${n}}`,String(l));return a}}function Ie(t){const s=[];for(let i=0;i<t.length;i+=1){const d=t[i];if(d==="\\"&&i+1<t.length){const a=t[i+1];if(a>="0"&&a<="7"&&i+3<t.length&&/^[0-7]{3}$/.test(t.slice(i+1,i+4))){s.push(parseInt(t.slice(i+1,i+4),8)),i+=3;continue}const n={n:10,r:13,t:9,b:8,f:12,v:11,'"':34,"\\":92};if(Object.hasOwn(n,a)){s.push(n[a]),i+=1;continue}}const c=new TextEncoder().encode(d);for(let a=0;a<c.length;a+=1)s.push(c[a])}try{return new TextDecoder("utf-8").decode(new Uint8Array(s))}catch{return t}}function Ae(t){const s=String(t??"").trim();return s.length>=2&&s.startsWith('"')&&s.endsWith('"')?Ie(s.slice(1,-1)):s}function ze(t){const s=String(t??"").trim();if(s.startsWith('"')){let d=!1;for(let c=1;c<s.length;c+=1){const a=s[c];if(d){d=!1;continue}if(a==="\\"){d=!0;continue}if(a==='"')return s.slice(0,c+1)}return s}const i=s.indexOf("	");return i>=0?s.slice(0,i).trim():s}function k(t,s){const i=ze(t);if(!i||i==="/dev/null")return"";const d=Ae(i);return!d||d==="/dev/null"?"":s&&d.startsWith(s)?d.slice(s.length):d}function Be(t){const s=t.trim();if(!s)return{oldPath:"",newPath:""};const i=[];let d=0;for(;d<s.length&&i.length<2;){for(;d<s.length&&s[d]===" ";)d+=1;if(d>=s.length)break;if(s[d]==='"'){let l=d+1,m=!1;for(;l<s.length;){const r=s[l];if(m){m=!1,l+=1;continue}if(r==="\\"){m=!0,l+=1;continue}if(r==='"'){l+=1;break}l+=1}i.push(s.slice(d,l)),d=l}else break}if(i.length===2)return{oldPath:k(i[0],"a/"),newPath:k(i[1],"b/")};if(i.length===1){const l=s.slice(d).trim();return{oldPath:k(i[0],"a/"),newPath:k(l,"b/")}}const c=[];let a=0;for(;;){const l=s.indexOf(" b/",a);if(l<0)break;c.push(l),a=l+1}for(const l of c){const m=k(s.slice(0,l),"a/"),r=k(s.slice(l+1),"b/");if(m&&m===r)return{oldPath:m,newPath:r}}if(c.length>0){const l=c[c.length-1];return{oldPath:k(s.slice(0,l),"a/"),newPath:k(s.slice(l+1),"b/")}}const n=s.indexOf(" ");return n>0?{oldPath:k(s.slice(0,n),"a/"),newPath:k(s.slice(n+1),"b/")}:{oldPath:k(s,"a/"),newPath:""}}function De(t){if(!t)return null;const s=t.split(`
`);let i="",d="",c="";for(let a=0;a<Math.min(s.length,24);a+=1){const n=s[a];if(!i&&n.startsWith("From: "))i=n.slice(6).trim();else if(!d&&n.startsWith("Date: "))d=n.slice(6).trim();else if(!c&&n.startsWith("Subject: "))for(c=n.slice(9).trim();a+1<s.length&&/^[ \t]+/.test(s[a+1]);)a+=1,c+=` ${s[a].trim()}`}return!i&&!d&&!c?null:{from:i,date:d,subject:c}}function G(t){return{key:"",path:t.path||"",oldPath:t.oldPath||"",newPath:t.newPath||"",status:t.status||"modified",isBinary:!!t.isBinary,similarity:null,oldMode:"",newMode:"",modeChange:"",additions:0,deletions:0,lineCount:0,hunks:[]}}function Y(t){const s=typeof t=="string"?t.replace(/\r\n/g,`
`):"";if(!s)return{files:[],fileCount:0,totalAdditions:0,totalDeletions:0,binaryCount:0,preamble:"",preambleMeta:null,isRawFallback:!1};const i=s.split(`
`);i.length>0&&i[i.length-1]===""&&i.pop();const d=[],c=[];let a=null,n=null,l=0,m=0,r=0,f=0,P=!1;const M=()=>{a&&(!a.newPath&&!a.oldPath?a.path=a.path||"patch":a.path=a.newPath||a.oldPath,a.oldMode&&a.newMode&&a.oldMode!==a.newMode&&(a.modeChange=`${a.oldMode} -> ${a.newMode}`),a.isBinary&&a.status==="modified"&&(a.status="binary"),a.key=`${d.length}:${a.path}`,d.push(a),a=null,n=null,P=!1)};for(let x=0;x<i.length;x+=1){const p=i[x],$=!n||r<=0&&f<=0;if(p.startsWith("diff --git ")){M();const{oldPath:w,newPath:v}=Be(p.slice(11));a=G({oldPath:w,newPath:v,path:v||w});continue}if($&&p.startsWith("diff -")){const w=i[x+1]??"",v=i[x+2]??"";if(w.startsWith("--- ")&&v.startsWith("+++ ")){M(),a=G({});continue}}if($&&p.startsWith("--- ")&&(i[x+1]??"").startsWith("+++ ")){const w=i[x+1],v=k(p.slice(4),"a/"),N=k(w.slice(4),"b/");!a||a.hunks.length>0||P?(M(),a=G({oldPath:v,newPath:N,path:N||v})):(v&&(a.oldPath=v),N&&(a.newPath=N),!v&&N?(a.oldPath="",a.status==="modified"&&(a.status="added")):v&&!N&&(a.newPath="",a.status==="modified"&&(a.status="deleted"))),!v&&N&&a.status==="modified"&&(a.status="added"),v&&!N&&a.status==="modified"&&(a.status="deleted"),x+=1;continue}if($&&n&&p==="-- "){n=null;continue}const F=Fe.exec(p);if(F&&($||!n)){a||(a=G({path:"patch",oldPath:"patch",newPath:"patch"})),P=!1;const w=parseInt(F[1],10),v=F[2]!==void 0?parseInt(F[2],10):1,N=parseInt(F[3],10),I=F[4]!==void 0?parseInt(F[4],10):1,D=(F[5]??"").trim();l=w,m=N,r=v,f=I,n={header:p,oldStart:w,oldCount:v,newStart:N,newCount:I,heading:D,lines:[]},a.hunks.push(n);continue}if(!a){c.push(p);continue}if(!P){if(n&&(r>0||f>0||p.startsWith("\\"))){if(p.startsWith("\\")){n.lines.push({kind:"meta",oldLine:null,newLine:null,text:p}),a.lineCount+=1;continue}const w=p[0];if(w==="+"&&f>0){n.lines.push({kind:"add",oldLine:null,newLine:m,text:p.slice(1)}),m+=1,f-=1,a.additions+=1,a.lineCount+=1;continue}if(w==="-"&&r>0){n.lines.push({kind:"del",oldLine:l,newLine:null,text:p.slice(1)}),l+=1,r-=1,a.deletions+=1,a.lineCount+=1;continue}if((w===" "||p==="")&&(r>0||f>0)){n.lines.push({kind:"context",oldLine:r>0?l:null,newLine:f>0?m:null,text:w===" "?p.slice(1):""}),r>0&&(l+=1,r-=1),f>0&&(m+=1,f-=1),a.lineCount+=1;continue}}if(!n){if(p.startsWith("new file mode ")){a.status="added",a.newMode=p.slice(14).trim();continue}if(p.startsWith("deleted file mode ")){a.status="deleted",a.oldMode=p.slice(18).trim();continue}if(p.startsWith("old mode ")){a.oldMode=p.slice(9).trim();continue}if(p.startsWith("new mode ")){a.newMode=p.slice(9).trim();continue}if(p.startsWith("rename from ")){a.status="renamed",a.oldPath=k(p.slice(12),"");continue}if(p.startsWith("rename to ")){a.status="renamed",a.newPath=k(p.slice(10),"");continue}if(p.startsWith("copy from ")){a.status="copied",a.oldPath=k(p.slice(10),"");continue}if(p.startsWith("copy to ")){a.status="copied",a.newPath=k(p.slice(8),"");continue}const w=/^similarity index (\d+)%/.exec(p);if(w){a.similarity=parseInt(w[1],10);continue}if(p.startsWith("Binary files ")||p==="GIT binary patch"){a.isBinary=!0,p==="GIT binary patch"&&(P=!0);continue}}}}M();let R=0,y=0,u=0;for(const x of d)R+=x.additions,y+=x.deletions,x.isBinary&&(u+=1);const g=d.length>0?c.join(`
`).trim():"";return{files:d,fileCount:d.length,totalAdditions:R,totalDeletions:y,binaryCount:u,preamble:g,preambleMeta:De(g),isRawFallback:d.length===0&&s.trim().length>0}}function We(t){const s=Y(t);return{fileCount:s.fileCount,additions:s.totalAdditions,deletions:s.totalDeletions,binaryCount:s.binaryCount,files:s.files.map(i=>({path:i.path,oldPath:i.oldPath,newPath:i.newPath,status:i.status,additions:i.additions,deletions:i.deletions,isBinary:i.isBinary}))}}function Z(t){const s=[];let i=[],d=[];const c=()=>{const a=Math.max(i.length,d.length);for(let n=0;n<a;n+=1)s.push({left:i[n]??null,right:d[n]??null,meta:null});i=[],d=[]};for(let a=0;a<t.length;a+=1){const n=t[a];n.kind==="del"?i.push({kind:"del",no:n.oldLine,text:n.text,lineIdx:a}):n.kind==="add"?d.push({kind:"add",no:n.newLine,text:n.text,lineIdx:a}):n.kind==="meta"?(c(),s.push({left:null,right:null,meta:n.text})):(c(),s.push({left:{kind:"context",no:n.oldLine,text:n.text,lineIdx:a},right:{kind:"context",no:n.newLine,text:n.text,lineIdx:a},meta:null}))}return c(),s}function ce(t){const s=String(t??""),i=s.lastIndexOf("/");return i<0?{dir:"",base:s}:{dir:s.slice(0,i+1),base:s.slice(i+1)}}function he(t,s){return t.isBinary?{code:"BIN",attr:"binary",title:s("statusBinary")}:t.status==="added"?{code:"A",attr:"added",title:s("statusAdded")}:t.status==="deleted"?{code:"D",attr:"deleted",title:s("statusDeleted")}:t.status==="renamed"?{code:"R",attr:"renamed",title:s("statusRenamed")}:t.status==="copied"?{code:"C",attr:"copied",title:s("statusCopied")}:{code:"M",attr:"modified",title:s("statusModified")}}function ue(t,s,i){const d=[];let c=0;for(let l=0;l<t.length;l+=1){const m=t[l];if(!(m.kind==="meta"||!(s==="old"?m.kind!=="add":m.kind!=="del"))){if(c+=m.text.length+1,c>Se)return null;d.push({idx:l,text:m.text})}}if(d.length===0)return new Map;const a=i(d.map(l=>l.text).join(`
`));if(!Array.isArray(a))return null;const n=new Map;for(let l=0;l<d.length;l+=1)n.set(d[l].idx,a[l]??[]);return n}function Oe(t,s){return typeof s!="function"?null:t.map(i=>({old:ue(i.lines,"old",s),new:ue(i.lines,"new",s)}))}function q({text:t,spans:s}){return!Array.isArray(s)||s.length===0?e("span",{className:"dsh-pp-code"},t):e("span",{className:"dsh-pp-code","data-diff-code":""},s.map((i,d)=>e("span",{key:d,style:i.style},i.text)))}function ee({hunk:t}){const s=`@@ -${t.oldStart},${t.oldCount} +${t.newStart},${t.newCount} @@`;return e("div",{className:"dsh-pp-hunk-head","data-diff-hunk-header":""},e("span",{className:"dsh-pp-hunk-range"},s),t.heading?e("span",{className:"dsh-pp-hunk-ctx"},t.heading):null)}function Te({hunks:t,highlights:s}){const i=h.useMemo(()=>t.map((n,l)=>({hunk:n,rows:Z(n.lines),hIdx:l})),[t]),d=h.useRef({left:null,right:null}),c=h.useRef({left:0,right:0}),a=h.useCallback(n=>l=>{const m=n==="left"?"right":"left",r=d.current[m];if(!r)return;const f=l.currentTarget.scrollLeft;c.current[n]!==f&&(c.current[n]=f,r.scrollLeft=f,c.current[m]=r.scrollLeft)},[]);return e("div",{className:"dsh-pp-split-cols"},["left","right"].map(n=>e("div",{key:n,className:"dsh-pp-split-col","data-diff-side":n,ref:l=>{d.current[n]=l},onScroll:a(n)},i.map(({hunk:l,rows:m,hIdx:r})=>{const f=s?s[r]:null,P=n==="left"?f?.old:f?.new;return e("div",{key:r,className:"dsh-pp-hunk"},e(ee,{hunk:l}),m.map((M,R)=>{if(M.meta!==null)return e("div",{key:R,className:"dsh-pp-side-line dsh-pp-meta"},e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-code"},n==="left"?M.meta:""));const y=M[n],u=y?y.kind==="add"?"dsh-pp-add":y.kind==="del"?"dsh-pp-del":"dsh-pp-ctx":"dsh-pp-empty-cell",g=y&&P?P.get(y.lineIdx):void 0;return e("div",{key:R,className:`dsh-pp-side-line ${u}`},e("span",{className:"dsh-pp-num"},y&&y.no!==null?String(y.no):""),e(q,{text:y?y.text:"",spans:g}))}))}))))}function Ee({hunks:t,highlights:s}){const i=h.useMemo(()=>t.map((d,c)=>({hunk:d,rows:Z(d.lines),hIdx:c})),[t]);return e("div",{className:"dsh-pp-split-wrap"},i.map(({hunk:d,rows:c,hIdx:a})=>{const n=s?s[a]:null;return e("div",{key:a,className:"dsh-pp-hunk"},e(ee,{hunk:d}),c.map((l,m)=>{if(l.meta!==null)return e("div",{key:m,className:"dsh-pp-meta-row"},e("span",{className:"dsh-pp-code"},l.meta));const r=l.left?l.left.kind==="del"?"dsh-pp-del":"dsh-pp-ctx":"dsh-pp-empty-cell",f=l.right?l.right.kind==="add"?"dsh-pp-add":"dsh-pp-ctx":"dsh-pp-empty-cell",P=l.left&&n?.old?n.old.get(l.left.lineIdx):void 0,M=l.right&&n?.new?n.new.get(l.right.lineIdx):void 0;return e("div",{key:m,className:"dsh-pp-split-row"},e("span",{className:`dsh-pp-cell ${r}`},e("span",{className:"dsh-pp-num"},l.left&&l.left.no!==null?String(l.left.no):""),e(q,{text:l.left?l.left.text:"",spans:P})),e("span",{className:`dsh-pp-cell ${f}`},e("span",{className:"dsh-pp-num"},l.right&&l.right.no!==null?String(l.right.no):""),e(q,{text:l.right?l.right.text:"",spans:M})))}))}))}function He({hunks:t,highlights:s,wrap:i}){return e("div",{className:`dsh-pp-unified${i?" is-wrap":""}`},t.map((d,c)=>{const a=s?s[c]:null;return e("div",{key:c,className:"dsh-pp-hunk"},e(ee,{hunk:d}),d.lines.map((n,l)=>{if(n.kind==="meta")return e("div",{key:l,className:"dsh-pp-line dsh-pp-meta"},e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-sign"},""),e("span",{className:"dsh-pp-code"},n.text));const m=n.kind==="add"?"dsh-pp-add":n.kind==="del"?"dsh-pp-del":"dsh-pp-ctx",r=n.kind==="add"?"+":n.kind==="del"?"-":" ",f=n.kind==="add"?a?.new?.get(l):a?.old?.get(l);return e("div",{key:l,className:`dsh-pp-line ${m}`,"data-diff-line":n.kind},e("span",{className:"dsh-pp-num"},n.oldLine!==null?String(n.oldLine):""),e("span",{className:"dsh-pp-num"},n.newLine!==null?String(n.newLine):""),e("span",{className:"dsh-pp-sign"},r),e(q,{text:n.text,spans:f}))}))}))}function _e({file:t,mode:s,wrap:i,collapsed:d,autoCollapsedLarge:c,isActive:a,onToggle:n,onOpenFile:l,registerRef:m,t:r}){const f=t.newPath||t.oldPath||t.path,P=h.useMemo(()=>be(f),[f]),M=xe(d||t.isBinary?void 0:P),[R,y]=h.useState(re),[u,g]=h.useState(!1),x=h.useRef(null);h.useEffect(()=>()=>{x.current!==null&&clearTimeout(x.current)},[]);const p=h.useMemo(()=>{if(d||t.isBinary||t.hunks.length===0)return{hunks:[],shown:0,total:t.lineCount,truncated:!1};let C=R;const A=[];let E=0;for(const z of t.hunks){if(C<=0)break;z.lines.length<=C?(A.push(z),E+=z.lines.length,C-=z.lines.length):(A.push({...z,lines:z.lines.slice(0,C)}),E+=C,C=0)}return{hunks:A,shown:E,total:t.lineCount,truncated:E<t.lineCount}},[d,t.isBinary,t.hunks,t.lineCount,R]),$=h.useMemo(()=>p.hunks.length>0?Oe(p.hunks,M):null,[p.hunks,M]),F=h.useCallback(C=>{C.stopPropagation(),Promise.resolve(le(f)).then(A=>{A!==!1&&(g(!0),x.current!==null&&clearTimeout(x.current),x.current=setTimeout(()=>{x.current=null,g(!1)},1600))}).catch(()=>{})},[f]),w=h.useCallback(C=>{if(C.stopPropagation(),typeof l=="function"){const A=t.hunks[0]?.newStart??1;l(f,A)}},[l,f,t.hunks]),v=h.useCallback(()=>{y(C=>C+pe)},[]),N=h.useCallback(()=>{y(Math.max(t.lineCount,re))},[t.lineCount]),I=he(t,r),D=ce(f),V=(t.status==="renamed"||t.status==="copied")&&t.oldPath&&t.newPath&&t.oldPath!==t.newPath;let S="";return t.isBinary?S=r("binaryFile"):t.hunks.length===0&&(t.status==="renamed"?S=r("renamedNoDiff"):t.status==="copied"?S=r("copiedNoDiff"):t.status==="added"?S=r("addedEmpty"):t.status==="deleted"?S=r("deletedEmpty"):t.modeChange?S=r("modeOnly",{mode:t.modeChange}):S=r("noHunks")),e("section",{className:`dsh-pp-file${a?" is-active":""}`,"data-patch-file":f,ref:C=>m(t.key,C)},e("div",{className:"dsh-pp-file-head"},e("button",{type:"button",className:"dsh-pp-file-toggle","aria-expanded":!d,"aria-label":`${r(d?"expandFile":"collapseFile")}: ${f}`,onClick:()=>n(t.key)},e("span",{className:"dsh-pp-chev","aria-hidden":"true"},e(d?K:J,{size:14})),e(ie,{path:f,size:16,className:"dsh-pp-file-icon"}),e("span",{className:"dsh-pp-path",title:V?`${t.oldPath} -> ${t.newPath}`:f},V?e(h.Fragment,null,e("span",{className:"dsh-pp-path-dir"},`${t.oldPath} \u2192 `),e("span",{className:"dsh-pp-path-base"},t.newPath)):e(h.Fragment,null,D.dir?e("span",{className:"dsh-pp-path-dir"},D.dir):null,e("span",{className:"dsh-pp-path-base"},D.base))),e("span",{className:"dsh-pp-badge","data-status":I.attr,title:I.title},I.code),t.similarity!==null?e("span",{className:"dsh-pp-sim"},r("similarity",{n:t.similarity})):null,d&&c?e("span",{className:"dsh-pp-large-pill"},r("largeCollapsed",{n:t.lineCount})):null),e("div",{className:"dsh-pp-file-right"},!t.isBinary&&(t.additions>0||t.deletions>0)?e("span",{className:"dsh-pp-stats"},t.additions>0?e("span",{className:"dsh-pp-stat-add"},`+${t.additions}`):null,t.deletions>0?e("span",{className:"dsh-pp-stat-del"},`-${t.deletions}`):null):null,typeof l=="function"?e(T,{label:r("openFile"),side:"bottom",portal:!0},e(B,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":r("openFile"),icon:e(Ne,{size:14}),onClick:w})):null,e(T,{label:r(u?"copied":"copyPath"),side:"bottom",portal:!0},e(B,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":r(u?"copied":"copyPath"),icon:e(u?de:oe,{size:14}),onClick:F})))),d?null:e("div",{className:"dsh-pp-file-body","data-review-view":s,"data-review-wrap":i?"":void 0},S?e("p",{className:"dsh-pp-file-note"},S):s==="split"?i?e(Ee,{hunks:p.hunks,highlights:$}):e(Te,{hunks:p.hunks,highlights:$}):e(He,{hunks:p.hunks,highlights:$,wrap:i}),p.truncated?e("div",{className:"dsh-pp-more-bar"},e("span",{className:"dsh-pp-more-info"},r("showingLines",{shown:p.shown,total:p.total})),e("div",{className:"dsh-pp-more-actions"},e(B,{variant:"secondary",size:"sm",onClick:v},r("showMoreLines",{n:Math.min(pe,p.total-p.shown)})),e(B,{variant:"ghost",size:"sm",onClick:N},r("showAllLines")))):null))}function je({patch:t="",title:s="",subtitle:i="",defaultMode:d="unified",wrap:c,defaultWrap:a=!1,embedded:n=!1,eof:l=!0,emptyMessage:m="",locale:r="en",headerActions:f=null,onFileSelect:P=null,onOpenFile:M=null,className:R=""}){const y=h.useId(),u=h.useMemo(()=>$e(r),[r]),g=h.useMemo(()=>Y(t),[t]),[x,p]=h.useState(d==="split"?"split":"unified"),[$,F]=h.useState(!!a),[w,v]=h.useState(""),[N,I]=h.useState(!1),[D,V]=h.useState(!1),[S,C]=h.useState(!1),[A,E]=h.useState(""),[z,te]=h.useState(()=>new Map),ae=h.useRef(new Map),H=h.useRef(null);h.useEffect(()=>()=>{H.current!==null&&clearTimeout(H.current)},[]);const fe=typeof c=="boolean",O=fe?c:$,j=h.useMemo(()=>{const o=new Set;if(g.files.length>=2)for(let b=0;b<g.files.length;b+=1){const L=g.files[b];(b>=Le||L.lineCount>Me)&&o.add(L.key)}return o},[g.files]),se=h.useCallback(o=>z.has(o)?z.get(o):j.has(o),[z,j]),W=h.useMemo(()=>{const o=w.trim().toLowerCase();return o?g.files.filter(b=>b.path.toLowerCase().includes(o)||b.oldPath.toLowerCase().includes(o)||b.newPath.toLowerCase().includes(o)):g.files},[g.files,w]),U=h.useMemo(()=>W.some(o=>!se(o.key)),[W,se]),X=`${y}-panel`,Ue=h.useMemo(()=>[{value:"unified",label:u("unified"),id:`${y}-unified`,panelId:X},{value:"split",label:u("split"),id:`${y}-split`,panelId:X}],[u,y,X]),Ge=h.useCallback((o,b)=>{b?ae.current.set(o,b):ae.current.delete(o)},[]),qe=h.useCallback(o=>{te(b=>{const L=new Map(b),_=b.has(o)?b.get(o):j.has(o);return L.set(o,!_),L})},[j]),Ve=h.useCallback(()=>{const o=U;te(b=>{const L=new Map(b);for(const _ of W)L.set(_.key,o);return L})},[U,W]),Xe=h.useCallback(o=>{E(o.key),te(L=>{const _=new Map(L);return _.set(o.key,!1),_}),I(!1),typeof P=="function"&&P(o.path,o);const b=ae.current.get(o.key);b&&typeof b.scrollIntoView=="function"&&b.scrollIntoView({behavior:"auto",block:"start"})},[P]),Je=h.useCallback(()=>{Promise.resolve(le(String(t??""))).then(o=>{o!==!1&&(C(!0),H.current!==null&&clearTimeout(H.current),H.current=setTimeout(()=>{H.current=null,C(!1)},1600))}).catch(()=>{})},[t]),Ke=h.useCallback(o=>{o.nativeEvent?.isComposing||o.isComposing||o.keyCode===229||o.key==="Escape"&&w&&(o.preventDefault(),o.stopPropagation(),v(""))},[w]),me=typeof t=="string"&&t.length>0,Qe=g.fileCount===1?u("fileSingle"):u("filesCount",{n:g.fileCount});return e("div",{className:`dsh-pp-root${n?" is-embedded":""}${R?` ${R}`:""}`,"data-patch-viewer":""},e("div",{className:"dsh-pp-toolbar"},e("div",{className:"dsh-pp-bar-row"},e("div",{className:"dsh-pp-bar-left"},g.fileCount>1?e(B,{variant:"ghost",size:"sm",className:`dsh-pp-files-btn${N?" is-open":""}`,"aria-expanded":N,icon:e(ye,{size:14}),onClick:()=>I(o=>!o)},e("span",null,u("filesButton",{n:g.fileCount}))):null,s?e("span",{className:"dsh-pp-title",title:s},s):null,i?e("span",{className:"dsh-pp-subtitle"},i):null,g.fileCount>0?e("span",{className:"dsh-pp-summary"},g.fileCount===1?e("span",{className:"dsh-pp-summary-files"},Qe):null,e("span",{className:"dsh-pp-stat-add"},`+${g.totalAdditions}`),e("span",{className:"dsh-pp-stat-del"},`-${g.totalDeletions}`)):null),e("div",{className:"dsh-pp-bar-right"},g.fileCount>0?e(we,{items:Ue,value:x,onChange:p,label:u("viewMode"),size:"sm",className:"dsh-pp-mode-tabs"}):null,!fe&&g.fileCount>0?e(T,{label:u(O?"unwrapLines":"wrapLines"),side:"bottom",portal:!0},e(B,{variant:"ghost",size:"sm",className:`dsh-pp-icon-btn${O?" is-active":""}`,"aria-label":u(O?"unwrapLines":"wrapLines"),"aria-pressed":O,icon:e(O?Pe:ke,{size:14}),onClick:()=>F(o=>!o)})):null,g.fileCount>1?e(T,{label:u(U?"collapseAll":"expandAll"),side:"bottom",portal:!0},e(B,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":u(U?"collapseAll":"expandAll"),icon:e(U?J:K,{size:14}),onClick:Ve})):null,me?e(T,{label:u(S?"copied":"copyPatch"),side:"bottom",portal:!0},e(B,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":u(S?"copied":"copyPatch"),icon:e(S?de:oe,{size:14}),onClick:Je})):null,f)),g.fileCount>=3?e("div",{className:"dsh-pp-filter-row"},e(ge,{className:"dsh-pp-filter-input",icon:e(Ce,{size:14}),value:w,onChange:o=>v(o.target.value),onKeyDown:Ke,placeholder:u("filterPlaceholder"),"aria-label":u("filterPlaceholder")}),w?e("div",{className:"dsh-pp-filter-meta"},e("span",{className:"dsh-pp-filter-count"},`${W.length}/${g.fileCount}`),e(T,{label:u("clearFilter"),side:"bottom",portal:!0},e(B,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":u("clearFilter"),icon:e(ve,{size:14}),onClick:()=>v("")}))):null):null,N&&g.fileCount>1?e("div",{className:"dsh-pp-file-nav",role:"list"},W.map(o=>{const b=he(o,u),L=ce(o.path);return e("button",{key:o.key,type:"button",role:"listitem",className:`dsh-pp-nav-item${A===o.key?" is-active":""}`,onClick:()=>Xe(o)},e(ie,{path:o.path,size:14,className:"dsh-pp-file-icon"}),e("span",{className:"dsh-pp-badge","data-status":b.attr},b.code),e("span",{className:"dsh-pp-nav-path",title:o.path},L.dir?e("span",{className:"dsh-pp-path-dir"},L.dir):null,e("span",{className:"dsh-pp-path-base"},L.base)),!o.isBinary&&(o.additions>0||o.deletions>0)?e("span",{className:"dsh-pp-stats"},o.additions>0?e("span",{className:"dsh-pp-stat-add"},`+${o.additions}`):null,o.deletions>0?e("span",{className:"dsh-pp-stat-del"},`-${o.deletions}`):null):null)})):null),e("div",{id:X,role:"tabpanel",className:"dsh-pp-scroll"},g.preamble?e("div",{className:"dsh-pp-preamble"},e("button",{type:"button",className:"dsh-pp-preamble-toggle","aria-expanded":D,onClick:()=>V(o=>!o)},e(D?J:K,{size:14}),e("span",{className:"dsh-pp-preamble-label"},g.preambleMeta?.subject||u("patchHeader"))),D?e("pre",{className:"dsh-pp-preamble-body"},g.preamble):null):null,me?g.isRawFallback?e("div",{className:"dsh-pp-raw-fallback"},e("p",{className:"dsh-pp-banner-note"},u("rawFallbackNote")),e("pre",{className:`dsh-pp-raw-pre${O?" is-wrap":""}`},t)):W.length===0?e("div",{className:"dsh-pp-empty"},u("noMatches",{q:w.trim()})):e("div",{className:"dsh-pp-files"},W.map(o=>e(_e,{key:o.key,file:o,mode:x,wrap:O,collapsed:se(o.key),autoCollapsedLarge:j.has(o.key),isActive:A===o.key,onToggle:qe,onOpenFile:M,registerRef:Ge,t:u}))):e("div",{className:"dsh-pp-empty"},m||u("emptyPatch")),l===!1?e("p",{className:"dsh-pp-banner-note dsh-pp-partial-note"},u("partialLoadNote")):null))}return{PatchViewer:je,parseUnifiedDiff:Y,summarizePatch:We,buildSplitRows:Z}},meta:()=>({stylesheets:{"client.viewer.css":{text:()=>`
.dsh-pp-root {
  --dsh-pp-empty-fill: color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 50%, transparent);
  --dsh-pp-hunk-bg: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-card-fill));
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xs-13);
  container-type: inline-size;
}
.dsh-pp-root.is-embedded {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--dsw-alias-bg-document-preview, var(--dsw-alias-bg-base));
}
.dsh-pp-toolbar {
  position: sticky;
  top: 0;
  z-index: 6;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  background: var(--dsw-alias-bg-document-preview, var(--dsw-alias-bg-base));
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-bar-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}
.dsh-pp-bar-left,
.dsh-pp-bar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}
.dsh-pp-files-btn.is-open {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-pp-title {
  min-width: 0;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-subtitle {
  padding: 1px 6px;
  border-radius: var(--dsw-radius-xs, 4px);
  background: var(--dsw-alias-card-fill);
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
  white-space: nowrap;
}
.dsh-pp-summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: var(--dsw-font-xxs-12);
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-summary-files {
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-stat-add {
  color: var(--dsw-alias-file-diff-added-marker);
  font-weight: 500;
}
.dsh-pp-stat-del {
  color: var(--dsw-alias-file-diff-deleted-marker);
  font-weight: 500;
}
.dsh-pp-mode-tabs {
  flex: 0 0 auto;
}
.dsh-pp-icon-btn {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-icon-btn.is-active {
  background: var(--dsw-alias-interactive-bg-active);
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-filter-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dsh-pp-filter-input {
  flex: 1 1 auto;
  min-width: 0;
}
.dsh-pp-filter-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}
.dsh-pp-filter-count {
  font: var(--dsw-font-xxs-12);
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-pp-file-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 220px;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-card-fill);
  border: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-nav-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  padding: 5px 8px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xxs-12);
  text-align: left;
  cursor: pointer;
}
.dsh-pp-nav-item.is-active {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-pp-nav-item:focus-visible,
.dsh-pp-file-toggle:focus-visible,
.dsh-pp-preamble-toggle:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: -2px;
}
.dsh-pp-nav-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-pp-scroll {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px 18px;
  min-width: 0;
}
.dsh-pp-root.is-embedded .dsh-pp-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-pp-preamble {
  border-radius: var(--dsw-radius-sm, 8px);
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-card-fill);
  overflow: hidden;
}
.dsh-pp-preamble-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  padding: 7px 10px;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
  text-align: left;
  cursor: pointer;
}
.dsh-pp-preamble-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-preamble-body {
  margin: 0;
  padding: 8px 12px 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l3);
  font: var(--dsw-font-markdown-code-block);
  color: var(--dsw-alias-label-secondary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 240px;
  overflow: auto;
}
.dsh-pp-files {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-pp-file {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-document-preview, var(--dsw-alias-bg-base));
  overflow: hidden;
  scroll-margin-top: 56px;
}
.dsh-pp-file.is-active {
  border-color: var(--dsw-alias-state-business-primary);
}
.dsh-pp-file-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 36px;
  padding: 4px 6px 4px 4px;
  background: var(--dsw-alias-card-fill);
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-file-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 4px 6px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xxs-12);
  text-align: left;
  cursor: pointer;
}
.dsh-pp-chev {
  display: inline-flex;
  align-items: center;
  color: var(--dsw-alias-label-tertiary);
  flex: 0 0 auto;
}
.dsh-pp-file-icon {
  flex: 0 0 auto;
}
.dsh-pp-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.dsh-pp-path-dir {
  color: var(--dsw-alias-label-tertiary);
}
.dsh-pp-path-base {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-pp-badge {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: var(--dsw-radius-xs, 4px);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
}
.dsh-pp-badge[data-status="added"] {
  color: var(--dsw-alias-file-diff-added-marker);
  background: var(--dsw-alias-file-diff-added-bg);
}
.dsh-pp-badge[data-status="deleted"] {
  color: var(--dsw-alias-file-diff-deleted-marker);
  background: var(--dsw-alias-file-diff-deleted-bg);
}
.dsh-pp-badge[data-status="modified"] {
  color: var(--dsw-alias-state-warn-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent);
}
.dsh-pp-badge[data-status="renamed"],
.dsh-pp-badge[data-status="copied"] {
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent);
}
.dsh-pp-badge[data-status="binary"] {
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsh-pp-sim,
.dsh-pp-large-pill {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: var(--dsw-radius-xs, 4px);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
  white-space: nowrap;
}
.dsh-pp-file-right {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}
.dsh-pp-stats {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 4px;
  font: var(--dsw-font-xxs-12);
  font-variant-numeric: tabular-nums;
}
.dsh-pp-file-body {
  min-width: 0;
  font: var(--dsw-font-markdown-code-block);
}
.dsh-pp-file-note {
  margin: 0;
  padding: 12px 14px;
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xs-13);
}
.dsh-pp-unified {
  display: grid;
  grid-template-columns: minmax(max-content, 100%);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding: 2px 0;
}
.dsh-pp-unified.is-wrap {
  display: block;
  overflow-x: visible;
}
.dsh-pp-hunk + .dsh-pp-hunk {
  border-top: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-hunk-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  background: var(--dsh-pp-hunk-bg);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 18px;
  white-space: pre;
}
.dsh-pp-hunk-range {
  color: var(--dsw-alias-state-business-primary);
  font-weight: 500;
}
.dsh-pp-hunk-ctx {
  color: var(--dsw-alias-label-tertiary);
}
.dsh-pp-line {
  display: grid;
  grid-template-columns: 3.4em 3.4em 1.3em minmax(0, 1fr);
  box-sizing: border-box;
  min-height: 21px;
  line-height: 21px;
  white-space: pre;
}
.dsh-pp-split-cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-width: 0;
}
.dsh-pp-split-col {
  display: grid;
  grid-template-columns: minmax(max-content, 100%);
  align-content: start;
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}
.dsh-pp-split-col + .dsh-pp-split-col {
  border-left: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-side-line {
  display: grid;
  grid-template-columns: 3.4em max-content;
  box-sizing: border-box;
  min-width: 100%;
  width: max-content;
  min-height: 21px;
  line-height: 21px;
  white-space: pre;
}
.dsh-pp-split-wrap {
  min-width: 0;
}
.dsh-pp-split-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: 21px;
  line-height: 21px;
  white-space: pre-wrap;
}
.dsh-pp-cell {
  display: grid;
  grid-template-columns: 3.4em minmax(0, 1fr);
  box-sizing: border-box;
  min-width: 0;
}
.dsh-pp-cell + .dsh-pp-cell {
  border-left: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-meta-row {
  padding: 2px 12px;
  color: var(--dsw-alias-label-tertiary);
  font-style: italic;
}
.dsh-pp-num {
  padding-right: 8px;
  color: var(--dsw-alias-label-tertiary);
  text-align: right;
  user-select: none;
  font-variant-numeric: tabular-nums;
}
.dsh-pp-sign {
  text-align: center;
  user-select: none;
}
.dsh-pp-code {
  padding-right: 14px;
}
.dsh-pp-file-body[data-review-wrap] .dsh-pp-line,
.dsh-pp-file-body[data-review-wrap] .dsh-pp-split-row {
  white-space: pre-wrap;
}
.dsh-pp-file-body[data-review-wrap] .dsh-pp-code {
  overflow-wrap: anywhere;
}
.dsh-pp-add {
  --dsh-pp-gutter: var(--dsw-alias-file-diff-added-gutter);
  --dsh-pp-marker: var(--dsw-alias-file-diff-added-marker);
  background: var(--dsw-alias-file-diff-added-bg);
}
.dsh-pp-del {
  --dsh-pp-gutter: var(--dsw-alias-file-diff-deleted-gutter);
  --dsh-pp-marker: var(--dsw-alias-file-diff-deleted-marker);
  background: var(--dsw-alias-file-diff-deleted-bg);
}
.dsh-pp-add .dsh-pp-num,
.dsh-pp-del .dsh-pp-num {
  background: var(--dsh-pp-gutter);
  color: var(--dsh-pp-marker);
}
.dsh-pp-add .dsh-pp-num:first-child,
.dsh-pp-del .dsh-pp-num:first-child {
  box-shadow: inset 3px 0 0 var(--dsh-pp-marker);
}
.dsh-pp-add .dsh-pp-sign,
.dsh-pp-del .dsh-pp-sign {
  color: var(--dsh-pp-marker);
}
.dsh-pp-ctx .dsh-pp-code {
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-meta {
  color: var(--dsw-alias-label-tertiary);
  font-style: italic;
}
.dsh-pp-empty-cell {
  background: var(--dsh-pp-empty-fill);
}
.dsh-pp-more-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-card-fill);
}
.dsh-pp-more-info {
  font: var(--dsw-font-xxs-12);
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-more-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dsh-pp-empty {
  padding: 28px 16px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xs-13);
}
.dsh-pp-raw-fallback {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dsh-pp-banner-note {
  margin: 0;
  padding: 8px 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-card-fill);
  border: 0.5px solid var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
}
.dsh-pp-partial-note {
  text-align: center;
}
.dsh-pp-raw-pre {
  margin: 0;
  padding: 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-card-fill);
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-markdown-code-block);
  overflow-x: auto;
  white-space: pre;
}
.dsh-pp-raw-pre.is-wrap {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
@media (hover: hover) {
  .dsh-pp-nav-item:hover,
  .dsh-pp-file-toggle:hover,
  .dsh-pp-preamble-toggle:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  .dsh-pp-icon-btn:hover {
    color: var(--dsw-alias-label-primary);
  }
}
@container (max-width: 460px) {
  .dsh-pp-toolbar {
    padding: 6px 8px;
  }
  .dsh-pp-scroll {
    padding: 8px 8px 16px;
  }
  .dsh-pp-sim {
    display: none;
  }
  .dsh-pp-line {
    grid-template-columns: 2.8em 2.8em 1.1em minmax(0, 1fr);
  }
  .dsh-pp-side-line,
  .dsh-pp-cell {
    grid-template-columns: 2.8em minmax(0, 1fr);
  }
}
@media (max-width: 600px) {
  .dsh-pp-toolbar {
    padding: 6px 8px;
  }
  .dsh-pp-scroll {
    padding: 8px 8px 16px;
  }
  .dsh-pp-title {
    max-width: 150px;
  }
  .dsh-pp-large-pill {
    display: none;
  }
}
@media (pointer: coarse) {
  .dsh-pp-filter-input input {
    font-size: 16px;
  }
  .dsh-pp-icon-btn {
    min-width: 36px;
    min-height: 36px;
  }
  .dsh-pp-nav-item,
  .dsh-pp-file-toggle {
    min-height: 36px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-pp-root * {
    transition: none;
    animation: none;
  }
}
`}}})});
