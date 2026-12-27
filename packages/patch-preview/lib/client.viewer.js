window.__ModuleLoader__.load({id:"dsh-patch-preview",chunk:"client.viewer.js",factory(ue){const p=ue("react"),{Button:R,FileTypeIcon:fe,Input:Me,SegmentedTabs:Le,Tooltip:H,languageForPath:Fe,useCodeHighlighter:Re,writeClipboard:me,IconCheckOutlineRegular:ge,IconChevronDownOutlineRegular:Z,IconChevronRightOutlineRegular:ee,IconCloseOutlineRegular:ze,IconCopyOutlineRegular:we,IconFlatListOutlineRegular:$e,IconNowrapFillRegular:Ie,IconRightUpOutlineRegular:Ae,IconSearchOutlineRegular:Be,IconWrapFillRegular:Te}=ue("@deepseek-ai/dsh-client-ui-primitives"),e=p.createElement,Oe=600,We=25,be=400,xe=400,De=16e4,Ee=/^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@(.*)$/,te={filesCount:"{n} files",fileSingle:"1 file",filesButton:"Files ({n})",viewMode:"Diff layout",unified:"Unified",split:"Split",wrapLines:"Wrap lines",unwrapLines:"No wrap",collapseAll:"Collapse all",expandAll:"Expand all",copyPatch:"Copy raw patch",copyFragment:"Copy loaded fragment",fullScope:"Full patch",partialScope:"Partial patch",continueLoad:"Load more",openSource:"Open full source",sourceNote:"Preview incomplete. Check the original changes for the full patch.",manualCopy:"Copy failed. Select and copy manually.",copied:"Copied",copyPath:"Copy file path",openFile:"Open file",filterPlaceholder:"Filter files by path...",clearFilter:"Clear filter",noMatches:'No files match "{q}".',emptyPatch:"Empty patch.",rawFallbackNote:"No unified diff hunks detected; showing raw patch content.",partialLoadNote:"Showing loaded portion of a large file. Scroll down or click Load more below for remaining content.",binaryFile:"Binary file changed",renamedNoDiff:"File renamed without content changes.",copiedNoDiff:"File copied without content changes.",addedEmpty:"Empty file created.",deletedEmpty:"Empty file deleted.",modeOnly:"File mode changed ({mode}).",noHunks:"No text hunks in this file.",largeCollapsed:"Large diff ({n} lines)",expandFile:"Expand diff",collapseFile:"Collapse diff",showingLines:"Showing {shown} of {total} lines",showMoreLines:"Show +{n} lines",showAllLines:"Show all",patchHeader:"Patch header",statusAdded:"Added",statusModified:"Modified",statusDeleted:"Deleted",statusRenamed:"Renamed",statusCopied:"Copied",statusBinary:"Binary",similarity:"{n}% similar"},He={en:te,zh:{filesCount:"{n} 个文件",fileSingle:"1 个文件",filesButton:"文件列表 ({n})",viewMode:"对比视图",unified:"行内",split:"并排",wrapLines:"自动换行",unwrapLines:"单行滚动",collapseAll:"全部折叠",expandAll:"全部展开",copyPatch:"复制原始补丁",copyFragment:"复制已加载片段",fullScope:"完整补丁",partialScope:"部分补丁",continueLoad:"加载更多",openSource:"前往完整来源",sourceNote:"预览不完整，请到原始变更查看完整补丁。",manualCopy:"复制失败，请手动复制所选内容。",copied:"已复制",copyPath:"复制文件路径",openFile:"打开文件",filterPlaceholder:"按路径筛选文件...",clearFilter:"清除筛选",noMatches:"没有匹配「{q}」的文件。",emptyPatch:"补丁内容为空。",rawFallbackNote:"未识别到标准 Unified Diff 变更块，以下显示原始内容。",partialLoadNote:"当前仅加载大文件的部分内容，向下滚动或点击下方“加载更多”继续读取。",binaryFile:"二进制文件已变更",renamedNoDiff:"文件已重命名，内容无变更。",copiedNoDiff:"文件已复制，内容无变更。",addedEmpty:"新建空文件。",deletedEmpty:"删除空文件。",modeOnly:"文件权限已变更（{mode}）。",noHunks:"该文件没有文本变更块。",largeCollapsed:"大改动（{n} 行）",expandFile:"展开差异",collapseFile:"折叠差异",showingLines:"已显示 {shown} / {total} 行",showMoreLines:"再显示 {n} 行",showAllLines:"显示全部",patchHeader:"补丁头信息",statusAdded:"新增",statusModified:"修改",statusDeleted:"删除",statusRenamed:"重命名",statusCopied:"复制",statusBinary:"二进制",similarity:"相似度 {n}%"}};function _e(t){const s=typeof t=="string"&&t.toLowerCase().startsWith("zh")?"zh":"en",i=He[s]??te;return(d,c)=>{let a=i[d]??te[d]??d;if(c&&typeof c=="object")for(const[n,l]of Object.entries(c))a=a.replaceAll(`{${n}}`,String(l));return a}}function je(t){const s=[];for(let i=0;i<t.length;i+=1){const d=t[i];if(d==="\\"&&i+1<t.length){const a=t[i+1];if(a>="0"&&a<="7"&&i+3<t.length&&/^[0-7]{3}$/.test(t.slice(i+1,i+4))){s.push(parseInt(t.slice(i+1,i+4),8)),i+=3;continue}const n={n:10,r:13,t:9,b:8,f:12,v:11,'"':34,"\\":92};if(Object.hasOwn(n,a)){s.push(n[a]),i+=1;continue}}const c=new TextEncoder().encode(d);for(let a=0;a<c.length;a+=1)s.push(c[a])}try{return new TextDecoder("utf-8").decode(new Uint8Array(s))}catch{return t}}function Ue(t){const s=String(t??"").trim();return s.length>=2&&s.startsWith('"')&&s.endsWith('"')?je(s.slice(1,-1)):s}function Ge(t){const s=String(t??"").trim();if(s.startsWith('"')){let d=!1;for(let c=1;c<s.length;c+=1){const a=s[c];if(d){d=!1;continue}if(a==="\\"){d=!0;continue}if(a==='"')return s.slice(0,c+1)}return s}const i=s.indexOf("	");return i>=0?s.slice(0,i).trim():s}function k(t,s){const i=Ge(t);if(!i||i==="/dev/null")return"";const d=Ue(i);return!d||d==="/dev/null"?"":s&&d.startsWith(s)?d.slice(s.length):d}function qe(t){const s=t.trim();if(!s)return{oldPath:"",newPath:""};const i=[];let d=0;for(;d<s.length&&i.length<2;){for(;d<s.length&&s[d]===" ";)d+=1;if(d>=s.length)break;if(s[d]==='"'){let l=d+1,g=!1;for(;l<s.length;){const r=s[l];if(g){g=!1,l+=1;continue}if(r==="\\"){g=!0,l+=1;continue}if(r==='"'){l+=1;break}l+=1}i.push(s.slice(d,l)),d=l}else break}if(i.length===2)return{oldPath:k(i[0],"a/"),newPath:k(i[1],"b/")};if(i.length===1){const l=s.slice(d).trim();return{oldPath:k(i[0],"a/"),newPath:k(l,"b/")}}const c=[];let a=0;for(;;){const l=s.indexOf(" b/",a);if(l<0)break;c.push(l),a=l+1}for(const l of c){const g=k(s.slice(0,l),"a/"),r=k(s.slice(l+1),"b/");if(g&&g===r)return{oldPath:g,newPath:r}}if(c.length>0){const l=c[c.length-1];return{oldPath:k(s.slice(0,l),"a/"),newPath:k(s.slice(l+1),"b/")}}const n=s.indexOf(" ");return n>0?{oldPath:k(s.slice(0,n),"a/"),newPath:k(s.slice(n+1),"b/")}:{oldPath:k(s,"a/"),newPath:""}}function Ve(t){if(!t)return null;const s=t.split(`
`);let i="",d="",c="";for(let a=0;a<Math.min(s.length,24);a+=1){const n=s[a];if(!i&&n.startsWith("From: "))i=n.slice(6).trim();else if(!d&&n.startsWith("Date: "))d=n.slice(6).trim();else if(!c&&n.startsWith("Subject: "))for(c=n.slice(9).trim();a+1<s.length&&/^[ \t]+/.test(s[a+1]);)a+=1,c+=` ${s[a].trim()}`}return!i&&!d&&!c?null:{from:i,date:d,subject:c}}function X(t){return{key:"",path:t.path||"",oldPath:t.oldPath||"",newPath:t.newPath||"",status:t.status||"modified",isBinary:!!t.isBinary,similarity:null,oldMode:"",newMode:"",modeChange:"",additions:0,deletions:0,lineCount:0,hunks:[]}}function ae(t){const s=typeof t=="string"?t.replace(/\r\n/g,`
`):"";if(!s)return{files:[],fileCount:0,totalAdditions:0,totalDeletions:0,binaryCount:0,preamble:"",preambleMeta:null,isRawFallback:!1};const i=s.split(`
`);i.length>0&&i[i.length-1]===""&&i.pop();const d=[],c=[];let a=null,n=null,l=0,g=0,r=0,m=0,M=!1;const P=()=>{a&&(!a.newPath&&!a.oldPath?a.path=a.path||"patch":a.path=a.newPath||a.oldPath,a.oldMode&&a.newMode&&a.oldMode!==a.newMode&&(a.modeChange=`${a.oldMode} -> ${a.newMode}`),a.isBinary&&a.status==="modified"&&(a.status="binary"),a.key=`${d.length}:${a.path}`,d.push(a),a=null,n=null,M=!1)};for(let C=0;C<i.length;C+=1){const u=i[C],f=!n||r<=0&&m<=0;if(u.startsWith("diff --git ")){P();const{oldPath:b,newPath:x}=qe(u.slice(11));a=X({oldPath:b,newPath:x,path:x||b});continue}if(f&&u.startsWith("diff -")){const b=i[C+1]??"",x=i[C+2]??"";if(b.startsWith("--- ")&&x.startsWith("+++ ")){P(),a=X({});continue}}if(f&&u.startsWith("--- ")&&(i[C+1]??"").startsWith("+++ ")){const b=i[C+1],x=k(u.slice(4),"a/"),S=k(b.slice(4),"b/");!a||a.hunks.length>0||M?(P(),a=X({oldPath:x,newPath:S,path:S||x})):(x&&(a.oldPath=x),S&&(a.newPath=S),!x&&S?(a.oldPath="",a.status==="modified"&&(a.status="added")):x&&!S&&(a.newPath="",a.status==="modified"&&(a.status="deleted"))),!x&&S&&a.status==="modified"&&(a.status="added"),x&&!S&&a.status==="modified"&&(a.status="deleted"),C+=1;continue}if(f&&n&&u==="-- "){n=null;continue}const h=Ee.exec(u);if(h&&(f||!n)){a||(a=X({path:"patch",oldPath:"patch",newPath:"patch"})),M=!1;const b=parseInt(h[1],10),x=h[2]!==void 0?parseInt(h[2],10):1,S=parseInt(h[3],10),D=h[4]!==void 0?parseInt(h[4],10):1,_=(h[5]??"").trim();l=b,g=S,r=x,m=D,n={header:u,oldStart:b,oldCount:x,newStart:S,newCount:D,heading:_,lines:[]},a.hunks.push(n);continue}if(!a){c.push(u);continue}if(!M){if(n&&(r>0||m>0||u.startsWith("\\"))){if(u.startsWith("\\")){n.lines.push({kind:"meta",oldLine:null,newLine:null,text:u}),a.lineCount+=1;continue}const b=u[0];if(b==="+"&&m>0){n.lines.push({kind:"add",oldLine:null,newLine:g,text:u.slice(1)}),g+=1,m-=1,a.additions+=1,a.lineCount+=1;continue}if(b==="-"&&r>0){n.lines.push({kind:"del",oldLine:l,newLine:null,text:u.slice(1)}),l+=1,r-=1,a.deletions+=1,a.lineCount+=1;continue}if((b===" "||u==="")&&(r>0||m>0)){n.lines.push({kind:"context",oldLine:r>0?l:null,newLine:m>0?g:null,text:b===" "?u.slice(1):""}),r>0&&(l+=1,r-=1),m>0&&(g+=1,m-=1),a.lineCount+=1;continue}}if(!n){if(u.startsWith("new file mode ")){a.status="added",a.newMode=u.slice(14).trim();continue}if(u.startsWith("deleted file mode ")){a.status="deleted",a.oldMode=u.slice(18).trim();continue}if(u.startsWith("old mode ")){a.oldMode=u.slice(9).trim();continue}if(u.startsWith("new mode ")){a.newMode=u.slice(9).trim();continue}if(u.startsWith("rename from ")){a.status="renamed",a.oldPath=k(u.slice(12),"");continue}if(u.startsWith("rename to ")){a.status="renamed",a.newPath=k(u.slice(10),"");continue}if(u.startsWith("copy from ")){a.status="copied",a.oldPath=k(u.slice(10),"");continue}if(u.startsWith("copy to ")){a.status="copied",a.newPath=k(u.slice(8),"");continue}const b=/^similarity index (\d+)%/.exec(u);if(b){a.similarity=parseInt(b[1],10);continue}if(u.startsWith("Binary files ")||u==="GIT binary patch"){a.isBinary=!0,u==="GIT binary patch"&&(M=!0);continue}}}}P();let z=0,v=0,F=0;for(const C of d)z+=C.additions,v+=C.deletions,C.isBinary&&(F+=1);const I=d.length>0?c.join(`
`).trim():"";return{files:d,fileCount:d.length,totalAdditions:z,totalDeletions:v,binaryCount:F,preamble:I,preambleMeta:Ve(I),isRawFallback:d.length===0&&s.trim().length>0}}function Xe(t){const s=ae(t);return{fileCount:s.fileCount,additions:s.totalAdditions,deletions:s.totalDeletions,binaryCount:s.binaryCount,files:s.files.map(i=>({path:i.path,oldPath:i.oldPath,newPath:i.newPath,status:i.status,additions:i.additions,deletions:i.deletions,isBinary:i.isBinary}))}}function se(t){const s=[];let i=[],d=[];const c=()=>{const a=Math.max(i.length,d.length);for(let n=0;n<a;n+=1)s.push({left:i[n]??null,right:d[n]??null,meta:null});i=[],d=[]};for(let a=0;a<t.length;a+=1){const n=t[a];n.kind==="del"?i.push({kind:"del",no:n.oldLine,text:n.text,lineIdx:a}):n.kind==="add"?d.push({kind:"add",no:n.newLine,text:n.text,lineIdx:a}):n.kind==="meta"?(c(),s.push({left:null,right:null,meta:n.text})):(c(),s.push({left:{kind:"context",no:n.oldLine,text:n.text,lineIdx:a},right:{kind:"context",no:n.newLine,text:n.text,lineIdx:a},meta:null}))}return c(),s}function ve(t){const s=String(t??""),i=s.lastIndexOf("/");return i<0?{dir:"",base:s}:{dir:s.slice(0,i+1),base:s.slice(i+1)}}function ye(t,s){return t.isBinary?{code:"BIN",attr:"binary",title:s("statusBinary")}:t.status==="added"?{code:"A",attr:"added",title:s("statusAdded")}:t.status==="deleted"?{code:"D",attr:"deleted",title:s("statusDeleted")}:t.status==="renamed"?{code:"R",attr:"renamed",title:s("statusRenamed")}:t.status==="copied"?{code:"C",attr:"copied",title:s("statusCopied")}:{code:"M",attr:"modified",title:s("statusModified")}}function ke(t,s,i){const d=[];let c=0;for(let l=0;l<t.length;l+=1){const g=t[l];if(!(g.kind==="meta"||!(s==="old"?g.kind!=="add":g.kind!=="del"))){if(c+=g.text.length+1,c>De)return null;d.push({idx:l,text:g.text})}}if(d.length===0)return new Map;const a=i(d.map(l=>l.text).join(`
`));if(!Array.isArray(a))return null;const n=new Map;for(let l=0;l<d.length;l+=1)n.set(d[l].idx,a[l]??[]);return n}function Je(t,s){return typeof s!="function"?null:t.map(i=>({old:ke(i.lines,"old",s),new:ke(i.lines,"new",s)}))}function J({text:t,spans:s}){return!Array.isArray(s)||s.length===0?e("span",{className:"dsh-pp-code"},t):e("span",{className:"dsh-pp-code","data-diff-code":""},s.map((i,d)=>e("span",{key:d,style:i.style},i.text)))}function ne({hunk:t}){const s=`@@ -${t.oldStart},${t.oldCount} +${t.newStart},${t.newCount} @@`;return e("div",{className:"dsh-pp-hunk-head","data-diff-hunk-header":""},e("span",{className:"dsh-pp-hunk-range"},s),t.heading?e("span",{className:"dsh-pp-hunk-ctx"},t.heading):null)}function Ke({hunks:t,highlights:s}){const i=p.useMemo(()=>t.map((n,l)=>({hunk:n,rows:se(n.lines),hIdx:l})),[t]),d=p.useRef({left:null,right:null}),c=p.useRef({left:0,right:0}),a=p.useCallback(n=>l=>{const g=n==="left"?"right":"left",r=d.current[g];if(!r)return;const m=l.currentTarget.scrollLeft;c.current[n]!==m&&(c.current[n]=m,r.scrollLeft=m,c.current[g]=r.scrollLeft)},[]);return e("div",{className:"dsh-pp-split-cols"},["left","right"].map(n=>e("div",{key:n,className:"dsh-pp-split-col","data-diff-side":n,ref:l=>{d.current[n]=l},onScroll:a(n)},i.map(({hunk:l,rows:g,hIdx:r})=>{const m=s?s[r]:null,M=n==="left"?m?.old:m?.new;return e("div",{key:r,className:"dsh-pp-hunk"},e(ne,{hunk:l}),g.map((P,z)=>{if(P.meta!==null)return e("div",{key:z,className:"dsh-pp-side-line dsh-pp-meta"},e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-code"},n==="left"?P.meta:""));const v=P[n],F=v?v.kind==="add"?"dsh-pp-add":v.kind==="del"?"dsh-pp-del":"dsh-pp-ctx":"dsh-pp-empty-cell",I=v&&M?M.get(v.lineIdx):void 0;return e("div",{key:z,className:`dsh-pp-side-line ${F}`},e("span",{className:"dsh-pp-num"},v&&v.no!==null?String(v.no):""),e(J,{text:v?v.text:"",spans:I}))}))}))))}function Qe({hunks:t,highlights:s}){const i=p.useMemo(()=>t.map((d,c)=>({hunk:d,rows:se(d.lines),hIdx:c})),[t]);return e("div",{className:"dsh-pp-split-wrap"},i.map(({hunk:d,rows:c,hIdx:a})=>{const n=s?s[a]:null;return e("div",{key:a,className:"dsh-pp-hunk"},e(ne,{hunk:d}),c.map((l,g)=>{if(l.meta!==null)return e("div",{key:g,className:"dsh-pp-meta-row"},e("span",{className:"dsh-pp-code"},l.meta));const r=l.left?l.left.kind==="del"?"dsh-pp-del":"dsh-pp-ctx":"dsh-pp-empty-cell",m=l.right?l.right.kind==="add"?"dsh-pp-add":"dsh-pp-ctx":"dsh-pp-empty-cell",M=l.left&&n?.old?n.old.get(l.left.lineIdx):void 0,P=l.right&&n?.new?n.new.get(l.right.lineIdx):void 0;return e("div",{key:g,className:"dsh-pp-split-row"},e("span",{className:`dsh-pp-cell ${r}`},e("span",{className:"dsh-pp-num"},l.left&&l.left.no!==null?String(l.left.no):""),e(J,{text:l.left?l.left.text:"",spans:M})),e("span",{className:`dsh-pp-cell ${m}`},e("span",{className:"dsh-pp-num"},l.right&&l.right.no!==null?String(l.right.no):""),e(J,{text:l.right?l.right.text:"",spans:P})))}))}))}function Ye({hunks:t,highlights:s,wrap:i}){return e("div",{className:`dsh-pp-unified${i?" is-wrap":""}`},t.map((d,c)=>{const a=s?s[c]:null;return e("div",{key:c,className:"dsh-pp-hunk"},e(ne,{hunk:d}),d.lines.map((n,l)=>{if(n.kind==="meta")return e("div",{key:l,className:"dsh-pp-line dsh-pp-meta"},e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-sign"},""),e("span",{className:"dsh-pp-code"},n.text));const g=n.kind==="add"?"dsh-pp-add":n.kind==="del"?"dsh-pp-del":"dsh-pp-ctx",r=n.kind==="add"?"+":n.kind==="del"?"-":" ",m=n.kind==="add"?a?.new?.get(l):a?.old?.get(l);return e("div",{key:l,className:`dsh-pp-line ${g}`,"data-diff-line":n.kind},e("span",{className:"dsh-pp-num"},n.oldLine!==null?String(n.oldLine):""),e("span",{className:"dsh-pp-num"},n.newLine!==null?String(n.newLine):""),e("span",{className:"dsh-pp-sign"},r),e(J,{text:n.text,spans:m}))}))}))}function Ce({text:t,t:s}){const i=p.useCallback(d=>{d&&(d.focus(),d.select())},[]);return e("label",{className:"dsh-pp-manual"},e("span",{role:"alert"},s("manualCopy")),e("textarea",{ref:i,value:t,readOnly:!0,rows:2,onClick:d=>d.currentTarget.select()}))}function Ze({file:t,mode:s,wrap:i,collapsed:d,autoCollapsedLarge:c,isActive:a,onToggle:n,onOpenFile:l,registerRef:g,t:r}){const m=t.newPath||t.oldPath||t.path,M=p.useMemo(()=>Fe(m),[m]),P=Re(d||t.isBinary?void 0:M),[z,v]=p.useState(be),[F,I]=p.useState(!1),[C,u]=p.useState(null),f=p.useRef(null);p.useEffect(()=>()=>{f.current!==null&&clearTimeout(f.current)},[]);const h=p.useMemo(()=>{if(d||t.isBinary||t.hunks.length===0)return{hunks:[],shown:0,total:t.lineCount,truncated:!1};let y=z;const B=[];let T=0;for(const O of t.hunks){if(y<=0)break;O.lines.length<=y?(B.push(O),T+=O.lines.length,y-=O.lines.length):(B.push({...O,lines:O.lines.slice(0,y)}),T+=y,y=0)}return{hunks:B,shown:T,total:t.lineCount,truncated:T<t.lineCount}},[d,t.isBinary,t.hunks,t.lineCount,z]),b=p.useMemo(()=>h.hunks.length>0?Je(h.hunks,P):null,[h.hunks,P]),x=p.useCallback(y=>{y.stopPropagation(),I(!1),u(null),Promise.resolve().then(()=>me(m)).then(B=>{if(B===!1)return u(m);I(!0),f.current!==null&&clearTimeout(f.current),f.current=setTimeout(()=>{f.current=null,I(!1)},1600)}).catch(()=>u(m))},[m]),S=p.useCallback(y=>{if(y.stopPropagation(),typeof l=="function"){const B=t.hunks[0]?.newStart??1;l(m,B)}},[l,m,t.hunks]),D=p.useCallback(()=>{v(y=>y+xe)},[]),_=p.useCallback(()=>{v(Math.max(t.lineCount,be))},[t.lineCount]),U=ye(t,r),G=ve(m),A=(t.status==="renamed"||t.status==="copied")&&t.oldPath&&t.newPath&&t.oldPath!==t.newPath;let L="";return t.isBinary?L=r("binaryFile"):t.hunks.length===0&&(t.status==="renamed"?L=r("renamedNoDiff"):t.status==="copied"?L=r("copiedNoDiff"):t.status==="added"?L=r("addedEmpty"):t.status==="deleted"?L=r("deletedEmpty"):t.modeChange?L=r("modeOnly",{mode:t.modeChange}):L=r("noHunks")),e("section",{className:`dsh-pp-file${a?" is-active":""}`,"data-patch-file":m,ref:y=>g(t.key,y)},e("div",{className:"dsh-pp-file-head"},e("button",{type:"button",className:"dsh-pp-file-toggle","aria-expanded":!d,"aria-label":`${r(d?"expandFile":"collapseFile")}: ${m}`,onClick:()=>n(t.key)},e("span",{className:"dsh-pp-chev","aria-hidden":"true"},e(d?ee:Z,{size:14})),e(fe,{path:m,size:16,className:"dsh-pp-file-icon"}),e("span",{className:"dsh-pp-path",title:A?`${t.oldPath} -> ${t.newPath}`:m},A?e(p.Fragment,null,e("span",{className:"dsh-pp-path-dir"},`${t.oldPath} → `),e("span",{className:"dsh-pp-path-base"},t.newPath)):e(p.Fragment,null,G.dir?e("span",{className:"dsh-pp-path-dir"},G.dir):null,e("span",{className:"dsh-pp-path-base"},G.base))),e("span",{className:"dsh-pp-badge","data-status":U.attr,title:U.title},U.code),t.similarity!==null?e("span",{className:"dsh-pp-sim"},r("similarity",{n:t.similarity})):null,d&&c?e("span",{className:"dsh-pp-large-pill"},r("largeCollapsed",{n:t.lineCount})):null),e("div",{className:"dsh-pp-file-right"},!t.isBinary&&(t.additions>0||t.deletions>0)?e("span",{className:"dsh-pp-stats"},t.additions>0?e("span",{className:"dsh-pp-stat-add"},`+${t.additions}`):null,t.deletions>0?e("span",{className:"dsh-pp-stat-del"},`-${t.deletions}`):null):null,typeof l=="function"?e(H,{label:r("openFile"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":r("openFile"),icon:e(Ae,{size:14}),onClick:S})):null,e(H,{label:r(F?"copied":"copyPath"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":r(F?"copied":"copyPath"),icon:e(F?ge:we,{size:14}),onClick:x})))),C===m?e(Ce,{text:m,t:r}):null,d?null:e("div",{className:"dsh-pp-file-body","data-review-view":s,"data-review-wrap":i?"":void 0},L?e("p",{className:"dsh-pp-file-note"},L):s==="split"?i?e(Qe,{hunks:h.hunks,highlights:b}):e(Ke,{hunks:h.hunks,highlights:b}):e(Ye,{hunks:h.hunks,highlights:b,wrap:i}),h.truncated?e("div",{className:"dsh-pp-more-bar"},e("span",{className:"dsh-pp-more-info"},r("showingLines",{shown:h.shown,total:h.total})),e("div",{className:"dsh-pp-more-actions"},e(R,{variant:"outline",size:"sm",onClick:D},r("showMoreLines",{n:Math.min(xe,h.total-h.shown)})),e(R,{variant:"ghost",size:"sm",onClick:_},r("showAllLines")))):null))}function et({patch:t="",title:s="",subtitle:i="",defaultMode:d="unified",wrap:c,defaultWrap:a=!1,embedded:n=!1,eof:l=!0,paged:g=!1,onLoadMore:r,onOpenFullSource:m,fullSourceHint:M,emptyMessage:P="",locale:z="en",headerActions:v=null,onFileSelect:F=null,onOpenFile:I=null,className:C=""}){const u=p.useId(),f=p.useMemo(()=>_e(z),[z]),h=p.useMemo(()=>ae(t),[t]),[b,x]=p.useState(d==="split"?"split":"unified"),[S,D]=p.useState(!1),_=p.useRef(null),[U,G]=p.useState(!!a),[A,L]=p.useState(""),[y,B]=p.useState(!1),[T,O]=p.useState(!1),[tt,ie]=p.useState(null),[at,le]=p.useState(null),Ne=tt===t,st=/^# Partial snapshot: \d+\/\d+/.test(t),K=l===!1||st,de=f(Ne?"copied":K?"copyFragment":"copyPatch"),oe=l===!1&&(g||typeof r=="function"),[Pe,nt]=p.useState(""),[re,pe]=p.useState(()=>new Map),ce=p.useRef(new Map),j=p.useRef(null);p.useEffect(()=>()=>{j.current!==null&&clearTimeout(j.current)},[]),p.useEffect(()=>{const o=_.current;if(!o||typeof ResizeObserver!="function")return;const w=$=>{$>0&&D($<=460)};w(o.clientWidth);const N=new ResizeObserver($=>{w($[0]?.contentRect?.width??o.clientWidth)});return N.observe(o),()=>N.disconnect()},[]);const Se=typeof c=="boolean",E=Se?c:U,q=p.useMemo(()=>{const o=new Set;if(h.files.length>=2)for(let w=0;w<h.files.length;w+=1){const N=h.files[w];(w>=We||N.lineCount>Oe)&&o.add(N.key)}return o},[h.files]),he=p.useCallback(o=>re.has(o)?re.get(o):q.has(o),[re,q]),W=p.useMemo(()=>{const o=A.trim().toLowerCase();return o?h.files.filter(w=>w.path.toLowerCase().includes(o)||w.oldPath.toLowerCase().includes(o)||w.newPath.toLowerCase().includes(o)):h.files},[h.files,A]),V=p.useMemo(()=>W.some(o=>!he(o.key)),[W,he]),Q=`${u}-panel`,it=p.useMemo(()=>[{value:"unified",label:f("unified"),id:`${u}-unified`,panelId:Q},{value:"split",label:f("split"),id:`${u}-split`,panelId:Q}],[f,u,Q]),lt=p.useCallback((o,w)=>{w?ce.current.set(o,w):ce.current.delete(o)},[]),dt=p.useCallback(o=>{pe(w=>{const N=new Map(w),$=w.has(o)?w.get(o):q.has(o);return N.set(o,!$),N})},[q]),ot=p.useCallback(()=>{const o=V;pe(w=>{const N=new Map(w);for(const $ of W)N.set($.key,o);return N})},[V,W]),rt=p.useCallback(o=>{nt(o.key),pe(N=>{const $=new Map(N);return $.set(o.key,!1),$}),B(!1),typeof F=="function"&&F(o.path,o);const w=ce.current.get(o.key);w&&typeof w.scrollIntoView=="function"&&w.scrollIntoView({behavior:"auto",block:"start"})},[F]),pt=p.useCallback(()=>{ie(null),le(null),Promise.resolve().then(()=>me(t)).then(o=>{if(o===!1)return le(t);ie(t),j.current!==null&&clearTimeout(j.current),j.current=setTimeout(()=>{j.current=null,ie(null)},1600)}).catch(()=>le(t))},[t]),ct=p.useCallback(o=>{o.nativeEvent?.isComposing||o.isComposing||o.keyCode===229||o.key==="Escape"&&A&&(o.preventDefault(),o.stopPropagation(),L(""))},[A]),Y=typeof t=="string"&&t.length>0,ht=h.fileCount===1?f("fileSingle"):f("filesCount",{n:h.fileCount}),ut=!!(Y||s||v),ft=S?"unified":b;return e("div",{ref:_,className:`dsh-pp-root${n?" is-embedded":""}${C?` ${C}`:""}`,"data-patch-viewer":""},ut?e("div",{className:"dsh-pp-toolbar"},e("div",{className:"dsh-pp-bar-row"},e("div",{className:"dsh-pp-bar-left"},h.fileCount>1?e(R,{variant:"ghost",size:"sm",className:`dsh-pp-files-btn${y?" is-open":""}`,"aria-expanded":y,icon:e($e,{size:14}),onClick:()=>B(o=>!o)},e("span",null,f("filesButton",{n:h.fileCount}))):null,s?e("span",{className:"dsh-pp-title",title:s},s):null,i?e("span",{className:"dsh-pp-subtitle"},i):null,h.fileCount>0?e("span",{className:"dsh-pp-summary"},h.fileCount===1?e("span",{className:"dsh-pp-summary-files"},ht):null,e("span",{className:"dsh-pp-stat-add"},`+${h.totalAdditions}`),e("span",{className:"dsh-pp-stat-del"},`-${h.totalDeletions}`)):null),e("div",{className:"dsh-pp-bar-right"},h.fileCount>0?e(Le,{items:it,value:b,onChange:x,label:f("viewMode"),size:"sm",className:"dsh-pp-mode-tabs"}):null,!Se&&h.fileCount>0?e(H,{label:f(E?"unwrapLines":"wrapLines"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:`dsh-pp-icon-btn${E?" is-active":""}`,"aria-label":f(E?"unwrapLines":"wrapLines"),"aria-pressed":E,icon:e(E?Te:Ie,{size:14}),onClick:()=>G(o=>!o)})):null,h.fileCount>1?e(H,{label:f(V?"collapseAll":"expandAll"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":f(V?"collapseAll":"expandAll"),icon:e(V?Z:ee,{size:14}),onClick:ot})):null,Y&&K?e("span",{className:"dsh-pp-subtitle"},f("partialScope")):null,Y?e(H,{label:de,side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm","aria-label":de,icon:e(Ne?ge:we,{size:14}),onClick:pt},K?de:null)):null,v)),at===t?e(Ce,{text:t,t:f}):null,K?e("div",{className:"dsh-pp-bar-row dsh-pp-partial-note"},oe?f("partialLoadNote"):M||f("sourceNote"),oe&&typeof r=="function"?e(R,{variant:"outline",size:"sm",onClick:()=>r()},f("continueLoad")):!oe&&typeof m=="function"?e(R,{variant:"outline",size:"sm",onClick:m},f("openSource")):null):null,h.fileCount>=3?e("div",{className:"dsh-pp-filter-row"},e(Me,{className:"dsh-pp-filter-input",icon:e(Be,{size:14}),value:A,onChange:o=>L(o.target.value),onKeyDown:ct,placeholder:f("filterPlaceholder"),"aria-label":f("filterPlaceholder")}),A?e("div",{className:"dsh-pp-filter-meta"},e("span",{className:"dsh-pp-filter-count"},`${W.length}/${h.fileCount}`),e(H,{label:f("clearFilter"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":f("clearFilter"),icon:e(ze,{size:14}),onClick:()=>L("")}))):null):null,y&&h.fileCount>1?e("div",{className:"dsh-pp-file-nav",role:"list"},W.map(o=>{const w=ye(o,f),N=ve(o.path);return e("button",{key:o.key,type:"button",role:"listitem",className:`dsh-pp-nav-item${Pe===o.key?" is-active":""}`,onClick:()=>rt(o)},e(fe,{path:o.path,size:14,className:"dsh-pp-file-icon"}),e("span",{className:"dsh-pp-badge","data-status":w.attr},w.code),e("span",{className:"dsh-pp-nav-path",title:o.path},N.dir?e("span",{className:"dsh-pp-path-dir"},N.dir):null,e("span",{className:"dsh-pp-path-base"},N.base)),!o.isBinary&&(o.additions>0||o.deletions>0)?e("span",{className:"dsh-pp-stats"},o.additions>0?e("span",{className:"dsh-pp-stat-add"},`+${o.additions}`):null,o.deletions>0?e("span",{className:"dsh-pp-stat-del"},`-${o.deletions}`):null):null)})):null):null,e("div",{id:Q,role:"tabpanel",className:"dsh-pp-scroll"},h.preamble?e("div",{className:"dsh-pp-preamble"},e("button",{type:"button",className:"dsh-pp-preamble-toggle","aria-expanded":T,onClick:()=>O(o=>!o)},e(T?Z:ee,{size:14}),e("span",{className:"dsh-pp-preamble-label",title:h.preambleMeta?.subject||f("patchHeader")},h.preambleMeta?.subject||f("patchHeader"))),T?e("pre",{className:"dsh-pp-preamble-body"},h.preamble):null):null,Y?h.isRawFallback?e("div",{className:"dsh-pp-raw-fallback"},e("p",{className:"dsh-pp-banner-note"},f("rawFallbackNote")),e("pre",{className:`dsh-pp-raw-pre${E?" is-wrap":""}`},t)):W.length===0?e("div",{className:"dsh-pp-empty"},f("noMatches",{q:A.trim()})):e("div",{className:"dsh-pp-files"},W.map(o=>e(Ze,{key:o.key,file:o,mode:ft,wrap:E,collapsed:he(o.key),autoCollapsedLarge:q.has(o.key),isActive:Pe===o.key,onToggle:dt,onOpenFile:I,registerRef:lt,t:f}))):e("div",{className:"dsh-pp-empty"},P||f("emptyPatch"))))}return{PatchViewer:et,parseUnifiedDiff:ae,summarizePatch:Xe,buildSplitRows:se}},meta:()=>({stylesheets:{"client.viewer.css":{text:()=>`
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
.dsh-pp-manual {
  display: grid;
  gap: 4px;
  padding: 6px;
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-manual textarea {
  min-width: 0;
  user-select: text;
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
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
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
  .dsh-pp-title {
    max-width: 150px;
  }
  .dsh-pp-sim,
  .dsh-pp-large-pill,
  .dsh-pp-mode-tabs {
    display: none;
  }
  .dsh-pp-line {
    grid-template-columns: 2.8em 2.8em 1.1em minmax(0, 1fr);
  }
  .dsh-pp-side-line {
    grid-template-columns: 2.8em max-content;
  }
  .dsh-pp-cell {
    grid-template-columns: 2.8em minmax(0, 1fr);
  }
  .dsh-pp-split-cols,
  .dsh-pp-split-row {
    grid-template-columns: minmax(0, 1fr);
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
