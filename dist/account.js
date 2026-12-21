// Peds Prism accounts: landing, sign up/log in, server sync. Free for everyone.
(()=>{
const $=(h)=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api=async(p,body,m)=>{const r=await fetch(p,{method:m||(body?'POST':'GET'),credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{}if(!r.ok){const e=new Error(j.error||('Error '+r.status));e.status=r.status;throw e}return j};
const S={user:null,ent:null};
const LOGO='<svg viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="230" fill="#4f39e8"/><g transform="translate(512 512) scale(0.97) translate(-512 -512) translate(0 86)"><path d="M130 570L352 490" stroke="#ffffff" stroke-width="34" fill="none" pathLength="1"/><path d="M668 400L850 300" stroke="#ff6a55" stroke-width="27" fill="none" pathLength="1"/><circle cx="850" cy="300" r="34" fill="#ff6a55"/><path d="M672 432L880 425" stroke="#ffc23e" stroke-width="27" fill="none" pathLength="1"/><circle cx="880" cy="425" r="34" fill="#ffc23e"/><path d="M676 466L850 545" stroke="#17d1b2" stroke-width="27" fill="none" pathLength="1"/><circle cx="850" cy="545" r="34" fill="#17d1b2"/><g><polygon points="520,150 215,705 540,500" fill="#cdc6fc"/><polygon points="520,150 805,683 540,500" fill="#ffffff"/><polygon points="215,705 805,683 540,500" fill="#17d1b2"/><g fill="#ffffff"><rect x="501" y="553" width="48" height="128" rx="5"/><rect x="461" y="593" width="128" height="48" rx="5"/></g></g></g></svg>';

function landing(){
  if(document.getElementById('ac-land'))return;
  const canClose=true;
  const el=$(`<div class="ac-ov" id="ac-land" role="dialog" aria-label="Peds Prism — sign up"><div class="ac-wrap">
  <div class="ac-nav"><div class="ac-logo">${LOGO}<span>Peds Prism</span></div><span class="sp"></span>
   ${canClose?'<button class="btn ghost" data-a="close">Open app</button>':''}${S.user?'':'<button class="btn ghost" data-a="login">Log in</button>'}</div>
  <section class="ac-hero"><div>
   <span class="ac-chip" >ABP General Pediatrics</span><span class="ac-chip" >AI tutor</span>
   <h1>Pass peds boards with a tutor that explains it <span class="ac-grad">every way you need.</span></h1>
   <p class="lead">Plain summaries, analogies, mechanisms, diagrams and narrated videos for every ABP topic. Turn your own notes into flashcards and quizzes in seconds.</p>
   <div class="ac-cta"><button class="btn" data-a="signup">Create a free account</button><button class="btn ghost" data-a="close">Open the app</button></div>
   <div class="ac-note">An account keeps your progress and Studio library synced across devices.</div></div>
   <div class="ac-mock" aria-hidden="true"><div><span class="ac-chip" style="background:var(--accent);color:#fff">Plain summary</span><span class="ac-chip" style="background:var(--s2)">Analogy</span><span class="ac-chip" style="background:var(--s2)">Mechanism</span><span class="ac-chip" style="background:var(--s2)">Video</span></div>
    <div class="ac-bubble me">Explain tumor lysis syndrome</div>
    <div class="ac-bubble"><b>Cells burst, contents flood the blood.</b> Potassium, phosphate and uric acid rise; phosphate binds calcium, so calcium falls.<br><br>• <b>Rasburicase</b> for high risk (check G6PD first)<br>• Hyperhydrate; don't alkalinize</div>
    <div class="ac-bubble" style="display:flex;gap:10px;align-items:center"><span style="font-size:26px">🎬</span><span><b>Narrated video</b><br><small style="color:var(--mu)">5 scenes · 1 min</small></span></div></div>
  </section>
  <section class="ac-feats">
   ${[['🧠','rgba(139,92,246,.18)','AI tutor, 10 ways','Summary, analogy, mechanism, mnemonic, compare table, vignette, pearls, diagram, video and quick-check.'],
     ['📚','rgba(236,72,153,.18)','Studio for your notes','Upload a PDF, paste notes or snap slides. Get flashcards, quizzes and notes made for you.'],
     ['🧩','rgba(245,158,11,.2)','Interactive figures','Bilirubin curves, febrile infant pathway, fetal circulation, TLS cascade and more.'],
     ['🎥','rgba(20,184,166,.18)','Real video lessons','Free lessons from OPENPediatrics, PedsCases, Ninja Nerd and others, by topic.'],
     ['📅','rgba(59,130,246,.18)','Study plan to exam day','A week-by-week plan to your exam, weak areas first.'],
     ['☁️','rgba(255,107,91,.18)','Synced everywhere','Progress and your library follow you from phone to laptop.']]
     .map(f=>`<div class="ac-feat"><div class="ic">${f[0]}</div><h3>${f[2]}</h3><p>${f[3]}</p></div>`).join('')}
  </section>
  <div class="ac-foot">© 2026 Lauren Levy · Peds Prism™. All rights reserved. Peds Prism is not affiliated with or endorsed by the American Board of Pediatrics, UWorld, or Pediatric Board Review. Educational use only.<br>For medical education and exam prep only, not medical advice. Not affiliated with or endorsed by the American Board of Pediatrics.<br><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a><a href="/terms.html#disclaimer">Disclaimer</a></div>
  </div></div>`);
  el.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;const k=a.dataset.a;
    if(k==='close')closeLanding();else authModal(k)});
  document.body.appendChild(el);document.documentElement.style.overflow='hidden';
}
function closeLanding(){const l=document.getElementById('ac-land');if(l)l.remove();document.documentElement.style.overflow='';if(location.pathname==='/welcome')history.replaceState(null,'','/')}

function authModal(mode){
  document.querySelector('.ac-modal')?.remove();
  const su=mode==='signup';
  const m=$(`<div class="ac-modal"><form class="ac-card" novalidate>
   <h2>${su?'Create your account':'Welcome back'}</h2><p class="sub">${su?'Save and sync your progress.':'Log in to Peds Prism.'}</p>
   ${su?'<label for="ac-n">Name</label><input id="ac-n" type="text" autocomplete="name" placeholder="Dr. Jane Doe">':''}
   <label for="ac-e">Email</label><input id="ac-e" type="email" autocomplete="email" required>
   <label for="ac-p">Password</label><input id="ac-p" type="password" autocomplete="${su?'new-password':'current-password'}" minlength="8" required placeholder="${su?'At least 8 characters':''}">
   ${su?'<label class="chk"><input type="checkbox" id="ac-ag"> <span>I agree to the <a href="/terms.html" target="_blank">Terms</a> and <a href="/privacy.html" target="_blank">Privacy Policy</a>, and understand this is for exam prep, not medical advice.</span></label>':''}
   <button class="btn" type="submit">${su?'Create account':'Log in'}</button><div class="ac-err" role="alert"></div>
   <div class="ac-sw">${su?'Have an account? <a data-sw="login">Log in</a>':'New here? <a data-sw="signup">Create an account</a>'}</div>
   <div class="ac-sw"><a data-sw="x">Cancel</a></div></form></div>`);
  m.addEventListener('click',e=>{const s=e.target.closest('[data-sw]');if(s){s.dataset.sw==='x'?m.remove():authModal(s.dataset.sw)}else if(e.target===m)m.remove()});
  m.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const err=m.querySelector('.ac-err'),b=m.querySelector('button[type=submit]');err.textContent='';b.disabled=true;
    try{const j=await api('/api/auth/'+(su?'signup':'login'),{email:m.querySelector('#ac-e').value,password:m.querySelector('#ac-p').value,name:su?m.querySelector('#ac-n').value:undefined,agree:su?m.querySelector('#ac-ag').checked:undefined});
      S.user=j.user;S.ent=j.ent;lvGate();m.remove();closeLanding();render();await syncNow(true);}
    catch(x){err.textContent=x.message;b.disabled=false}});
  document.body.appendChild(m);m.querySelector(su?'#ac-n':'#ac-e').focus();
}

function render(){
  acctButton();
}
async function logout(){await api('/api/auth/logout',{}).catch(()=>{});S.user=null;S.ent=null;location.reload()}
function toast(t){const x=$(`<div class="ac-banner" style="position:fixed;left:0;right:0;bottom:90px;top:auto;z-index:990;margin:0 auto;max-width:480px;border-radius:14px">${esc(t)}</div>`);document.body.appendChild(x);setTimeout(()=>x.remove(),3800)}

function acctButton(){/* the account lives in More and Settings; the header stays logo, search and settings */}
function acctSheet(){
  if(!S.user){landing();return}
  const e=S.ent||{},u=S.user;
  const status={owner:'Owner',comp:'Member',member:'Member'}[e.reason]||'Member';
  const m=$(`<div class="ac-modal"><div class="ac-card"><h2>Your account</h2><p class="sub">${esc(u.email)}</p>
   <div class="ac-bubble"><b>Account:</b> ${esc(status)}</div>
   <div class="ac-bubble"><b>Sync:</b> <span id="ac-sy">${esc(syncState())}</span></div>
   <button class="btn ghost" data-a="sync">Sync now</button><button class="btn ghost" data-a="out">Log out</button>
   <div class="ac-sw"><a href="/terms.html">Terms</a> · <a href="/privacy.html">Privacy</a> · <a href="#" data-a="fb">Feedback</a> · <a data-a="x">Close</a></div></div></div>`);
  m.addEventListener('click',async ev=>{const a=ev.target.closest('[data-a]');if(ev.target===m||(a&&a.dataset.a==='x'))return m.remove();if(!a)return;
    if(a.dataset.a==='fb'){ev.preventDefault();m.remove();if(typeof go==='function')go('feedback');return}if(a.dataset.a==='sync'){await syncNow(true);m.querySelector('#ac-sy').textContent=syncState()}else if(a.dataset.a==='out')logout()});
  document.body.appendChild(m);
}

// ---------- Sync: localStorage prism.* + IndexedDB prism-studio/sets <-> /api/sync (merge engine in sync.js) ----------
const PS=window.PrismSync||null;
let syncing=null,again=false,pushT=0,lastRun=0,dirty=false,backoff=0;
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('prism-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('sets',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const getSets=async()=>{try{const d=await idb();return await new Promise(r=>{const q=d.transaction('sets').objectStore('sets').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}catch{return[]}};
const putSets=async a=>{if(!a.length)return;const d=await idb();await new Promise(r=>{const t=d.transaction('sets','readwrite');a.forEach(s=>t.objectStore('sets').put(s));t.oncomplete=r;t.onerror=r})};
const delSets=async a=>{if(!a.length)return;const d=await idb();await new Promise(r=>{const t=d.transaction('sets','readwrite');a.forEach(i=>t.objectStore('sets').delete(i));t.oncomplete=r;t.onerror=r})};
const setSig=a=>(a||[]).map(s=>s.id+':'+(s.mod||0)).sort().join('|');
const setdel=()=>{try{return JSON.parse(localStorage.getItem('prism.setdel')||'{}')||{}}catch{return{}}};
/* Server storage (Workers KV) is eventually consistent: a read right after another device saved can return the older snapshot for up to about a minute.
   Rules that keep that safe: (1) remember the newest snapshot stamp this device has seen or written; a pull that is older than that is "lagging", so wait and re-pull instead of merging/pushing on top of it;
   (2) never push unless the merged result differs from what the server returned; (3) pushes are spaced out and capped per day (KV free tier is about 1,000 writes a day for the whole app).
   Items are only ever removed by a tombstone, so even a lagging overwrite heals itself the next time the other device syncs. */
const LS=localStorage,SEEN='psync.seen',PUSHD='psync.pushes',MINGAP=30000,DAILY=250;
const seenGet=()=>{try{const o=JSON.parse(LS.getItem(SEEN)||'null');return o&&S.user&&o.u===S.user.email?+o.at||0:0}catch{return 0}};
const seenSet=at=>{try{if(S.user&&at>seenGet())LS.setItem(SEEN,JSON.stringify({u:S.user.email,at}))}catch{}};
const today=()=>new Date().toISOString().slice(0,10);
const pushInfo=()=>{try{const o=JSON.parse(LS.getItem(PUSHD)||'{}');return o.d===today()?o:{d:today(),n:0,last:0}}catch{return{d:today(),n:0,last:0}}};
const pushNote=()=>{const o=pushInfo();o.n++;o.last=Date.now();try{LS.setItem(PUSHD,JSON.stringify(o))}catch{}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* one round: pull, merge, push if anything differs from the server. Retries when another device saved in between. */
async function cycle(manual){
  const changed=[];let setsChanged=false,deferred=false;
  for(let i=0;i<4;i++){
    let srv=await api('/api/sync');
    for(let w=0,waits=[3000,8000,20000];srv.at<seenGet()&&w<waits.length;w++){await sleep(waits[w]);srv=await api('/api/sync')}
    if(srv.at<seenGet())try{LS.removeItem(SEEN)}catch{}
    seenSet(srv.at||0);
    const ch=PS.mergeRemote(srv);changed.push(...ch);if(ch.length)try{document.dispatchEvent(new CustomEvent('prism:merged',{detail:{keys:ch}}))}catch(e){}
    const loc=await getSets(),m=PS.mergeSets(loc,srv.sets||[],setdel());
    await putSets(m.put);await delSets(m.del);if(m.put.length||m.del.length)setsChanged=true;
    const pl=PS.payload(),sets=m.sets;
    const mine=PS.stable({ls:pl.ls,meta:pl.meta,sets:setSig(sets)});
    const theirs=PS.stable({ls:srv.ls||{},meta:srv.meta||{},sets:setSig(srv.sets)});
    if(mine===theirs)break;
    const pi=pushInfo();
    if(pi.n>=DAILY){PS.setState('paused');deferred='paused';break}
    if(!manual&&Date.now()-pi.last<MINGAP){deferred='wait';break}
    try{const r=await api('/api/sync',{ls:pl.ls,meta:pl.meta,sets,ifAt:srv.at||0},'PUT');pushNote();seenSet(r.at||0);break}
    catch(e){if(e.status===409&&i<3)continue;throw e}}
  return{changed,setsChanged,deferred}}
async function syncNow(manual){
  if(!PS)return false;
  if(!S.user){PS.setState('guest');return false}
  if(syncing){again=true;return syncing}
  if(!manual&&Date.now()-lastRun<4000)return false;
  if(!manual&&backoff>Date.now())return false;
  lastRun=Date.now();dirty=false;
  syncing=(async()=>{
    PS.setState('syncing');
    try{const r=await cycle(manual);backoff=0;if(r.deferred==='paused'){}else PS.setState('ok');
      if(r.deferred==='wait'){dirty=true;clearTimeout(pushT);pushT=setTimeout(()=>syncNow(),MINGAP)}
      if(r.changed.length||r.setsChanged){PS.refresh(r.changed.length?r.changed:['prism.sets']);return true}
      return false}
    catch(e){if(e.status===429)backoff=Date.now()+90000;if(e.status===401){S.user=null;S.ent=null}
      PS.setState(navigator.onLine===false?'offline':'fail',e.message);return false}
    finally{syncing=null;if(again){again=false;setTimeout(()=>syncNow(),1500)}}})();
  return syncing}
const schedule=()=>{if(!S.user)return;dirty=true;clearTimeout(pushT);pushT=setTimeout(()=>syncNow(),8000)};
if(PS){PS.onDirty(schedule);
  setInterval(()=>{if(S.user&&document.visibilityState==='visible')syncNow()},60000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow();else if(dirty)syncNow(true)});
  addEventListener('focus',()=>syncNow());
  addEventListener('online',()=>syncNow(true));
  addEventListener('offline',()=>{if(S.user)PS.setState('offline')});
  addEventListener('pagehide',()=>{if(dirty&&S.user)syncNow(true)});
  /* after a change on this device, ask for a sync soon after studying sets change too (they live in IndexedDB) */
  document.addEventListener('prism:setchanged',schedule)}
const syncState=()=>PS?PS.label():'';
const lastAtF=()=>PS?(PS.state.at||0):0;

function lvGate(){const u=S.user;if(!(u&&u.features&&u.features.levyExport)||window.PrismLevy||document.getElementById('lv-js'))return;
  const sc=document.createElement('script');sc.id='lv-js';sc.src='/api/feature/levy.js';sc.onload=()=>{const sb=document.getElementById('st-body'),lb=document.getElementById('sl-body');
    if(sb&&window.PSettings)PSettings.render(sb.parentElement);else if(lb&&window.PrismLog)PrismLog.render(lb.parentElement)};document.head.appendChild(sc)}
async function boot(){
  try{const j=await api('/api/auth/me');S.user=j.user;S.ent=j.ent;}catch{}
  lvGate();
  const q=new URLSearchParams(location.search);
  render();
  if(location.pathname==='/welcome'||q.has('welcome'))landing();
  if(S.user)syncNow(true);else if(PS)PS.setState('guest');
}
async function delAccount(pw){await api('/api/auth/delete',{password:pw});S.user=null;S.ent=null;render()}
window.PrismAccount={open:()=>acctSheet(),landing,user:()=>S.user,ent:()=>S.ent,state:syncState,lastAt:lastAtF,
  login:()=>authModal('login'),signup:()=>authModal('signup'),logout,del:delAccount,
  sync:async()=>{if(!S.user)return false;return !!(await syncNow(true))},
  /* sign out without wiping the server copy, then run fn (used before clearing this device) */
  async detach(){await api('/api/auth/logout',{}).catch(()=>{});S.user=null;S.ent=null;clearTimeout(pushT);dirty=false}};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot();
})();
