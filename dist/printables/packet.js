(function(){
const $=s=>document.querySelector(s),E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let IDX=[],SEL={};const DOCS={};
// URL: ?s=adol,renal:2.5  (id = whole subject; id:i.j = chosen topic indexes)
function parse(q){const o={};(q||'').split(',').filter(Boolean).forEach(x=>{const [id,t]=x.split(':');const sh=IDX.find(s=>s.id===id);if(!sh)return;o[id]=t?new Set(t.split('.').map(Number).filter(n=>n>=0&&n<sh.topics.length)):new Set(sh.topics.map((_,i)=>i));if(!o[id].size)delete o[id]});return o}
function enc(){return IDX.filter(s=>SEL[s.id]&&SEL[s.id].size).map(s=>SEL[s.id].size===s.topics.length?s.id:s.id+':'+[...SEL[s.id]].sort((a,b)=>a-b).join('.')).join(',')}
function sync(){const u=new URL(location.href);const v=enc();v?u.searchParams.set('s',v):u.searchParams.delete('s');history.replaceState(null,'',u);
 const nT=Object.values(SEL).reduce((a,s)=>a+s.size,0),nS=Object.values(SEL).filter(s=>s.size).length;$('#pkCount').textContent=nT?`${nS} subject${nS>1?'s':''} · ${nT} topic${nT>1?'s':''}`:'Nothing selected yet';
 IDX.forEach(s=>{const c=document.querySelector(`.pkc[data-id="${s.id}"]`);if(!c)return;const n=SEL[s.id]?SEL[s.id].size:0,cb=c.querySelector('.pkh input');cb.checked=n===s.topics.length;cb.indeterminate=n>0&&n<s.topics.length;c.querySelector('.pkn').textContent=n?`${n}/${s.topics.length} topics`:`${s.topics.length} topics`;c.querySelectorAll('.pkt input').forEach(i=>i.checked=!!(SEL[s.id]&&SEL[s.id].has(+i.value)))});
 ['#pkpv','#pkpr','#pkpv2','#pkpr2','#pkcopy'].forEach(k=>{const b=$(k);if(b)b.disabled=!nT})}
function list(){$('#pkList').innerHTML=IDX.map(s=>`<div class="pkc" data-id="${s.id}" style="--k:${s.c}"><div class="pkh"><label><input type="checkbox" class="pkcat" aria-label="Whole subject: ${E(s.subj)}"><span aria-hidden="true">${s.ico}</span><span>${E(s.subj)}</span></label><span class="pkn"></span><button type="button" class="pkx" aria-expanded="false" aria-controls="pkt-${s.id}" aria-label="Choose topics in ${E(s.subj)}">›</button></div>
 <div class="pkts" id="pkt-${s.id}"><div class="pksel"><button type="button" class="mini" data-all="${s.id}">Select all</button><button type="button" class="mini" data-none="${s.id}">Deselect all</button></div>${s.topics.map((t,i)=>`<label class="pkt"><input type="checkbox" value="${i}"><span>${E(t)}</span></label>`).join('')}</div></div>`).join('');
 $('#pkList').addEventListener('change',e=>{const c=e.target.closest('.pkc');if(!c)return;const id=c.dataset.id,sh=IDX.find(s=>s.id===id);
  if(e.target.classList.contains('pkcat')){if(e.target.checked)SEL[id]=new Set(sh.topics.map((_,i)=>i));else delete SEL[id]}
  else{SEL[id]=SEL[id]||new Set();e.target.checked?SEL[id].add(+e.target.value):SEL[id].delete(+e.target.value);if(!SEL[id].size)delete SEL[id]}sync()});
 $('#pkList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('pkx')){const c=b.closest('.pkc');const o=c.classList.toggle('open');b.setAttribute('aria-expanded',o)}
  const sh=IDX.find(s=>s.id===(b.dataset.all||b.dataset.none));if(b.dataset.all)SEL[sh.id]=new Set(sh.topics.map((_,i)=>i));if(b.dataset.none)delete SEL[sh.id];sync()})}
async function doc(id){if(!DOCS[id]){const r=await fetch(`/printables/${id}.html`);DOCS[id]=new DOMParser().parseFromString(await r.text(),'text/html')}return DOCS[id]}
async function render(){const chosen=IDX.filter(s=>SEL[s.id]&&SEL[s.id].size);const docs=await Promise.all(chosen.map(s=>doc(s.id)));
 const d=new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});let ans='';
 let h=`<section class="pk-cover"><header class="sh"><div class="brand"><span class="logo" aria-hidden="true">📚</span> Peds Prism · Study packet</div><h1>Study packet</h1><p class="meta">${chosen.length} subject${chosen.length>1?'s':''} · ${chosen.reduce((a,s)=>a+SEL[s.id].size,0)} topics · ${d}</p>
 <p class="review" role="note"><b>Clinician review pending.</b> Educational board-prep summary, not patient-care advice. Check current guidelines before clinical use.</p></header>
 <h2>Contents</h2><ol class="pk-toc">${chosen.map(s=>`<li><b>${E(s.subj)}</b>${SEL[s.id].size===s.topics.length?' <small>All topics</small>':''}<small>${[...SEL[s.id]].sort((a,b)=>a-b).map(i=>E(s.topics[i])).join(' · ')}</small></li>`).join('')}<li><b>Answers</b><small>Check-yourself answers for every subject</small></li></ol></section>`;
 chosen.forEach((s,k)=>{const D=docs[k],T=SEL[s.id],full=T.size===s.topics.length,keep=e=>full||T.has(+e.dataset.t);
  const tp=[...D.querySelectorAll('section.tp')].filter(keep).map(e=>e.outerHTML).join('');
  const figs=[...D.querySelectorAll('figure.fig')].filter(keep).map(e=>e.outerHTML).join('');
  const tbl=[...D.querySelectorAll('div.tw')].filter(keep).map(e=>e.outerHTML).join('');
  const mn=[...D.querySelectorAll('.mn li')].filter(keep).map(e=>e.outerHTML).join(''),rf=[...D.querySelectorAll('.rf li')].filter(keep).map(e=>e.outerHTML).join('');
  const qs=[...D.querySelectorAll('.qs li')].filter(keep),an=[...D.querySelectorAll('.ans li')].filter(keep);
  const src=D.querySelector('.srcs');
  h+=`<section class="pk-sheet" style="--k:${s.c}" data-id="${s.id}"><h1 class="pk-h">${s.ico} ${E(s.subj)}</h1>${full?'':`<p class="meta">Selected topics: ${[...T].sort((a,b)=>a-b).map(i=>E(s.topics[i])).join(' · ')}</p>`}
  <h2>Key facts</h2><div class="kf">${tp}</div>${tbl?`<h2>Quick tables</h2>${tbl}`:''}${figs?`<h2>Diagrams and figures</h2>${figs}`:''}
  ${mn||rf?`<div class="two">${mn?`<section class="box mn"><h2>Mnemonics</h2><ul>${mn}</ul></section>`:''}${rf?`<section class="box rf"><h2>Red flags</h2><ul>${rf}</ul></section>`:''}</div>`:''}
  ${qs.length?`<section class="qs"><h2>Check yourself</h2><ol>${qs.map(e=>e.outerHTML).join('')}</ol></section>`:''}${src?src.outerHTML:''}</section>`;
  if(an.length)ans+=`<h3>${E(s.subj)}</h3><ol>${an.map(e=>e.outerHTML).join('')}</ol>`});
 h+=`<section class="pk-ans"><h2>Answers</h2>${ans||'<p class="meta">No check-yourself questions in the chosen topics.</p>'}</section><footer class="sf">© 2026 Peds Prism · Clinician review pending · Not affiliated with the American Board of Pediatrics</footer>`;
 $('#pk').innerHTML=h;$('#pk').querySelectorAll('img').forEach(i=>i.loading='eager');
 await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})))}
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),sa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const hint=()=>{$('#prhint').hidden=false};
async function prPrint(){await render();if(document.fonts)await document.fonts.ready;try{if(typeof window.print!=='function')return hint();window.print();if(ios&&sa)setTimeout(hint,800)}catch(e){hint()}}
async function preview(on){on=on!==false;if(on)await render();$('#pcss').media=on?'all':'print';document.body.classList.toggle('pv',on);scrollTo(0,0);const u=new URL(location.href);on?u.searchParams.set('preview','1'):u.searchParams.delete('preview');history.replaceState(null,'',u)}
window.prPrint=prPrint;window.prPreview=preview;window.pkRender=render;
fetch('/printables.json?v=4').then(r=>r.json()).then(j=>{IDX=j;const q=new URLSearchParams(location.search);SEL=parse(q.get('s'));list();sync();
 ['#pkpv','#pkpv2'].forEach(k=>$(k).onclick=()=>preview(true));['#pkpr','#pkpr2','#pvp'].forEach(k=>$(k).onclick=prPrint);$('#pvx').onclick=()=>preview(false);
 $('#pkAll').onclick=()=>{IDX.forEach(s=>SEL[s.id]=new Set(s.topics.map((_,i)=>i)));sync()};$('#pkNone').onclick=()=>{SEL={};sync()};
 $('#pkcopy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#pkcopy').textContent='✓ Link copied'}catch(e){prompt('Copy this link',location.href)}setTimeout(()=>$('#pkcopy').textContent='🔗 Copy link',1800)};
 window.addEventListener('beforeprint',()=>{if(!$('#pk').innerHTML)render()});
 if(q.get('preview')==='1'&&Object.keys(SEL).length)preview(true);else render();
 if(q.get('print')==='1')addEventListener('load',()=>setTimeout(prPrint,400))});
})();
