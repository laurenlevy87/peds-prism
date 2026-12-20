/* Private notes (M3): topic, figure, question and general notes. Stored in prism.notes so account sync carries them. */
(function(){
const K='notes',MAXT=2000;
const TY={topic:['🗂️','Topic'],fig:['🧩','Figure'],q:['✅','Question'],gen:['📝','General']};
const rd=()=>{const a=LS.get(K,[]);return Array.isArray(a)?a.filter(n=>n&&n.id&&typeof n.t==='string'):[]};
let DRAW=null;const wr=a=>{LS.set(K,a);refresh();if(DRAW&&document.getElementById('pn-ls'))DRAW()};
const uid=()=>'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const attr=s=>esc(String(s==null?'':s));
const normTags=s=>[...new Set(String(s||'').split(/[,\n]/).map(x=>x.trim().toLowerCase().replace(/^#+/,'').replace(/\s+/g,'-').slice(0,24)).filter(Boolean))].slice(0,8);
const fmtD=t=>new Date(t).toLocaleDateString([], {month:'short',day:'numeric',year:'numeric'});
const forRef=(k,r)=>rd().filter(n=>n.k===k&&(n.r||'')===(r||'')).sort((a,b)=>b.u-a.u);
const count=(k,r)=>rd().filter(n=>n.k===k&&(n.r||'')===(r||'')).length;
function add(o){if(o&&o.k==='q'&&o.r&&(!o.l||o.l==='Practice question')&&window.QB&&QB.lbl){const L=QB.lbl(o.r);if(L)o.l=L}const t=(o.t||'').trim().slice(0,MAXT);if(!t)return null;const now=Date.now(),n={id:uid(),k:TY[o.k]?o.k:'gen',r:o.r||'',l:(o.l||'').slice(0,120),t,g:normTags(Array.isArray(o.g)?o.g.join(','):o.g),c:now,u:now};const a=rd();a.push(n);wr(a);return n}
function upd(id,o){const a=rd(),n=a.find(x=>x.id===id);if(!n)return;if(o.t!=null)n.t=String(o.t).trim().slice(0,MAXT);if(o.g!=null)n.g=normTags(Array.isArray(o.g)?o.g.join(','):o.g);n.u=Date.now();wr(a)}
function del(id){wr(rd().filter(n=>n.id!==id))}
/* tiny safe renderer: **bold**, *italic*, "- " bullets, line breaks */
function rt(t){const inl=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>');
  const L=String(t).split('\n');let o='',i=0;while(i<L.length){if(/^\s*[-•]\s+/.test(L[i])){o+='<ul>';while(i<L.length&&/^\s*[-•]\s+/.test(L[i]))o+='<li>'+inl(L[i++].replace(/^\s*[-•]\s+/,''))+'</li>';o+='</ul>'}else if(!L[i].trim()){i++}else{let p=[];while(i<L.length&&L[i].trim()&&!/^\s*[-•]\s+/.test(L[i]))p.push(inl(L[i++]));o+='<p>'+p.join('<br>')+'</p>'}}return o}
/* ---------- buttons ---------- */
function btn(k,r,l,o){o=o||{};const n=count(k,r),w=o.word||'Notes';return `<button type="button" class="${o.cls||'mini'} pn-btn${n?' has':''}" data-pn data-k="${attr(k)}" data-r="${attr(r)}" data-l="${attr(l)}" data-w="${attr(w)}" aria-label="${attr(w)} for ${attr(l)}${n?', '+n+' saved':''}">📝 ${esc(w)}${n?' ('+n+')':''}</button>`}
function refresh(){document.querySelectorAll('[data-pn]').forEach(b=>{const n=count(b.dataset.k,b.dataset.r),w=b.dataset.w||'Notes';b.textContent='📝 '+w+(n?' ('+n+')':'');b.classList.toggle('has',!!n)});document.querySelectorAll('.pn-bar').forEach(e=>{const x=document.createElement('div');x.innerHTML=bar();e.replaceWith(x.firstChild||document.createComment(''))})}
/* ---------- sheet ---------- */
let SH=null;
function sheet(k,r,l){closeSheet(true);const ty=TY[k]||TY.gen;let edit=null;
  const ov=document.createElement('div');ov.className='pn-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Notes: '+l);
  ov.innerHTML=`<div class="pn-sh"><div class="pn-hd"><div><b>${ty[0]} ${esc(l||'Note')}</b><div class="muted">${ty[1]} note · private, saved on this device and synced to your account</div></div><button class="pn-x" data-pnx aria-label="Close">✕</button></div><div class="pn-list" id="pn-l"></div>
  <div class="pn-comp"><textarea id="pn-t" rows="4" maxlength="${MAXT}" placeholder="Write a note. **bold**, *italic* and “- ” bullets work." aria-label="Note text"></textarea>
  <input id="pn-g" type="text" placeholder="Tags, separated by commas (optional)" aria-label="Tags" autocapitalize="none" autocomplete="off"><div class="pn-sug" id="pn-s"></div>
  <div class="pn-act"><button class="btn" id="pn-save">Save note</button><button class="btn ghost" id="pn-cancel" hidden>Cancel edit</button><button class="lnk" data-pnall>All notes ›</button></div></div></div>`;
  document.body.appendChild(ov);document.documentElement.classList.add('pn-lock');SH={ov,k,r,l};if(window.PrismInk){const h=document.createElement('div');h.className='pn-ink';ov.querySelector('#pn-l').after(h);PrismInk.pad(h,'note',k+':'+r,{title:'Handwriting',meta:{k,r,l}})}
  const $$=s=>ov.querySelector(s);
  const list=()=>{const L=forRef(k,r);$$('#pn-l').innerHTML=L.length?L.map(n=>`<div class="pn-n" data-id="${n.id}"><div class="pn-nb">${rt(n.t)}</div><div class="pn-nm">${n.g.map(g=>`<span class="pn-tag">#${esc(g)}</span>`).join('')}<span class="muted">${fmtD(n.u)}</span><span class="pn-na"><button class="lnk" data-ed="${n.id}">Edit</button><button class="lnk" data-dl="${n.id}">Delete</button></span></div></div>`).join(''):'<div class="muted pn-empty">No notes here yet.</div>';
    const T=allTags().filter(t=>!normTags($$('#pn-g').value).includes(t)).slice(0,8);$$('#pn-s').innerHTML=T.map(t=>`<button type="button" class="chip pn-sg" data-sg="${attr(t)}">#${esc(t)}</button>`).join('')};
  const reset=()=>{edit=null;$$('#pn-t').value='';$$('#pn-g').value='';$$('#pn-save').textContent='Save note';$$('#pn-cancel').hidden=true;list()};
  const save=()=>{const t=$$('#pn-t').value.trim();if(!t)return false;if(edit)upd(edit,{t,g:$$('#pn-g').value});else add({k,r,l,t,g:$$('#pn-g').value});return true};
  ov.onclick=e=>{const b=e.target.closest('button');if(e.target===ov){closeSheet();return}if(!b)return;
    if('pnx' in b.dataset)closeSheet();
    else if('pnall' in b.dataset){closeSheet();go('notes')}
    else if(b.id==='pn-save'){if(save()){toast('Note saved');reset()}else $$('#pn-t').focus()}
    else if(b.id==='pn-cancel')reset();
    else if(b.dataset.ed){const n=rd().find(x=>x.id===b.dataset.ed);if(n){edit=n.id;$$('#pn-t').value=n.t;$$('#pn-g').value=n.g.join(', ');$$('#pn-save').textContent='Update note';$$('#pn-cancel').hidden=false;$$('#pn-t').focus()}}
    else if(b.dataset.dl){if(confirm('Delete this note?')){del(b.dataset.dl);if(edit===b.dataset.dl)edit=null;reset()}}
    else if(b.dataset.sg){const g=normTags($$('#pn-g').value);g.push(b.dataset.sg);$$('#pn-g').value=g.join(', ');list()}};
  ov.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeSheet()}else if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&e.target.id==='pn-t'){e.preventDefault();$$('#pn-save').click()}});
  SH.flush=()=>{if($$('#pn-t').value.trim()&&save())toast('Note saved')};
  list();setTimeout(()=>$$('#pn-t').focus({preventScroll:true}),30)}
function closeSheet(quiet){if(!SH)return;const s=SH;SH=null;try{s.flush&&s.flush()}catch{}try{window.PrismInk&&PrismInk.flush()}catch{}s.ov.remove();document.documentElement.classList.remove('pn-lock');refresh();if(DRAW&&document.getElementById('pn-ls'))DRAW()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pn]');if(b){e.preventDefault();e.stopPropagation();sheet(b.dataset.k,b.dataset.r,b.dataset.l);return}
  const t=e.target.closest&&e.target.closest('[data-pn-tg]');if(t){const on=!aiOn();LS.set('notesai',{on});refresh();if(window.toast)toast(on?'Tutor will use your notes':'Tutor will not use your notes');const c=document.getElementById('pn-ai');if(c)c.checked=on;return}
  const a=e.target.closest&&e.target.closest('[data-pn-all]');if(a){e.preventDefault();go('notes')}},true);
/* ---------- tutor context ---------- */
const aiOn=()=>{const s=LS.get('notesai',{on:true});return !s||s.on!==false};
const STOP=new Set('what when with that this from have does your about which there their they them then than into over under between after before during should would could while where whom whose also each most more some such only very been being were will just like make made many much need needs used uses using test tests case cases child children infant infants patient patients year years month months week weeks days answer question'.split(' '));
const tok=s=>[...new Set(String(s||'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>(w.length>=4||(w.length===3&&/^[a-z]{3}$/.test(w)&&!STOP.has(w)&&/[bcdfghjklmnpqrstvwxz]{2}/.test(w)))&&!STOP.has(w)))];
const stem=w=>w.length>5?w.slice(0,5):w;
function relevant(text,max){max=max||4;const out={text:'',used:[],n:0};if(!aiOn())return out;const all=rd();if(!all.length)return out;
  const qt=tok(text);if(!qt.length)return out;const qs=new Set(qt.map(stem));
  let topicBoost={},figBoost={};
  try{if(typeof TOPICS!=='undefined')TOPICS.forEach(t=>{const tt=new Set(tok(t.name+' '+(t.sub||[]).join(' ')).map(stem));let h=0;qs.forEach(w=>{if(tt.has(w))h++});if(h>=2||(h>=1&&qt.some(w=>w.length>=7&&tt.has(stem(w)))))topicBoost[t.id]=Math.min(4,h+1)});
    if(typeof FIGS!=='undefined')FIGS.forEach(f=>{try{if(f.k&&f.k.test(text)){figBoost[f.id]=3;topicBoost[f.topic]=(topicBoost[f.topic]||0)+1}}catch{}})}catch{}
  const sc=all.map(n=>{const lt=new Set(tok(n.l+' '+n.g.join(' ')).map(stem)),bt=new Set(tok(n.t).map(stem));let s=0;qs.forEach(w=>{if(lt.has(w))s+=2;if(bt.has(w))s+=1});
    if(n.k==='topic'&&topicBoost[n.r])s+=topicBoost[n.r];if(n.k==='fig'&&figBoost[n.r])s+=figBoost[n.r];if(n.k==='q'&&n.r&&topicBoost[n.r])s+=1;return{n,s}}).filter(x=>x.s>=2).sort((a,b)=>b.s-a.s||b.n.u-a.n.u).slice(0,max);
  if(!sc.length)return out;let tot=0,L=[];
  sc.forEach(({n})=>{const line=`- [${TY[n.k][1]}: ${n.l||'note'}] ${n.t.replace(/\s+/g,' ').slice(0,450)}${n.g.length?' (tags: '+n.g.join(', ')+')':''}`;if(tot+line.length>1800)return;tot+=line.length;L.push(line);out.used.push({id:n.id,l:n.l||TY[n.k][1]+' note'})});
  out.text=L.join('\n');out.n=out.used.length;return out}
function bar(){const n=rd().length;if(!n)return '<span class="pn-bar" hidden></span>';const on=aiOn();
  return `<div class="pn-bar${on?'':' off'}" role="status"><span>📝 ${on?'Tutor is using your notes':'Tutor notes are off'} <small>· ${n} saved</small></span><button type="button" class="lnk" data-pn-tg>${on?'Turn off':'Turn on'}</button></div>`}
function usedHtml(u){if(!u||!u.length)return '';return `<div class="pn-used">📝 <b>Used your notes:</b> ${[...new Set(u.map(x=>x.l))].map(esc).join(' · ')} <small>(${u.length} note${u.length>1?'s':''})</small> <button type="button" class="lnk" data-pn-all>View</button></div>`}
/* ---------- legacy per-question notes from the practice bank ---------- */
function migrate(ST,BYID,dName,save){try{let ch=0;Object.keys(ST||{}).forEach(id=>{const s=ST[id];if(s&&s.note&&String(s.note).trim()){const q=BYID&&BYID.get(id);let l='Question '+id;try{if(q)l=(dName(q.domain)+' · '+(q.subtopic||q.topic||'')).replace(/ · $/,'')}catch{}
    const a=rd();if(!a.some(n=>n.id==='q-'+id)){a.push({id:'q-'+id,k:'q',r:id,l,t:String(s.note).slice(0,MAXT),g:[],c:Date.now(),u:Date.now()});LS.set(K,a)}delete s.note;ch++}});if(ch&&save)save()}catch(e){}}
/* ---------- Notes screen ---------- */
const NS={q:'',k:'all',tag:''};
function allTags(){const m={};rd().forEach(n=>n.g.forEach(t=>m[t]=(m[t]||0)+1));return Object.keys(m).sort((a,b)=>m[b]-m[a]||a.localeCompare(b))}
function filt(){const q=NS.q.trim().toLowerCase(),ws=q.split(/\s+/).filter(Boolean);return rd().filter(n=>(NS.k==='all'||n.k===NS.k)&&(!NS.tag||n.g.includes(NS.tag))&&(!ws.length||ws.every(w=>(n.t+' '+n.l+' '+n.g.join(' ')).toLowerCase().includes(w)))).sort((a,b)=>b.u-a.u)}
/* ---------- handwriting (Apple Pencil / pen) ---------- */
const b64=t=>btoa(unescape(encodeURIComponent(t)));
function hwAll(){if(!window.PrismInk||!PrismInk.list)return[];const lab={},ref={};
  try{rd().forEach(n=>{const id=PrismInk.keyOf('note',n.k+':'+(n.r||''));lab[id]=lab[id]||n.l||(TY[n.k]||TY.gen)[1];ref[id]=ref[id]||{k:n.k,r:n.r||''}});
    if(typeof TOPICS!=='undefined')TOPICS.forEach(t=>{const id=PrismInk.keyOf('note','topic:'+t.id);lab[id]=lab[id]||t.name;ref[id]=ref[id]||{k:'topic',r:t.id}});
    const g=PrismInk.keyOf('note','gen:');lab[g]=lab[g]||'General note';ref[g]=ref[g]||{k:'gen',r:''}}catch{}
  return PrismInk.list('note').map(x=>{const m=x.m||ref[x.key]||null;return Object.assign(x,{k:m?m.k:'',r:m?m.r:'',l:(x.m&&x.m.l)||lab[x.key]||'Handwritten note'})})}
function hwFilt(){if(NS.tag)return[];const q=NS.q.trim().toLowerCase(),ws=q.split(/\s+/).filter(Boolean);return hwAll().filter(h=>(NS.k==='all'||h.k===NS.k)&&(!ws.length||ws.every(w=>h.l.toLowerCase().includes(w)||'handwriting'.includes(w))))}
const hwSVG=(h,o)=>PrismInk.svg(h.data,Object.assign({label:'Handwriting: '+h.l},o||{}));
function hwItem(h){const ty=TY[h.k];const open=ty&&(h.k==='topic'||h.k==='fig'||h.k==='gen'||h.k==='q');
  return `<article class="card pn-card pn-hw" data-hw="${attr(h.key)}"><div class="pn-ch"><span class="pn-lbl s">✍️ ${esc(h.l)}</span><span class="muted">${fmtD(h.t)} · ${h.n} stroke${h.n===1?'':'s'}</span></div><div class="pn-hwimg">${hwSVG(h,{dark:PrismInk.dark()})}</div><div class="pn-nm"><span class="muted">Handwriting</span><span class="pn-na">${open&&h.k!=='q'?`<button class="lnk" data-hwo="${attr(h.key)}">Open</button>`:''}<button class="lnk" data-hws="${attr(h.key)}">Download SVG</button></span></div></article>`}
const hwBlob=(name,svg)=>dlFile(name,'image/svg+xml',svg);
function toMD(L,H){const gr={};L.forEach(n=>{(gr[n.k]=gr[n.k]||[]).push(n)});let o=`# Peds Prism notes\n\nExported ${new Date().toLocaleDateString()} · ${L.length} note${L.length===1?'':'s'}\n`;
  ['topic','fig','q','gen'].forEach(k=>{if(!gr[k])return;o+=`\n## ${TY[k][1]} notes\n`;const by={};gr[k].forEach(n=>{(by[n.l||'(no title)']=by[n.l||'(no title)']||[]).push(n)});Object.keys(by).sort().forEach(l=>{o+=`\n### ${l}\n`;by[l].sort((a,b)=>a.c-b.c).forEach(n=>{o+=`\n${n.t}\n\n*${new Date(n.u).toISOString().slice(0,10)}${n.g.length?' · '+n.g.map(g=>'#'+g).join(' '):''}*\n`})})});if(H&&H.length){o+=`\n## Handwriting\n`;H.forEach(h=>{o+=`\n### ${h.l}\n\n![Handwriting: ${h.l.replace(/[\[\]]/g,'')}](data:image/svg+xml;base64,${b64(hwSVG(h,{bg:'#ffffff',size:true}))})\n\n*${new Date(h.t).toISOString().slice(0,10)} · ${h.n} stroke${h.n===1?'':'s'}*\n`})}return o}
function dlFile(name,mime,text){const u=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000)}
function item(n){const ty=TY[n.k]||TY.gen;const go_=n.k==='topic'||n.k==='fig';
  return `<article class="card pn-card" data-id="${n.id}"><div class="pn-ch">${go_?`<button class="pn-lbl" data-open="${n.k}:${attr(n.r)}">${ty[0]} ${esc(n.l||ty[1])} ›</button>`:`<span class="pn-lbl s">${ty[0]} ${esc(n.l||ty[1])}</span>`}<span class="muted">${fmtD(n.u)}</span></div><div class="pn-nb">${rt(n.t)}</div><div class="pn-nm">${n.g.map(g=>`<button class="pn-tag" data-tg="${attr(g)}">#${esc(g)}</button>`).join('')}<span class="pn-na"><button class="lnk" data-ed="${n.id}">Edit</button><button class="lnk" data-dl="${n.id}">Delete</button></span></div></article>`}
window.notes=function(arg){V.className='v-notes';
  const draw=()=>{const L=filt(),all=rd(),T=allTags(),ty=['all','topic','fig','q','gen'],HW=hwFilt(),hwn=hwAll().length;
    $('#pn-fl').innerHTML=ty.map(k=>`<button class="chip${NS.k===k?' on':''}" data-ty="${k}" aria-pressed="${NS.k===k}">${k==='all'?'All':TY[k][0]+' '+TY[k][1]}${k==='all'?' <small>'+all.length+'</small>':' <small>'+all.filter(n=>n.k===k).length+'</small>'}</button>`).join('');
    $('#pn-tg').innerHTML=T.length?T.map(t=>`<button class="chip${NS.tag===t?' on':''}" data-tg="${attr(t)}" aria-pressed="${NS.tag===t}">#${esc(t)}</button>`).join(''):'';
    $('#pn-ls').innerHTML=(L.length||HW.length)?L.map(item).join('')+(HW.length?`<h3 class="pn-hwh">✍️ Handwriting <small class="muted">${HW.length}</small></h3>`+HW.map(hwItem).join(''):''):`<div class="card empty"><div class="big">📝</div><b>${all.length?'No notes match':'No notes yet'}</b><div class="muted">${all.length?'Try a different search or clear the filters.':'Add a note from any topic, figure or practice question (look for the 📝 button), or write a general one above.'}</div></div>`;
    $('#pn-cnt').textContent=(L.length===all.length?all.length+' note'+(all.length===1?'':'s'):L.length+' of '+all.length)+(hwn?' · '+hwn+' handwritten':'')};
  const topics=(typeof TOPICS!=='undefined'?TOPICS:[]);
  V.innerHTML=`<div class="card pn-top"><div class="pn-sr"><input id="pn-q" type="search" placeholder="Search your notes" aria-label="Search notes" value="${attr(NS.q)}" enterkeyhint="search"><span class="muted" id="pn-cnt"></span></div>
   <div class="pn-new"><label class="sr" for="pn-ref">Attach to</label><select id="pn-ref" aria-label="Attach new note to"><option value="gen:">📝 General note</option>${topics.map(t=>`<option value="topic:${attr(t.id)}">🗂️ ${esc(t.name)}</option>`).join('')}</select><button class="btn" id="pn-add">＋ New note</button></div></div>
   <div class="pn-fl" id="pn-fl" role="group" aria-label="Filter by type"></div><div class="pn-fl" id="pn-tg" role="group" aria-label="Filter by tag"></div>
   <div id="pn-ls"></div>
   <div class="card pn-opt"><h3>Tutor and your notes</h3><label class="pn-sw"><input type="checkbox" id="pn-ai" ${aiOn()?'checked':''}><span><b>Let the tutor use my notes</b><small class="muted">When on, the few notes that best match your question are sent with it, so Prism can refer to them and correct them gently. Turn off to keep notes out of tutor requests. You will always see which notes were used.</small></span></label></div>
   <div class="card pn-opt"><h3>Export and backup</h3><div class="row"><button class="btn ghost" id="pn-md">⬇ Markdown</button><button class="btn ghost" id="pn-js">⬇ JSON</button><button class="btn ghost" id="pn-cp">Copy Markdown</button><button class="btn ghost" id="pn-im">⬆ Import JSON</button></div><input type="file" id="pn-file" accept="application/json,.json" hidden><div class="muted pn-small">Notes sync with your account on every device you sign in on. Export is for your own backup.</div></div>`;
  DRAW=draw;draw();
  $('#pn-q').oninput=e=>{NS.q=e.target.value;draw()};
  $('#pn-ai').onchange=e=>{LS.set('notesai',{on:e.target.checked});refresh()};
  $('#pn-add').onclick=()=>{const [k,r]=$('#pn-ref').value.split(':');const t=topics.find(x=>x.id===r);sheet(k,r||'',k==='gen'?'General note':(t?t.name:'Note'))};
  V.onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.ty){NS.k=b.dataset.ty;draw()}
    else if(b.dataset.tg){NS.tag=NS.tag===b.dataset.tg?'':b.dataset.tg;draw()}
    else if(b.dataset.open){const [k,r]=b.dataset.open.split(':');go(k==='topic'?'topics':'figures',r)}
    else if(b.dataset.ed){const n=rd().find(x=>x.id===b.dataset.ed);if(n)sheet(n.k,n.r,n.l||TY[n.k][1])}
    else if(b.dataset.dl){if(confirm('Delete this note?')){del(b.dataset.dl);draw()}}
    else if(b.dataset.hwo){const h=hwAll().find(x=>x.key===b.dataset.hwo);if(h)sheet(h.k,h.r,h.l)}
    else if(b.dataset.hws){const h=hwAll().find(x=>x.key===b.dataset.hws);if(h){dlFile('peds-prism-handwriting-'+(h.l.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'note')+'.svg','image/svg+xml',hwSVG(h,{bg:'#ffffff',size:true}));toast('SVG downloaded')}}
    else if(b.id==='pn-md'){const L=filt(),H=hwFilt();if(!L.length&&!H.length)return toast('Nothing to export');dlFile('peds-prism-notes.md','text/markdown',toMD(L,H));toast('Markdown downloaded')}
    else if(b.id==='pn-js'){const L=rd(),H=hwAll();if(!L.length&&!H.length)return toast('Nothing to export');dlFile('peds-prism-notes.json','application/json',JSON.stringify({app:'peds-prism',v:1,exported:new Date().toISOString(),notes:L,handwriting:H.map(h=>({key:h.key,k:h.k,r:h.r,l:h.l,t:h.t,s:h.data.s,svg:hwSVG(h,{bg:'#ffffff',size:true})}))},null,1));toast('JSON downloaded')}
    else if(b.id==='pn-cp'){const L=filt();if(!L.length)return toast('Nothing to copy');(navigator.clipboard?navigator.clipboard.writeText(toMD(L)):Promise.reject()).then(()=>toast('Copied')).catch(()=>toast('Copy failed. Use the Markdown download instead.'))}
    else if(b.id==='pn-im')$('#pn-file').click()};
  $('#pn-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text());const L=Array.isArray(j)?j:j.notes;if(!Array.isArray(L))throw 0;let hwn=0;
      if(!Array.isArray(j)&&Array.isArray(j.handwriting)&&window.PrismInk)j.handwriting.forEach(h=>{try{if(!h||!Array.isArray(h.s)||!h.s.length||h.s.length>1500||!/^[a-z0-9]{1,5}$/.test(String(h.k||'')))return;const key='prism.'+PrismInk.keyOf('note',h.k+':'+String(h.r||''));if(h.k!=='gen'&&!TY[h.k])return;const cur=(()=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}})();const t=+h.t||Date.now();
        const have=new Set(((cur&&cur.s)||[]).map(x=>x.join('|')));const add=h.s.filter(x=>Array.isArray(x)&&x.length===4&&typeof x[0]==='number'&&typeof x[1]==='number'&&typeof x[2]==='number'&&typeof x[3]==='string'&&/^[0-9a-z, -]*$/.test(x[3])&&x[3].length<20000&&!have.has(x.join('|')));if(!add.length)return;
        localStorage.setItem(key,JSON.stringify({v:1,t:Math.max(t,(cur&&+cur.t)||0),s:((cur&&cur.s)||[]).concat(add),m:{k:h.k,r:String(h.r||'').slice(0,60),l:String(h.l||'').slice(0,120)}}));hwn++}catch{}});const a=rd(),by=new Map(a.map(n=>[n.id,n]));let add_=0,up=0;
      L.forEach(n=>{if(!n||typeof n.t!=='string'||!n.t.trim())return;const c={id:String(n.id||uid()).slice(0,40),k:TY[n.k]?n.k:'gen',r:String(n.r||'').slice(0,60),l:String(n.l||'').slice(0,120),t:n.t.slice(0,MAXT),g:normTags((n.g||[]).join?n.g.join(','):''),c:+n.c||Date.now(),u:+n.u||Date.now()};const o=by.get(c.id);if(!o){a.push(c);by.set(c.id,c);add_++}else if(c.u>o.u){Object.assign(o,c);up++}});
      wr(a);toast(`Imported ${add_} new${up?', '+up+' updated':''}${hwn?', '+hwn+' handwriting':''}`);draw()}catch{toast('That file is not a Peds Prism notes export')}}};
window.PNotes={list:rd,forRef,count,add,upd,del,btn,sheet,close:closeSheet,relevant,bar,usedHtml,aiOn,migrate,refresh,toMD};
})();
