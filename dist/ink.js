/* Peds Prism ink layer: Apple Pencil / pen drawing over figures, practice questions and notes.
   - Only pointerType==='pen' draws (palm rejection). Finger touches scroll the page; a quick tap is passed through to the control underneath.
     An optional "Finger / mouse" switch lets people without a Pencil draw with those instead.
   - Draw mode is off by default. While it is off the canvas ignores all input, so touch scrolling is never blocked.
   - Strokes are stored per item as prism.ink.<kind>.<hash> = {v:1,t,s:[[tool,color,width,"encoded points"],...]}.
     Points are integers in 1/1000 of the surface width, delta-encoded in base 36. Sync keeps the copy with the newest t. */
(function(){'use strict';
if(window.PrismInk)return;
const MAXB=180000,MAXS=1500,PRE='prism.ink.';
const COLORS=[['ink','Ink'],['indigo','Indigo'],['red','Red'],['amber','Amber']];
const PAL={light:['#1a1d29','#5b4bdb','#d33f49','#b86e00'],dark:['#eceef4','#8c80ff','#ff7a84','#f5b73b']};
const TOOLS=[['pen','Pen','✏️'],['hi','Highlighter','🖍️'],['er','Eraser','🧽']];
const BASE_W=[2.2,16];
/* ---------- helpers ---------- */
const hash=s=>{let a=0x811c9dc5,b=0x1b873593;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=Math.imul(b+c,2246822519)>>>0;b^=b>>>13}return a.toString(36)+b.toString(36).slice(0,5)};
const keyOf=(kind,id)=>'ink.'+kind+'.'+hash(String(kind)+'|'+String(id));
const rd=k=>{try{const v=JSON.parse(localStorage.getItem('prism.'+k)||'null');return v&&v.v===1&&Array.isArray(v.s)?v:null}catch(e){return null}};
const dev=()=>{try{return(window.PSettings&&PSettings.dev&&PSettings.dev())||{}}catch(e){return{}}};
const prefs=()=>Object.assign({tool:'pen',color:0,touch:false},dev().ink||{});
const setPrefs=p=>{try{window.PSettings&&PSettings.setDev&&PSettings.setDev({ink:Object.assign(prefs(),p)})}catch(e){}};
const enc=pts=>{let o=[],px=0,py=0;for(let i=0;i<pts.length;i+=3){const x=pts[i],y=pts[i+1],p=pts[i+2];o.push((x-px).toString(36)+','+(y-py).toString(36)+','+p);px=x;py=y}return o.join(' ')};
const dec=s=>{const o=[];let x=0,y=0;if(!s)return o;for(const t of s.split(' ')){const a=t.split(',');x+=parseInt(a[0],36);y+=parseInt(a[1],36);o.push(x,y,parseInt(a[2],10)||5)}return o};
const isDark=()=>{const m=/^#?([0-9a-f]{6})$/i.exec((getComputedStyle(document.documentElement).getPropertyValue('--bg')||'').trim());if(!m)return matchMedia('(prefers-color-scheme: dark)').matches;const n=parseInt(m[1],16);return(((n>>16)&255)*299+((n>>8)&255)*587+(n&255)*114)/1000<128};
const colorOf=c=>PAL[isDark()?'dark':'light'][c]||PAL.light[0];
window.PrismMerge=window.PrismMerge||{};
window.PrismMerge.ink=(l,r)=>{try{const a=JSON.parse(l),b=JSON.parse(r);return((b&&b.t)||0)>((a&&a.t)||0)?r:l}catch(e){return l||r}};
const scrollParent=el=>{for(let n=el.parentElement;n&&n!==document.body;n=n.parentElement){const o=getComputedStyle(n).overflowY;if((o==='auto'||o==='scroll')&&n.scrollHeight>n.clientHeight+1)return n}return null};
const toast_=m=>{try{window.toast&&toast(m)}catch(e){}};
let pend=new Set();const lastOn={};
const flushAll=()=>{pend.forEach(f=>f());pend.clear()};
addEventListener('pagehide',flushAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAll()});

/* ---------- one drawing surface ---------- */
function Surface(wrap,kind,id,o){
  o=o||{};const key=keyOf(kind,id);let strokes=[],undo=[],redo=[],on=!!o.always||!!lastOn[key],cur=null,unit=1,W=0,H=0,dpr=1,timer=0,bytes=0,tapState=null;
  const cv=document.createElement('canvas');cv.className='ink-cv';cv.setAttribute('aria-hidden','true');wrap.appendChild(cv);
  const ctx=cv.getContext('2d');
  const load=()=>{const d=rd(key);strokes=(d?d.s:[]).map(s=>({k:s[0],c:s[1],w:s[2],e:s[3],pts:dec(s[3])}));bytes=d?JSON.stringify(d).length:0};
  load();
  const snap=()=>strokes.slice();
  const save=()=>{clearTimeout(timer);timer=0;pend.delete(save);const d={v:1,t:Date.now(),s:strokes.map(s=>[s.k,s.c,s.w,s.e])};if(o.meta)d.m=o.meta;const str=JSON.stringify(d);bytes=str.length;try{localStorage.setItem('prism.'+key,str)}catch(e){toast_('Could not save the drawing: device storage is full')}ui.sync()};
  const later=()=>{clearTimeout(timer);pend.add(save);timer=setTimeout(save,350)};
  const fit=()=>{const r=wrap.getBoundingClientRect();W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';unit=W/1000;redraw()};
  const strokeStyle=(s)=>{const hi=s.k===1;ctx.strokeStyle=colorOf(s.c);ctx.fillStyle=ctx.strokeStyle;ctx.globalAlpha=hi?.36:1;ctx.lineCap=hi?'butt':'round';ctx.lineJoin='round'};
  const drawStroke=(s,from)=>{const p=s.pts,n=p.length/3;if(!n)return;strokeStyle(s);const base=s.w*unit*(s.k===1?1:1);
    if(s.k===1){ctx.lineWidth=base;ctx.beginPath();ctx.moveTo(p[0]*unit,p[1]*unit);for(let i=1;i<n;i++)ctx.lineTo(p[i*3]*unit,p[i*3+1]*unit);if(n===1)ctx.lineTo(p[0]*unit+.1,p[1]*unit);ctx.stroke();ctx.globalAlpha=1;return}
    if(n===1){ctx.beginPath();ctx.arc(p[0]*unit,p[1]*unit,base*(.35+p[2]/9*1.1)/2,0,6.3);ctx.fill();return}
    for(let i=Math.max(1,from||1);i<n;i++){const pr=(p[i*3+2]+p[i*3-1])/18;ctx.lineWidth=base*(.35+pr*1.1);ctx.beginPath();ctx.moveTo(p[i*3-3]*unit,p[i*3-2]*unit);ctx.lineTo(p[i*3]*unit,p[i*3+1]*unit);ctx.stroke()}ctx.globalAlpha=1};
  const redraw=()=>{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);strokes.forEach(s=>drawStroke(s));if(cur)drawStroke(cur)};
  const ro=window.ResizeObserver?new ResizeObserver(()=>{if(!wrap.isConnected)return;const r=wrap.getBoundingClientRect();if(Math.round(r.width)!==W||Math.round(r.height)!==H)fit()}):null;ro&&ro.observe(wrap);
  const mo=new MutationObserver(()=>redraw());mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','style']});
  if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener&&matchMedia('(prefers-color-scheme: dark)').addEventListener('change',redraw);
  /* geometry */
  const pt=e=>{const r=cv.getBoundingClientRect();return[Math.round((e.clientX-r.left)/unit),Math.round((e.clientY-r.top)/unit)]};
  const dseg=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));const x=ax+t*dx-px,y=ay+t*dy-py;return Math.sqrt(x*x+y*y)};
  const hit=(s,x,y,r)=>{const p=s.pts,n=p.length/3,rr=r+s.w/2;if(n===1)return Math.hypot(p[0]-x,p[1]-y)<=rr;for(let i=1;i<n;i++)if(dseg(x,y,p[i*3-3],p[i*3-2],p[i*3],p[i*3+1])<=rr)return true;return false};
  const erase=(x,y)=>{const r=18/unit/1,keep=strokes.filter(s=>!hit(s,x,y,r));if(keep.length!==strokes.length){strokes=keep;redraw();return true}return false};
  /* input */
  const mayDraw=e=>e.pointerType==='pen'||(prefs().touch&&(e.pointerType==='touch'||e.pointerType==='mouse'));
  const toolFor=e=>(e.pointerType==='pen'&&(e.buttons&32))?'er':prefs().tool;
  let erased=false,eraseSnap=null,scrollY=0,tapSX=0,tapSY=0,tapMoved=0,tapT=0;
  const down=e=>{if(!on)return;
    if(!mayDraw(e)){if(e.pointerType==='touch'||e.pointerType==='mouse'){if(e.pointerType==='mouse'&&e.button!==0)return;tapState={id:e.pointerId,type:e.pointerType};scrollY=e.clientY;tapSX=e.clientX;tapSY=e.clientY;tapMoved=0;tapT=Date.now();try{cv.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()}return}
    if(cur||tapState&&tapState.drawing)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
    const tool=toolFor(e);tapState={id:e.pointerId,drawing:true};
    if(tool==='er'){eraseSnap=snap();erased=false;const[x,y]=pt(e);if(erase(x,y))erased=true;tapState.er=true;return}
    if(strokes.length>=MAXS||bytes>MAXB){tapState=null;toast_('This page is full. Undo, erase or clear something to keep drawing.');return}
    const hi=tool==='hi',[x,y]=pt(e),pr=e.pointerType==='pen'&&e.pressure>0?e.pressure:.5;
    cur={k:hi?1:0,c:prefs().color,w:hi?BASE_W[1]:BASE_W[0]*(e.pointerType==='pen'?1:1.2),pts:[x,y,Math.max(0,Math.min(9,Math.round(pr*9)))]};
    cur.w=hi?16:cur.w;redraw()};
  const move=e=>{if(!tapState||tapState.id!==e.pointerId)return;
    if(!tapState.drawing){const dy=e.clientY-scrollY;tapMoved=Math.max(tapMoved,Math.hypot(e.clientX-tapSX,e.clientY-tapSY));if(tapState.type==='touch'&&Math.abs(dy)>=1){const sp=scrollParent(wrap);if(sp)sp.scrollTop-=dy;else window.scrollBy(0,-dy);scrollY=e.clientY}e.preventDefault();return}
    e.preventDefault();const list=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];const evs=list.length?list:[e];
    if(tapState.er){evs.forEach(ev=>{const[x,y]=pt(ev);if(erase(x,y))erased=true});return}
    if(!cur)return;let from=cur.pts.length/3-1;
    evs.forEach(ev=>{const[x,y]=pt(ev),n=cur.pts.length,lx=cur.pts[n-3],ly=cur.pts[n-2];if(Math.abs(x-lx)<1&&Math.abs(y-ly)<1)return;const pr=ev.pointerType==='pen'&&ev.pressure>0?ev.pressure:.5;cur.pts.push(x,y,Math.max(0,Math.min(9,Math.round(pr*9))))});
    if(cur.k===1)redraw();else{ctx.setTransform(dpr,0,0,dpr,0,0);drawStroke(cur,Math.max(1,from))}};
  const up=e=>{if(!tapState||tapState.id!==e.pointerId)return;const st=tapState;tapState=null;try{cv.releasePointerCapture(e.pointerId)}catch(_){}
    if(!st.drawing){if(e.type==='pointerup'&&tapMoved<10&&Date.now()-tapT<700){const x=e.clientX,y=e.clientY;const pe0=cv.style.pointerEvents;cv.style.pointerEvents='none';let t=document.elementFromPoint(x,y);cv.style.pointerEvents=pe0;if(t&&t!==cv){const c=t.closest('button,a,input,select,textarea,label,summary,[role=button],[data-a]')||t;try{c.click();if(/^(INPUT|TEXTAREA|SELECT)$/.test(c.tagName))c.focus()}catch(_){}}}return}
    if(st.er){if(erased){undo.push(eraseSnap);redo=[];later();ui.sync()}eraseSnap=null;return}
    if(!cur)return;const s=cur;cur=null;if(e.type==='pointercancel'&&s.pts.length<6){redraw();return}
    s.e=enc(s.pts);undo.push(snap());if(undo.length>60)undo.shift();redo=[];strokes.push(s);redraw();later();ui.sync()};
  cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('contextmenu',e=>{if(on)e.preventDefault()});
  /* tool bar */
  const ui={bar:null,sync(){}};
  const api={key,get on(){return on},get count(){return strokes.length},
    setOn(v){on=!!v;if(!o.always)lastOn[key]=on;wrap.classList.toggle('ink-on',on);cv.style.pointerEvents=on?'auto':'none';cv.style.touchAction=on?'none':'auto';ui.sync()},
    undo(){if(!undo.length)return;redo.push(snap());strokes=undo.pop();redraw();later();ui.sync()},
    redo(){if(!redo.length)return;undo.push(snap());strokes=redo.pop();redraw();later();ui.sync()},
    clear(){if(!strokes.length)return;undo.push(snap());redo=[];strokes=[];redraw();later();ui.sync()},
    canUndo:()=>undo.length>0,canRedo:()=>redo.length>0,redraw,fit,flush(){if(timer)save()},
    destroy(){api.flush();ro&&ro.disconnect();mo.disconnect()},ui};
  /* another device changed this drawing: pick up its strokes (keeping any of mine not yet saved), unless a stroke is mid-air */
  const onMerged=e=>{const ks=e.detail&&e.detail.keys;if(!ks||!ks.includes('prism.'+key))return;
    if(!document.body.contains(cv)){document.removeEventListener('prism:merged',onMerged);return}
    if(timer||pend.has(save)){const ext=rd(key),have=new Set(strokes.map(x=>x.e));if(ext)ext.s.forEach(x=>{if(!have.has(x[3]))strokes.push({k:x[0],c:x[1],w:x[2],e:x[3],pts:dec(x[3])})});later()}
    else load();undo=[];redo=[];try{redraw();ui.sync()}catch(x){}};
  document.addEventListener('prism:merged',onMerged);const _d=api.destroy;api.destroy=()=>{document.removeEventListener('prism:merged',onMerged);_d()};
  api.setOn(on);fit();return api}

/* ---------- toolbar ---------- */
function Bar(S,o){
  const bar=document.createElement('div');bar.className='ink-bar'+(o.always?' always':'');bar.setAttribute('role','toolbar');bar.setAttribute('aria-label',o.label||'Drawing tools');
  const P=prefs();
  const sw=COLORS.map((c,i)=>`<button type="button" class="ink-sw" data-c="${i}" aria-label="${c[1]}" aria-pressed="${P.color===i}"></button>`).join('');
  bar.innerHTML=`${o.always?`<span class="ink-ttl">✍️ ${o.title||'Handwriting'}</span>`:`<button type="button" class="ink-draw btn ghost" data-i="draw" aria-pressed="false">✏️ <span>Draw</span></button>`}
   <span class="ink-tools"><span class="ink-g" role="group" aria-label="Tool">${TOOLS.map(t=>`<button type="button" class="ink-t" data-t="${t[0]}" aria-pressed="${P.tool===t[0]}" aria-label="${t[1]}" title="${t[1]}">${t[2]}<span class="ink-l">${t[1]}</span></button>`).join('')}</span>
   <span class="ink-g" role="group" aria-label="Colour">${sw}</span>
   <span class="ink-g"><button type="button" class="ink-t" data-i="undo" aria-label="Undo" title="Undo">↶<span class="ink-l">Undo</span></button><button type="button" class="ink-t" data-i="redo" aria-label="Redo" title="Redo">↷<span class="ink-l">Redo</span></button><button type="button" class="ink-t" data-i="clear" aria-label="Clear drawing" title="Clear (undoable)">🗑<span class="ink-l">Clear</span></button></span>
   <label class="ink-fg"><input type="checkbox" data-i="touch" ${P.touch?'checked':''}> <span>Finger / mouse draws too</span></label></span>
   <span class="ink-hint muted">${o.always?'Pencil writes · finger scrolls':'Draw mode: Pencil draws, finger scrolls. Turn it off to tap and answer.'}</span>`;
  const q=s=>bar.querySelector(s),qa=s=>[...bar.querySelectorAll(s)];
  S.ui.sync=()=>{const on=S.on;bar.classList.toggle('on',on);const d=q('.ink-draw');if(d){d.setAttribute('aria-pressed',on);d.classList.toggle('has',S.count>0&&!on);d.querySelector('span').textContent=on?'Done':'Draw'+(S.count?' ('+S.count+')':'')}
    qa('[data-i=undo]').forEach(b=>b.disabled=!S.canUndo());qa('[data-i=redo]').forEach(b=>b.disabled=!S.canRedo());qa('[data-i=clear]').forEach(b=>b.disabled=!S.count);
    const p=prefs();qa('[data-c]').forEach(b=>b.style.setProperty('--ic',colorOf(+b.dataset.c)));qa('[data-t]').forEach(b=>b.setAttribute('aria-pressed',p.tool===b.dataset.t));qa('[data-c]').forEach(b=>b.setAttribute('aria-pressed',p.color===+b.dataset.c));
    bar.classList.toggle('er',p.tool==='er')};
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.t){setPrefs({tool:b.dataset.t})}
    else if(b.dataset.c){setPrefs({color:+b.dataset.c,tool:prefs().tool==='er'?'pen':prefs().tool})}
    else if(b.dataset.i==='draw')S.setOn(!S.on);
    else if(b.dataset.i==='undo')S.undo();else if(b.dataset.i==='redo')S.redo();else if(b.dataset.i==='clear')S.clear();
    S.ui.sync()});
  bar.addEventListener('change',e=>{if(e.target.dataset.i==='touch'){setPrefs({touch:e.target.checked});S.ui.sync()}});
  S.ui.bar=bar;S.ui.sync();return bar}


/* ---------- export: strokes -> SVG, and the list of saved handwriting notes ---------- */
const esc_=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* data = the stored {v:1,s:[...]} object. opts: dark (use the dark palette, transparent background), bg (fill colour), size (true = width/height attributes). Returns '' when empty. */
function toSVG(data,opts){opts=opts||{};if(!data||!Array.isArray(data.s)||!data.s.length)return '';
  const pal=PAL[opts.dark?'dark':'light'];let mn=1e9,mx=-1e9,body='';
  const strokes=data.s.map(a=>({k:a[0],c:a[1],w:a[2],pts:dec(a[3])})).filter(s=>s.pts.length);
  strokes.forEach(s=>{for(let i=0;i<s.pts.length;i+=3){const y=s.pts[i+1];if(y<mn)mn=y;if(y>mx)mx=y}});
  if(mn>mx)return '';
  const y0=Math.max(0,Math.floor(mn-30)),h=Math.max(120,Math.ceil(mx+30)-y0);
  strokes.forEach(s=>{const p=s.pts,n=p.length/3,col=pal[s.c]||pal[0];let d='M'+p[0]+' '+p[1];
    if(n===1)d+='l.1 0';for(let i=1;i<n;i++)d+='L'+p[i*3]+' '+p[i*3+1];
    let pr=0;for(let i=0;i<n;i++)pr+=p[i*3+2];pr/=n*9;
    const hi=s.k===1,w=hi?s.w:s.w*(.35+pr*1.1);
    body+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w.toFixed(2)}" stroke-linecap="${hi?'butt':'round'}" stroke-linejoin="round"${hi?' stroke-opacity=".36"':''}/>`});
  const sz=opts.size?` width="1000" height="${h}"`:'';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y0} 1000 ${h}"${sz} role="img" aria-label="${esc_(opts.label||'Handwriting')}">${opts.bg?`<rect x="0" y="${y0}" width="1000" height="${h}" fill="${opts.bg}"/>`:''}${body}</svg>`}
/* Every saved prism.ink.<kind>.* drawing: [{key,t,n,m,data}] newest first. */
function listInk(kind){const out=[],pre=PRE+(kind?kind+'.':'');
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(pre))continue;const d=rd(k.slice(6));if(d&&d.s.length)out.push({key:k.slice(6),t:+d.t||0,n:d.s.length,m:d.m||null,data:d})}
  return out.sort((a,b)=>b.t-a.t)}

/* ---------- public API ---------- */
const live=new Set();
const gc=()=>live.forEach(s=>{if(!s.wrap.isConnected){s.s.destroy();live.delete(s)}});
const PrismInk={
  keyOf,has(kind,id){const d=rd(keyOf(kind,id));return !!(d&&d.s.length)},
  /* Put a drawing layer over an existing element (figure box, question card). Draw mode starts off. */
  attach(host,kind,id,o){o=o||{};if(!host||!host.parentNode||!document.documentElement.classList.contains('pad')&&!o.force)return null;gc();
    const wrap=document.createElement('div');wrap.className='ink-wrap';host.parentNode.insertBefore(wrap,host);wrap.appendChild(host);
    const S=Surface(wrap,kind,id,o),bar=Bar(S,o);wrap.parentNode.insertBefore(bar,wrap);live.add({s:S,wrap});return S},
  /* A dedicated writing pad (notes sheet). Always in draw mode; only the pen draws unless the finger switch is on. */
  pad(container,kind,id,o){o=Object.assign({always:true,title:'Handwriting'},o||{});if(!container||!document.documentElement.classList.contains('pad')&&!o.force)return null;gc();
    const box=document.createElement('div');box.className='ink-padbox';const wrap=document.createElement('div');wrap.className='ink-wrap ink-pad';wrap.setAttribute('role','img');wrap.setAttribute('aria-label','Handwriting area');
    box.appendChild(wrap);container.appendChild(box);const S=Surface(wrap,kind,id,o),bar=Bar(S,o);box.insertBefore(bar,wrap);live.add({s:S,wrap});return S},
  svg:toSVG,list:listInk,dark:isDark,flush:flushAll,_enc:enc,_dec:dec};
window.PrismInk=PrismInk;
})();
