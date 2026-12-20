/* Printables: original printable study sheets, one per ABP outline area. Renders the searchable list in the app (#view) and at /printables/. */
(function(){
let L=null,st={q:'',d:''};
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function load(){if(L)return L;const r=await fetch('/printables.json?v=4');L=await r.json();return L}
function card(s,q){const hit=q?s.topics.map((t,i)=>[t,s.slugs[i]]).filter(([t])=>t.toLowerCase().includes(q)):[];
  const tps=(hit.length?hit:s.topics.map((t,i)=>[t,s.slugs[i]]));
  return `<article class="prc" style="--c:${s.c}"><a class="prc-main" href="/printables/${s.id}.html" target="_blank" rel="noopener"><span class="prc-ico" aria-hidden="true">${s.ico||'🖨'}</span><span class="prc-t">${E(s.subj)}</span><span class="prc-m">${s.topics.length} topics · ${s.n} check questions</span></a>
  <div class="prc-acts"><a class="prc-open" href="/printables/${s.id}.html" target="_blank" rel="noopener">Open sheet</a><a class="prc-open prc-pv" href="/printables/${s.id}.html?preview=1" target="${(navigator.standalone||matchMedia('(display-mode: standalone)').matches)?'_self':'_blank'}" rel="noopener" aria-label="Print preview of the ${E(s.subj)} sheet">👁 Preview</a><a class="prc-print" href="/printables/${s.id}.html?print=1" target="${(navigator.standalone||matchMedia('(display-mode: standalone)').matches)?'_self':'_blank'}" rel="noopener" aria-label="Print only the ${E(s.subj)} sheet">🖨 Print</a></div>
  <div class="prc-tags">${tps.map(([t,sl])=>`<a href="/printables/${s.id}.html#${sl}" target="_blank" rel="noopener">${E(t)}</a>`).join('')}</div></article>`}
function draw(root){const q=st.q.trim().toLowerCase(),words=q.split(/\s+/).filter(Boolean);
  const R=L.filter(s=>(!st.d||s.id===st.d)&&words.every(w=>s.txt.includes(w)));
  root.querySelector('.pr-count').textContent=R.length===L.length?`All ${L.length} sheets · ${L.reduce((a,s)=>a+s.topics.length,0)} topics`:`${R.length} of ${L.length} sheets`;
  root.querySelector('.pr-grid').innerHTML=R.length?R.map(s=>card(s,q)).join(''):`<p class="pr-empty">No sheet matches “${E(st.q)}”. Try a broader word, or clear the subject filter.</p>`;
  root.querySelectorAll('.pr-chip').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.d===st.d)))}
async function render(root){root.innerHTML='<div class="pr"><p class="muted">Loading printables…</p></div>';await load();
  root.innerHTML=`<div class="pr"><section class="pr-hero"><h1>Printables</h1><p>Free printable study sheets for ${L.length} ABP subjects: key facts, tables, mnemonics, red flags and check questions with answers at the end.</p><p class="pr-note">Original material · Clinician review pending</p></section>
  <div class="pr-tools"><label class="pr-find"><span class="pr-sr">Search printables</span><input type="search" id="prq" placeholder="Search topics, e.g. Kawasaki, DKA, NNT" autocomplete="off" value="${E(st.q)}"></label></div>
  <div class="pr-chips" role="group" aria-label="Filter by subject"><button class="pr-chip" data-d="">All subjects</button>${L.map(s=>`<button class="pr-chip" data-d="${s.id}" style="--c:${s.c}">${E(s.subj.replace(/ \(.*\)$/,''))}</button>`).join('')}</div>
  <a class="pr-pk" href="/printables/packet.html"><span aria-hidden="true">📚</span><span><b>Build a study packet</b><small>Combine whole subjects or single topics into one printable with a cover and contents</small></span><span aria-hidden="true">›</span></a><p class="pr-count" aria-live="polite"></p><div class="pr-grid"></div></div>`;
  const i=root.querySelector('#prq');i.oninput=()=>{st.q=i.value;draw(root)};
  root.querySelector('.pr-chips').onclick=e=>{const b=e.target.closest('.pr-chip');if(!b)return;st.d=b.dataset.d;draw(root)};draw(root)}
window.PrismPrint={render,load};
if(window.PrismHubs)PrismHubs.printables=()=>{V.className='v-printables';render(V)};
else if(document.getElementById('prroot'))render(document.getElementById('prroot'));
})();
