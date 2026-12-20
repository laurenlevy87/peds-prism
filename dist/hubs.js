/* Peds Prism: line icons + the three navigation hubs (Learn, Plan, More). Every destination is an existing view; nothing is removed. */
(function(){
const P={
home:'<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>',
practice:'<path d="M5 12.5 10 17.5 19 7"/><rect x="3.5" y="3.5" width="17" height="17" rx="4"/>',
learn:'<path d="M3 8.5 12 4l9 4.5-9 4.5z"/><path d="M7 11v4.5c1.4 1.4 3.2 2 5 2s3.6-.6 5-2V11"/>',
plan:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
more:'<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
tutor:'<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 10h8M8 13h5"/>',
chat:'<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H11l-4 3v-3H6a2 2 0 0 1-2-2z"/>',
topics:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
figures:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
video:'<rect x="3.5" y="5" width="17" height="14" rx="3.5"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>',
studio:'<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5"/><path d="M5 15v3a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18v-3"/>',
notes:'<path d="M6 3.5h9l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M9 12h6M9 15.5h4"/>',
resources:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/>',
settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>',
hours:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.2l2.6 1.6M9.5 3h5"/>',
studylog:'<path d="M8 6h11M8 12h11M8 18h11"/><circle cx="4.5" cy="6" r=".9"/><circle cx="4.5" cy="12" r=".9"/><circle cx="4.5" cy="18" r=".9"/>',
progress:'<path d="M4 19.5V10M10 19.5V5M16 19.5v-7M21 19.5H3"/>',
tips:'<path d="M9 18h6M10 21h4M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3.5z"/>',
updates:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
feedback:'<path d="M4 5h16v11H9l-5 4z"/>',
account:'<circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c.8-3.8 3.9-6 7.5-6s6.7 2.2 7.5 6"/>',
sync:'<path d="M20 11a8 8 0 0 0-14.3-4.3L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.3L20 15.5M20 20v-4.5h-4.5"/>',
chev:'<path d="m9 5 7 7-7 7"/>',
star:'<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
redo:'<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4L4.5 8.8M4.5 4v4.8H9.3"/>'};
const ic=(n,c)=>`<svg class="ic ${c||''}" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]||''}</svg>`;
window.PIcon=ic;
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const row=(r)=>`<button class="lrow" ${r.go?`data-go="${r.go}"`:''}${r.act?` data-act="${r.act}"`:''}>${ic(r.i)}<span class="lt"><b>${E(r.t)}</b><span class="muted">${E(r.d)}</span></span>${r.badge?`<span class="lbadge">${E(r.badge)}</span>`:''}${ic('chev','lch')}</button>`;
function hub(V,cls,groups){V.className='v-hub '+cls;V.innerHTML=groups.map(g=>`<section class="lgrp">${g.h?`<h2 class="lh">${E(g.h)}</h2>`:''}<div class="llist">${g.rows.map(row).join('')}</div></section>`).join('');
  V.onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;e.stopPropagation();({video:()=>{setMode('video');go('tutor');toast('Video mode on. Ask a topic and it plays with narration.')},acct:()=>window.PrismAccount&&PrismAccount.open(),survey:()=>go('feedback')})[b.dataset.act]()}}
const nFig=()=>typeof FIGS!=='undefined'?FIGS.length:120;
document.addEventListener('prism:syncstate',()=>{const b=document.querySelector('.v-more [data-act="acct"] .muted'),u=window.PrismAccount&&PrismAccount.user();if(b&&u&&window.PrismSync)b.textContent=u.email+' · '+PrismSync.label()});
window.PrismHubs={
 learn(){hub(V,'v-learn',[{rows:[
  {i:'topics',t:'Topics',d:`ABP content outline, ${TOPICS.length} areas with checklists`,go:'topics'},
  {i:'figures',t:'Figures',d:`${nFig()} interactive figures by body system`,go:'figures'},
  {i:'notes',t:'Printables',d:'Free printable study sheets for every ABP subject',go:'printables'},
  {i:'tutor',t:'Ask the tutor',d:'Any question, explained 11 ways',go:'tutor'},
  {i:'video',t:'Videos',d:'Short narrated scenes on high-yield topics',act:'video'},
  {i:'chat',t:'Tutor chat',d:'A conversation that cites your uploads',go:'chat'}]}])},
 planhub(){hub(V,'v-planhub',[{rows:[
  {i:'plan',t:'Study plan',d:'Week-by-week schedule from your exam date',go:'plan'},
  {i:'hours',t:'Study Hours',d:'Timer, weekly pace and accuracy by source',go:'hours'},
  {i:'studylog',t:'Study log',d:'Log UWorld, PREP and other banks, by ABP domain',go:'studylog'},
  {i:'progress',t:'Progress',d:'Outline, accuracy, resources and exam countdown',go:'progress'},
  {i:'tips',t:'Study tips',d:'Evidence-based habits, with the limits of the evidence',go:'tips'}]}])},
 more(){const u=window.PrismAccount&&PrismAccount.user();const seen=LS.get('wnSeen','');const nn=(typeof UPD!=='undefined'?UPD:[]).filter(x=>x.date>seen).length;
  hub(V,'v-more',[{h:'Library',rows:[
   {i:'studio',t:'Study Studio',d:'Upload notes or PDFs into flashcards, quizzes and a tutor',go:'studio'},
   {i:'notes',t:'Notes',d:`${window.PNotes?PNotes.list().length+' saved · ':''}search and export`,go:'notes'},
   {i:'resources',t:'Resources',d:'Every major resource, linked',go:'resources'},
   {i:'updates',t:"What's new",d:'Dated guideline changes, with sources',go:'updates',badge:nn?nn+' new':''}]},
   {h:'You',rows:[
   {i:'settings',t:'Settings',d:'Appearance, text size, tutor voice, study plan and data',go:'settings'},
   {i:'account',t:u?'Account':'Sign in to sync',d:u?u.email+' · '+(window.PrismSync?PrismSync.label():''):'Sign in to sync across devices',act:'acct'}]}]);
  if(!LS.get('feedbackDone',false)&&!LS.get('surveyHide',false)&&window.fbLink)V.insertAdjacentHTML('beforeend',fbLink())}
};
})();
