/* Peds Prism — desktop side panel (>=1100px). Read-only summary of what is already stored on this device. State (open/closed) lives in the unsynced prism.device. */
(function(){
const MQ=window.matchMedia('(min-width:1100px)');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const jp=(k,d)=>{try{const v=JSON.parse(localStorage.getItem('prism.'+k));return v==null?d:v}catch(e){return d}};
const pad=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
let UPD=[],open=false,fromSide=false,t0=0;
const el=document.createElement('aside');el.id='side';el.setAttribute('aria-label','Study side panel');
const tab=document.createElement('button');tab.id='sp-tab';tab.type='button';tab.setAttribute('aria-label','Show side panel');tab.setAttribute('aria-expanded','false');tab.innerHTML='<span aria-hidden="true">‹</span><b>Panel</b>';
const pref=()=>{const d=window.PSettings?PSettings.dev():{};return d.panel};
const want=()=>{const p=pref();return p==='o'?true:p==='c'?false:innerWidth>=1280};
function setOpen(v,save){open=!!v;document.body.classList.toggle('sp-open',open);tab.setAttribute('aria-expanded',String(open));el.setAttribute('aria-hidden',String(!open));if('inert'in el)el.inert=!open;if(save&&window.PSettings)PSettings.setDev({panel:open?'o':'c'})}
/* ---- numbers ---- */
function activity(){const s=new Set();(jp('qlog',[])||[]).forEach(x=>{if(x&&x[4])s.add(ymd(new Date(x[4])))});
  try{(window.PrismHours?PrismHours.sessions():[]).forEach(x=>{if(x.date&&x.min>0)s.add(x.date)})}catch(e){}
  const e=jp('extlog',{rows:[]});((e&&e.rows)||[]).forEach(r=>{if(r&&!r.x&&r.d)s.add(r.d)});return s}
function stats(){const now=new Date(),today=ymd(now),act=activity();
  let st=0,d=new Date(now);const todayOn=act.has(today);if(!todayOn)d.setDate(d.getDate()-1);while(act.has(ymd(d))){st++;d.setDate(d.getDate()-1)}
  const mon=new Date(now);mon.setDate(now.getDate()-((now.getDay()+6)%7));const ms=ymd(mon);
  let min=0;try{(window.PrismHours?PrismHours.sessions():[]).forEach(x=>{if(x.date>=ms&&x.date<=today)min+=x.min||0})}catch(e){}
  let qa=0,qe=0;(jp('qlog',[])||[]).forEach(x=>{if(x&&x[4]&&ymd(new Date(x[4]))===today)qa++});
  ((jp('extlog',{rows:[]})||{}).rows||[]).forEach(r=>{if(r&&!r.x&&r.d===today)qe+=r.n||0});
  const qs=jp('qstate',{}),redo=Object.values(qs||{}).filter(x=>x&&(x.f||x.lc===0||(x.lc===1&&x.cf&&x.cf!=='s'))).length;
  const tl=jp('timeline',{}),ex=/^\d{4}-\d\d-\d\d$/.test(tl.exam||'')?tl.exam:'2027-10-12';const [y,m,dd]=ex.split('-').map(Number);
  const days=Math.round((new Date(y,m-1,dd)-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/864e5);
  return{st,todayOn,min,qa,qe,redo,days}}
const hm=min=>min>=60?(Math.round(min/6)/10)+' h':Math.round(min)+' min';
function tile(v,l,sub,cls){return `<div class="sp-t${cls?' '+cls:''}"><b>${v}</b><span>${l}</span>${sub?`<small>${sub}</small>`:''}</div>`}
function secStats(){const s=stats();
  const dtxt=s.days>0?s.days:s.days===0?'Today':'Passed';
  return `<div class="sp-grid">${tile(dtxt,s.days>0?'days to exam':s.days===0?'exam day':'exam date passed','')}${tile(s.st,'day streak','')}${tile(hm(s.min),'this week','')}${tile(s.qa+s.qe,'questions today','')}</div>`}
function secNew(){if(!UPD.length)return '<div class="muted">No updates loaded.</div>';const seen=jp('wnSeen','');
  const list=[...UPD].sort((x,y)=>(y.key?1:0)-(x.key?1:0)||y.date.localeCompare(x.date)).slice(0,3);
  return list.map(u=>`<button type="button" class="sp-row" data-sp-go="updates" data-arg="${esc(u.id)}"><span class="sp-rt"><b>${esc(u.title)}</b><small>${esc(fmt(u.date))} · ${esc(u.kind||'')}${u.date>seen?' · <em>new</em>':''}</small></span><span class="sp-ar" aria-hidden="true">›</span></button>`).join('')+`<button type="button" class="lnk" data-sp-go="updates">All ${UPD.length} updates ›</button>`}
const fmt=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString('en-US',{month:'short',day:'numeric'})};
function secNotes(){let n=[];try{n=window.PNotes?PNotes.list():[]}catch(e){}n=[...n].sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,3);
  if(!n.length)return `<div class="muted">No notes yet. Tap “📝 Notes” on a topic, figure or question to start.</div>`;
  return n.map(x=>`<button type="button" class="sp-row" data-sp-go="notes"><span class="sp-rt"><b>${esc((x.l||'Note').slice(0,60))}</b><small>${esc(String(x.t||'').replace(/\s+/g,' ').slice(0,90))}</small></span><span class="sp-ar" aria-hidden="true">›</span></button>`).join('')+`<button type="button" class="lnk" data-sp-go="notes">All ${PNotes.list().length} notes ›</button>`}
function secPlan(){return window.planSide?planSide():'<div class="muted">Plan not available.</div>'}
const LINKS=[['practice','✅ Practice'],['studylog','📒 Study log'],['hours','⏱ Study Hours'],['plan','🗓 Study plan'],['notes','📝 Notes'],['figures','🧩 Figures'],['settings','⚙ Settings']];
function paint(part){if(!MQ.matches)return;
  if(!el.firstChild){el.innerHTML=`<div class="sp-hd"><div><b>Today</b><small>${esc(new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}))}</small></div><button type="button" class="sp-x" data-sp="hide" aria-label="Hide side panel">Hide ›</button></div>
   <div class="sp-sc">
   <section aria-labelledby="sp-h1"><h3 id="sp-h1">Today's plan</h3><div data-sp-sec="plan"></div></section>
   <section aria-labelledby="sp-h2"><h3 id="sp-h2">What's new</h3><div data-sp-sec="new"></div></section>
   <section aria-labelledby="sp-h3"><h3 id="sp-h3">Quick stats</h3><div data-sp-sec="stats"></div><button type="button" class="lnk sp-log" data-sp="log">Log a session ›</button></section></div>`}
  const F={stats:secStats,plan:secPlan,new:secNew};
  Object.keys(F).forEach(k=>{if(part&&part!==k)return;const n=el.querySelector('[data-sp-sec='+k+']');if(n)n.innerHTML=F[k]()})}
let tm=0;const soon=part=>{clearTimeout(tm);tm=setTimeout(()=>paint(part),250)};
el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pl==='ck'){fromSide=true;try{planToggle(b.dataset.v)}finally{fromSide=false}return}
  if(b.dataset.sp==='hide'){setOpen(false,true);tab.focus();return}
  if(b.dataset.sp==='log'){if(window.PrismLog)PrismLog.open();return}
  if(b.dataset.spGo&&window.go)go(b.dataset.spGo,b.dataset.arg||undefined)});
tab.addEventListener('click',()=>{setOpen(true,true);paint();const x=el.querySelector('.sp-x');if(x)x.focus()});
document.addEventListener('prism:plan',()=>{paint('plan');paint('stats');if(fromSide){const h=document.getElementById('plhome');if(h&&window.planHomeCard){const n=document.createElement('div');n.innerHTML=planHomeCard();h.replaceWith(n.firstElementChild);if(window.planHomeBind)planHomeBind(document.getElementById('view'))}}});
document.addEventListener('prism:extlog',()=>soon());
document.addEventListener('prism:merged',()=>soon());
const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){const r=orig.apply(this,arguments);if(this===localStorage&&String(k).indexOf('prism.')===0&&k!=='prism.device')soon();return r};
const rem=Storage.prototype.removeItem;Storage.prototype.removeItem=function(k){const r=rem.apply(this,arguments);if(this===localStorage&&String(k).indexOf('prism.')===0)soon();return r};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});setInterval(()=>{if(!document.hidden)paint('stats')},60000);
function sync(){if(MQ.matches){if(!el.firstChild)paint();setOpen(want(),false)}else{document.body.classList.remove('sp-open')}}
if(MQ.addEventListener)MQ.addEventListener('change',sync);else MQ.addListener(sync);
document.body.appendChild(el);document.body.appendChild(tab);
fetch('/updates.json').then(r=>r.json()).then(u=>{UPD=Array.isArray(u)?u:[];paint('new')}).catch(()=>{});
window.PrismPanel={open:()=>{setOpen(true,true);paint()},close:()=>setOpen(false,true),isOpen:()=>open,refresh:()=>paint()};
sync();
})();
