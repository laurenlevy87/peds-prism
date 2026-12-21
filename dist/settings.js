/* Peds Prism settings. Synced preferences live in prism.settings (+ the shared prism.timeline / prism.qprefs / prism.notesai / prism.rate they already own);
   per-device preferences (appearance, voice, reminder) live in prism.device, which is never synced, so a big phone and a small iPad can differ. */
(()=>{
const SK='prism.settings',DK='prism.device',TK='prism.theme',PK='prism.prefs';
/* synced account preferences (prism.prefs) vs local-only state (prism.device: side panel, finger-draws, reminder bookkeeping).
   prism.theme and the text/density/motion copies in prism.device are caches so the page paints right before scripts load. */
const PREF_KEYS=['theme','text','density','motion','voice','remind'];
const jp=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const js=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEF={v:1,updated:0,name:'',level:'',tstyle:'balanced',goal:20,timer:true,conf:true};
const get=()=>Object.assign({},DEF,jp(SK,{}));
const set=p=>{const s=Object.assign(get(),p,{updated:Date.now()});js(SK,s);return s};
const prefs=()=>{const p=jp(PK,{});return p&&typeof p==='object'&&!Array.isArray(p)?p:{}};
const dev=()=>{const pf=prefs(),d=Object.assign({text:'',density:'',motion:'',voice:'',remind:false,lastRemind:''},jp(DK,{}));
  ['text','density','motion','voice','remind'].forEach(k=>{if(k in pf)d[k]=pf[k]});return d};
const setDev=p=>{const loc=jp(DK,{}),pf=prefs(),np={};let pc=false;
  for(const k of Object.keys(p)){if(k==='theme')continue;if(PREF_KEYS.includes(k)){if(pf[k]!==p[k]){np[k]=p[k];pc=true}if(k!=='voice'&&k!=='remind')loc[k]=p[k]}else loc[k]=p[k]}
  js(DK,loc);if(pc)js(PK,Object.assign(pf,np));return dev()};
/* first run after this update: carry this device's old choices into the synced preferences without stamping them as new edits, so a choice made later on another device wins */
function seedPrefs(){try{if(localStorage.getItem(PK)!=null)return;const d=jp(DK,{}),p={};
  ['text','density','motion','voice','remind'].forEach(k=>{if(d[k])p[k]=d[k]});const t=jp(TK,'');if(t==='light'||t==='dark')p.theme=t;
  if(!Object.keys(p).length)return;const q=window.PrismSync&&PrismSync.quiet;q?q(PK,JSON.stringify(p)):js(PK,p)}catch(e){}}
const LEVELS=[['','Not set'],['pgy1','PGY-1'],['pgy2','PGY-2'],['pgy3','PGY-3'],['fellow','Fellow'],['attending','Attending']];
const TEXTS=[['s','Small'],['','Default'],['l','Large'],['xl','Extra large']];
const GOALS=[10,20,30,50,75,100];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],WDO=[1,2,3,4,5,6,0];
const ICS_DAY=['SU','MO','TU','WE','TH','FR','SA'];

/* ---------- apply ---------- */
const mq=window.matchMedia?matchMedia('(prefers-color-scheme: light)'):null;
function themeMode(){const t=prefs().theme;if(t==='light'||t==='dark')return t;if(t==='auto')return'auto';const l=localStorage.getItem(TK);let x='';try{x=l?JSON.parse(l):''}catch(e){}return x==='light'||x==='dark'?x:'auto'}
function applyTheme(){const m=themeMode(),r=document.documentElement,t=m==='auto'?(mq&&mq.matches?'light':'dark'):m;r.dataset.theme=t;
  const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=t==='light'?'#f8f8fb':'#15171e'}
function setTheme(m){if(m==='auto')localStorage.removeItem(TK);else js(TK,m);const pf=prefs();if(pf.theme!==m)js(PK,Object.assign(pf,{theme:m}));applyTheme()}
function applyDevice(){const d=dev(),r=document.documentElement;
  ['text','density','motion'].forEach(k=>{if(d[k])r.dataset[k]=d[k];else delete r.dataset[k]});applyTheme()}
/* settings changed on another device: refresh the local caches and repaint straight away */
function onMerged(e){const ks=(e.detail&&e.detail.keys)||[];if(!ks.includes(PK))return;const pf=prefs(),loc=jp(DK,{});
  ['text','density','motion'].forEach(k=>{if(k in pf)loc[k]=pf[k]});try{localStorage.setItem(DK,JSON.stringify(loc))}catch(x){}
  if(pf.theme==='light'||pf.theme==='dark')try{localStorage.setItem(TK,JSON.stringify(pf.theme))}catch(x){}else if(pf.theme==='auto')localStorage.removeItem(TK);
  applyDevice();try{if(typeof Voice!=='undefined'&&Voice.repick)Voice.repick()}catch(x){}}
seedPrefs();document.addEventListener('prism:merged',onMerged);
document.addEventListener('prism:syncstate',()=>{const a=document.getElementById('st-sync'),A=window.PrismAccount;if(!a||!A)return;a.textContent=A.user()?A.state():'Sign in to sync across devices';const l=document.getElementById('st-last');if(l)l.textContent=fmtDT(A.lastAt())});
if(mq){const h=()=>{if(themeMode()==='auto')applyTheme()};mq.addEventListener?mq.addEventListener('change',h):mq.addListener&&mq.addListener(h)}

/* ---------- merge: the newer change wins when two devices differ ---------- */
const newer=(a,b,f)=>{try{const x=JSON.parse(a),y=JSON.parse(b);return(+y[f]||0)>(+x[f]||0)?b:a}catch(e){return a}};
window.PrismMerge=Object.assign(window.PrismMerge||{},{'prism.settings':(a,b)=>newer(a,b,'updated'),'prism.timeline':(a,b)=>newer(a,b,'updated')});

/* ---------- helpers other modules call ---------- */
const acct=()=>window.PrismAccount||{user:()=>null,ent:()=>null,state:()=>'',lastAt:()=>0};
const API={get,set,dev,setDev,setTheme,themeMode,applyDevice,
  goal:()=>{const g=+get().goal;return g>0?g:20},timerOn:()=>get().timer!==false,confOn:()=>get().conf!==false,
  voiceName:()=>dev().voice||'',
  who:()=>{const n=(get().name||'').trim();if(n)return n;const u=acct().user();return(u&&u.name&&u.name.trim())||''},
  tutorCtx:()=>{const s=get(),o={};if(s.level)o.level=s.level;if(s.tstyle&&s.tstyle!=='balanced')o.style=s.tstyle;return o}};
window.PSettings=API;
applyDevice();

/* ---------- storage helpers (export / import / clear) ---------- */
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('prism-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('sets',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const getSets=async()=>{try{const d=await idb();return await new Promise(r=>{const q=d.transaction('sets').objectStore('sets').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}catch{return[]}};
const putSets=async a=>{if(!a.length)return;const d=await idb();await new Promise(r=>{const t=d.transaction('sets','readwrite');a.forEach(s=>t.objectStore('sets').put(s));t.oncomplete=r;t.onerror=r})};
const clearSets=async()=>{try{const d=await idb();await new Promise(r=>{const t=d.transaction('sets','readwrite');t.objectStore('sets').clear();t.oncomplete=r;t.onerror=r})}catch{}};
const keys=()=>{const a=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('prism.'))a.push(k)}return a};
const kb=()=>{let n=0;keys().forEach(k=>{n+=k.length+(localStorage.getItem(k)||'').length});return Math.max(1,Math.round(n/1024))};
const ymd=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function download(name,text,type){const b=new Blob([text],{type:type||'application/octet-stream'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},1500)}
async function exportAll(){const ls={};keys().forEach(k=>{if(k!=='prism.sm')ls[k]=localStorage.getItem(k)});const sets=await getSets();
  let handwriting;try{handwriting=window.PNotes&&window.PrismInk?PrismInk.list('note').map(h=>({key:h.key,t:h.t,label:(h.m&&h.m.l)||'Handwriting',svg:PrismInk.svg(h.data,{bg:'#ffffff',size:true})})):undefined}catch(e){}
  download('peds-prism-backup-'+ymd()+'.json',JSON.stringify({app:'peds-prism',kind:'backup',version:1,exported:new Date().toISOString(),ls,sets,handwriting}),'application/json');
  return{keys:Object.keys(ls).length,sets:sets.length}}
async function importAll(file){
  let j;try{j=JSON.parse(await file.text())}catch(e){throw new Error('That file is not valid JSON.')}
  if(!j||j.app!=='peds-prism'||typeof j.ls!=='object'||!j.ls)throw new Error('That does not look like a Peds Prism backup.');
  const ls={};for(const[k,v]of Object.entries(j.ls))if(/^prism\.[\w.-]{1,40}$/.test(k)&&typeof v==='string'&&k!=='prism.syncmeta'&&k!=='prism.sm')ls[k]=v;
  const sets=Array.isArray(j.sets)?j.sets.filter(s=>s&&s.id):[];
  if(!Object.keys(ls).length&&!sets.length)throw new Error('The backup is empty.');
  return{ls,sets,when:j.exported}}
async function clearAll(){try{window.PrismSync&&PrismSync.reset&&PrismSync.reset()}catch(e){}keys().forEach(k=>localStorage.removeItem(k));await clearSets();try{sessionStorage.removeItem('ac-reloaded')}catch(e){}}

/* ---------- daily reminder (only fires while the app is open; the calendar file is the dependable option) ---------- */
const canNotify=()=>'Notification' in window;
function remindTick(){try{const d=dev();if(!d.remind||!canNotify()||Notification.permission!=='granted')return;
  const tl=(window.prismTimeline&&prismTimeline.get())||{},t=(tl.time||'19:00').split(':'),n=new Date(),today=ymd();
  if(d.lastRemind===today)return;if(tl.days&&tl.days.length&&!tl.days.includes(n.getDay()))return;
  if(n.getHours()*60+n.getMinutes()<(+t[0])*60+(+t[1]))return;
  const dy=jp('prism.day',{});if(dy.d===n.toDateString()&&dy.n>0){setDev({lastRemind:today});return}
  setDev({lastRemind:today});const o={body:'Your study block is ready. A short session keeps the streak going.',tag:'prism-daily',icon:'/icon-192.png'};
  if(navigator.serviceWorker&&navigator.serviceWorker.ready)navigator.serviceWorker.ready.then(r=>r.showNotification('Peds Prism',o)).catch(()=>{try{new Notification('Peds Prism',o)}catch(e){}});else new Notification('Peds Prism',o)}catch(e){}}
setInterval(remindTick,30000);
function icsFile(){const tl=(window.prismTimeline&&prismTimeline.get())||{time:'19:00',days:[1,2,3,4,5],hpw:8},t=(tl.time||'19:00').split(':'),days=(tl.days||[]).length?tl.days:[0,1,2,3,4,5,6];
  const mins=Math.max(15,Math.min(180,Math.round(tl.hpw*60/days.length/5)*5)),n=new Date(),p=x=>String(x).padStart(2,'0');
  const stamp=n.getUTCFullYear()+p(n.getUTCMonth()+1)+p(n.getUTCDate())+'T'+p(n.getUTCHours())+p(n.getUTCMinutes())+'00Z';
  const start=n.getFullYear()+p(n.getMonth()+1)+p(n.getDate())+'T'+p(t[0])+p(t[1])+'00';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Peds Prism//Study reminder//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:peds-prism-study@peds-prism.netlify.app','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT'+mins+'M',
   'RRULE:FREQ=WEEKLY;BYDAY='+days.map(d=>ICS_DAY[d]).join(','),'SUMMARY:Peds Prism study block','DESCRIPTION:Open Peds Prism and do today\'s planned block. '+location.origin+'/','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Peds Prism study block','END:VALARM','END:VEVENT','END:VCALENDAR'];
  download('peds-prism-study-reminder.ics',L.join('\r\n')+'\r\n','text/calendar')}

/* ---------- page ---------- */
let root=null,sec='',delOpen=false,busy='',msg='',ver='';
const VO=()=>typeof Voice!=='undefined'?Voice:null;
const tl=()=>window.prismTimeline?prismTimeline.get():{exam:'2027-10-12',hpw:8,days:[1,2,3,4,5],time:'19:00'};
const qp=()=>Object.assign({mode:'tutor',n:20,bs:40,sec:90},jp('prism.qprefs',{}));
const opts=(arr,cur)=>arr.map(a=>{const v=Array.isArray(a)?a[0]:a,l=Array.isArray(a)?a[1]:a;return`<option value="${E(v)}"${String(v)===String(cur)?' selected':''}>${E(l)}</option>`}).join('');
const seg=(k,arr,cur,aria)=>`<div class="st-seg" role="radiogroup" aria-label="${E(aria)}">${arr.map(a=>`<button type="button" role="radio" aria-checked="${String(a[0])===String(cur)}" class="${String(a[0])===String(cur)?'on':''}" data-k="${k}" data-v="${E(a[0])}">${E(a[1])}</button>`).join('')}</div>`;
const sw=(k,on,label,desc)=>`<label class="st-sw"><span class="st-l"><b>${label}</b>${desc?`<small>${desc}</small>`:''}</span><input type="checkbox" role="switch" data-k="${k}"${on?' checked':''}></label>`;
const fld=(label,inner,desc,id)=>`<div class="st-f"><label${id?` for="${id}"`:''}><b>${label}</b>${desc?`<small>${desc}</small>`:''}</label>${inner}</div>`;
const IC=id=>{const m={account:'account',profile:'account',study:'plan',look:'settings',voice:'tutor',data:'sync',notify:'updates'}[id];return m&&window.PIcon?PIcon(m,'ic sti'):''};
const card=(id,ico,title,body,sub)=>`<section class="card st-card" id="st-${id}" aria-labelledby="st-h-${id}"><h2 id="st-h-${id}">${IC(id)}${title}</h2>${sub?`<p class="muted st-sub">${sub}</p>`:''}${body}</section>`;
const fmtDT=t=>t?new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Not yet';
const fmtD=t=>t?new Date(t).toLocaleDateString([],{month:'long',day:'numeric',year:'numeric'}):'';

function secAccount(){const A=acct(),u=A.user(),e=A.ent()||{};let b;
  if(!u){b=`<div class="st-kv"><span>Status</span><b>Not signed in</b></div><div class="st-kv"><span>Sync</span><b id="st-sync">Sign in to sync across devices</b></div>
   <p class="muted">Progress is saved on this device only. A free account keeps your questions, notes, plan, drawings, study log and settings in step between your phone, iPad and computer.</p>
   <div class="row"><button class="btn" data-act="signin">Sign in to sync</button><button class="btn ghost" data-act="signup">Create a free account</button></div>`}
  else{const st={owner:'Owner',comp:'Member',member:'Member'}[e.reason]||'Member';
   b=`<div class="st-kv"><span>Name</span><b>${E(u.name||'Not set')}</b></div><div class="st-kv"><span>Email</span><b class="st-wrap">${E(u.email)}</b></div>
   <div class="st-kv"><span>Status</span><b>Signed in · ${st}</b></div>${u.created?`<div class="st-kv"><span>Account created</span><b>${E(fmtD(u.created))}</b></div>`:''}
   <div class="st-kv"><span>Sync</span><b id="st-sync" class="st-sy">${E(A.state())}</b></div><div class="st-kv"><span>Last sync</span><b id="st-last">${E(fmtDT(A.lastAt()))}</b></div>
   <p class="muted">Changes sync by themselves when you open the app, come back to it, or every minute while it is open. Appearance, text size, voice and reminders follow your account. The side panel and iPad finger-drawing stay on each device.</p>
   <div class="row"><button class="btn" data-act="sync"${busy==='sync'?' disabled':''}>${busy==='sync'?'Syncing…':(/failed/i.test(A.state())?'Retry sync':'Sync now')}</button><button class="btn ghost" data-act="signout">Sign out</button></div>
   <details class="st-danger"${delOpen?' open':''}><summary>Delete my account</summary>
    <p class="muted">This permanently deletes your account and the synced copy of your progress, notes and Studio library from our server. It cannot be undone. Data on this device stays here until you clear it below.</p>
    <label class="st-pw" for="st-delpw"><b>Confirm with your password</b></label><input id="st-delpw" type="password" autocomplete="current-password" placeholder="Password">
    <div class="row"><button class="btn st-del" data-act="delgo"${busy==='del'?' disabled':''}>${busy==='del'?'Deleting…':'Delete account permanently'}</button></div><div class="st-err" role="alert" id="st-delerr"></div></details>`}
  return card('account','👤','Account information',b)}

function secProfile(){const s=get(),t=tl();
  return card('profile','🎓','Profile',
   fld('Display name',`<input id="st-name" type="text" data-k="s.name" value="${E(s.name)}" placeholder="Your name" maxlength="40" autocomplete="name">`,'Used in your Home greeting.','st-name')+
   fld('Training year',`<select id="st-level" data-k="s.level">${opts(LEVELS,s.level)}</select>`,'The tutor pitches explanations to your level. The exam content does not change.','st-level')+
   fld('Exam date',`<input id="st-exam" type="date" data-k="t.exam" value="${E(t.exam)}">`,'Drives the countdown, your study plan and Study Hours pace. Shared with the Study plan screen.','st-exam'))}

function secStudy(){const t=tl(),q=qp(),s=get(),days=t.days||[];
  return card('study','📚','Study preferences',
   fld('Hours per week',`<select id="st-hpw" data-k="t.hpw">${opts([2,3,4,5,6,8,10,12,15,20,25,30,40],t.hpw)}</select>`,'Used by your study plan and the weekly pace on Study Hours.','st-hpw')+
   `<div class="st-f"><label><b>Study days</b><small>Days you can study. Your plan only schedules these.</small></label><div class="st-days" role="group" aria-label="Study days">${WDO.map(d=>`<button type="button" class="chip${days.includes(d)?' on':''}" data-day="${d}" aria-pressed="${days.includes(d)}">${WD[d]}</button>`).join('')}</div></div>`+
   fld('Usual study time',`<input id="st-time" type="time" data-k="t.time" value="${E(t.time||'19:00')}">`,'When your daily reminder is set.','st-time')+
   `<div class="st-f"><label><b>Default practice mode</b><small>What the Practice screen starts in.</small></label>${seg('q.mode',[['tutor','Tutor'],['timed','Timed'],['mock','Mock exam']],q.mode,'Default practice mode')}</div>`+
   fld('Questions per tutor session',`<select id="st-qn" data-k="q.n">${opts([10,20,40,80,120],q.n)}</select>`,'','st-qn')+
   fld('Questions per timed block',`<select id="st-qbs" data-k="q.bs">${opts([10,20,25,40,60],q.bs)}</select>`,'','st-qbs')+
   fld('Seconds per question',`<select id="st-qsec" data-k="q.sec">${opts([45,60,75,90,105,120],q.sec)}</select>`,'Sets the block clock in timed and mock sessions.','st-qsec')+
   sw('s.timer',s.timer!==false,'Block timer','Timed and mock blocks count down and end when time is up. Turn off to work without a clock.')+
   sw('s.conf',s.conf!==false,'Confidence prompts','Ask “How sure are you?” before you check each answer. Turn off to skip it.')+
   fld('Daily question goal',`<select id="st-goal" data-k="s.goal">${opts(GOALS,s.goal)}</select>`,'Shown as the Today ring on Progress.','st-goal')+
   `<div class="row"><button class="btn ghost sm" data-act="plan">Rebuild my study plan ›</button></div>`)}

function secLook(){const d=dev(),m=themeMode();
  return card('look','🎨','Appearance',
   `<div class="st-f"><label><b>Theme</b><small>Auto follows your device.</small></label>${seg('d.theme',[['auto','Auto'],['light','Light'],['dark','Dark']],m,'Theme')}</div>`+
   `<div class="st-f"><label><b>Text size</b><small>Scales the content area.</small></label>${seg('d.text',TEXTS,d.text,'Text size')}</div>`+
   sw('d.motion',d.motion==='reduce','Reduce motion','Turns off animations and transitions. Always on if your device asks for reduced motion.')+
   sw('d.density',d.density==='compact','Compact density','Tighter spacing, so more fits on screen.'),'These apply to this device only.')}

function secVoice(){const d=dev(),s=get(),V=VO(),list=V&&V.list?V.list():[],rate=jp('prism.rate',1);
  const best=list.filter(x=>x.best).sort((a,b)=>(b.local-a.local)||a.name.localeCompare(b.name)),other=list.filter(x=>!x.best);
  const vsel=list.length?`<select id="st-vsel" data-k="d.voice"><option value="">Auto (best available${V&&V.current?': '+E(V.current):''})</option>${best.map(x=>`<option value="${E(x.name)}"${x.name===d.voice?' selected':''}>${E(x.name)} · ${E(x.lang)}</option>`).join('')}${other.length?`<optgroup label="Other voices">${other.map(x=>`<option value="${E(x.name)}"${x.name===d.voice?' selected':''}>${E(x.name)}</option>`).join('')}</optgroup>`:''}</select>`:`<div class="muted">No device voices were found yet. They can take a moment to load${V&&V.device?'':' (this browser has no speech)'}.</div>`;
  return card('voice','🎙','Tutor voice',
   (V&&V.server?`<p class="muted">A neural voice is configured on the server and is used first. Your device voice below is the fallback.</p>`:'')+
   fld('Voice',vsel,'Natural voices sound best. On iPhone, add “Enhanced” voices in Settings › Accessibility › Spoken Content › Voices.','st-vsel')+
   fld('Speaking speed',`<select id="st-rate" data-k="rate">${opts([[.75,'0.75× slower'],[.9,'0.9×'],[1,'1× normal'],[1.1,'1.1×'],[1.25,'1.25×'],[1.5,'1.5× faster']],rate)}</select>`,'Also changes narrated video speed.','st-rate')+
   `<div class="row"><button class="btn ghost sm" data-act="preview">▶ Hear a sample</button></div>`+
   `<div class="st-f"><label><b>Tutor style</b><small>How long and deep the tutor’s answers are.</small></label>${seg('s.tstyle',[['concise','Concise'],['balanced','Balanced'],['detailed','Detailed']],s.tstyle,'Tutor style')}</div>`+
   fld('Default explanation lens',`<select id="st-lens" data-k="lens">${opts((typeof MODES!=='undefined'?MODES:[]).map(m=>[m[0],(typeof MI!=='undefined'?MI[m[0]]+' ':'')+m[1]]),typeof mode!=='undefined'?mode:jp('prism.mode','plain'))}</select>`,'The mode the tutor opens in.','st-lens')+
   sw('notes',window.PNotes?PNotes.aiOn():jp('prism.notesai',{on:true}).on!==false,'Use my notes','Let the tutor use the few notes that best match your question. Same switch as on the Notes screen.'),'Your voice and speed apply to this device.')}

function secData(){const A=acct(),u=A.user();
  return card('data','💾','Data and sync',
   `<div class="st-kv"><span>Stored on this device</span><b>about ${kb()} KB</b></div>`+(u?`<div class="st-kv"><span>Sync</span><b>${E(A.state())}</b></div>`:'')+
   `<div class="row">${u?`<button class="btn" data-act="sync"${busy==='sync'?' disabled':''}>${busy==='sync'?'Syncing…':'Sync now'}</button>`:''}<button class="btn ghost" data-act="export">Export all data (JSON)</button><button class="btn ghost" data-act="import">Import a backup</button><input type="file" id="st-file" accept="application/json,.json" hidden></div>`+
   `<p class="muted st-sub">Export saves your progress, notes, plan, settings and Studio library to a file. Import merges a backup into this device and replaces matching items.</p>`+
   `<div class="st-danger2"><b>Clear local data</b><p class="muted">Removes everything Peds Prism stored on this device${u?'. You will be signed out first, so your synced copy on the server is kept; sign in again to restore it':''}. Export first if you want a copy.</p><button class="btn st-del" data-act="clear">Clear data on this device</button></div>`)}

function secNotify(){const d=dev(),cn=canNotify(),perm=cn?Notification.permission:'unsupported',t=tl();
  const on=d.remind&&perm==='granted';
  return card('notify','🔔','Reminders',
   `<p class="muted">Reminder time: <b>${E(t.time||'19:00')}</b> on your study days (change it under Study preferences).</p>`+
   (cn?sw('d.remind',on,'Reminder while the app is open','Shows a notification at your study time if you have not practiced yet. It can only fire while Peds Prism is open or running in the background; a web app cannot wake your phone by itself.')+(perm==='denied'?`<p class="st-warn">Notifications are blocked for this site. Turn them on in your browser or device settings, then try again.</p>`:''):`<p class="st-warn">In-app notifications are not available on this device or browser. On iPhone they work only after you add Peds Prism to the Home Screen (iOS 16.4 or later).</p>`)+
   `<div class="st-f"><label><b>Daily reminder in your calendar</b><small>The dependable option. Downloads a repeating event with an alert at your study time, which your calendar app delivers even when Peds Prism is closed.</small></label><div class="row"><button class="btn ghost sm" data-act="ics">Add to my calendar (.ics)</button></div></div>`)}

function secPrivacy(){
  return card('privacy','🔒','Privacy',
   `<ul class="st-ul"><li><b>On this device:</b> your progress, notes, plan, settings and Studio library are stored in this browser.</li>
   <li><b>If you sign in:</b> your email, name, a salted hash of your password, and a synced copy of your progress, notes, plan and Studio library are stored on our host (Cloudflare). Appearance and voice settings stay on the device.</li>
   <li><b>Sent to the AI tutor (Anthropic):</b> the question you ask, the explanation mode, your training year and tutor style, any Studio excerpts you chose, and your matching notes only if “Use my notes” is on. Do not enter patient-identifiable information.</li>
   <li><b>Third parties:</b> fonts load from Google Fonts, the diagram tool from jsDelivr, and videos from YouTube only when you play them. No ads, no analytics, no tracking cookies. One essential sign-in cookie.</li>
   <li><b>Your control:</b> export, import, clear and account deletion are all on this page.</li></ul>
   <p><a href="/privacy.html">Privacy policy</a> · <a href="/terms.html">Terms</a></p>`)}

function secAbout(){
  return card('about','ℹ️','About',
   `<div class="st-kv"><span>Version</span><b id="st-ver">${E(ver||'…')}</b></div><div class="st-kv"><span>App</span><b>Peds Prism · ABP General Pediatrics prep</b></div>
   <p class="muted">© 2026 Lauren Levy · Peds Prism™. All rights reserved. Peds Prism is not affiliated with or endorsed by the American Board of Pediatrics, UWorld, or Pediatric Board Review. Educational use only; not medical advice.</p>
   <div class="row"><button class="btn ghost" type="button" data-legal>About &amp; Legal</button><button class="btn ghost" data-act="whatsnew">What’s new</button><button class="btn ghost" data-act="feedback">Send feedback</button></div>`)}

const lvOn=()=>{const u=window.PrismAccount&&PrismAccount.user();return !!(u&&u.features&&u.features.levyExport&&window.PrismLevy)};
const SECS0=[['account','Account',secAccount],['profile','Profile',secProfile],['study','Study',secStudy],['look','Look',secLook],['voice','Tutor',secVoice],['data','Data',secData],['notify','Alerts',secNotify],['privacy','Privacy',secPrivacy],['about','About',secAbout]];
const SECS_=()=>{const a=SECS0.slice();if(lvOn())a.splice(6,0,['levy','Levy app',()=>PrismLevy.card()]);return a};
function draw(){const SECS=SECS_();const r=document.getElementById('st-body');if(!r)return;const y=window.scrollY,f=document.activeElement&&document.activeElement.id;
  r.innerHTML=SECS.map(s=>s[2]()).join('');window.scrollTo(0,y);if(f){const e=document.getElementById(f);if(e&&e.tagName!=='BUTTON')e.focus({preventScroll:true})}}
const say=t=>{if(window.toast)toast(t)};

function render(V,arg){
  root=V;const SECS=SECS_();busy='';delOpen=false;
  const h=document.querySelector('header');if(h)document.documentElement.style.setProperty('--hh',h.offsetHeight+'px');
  V.innerHTML=`<div class="st-jump" role="navigation" aria-label="Settings sections">${SECS.map(s=>`<button type="button" class="chip" data-jump="${s[0]}">${s[1]}</button>`).join('')}</div><div id="st-body"></div>`;
  draw();
  if(!ver)fetch('/sw.js',{cache:'no-store'}).then(r=>r.text()).then(t=>{const m=t.match(/prism-v(\d+)/);ver=m?'Release '+m[1]:'Release';const e=document.getElementById('st-ver');if(e)e.textContent=ver}).catch(()=>{ver='Release'});else{}
  if(VO()&&!VO().list().length)setTimeout(()=>{if(document.getElementById('st-vsel')||document.getElementById('st-h-voice'))draw()},900);
  V.onclick=onClick;V.onchange=onChange;
  if(arg){const t=document.getElementById('st-'+arg);if(t)setTimeout(()=>t.scrollIntoView({block:'start'}),50)}}

async function onClick(e){
  const j=e.target.closest('[data-jump]');if(j){const t=document.getElementById('st-'+j.dataset.jump);if(t)t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});return}
  const dy=e.target.closest('[data-day]');if(dy){const t=tl(),d=+dy.dataset.day;let a=(t.days||[]).slice();a=a.includes(d)?a.filter(x=>x!==d):a.concat(d);if(!a.length)return say('Keep at least one study day');
    prismTimeline.set(Object.assign({},t,{days:a.sort((x,y)=>x-y)}));draw();return}
  const sg=e.target.closest('button[data-k]');if(sg){setVal(sg.dataset.k,sg.dataset.v);return}
  const b=e.target.closest('[data-act]');if(!b)return;const A=acct();
  switch(b.dataset.act){
   case'signin':A.login&&A.login();break;
   case'signup':A.signup&&A.signup();break;
   case'signout':if(confirm('Sign out of Peds Prism on this device? Your data stays here and in your account.'))A.logout&&A.logout();break;
   case'sync':busy='sync';draw();try{const c=await A.sync();busy='';if(!c){draw();say(/failed/i.test(A.state())?A.state():'Up to date ✓')}}catch(x){busy='';draw();say('Sync failed')}break;
   case'delgo':{const pw=document.getElementById('st-delpw'),er=document.getElementById('st-delerr');er.textContent='';if(!pw.value){er.textContent='Enter your password to confirm.';pw.focus();return}
     if(!confirm('Delete your account and synced data permanently? This cannot be undone.'))return;
     busy='del';delOpen=true;draw();try{await A.del(pw.value);busy='';delOpen=false;draw();say('Account deleted. Local data on this device is unchanged.')}catch(x){busy='';delOpen=true;draw();const e2=document.getElementById('st-delerr');if(e2)e2.textContent=x.message||'Could not delete the account.'}break}
   case'export':try{const r=await exportAll();say('Exported '+r.keys+' items'+(r.sets?' and '+r.sets+' Studio sets':''))}catch(x){say('Export failed')}break;
   case'import':document.getElementById('st-file').click();break;
   case'clear':if(!confirm('Clear all Peds Prism data on this device? Export first if you want a copy.'))return;
     if(!confirm('Really clear it? Progress, notes, plan and settings on this device will be removed.'))return;
     try{if(A.user&&A.user()&&A.detach)await A.detach();await clearAll();say('Cleared. Reloading…');setTimeout(()=>{location.href='/'},700)}catch(x){say('Could not clear data')}break;
   case'preview':{const V=VO();if(!V)return;V.unlock();V.say('This is how your tutor will sound. Febrile infants under twenty eight days need a full sepsis workup.',jp('prism.rate',1),()=>{});break}
   case'ics':icsFile();say('Calendar file downloaded');break;
   case'plan':go('plan','build');break;
   case'whatsnew':go('updates');break;
   case'feedback':go('feedback');break;
  }}

async function onChange(e){
  const f=e.target;if(f.id==='st-file'){const file=f.files&&f.files[0];f.value='';if(!file)return;
    try{const r=await importAll(file),n=Object.keys(r.ls).length;
      if(!confirm('Import '+n+' item'+(n===1?'':'s')+(r.sets.length?' and '+r.sets.length+' Studio set'+(r.sets.length===1?'':'s'):'')+(r.when?' from a backup made '+new Date(r.when).toLocaleDateString():'')+'? Matching items on this device will be replaced.'))return;
      Object.entries(r.ls).forEach(([k,v])=>localStorage.setItem(k,v));await putSets(r.sets);say('Imported. Reloading…');setTimeout(()=>location.reload(),700)}
    catch(x){say(x.message||'Import failed')}return}
  const k=f.dataset&&f.dataset.k;if(!k)return;
  setVal(k,f.type==='checkbox'?f.checked:f.value,f)}

async function setVal(k,v,el){
  const num=x=>+x;
  switch(k){
   case's.name':set({name:String(v).trim().slice(0,40)});break;
   case's.level':set({level:v});break;
   case's.tstyle':set({tstyle:v});break;
   case's.goal':set({goal:num(v)});break;
   case's.timer':set({timer:!!v});break;
   case's.conf':set({conf:!!v});break;
   case't.exam':{if(!/^\d{4}-\d\d-\d\d$/.test(v)||isNaN(new Date(v+'T08:00:00'))){say('Pick a valid date');draw();return}
     const d=new Date(v+'T08:00:00');if(d.getFullYear()<2024||d.getFullYear()>2040){say('Pick a date between 2024 and 2040');draw();return}
     prismTimeline.set(Object.assign({},tl(),{exam:v}));window.dispatchEvent(new Event('prism:timeline'));say('Exam date saved');break}
   case't.hpw':prismTimeline.set(Object.assign({},tl(),{hpw:num(v)}));break;
   case't.time':if(/^\d\d:\d\d$/.test(v))prismTimeline.set(Object.assign({},tl(),{time:v}));break;
   case'q.mode':case'q.n':case'q.bs':case'q.sec':{const q=jp('prism.qprefs',{}),f=k.slice(2);q[f]=f==='mode'?v:num(v);js('prism.qprefs',q);break}
   case'notes':js('prism.notesai',{on:!!v});if(window.PNotes&&PNotes.refresh)try{PNotes.refresh()}catch(x){}say(v?'Tutor will use your notes':'Tutor will not use your notes');break;
   case'lens':if(typeof setMode==='function')setMode(v);else js('prism.mode',v);break;
   case'rate':js('prism.rate',num(v));if(typeof Player!=='undefined'&&Player.setRate)Player.setRate(num(v));break;
   case'd.voice':setDev({voice:v});{const V=VO();if(V&&V.repick)V.repick()};break;
   case'd.theme':setTheme(v);break;
   case'd.text':setDev({text:v});applyDevice();break;
   case'd.motion':setDev({motion:v?'reduce':''});applyDevice();break;
   case'd.density':setDev({density:v?'compact':''});applyDevice();break;
   case'd.remind':
     if(!v){setDev({remind:false});break}
     if(!canNotify()){say('Notifications are not available here');break}
     try{const p=Notification.permission==='granted'?'granted':await Notification.requestPermission();if(p==='granted'){setDev({remind:true,lastRemind:''});say('Reminder on. It fires while the app is open.')}else{setDev({remind:false});say('Notifications were not allowed')}}catch(x){setDev({remind:false})}break;
  }
  draw()}

/* header gear */
function gear(){const b=document.getElementById('set-btn');if(b)b.onclick=()=>go('settings')}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',gear):gear();
API.render=render;
})();
