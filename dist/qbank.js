/* Peds Prism question bank: practice engine + MOCA-Peds-style mode. Original questions only. */
(()=>{
const NOTICE='Original questions written for Peds Prism with AI assistance; clinician review is still in progress, so each question shows its review status. Educational use only; not affiliated with or endorsed by the American Board of Pediatrics. Verify clinical details with official sources.';
const MOCA_NOTE='Practice in the MOCA-Peds style. Not affiliated with the American Board of Pediatrics. Format values (up to 20 questions per quarter, 5 minutes per question, a 30-minute yearly time bank, open resources) come from public ABP descriptions and may change, so session length and time are editable here. Check the ABP site for current rules.';
let wantTab=null,META=null,BANK=null,MOCA=null,BYID=null,ST={},LOG=[],S=null,root=null,tickT=null,tab='practice';
const jget=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()});
const ex=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const fT=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const pct=(c,n)=>n?Math.round(100*c/n):0;
const ymdL=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const LET='ABCDEFGH';
const TON=()=>!window.PSettings||PSettings.timerOn(),CON=()=>!window.PSettings||PSettings.confOn();
const CONF={s:'Sure',u:'Unsure',g:'Guess'};
const DIFFS=['easy','medium','hard'];
const loadMeta=()=>META?Promise.resolve(META):jget('/qmeta.json?v=1').then(m=>(META=m));
function loadBank(){if(BANK)return Promise.resolve();return Promise.all([loadMeta(),jget('/qbank.json?v=1')]).then(([,qb])=>{
  const have=new Set(CARDS.map(c=>c.id));BANK=[...CARDS,...qb.filter(q=>!have.has(q.id))];BYID=new Map(BANK.map(q=>[q.id,q]));try{if(window.PNotes){loadState();PNotes.migrate(ST,BYID,dName,saveST)}}catch(e){}})}
const loadMoca=()=>MOCA?Promise.resolve():Promise.all([loadMeta(),jget('/moca.json?v=1')]).then(([,m])=>{MOCA=m;BYID=BYID||new Map();m.forEach(q=>BYID.set(q.id,q))});
const dom=id=>META.domains.find(d=>d.id===id)||{id,name:id,w:0};
const dName=id=>dom(id).name;
function loadState(){ST=LS.get('qstate',{});LOG=LS.get('qlog',[])}
const saveST=()=>LS.set('qstate',ST);
/* another device changed my answers: reload the in-memory copies so my next save does not overwrite them; never touch a session in progress */
if(window.PrismSync){PrismSync.holdKeys(()=>S&&S.phase!=='result'?['prism.qsess']:[]);PrismSync.busyWhen(()=>!!S&&S.phase!=='result'&&!!window.CUR&&CUR.t==='practice');
  document.addEventListener('prism:merged',e=>{const k=(e.detail&&e.detail.keys)||[];if(k.includes('prism.qstate')||k.includes('prism.qlog'))loadState()})}
const saveLog=()=>{if(LOG.length>3000)LOG=LOG.slice(-3000);LS.set('qlog',LOG)};
const inRedo=id=>{const s=ST[id];return !!s&&(s.f||s.lc===0||(s.lc===1&&s.cf&&s.cf!=='s'))};
const redoIds=()=>BANK.filter(q=>inRedo(q.id)).map(q=>q.id);
function record(id,ok,conf,sec,mode){
  const s=ST[id]||(ST[id]={n:0,c:0});s.n++;if(ok)s.c++;s.lc=ok?1:0;s.cf=conf||'';s.t=Date.now();
  saveST();LOG.push([id,ok?1:0,conf||'',Math.min(600,Math.round(sec||0)),Date.now(),mode]);saveLog();
  const qs=LS.get('qstats',{});const z=qs[id]||{c:0,w:0};ok?z.c++:z.w++;qs[id]=z;LS.set('qstats',qs);
  const tdd=new Date().toDateString(),dy=LS.get('day',{});const D=dy.d===tdd?dy:{d:tdd,n:0,c:0};D.n++;if(ok)D.c++;LS.set('day',D)}
function logMinutes(sec,note){const m=Math.round(sec/60);if(m>=1&&typeof addSession==='function')try{addSession({date:ymdL(new Date()),min:m,src:'Peds Prism',note,kind:'qbank'})}catch(e){}}
/* ---------- selection ---------- */
function alloc(pool,n){
  const by={};pool.forEach(q=>(by[q.domain]=by[q.domain]||[]).push(q));
  const ds=Object.keys(by),W=Object.fromEntries(ds.map(d=>[d,dom(d).w||1])),tw=ds.reduce((a,d)=>a+W[d],0);
  const cnt={};let used=0;ds.forEach(d=>{cnt[d]=Math.min(by[d].length,Math.floor(n*W[d]/tw));used+=cnt[d]});
  const fr=ds.map(d=>[d,(n*W[d]/tw)%1]).sort((a,b)=>b[1]-a[1]);let guard=0;
  while(used<n&&guard++<5000){let moved=false;for(const [d] of fr){if(used>=n)break;if(cnt[d]<by[d].length){cnt[d]++;used++;moved=true}}if(!moved)break}
  return cnt}
const rk=q=>{const s=ST[q.id];return(s?(s.lc===0?-.5:s.n):0)+Math.random()*.9};
function pick(o){
  let pool=BANK.filter(q=>!o.diff||q.difficulty===o.diff);
  if(o.scope==='domain')pool=pool.filter(q=>q.domain===o.domain&&(!o.sub||q.subtopic===o.sub));
  if(o.scope==='redo')pool=pool.filter(q=>inRedo(q.id));
  if(o.scope==='unseen')pool=pool.filter(q=>!ST[q.id]);
  if(o.scope==='flagged')pool=pool.filter(q=>ST[q.id]&&ST[q.id].f);
  const n=Math.min(o.n,pool.length);
  if(o.scope==='mix'||o.weighted){
    const cnt=alloc(pool,n),out=[];
    Object.keys(cnt).forEach(d=>out.push(...pool.filter(q=>q.domain===d).sort((a,b)=>rk(a)-rk(b)).slice(0,cnt[d])));
    return shuf(out).map(q=>q.id)}
  return shuf(pool.sort((a,b)=>rk(a)-rk(b)).slice(0,n)).map(q=>q.id)}
/* ---------- options ---------- */
const optsOf=q=>[q.back,...q.distractors];
function ordOf(sess,q){if(!sess.ord[q.id]){sess.ord[q.id]=shuf(optsOf(q).map((_,i)=>i))}return sess.ord[q.id]}
function why(q,orig){if(orig===0)return'';const w=q.distractor_why;return w&&w[orig-1]?w[orig-1]:''}
const qLabel=q=>{try{return (dName(q.domain)+' · '+(q.subtopic||q.topic||'')).replace(/ · $/,'').slice(0,110)}catch(e){return 'Practice question'}};
function figForQ(q){if(typeof FIGS==='undefined')return null;const t=[q.subtopic,q.front,q.back].join(' ');let best=null,bs=0;
  FIGS.forEach(f=>{if(!f.dom||!f.dom.includes(q.domain))return;const re=new RegExp(f.k.source,'gi'),m=t.match(re);if(!m)return;const st=new RegExp(f.k.source,'i').test(q.subtopic||'');const sc=m.length+(f.dom[0]===q.domain?.5:0)+(st?2:0);if(sc>bs){bs=sc;best=f}});return bs>=3?best:null}
function feedback(q,sess,a,withBtns){
  const ord=ordOf(sess,q),o=optsOf(q),ok=a&&a.sel===0,sk=sess.stk[q.id]||[];
  const rows=ord.map((oi,pos)=>{const isC=oi===0,mine=a&&a.sel===oi;const w=isC?q.why:why(q,oi);
    return `<div class="qb-ex ${isC?'ok':mine?'no':''}"><b>${LET[pos]}.</b> <span>${ex(o[oi])}${isC?' <em>Correct answer</em>':mine?' <em>Your answer</em>':''}${w?`<small>${ex(w)}</small>`:''}</span></div>`}).join('');
  const link=q.url?`<p class="qb-src">📌 ${ex(q.cite||'Reference')} · <a href="${ex(q.url)}" target="_blank" rel="noopener">reference ↗</a></p>`:'';
  const prov=`<p class="qb-prov"><b>${q.type==='recall'?'Original card':'Original question'}</b> · drafted with AI assistance · clinician review pending · updated ${ex(q.updated||(META&&META.built)||'2026-10-26')}${q.cite||q.source?' · sources: '+ex(q.cite||q.source):''}</p>`;
  const lab=`<p class="qb-lbl muted">${ex(dName(q.domain))} · ${ex(q.subtopic||q.topic)}${q.difficulty?' · '+ex(q.difficulty):''}</p>`;
  return `<div class="qb-fb">${lab}<p class="qb-verdict ${ok?'ok':'no'}"><b>${!a||a.sel==null?'No answer':ok?'Correct':'Not quite'}</b>${a&&a.conf?` · you rated: ${CONF[a.conf]}`:''}</p>${rows}${link}${prov}<div class="qb-row">${withBtns?`<button class="btn ghost" data-a="explain" data-q="${ex(q.id)}">Explain with Prism</button>`:''}${(()=>{const f=figForQ(q);return f?`<button class="btn ghost" data-a="fig" data-f="${ex(f.id)}">🧩 Figure: ${ex(f.name.length>46?f.name.slice(0,44)+'…':f.name)}</button>`:''})()}${window.PNotes?PNotes.btn('q',q.id,qLabel(q),{cls:'btn ghost',word:'Note'}):''}<button class="btn ghost" data-a="rep" data-q="${ex(q.id)}">Report an error</button></div><div class="qb-rep" id="rep-${ex(q.id)}" hidden></div></div>`}
/* ---------- session persistence ---------- */
const saveS=()=>{if(S&&S.phase!=='result')try{LS.set('qsess',S)}catch(e){}};
const clearS=()=>{try{localStorage.removeItem('prism.qsess')}catch(e){}};
function newSession(o){
  return{v:1,mode:o.mode,ids:o.ids,idx:0,ans:{},ord:{},stk:{},g:{},bs:o.bs||o.ids.length,sec:o.sec||90,
    blk:0,rem:null,endAt:null,t0:Date.now(),spent:0,flushed:0,phase:'q',qs:Date.now(),title:o.title||''}}
const blkRange=s=>{const a=s.blk*s.bs;return[a,Math.min(s.ids.length,a+s.bs)]};
const nBlocks=s=>Math.ceil(s.ids.length/s.bs);
function startBlockTimer(s){if(s.mode==='tutor')return;const[a,b]=blkRange(s);if(s.rem==null)s.rem=(b-a)*s.sec*1000;s.endAt=Date.now()+s.rem}
/* visit timing */
function leaveQ(){if(!S||S.qs==null)return;const id=S.ids[S.idx];const d=Math.min(900,(Date.now()-S.qs)/1000);if(id){const a=S.ans[id]||(S.ans[id]={});a.sec=(a.sec||0)+d;S.spent+=d}S.qs=null}
const enterQ=()=>{if(S)S.qs=Date.now()};
function flushTime(final){if(!S)return;if(S.qs!=null){const id=S.ids[S.idx];const d=Math.min(900,(Date.now()-S.qs)/1000);const a=S.ans[id]||(S.ans[id]={});a.sec=(a.sec||0)+d;S.spent+=d;S.qs=Date.now()}
  const d=S.spent-S.flushed;if(final||d>=300){logMinutes(d,`Question bank (${S.mode}): ${Object.keys(S.g).length} questions`);S.flushed=S.spent}}
/* ---------- grading ---------- */
function gradeIds(ids){ids.forEach(id=>{if(S.g[id]!==undefined)return;const a=S.ans[id]||{};const ok=a.sel===0;S.g[id]=ok;record(id,ok,a.conf,a.sec,S.mode==='tutor'?'t':S.mode==='mock'?'m':'b')})}
/* ---------- mount ---------- */
function mount(arg){
  if(S&&S.phase!=='result'&&S.mode!=='moca'){if(S.endAt){S.rem=Math.max(0,S.endAt-Date.now());S.endAt=null}leaveQ();flushTime(true);saveS()}
  mocaStop();M=null;
  root=document.getElementById('qb');if(!root)return;
  root.innerHTML='<div class="card qb-load"><div class="muted">Loading the question bank…</div></div>';
  loadState();
  loadBank().then(()=>{if(root.isConnected)route(arg)}).catch(()=>{root.innerHTML='<div class="card"><b>Could not load the question bank.</b><div class="muted">Check your connection and try again.</div><div class="row"><button class="btn" id="qb-retry">Retry</button></div></div>';const b=root.querySelector('#qb-retry');if(b)b.onclick=()=>mount(arg)})}
function route(arg){
  S=null;
  root.onclick=onClick;root.onchange=onChange;root.oninput=onInput;
  let pre=null;
  if(arg&&String(arg).includes('|')){const[,cid]=String(arg).split('|');const q=BYID.get(cid);if(q)pre={scope:'domain',domain:q.domain,sub:''}}
  else if(arg){let d=META.domains.find(x=>x.id===arg||x.name===arg);if(!d){const nm=(typeof TMAP!=='undefined'&&TMAP[arg]?TMAP[arg][0]:arg);const c=CARDS.find(x=>x.topic===nm);if(c)d=dom(c.domain)}if(d&&d.id)pre={scope:'domain',domain:d.id,sub:''}}
  if(pre)LS.set('qprefs',Object.assign(LS.get('qprefs',{}),pre));
  tab=pre?'practice':(wantTab||'practice');wantTab=null;
  if(S&&S.phase==='result'){S=null;clearS()}
  hub();clearInterval(tickT);tickT=setInterval(tick,1000);
  if(PEND){const p=PEND;PEND=null;if(p.a==='resume'){const b=root.querySelector('[data-a=resume]');if(b)b.click()}else if(p.a==='start'){const old=LS.get('qprefs',{});LS.set('qprefs',Object.assign({},old,p.prefs));try{startSession()}finally{LS.set('qprefs',old)}}}}
let PEND=null;
function tick(){
  if(!root||!root.isConnected){clearInterval(tickT);if(S&&S.endAt){S.rem=Math.max(0,S.endAt-Date.now());S.endAt=null;leaveQ();saveS()}flushTime(true);mocaStop();M=null;return}
  if(S&&S.phase==='q'&&S.endAt){const r=S.endAt-Date.now();const el=document.getElementById('qb-t');if(el){el.textContent=fT(r/1000);el.classList.toggle('low',r<60000)}if(r<=0&&TON())endBlock(true)}
  mocaTick()}
/* ---------- hub ---------- */
function hub(){
  setFocus(false);
  const tabs=[['practice','Practice'],['analytics','Analytics'],['moca','MOCA-Peds']];
  root.innerHTML=`<div class="qb-tabs" role="tablist">${tabs.map(t=>`<button role="tab" aria-selected="${tab===t[0]}" class="${tab===t[0]?'on':''}" data-a="tab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div><div id="qb-body"></div><p class="qb-note">${ex(NOTICE)}</p>`;
  if(tab==='analytics')analytics();else if(tab==='moca')mocaHub();else builder()}
const body=()=>document.getElementById('qb-body');
function opt(v,l,sel){return `<option value="${ex(v)}" ${String(sel)===String(v)?'selected':''}>${ex(l)}</option>`}
function builder(){
  const P=Object.assign({mode:'tutor',scope:'mix',domain:'prev',sub:'',diff:'',n:20,bs:40,sec:90},LS.get('qprefs',{}));
  const redo=redoIds().length,seen=Object.values(ST).filter(x=>x.n>0).length,tot=BANK.length;
  const subs=P.scope==='domain'?[...new Set(BANK.filter(q=>q.domain===P.domain).map(q=>q.subtopic))].sort():[];
  const resume=null;
  const mock=P.mode==='mock';
  const nTot=mock?4*P.bs:P.n;
  body().innerHTML=`
  <div class="card qb-stat"><div><b>${tot.toLocaleString()}</b><span>questions</span></div><div><b>${seen}</b><span>seen</span></div><div><b>${redo}</b><span>in Redo pool</span></div><div><b>${META.moca}</b><span>MOCA-style</span></div></div>
  <div class="card qb-form">
   <h3>Build a session</h3>
   <div class="qb-seg" role="radiogroup" aria-label="Mode">${[['tutor','Tutor','Feedback after each question'],['timed','Timed test','Blocks, no feedback until the block ends'],['mock','Mock exam','ABP-weighted, 4 blocks, resumable']].map(m=>`<button role="radio" aria-checked="${P.mode===m[0]}" class="${P.mode===m[0]?'on':''}" data-a="mode" data-v="${m[0]}"><b>${m[1]}</b><small>${m[2]}</small></button>`).join('')}</div>
   ${mock?'':`<label class="qb-f">Questions from<select data-p="scope">${opt('mix','ABP-weighted mix',P.scope)}${opt('domain','One domain / topic',P.scope)}${opt('redo','Redo pool ('+redo+')',P.scope)}${opt('unseen','Unseen only',P.scope)}${opt('flagged','Flagged only',P.scope)}</select></label>`}
   ${!mock&&P.scope==='domain'?`<label class="qb-f">Domain<select data-p="domain">${META.domains.map(d=>opt(d.id,d.name+' ('+d.n+')',P.domain)).join('')}</select></label><label class="qb-f">Topic<select data-p="sub">${opt('','All topics',P.sub)}${subs.map(s=>opt(s,s,P.sub)).join('')}</select></label>`:''}
   <label class="qb-f">Difficulty<select data-p="diff">${opt('','Any',P.diff)}${DIFFS.map(d=>opt(d,d[0].toUpperCase()+d.slice(1),P.diff)).join('')}</select></label>
   ${mock?'':`<label class="qb-f">${P.mode==='timed'?'Total questions':'Questions'}<select data-p="n">${[10,20,40,80,120].map(n=>opt(n,n,P.n)).join('')}</select></label>`}
   ${P.mode!=='tutor'?`<label class="qb-f">Questions per block<select data-p="bs">${[10,20,25,40,60].map(n=>opt(n,n,P.bs)).join('')}</select></label><label class="qb-f">Seconds per question<input type="number" data-p="sec" min="30" max="300" step="5" value="${P.sec}" inputmode="numeric"></label>`:''}
   <p class="muted">${P.mode==='tutor'?`Answer, rate your confidence, then see the full explanation, including why each wrong option is wrong. 🧑‍🏫 Whiteboard mode is on: a foul-mouthed cartoon tutor roasts your answer out loud and draws the explanation. Switch to Classic on any question.`:`${nTot} questions in ${Math.ceil(nTot/P.bs)} block${Math.ceil(nTot/P.bs)>1?'s':''}, about ${Math.round(nTot*P.sec/60)} minutes. No feedback until each block ends; then you review the block.`}</p>
   <div class="qb-row"><button class="btn" data-a="start">Start</button></div>
  </div>`;
  const rs=LS.get('qsess',null);if(rs&&rs.phase!=='result'&&rs.mode!=='moca'){body().insertAdjacentHTML('afterbegin',`<div class="card qb-resume"><div><b>Resume ${ex(rs.mode==='mock'?'mock exam':rs.mode==='timed'?'timed test':'tutor session')}</b><div class="muted">${Object.keys(rs.ans).length} of ${rs.ids.length} touched${rs.mode!=='tutor'?' · block '+(rs.blk+1)+' of '+nBlocks(rs)+(rs.phase==='review'?' (review)':''):''}</div></div><div class="qb-row"><button class="btn" data-a="resume">Resume</button><button class="btn ghost" data-a="discard">Discard</button></div></div>`)}}
function onChange(e){const t=e.target;if(t.dataset.p){const P=LS.get('qprefs',{});P[t.dataset.p]=t.type==='number'?Math.max(30,Math.min(300,+t.value||90)):(t.dataset.p==='n'||t.dataset.p==='bs'?+t.value:t.value);if(t.dataset.p==='domain')P.sub='';LS.set('qprefs',P);if(t.type!=='number')builder()}
  else if(t.dataset.ms){mocaSetting(t)}}
function onInput(e){const t=e.target;if(t.dataset.note){const id=t.dataset.note;const s=ST[id]||(ST[id]={n:0,c:0});s.note=t.value.slice(0,500);clearTimeout(onInput._t);onInput._t=setTimeout(saveST,500)}}
/* ---------- session screens ---------- */
const setFocus=on=>document.body.classList.toggle('focus',!!on);
function view(){setFocus(S&&S.phase!=='result');if(!S)return hub();if(S.phase==='review')return reviewView();if(S.phase==='result')return resultView();qView()}
document.addEventListener('wbmode',e=>{if(S&&S.phase==='q'&&S.mode==='tutor'&&root&&root.isConnected){const a=S.ans[S.ids[S.idx]]||{};if(a.chk){if(e.detail==='wb')S.wbFresh=S.ids[S.idx];qView()}}});
function qView(){
  const id=S.ids[S.idx],q=BYID.get(id),a=S.ans[id]||{},ord=ordOf(S,q),o=optsOf(q),tutor=S.mode==='tutor',chk=tutor&&a.chk;
  const[ba,bb]=blkRange(S),of=tutor?S.ids.length:bb-ba,pos=tutor?S.idx+1:S.idx-ba+1,sk=S.stk[id]||[],st=ST[id]||{};
  const rem=S.endAt?(S.endAt-Date.now())/1000:(S.rem||0)/1000;
  const wbOn=!!(chk&&window.PrismWB&&PrismWB.enabled()&&a.sel!=null);
  const grid=tutor?'':`<div class="qb-grid">${S.ids.slice(ba,bb).map((x,i)=>{const aa=S.ans[x]||{};return `<button class="${ba+i===S.idx?'cur':''} ${aa.sel!=null?'done':''} ${ST[x]&&ST[x].f?'flg':''}" data-a="jump" data-i="${ba+i}" aria-label="Question ${i+1}${aa.sel!=null?', answered':''}">${i+1}</button>`}).join('')}</div>`;
  root.innerHTML=`<div class="qb-bar"><button class="btn ghost sm" data-a="quit">‹ Save &amp; exit</button><span class="qb-pos">Question ${pos} of ${of}${tutor?'':' · Block '+(S.blk+1)+'/'+nBlocks(S)}</span>${tutor||!TON()?'':`<span class="qb-timer${rem<60?' low':''}" id="qb-t" role="timer">${fT(rem)}</span>`}</div>
  <div class="qb-prog"><i style="width:${Math.round(100*(pos-1)/of)}%"></i></div>
  <div class="card qb-q${wbOn?' wbon':''}">
   <p class="qb-stem">${ex(q.front)}</p>
   <div class="qb-opts">${ord.map((oi,p)=>`<div class="qb-orow"><button class="qb-opt${a.sel===oi?' sel':''}${sk.includes(oi)?' strk':''}${chk?(oi===0?' ok':a.sel===oi?' no':''):''}" data-a="opt" data-oi="${oi}" ${chk?'disabled':''}><b>${LET[p]}</b><span>${ex(o[oi])}</span></button>${chk?'':`<button class="qb-x" data-a="strike" data-oi="${oi}" aria-label="Cross out option ${LET[p]}" aria-pressed="${sk.includes(oi)}">✕</button>`}</div>`).join('')}</div>
   ${chk||!CON()?'':`<div class="qb-conf"><span>How sure are you?</span>${['s','u','g'].map(c=>`<button class="qb-chip${a.conf===c?' on':''}" data-a="conf" data-v="${c}" aria-pressed="${a.conf===c}">${CONF[c]}</button>`).join('')}</div>`}
   <div class="qb-tools"><button class="qb-chip${st.f?' on':''}" data-a="flag" aria-pressed="${!!st.f}">⚑ Flag</button>${window.PNotes?PNotes.btn('q',id,chk?qLabel(q):'Practice question',{cls:'qb-chip',word:'Note'}):''}${tutor&&window.PrismWB?PrismWB.switchHTML():''}</div>
   ${wbOn?'<div class="wb-host" id="wb-host"></div>':''}${chk?feedback(q,S,a,true):''}
  </div>
  ${grid}
  <div class="qb-nav">${tutor?(chk?`<button class="btn" data-a="next">${S.idx+1>=S.ids.length?'Finish':'Next'}</button>`:`<button class="btn" data-a="check" id="qb-check" ${a.sel==null?'disabled':''}>Check answer</button><button class="btn ghost" data-a="next">Skip</button>`):`<button class="btn ghost" data-a="prev" ${S.idx<=ba?'disabled':''}>‹ Previous</button><button class="btn ghost" data-a="next" ${S.idx>=bb-1?'disabled':''}>Next ›</button><button class="btn" data-a="endblk">${S.blk+1>=nBlocks(S)?'End block &amp; finish':'End block'}</button>`}${tutor?'<button class="btn ghost" data-a="finish">End session</button>':''}</div>`;
  if(window.PrismPad)PrismPad.q(root,id,chk?qLabel(q):'Practice question',chk?figForQ(q):null);
  if(wbOn){const fresh=S.wbFresh===id;S.wbFresh=null;PrismWB.mount(document.getElementById('wb-host'),{key:'q:'+id+':'+a.sel,qid:id,stem:q.front,options:ord.map(oi=>o[oi]),answer:ord.indexOf(0),picked:ord.indexOf(a.sel),explain:ord.map(oi=>oi===0?(q.why||''):why(q,oi)),source:q.cite||q.source||'',topic:q.topic||'',subtopic:q.subtopic||''},{auto:fresh})}
  enterQ()}
function reviewList(ids,filter){
  return ids.map((id,i)=>{const q=BYID.get(id),a=S.ans[id]||{},ok=S.g[id];if(filter==='miss'&&ok!==false)return'';if(ok===undefined)return'';
   return `<details class="qb-rv"><summary><span class="qb-dot ${ok?'ok':'no'}" aria-label="${ok?'Correct':'Incorrect'}">${ok?'✓':'✗'}</span><span class="qb-rt"><b>${ex(dName(q.domain))}</b> · ${ex(q.subtopic||'')}<small>${ex(q.front.slice(0,110))}${q.front.length>110?'…':''}</small></span></summary><p class="qb-stem">${ex(q.front)}</p>${feedback(q,S,a,true)}</details>`}).join('')}
function reviewView(){
  const[ba,bb]=blkRange(S),ids=S.ids.slice(ba,bb),c=ids.filter(x=>S.g[x]).length,last=S.blk+1>=nBlocks(S);
  const t=ids.reduce((s,x)=>s+((S.ans[x]||{}).sec||0),0);
  root.innerHTML=`<div class="qb-bar"><button class="btn ghost sm" data-a="quit">‹ Save &amp; exit</button><span class="qb-pos">Block ${S.blk+1} of ${nBlocks(S)} · review</span></div>
  <div class="card qb-stat"><div><b>${pct(c,ids.length)}%</b><span>block score</span></div><div><b>${c}/${ids.length}</b><span>correct</span></div><div><b>${fT(t)}</b><span>time used</span></div><div><b>${ids.filter(x=>S.ans[x]&&S.ans[x].sel==null).length}</b><span>unanswered</span></div></div>
  <div class="qb-sec"><h3>Review this block</h3><div class="qb-row"><button class="btn ghost sm" data-a="rvall">Expand all</button><button class="btn ghost sm" data-a="rvmiss">Missed only</button></div></div>
  <div id="qb-rvl">${reviewList(ids)}</div>
  <div class="qb-nav"><button class="btn" data-a="${last?'finish':'nextblk'}">${last?'See results':'Start block '+(S.blk+2)}</button></div>`}
function endBlock(auto){
  if(!S||S.phase!=='q'||S.mode==='tutor')return;
  leaveQ();const[ba,bb]=blkRange(S);gradeIds(S.ids.slice(ba,bb));S.endAt=null;S.rem=null;S.phase='review';flushTime(false);saveS();
  if(auto)toast('Time is up for this block');view();scrollTo(0,0)}
function finish(){
  if(!S)return;leaveQ();if(S.mode!=='tutor'){const[ba,bb]=blkRange(S);if(S.phase==='q')gradeIds(S.ids.slice(ba,bb))}
  S.endAt=null;flushTime(true);S.phase='result';clearS();resultView();scrollTo(0,0)}
function resultView(){
  setFocus(false);
  const ids=S.ids.filter(x=>S.g[x]!==undefined),n=ids.length,c=ids.filter(x=>S.g[x]).length,by={};
  ids.forEach(x=>{const q=BYID.get(x),d=by[q.domain]||(by[q.domain]={n:0,c:0});d.n++;if(S.g[x])d.c++});
  let ws=0,wt=0;Object.keys(by).forEach(d=>{const w=dom(d).w||1;ws+=w*by[d].c/by[d].n;wt+=w});
  const cf={s:[0,0],u:[0,0],g:[0,0]};ids.forEach(x=>{const k=(S.ans[x]||{}).conf;if(cf[k]){cf[k][0]++;if(S.g[x])cf[k][1]++}});
  const miss=ids.filter(x=>!S.g[x]),title=S.mode==='mock'?'Mock exam':S.mode==='timed'?'Timed test':'Tutor session';
  root.innerHTML=`<div class="qb-bar"><span class="qb-pos">${title} · results</span></div>
  <div class="card qb-stat big"><div><b>${pct(c,n)}%</b><span>score</span></div><div><b>${c}/${n}</b><span>correct</span></div><div><b>${fT(S.spent)}</b><span>time</span></div><div><b>${n?Math.round(S.spent/n)+'s':'–'}</b><span>per question</span></div></div>
  ${n&&Object.keys(by).length>1?`<div class="card"><h3>Domain-weighted score: ${Math.round(100*ws/wt)}%</h3><div class="muted">Each domain counts by its ABP content-outline weight, so a strong area with few questions does not hide a weak, heavily tested one.</div></div>`:''}
  <div class="card"><h3>By domain</h3>${Object.keys(by).sort((a,b)=>(dom(b).w-dom(a).w)).map(d=>domRow(dName(d),dom(d).w,by[d].c,by[d].n)).join('')||'<div class="muted">Nothing graded yet.</div>'}</div>
  <div class="card"><h3>Confidence</h3><div class="qb-cal">${['s','u','g'].map(k=>`<div><b>${cf[k][0]?pct(cf[k][1],cf[k][0])+'%':'–'}</b><span>${CONF[k]} (${cf[k][0]})</span></div>`).join('')}</div><div class="muted">Sure answers should be right most of the time. Guesses that were right still go to your Redo pool.</div></div>
  <div class="qb-sec"><h3>Review</h3><div class="qb-row"><button class="btn ghost sm" data-a="rvmiss">Missed only (${miss.length})</button><button class="btn ghost sm" data-a="rvall">Expand all</button></div></div>
  <div id="qb-rvl">${reviewList(ids,miss.length?'miss':'')}</div>
  <div class="qb-nav">${miss.length?`<button class="btn" data-a="redomiss">Redo the ${miss.length} missed</button>`:''}<button class="btn ghost" data-a="done">Back to Practice</button></div>`}
const domRow=(name,w,c,n)=>`<div class="qb-dr"><div class="qb-dn"><span>${ex(name)}</span><small>${w?w+'% of exam · ':''}${c}/${n}</small></div><div class="qb-bar2"><i style="width:${pct(c,n)}%"></i></div><b>${n?pct(c,n)+'%':'–'}</b></div>`;
/* ---------- actions ---------- */
function startSession(){
  const P=Object.assign({mode:'tutor',scope:'mix',domain:'prev',sub:'',diff:'',n:20,bs:40,sec:90},LS.get('qprefs',{}));
  let ids,o;
  if(P.mode==='mock')ids=pick({scope:'mix',weighted:true,diff:P.diff,n:4*P.bs});
  else ids=pick({scope:P.scope,domain:P.domain,sub:P.sub,diff:P.diff,n:P.n});
  if(!ids.length){toast('No questions match those choices yet');return}
  S=newSession({mode:P.mode,ids,bs:P.mode==='tutor'?ids.length:Math.min(P.bs,ids.length),sec:P.sec});
  if(P.mode==='mock'&&ids.length<4*P.bs)S.bs=Math.ceil(ids.length/4);
  startBlockTimer(S);saveS();view();scrollTo(0,0)}
function startRedo(ids){S=newSession({mode:'tutor',ids:shuf(ids)});saveS();view();scrollTo(0,0)}
function repPanel(id){
  const q=BYID.get(id),el=document.getElementById('rep-'+id);if(!el)return;
  if(!el.hidden){el.hidden=true;return}
  el.hidden=false;el.innerHTML=`<label class="qb-f">What is wrong with this question?<textarea id="rep-t-${ex(id)}" rows="3" maxlength="600" placeholder="e.g. the keyed answer is outdated, two options are correct, unclear wording"></textarea></label><div class="qb-row"><button class="btn sm" data-a="repsave" data-q="${ex(id)}">Save on this device</button><button class="btn ghost sm" data-a="repcopy" data-q="${ex(id)}">Copy text</button><button class="btn sm" data-a="repsend" data-q="${ex(id)}">Send to Peds Prism</button></div><div class="muted" id="rep-m-${ex(id)}">Sending shares only the question ID, topic and your note, anonymously, through the feedback form. No patient information, please.</div>`}
function repText(id){const q=BYID.get(id),t=document.getElementById('rep-t-'+id);return `Peds Prism question report\nID: ${id}\nDomain: ${dName(q.domain)}\nQuestion: ${q.front}\nKeyed answer: ${q.back}\nIssue: ${t?t.value.trim():''}`}
function copyText(txt){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt);return new Promise((res,rej)=>{const t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy')?res():rej()}catch(e){rej(e)}t.remove()})}
function onClick(e){
  const b=e.target.closest('[data-a]');if(!b||!root.contains(b))return;const a=b.dataset.a;
  if(a.startsWith('m-'))return mocaClick(a,b);
  const id=S&&S.ids?S.ids[S.idx]:null;
  switch(a){
  case'tab':tab=b.dataset.v;S=null;hub();break;
  case'mode':{const P=LS.get('qprefs',{});P.mode=b.dataset.v;LS.set('qprefs',P);builder();break}
  case'start':startSession();break;
  case'resume':{const r=LS.get('qsess',null);if(!r)break;S=r;S.qs=null;if(S.phase==='q')startBlockTimer(S);view();break}
  case'discard':clearS();builder();break;
  case'opt':{if(S.mode==='tutor'&&(S.ans[id]||{}).chk)break;const x=S.ans[id]||(S.ans[id]={});x.sel=+b.dataset.oi;saveS();root.querySelectorAll('.qb-opt').forEach(o=>o.classList.toggle('sel',+o.dataset.oi===x.sel));const c=document.getElementById('qb-check');if(c)c.disabled=false;
    const g=root.querySelector('.qb-grid .cur');if(g)g.classList.add('done');break}
  case'strike':{const k=S.stk[id]||(S.stk[id]=[]),oi=+b.dataset.oi,i=k.indexOf(oi);i>=0?k.splice(i,1):k.push(oi);b.setAttribute('aria-pressed',i<0);const ob=b.parentNode.querySelector('.qb-opt');ob.classList.toggle('strk',i<0);saveS();break}
  case'conf':{const x=S.ans[id]||(S.ans[id]={});x.conf=x.conf===b.dataset.v?'':b.dataset.v;root.querySelectorAll('.qb-conf .qb-chip').forEach(c=>{const on=c.dataset.v===x.conf;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});saveS();break}
  case'flag':{const s=ST[id]||(ST[id]={n:0,c:0});s.f=s.f?0:1;saveST();b.classList.toggle('on',!!s.f);b.setAttribute('aria-pressed',!!s.f);const g=root.querySelector('.qb-grid .cur');if(g)g.classList.toggle('flg',!!s.f);break}
  case'notebtn':{const t=root.querySelector('.qb-note-in');t.hidden=!t.hidden;if(!t.hidden)t.focus();break}
  case'check':{const x=S.ans[id];if(!x||x.sel==null)break;if(window.PrismWB&&PrismWB.enabled()){PrismWB.unlock();S.wbFresh=id}x.chk=1;leaveQ();gradeIds([id]);saveS();qView();break}
  case'next':{leaveQ();if(S.mode==='tutor'&&S.idx+1>=S.ids.length){finish();break}if(S.idx+1<S.ids.length){S.idx++;saveS();qView();scrollTo(0,0)}break}
  case'prev':{leaveQ();S.idx--;saveS();qView();scrollTo(0,0);break}
  case'jump':{leaveQ();S.idx=+b.dataset.i;saveS();qView();scrollTo(0,0);break}
  case'endblk':{const[ba,bb]=blkRange(S),un=S.ids.slice(ba,bb).filter(x=>!(S.ans[x]&&S.ans[x].sel!=null)).length;if(!un||confirm(un+' question'+(un>1?'s are':' is')+' unanswered and will count as incorrect. End the block?'))endBlock(false);break}
  case'nextblk':{S.blk++;S.idx=S.blk*S.bs;S.rem=null;S.phase='q';startBlockTimer(S);saveS();qView();scrollTo(0,0);break}
  case'finish':if(S.mode!=='tutor'&&S.phase==='q'){const[ba,bb]=blkRange(S);if(S.ids.slice(ba,bb).some(x=>!(S.ans[x]&&S.ans[x].sel!=null))&&!confirm('Unanswered questions count as incorrect. Finish now?'))break}finish();break;
  case'quit':{if(S.endAt){S.rem=Math.max(0,S.endAt-Date.now());S.endAt=null}leaveQ();flushTime(true);saveS();S=null;hub();break}
  case'done':S=null;clearS();hub();break;
  case'redomiss':startRedo(S.ids.filter(x=>S.g[x]===false));break;
  case'rvall':root.querySelectorAll('.qb-rv').forEach(d=>d.open=true);break;
  case'rvmiss':{const l=document.getElementById('qb-rvl');l.innerHTML=reviewList(S.ids,'miss')||'<div class="muted">No missed questions.</div>';break}
  case'explain':{const q=BYID.get(b.dataset.q);go('tutor',q.front+' — answer: '+q.back);break}
  case'fig':go('figures',b.dataset.f);break;
  case'rep':repPanel(b.dataset.q);break;
  case'repsave':{const q=b.dataset.q,t=document.getElementById('rep-t-'+q);const R=LS.get('qreports',[]);R.push({id:q,ts:Date.now(),txt:t.value.trim().slice(0,600)});LS.set('qreports',R.slice(-100));document.getElementById('rep-m-'+q).textContent='Saved on this device ('+R.length+' report'+(R.length>1?'s':'')+'). You can also copy the text.';break}
  case'repsend':{const q=b.dataset.q,t=document.getElementById('rep-t-'+q),m=document.getElementById('rep-m-'+q),Q=BYID.get(q);const txt=(t.value||'').trim();if(!txt){m.textContent='Describe the problem first.';break}
    b.disabled=true;const R=LS.get('qreports',[]);R.push({id:q,ts:Date.now(),txt:txt.slice(0,600),sent:0});
    fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({missing:('[Question report] ID '+q+' · '+dName(Q.domain)+' · '+(Q.topic||'')+'\n'+txt).slice(0,1500),website:''})}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Could not send');R[R.length-1].sent=1;m.textContent='Sent. Thank you, this helps fix the question.'}).catch(e=>{m.textContent=(e.message||'Could not send')+' Saved on this device; you can copy the text instead.';b.disabled=false}).finally(()=>LS.set('qreports',R.slice(-100)));break}
  case'repcopy':{const q=b.dataset.q;copyText(repText(q)).then(()=>toast('Copied')).catch(()=>toast('Copy failed. Select the text and copy it.'));break}
  case'rmisc':startRedo(redoIds());break;
  case'wk':{LS.set('qprefs',Object.assign(LS.get('qprefs',{}),{mode:'tutor',scope:'domain',domain:b.dataset.v,sub:''}));tab='practice';hub();break}
  }}
/* ---------- analytics ---------- */
function readiness(rows){
  const R=rows.filter(r=>r.n>0),N=R.reduce((a,r)=>a+r.n,0),W=R.reduce((a,r)=>a+r.d.w,0);
  if(N<30||R.length<8)return `<div class="card"><h3>Estimated performance</h3><div class="muted">Answer at least 30 questions across 8 or more domains to see an estimate with its uncertainty range. So far: ${N} answers in ${R.length} domains.</div></div>`;
  let m=0,v=0;R.forEach(r=>{const w=r.d.w/W,p=(r.c+1)/(r.n+2);m+=w*r.c/r.n;v+=w*w*p*(1-p)/(r.n+2)});
  const se=Math.sqrt(v),lo=Math.max(0,m-1.96*se),hi=Math.min(1,m+1.96*se),cov=Math.round(100*W/META.domains.reduce((a,d)=>a+d.w,0));
  return `<div class="card"><h3>Estimated performance</h3><div class="qb-stat flat"><div><b>${Math.round(100*m)}%</b><span>weighted accuracy</span></div><div><b>${Math.round(100*lo)}–${Math.round(100*hi)}%</b><span>likely range (95%)</span></div><div><b>${cov}%</b><span>of exam weight covered</span></div></div><div class="muted">Based on ${N} answers in ${R.length} of ${META.domains.length} domains, weighted by ABP content-outline percentages. The range narrows as you answer more. This describes how you do on these practice questions only. It is not a prediction of an ABP exam result, and no pass is implied or guaranteed.</div></div>`}
function analytics(){
  const rows=META.domains.map(d=>{let n=0,c=0,seen=0;BANK.forEach(q=>{if(q.domain!==d.id)return;const s=ST[q.id];if(s&&s.n>0){seen++;n+=s.n;c+=s.c}});return{d,n,c,seen,tot:BANK.filter(q=>q.domain===d.id).length}});
  const N=rows.reduce((a,r)=>a+r.n,0),C=rows.reduce((a,r)=>a+r.c,0),seen=rows.reduce((a,r)=>a+r.seen,0);
  let ws=0,wt=0;rows.forEach(r=>{if(r.n){ws+=r.d.w*r.c/r.n;wt+=r.d.w}});
  const days={};const now=new Date();for(let i=13;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);days[ymdL(d)]={n:0,c:0}}
  const cf={s:[0,0],u:[0,0],g:[0,0]};let sec=0;
  LOG.forEach(l=>{const k=ymdL(new Date(l[4]));if(days[k]){days[k].n++;days[k].c+=l[1]}if(cf[l[2]]){cf[l[2]][0]++;cf[l[2]][1]+=l[1]}sec+=l[3]||0});
  const weak=rows.filter(r=>r.n>=3).map(r=>({r,gap:(1-r.c/r.n)*r.d.w})).sort((a,b)=>b.gap-a.gap).slice(0,5);
  const mx=Math.max(1,...Object.values(days).map(x=>x.n));
  const redo=redoIds().length;
  body().innerHTML=N?`
  <div class="card qb-stat"><div><b>${N}</b><span>answers</span></div><div><b>${pct(C,N)}%</b><span>accuracy</span></div><div><b>${seen}/${BANK.length}</b><span>seen</span></div><div><b>${wt?Math.round(100*ws/wt)+'%':'–'}</b><span>weighted</span></div></div>
  ${readiness(rows)}
  <div class="card"><h3>Last 14 days</h3><div class="qb-trend" role="img" aria-label="Accuracy by day for the last 14 days">${Object.entries(days).map(([k,v])=>`<div title="${k}: ${v.n?v.c+'/'+v.n:'no answers'}"><span class="qb-tb"><i style="height:${v.n?Math.max(4,pct(v.c,v.n)):0}%"></i></span><small>${k.slice(8)}</small><em>${v.n||''}</em></div>`).join('')}</div><div class="muted">Bar height is accuracy that day; the number below is how many questions you answered.</div></div>
  <div class="card"><h3>Accuracy by ABP domain</h3><div class="muted">Weights are the ABP content-outline percentages.</div>${rows.map(r=>domRow(r.d.name,r.d.w,r.c,r.n).replace('</small>',` · ${r.seen}/${r.tot} seen</small>`)).join('')}</div>
  <div class="card"><h3>Confidence calibration</h3><div class="qb-cal">${['s','u','g'].map(k=>`<div><b>${cf[k][0]?pct(cf[k][1],cf[k][0])+'%':'–'}</b><span>${CONF[k]} (${cf[k][0]})</span></div>`).join('')}</div><div class="muted">If “Sure” is much lower than you expect, slow down on questions that feel obvious. If “Guess” is high, you know more than you think.</div></div>
  <div class="card"><h3>Weak areas</h3>${weak.length?weak.map(w=>`<div class="qb-wk"><span><b>${ex(w.r.d.name)}</b><small>${pct(w.r.c,w.r.n)}% over ${w.r.n} answers · ${w.r.d.w}% of exam</small></span><button class="btn ghost sm" data-a="wk" data-v="${ex(w.r.d.id)}">Practice</button></div>`).join(''):'<div class="muted">Answer at least 3 questions in a domain to see it ranked here.</div>'}${redo?`<div class="qb-row" style="margin-top:10px"><button class="btn sm" data-a="rmisc">Redo pool (${redo})</button></div>`:''}</div>
  <div class="muted">Question time logged: ${Math.round(sec/60)} min. Your attempts are saved on this device and sync when you are signed in.</div>`
  :`<div class="card empty"><div class="big">📈</div><b>No answers yet</b><div class="muted">Do a tutor session or a timed block and your accuracy, weak areas and confidence calibration will appear here.</div><div class="qb-row" style="justify-content:center"><button class="btn" data-a="tab" data-v="practice">Start practicing</button></div></div>`}
/* ---------- MOCA-Peds style ---------- */
let M=null;
const MDEF={set:{n:20,sec:300,bank:true,bankMin:30},yr:{},log:[],miss:[],seen:{}};
const mget=()=>{const m=LS.get('moca',null)||{};return{set:Object.assign({},MDEF.set,m.set),yr:m.yr||{},log:m.log||[],miss:m.miss||[],seen:m.seen||{}}};
const msave=m=>{m.log=m.log.slice(-600);LS.set('moca',m)};
const qy=()=>{const d=new Date();return[String(d.getFullYear()),String(Math.floor(d.getMonth()/3)+1)]};
function mocaHub(){
  loadMoca().then(()=>{if(!body())return;mocaHubRender()}).catch(()=>{body().innerHTML='<div class="card"><b>Could not load the MOCA-style questions.</b></div>'})}
function mocaHubRender(){
  setFocus(false);
  const m=mget(),[y,q]=qy(),Y=m.yr[y]||{q:{},used:0},cur=(Y.q[q]||{a:0,c:0}),left=Math.max(0,m.set.n-cur.a),miss=m.miss.filter(x=>BYID.get(x)).length;
  const tA=Object.values(Y.q).reduce((a,x)=>a+x.a,0),tC=Object.values(Y.q).reduce((a,x)=>a+x.c,0);
  const bankLeft=Math.max(0,m.set.bankMin-(Y.used||0));
  body().innerHTML=`
  <div class="card qb-moca-note"><b>MOCA-Peds style practice</b><p>${ex(MOCA_NOTE)}</p><p class="muted">Like the real platform, this mode is open-resource: use references while you answer, but not other people. Reference: <a href="https://www.abp.org/faq/what-format-moca-peds" target="_blank" rel="noopener">ABP, format of MOCA-Peds ↗</a>. The pool here is ${MOCA.length} questions, so items can repeat across quarters.</p></div>
  <div class="card"><h3>Q${q} ${y}: ${cur.a} of ${m.set.n} answered</h3><div class="qb-bar2 tall"><i style="width:${Math.min(100,pct(cur.a,m.set.n))}%"></i></div>
   <div class="qb-row" style="margin-top:12px"><button class="btn" data-a="m-start" ${left?'':'disabled'}>${left?'Start session ('+left+' left this quarter)':'Quarter complete'}</button><button class="btn ghost" data-a="m-repeat" ${miss?'':'disabled'}>Repeat missed content (${miss})</button></div></div>
  <div class="card"><h3>${y} totals</h3><div class="qb-stat flat"><div><b>${tA}</b><span>answered</span></div><div><b>${tA?pct(tC,tA)+'%':'–'}</b><span>correct</span></div><div><b>${m.set.bank?bankLeft+' min':'off'}</b><span>time bank left</span></div></div>
   ${['1','2','3','4'].map(k=>{const x=Y.q[k]||{a:0,c:0};return `<div class="qb-dr"><div class="qb-dn"><span>Quarter ${k}</span><small>${x.c}/${x.a} correct</small></div><div class="qb-bar2"><i style="width:${Math.min(100,pct(x.a,m.set.n))}%"></i></div><b>${x.a}/${m.set.n}</b></div>`}).join('')}</div>
  <div class="card qb-form"><h3>Settings</h3><div class="muted">Defaults follow the public ABP description. Change them to suit your practice.</div>
   <label class="qb-f">Questions per quarter<input type="number" data-ms="n" min="1" max="50" value="${m.set.n}" inputmode="numeric"></label>
   <label class="qb-f">Seconds per question<input type="number" data-ms="sec" min="60" max="900" step="30" value="${m.set.sec}" inputmode="numeric"></label>
   <label class="qb-ck"><input type="checkbox" data-ms="bank" ${m.set.bank?'checked':''}><span>Use the extra-time bank</span></label>
   <label class="qb-f">Time bank minutes per year<input type="number" data-ms="bankMin" min="0" max="120" value="${m.set.bankMin}" inputmode="numeric"></label>
   <div class="muted">With the bank on, you can add one minute at a time to a question. Minutes added are removed from the bank for the year, even if you do not use them.</div></div>`}
function mocaSetting(t){const m=mget(),k=t.dataset.ms;m.set[k]=t.type==='checkbox'?t.checked:Math.max(+t.min||0,Math.min(+t.max||999,+t.value||+t.min||0));msave(m);if(t.type==='checkbox')mocaHubRender()}
function mocaStart(repeat){
  const m=mget(),[y,q]=qy(),cur=((m.yr[y]||{q:{}}).q[q])||{a:0};let n,ids;
  if(repeat){ids=shuf(m.miss.filter(x=>BYID.get(x))).slice(0,m.set.n)}
  else{n=Math.max(0,m.set.n-cur.a);ids=shuf(MOCA.map(x=>x.id)).sort((a,b)=>(m.seen[a]||0)-(m.seen[b]||0)).slice(0,n)}
  if(!ids.length){toast('Nothing to practice right now');return}
  M={ids,i:0,rep:!!repeat,ans:{},ord:{},stk:{},phase:'ask',res:[],t0:Date.now(),spent:0};mocaAsk();scrollTo(0,0)}
function mocaAsk(){
  setFocus(true);
  const m=mget(),id=M.ids[M.i],q=BYID.get(id),ord=ordOf(M,q),o=optsOf(q),sk=M.stk[id]||[],a=M.ans[id]||{};
  M.phase='ask';M.limit=m.set.sec;M.start=Date.now();M.extra=0;
  const[y]=qy(),bankLeft=Math.max(0,m.set.bankMin-((m.yr[y]||{}).used||0));
  root.innerHTML=`<div class="qb-bar"><button class="btn ghost sm" data-a="m-end">‹ End session</button><span class="qb-pos">${M.rep?'Repeat missed · ':''}Question ${M.i+1} of ${M.ids.length}</span><span class="qb-timer" id="qb-mt" role="timer">${fT(M.limit)}</span></div>
  <div class="qb-prog"><i style="width:${Math.round(100*M.i/M.ids.length)}%"></i></div>
  <div class="card qb-q"><div class="muted">MOCA-Peds style · open resource</div><p class="qb-stem">${ex(q.front)}</p>
  <div class="qb-opts">${ord.map((oi,p)=>`<div class="qb-orow"><button class="qb-opt${a.sel===oi?' sel':''}${sk.includes(oi)?' strk':''}" data-a="m-opt" data-oi="${oi}"><b>${LET[p]}</b><span>${ex(o[oi])}</span></button><button class="qb-x" data-a="m-strike" data-oi="${oi}" aria-label="Cross out option ${LET[p]}" aria-pressed="${sk.includes(oi)}">✕</button></div>`).join('')}</div>
  <div class="qb-row"><button class="btn" data-a="m-submit" id="qb-ms" ${a.sel==null?'disabled':''}>Submit answer</button>${m.set.bank&&bankLeft>0?`<button class="btn ghost" data-a="m-add" id="qb-madd">+1 min from time bank (${bankLeft} left)</button>`:''}</div></div>`}
function mocaTick(){
  if(!M||M.phase!=='ask')return;const left=M.limit-(Date.now()-M.start)/1000,el=document.getElementById('qb-mt');
  if(el){el.textContent=fT(left);el.classList.toggle('low',left<60)}
  if(left<=0)mocaSubmit(true)}
function mocaStop(){if(M&&!M.flushed){M.flushed=1;logMinutes(M.spent,'MOCA-Peds style practice')}}
function mocaSubmit(timeout){
  if(!M||M.phase!=='ask')return;const id=M.ids[M.i],q=BYID.get(id),a=M.ans[id]||(M.ans[id]={}),sec=Math.min(M.limit,(Date.now()-M.start)/1000);
  M.spent+=sec;M.phase='fb';const ok=a.sel===0,m=mget(),[y,qn]=qy();
  if(!M.rep){const Y=m.yr[y]||(m.yr[y]={q:{},used:0}),Q=Y.q[qn]||(Y.q[qn]={a:0,c:0});Q.a++;if(ok)Q.c++}
  m.seen[id]=Date.now();m.miss=m.miss.filter(x=>x!==id);if(!ok)m.miss.push(id);
  m.log.push([id,ok?1:0,Math.round(sec),0,0,Date.now(),M.rep?'r':'q']);msave(m);M.res.push({id,ok,sec,conf:0,rel:0,li:m.log.length-1});
  const rate=(k,lbl)=>`<div class="qb-rate"><span>${lbl}</span><div>${[1,2,3,4,5].map(n=>`<button class="qb-chip" data-a="m-rate" data-k="${k}" data-v="${n}" aria-pressed="false">${n}</button>`).join('')}</div></div>`;
  root.innerHTML=`<div class="qb-bar"><span class="qb-pos">Question ${M.i+1} of ${M.ids.length} · rationale</span></div><div class="card qb-q"><p class="qb-stem">${ex(q.front)}</p>${timeout?`<p class="muted">${a.sel==null?'Time ran out with no answer selected, so it counts as incorrect.':'Time ran out, so your selected answer was submitted.'}</p>`:''}${feedback(q,M,a,true)}
  <div class="qb-rates"><div class="muted">Optional ratings, like the real platform asks (1 = low, 5 = high).</div>${rate('conf','How confident were you in your answer?')}${rate('rel','How relevant is this to your practice?')}</div>
  <div class="qb-nav"><button class="btn" data-a="m-next">${M.i+1>=M.ids.length?'Finish':'Next question'}</button></div></div>`}
function mocaSummary(){
  setFocus(false);
  M.phase='sum';mocaStop();const r=M.res,c=r.filter(x=>x.ok).length,av=k=>{const v=r.filter(x=>x[k]);return v.length?(v.reduce((a,x)=>a+x[k],0)/v.length).toFixed(1):'–'};
  root.innerHTML=`<div class="qb-bar"><span class="qb-pos">MOCA-style session · results</span></div><div class="card qb-stat big"><div><b>${pct(c,r.length)}%</b><span>correct</span></div><div><b>${c}/${r.length}</b><span>questions</span></div><div><b>${r.length?fT(r.reduce((a,x)=>a+x.sec,0)/r.length):'–'}</b><span>avg time</span></div><div><b>${av('conf')} / ${av('rel')}</b><span>confidence / relevance</span></div></div>
  <div class="qb-nav">${r.some(x=>!x.ok)?`<button class="btn" data-a="m-repeat">Repeat missed content</button>`:''}<button class="btn ghost" data-a="m-done">Back to MOCA-Peds</button></div>`}
function mocaClick(a,b){
  const id=M&&M.ids?M.ids[M.i]:null;
  switch(a){
  case'm-start':mocaStart(false);break;
  case'm-repeat':mocaStart(true);break;
  case'm-opt':{const x=M.ans[id]||(M.ans[id]={});x.sel=+b.dataset.oi;root.querySelectorAll('.qb-opt').forEach(o=>o.classList.toggle('sel',+o.dataset.oi===x.sel));document.getElementById('qb-ms').disabled=false;break}
  case'm-strike':{const k=M.stk[id]||(M.stk[id]=[]),oi=+b.dataset.oi,i=k.indexOf(oi);i>=0?k.splice(i,1):k.push(oi);b.setAttribute('aria-pressed',i<0);b.parentNode.querySelector('.qb-opt').classList.toggle('strk',i<0);break}
  case'm-add':{const m=mget(),[y]=qy(),Y=m.yr[y]||(m.yr[y]={q:{},used:0}),left=m.set.bankMin-(Y.used||0);if(left<=0)break;Y.used=(Y.used||0)+1;msave(m);M.limit+=60;const nl=left-1;if(nl>0)b.textContent=`+1 min from time bank (${nl} left)`;else b.remove();toast('Added 1 minute');break}
  case'm-submit':mocaSubmit(false);break;
  case'm-rate':{const r=M.res[M.res.length-1];r[b.dataset.k]=+b.dataset.v;b.parentNode.querySelectorAll('.qb-chip').forEach(c=>{const on=c===b;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});const m=mget(),l=m.log[r.li];if(l){l[b.dataset.k==='conf'?3:4]=+b.dataset.v;msave(m)}break}
  case'm-next':if(M.i+1>=M.ids.length)mocaSummary();else{M.i++;mocaAsk();scrollTo(0,0)}break;
  case'm-end':{if(M.phase==='ask'&&!confirm('End this session? Answered questions are already saved.'))break;mocaStop();if(M.res.length&&M.phase!=='sum'){mocaSummary()}else{M=null;hub()}break}
  case'm-done':M=null;tab='moca';hub();break}}
/* ---------- home card ---------- */
function home(el){
  if(!el)return;loadMeta().then(m=>{if(!el.isConnected)return;const s=LS.get('qstate',{}),seen=Object.values(s).filter(x=>x.n>0).length,redo=Object.values(s).filter(x=>x.f||x.lc===0||(x.lc===1&&x.cf&&x.cf!=='s')).length,all=m.domains.length,cov=m.domains.filter(d=>d.n>0).length;
    el.innerHTML=`<div class="card qb-home"><h3>Question bank</h3><div class="qb-stat flat"><div><b>${m.total.toLocaleString()}</b><span>questions</span></div><div><b>${cov}/${all}</b><span>ABP domains</span></div><div><b>${m.moca}</b><span>MOCA-style</span></div></div>
    <div class="muted">${seen} seen · ${redo} in your Redo pool</div>
    <details class="qb-cov"><summary>Coverage by domain</summary>${m.domains.map(d=>`<div class="qb-cv"><span>${ex(d.name)}</span><b>${d.n}</b></div>`).join('')}</details>
    <div class="qb-row"><button class="btn" data-qb="go">Practice</button><button class="btn ghost" data-qb="moca">MOCA-Peds style</button></div></div>`;
    el.onclick=e=>{const b=e.target.closest('[data-qb]');if(!b)return;wantTab=b.dataset.qb==='moca'?'moca':'practice';go('practice')}}).catch(()=>{})}
window.QB={lbl:id=>{try{const q=BYID.get(id),s=ST&&ST[id];return q&&s&&s.n>0?qLabel(q):null}catch(e){return null}},mount,home,quick:o=>{PEND=o;wantTab='practice';go('practice')},meta:loadMeta,dom:()=>loadBank().then(()=>{loadState();const by={};BANK.forEach(q=>{const s=ST[q.id];if(s&&s.n>0){const r=by[q.domain]=by[q.domain]||{n:0,c:0};r.n+=s.n;r.c+=s.c}});return by}),total:()=>META?META.total:null,weak:()=>loadBank().then(()=>{loadState();const by={};BANK.forEach(q=>{const s=ST[q.id];if(s&&s.n>0){const r=by[q.domain]=by[q.domain]||{n:0,c:0};r.n+=s.n;r.c+=s.c}});return META.domains.map(d=>{const r=by[d.id]||{n:0,c:0};return{id:d.id,name:d.name,w:d.w,n:r.n,c:r.c}}).filter(r=>r.n>=3).map(r=>Object.assign(r,{gap:(1-r.c/r.n)*r.w})).sort((a,b)=>b.gap-a.gap).slice(0,5)})};loadMeta().catch(()=>{});
})();
