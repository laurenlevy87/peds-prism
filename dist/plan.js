/* Peds Prism — study schedule builder + study tips (M2). Storage: prism.timeline, prism.plan, prism.plandone, prism.tipchk */
(function(){
const DOMS=[["prev","Preventive Pediatrics / Well-Child Care",12],["id","Infectious Diseases",7],["mbh","Mental and Behavioral Health",6],["eent","Eye, Ear, Nose, and Throat",6],["adol","Adolescent Care",5],["cards","Cardiology",5],["pulm","Pulmonology",5],["gi","Gastroenterology",5],["neo","Fetal and Neonatal Care",4],["emerg","Emergency and Critical Care",4],["ortho","Orthopedics and Sports Medicine",4],["neuro","Neurology",4],["derm","Skin / Dermatology",4],["psy","Psychosocial Issues",3],["abuse","Child Abuse and Neglect",3],["heme","Hematology-Oncology",3],["allergy","Allergy and Immunology",3],["endo","Endocrinology",3],["neph","Nephrology, Fluids, and Electrolytes",3],["gu","Genitourinary System",3],["gen","Genetics, Dysmorphology, and Metabolic Disorders",2],["rheum","Rheumatology",2],["ethics","Ethics",2],["qi","Patient Safety, QI, and Research Methods",2]];
const DN={};DOMS.forEach(d=>DN[d[0]]=d[1]);
const SHORT={prev:'Preventive / well-child',id:'Infectious diseases',mbh:'Mental & behavioral health',eent:'Eye, ear, nose, throat',adol:'Adolescent care',cards:'Cardiology',pulm:'Pulmonology',gi:'Gastroenterology',neo:'Fetal & neonatal',emerg:'Emergency & critical care',ortho:'Orthopedics & sports med',neuro:'Neurology',derm:'Dermatology',psy:'Psychosocial',abuse:'Child abuse & neglect',heme:'Heme-onc',allergy:'Allergy & immunology',endo:'Endocrinology',neph:'Nephrology, fluids, lytes',gu:'Genitourinary',gen:'Genetics & metabolic',rheum:'Rheumatology',ethics:'Ethics',qi:'Safety, QI & research'};
const D2T={prev:'prev',id:'id',mbh:'mbh',eent:'derm',adol:'adol',cards:'cards',pulm:'pulm',gi:'gi',neo:'neo',emerg:'emerg',ortho:'msk',neuro:'neuro',derm:'derm',psy:'mbh',abuse:'abuse',heme:'heme',allergy:'allergy',endo:'endo',neph:'renal',gu:'renal',gen:'gen',rheum:'msk',ethics:'res',qi:'res'};
const DEFAULT_EXAM='2027-10-12';
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c,12)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const diffD=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const dow=s=>pd(s).getDay();
const monOf=s=>addD(s,-((dow(s)+6)%7));
const fmt=s=>{const d=pd(s);return WD[d.getDay()]+', '+MON[d.getMonth()]+' '+d.getDate()};
const fmtL=s=>{const d=pd(s);return MON[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear()};
const fmtR=s=>{const d=pd(s);return MON[d.getMonth()]+' '+d.getDate()};
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const todayS=()=>ymd(new Date());
const hrs=m=>{const h=m/60;return (Math.round(h*10)/10).toString().replace(/\.0$/,'')};

/* ---------- storage ---------- */
const getTL=()=>{const t=LS.get('timeline',null)||{};return Object.assign({exam:DEFAULT_EXAM,hpw:8,days:[1,2,3,4,5],weak:[],time:'19:00'},t)};
const setTL=t=>LS.set('timeline',Object.assign({},t,{updated:Date.now()}));
const getPlan=()=>LS.get('plan',null);
const getDone=()=>LS.get('plandone',{});
window.prismTimeline={get:getTL,set:setTL,DEFAULT_EXAM};
window.prismTimeline.card=function(){const t=getTL(),n=Math.round((pd(t.exam)-pd(todayS()))/864e5);
  const wk=(t.weak||[]).map(w=>SHORT[w]).filter(Boolean);
  return `<div class="card pl-tlc"><div class="pl-hh"><b>⏳ ${n>0?n+' day'+(n===1?'':'s')+' to your exam':n===0?'Exam day':'Exam date has passed'}</b><button class="lnk" data-go="plan" data-arg="build">Edit timeline ›</button></div><div class="pl-tlr"><span><small class="muted">Exam date</small><b>${fmtL(t.exam)}</b></span><span><small class="muted">Per week</small><b>${t.hpw} h · ${(t.days||[]).length} day${(t.days||[]).length===1?'':'s'}</b></span></div><div class="muted pl-tlw">${wk.length?'Weak areas: '+E(wk.join(', ')):'No weak areas chosen yet. Answer some practice questions and use “Fill from Analytics” in the plan.'}</div></div>`};

/* ---------- generator ---------- */
function stride(weights){ // stride scheduler: heavier domains recur more often, evenly spaced
  const L=weights.filter(x=>x[1]>0).map(x=>({id:x[0],s:1/x[1],p:0}));L.forEach(x=>x.p=x.s/2);
  return{next(){let b=L[0];for(const x of L)if(x.p<b.p-1e-9)b=x;b.p+=b.s;return b.id}}}
function generate(cfg,keep){
  const today=todayS(),ex=cfg.exam;
  const span=diffD(today,ex);if(span<1)return[];
  const days=[];for(let i=0;i<span;i++){const d=addD(today,i);if(cfg.days.includes(dow(d)))days.push(d)}
  const nd=Math.max(1,cfg.days.length);
  const sMin=Math.max(15,Math.min(180,Math.round(cfg.hpw*60/nd/5)*5));
  const weakSet=new Set(cfg.weak||[]);
  const adj=DOMS.map(d=>[d[0],d[2]*(weakSet.has(d[0])?1.75:1)]);
  const q=stride(adj),qw=stride(adj.filter(x=>weakSet.has(x[0])));
  const finalDays=span>=120?21:span>=45?14:7;
  const rest=Math.max(0,span-finalDays);
  const foundUntil=span>=45?Math.round(rest*0.62):0; // days from today
  const phaseOf=d=>{const i=diffD(today,d);if(span-i<=finalDays)return'final';if(i<foundUntil)return'found';return'consol'};
  const items=[];const hist=[];let k=0;
  const byWeek={};days.forEach(d=>{(byWeek[monOf(d)]=byWeek[monOf(d)]||[]).push(d)});
  const TPL=['timed','weak','domain','mixed','review','domain','weak'];
  const FIN=['mock','review','timed','weak','mixed','review','light'];
  Object.keys(byWeek).sort().forEach(wk=>{
    const ds=byWeek[wk];const n=ds.length;
    ds.forEach((d,j)=>{
      const ph=phaseOf(d),dte=diffD(d,ex);let y,o='',r='';
      if(dte<=2){y='light'}
      else if(ph==='found'){y=(n>=3&&j===n-1)?'mixed':'domain'}
      else if(ph==='consol'){y=TPL[j%TPL.length]}
      else{y=FIN[j%FIN.length]}
      if(y==='domain'||(y==='weak'&&!weakSet.size)){y='domain';o=q.next();
        // spaced retrieval: revisit a domain studied ~1 week and ~1 month ago
        const a=hist[hist.length-Math.max(1,n)],b=hist[hist.length-Math.max(1,n)*4];r=a&&a!==o?a:(b&&b!==o?b:'')}
      else if(y==='weak'){o=qw.next()}
      if(o)hist.push(o);
      items.push({id:d+'/'+(k++),d,y,o,r,m:sMin,p:ph==='found'?'F':ph==='consol'?'C':'X'});
    });
  });
  // day before exam: logistics/rest even when the day is not a study day
  const eve=addD(ex,-1);if(diffD(today,eve)>=0&&!items.some(i=>i.d===eve))items.push({id:eve+'/'+(k++),d:eve,y:'rest',o:'',r:'',m:20,p:'X'});
  items.forEach(i=>{if(i.d===eve&&i.y!=='rest'){i.y='rest';i.m=Math.min(i.m,30);i.o=''}});
  items.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id<b.id?-1:1);
  return keep?keep.concat(items):items;
}
function coverage(cfg){const it=generate(cfg);const s=new Set(it.filter(i=>i.y==='domain'&&i.o).map(i=>i.o));return{n:it.length,doms:s.size,mins:it.reduce((a,b)=>a+b.m,0),first:it.filter(i=>i.p==='F').length}}

/* ---------- describing items ---------- */
const TYPE={domain:'Learn + practice',mixed:'Mixed review',weak:'Weak-area repair',timed:'Timed mixed block',mock:'Mock exam block',review:'Missed-question review',light:'Light review',rest:'Rest & logistics'};
function steps(it){
  const m=it.m,dn=SHORT[it.o]||'',rv=SHORT[it.r]||'';
  const qn=Math.max(5,Math.round((m*0.6)/2.5/5)*5);
  switch(it.y){
  case'domain':{const L=Math.max(5,Math.round(m*0.35/5)*5),Q=Math.max(5,m-L-(rv?10:0));
    return[...(rv?[`10 min · Recall warm-up: from memory, write or say the key points of ${rv}, then check yourself.`]:[]),`${L} min · Review ${dn}: the outline topic, then any interactive figures.`,`${Q} min · Questions in ${dn} (tutor mode, about ${Math.max(5,Math.round(Q/2.5/5)*5)}). Read every explanation, including for the ones you got right.`]}
  case'mixed':return[`${Math.round(m*0.7)} min · Mixed questions across several domains (about ${qn}). Mixing topics feels harder and helps you tell similar conditions apart.`,`${m-Math.round(m*0.7)} min · Redo the ones you missed this week, without looking at the explanations first.`];
  case'weak':return[`${Math.round(m*0.3)} min · Re-read the outline and figures for ${dn||'your weakest area'}.`,`${m-Math.round(m*0.3)} min · Questions in ${dn||'your weakest area'}, then write down one fix for each miss.`];
  case'timed':return[`${Math.round(m*0.6)} min · A timed mixed block (about ${Math.max(10,Math.round(m*0.6/1.5/5)*5)} questions). Practice pacing and flagging.`,`${m-Math.round(m*0.6)} min · Review every question, especially the ones you were unsure of.`];
  case'mock':return[`${Math.round(m*0.65)} min · Mock block under test conditions: timer on, no looking things up.`,`${m-Math.round(m*0.65)} min · Review. Sort misses into knowledge gaps, misread questions and pacing.`];
  case'review':return[`${m} min · Go through your missed and flagged questions. Try to answer before opening the explanation, then note the rule you will use next time.`];
  case'light':return[`${Math.min(m,45)} min max · Flip through flashcards and your own notes. No new topics and no long question blocks.`];
  case'rest':return['No studying today. Confirm your test center, travel and ID, pack what you need, eat well and protect your sleep.'];
  }return[]}
function title(it){const d=SHORT[it.o];return it.y==='domain'?`Learn + practice: ${d}`:it.y==='weak'&&d?`Weak-area repair: ${d}`:TYPE[it.y]||it.y}
function actions(it){
  const a=[];const o=it.o;
  if(it.y==='domain'||it.y==='weak'){a.push(`<button class="btn ghost sm" data-pl="topic" data-v="${E(D2T[o]||'')}">🗂 Outline</button><button class="btn ghost sm" data-pl="figs" data-v="${E(o)}">🧩 Figures</button><button class="btn sm" data-pl="prac" data-v="${E(o)}">✓ Questions</button>`)}
  else if(it.y==='mixed'||it.y==='timed'||it.y==='mock'||it.y==='review'){a.push(`<button class="btn sm" data-pl="prac" data-v="">✓ Open Practice</button>`)}
  else if(it.y==='light'){a.push(`<button class="btn ghost sm" data-pl="go" data-v="topics">🗂 Outline</button>`)}
  else if(it.y==='rest'){a.push(`<button class="btn ghost sm" data-pl="go" data-v="tips">📋 Test-day checklist</button>`)}
  return a.join('')}

/* ---------- plan helpers ---------- */
function planInfo(){const pl=getPlan();if(!pl||!pl.items)return null;const done=getDone();const t=todayS();
  const due=pl.items.filter(i=>i.d<=t);const dd=due.filter(i=>done[i.id]);
  const miss=pl.items.filter(i=>i.d<t&&!done[i.id]&&diffD(i.d,t)<=14);
  return{pl,done,due,dd,miss,today:pl.items.filter(i=>i.d===t),next:pl.items.find(i=>i.d>t),totalDone:pl.items.filter(i=>done[i.id]).length}}
function weekNo(pl,d){const first=pl.items.length?monOf(pl.items[0].d):monOf(todayS());return Math.floor(diffD(first,monOf(d))/7)+1}
const PH={F:'Foundation',C:'Consolidation',X:'Final stretch'};
function toggleDone(id){const d=getDone();if(d[id])delete d[id];else d[id]=Date.now();LS.set('plandone',d);document.dispatchEvent(new CustomEvent('prism:plan'))}
function itemRow(it,done,opts){opts=opts||{};const dn=!!done[it.id];
  return `<div class="pl-it${dn?' dn':''}" data-pid="${E(it.id)}"><button class="pl-ck" data-pl="ck" data-v="${E(it.id)}" role="checkbox" aria-checked="${dn}" aria-label="Mark done: ${E(title(it))}">${dn?'✓':''}</button>
   <div class="pl-bd"><div class="pl-t"><b>${E(title(it))}</b><span class="pl-m">${it.m} min</span></div>
   ${opts.date?`<div class="muted">${fmt(it.d)} · ${PH[it.p]}</div>`:''}
   ${opts.full?`<ul class="pl-st">${steps(it).map(s=>`<li>${E(s)}</li>`).join('')}</ul><div class="row">${actions(it)}</div>`:''}</div></div>`}

/* ---------- ICS / print ---------- */
const icsE=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
function fold(l){const o=[];while(l.length>60){o.push(l.slice(0,60));l=' '+l.slice(60)}o.push(l);return o.join('\r\n')}
function buildIcs(pl,cfg){
  const t=todayS(),[hh,mm]=(cfg.time||'19:00').split(':').map(Number);
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Peds Prism//Study plan//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Peds Prism study plan'];
  pl.items.filter(i=>i.d>=t&&i.y!=='rest').forEach(i=>{
    const[y,mo,d]=i.d.split('-');
    L.push('BEGIN:VEVENT','UID:'+i.id.replace('/','-')+'@peds-prism','DTSTAMP:'+stamp,`DTSTART:${y}${mo}${d}T${pad(hh)}${pad(mm)}00`,'DURATION:PT'+i.m+'M',fold('SUMMARY:'+icsE('Peds Prism: '+title(i))),fold('DESCRIPTION:'+icsE(steps(i).join('\n'))),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Study block','TRIGGER:-PT10M','END:VALARM','END:VEVENT')});
  pl.items.filter(i=>i.d>=t&&i.y==='rest').forEach(i=>{const[y,mo,d]=i.d.split('-');
    L.push('BEGIN:VEVENT','UID:'+i.id.replace('/','-')+'@peds-prism','DTSTAMP:'+stamp,`DTSTART;VALUE=DATE:${y}${mo}${d}`,fold('SUMMARY:'+icsE('Peds Prism: Rest & logistics before the exam')),'END:VEVENT')});
  const[ey,em,ed]=cfg.exam.split('-');
  L.push('BEGIN:VEVENT','UID:exam-'+cfg.exam+'@peds-prism','DTSTAMP:'+stamp,`DTSTART;VALUE=DATE:${ey}${em}${ed}`,fold('SUMMARY:'+icsE('ABP General Pediatrics exam (your target date)')),fold('DESCRIPTION:'+icsE('Confirm the real dates and your appointment at abp.org.')),'END:VEVENT','END:VCALENDAR');
  return L.join('\r\n')+'\r\n'}
function exportIcs(){const pl=getPlan();if(!pl)return;const blob=new Blob([buildIcs(pl,getTL())],{type:'text/calendar;charset=utf-8'});
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='peds-prism-study-plan.ics';document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000)}
function printPlan(){const pl=getPlan();if(!pl)return;const cfg=getTL(),done=getDone();
  let h=`<h1>Peds Prism study plan</h1><p>Exam target: ${fmtL(cfg.exam)} · ${cfg.hpw} h/week · ${cfg.days.map(d=>WD[d]).join(', ')}${cfg.weak.length?' · Weak areas: '+cfg.weak.map(w=>SHORT[w]).join(', '):''}</p><p class="pp-n">A suggested plan, not a guarantee of any exam result. Generated ${fmtL(todayS())}.</p>`;
  const wk={};pl.items.forEach(i=>{(wk[monOf(i.d)]=wk[monOf(i.d)]||[]).push(i)});
  Object.keys(wk).sort().forEach(w=>{const L=wk[w];h+=`<h2>Week ${weekNo(pl,w)} · ${fmtR(w)}–${fmtR(addD(w,6))} · ${PH[L[0].p]} · ${hrs(L.reduce((a,b)=>a+b.m,0))} h</h2><ul>${L.map(i=>`<li>${done[i.id]?'☑':'☐'} ${fmt(i.d)} · ${E(title(i))} · ${i.m} min</li>`).join('')}</ul>`});
  h+=`<p class="pp-n">© 2026 Lauren Levy · Peds Prism™. All rights reserved. Educational use only; not affiliated with the American Board of Pediatrics.</p>`;
  const el=document.createElement('div');el.className='pl-print';el.innerHTML=h;document.body.appendChild(el);document.body.classList.add('pl-printing');
  const clean=()=>{el.remove();document.body.classList.remove('pl-printing');window.removeEventListener('afterprint',clean)};window.addEventListener('afterprint',clean);setTimeout(()=>window.print(),50);setTimeout(clean,120000)}

/* ---------- views ---------- */
let TAB='today';
function tabs(t){return `<div class="pl-tabs" role="tablist">${[['today','Today'],['weeks','Weeks'],['build','Build']].map(x=>`<button role="tab" aria-selected="${x[0]===t}" class="${x[0]===t?'on':''}" data-pl="tab" data-v="${x[0]}">${x[1]}</button>`).join('')}<button data-pl="go" data-v="tips">Study tips ›</button></div>`}
function bar(a,b){const p=b?Math.round(100*a/b):0;return `<div class="pl-bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>`}
function head(I){const cfg=getTL(),t=todayS(),dte=diffD(t,cfg.exam);
  const wkAll=Math.ceil((diffD(I.pl.items[0]?I.pl.items[0].d:t,cfg.exam)+1)/7);
  return `<div class="card pl-head"><div class="pl-hr"><div><b>${dte>0?dte+' days':'Exam day'}</b><span class="muted">to ${fmtL(cfg.exam)}</span></div><div><b>${hrs(cfg.hpw*60)} h</b><span class="muted">per week</span></div><div><b>${I.dd.length}/${I.due.length||0}</b><span class="muted">sessions done so far</span></div></div>${bar(I.dd.length,I.due.length)}
  ${I.today[0]||I.next?`<div class="muted">Week ${weekNo(I.pl,I.today[0]?I.today[0].d:I.next.d)} of ${wkAll} · ${PH[(I.today[0]||I.next).p]} phase</div>`:''}</div>`}
function vToday(){const I=planInfo();if(!I)return vBuild(true);const t=todayS();
  let h=head(I);
  if(I.miss.length)h+=`<div class="card pl-note">${I.miss.length} earlier session${I.miss.length>1?'s':''} from the last two weeks ${I.miss.length>1?'are':'is'} not ticked. Tick what you did. If life got in the way, <button class="lnk" data-pl="regen">re-spread the plan from today</button>. Missing days is normal and not a failure.</div>`;
  if(I.today.length){h+=`<h3 class="pl-h">Today · ${fmt(t)}</h3>`+I.today.map(i=>`<div class="card pl-card">${itemRow(i,I.done,{full:true})}</div>`).join('')}
  else h+=`<div class="card"><b>No session scheduled today.</b><div class="muted">Rest is part of the plan. ${I.next?`Next: ${fmt(I.next.d)} · ${E(title(I.next))} (${I.next.m} min).`:'You have reached the end of the plan.'}</div></div>`;
  if(I.next&&I.today.length)h+=`<div class="muted pl-nx">Next: ${fmt(I.next.d)} · ${E(title(I.next))}</div>`;
  const nm=I.pl.items.filter(i=>i.d<t&&!I.done[i.id]).length;
  return h}
function vWeeks(){const I=planInfo();if(!I)return vBuild(true);const t=todayS();const wk={};I.pl.items.forEach(i=>{(wk[monOf(i.d)]=wk[monOf(i.d)]||[]).push(i)});
  const cw=monOf(t);let h=head(I);
  h+=Object.keys(wk).sort().map(w=>{const L=wk[w],dn=L.filter(i=>I.done[i.id]).length,cur=w===cw||(w>cw&&!Object.keys(wk).some(x=>x===cw)&&w===Object.keys(wk).sort().find(x=>x>cw));
    return `<details class="card pl-wk" ${cur?'open data-cur="1"':''}><summary><span><b>Week ${weekNo(I.pl,w)}</b> · ${fmtR(w)}–${fmtR(addD(w,6))}</span><span class="muted">${PH[L[0].p]} · ${hrs(L.reduce((a,b)=>a+b.m,0))} h · ${dn}/${L.length}</span></summary><div class="pl-wkb">${L.map(i=>itemRow(i,I.done,{date:true,full:i.d>=t&&i.d<=addD(t,6)})).join('')}</div></details>`}).join('');
  return h}
function vBuild(first){const cfg=getTL(),I=planInfo();
  const chips=DOMS.map(d=>`<button type="button" class="chip pl-w${cfg.weak.includes(d[0])?' on':''}" data-pl="wk" data-v="${d[0]}" aria-pressed="${cfg.weak.includes(d[0])}">${E(SHORT[d[0]])} <small>${d[2]}%</small></button>`).join('');
  return `${first?`<div class="card"><h3>Build your study schedule</h3><div class="muted">Tell me your exam date and how much time you really have. I will spread the ABP content areas across your weeks in proportion to their exam weight, put extra time on your weak areas, and revisit topics on a spaced schedule. It is a suggestion you can change, not a promise about any exam result.</div></div>`:''}
  <form class="card pl-form" id="plf" onsubmit="return false">
   <label class="pl-f"><span>Exam date</span><input type="date" id="plx" value="${E(cfg.exam)}" min="${todayS()}"><small class="muted">Default is the Oct 12, 2027 window start. Confirm your actual date with the ABP.</small></label>
   <label class="pl-f"><span>Hours per week: <b id="plhv">${cfg.hpw}</b></span><input type="range" id="plh" min="2" max="30" step="1" value="${cfg.hpw}"></label>
   <div class="pl-f"><span>Days available</span><div class="pl-days">${[1,2,3,4,5,6,0].map(d=>`<button type="button" class="chip${cfg.days.includes(d)?' on':''}" data-pl="day" data-v="${d}" aria-pressed="${cfg.days.includes(d)}">${WD[d]}</button>`).join('')}</div></div>
   <label class="pl-f"><span>Usual start time (for calendar export)</span><input type="time" id="plt" value="${E(cfg.time)}"></label>
   <div class="pl-f"><span>Weak areas <small class="muted">(get about 75% more time)</small></span><div class="pl-wchips" id="plwk">${chips}</div><div class="row"><button type="button" class="btn ghost sm" data-pl="autoweak">📈 Fill from my Analytics</button><button type="button" class="btn ghost sm" data-pl="clrweak">Clear</button><span class="muted" id="plwm"></span></div></div>
   <div class="card pl-prev" id="plp"></div>
   <div class="row"><button type="button" class="btn" data-pl="gen">${I?'↻ Regenerate from today':'Build my plan'}</button>${I?`<button type="button" class="btn ghost" data-pl="ics">📅 Export .ics</button><button type="button" class="btn ghost" data-pl="print">🖨 Print</button>`:''}</div>
   ${I?`<div class="muted">Regenerating keeps your past sessions and ticks, and rebuilds everything from today with these settings.</div><div class="row"><button type="button" class="btn ghost sm" data-pl="reset">Delete plan</button></div>`:''}
  </form>
  <div class="card"><h3>How the plan works</h3><ul class="pl-how"><li><b>Weighted by the ABP outline.</b> Domains with a bigger share of the exam (for example preventive pediatrics at 12%) recur more often, spaced out evenly rather than in one block.</li><li><b>Three phases.</b> Foundation (domain by domain), consolidation (mixed questions, weak-area repair, timed blocks), then a final stretch with mock blocks, light review and a rest day before the exam.</li><li><b>Spaced retrieval built in.</b> Each learning session opens with a short recall of a domain you studied about a week or a month earlier.</li><li><b>Limits.</b> Weights come from the published content outline the questions here are tagged to. Check abp.org for the current outline and exam dates. This plan cannot predict or guarantee a result.</li></ul></div>`}
function updPrev(){const el=document.getElementById('plp');if(!el)return;const cfg=readForm();const span=diffD(todayS(),cfg.exam);
  if(!cfg.days.length){el.innerHTML='<b>Pick at least one study day.</b>';return}
  if(span<1){el.innerHTML='<b>Choose an exam date in the future.</b>';return}
  const c=coverage(cfg),sm=Math.max(15,Math.min(180,Math.round(cfg.hpw*60/cfg.days.length/5)*5)),wks=Math.ceil(span/7);
  const notes=[];if(sm<=20)notes.push('Sessions this short work best as quick question sets; consider adding a day.');if(cfg.hpw*60/cfg.days.length>180)notes.push('Sessions are capped at 3 hours so the plan will total fewer hours than you entered. Add days or lower the hours.');
  if(c.doms<24&&c.first>0)notes.push(`At this pace the foundation phase gives a first pass to ${c.doms} of 24 domains; the remaining lowest-weight domains are covered by mixed review. More hours or days would cover more.`);
  if(span<45)notes.push('Your exam is close, so the plan skips the long foundation phase and goes mostly to mixed and timed practice.');
  el.innerHTML=`<b>${wks} week${wks===1?'':'s'} · ${c.n} session${c.n===1?'':'s'} · about ${sm} min each</b><div class="muted">Roughly ${hrs(c.mins)} h in total.</div>${notes.map(n=>`<div class="muted pl-warn">• ${E(n)}</div>`).join('')}`}
function readForm(){const cfg=getTL();const x=document.getElementById('plx'),h=document.getElementById('plh'),t=document.getElementById('plt');
  if(x&&x.value)cfg.exam=x.value;if(h)cfg.hpw=+h.value;if(t&&t.value)cfg.time=t.value;
  cfg.days=[...document.querySelectorAll('#plf [data-pl=day].on')].map(b=>+b.dataset.v);
  cfg.weak=[...document.querySelectorAll('#plf [data-pl=wk].on')].map(b=>b.dataset.v);return cfg}
function saveForm(){const c=readForm();setTL(c);return c}

/* ---------- screen ---------- */
function render(){const I=planInfo();const t=I?TAB:'build';
  V.innerHTML=(I?tabs(t):'')+`<div id="plbody">${t==='today'?vToday():t==='weeks'?vWeeks():vBuild(!I)}</div>`;
  if(t==='build')updPrev();
  if(t==='weeks'){const c=V.querySelector('[data-cur]');if(c)setTimeout(()=>c.scrollIntoView({block:'start'}),0)}}
function msg(el,t){const m=document.getElementById('plwm');if(m){m.textContent=t}}
window.plan=function(arg){V.className='v-plan';TAB=arg==='weeks'||arg==='build'?arg:(arg==='today'?'today':(getPlan()?'today':'build'));render();
  V.onclick=e=>{const b=e.target.closest('[data-pl]');if(!b)return;const a=b.dataset.pl,v=b.dataset.v;
    if(a==='tab'){TAB=v;render();window.scrollTo(0,0)}
    else if(a==='ck'){toggleDone(v);const y=window.scrollY;render();window.scrollTo(0,y)}
    else if(a==='topic'){if(v)go('topics',v)}
    else if(a==='figs'){if(window.FIGHUB){FIGHUB.q='';FIGHUB.d=v}go('figures')}
    else if(a==='prac'){go('practice',v||undefined)}
    else if(a==='go'){go(v)}
    else if(a==='day'){b.classList.toggle('on');b.setAttribute('aria-pressed',b.classList.contains('on'));updPrev()}
    else if(a==='wk'){b.classList.toggle('on');b.setAttribute('aria-pressed',b.classList.contains('on'));updPrev()}
    else if(a==='clrweak'){document.querySelectorAll('#plf [data-pl=wk]').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-pressed','false')});updPrev()}
    else if(a==='autoweak'){msg('','Checking your answers…');weakFromAnalytics().then(w=>{document.querySelectorAll('#plf [data-pl=wk]').forEach(x=>{const on=w.includes(x.dataset.v);x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});msg('',w.length?`Filled ${w.length} from your answers.`:'No domain under 80% with 3+ answers yet.');updPrev()})}
    else if(a==='gen'||a==='regen'){const cfg=a==='regen'?getTL():saveForm();if(!cfg.days.length){alert('Pick at least one study day.');return}if(diffD(todayS(),cfg.exam)<1){alert('Choose an exam date in the future.');return}
      const old=getPlan(),t=todayS();const keep=old&&old.items?old.items.filter(i=>i.d<t):[];
      LS.set('plan',{v:1,gen:Date.now(),exam:cfg.exam,items:generate(cfg,keep)});TAB='today';render();window.scrollTo(0,0)}
    else if(a==='ics')exportIcs();
    else if(a==='print')printPlan();
    else if(a==='reset'){if(confirm('Delete your schedule? Your ticks stay saved, and you can build a new one any time.')){localStorage.removeItem('prism.plan');TAB='build';render()}}
  };
  V.oninput=e=>{if(e.target.id==='plh'){document.getElementById('plhv').textContent=e.target.value}if(e.target.closest('#plf')){updPrev()}};
  V.onchange=e=>{if(e.target.closest&&e.target.closest('#plf')){setTL(readForm());updPrev()}};
};
function weakFromAnalytics(){if(window.PrismLog&&PrismLog.weak)return PrismLog.weak(3).then(r=>r.filter(x=>x.acc<0.8).map(x=>x.id)).catch(()=>[]);if(window.QB&&QB.weak)return QB.weak().then(r=>r.filter(x=>x.c/x.n<0.8).map(x=>x.id)).catch(()=>[]);return Promise.resolve([])}

/* ---------- home card ---------- */
window.planHomeCard=function(){const I=planInfo();
  if(!I)return `<button class="card hlink" data-go="plan"><span class="hli">🗓</span><span><b>Build your study schedule</b><span class="muted">Exam date, hours per week, weak areas → a week-by-week plan</span></span><span class="hla">›</span></button>`;
  const rows=I.today.length?I.today.map(i=>itemRow(i,I.done,{})).join(''):`<div class="muted">No session today. ${I.next?`Next: ${fmt(I.next.d)} · ${E(title(I.next))}.`:''}</div>`;
  return `<div class="card pl-home" id="plhome"><div class="pl-hh"><h3>Today's plan</h3><button class="lnk" data-go="plan">Open plan ›</button></div>${rows}${bar(I.dd.length,I.due.length)}<div class="muted">${I.dd.length}/${I.due.length} sessions done so far</div></div>`};
window.planSide=function(){const I=planInfo();
  if(!I)return `<div class="sp-empty muted">No schedule yet. <button class="lnk" data-sp-go="plan" data-arg="build">Build one ›</button></div>`;
  const rows=I.today.length?I.today.map(i=>itemRow(i,I.done,{})).join(''):`<div class="muted">No session today. ${I.next?`Next: ${fmt(I.next.d)} · ${E(title(I.next))}.`:''}</div>`;
  return `<div class="pl-home" id="plside">${rows}${bar(I.dd.length,I.due.length)}<div class="muted">${I.dd.length}/${I.due.length} sessions done so far</div></div>`};
window.planToggle=toggleDone;
window.planHomeBind=function(root){const h=root.querySelector('#plhome');if(!h)return;h.addEventListener('click',e=>{const b=e.target.closest('[data-pl=ck]');if(!b)return;e.stopPropagation();toggleDone(b.dataset.v);const n=document.createElement('div');n.innerHTML=planHomeCard();h.replaceWith(n.firstElementChild);planHomeBind(root)});};

/* ---------- tips ---------- */
const REFS=[
['Dunlosky J, Rawson KA, Marsh EJ, Nathan MJ, Willingham DT. Improving students\' learning with effective learning techniques. Psychol Sci Public Interest. 2013;14(1):4-58.'],
['Roediger HL, Karpicke JD. Test-enhanced learning: taking memory tests improves long-term retention. Psychol Sci. 2006;17(3):249-255.'],
['Larsen DP, Butler AC, Roediger HL. Test-enhanced learning in medical education. Med Educ. 2008;42(10):959-966.'],
['Cepeda NJ, Pashler H, Vul E, Wixted JT, Rohrer D. Distributed practice in verbal recall tasks: a review and quantitative synthesis. Psychol Bull. 2006;132(3):354-380.'],
['Cepeda NJ, Vul E, Rohrer D, Wixted JT, Pashler H. Spacing effects in learning: a temporal ridgeline of optimal retention. Psychol Sci. 2008;19(11):1095-1102.'],
['Hatala RM, Brooks LR, Norman GR. Practice makes perfect: the critical role of mixed practice in the acquisition of ECG interpretation skills. Adv Health Sci Educ. 2003;8(1):17-26.'],
['Rohrer D, Dedrick RF, Stershic S. Interleaved practice improves mathematics learning. J Educ Psychol. 2015;107(3):900-908.'],
['Gollwitzer PM. Implementation intentions: strong effects of simple plans. Am Psychol. 1999;54(7):493-503.'],
['Diekelmann S, Born J. The memory function of sleep. Nat Rev Neurosci. 2010;11(2):114-126.']];
const TIPS=[
['🧠','Test yourself instead of re-reading','Strong evidence',
 'Trying to recall an answer strengthens memory more than reading the same material again. In controlled studies the advantage shows up most on tests a week or more later, which is the situation you are in.',
 ['After each outline topic, close it and write or say everything you can recall. Then check what you missed.','Answer practice questions before reading any explanation, and make a guess even when unsure.','Use the flashcards in recall mode: say the answer out loud before flipping.'],[1,2,3],[['✓ Practice','prac']]],
['📆','Space it out and come back','Strong evidence',
 'The same total study time spread over several sessions beats one long session. Longer gaps help more when you need to remember for longer. One large study suggested the best gap is very roughly 10 to 20 percent of how long you need to remember. For an exam many months away, that points to reviews weeks apart, not days.',
 ['Revisit each domain at least three times before the exam: first pass, a review a few weeks later, and again in the final months.','Keep short, frequent sessions in the plan rather than only weekend marathons.','Your schedule opens each learning block with a short recall of an earlier domain for this reason.'],[1,4,5],[['🗓 Study plan','plan']]],
['🔀','Mix topics (interleave) once you have the basics','Moderate evidence',
 'Practicing several related topics in a shuffled order, instead of finishing one topic before the next, usually feels harder but improves your ability to pick the right diagnosis or approach. Most of the evidence is from math and category learning, with some from medical image reading; direct evidence for board exams is limited.',
 ['Learn a domain in a block first, then switch to mixed question sets that blend domains.','Focus on lookalikes: Kawasaki disease versus other fevers with rash, or different causes of the same lab pattern.','Do not worry if your mixed-block scores run lower than single-topic blocks. That is expected.'],[6,7],[['✓ Mixed practice','prac']]],
['📝','Use a question bank to learn, not just to measure','Moderate evidence',
 'Practice questions are retrieval practice with feedback. The explanations are where most of the learning happens, including for questions you got right by guessing. A score on questions you have already seen mostly shows memory of those items.',
 ['Early on use tutor mode and read every explanation. Later add timed blocks for pacing and stamina.','Rate your confidence before you check. A confident wrong answer is the most useful miss to study.','Keep a short list of your own rules from missed questions (one line each) and reread it weekly.','Spread questions across all domains by exam weight. Do not only drill topics you already like.','Do not rely on a single score to judge readiness. Different banks and exams differ, and none can promise an ABP result.'],[2,3],[['✓ Practice','prac'],['📈 Analytics','progress']]],
['🎯','Make an if-then plan','Moderate evidence',
 'Deciding in advance when and where you will study ("after clinic on Tuesday I will do 20 questions at the library") makes follow-through more likely than a general intention.',
 ['Put your sessions in the calendar with the .ics export from the plan.','Pick a default fallback: if a session is missed, do 15 minutes the next day instead of skipping.','Start small on bad weeks. A short session still counts.'],[8],[['🗓 Plan','plan']]],
['😴','Protect sleep and breaks','Moderate evidence',
 'Sleep helps stabilize new memories, and cramming at the cost of sleep tends to backfire. Evidence for specific break lengths is weaker, so treat 25 to 50 minute blocks with a short break as a reasonable habit, not a rule.',
 ['Stop heavy studying a couple of hours before bed and keep your sleep schedule steady, especially in the final week.','Stay with movement, meals and time with people you care about. They are part of the plan.','Take one fully free day per week when you can.'],[9],[]],
['🚫','Do less of the low-yield habits','Strong evidence',
 'Reviews of study techniques rated highlighting, underlining and simple re-reading as low in usefulness compared with practice testing and spacing. Cramming can help for tomorrow, but much less for months from now.',
 ['Swap re-reading a chapter for closing it and writing a one-page recall.','Use highlighting sparingly, then turn each highlight into a question for yourself.'],[1],[]]];
const CHK=['Check the ABP site for the current exam dates, your registration and appointment, and any rule changes.','Confirm the test center address, how long the trip takes and where you will park. Consider doing the drive once.','Make sure the name on your ID matches your registration exactly, and bring the required forms of ID.','Read the ABP\'s list of what you may and may not bring, and what the break policy is.','If you need accommodations, request them early. They can take a long time to approve.','Do at least one full-length timed practice session so pacing and stamina are familiar.','Plan meals, water and a snack for breaks. Avoid trying anything new on exam day.','Rest the day before: no new topics, only light review, then sleep.','Arrive early, take breaks you are allowed, and flag-and-move on rather than getting stuck on one question.'];
window.tips=function(){V.className='v-tips';const chk=LS.get('tipchk',{});
  V.innerHTML=`<div class="card"><h3>Study tips, honestly</h3><div class="muted">These are habits supported by learning-science research, with the strength of the evidence shown on each. Most of the research comes from classrooms and lab studies, not specifically from pediatric board exams. No method guarantees a pass, and I would rather say so than oversell. If something here does not fit your life, adapt it.</div><div class="row"><button class="btn" data-go="plan">🗓 Build my schedule</button></div></div>
  ${TIPS.map((t,i)=>`<details class="card tipcard" ${i===0?'open':''}><summary><span class="tp-i">${t[0]}</span><span class="tp-t"><b>${E(t[1])}</b><small class="tp-ev">${E(t[2])}</small></span></summary><div class="tp-b"><p>${E(t[3])}</p><b class="tp-k">How to use it</b><ul>${t[4].map(x=>`<li>${E(x)}</li>`).join('')}</ul>${t[6].length?`<div class="row">${t[6].map(a=>`<button class="btn ghost sm" data-tip="${a[1]}">${a[0]}</button>`).join('')}</div>`:''}<small class="muted">Sources: ${t[5].map(n=>'['+n+']').join(' ')}</small></div></details>`).join('')}
  <details class="card tipcard"><summary><span class="tp-i">📋</span><span class="tp-t"><b>Test-day logistics checklist</b><small class="tp-ev">Practical, not research-based</small></span></summary><div class="tp-b"><p class="muted">Tick items as you go. Details change, so always follow the official ABP instructions.</p>${CHK.map((c,i)=>`<label class="tp-ck"><input type="checkbox" data-ck="${i}" ${chk[i]?'checked':''}><span>${E(c)}</span></label>`).join('')}</div></details>
  <details class="card tipcard"><summary><span class="tp-i">💛</span><span class="tp-t"><b>Wellness and when to ask for help</b><small class="tp-ev">Practical</small></span></summary><div class="tp-b"><p>Long exam prep stretches, especially alongside clinical work, can wear you down. Persistent low mood, loss of interest, panic, or not sleeping despite being tired are reasons to talk to someone, and doing so is a normal use of the resources you have.</p><ul><li>Talk with a friend, mentor, your program or your employer's assistance program.</li><li>In the US, you can call or text <b>988</b> at any time for crisis support, or call 911 in an emergency.</li></ul></div></details>
  <div class="card"><h3>Sources</h3><ol class="tp-refs">${REFS.map(r=>`<li>${E(r[0])}</li>`).join('')}</ol><div class="muted">Numbers in brackets above match this list in order. Original summary written for Peds Prism; not affiliated with the American Board of Pediatrics.</div></div>`;
  V.onclick=e=>{const b=e.target.closest('[data-tip]');if(!b)return;const a=b.dataset.tip;if(a==='prac')go('practice');else go(a)};
  V.onchange=e=>{const c=e.target.closest('[data-ck]');if(!c)return;const k=LS.get('tipchk',{});k[c.dataset.ck]=c.checked?1:0;LS.set('tipchk',k)}};
})();
