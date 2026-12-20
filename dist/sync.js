/* Peds Prism sync engine. Every prism.* localStorage key is merged per item, not per key:
   - each write is diffed against the previous value and every changed item gets a timestamp (kept in prism.sm; deleted items get a negative one, a "tombstone");
   - a pull merges the server copy item by item: the newest change wins, items added on two devices are both kept, and a deleted item stays deleted;
   - the engine itself has no network code (account.js does the requests), so it can also be unit tested in Node. */
(function(root){
'use strict';
const SKIP=new Set(['prism.theme','prism.device','prism.syncmeta','prism.sm']);
const KEYRE=/^prism\.[\w.-]{1,40}$/;
const isScalarKey=k=>k.startsWith('prism.ink.')||k==='prism.hours.timer'||k==='prism.qsess';
/* 53-bit string hash (cyrb53) */
const cyrb=s=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return(4294967296*(2097151&h2)+(h1>>>0)).toString(36)};
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const idOk=v=>typeof v==='string'||typeof v==='number';
/* element keys for arrays: an id when it is unique, otherwise the content */
function elKeys(arr){const cnt={};arr.forEach(e=>{if(isObj(e)&&idOk(e.id))cnt[e.id]=(cnt[e.id]||0)+1});
  return arr.map(e=>isObj(e)&&idOk(e.id)&&cnt[e.id]===1?'i'+e.id:'h'+cyrb(JSON.stringify(e)))}
/* decompose a stored value into items: {path -> json}. mode: s=scalar, o=object (children, arrays inside split into elements), a=array */
function dec(key,raw){
  const out={mode:'s',map:{},list:[],kind:{}};
  const add=(p,c,e,j)=>{if(out.map[p]!==undefined)return;out.map[p]=j;out.list.push({p,c,e,j})};
  if(raw==null)return out;
  let v;if(isScalarKey(key)){out.mode='s';add('',null,null,raw);return out}
  try{v=JSON.parse(raw)}catch(e){add('',null,null,raw);return out}
  if(Array.isArray(v)){out.mode='a';const ks=elKeys(v);v.forEach((e,i)=>add(ks[i],null,ks[i],JSON.stringify(e)));return out}
  if(isObj(v)){out.mode='o';for(const c of Object.keys(v)){const x=v[c];
      if(Array.isArray(x)){out.kind[c]='a';const ks=elKeys(x);x.forEach((e,i)=>add(c+'/'+ks[i],c,ks[i],JSON.stringify(e)))}
      else{out.kind[c]='l';add(c,c,null,JSON.stringify(x))}}return out}
  out.mode='s';add('',null,null,raw);return out}
/* meta change recorded by a local write */
function diff(key,oldRaw,newRaw,meta,now){
  const o=dec(key,oldRaw),n=dec(key,newRaw);let ch=false;
  const same=o.mode===n.mode;
  for(const p of Object.keys(n.map))if(!same||o.map[p]!==n.map[p]){meta[p]=now;ch=true}
  for(const p of Object.keys(o.map))if(n.map[p]===undefined){meta[p]=-now;ch=true}
  return ch}
const tsOf=v=>{try{const o=JSON.parse(v);if(isObj(o)){for(const f of['updated','u','t','ts'])if(typeof o[f]==='number')return o[f]}}catch(e){}return 0};
const SORTS={'prism.qlog':e=>Array.isArray(e)?+e[4]||0:0};
const sortField=e=>{if(!isObj(e))return null;for(const f of['t','ts','at','u','created','updated'])if(typeof e[f]==='number')return f;return null};
function orderArr(key,arr,localArr){
  if(arr.length<2)return arr;
  let fn=SORTS[key];
  if(!fn){const f=sortField(arr[0]);if(!f||!arr.every(e=>isObj(e)&&typeof e[f]==='number'))return arr;
    const l=(localArr||[]).filter(e=>isObj(e)&&typeof e[f]==='number');let asc=true,desc=true;for(let i=1;i<l.length;i++){if(l[i][f]<l[i-1][f])asc=false;if(l[i][f]>l[i-1][f])desc=false}
    if(l.length<2||(!asc&&!desc))return arr;fn=e=>e[f];const d=asc?1:-1;return arr.map((e,i)=>[e,i]).sort((a,b)=>d*(fn(a[0])-fn(b[0]))||a[1]-b[1]).map(x=>x[0])}
  return arr.map((e,i)=>[e,i]).sort((a,b)=>fn(a[0])-fn(b[0])||a[1]-b[1]).map(x=>x[0])}
/* ink: strokes of one drawing. Diverged edits keep both sides' strokes; otherwise the newer one wins (so undo/erase still works) */
function mergeInk(L,ml,R,mr){
  const a=Math.abs((ml||{})[''])||0,b=Math.abs((mr||{})[''])||0;
  let x,y;try{x=JSON.parse(L);y=JSON.parse(R)}catch(e){return a>=b?{raw:L,meta:{'':a}}:{raw:R,meta:{'':b}}}
  const kx=(x.s||[]).map(s=>s.join('|')),ky=(y.s||[]).map(s=>s.join('|')),sx=new Set(kx),sy=new Set(ky);
  const xInY=kx.every(k=>sy.has(k)),yInX=ky.every(k=>sx.has(k));
  if(xInY&&yInX)return{raw:L,meta:{'':Math.max(a,b)}};
  if(xInY||yInX){const pickL=a>b||(a===b&&yInX);return pickL?{raw:L,meta:{'':a}}:{raw:R,meta:{'':b}}}
  const s=(x.s||[]).concat((y.s||[]).filter((st,i)=>!sx.has(ky[i])));
  const m=y.m||x.m,out={v:1,t:Math.max(+x.t||0,+y.t||0,Date.now()),s};if(m)out.m=m;return{raw:JSON.stringify(out),meta:{'':Math.max(a,b,Date.now())}}}
const FIX={
  'prism.day':(m,L,R)=>{if(isObj(L)&&isObj(R)&&L.d===R.d&&m&&m.d===L.d){m.n=Math.max(+L.n||0,+R.n||0);m.c=Math.max(+L.c||0,+R.c||0)}return m},
  'prism.qstats':(m,L,R)=>{if(isObj(m)&&isObj(L)&&isObj(R))for(const q of Object.keys(m)){const a=L[q],b=R[q];if(isObj(a)&&isObj(b))m[q]={c:Math.max(+a.c||0,+b.c||0),w:Math.max(+a.w||0,+b.w||0)}}return m}};
/* merge one key. L/R are raw strings (or null); ml/mr are {path: signed ts}. Returns {raw (null = remove), meta, mode}. */
function mergeKey(key,L,ml,R,mr){
  ml=ml||{};mr=mr||{};
  if(key.startsWith('prism.ink.')&&L!=null&&R!=null&&L!==R){const r=mergeInk(L,ml,R,mr);return{raw:r.raw,meta:r.meta,mode:'s'}}
  let dl=dec(key,L),dr=dec(key,R);
  if(L!=null&&R!=null&&dl.mode!==dr.mode){dl=dec('prism.ink.x',L);dr=dec('prism.ink.x',R)}
  const mode=L!=null?dl.mode:dr.mode;
  const paths=[],seen=new Set(),pushP=p=>{if(!seen.has(p)){seen.add(p);paths.push(p)}};
  dl.list.forEach(i=>pushP(i.p));dr.list.forEach(i=>pushP(i.p));Object.keys(ml).forEach(pushP);Object.keys(mr).forEach(pushP);
  const rootTs=r=>{const o=r==null?null:safe(r);return isObj(o)&&typeof o.updated==='number'?o.updated:0},ul=rootTs(L),ur=rootTs(R);
  const meta={},win={};
  const item={};dl.list.forEach(i=>item[i.p]=i);dr.list.forEach(i=>{if(!item[i.p])item[i.p]=i});
  for(const p of paths){
    const lv=dl.map[p],rv=dr.map[p],tl=ml[p]||0,tr=mr[p]||0,a=Math.abs(tl),b=Math.abs(tr);
    if(lv!==undefined&&rv!==undefined){
      if(lv===rv){win[p]=lv;if(a||b)meta[p]=Math.max(a,b)}
      else{const A=a||tsOf(lv)||ul,B=b||tsOf(rv)||ur;
        if(A>B){win[p]=lv;meta[p]=a||A}else if(B>A){win[p]=rv;meta[p]=b||B}else{win[p]=lv;if(a)meta[p]=a}}}
    else if(lv!==undefined){
      if(tr<0&&b>a){meta[p]=tr}else{win[p]=lv;if(a)meta[p]=a}}
    else if(rv!==undefined){
      if(tl<0&&a>b){meta[p]=tl}else{win[p]=rv;if(b)meta[p]=b}}
    else{const t=a>=b?tl:tr;if(t<0)meta[p]=t}}
  if(mode==='s'){const v=win[''];return{raw:v===undefined?null:v,meta,mode}}
  const order=[];dl.list.forEach(i=>win[i.p]!==undefined&&order.push(i));dr.list.forEach(i=>{if(win[i.p]!==undefined&&!dl.map.hasOwnProperty(i.p))order.push(i)});
  let out;
  if(mode==='a'){out=orderArr(key,order.map(i=>JSON.parse(win[i.p])),L!=null?safe(L):[])}
  else{out={};const kinds=Object.assign({},dr.kind,dl.kind);
    for(const i of order){const v=JSON.parse(win[i.p]);if(i.e===null)out[i.c]=v;else(out[i.c]||(out[i.c]=[])).push(v)}
    for(const c of Object.keys(kinds))if(kinds[c]==='a'){out[c]=orderArr(key,out[c]||[],isObj(safe(L))?safe(L)[c]:[])}
    if(FIX[key])out=FIX[key](out,safe(L),safe(R))}
  if(mode==='a'&&FIX[key])out=FIX[key](out,safe(L),safe(R));
  return{raw:JSON.stringify(out),meta,mode}}
const safe=r=>{try{return JSON.parse(r)}catch(e){return null}};
/* studio sets (IndexedDB): newer .mod wins, prism.setdel tombstones delete */
function mergeSets(local,remote,setdel){
  setdel=setdel||{};const L=new Map(local.map(s=>[s.id,s])),out=[],put=[],del=[];
  const dead=(id,mod)=>setdel[id]&&setdel[id]>(mod||0);
  for(const r of remote){const l=L.get(r.id);
    if(dead(r.id,r.mod))continue;
    if(!l){out.push(r);put.push(r)}else if((r.mod||0)>(l.mod||0)){out.push(r);put.push(r)}else out.push(l);L.delete(r.id)}
  for(const[id,l]of L){if(dead(id,l.mod)){del.push(id)}else out.push(l)}
  return{sets:out,put,del}}
const api={SKIP,KEYRE,isScalarKey,dec,diff,mergeKey,mergeSets,cyrb,elKeys};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return}

/* ================= browser runtime ================= */
const LSo=root.localStorage;if(!LSo)return;
const origSet=Storage.prototype.setItem,origRem=Storage.prototype.removeItem,origGet=Storage.prototype.getItem;
const SM='prism.sm';let META={};try{META=JSON.parse(origGet.call(LSo,SM)||'{}')||{}}catch(e){META={}}
let saveT=0,applying=false,dead=false;
/* other tabs share localStorage but not memory: fold what they stored into ours before writing, keeping the newer stamp per path */
function foldMeta(o){if(!isObj(o))return;for(const k of Object.keys(o)){const m=o[k];if(!isObj(m))continue;const l=META[k]||(META[k]={});
  for(const p of Object.keys(m)){const t=m[p];if(typeof t!=='number')continue;if(!(p in l)||Math.abs(t)>Math.abs(l[p]))l[p]=t}}}
const saveMeta=()=>{clearTimeout(saveT);saveT=0;if(dead)return;try{try{foldMeta(JSON.parse(origGet.call(LSo,SM)||'{}'))}catch(e){}origSet.call(LSo,SM,JSON.stringify(META))}catch(e){}};
const soonMeta=()=>{if(!saveT)saveT=setTimeout(saveMeta,400)};
addEventListener('pagehide',()=>{if(saveT)saveMeta()});
addEventListener('storage',e=>{if(e.key===SM&&e.newValue){try{foldMeta(JSON.parse(e.newValue))}catch(x){}}});
const tracked=k=>typeof k==='string'&&k.startsWith('prism.')&&!SKIP.has(k);
let onDirty=()=>{};
Storage.prototype.setItem=function(k,v){
  if(this!==LSo||!tracked(k)||applying)return origSet.apply(this,arguments);
  let old=null;try{old=origGet.call(this,k)}catch(e){}
  const r=origSet.apply(this,arguments);
  if(old!==String(v)){try{const m=META[k]||(META[k]={});if(diff(k,old,String(v),m,Date.now())){soonMeta();onDirty(k)}}catch(e){}}
  return r};
Storage.prototype.removeItem=function(k){
  if(this!==LSo||!tracked(k)||applying)return origRem.apply(this,arguments);
  let old=null;try{old=origGet.call(this,k)}catch(e){}
  const r=origRem.apply(this,arguments);
  if(old!=null){try{const m=META[k]||(META[k]={});if(diff(k,old,null,m,Date.now())){soonMeta();onDirty(k)}}catch(e){}}
  return r};
const keysNow=()=>{const a=[];for(let i=0;i<LSo.length;i++){const k=LSo.key(i);if(tracked(k))a.push(k)}return a};
const holds=[];
const stable=o=>JSON.stringify(o,(k,v)=>isObj(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
/* what we upload */
function payload(){const ls={};keysNow().forEach(k=>ls[k]=origGet.call(LSo,k));
  const meta={};for(const k of Object.keys(META)){const m=META[k];if(m&&Object.keys(m).length&&(k in ls||Object.values(m).some(t=>t<0)))meta[k]=m}return{ls,meta}}
const PRUNE=180*864e5;
function prune(){const cut=Date.now()-PRUNE;for(const k of Object.keys(META)){const m=META[k];for(const p of Object.keys(m))if(m[p]<0&&-m[p]<cut)delete m[p];if(!Object.keys(m).length&&!(LSo.getItem(k)!=null))delete META[k]}}
/* merge a server snapshot into this device. Returns the keys that changed locally. */
function mergeRemote(srv){
  const changed=[];const rl=srv.ls||{},rm=srv.meta||{};const held=new Set();holds.forEach(f=>{try{(f()||[]).forEach(k=>held.add(k))}catch(e){}});
  const keys=new Set(keysNow());Object.keys(rl).forEach(k=>{if(tracked(k)&&KEYRE.test(k))keys.add(k)});Object.keys(rm).forEach(k=>{if(tracked(k)&&KEYRE.test(k))keys.add(k)});
  applying=true;
  try{for(const k of keys){
    if(held.has(k))continue;
    const L=origGet.call(LSo,k),R=typeof rl[k]==='string'?rl[k]:null;
    let r;try{r=mergeKey(k,L,META[k],R,rm[k])}catch(e){continue}
    const m=r.meta;if(Object.keys(m).length)META[k]=m;else delete META[k];
    let out=r.raw;if(out==null&&r.mode!=='s'&&(L!=null||R!=null))out=r.mode==='a'?'[]':'{}';
    if(out!==L){if(out==null)origRem.call(LSo,k);else origSet.call(LSo,k,out);changed.push(k)}}}
  finally{applying=false}
  prune();saveMeta();return changed}
/* ---- state shown in the UI ---- */
const ST={state:'idle',at:+(origGet.call(LSo,'prism.syncmeta')||0)||0,err:''};
function setState(s,err){ST.state=s;ST.err=err||'';if(s==='ok'){ST.at=Date.now();try{origSet.call(LSo,'prism.syncmeta',String(ST.at))}catch(e){}}
  try{document.dispatchEvent(new CustomEvent('prism:syncstate',{detail:Object.assign({},ST)}))}catch(e){}}
const ago=at=>{if(!at)return'';const s=Math.round((Date.now()-at)/1000);if(s<45)return'just now';if(s<3600)return Math.round(s/60)+' min ago';
  const d=new Date(at);return d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
function label(){switch(ST.state){case'guest':return'Sign in to sync across devices';case'syncing':return'Syncing…';case'ok':return'Synced '+ago(ST.at);
  case'fail':return'Sync failed — retry';case'paused':return'Sync paused for today (daily limit). Your changes are saved on this device and sync tomorrow';case'offline':return'Offline — will sync when you are back online';default:return ST.at?'Synced '+ago(ST.at):'Not synced yet'}}
/* ---- safe screen refresh ---- */
let drawing=false;
document.addEventListener('pointerdown',e=>{if(e.target&&e.target.closest&&e.target.closest('.ink-cv'))drawing=true},true);
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{setTimeout(()=>{drawing=false},400)},true));
const busyFns=[];
const NOREFRESH=new Set(['tutor','chat','studio','feedback','search']);
function typing(){const a=document.activeElement;return!!a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)}
function busy(){if(drawing||typing())return true;if(document.querySelector('.pn-ov,.ac-modal,.sl-sh,.ac-ov'))return true;return busyFns.some(f=>{try{return f()}catch(e){return false}})}
let pendKeys=new Set(),retryT=0;
/* drawings repaint themselves and the study-set tombstone list is invisible, so they never need the page rebuilt */
const QUIET=/^prism\.(ink\.|setdel$|sm$)/;
function refresh(keys){keys.forEach(k=>pendKeys.add(k));if(!pendKeys.size)return;
  if(busy()||document.visibilityState==='hidden'){clearTimeout(retryT);retryT=setTimeout(()=>refresh([]),3000);return}
  const ks=[...pendKeys];pendKeys.clear();
  try{document.dispatchEvent(new CustomEvent('prism:synced',{detail:{keys:ks}}))}catch(e){}
  const cur=root.CUR;if(!cur||NOREFRESH.has(cur.t)||typeof root.go!=='function'||!ks.some(k=>!QUIET.test(k)))return;
  const y=root.scrollY;try{root.go(cur.t,cur.arg,true);root.scrollTo(0,y)}catch(e){}}
['focusout','pointerup'].forEach(t=>document.addEventListener(t,()=>{if(pendKeys.size){clearTimeout(retryT);retryT=setTimeout(()=>refresh([]),600)}},true));
root.PrismSync={mergeKey,payload,mergeRemote,mergeSets,state:ST,setState,label,refresh,busy,ago,
  /* "clear this device": forget change history and stop recording so wiping local data is never uploaded as deletions */
  /* write without stamping a change (used to carry old local choices over) */
  quiet:(k,v)=>{applying=true;try{origSet.call(LSo,k,v)}finally{applying=false}},
  reset:()=>{dead=true;applying=true;clearTimeout(saveT);saveT=0;META={};try{origRem.call(LSo,SM)}catch(e){}},
  holdKeys:f=>holds.push(f),busyWhen:f=>busyFns.push(f),
  onDirty:f=>{onDirty=f},meta:()=>META,stable,flush:saveMeta,
  /* a studio set was removed: remember it so other devices drop it too */
  setDeleted:id=>{try{const d=JSON.parse(origGet.call(LSo,'prism.setdel')||'{}');d[id]=Date.now();LSo.setItem('prism.setdel',JSON.stringify(d))}catch(e){}}};
})(typeof window!=='undefined'?window:globalThis);
