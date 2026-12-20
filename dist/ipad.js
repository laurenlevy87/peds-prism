/* Peds Prism iPad layout: marks touch devices at tablet width (html.pad) and turns Topics, Notes and Practice into side-by-side panes. */
(function(){'use strict';
const MQ=matchMedia('(min-width:768px) and (pointer:coarse)'),root=document.documentElement;
const set=()=>root.classList.toggle('pad',MQ.matches);set();
MQ.addEventListener?MQ.addEventListener('change',set):MQ.addListener&&MQ.addListener(set);
const el=(t,c)=>{const e=document.createElement(t);e.className=c;return e};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
let lastTopic=null;
function topics(arg){
  const v=document.querySelector('.v-topics'),list=v&&v.querySelector('.tlist');if(!list||v.querySelector('.pad-split'))return;
  const split=el('div','pad-split pad-topics'),L=el('div','pad-l'),R=el('div','pad-r');R.setAttribute('aria-live','polite');
  list.parentNode.insertBefore(split,list);L.appendChild(list);split.append(L,R);
  const cards=[...list.querySelectorAll('details.tcard')];cards.forEach(d=>d.removeAttribute('open'));
  let card=null,body=null;
  const upd=()=>{if(!card||!body)return;const c=[...body.querySelectorAll('input[type=checkbox][data-k]')],n=c.filter(x=>x.checked).length,m=card.querySelector('.tmeta .muted');if(m)m.textContent=m.textContent.replace(/\d+\/\d+ done/,n+'/'+c.length+' done');const bar=card.querySelector('.tbar i');if(bar)bar.style.width=(c.length?100*n/c.length:0)+'%'};
  const select=d=>{if(!d)return;if(card&&body)card.appendChild(body);
    if(card)card.classList.remove('sel');card=d;body=d.querySelector('.tbody');d.classList.add('sel');lastTopic=d.id.replace(/^tp-/,'');
    cards.forEach(x=>x.querySelector('summary').setAttribute('aria-current',x===d?'true':'false'));
    const ico=d.querySelector('.tico'),nm=d.querySelector('.tmeta b'),mu=d.querySelector('.tmeta .muted'),weak=d.querySelector('.weak');
    R.innerHTML='';const h=el('div','pad-dh');h.style.setProperty('--c',getComputedStyle(d).getPropertyValue('--c'));
    h.innerHTML=`<span class="tico">${ico?ico.innerHTML:''}</span><div><h2>${esc(nm?nm.textContent:'')}</h2><div class="muted">${esc(mu?mu.textContent.split(' · ')[0]:'')} ${weak?'<span class="weak">FOCUS</span>':''}</div></div>`;
    R.append(h,body);R.scrollTop=0};
  list.addEventListener('click',e=>{const s=e.target.closest('summary');if(!s)return;e.preventDefault();select(s.parentNode);if(innerWidth<1024)R.scrollIntoView({block:'nearest'})});
  R.addEventListener('change',upd);
  select((arg&&document.getElementById('tp-'+arg))||(lastTopic&&document.getElementById('tp-'+lastTopic))||cards[0])}
function notes(){
  const v=document.querySelector('.v-notes'),top=v&&v.querySelector('.pn-top');if(!top||v.querySelector('.pad-split'))return;
  const split=el('div','pad-split pad-notes'),L=el('div','pad-l'),R=el('div','pad-r');
  top.parentNode.insertBefore(split,top);split.append(L,R);
  [top,v.querySelector('#pn-fl'),v.querySelector('#pn-tg'),v.querySelector('#pn-ls')].forEach(n=>n&&L.appendChild(n));
  v.querySelectorAll('.pn-opt').forEach(n=>R.appendChild(n));
  const tip=el('div','card pn-opt pad-tip');tip.innerHTML='<h3>Handwriting</h3><div class="muted">Open the 📝 button on any topic, figure or practice question for a handwriting pad. On an iPad, the Apple Pencil writes there and your finger scrolls. Use ✏️ Draw to annotate figures and questions directly.</div>';R.appendChild(tip)}
/* practice: question left, notes + figure right; drawing layer over the question card */
function q(root_,id,label,fig){
  const old=root_.querySelector('.qb-side');old&&old.remove();
  const card=root_.querySelector('.qb-q');if(!card||!root.classList.contains('pad'))return;
  const side=el('aside','card qb-side');side.setAttribute('aria-label','Notes and figure for this question');
  const N=(window.PNotes?PNotes.list().filter(n=>n.k==='q'&&n.r===id).sort((a,b)=>b.u-a.u):[]);
  side.innerHTML=`<h3>Notes${window.PrismInk&&PrismInk.has('note','q:'+id)?' <small class="muted">· handwriting saved</small>':''}</h3>${N.length?N.slice(0,3).map(n=>`<div class="qs-n">${esc(n.t.length>200?n.t.slice(0,200)+'…':n.t)}</div>`).join(''):'<div class="muted">No notes on this question yet.</div>'}
   <div class="qs-act">${window.PNotes?PNotes.btn('q',id,label,{cls:'btn',word:'Notes & handwriting'}):''}</div>
   <h3 class="qs-h">Figure</h3>${fig?`<button class="btn ghost" data-a="fig" data-f="${esc(fig.id)}">🧩 ${esc(fig.name.length>46?fig.name.slice(0,44)+'…':fig.name)}</button>`:'<div class="muted">A related interactive figure appears here after you check your answer, when one fits.</div>'}
   <h3 class="qs-h">Draw on the question</h3><div class="muted">Tap ✏️ Draw above the question to underline, circle or strike with the Apple Pencil. Drawings stay with this question.</div>`;
  const prog=root_.querySelector('.qb-prog');(prog||card).after(side);
  if(window.PrismInk)PrismInk.attach(card,'q',id)}
function after(t,arg){if(!root.classList.contains('pad'))return;try{if(t==='topics')topics(arg);else if(t==='notes')notes()}catch(e){console.warn('pad layout',e)}}
window.PrismPad={after,q,topics,notes};
})();
