window.__ModuleLoader__.load({id:"dsh-patch-preview",chunk:"client.viewer.js",factory(he){const c=he("react"),{Button:R,FileTypeIcon:ue,Input:Se,SegmentedTabs:Me,Tooltip:U,languageForPath:Le,useCodeHighlighter:Fe,writeClipboard:fe,IconCheckOutlineRegular:me,IconChevronDownOutlineRegular:Y,IconChevronRightOutlineRegular:Z,IconCloseOutlineRegular:Re,IconCopyOutlineRegular:ge,IconFlatListOutlineRegular:$e,IconNowrapFillRegular:Ie,IconRightUpOutlineRegular:ze,IconSearchOutlineRegular:Ae,IconWrapFillRegular:Be}=he("@deepseek-ai/dsh-client-ui-primitives"),e=c.createElement,Te=600,De=25,we=400,be=400,Oe=16e4,We=/^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@(.*)$/,ee={filesCount:"{n} files",fileSingle:"1 file",filesButton:"Files ({n})",viewMode:"Diff layout",unified:"Unified",split:"Split",wrapLines:"Wrap lines",unwrapLines:"No wrap",collapseAll:"Collapse all",expandAll:"Expand all",copyPatch:"Copy raw patch",copyFragment:"Copy loaded fragment",fullScope:"Full patch",partialScope:"Partial patch",continueLoad:"Load more",openSource:"Open full source",sourceNote:"Preview incomplete. Check the original changes for the full patch.",manualCopy:"Copy failed. Select and copy manually.",copied:"Copied",copyPath:"Copy file path",openFile:"Open file",filterPlaceholder:"Filter files by path...",clearFilter:"Clear filter",noMatches:'No files match "{q}".',emptyPatch:"Empty patch.",rawFallbackNote:"No unified diff hunks detected; showing raw patch content.",partialLoadNote:"Showing loaded portion of a large file. Scroll down or click Load more below for remaining content.",binaryFile:"Binary file changed",renamedNoDiff:"File renamed without content changes.",copiedNoDiff:"File copied without content changes.",addedEmpty:"Empty file created.",deletedEmpty:"Empty file deleted.",modeOnly:"File mode changed ({mode}).",noHunks:"No text hunks in this file.",largeCollapsed:"Large diff ({n} lines)",expandFile:"Expand diff",collapseFile:"Collapse diff",showingLines:"Showing {shown} of {total} lines",showMoreLines:"Show +{n} lines",showAllLines:"Show all",patchHeader:"Patch header",statusAdded:"Added",statusModified:"Modified",statusDeleted:"Deleted",statusRenamed:"Renamed",statusCopied:"Copied",statusBinary:"Binary",similarity:"{n}% similar"},Ee={en:ee,zh:{filesCount:"{n} \u4E2A\u6587\u4EF6",fileSingle:"1 \u4E2A\u6587\u4EF6",filesButton:"\u6587\u4EF6\u5217\u8868 ({n})",viewMode:"\u5BF9\u6BD4\u89C6\u56FE",unified:"\u884C\u5185",split:"\u5E76\u6392",wrapLines:"\u81EA\u52A8\u6362\u884C",unwrapLines:"\u5355\u884C\u6EDA\u52A8",collapseAll:"\u5168\u90E8\u6298\u53E0",expandAll:"\u5168\u90E8\u5C55\u5F00",copyPatch:"\u590D\u5236\u539F\u59CB\u8865\u4E01",copyFragment:"\u590D\u5236\u5DF2\u52A0\u8F7D\u7247\u6BB5",fullScope:"\u5B8C\u6574\u8865\u4E01",partialScope:"\u90E8\u5206\u8865\u4E01",continueLoad:"\u52A0\u8F7D\u66F4\u591A",openSource:"\u524D\u5F80\u5B8C\u6574\u6765\u6E90",sourceNote:"\u9884\u89C8\u4E0D\u5B8C\u6574\uFF0C\u8BF7\u5230\u539F\u59CB\u53D8\u66F4\u67E5\u770B\u5B8C\u6574\u8865\u4E01\u3002",manualCopy:"\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u590D\u5236\u6240\u9009\u5185\u5BB9\u3002",copied:"\u5DF2\u590D\u5236",copyPath:"\u590D\u5236\u6587\u4EF6\u8DEF\u5F84",openFile:"\u6253\u5F00\u6587\u4EF6",filterPlaceholder:"\u6309\u8DEF\u5F84\u7B5B\u9009\u6587\u4EF6...",clearFilter:"\u6E05\u9664\u7B5B\u9009",noMatches:"\u6CA1\u6709\u5339\u914D\u300C{q}\u300D\u7684\u6587\u4EF6\u3002",emptyPatch:"\u8865\u4E01\u5185\u5BB9\u4E3A\u7A7A\u3002",rawFallbackNote:"\u672A\u8BC6\u522B\u5230\u6807\u51C6 Unified Diff \u53D8\u66F4\u5757\uFF0C\u4EE5\u4E0B\u663E\u793A\u539F\u59CB\u5185\u5BB9\u3002",partialLoadNote:"\u5F53\u524D\u4EC5\u52A0\u8F7D\u5927\u6587\u4EF6\u7684\u90E8\u5206\u5185\u5BB9\uFF0C\u5411\u4E0B\u6EDA\u52A8\u6216\u70B9\u51FB\u4E0B\u65B9\u201C\u52A0\u8F7D\u66F4\u591A\u201D\u7EE7\u7EED\u8BFB\u53D6\u3002",binaryFile:"\u4E8C\u8FDB\u5236\u6587\u4EF6\u5DF2\u53D8\u66F4",renamedNoDiff:"\u6587\u4EF6\u5DF2\u91CD\u547D\u540D\uFF0C\u5185\u5BB9\u65E0\u53D8\u66F4\u3002",copiedNoDiff:"\u6587\u4EF6\u5DF2\u590D\u5236\uFF0C\u5185\u5BB9\u65E0\u53D8\u66F4\u3002",addedEmpty:"\u65B0\u5EFA\u7A7A\u6587\u4EF6\u3002",deletedEmpty:"\u5220\u9664\u7A7A\u6587\u4EF6\u3002",modeOnly:"\u6587\u4EF6\u6743\u9650\u5DF2\u53D8\u66F4\uFF08{mode}\uFF09\u3002",noHunks:"\u8BE5\u6587\u4EF6\u6CA1\u6709\u6587\u672C\u53D8\u66F4\u5757\u3002",largeCollapsed:"\u5927\u6539\u52A8\uFF08{n} \u884C\uFF09",expandFile:"\u5C55\u5F00\u5DEE\u5F02",collapseFile:"\u6298\u53E0\u5DEE\u5F02",showingLines:"\u5DF2\u663E\u793A {shown} / {total} \u884C",showMoreLines:"\u518D\u663E\u793A {n} \u884C",showAllLines:"\u663E\u793A\u5168\u90E8",patchHeader:"\u8865\u4E01\u5934\u4FE1\u606F",statusAdded:"\u65B0\u589E",statusModified:"\u4FEE\u6539",statusDeleted:"\u5220\u9664",statusRenamed:"\u91CD\u547D\u540D",statusCopied:"\u590D\u5236",statusBinary:"\u4E8C\u8FDB\u5236",similarity:"\u76F8\u4F3C\u5EA6 {n}%"}};function He(t){const s=typeof t=="string"&&t.toLowerCase().startsWith("zh")?"zh":"en",i=Ee[s]??ee;return(d,p)=>{let a=i[d]??ee[d]??d;if(p&&typeof p=="object")for(const[n,l]of Object.entries(p))a=a.replaceAll(`{${n}}`,String(l));return a}}function _e(t){const s=[];for(let i=0;i<t.length;i+=1){const d=t[i];if(d==="\\"&&i+1<t.length){const a=t[i+1];if(a>="0"&&a<="7"&&i+3<t.length&&/^[0-7]{3}$/.test(t.slice(i+1,i+4))){s.push(parseInt(t.slice(i+1,i+4),8)),i+=3;continue}const n={n:10,r:13,t:9,b:8,f:12,v:11,'"':34,"\\":92};if(Object.hasOwn(n,a)){s.push(n[a]),i+=1;continue}}const p=new TextEncoder().encode(d);for(let a=0;a<p.length;a+=1)s.push(p[a])}try{return new TextDecoder("utf-8").decode(new Uint8Array(s))}catch{return t}}function je(t){const s=String(t??"").trim();return s.length>=2&&s.startsWith('"')&&s.endsWith('"')?_e(s.slice(1,-1)):s}function Ue(t){const s=String(t??"").trim();if(s.startsWith('"')){let d=!1;for(let p=1;p<s.length;p+=1){const a=s[p];if(d){d=!1;continue}if(a==="\\"){d=!0;continue}if(a==='"')return s.slice(0,p+1)}return s}const i=s.indexOf("	");return i>=0?s.slice(0,i).trim():s}function y(t,s){const i=Ue(t);if(!i||i==="/dev/null")return"";const d=je(i);return!d||d==="/dev/null"?"":s&&d.startsWith(s)?d.slice(s.length):d}function Ge(t){const s=t.trim();if(!s)return{oldPath:"",newPath:""};const i=[];let d=0;for(;d<s.length&&i.length<2;){for(;d<s.length&&s[d]===" ";)d+=1;if(d>=s.length)break;if(s[d]==='"'){let l=d+1,g=!1;for(;l<s.length;){const r=s[l];if(g){g=!1,l+=1;continue}if(r==="\\"){g=!0,l+=1;continue}if(r==='"'){l+=1;break}l+=1}i.push(s.slice(d,l)),d=l}else break}if(i.length===2)return{oldPath:y(i[0],"a/"),newPath:y(i[1],"b/")};if(i.length===1){const l=s.slice(d).trim();return{oldPath:y(i[0],"a/"),newPath:y(l,"b/")}}const p=[];let a=0;for(;;){const l=s.indexOf(" b/",a);if(l<0)break;p.push(l),a=l+1}for(const l of p){const g=y(s.slice(0,l),"a/"),r=y(s.slice(l+1),"b/");if(g&&g===r)return{oldPath:g,newPath:r}}if(p.length>0){const l=p[p.length-1];return{oldPath:y(s.slice(0,l),"a/"),newPath:y(s.slice(l+1),"b/")}}const n=s.indexOf(" ");return n>0?{oldPath:y(s.slice(0,n),"a/"),newPath:y(s.slice(n+1),"b/")}:{oldPath:y(s,"a/"),newPath:""}}function qe(t){if(!t)return null;const s=t.split(`
`);let i="",d="",p="";for(let a=0;a<Math.min(s.length,24);a+=1){const n=s[a];if(!i&&n.startsWith("From: "))i=n.slice(6).trim();else if(!d&&n.startsWith("Date: "))d=n.slice(6).trim();else if(!p&&n.startsWith("Subject: "))for(p=n.slice(9).trim();a+1<s.length&&/^[ \t]+/.test(s[a+1]);)a+=1,p+=` ${s[a].trim()}`}return!i&&!d&&!p?null:{from:i,date:d,subject:p}}function X(t){return{key:"",path:t.path||"",oldPath:t.oldPath||"",newPath:t.newPath||"",status:t.status||"modified",isBinary:!!t.isBinary,similarity:null,oldMode:"",newMode:"",modeChange:"",additions:0,deletions:0,lineCount:0,hunks:[]}}function te(t){const s=typeof t=="string"?t.replace(/\r\n/g,`
`):"";if(!s)return{files:[],fileCount:0,totalAdditions:0,totalDeletions:0,binaryCount:0,preamble:"",preambleMeta:null,isRawFallback:!1};const i=s.split(`
`);i.length>0&&i[i.length-1]===""&&i.pop();const d=[],p=[];let a=null,n=null,l=0,g=0,r=0,m=0,S=!1;const N=()=>{a&&(!a.newPath&&!a.oldPath?a.path=a.path||"patch":a.path=a.newPath||a.oldPath,a.oldMode&&a.newMode&&a.oldMode!==a.newMode&&(a.modeChange=`${a.oldMode} -> ${a.newMode}`),a.isBinary&&a.status==="modified"&&(a.status="binary"),a.key=`${d.length}:${a.path}`,d.push(a),a=null,n=null,S=!1)};for(let k=0;k<i.length;k+=1){const u=i[k],f=!n||r<=0&&m<=0;if(u.startsWith("diff --git ")){N();const{oldPath:w,newPath:x}=Ge(u.slice(11));a=X({oldPath:w,newPath:x,path:x||w});continue}if(f&&u.startsWith("diff -")){const w=i[k+1]??"",x=i[k+2]??"";if(w.startsWith("--- ")&&x.startsWith("+++ ")){N(),a=X({});continue}}if(f&&u.startsWith("--- ")&&(i[k+1]??"").startsWith("+++ ")){const w=i[k+1],x=y(u.slice(4),"a/"),P=y(w.slice(4),"b/");!a||a.hunks.length>0||S?(N(),a=X({oldPath:x,newPath:P,path:P||x})):(x&&(a.oldPath=x),P&&(a.newPath=P),!x&&P?(a.oldPath="",a.status==="modified"&&(a.status="added")):x&&!P&&(a.newPath="",a.status==="modified"&&(a.status="deleted"))),!x&&P&&a.status==="modified"&&(a.status="added"),x&&!P&&a.status==="modified"&&(a.status="deleted"),k+=1;continue}if(f&&n&&u==="-- "){n=null;continue}const h=We.exec(u);if(h&&(f||!n)){a||(a=X({path:"patch",oldPath:"patch",newPath:"patch"})),S=!1;const w=parseInt(h[1],10),x=h[2]!==void 0?parseInt(h[2],10):1,P=parseInt(h[3],10),O=h[4]!==void 0?parseInt(h[4],10):1,I=(h[5]??"").trim();l=w,g=P,r=x,m=O,n={header:u,oldStart:w,oldCount:x,newStart:P,newCount:O,heading:I,lines:[]},a.hunks.push(n);continue}if(!a){p.push(u);continue}if(!S){if(n&&(r>0||m>0||u.startsWith("\\"))){if(u.startsWith("\\")){n.lines.push({kind:"meta",oldLine:null,newLine:null,text:u}),a.lineCount+=1;continue}const w=u[0];if(w==="+"&&m>0){n.lines.push({kind:"add",oldLine:null,newLine:g,text:u.slice(1)}),g+=1,m-=1,a.additions+=1,a.lineCount+=1;continue}if(w==="-"&&r>0){n.lines.push({kind:"del",oldLine:l,newLine:null,text:u.slice(1)}),l+=1,r-=1,a.deletions+=1,a.lineCount+=1;continue}if((w===" "||u==="")&&(r>0||m>0)){n.lines.push({kind:"context",oldLine:r>0?l:null,newLine:m>0?g:null,text:w===" "?u.slice(1):""}),r>0&&(l+=1,r-=1),m>0&&(g+=1,m-=1),a.lineCount+=1;continue}}if(!n){if(u.startsWith("new file mode ")){a.status="added",a.newMode=u.slice(14).trim();continue}if(u.startsWith("deleted file mode ")){a.status="deleted",a.oldMode=u.slice(18).trim();continue}if(u.startsWith("old mode ")){a.oldMode=u.slice(9).trim();continue}if(u.startsWith("new mode ")){a.newMode=u.slice(9).trim();continue}if(u.startsWith("rename from ")){a.status="renamed",a.oldPath=y(u.slice(12),"");continue}if(u.startsWith("rename to ")){a.status="renamed",a.newPath=y(u.slice(10),"");continue}if(u.startsWith("copy from ")){a.status="copied",a.oldPath=y(u.slice(10),"");continue}if(u.startsWith("copy to ")){a.status="copied",a.newPath=y(u.slice(8),"");continue}const w=/^similarity index (\d+)%/.exec(u);if(w){a.similarity=parseInt(w[1],10);continue}if(u.startsWith("Binary files ")||u==="GIT binary patch"){a.isBinary=!0,u==="GIT binary patch"&&(S=!0);continue}}}}N();let $=0,v=0,F=0;for(const k of d)$+=k.additions,v+=k.deletions,k.isBinary&&(F+=1);const z=d.length>0?p.join(`
`).trim():"";return{files:d,fileCount:d.length,totalAdditions:$,totalDeletions:v,binaryCount:F,preamble:z,preambleMeta:qe(z),isRawFallback:d.length===0&&s.trim().length>0}}function Ve(t){const s=te(t);return{fileCount:s.fileCount,additions:s.totalAdditions,deletions:s.totalDeletions,binaryCount:s.binaryCount,files:s.files.map(i=>({path:i.path,oldPath:i.oldPath,newPath:i.newPath,status:i.status,additions:i.additions,deletions:i.deletions,isBinary:i.isBinary}))}}function ae(t){const s=[];let i=[],d=[];const p=()=>{const a=Math.max(i.length,d.length);for(let n=0;n<a;n+=1)s.push({left:i[n]??null,right:d[n]??null,meta:null});i=[],d=[]};for(let a=0;a<t.length;a+=1){const n=t[a];n.kind==="del"?i.push({kind:"del",no:n.oldLine,text:n.text,lineIdx:a}):n.kind==="add"?d.push({kind:"add",no:n.newLine,text:n.text,lineIdx:a}):n.kind==="meta"?(p(),s.push({left:null,right:null,meta:n.text})):(p(),s.push({left:{kind:"context",no:n.oldLine,text:n.text,lineIdx:a},right:{kind:"context",no:n.newLine,text:n.text,lineIdx:a},meta:null}))}return p(),s}function xe(t){const s=String(t??""),i=s.lastIndexOf("/");return i<0?{dir:"",base:s}:{dir:s.slice(0,i+1),base:s.slice(i+1)}}function ve(t,s){return t.isBinary?{code:"BIN",attr:"binary",title:s("statusBinary")}:t.status==="added"?{code:"A",attr:"added",title:s("statusAdded")}:t.status==="deleted"?{code:"D",attr:"deleted",title:s("statusDeleted")}:t.status==="renamed"?{code:"R",attr:"renamed",title:s("statusRenamed")}:t.status==="copied"?{code:"C",attr:"copied",title:s("statusCopied")}:{code:"M",attr:"modified",title:s("statusModified")}}function ye(t,s,i){const d=[];let p=0;for(let l=0;l<t.length;l+=1){const g=t[l];if(!(g.kind==="meta"||!(s==="old"?g.kind!=="add":g.kind!=="del"))){if(p+=g.text.length+1,p>Oe)return null;d.push({idx:l,text:g.text})}}if(d.length===0)return new Map;const a=i(d.map(l=>l.text).join(`
`));if(!Array.isArray(a))return null;const n=new Map;for(let l=0;l<d.length;l+=1)n.set(d[l].idx,a[l]??[]);return n}function Xe(t,s){return typeof s!="function"?null:t.map(i=>({old:ye(i.lines,"old",s),new:ye(i.lines,"new",s)}))}function J({text:t,spans:s}){return!Array.isArray(s)||s.length===0?e("span",{className:"dsh-pp-code"},t):e("span",{className:"dsh-pp-code","data-diff-code":""},s.map((i,d)=>e("span",{key:d,style:i.style},i.text)))}function se({hunk:t}){const s=`@@ -${t.oldStart},${t.oldCount} +${t.newStart},${t.newCount} @@`;return e("div",{className:"dsh-pp-hunk-head","data-diff-hunk-header":""},e("span",{className:"dsh-pp-hunk-range"},s),t.heading?e("span",{className:"dsh-pp-hunk-ctx"},t.heading):null)}function Je({hunks:t,highlights:s}){const i=c.useMemo(()=>t.map((n,l)=>({hunk:n,rows:ae(n.lines),hIdx:l})),[t]),d=c.useRef({left:null,right:null}),p=c.useRef({left:0,right:0}),a=c.useCallback(n=>l=>{const g=n==="left"?"right":"left",r=d.current[g];if(!r)return;const m=l.currentTarget.scrollLeft;p.current[n]!==m&&(p.current[n]=m,r.scrollLeft=m,p.current[g]=r.scrollLeft)},[]);return e("div",{className:"dsh-pp-split-cols"},["left","right"].map(n=>e("div",{key:n,className:"dsh-pp-split-col","data-diff-side":n,ref:l=>{d.current[n]=l},onScroll:a(n)},i.map(({hunk:l,rows:g,hIdx:r})=>{const m=s?s[r]:null,S=n==="left"?m?.old:m?.new;return e("div",{key:r,className:"dsh-pp-hunk"},e(se,{hunk:l}),g.map((N,$)=>{if(N.meta!==null)return e("div",{key:$,className:"dsh-pp-side-line dsh-pp-meta"},e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-code"},n==="left"?N.meta:""));const v=N[n],F=v?v.kind==="add"?"dsh-pp-add":v.kind==="del"?"dsh-pp-del":"dsh-pp-ctx":"dsh-pp-empty-cell",z=v&&S?S.get(v.lineIdx):void 0;return e("div",{key:$,className:`dsh-pp-side-line ${F}`},e("span",{className:"dsh-pp-num"},v&&v.no!==null?String(v.no):""),e(J,{text:v?v.text:"",spans:z}))}))}))))}function Ke({hunks:t,highlights:s}){const i=c.useMemo(()=>t.map((d,p)=>({hunk:d,rows:ae(d.lines),hIdx:p})),[t]);return e("div",{className:"dsh-pp-split-wrap"},i.map(({hunk:d,rows:p,hIdx:a})=>{const n=s?s[a]:null;return e("div",{key:a,className:"dsh-pp-hunk"},e(se,{hunk:d}),p.map((l,g)=>{if(l.meta!==null)return e("div",{key:g,className:"dsh-pp-meta-row"},e("span",{className:"dsh-pp-code"},l.meta));const r=l.left?l.left.kind==="del"?"dsh-pp-del":"dsh-pp-ctx":"dsh-pp-empty-cell",m=l.right?l.right.kind==="add"?"dsh-pp-add":"dsh-pp-ctx":"dsh-pp-empty-cell",S=l.left&&n?.old?n.old.get(l.left.lineIdx):void 0,N=l.right&&n?.new?n.new.get(l.right.lineIdx):void 0;return e("div",{key:g,className:"dsh-pp-split-row"},e("span",{className:`dsh-pp-cell ${r}`},e("span",{className:"dsh-pp-num"},l.left&&l.left.no!==null?String(l.left.no):""),e(J,{text:l.left?l.left.text:"",spans:S})),e("span",{className:`dsh-pp-cell ${m}`},e("span",{className:"dsh-pp-num"},l.right&&l.right.no!==null?String(l.right.no):""),e(J,{text:l.right?l.right.text:"",spans:N})))}))}))}function Qe({hunks:t,highlights:s,wrap:i}){return e("div",{className:`dsh-pp-unified${i?" is-wrap":""}`},t.map((d,p)=>{const a=s?s[p]:null;return e("div",{key:p,className:"dsh-pp-hunk"},e(se,{hunk:d}),d.lines.map((n,l)=>{if(n.kind==="meta")return e("div",{key:l,className:"dsh-pp-line dsh-pp-meta"},e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-num"},""),e("span",{className:"dsh-pp-sign"},""),e("span",{className:"dsh-pp-code"},n.text));const g=n.kind==="add"?"dsh-pp-add":n.kind==="del"?"dsh-pp-del":"dsh-pp-ctx",r=n.kind==="add"?"+":n.kind==="del"?"-":" ",m=n.kind==="add"?a?.new?.get(l):a?.old?.get(l);return e("div",{key:l,className:`dsh-pp-line ${g}`,"data-diff-line":n.kind},e("span",{className:"dsh-pp-num"},n.oldLine!==null?String(n.oldLine):""),e("span",{className:"dsh-pp-num"},n.newLine!==null?String(n.newLine):""),e("span",{className:"dsh-pp-sign"},r),e(J,{text:n.text,spans:m}))}))}))}function ke({text:t,t:s}){const i=c.useCallback(d=>{d&&(d.focus(),d.select())},[]);return e("label",{className:"dsh-pp-manual"},e("span",{role:"alert"},s("manualCopy")),e("textarea",{ref:i,value:t,readOnly:!0,rows:2,onClick:d=>d.currentTarget.select()}))}function Ye({file:t,mode:s,wrap:i,collapsed:d,autoCollapsedLarge:p,isActive:a,onToggle:n,onOpenFile:l,registerRef:g,t:r}){const m=t.newPath||t.oldPath||t.path,S=c.useMemo(()=>Le(m),[m]),N=Fe(d||t.isBinary?void 0:S),[$,v]=c.useState(we),[F,z]=c.useState(!1),[k,u]=c.useState(null),f=c.useRef(null);c.useEffect(()=>()=>{f.current!==null&&clearTimeout(f.current)},[]);const h=c.useMemo(()=>{if(d||t.isBinary||t.hunks.length===0)return{hunks:[],shown:0,total:t.lineCount,truncated:!1};let C=$;const A=[];let B=0;for(const T of t.hunks){if(C<=0)break;T.lines.length<=C?(A.push(T),B+=T.lines.length,C-=T.lines.length):(A.push({...T,lines:T.lines.slice(0,C)}),B+=C,C=0)}return{hunks:A,shown:B,total:t.lineCount,truncated:B<t.lineCount}},[d,t.isBinary,t.hunks,t.lineCount,$]),w=c.useMemo(()=>h.hunks.length>0?Xe(h.hunks,N):null,[h.hunks,N]),x=c.useCallback(C=>{C.stopPropagation(),z(!1),u(null),Promise.resolve().then(()=>fe(m)).then(A=>{if(A===!1)return u(m);z(!0),f.current!==null&&clearTimeout(f.current),f.current=setTimeout(()=>{f.current=null,z(!1)},1600)}).catch(()=>u(m))},[m]),P=c.useCallback(C=>{if(C.stopPropagation(),typeof l=="function"){const A=t.hunks[0]?.newStart??1;l(m,A)}},[l,m,t.hunks]),O=c.useCallback(()=>{v(C=>C+be)},[]),I=c.useCallback(()=>{v(Math.max(t.lineCount,we))},[t.lineCount]),W=ve(t,r),E=xe(m),G=(t.status==="renamed"||t.status==="copied")&&t.oldPath&&t.newPath&&t.oldPath!==t.newPath;let L="";return t.isBinary?L=r("binaryFile"):t.hunks.length===0&&(t.status==="renamed"?L=r("renamedNoDiff"):t.status==="copied"?L=r("copiedNoDiff"):t.status==="added"?L=r("addedEmpty"):t.status==="deleted"?L=r("deletedEmpty"):t.modeChange?L=r("modeOnly",{mode:t.modeChange}):L=r("noHunks")),e("section",{className:`dsh-pp-file${a?" is-active":""}`,"data-patch-file":m,ref:C=>g(t.key,C)},e("div",{className:"dsh-pp-file-head"},e("button",{type:"button",className:"dsh-pp-file-toggle","aria-expanded":!d,"aria-label":`${r(d?"expandFile":"collapseFile")}: ${m}`,onClick:()=>n(t.key)},e("span",{className:"dsh-pp-chev","aria-hidden":"true"},e(d?Z:Y,{size:14})),e(ue,{path:m,size:16,className:"dsh-pp-file-icon"}),e("span",{className:"dsh-pp-path",title:G?`${t.oldPath} -> ${t.newPath}`:m},G?e(c.Fragment,null,e("span",{className:"dsh-pp-path-dir"},`${t.oldPath} \u2192 `),e("span",{className:"dsh-pp-path-base"},t.newPath)):e(c.Fragment,null,E.dir?e("span",{className:"dsh-pp-path-dir"},E.dir):null,e("span",{className:"dsh-pp-path-base"},E.base))),e("span",{className:"dsh-pp-badge","data-status":W.attr,title:W.title},W.code),t.similarity!==null?e("span",{className:"dsh-pp-sim"},r("similarity",{n:t.similarity})):null,d&&p?e("span",{className:"dsh-pp-large-pill"},r("largeCollapsed",{n:t.lineCount})):null),e("div",{className:"dsh-pp-file-right"},!t.isBinary&&(t.additions>0||t.deletions>0)?e("span",{className:"dsh-pp-stats"},t.additions>0?e("span",{className:"dsh-pp-stat-add"},`+${t.additions}`):null,t.deletions>0?e("span",{className:"dsh-pp-stat-del"},`-${t.deletions}`):null):null,typeof l=="function"?e(U,{label:r("openFile"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":r("openFile"),icon:e(ze,{size:14}),onClick:P})):null,e(U,{label:r(F?"copied":"copyPath"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":r(F?"copied":"copyPath"),icon:e(F?me:ge,{size:14}),onClick:x})))),k===m?e(ke,{text:m,t:r}):null,d?null:e("div",{className:"dsh-pp-file-body","data-review-view":s,"data-review-wrap":i?"":void 0},L?e("p",{className:"dsh-pp-file-note"},L):s==="split"?i?e(Ke,{hunks:h.hunks,highlights:w}):e(Je,{hunks:h.hunks,highlights:w}):e(Qe,{hunks:h.hunks,highlights:w,wrap:i}),h.truncated?e("div",{className:"dsh-pp-more-bar"},e("span",{className:"dsh-pp-more-info"},r("showingLines",{shown:h.shown,total:h.total})),e("div",{className:"dsh-pp-more-actions"},e(R,{variant:"secondary",size:"sm",onClick:O},r("showMoreLines",{n:Math.min(be,h.total-h.shown)})),e(R,{variant:"ghost",size:"sm",onClick:I},r("showAllLines")))):null))}function Ze({patch:t="",title:s="",subtitle:i="",defaultMode:d="unified",wrap:p,defaultWrap:a=!1,embedded:n=!1,eof:l=!0,paged:g=!1,onLoadMore:r,onOpenFullSource:m,fullSourceHint:S,emptyMessage:N="",locale:$="en",headerActions:v=null,onFileSelect:F=null,onOpenFile:z=null,className:k=""}){const u=c.useId(),f=c.useMemo(()=>He($),[$]),h=c.useMemo(()=>te(t),[t]),[w,x]=c.useState(d==="split"?"split":"unified"),[P,O]=c.useState(!!a),[I,W]=c.useState(""),[E,G]=c.useState(!1),[L,C]=c.useState(!1),[A,B]=c.useState(null),[T,ne]=c.useState(null),Ce=A===t,et=/^# Partial snapshot: \d+\/\d+/.test(t),K=l===!1||et,ie=f(Ce?"copied":K?"copyFragment":"copyPatch"),le=l===!1&&(g||typeof r=="function"),[Ne,tt]=c.useState(""),[de,oe]=c.useState(()=>new Map),re=c.useRef(new Map),_=c.useRef(null);c.useEffect(()=>()=>{_.current!==null&&clearTimeout(_.current)},[]);const Pe=typeof p=="boolean",H=Pe?p:P,q=c.useMemo(()=>{const o=new Set;if(h.files.length>=2)for(let b=0;b<h.files.length;b+=1){const M=h.files[b];(b>=De||M.lineCount>Te)&&o.add(M.key)}return o},[h.files]),pe=c.useCallback(o=>de.has(o)?de.get(o):q.has(o),[de,q]),D=c.useMemo(()=>{const o=I.trim().toLowerCase();return o?h.files.filter(b=>b.path.toLowerCase().includes(o)||b.oldPath.toLowerCase().includes(o)||b.newPath.toLowerCase().includes(o)):h.files},[h.files,I]),V=c.useMemo(()=>D.some(o=>!pe(o.key)),[D,pe]),Q=`${u}-panel`,at=c.useMemo(()=>[{value:"unified",label:f("unified"),id:`${u}-unified`,panelId:Q},{value:"split",label:f("split"),id:`${u}-split`,panelId:Q}],[f,u,Q]),st=c.useCallback((o,b)=>{b?re.current.set(o,b):re.current.delete(o)},[]),nt=c.useCallback(o=>{oe(b=>{const M=new Map(b),j=b.has(o)?b.get(o):q.has(o);return M.set(o,!j),M})},[q]),it=c.useCallback(()=>{const o=V;oe(b=>{const M=new Map(b);for(const j of D)M.set(j.key,o);return M})},[V,D]),lt=c.useCallback(o=>{tt(o.key),oe(M=>{const j=new Map(M);return j.set(o.key,!1),j}),G(!1),typeof F=="function"&&F(o.path,o);const b=re.current.get(o.key);b&&typeof b.scrollIntoView=="function"&&b.scrollIntoView({behavior:"auto",block:"start"})},[F]),dt=c.useCallback(()=>{B(null),ne(null),Promise.resolve().then(()=>fe(t)).then(o=>{if(o===!1)return ne(t);B(t),_.current!==null&&clearTimeout(_.current),_.current=setTimeout(()=>{_.current=null,B(null)},1600)}).catch(()=>ne(t))},[t]),ot=c.useCallback(o=>{o.nativeEvent?.isComposing||o.isComposing||o.keyCode===229||o.key==="Escape"&&I&&(o.preventDefault(),o.stopPropagation(),W(""))},[I]),ce=typeof t=="string"&&t.length>0,rt=h.fileCount===1?f("fileSingle"):f("filesCount",{n:h.fileCount});return e("div",{className:`dsh-pp-root${n?" is-embedded":""}${k?` ${k}`:""}`,"data-patch-viewer":""},e("div",{className:"dsh-pp-toolbar"},e("div",{className:"dsh-pp-bar-row"},e("div",{className:"dsh-pp-bar-left"},h.fileCount>1?e(R,{variant:"ghost",size:"sm",className:`dsh-pp-files-btn${E?" is-open":""}`,"aria-expanded":E,icon:e($e,{size:14}),onClick:()=>G(o=>!o)},e("span",null,f("filesButton",{n:h.fileCount}))):null,s?e("span",{className:"dsh-pp-title",title:s},s):null,i?e("span",{className:"dsh-pp-subtitle"},i):null,h.fileCount>0?e("span",{className:"dsh-pp-summary"},h.fileCount===1?e("span",{className:"dsh-pp-summary-files"},rt):null,e("span",{className:"dsh-pp-stat-add"},`+${h.totalAdditions}`),e("span",{className:"dsh-pp-stat-del"},`-${h.totalDeletions}`)):null),e("div",{className:"dsh-pp-bar-right"},h.fileCount>0?e(Me,{items:at,value:w,onChange:x,label:f("viewMode"),size:"sm",className:"dsh-pp-mode-tabs"}):null,!Pe&&h.fileCount>0?e(U,{label:f(H?"unwrapLines":"wrapLines"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:`dsh-pp-icon-btn${H?" is-active":""}`,"aria-label":f(H?"unwrapLines":"wrapLines"),"aria-pressed":H,icon:e(H?Be:Ie,{size:14}),onClick:()=>O(o=>!o)})):null,h.fileCount>1?e(U,{label:f(V?"collapseAll":"expandAll"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":f(V?"collapseAll":"expandAll"),icon:e(V?Y:Z,{size:14}),onClick:it})):null,ce?e("span",{className:"dsh-pp-subtitle"},f(K?"partialScope":"fullScope")):null,ce?e(R,{variant:"ghost",size:"sm","aria-label":ie,title:ie,icon:e(Ce?me:ge,{size:14}),onClick:dt},K?ie:null):null,v)),T===t?e(ke,{text:t,t:f}):null,K?e("div",{className:"dsh-pp-bar-row dsh-pp-partial-note"},le?f("partialLoadNote"):S||f("sourceNote"),le&&typeof r=="function"?e(R,{variant:"secondary",size:"sm",onClick:()=>r()},f("continueLoad")):!le&&typeof m=="function"?e(R,{variant:"secondary",size:"sm",onClick:m},f("openSource")):null):null,h.fileCount>=3?e("div",{className:"dsh-pp-filter-row"},e(Se,{className:"dsh-pp-filter-input",icon:e(Ae,{size:14}),value:I,onChange:o=>W(o.target.value),onKeyDown:ot,placeholder:f("filterPlaceholder"),"aria-label":f("filterPlaceholder")}),I?e("div",{className:"dsh-pp-filter-meta"},e("span",{className:"dsh-pp-filter-count"},`${D.length}/${h.fileCount}`),e(U,{label:f("clearFilter"),side:"bottom",portal:!0},e(R,{variant:"ghost",size:"sm",className:"dsh-pp-icon-btn","aria-label":f("clearFilter"),icon:e(Re,{size:14}),onClick:()=>W("")}))):null):null,E&&h.fileCount>1?e("div",{className:"dsh-pp-file-nav",role:"list"},D.map(o=>{const b=ve(o,f),M=xe(o.path);return e("button",{key:o.key,type:"button",role:"listitem",className:`dsh-pp-nav-item${Ne===o.key?" is-active":""}`,onClick:()=>lt(o)},e(ue,{path:o.path,size:14,className:"dsh-pp-file-icon"}),e("span",{className:"dsh-pp-badge","data-status":b.attr},b.code),e("span",{className:"dsh-pp-nav-path",title:o.path},M.dir?e("span",{className:"dsh-pp-path-dir"},M.dir):null,e("span",{className:"dsh-pp-path-base"},M.base)),!o.isBinary&&(o.additions>0||o.deletions>0)?e("span",{className:"dsh-pp-stats"},o.additions>0?e("span",{className:"dsh-pp-stat-add"},`+${o.additions}`):null,o.deletions>0?e("span",{className:"dsh-pp-stat-del"},`-${o.deletions}`):null):null)})):null),e("div",{id:Q,role:"tabpanel",className:"dsh-pp-scroll"},h.preamble?e("div",{className:"dsh-pp-preamble"},e("button",{type:"button",className:"dsh-pp-preamble-toggle","aria-expanded":L,onClick:()=>C(o=>!o)},e(L?Y:Z,{size:14}),e("span",{className:"dsh-pp-preamble-label",title:h.preambleMeta?.subject||f("patchHeader")},h.preambleMeta?.subject||f("patchHeader"))),L?e("pre",{className:"dsh-pp-preamble-body"},h.preamble):null):null,ce?h.isRawFallback?e("div",{className:"dsh-pp-raw-fallback"},e("p",{className:"dsh-pp-banner-note"},f("rawFallbackNote")),e("pre",{className:`dsh-pp-raw-pre${H?" is-wrap":""}`},t)):D.length===0?e("div",{className:"dsh-pp-empty"},f("noMatches",{q:I.trim()})):e("div",{className:"dsh-pp-files"},D.map(o=>e(Ye,{key:o.key,file:o,mode:w,wrap:H,collapsed:pe(o.key),autoCollapsedLarge:q.has(o.key),isActive:Ne===o.key,onToggle:nt,onOpenFile:z,registerRef:st,t:f}))):e("div",{className:"dsh-pp-empty"},N||f("emptyPatch"))))}return{PatchViewer:Ze,parseUnifiedDiff:te,summarizePatch:Ve,buildSplitRows:ae}},meta:()=>({stylesheets:{"client.viewer.css":{text:()=>`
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
