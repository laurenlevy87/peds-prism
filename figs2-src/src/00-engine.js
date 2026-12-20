/* Peds Prism extra interactive figures (figs2). Registers into the existing FIGS array + FIG object from figs.js.
   Every figure: title, summary, interactive viz (tree | steps | table | calc | hot | custom), tappable annotations,
   board pearls, a check-yourself question and a source note. All text is original; facts follow public AAP/CDC/major-society guidance. */
const FB2={gyn:'adol',gu:'renal',psy:'mbh',ent:'derm',eye:'derm',tox:'emerg',stat:'res',ethics:'res'};
const TC2=new Proxy({},{get:()=>'var(--pri)'});
const tx=s=>String(s).replace(/<(?![a-zA-Z\/!])/g,'&lt;');
const f2id=(()=>{let n=0;return()=>'f2x'+(++n)})();
const rd=(n,d=1)=>{const m=Math.pow(10,d);return Math.round(n*m)/m};
const NOTE2={path:['🧬','Why it happens'],disc:['🔎','What discriminates'],next:['➡️','Next best step'],pit:['⚠️','Classic pitfall']};
const F2LIST=[];
function F(s){const o={id:s.id,name:s.name,ico:s.ico,c:s.c||'var(--pri)',sub:s.sub||'',k:s.k?new RegExp(s.k,'i'):/(?!)/,_t:s.t,_f2:1,
  get topic(){return(typeof TOPICS!=='undefined'&&TOPICS.some(t=>t.id===this._t))?this._t:(FB2[this._t]||this._t)}};
  const ex=FIGS.find(x=>x.id===s.id);if(!ex)FIGS.push(o);F2LIST.push(s);FIG[s.id]=box=>render2(s,box)}
/* ---------- viz: decision tree ---------- */
function vTree(el,v){let path=[];
  const draw=()=>{const cur=path.length?path[path.length-1].to:v.start,n=v.n[cur];
    let h=path.length?`<ol class="f2path">${path.map((p,i)=>`<li><button type="button" class="f2prev" data-i="${i}" aria-label="Go back to: ${tx(v.n[p.from].q).replace(/<[^>]+>/g,'')}"><small>${tx(v.n[p.from].q)}</small><b>${tx(p.label)}</b></button></li>`).join('')}</ol>`:'';
    if(n.r){h+=`<div class="f2res ${n.cls||'ok'} pop" role="status"><span class="f2tag">${{ok:'Reassuring',warn:'Caution',act:'Do this',stop:'Urgent'}[n.cls||'ok']}</span><b>${tx(n.r)}</b><p>${tx(n.d||'')}</p>${n.pit?`<p class="f2pit">⚠️ <b>Pitfall:</b> ${tx(n.pit)}</p>`:''}</div>`}
    else{h+=`<div class="f2q pop"><b>${tx(n.q)}</b>${n.h?`<p class="muted">${tx(n.h)}</p>`:''}${n.why?`<details class="f2why"><summary>Why this question?</summary><p>${tx(n.why)}</p></details>`:''}<div class="f2opts">${n.o.map((o,i)=>`<button type="button" class="f2opt" data-o="${i}">${tx(o[0])}</button>`).join('')}</div></div>`}
    h+=`<div class="row f2nav">${path.length?'<button type="button" class="mini" data-back="1">← Back</button>':''}${path.length?'<button type="button" class="mini" data-rs="1">↺ Start over</button>':''}</div>`;
    el.innerHTML=h};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const cur=path.length?path[path.length-1].to:v.start;
    if(b.dataset.o!==undefined){const o=v.n[cur].o[+b.dataset.o];path.push({from:cur,label:o[0],to:o[1]});draw();el.querySelector('.f2res,.f2q').scrollIntoView({block:'nearest',behavior:'smooth'})}
    else if(b.dataset.back){path.pop();draw()}else if(b.dataset.rs){path=[];draw()}else if(b.dataset.i!==undefined){path=path.slice(0,+b.dataset.i);draw()}};
  draw()}
/* ---------- viz: step-through / timeline ---------- */
function vSteps(el,v){let i=v.start||0;const id=f2id();
  const draw=(anim)=>{const s=v.s[i];
    el.innerHTML=`${v.slider?`<div class="sl"><label for="${id}">${tx(v.lab||'Step')}: <b>${tx(s[0])}</b></label><input type="range" id="${id}" min="0" max="${v.s.length-1}" value="${i}"></div>`:''}
    <div class="f2ticks" role="group" aria-label="Steps">${v.s.map((x,k)=>`<button type="button" class="f2tick ${k===i?'on':k<i?'done':''}" data-i="${k}" ${k===i?'aria-current="step"':''}>${v.slider?tx(x[0]):k+1}</button>`).join('')}</div>
    <div class="f2step ${anim?'pop':''}" role="region" aria-live="polite"><small>${v.slider?'':`Step ${i+1} of ${v.s.length}`}</small><h4>${tx(v.slider?s[1]:s[0])}</h4><div>${tx(v.slider?s[2]:s[1])}</div></div>
    <div class="row f2nav"><button type="button" class="mini" data-d="-1" ${i?'':'disabled'}>← Previous</button><button type="button" class="mini" data-d="1" ${i<v.s.length-1?'':'disabled'}>Next →</button></div>`;
    const r=el.querySelector('input');if(r)r.oninput=e=>{i=+e.target.value;draw(1);const n=el.querySelector('input');n&&n.focus()};
    const on=el.querySelector('.f2tick.on');if(on&&on.scrollIntoView&&el.querySelector('.f2ticks').scrollWidth>el.clientWidth){const t=el.querySelector('.f2ticks');t.scrollLeft=on.offsetLeft-t.clientWidth/2+on.clientWidth/2}};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.i!==undefined){i=+b.dataset.i;draw(1)}else if(b.dataset.d){i=Math.max(0,Math.min(v.s.length-1,i+ +b.dataset.d));draw(1)}};
  draw()}
/* ---------- viz: tap-a-row comparison table ---------- */
function vTable(el,v){const nh=v.head.length;let sel=-1;
  el.innerHTML=`${v.cap?`<p class="muted f2cap">${tx(v.cap)}</p>`:''}<div class="tscroll f2tscroll" tabindex="0" role="region" aria-label="${tx(v.cap||'Comparison table')} (scrolls sideways)"><table class="f2tbl"><thead><tr>${v.head.map(h=>`<th scope="col">${tx(h)}</th>`).join('')}</tr></thead><tbody>${v.rows.map((r,i)=>`<tr data-i="${i}">${r.slice(0,nh).map((c,j)=>j===0?`<th scope="row"><button type="button" class="f2rowb" data-i="${i}">${tx(c)}</button></th>`:`<td>${tx(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="reveal f2rev" aria-live="polite"><b>Tap a row</b><p class="muted">Each row has a deeper explanation: mechanism, how to tell it apart, and the next step.</p></div>`;
  el.onclick=e=>{const b=e.target.closest('.f2rowb');if(!b)return;const i=+b.dataset.i,r=v.rows[i];el.querySelectorAll('tbody tr').forEach(t=>t.classList.toggle('hl',+t.dataset.i===i));
    const rv=el.querySelector('.f2rev');rv.classList.remove('pop');void rv.offsetWidth;rv.classList.add('pop');rv.innerHTML=`<b>${tx(r[0])}</b><div>${tx(r[nh]||'')}</div>`}}
/* ---------- viz: sliders / selectors / checklists -> live interpretation ---------- */
function vCalc(el,v){const S={},id=f2id();
  v.in.forEach(x=>S[x.id]=x.v);
  el.innerHTML=`<div class="f2ctl">${v.in.map(x=>{const a=id+x.id;
    if(x.t==='sel')return `<fieldset class="f2fs"><legend>${tx(x.l)}</legend><div class="f2seg">${x.o.map((o,i)=>`<button type="button" class="f2sg ${o[0]===x.v?'on':''}" data-k="${x.id}" data-i="${i}" aria-pressed="${o[0]===x.v}">${tx(o[1])}</button>`).join('')}</div></fieldset>`;
    if(x.t==='chk')return `<fieldset class="f2fs"><legend>${tx(x.l)}</legend>${x.o.map((o,i)=>`<label class="f2cb"><input type="checkbox" data-k="${x.id}" data-i="${i}" ${x.v&&x.v.includes(o[0])?'checked':''}><span>${tx(o[1])}</span></label>`).join('')}</fieldset>`;
    return `<div class="sl"><label for="${a}">${tx(x.l)} <b id="${a}v">${x.fmt?x.fmt(x.v):x.v}${x.u?' '+x.u:''}</b></label><input type="range" id="${a}" data-k="${x.id}" min="${x.min}" max="${x.max}" step="${x.step||1}" value="${x.v}"></div>`}).join('')}</div><div class="f2out" aria-live="polite"></div>`;
  const out=el.querySelector('.f2out');
  const upd=()=>{const o=v.out(S);out.innerHTML=`${o.rows?`<dl class="f2dl">${o.rows.map(r=>`<div><dt>${tx(r[0])}</dt><dd>${tx(r[1])}</dd></div>`).join('')}</dl>`:''}${o.html||''}${o.v?`<div class="verdict ${o.cls||'ok'}">${tx(o.v)}</div>`:''}${o.n?`<p class="muted f2note">${tx(o.n)}</p>`:''}`};
  el.oninput=e=>{const t=e.target;if(t.type==='range'){const x=v.in.find(q=>q.id===t.dataset.k);S[x.id]=+t.value;el.querySelector('#'+id+x.id+'v').textContent=(x.fmt?x.fmt(+t.value):t.value)+(x.u?' '+x.u:'');upd()}};
  el.onchange=e=>{const t=e.target;if(t.type==='checkbox'){const x=v.in.find(q=>q.id===t.dataset.k);S[x.id]=[...el.querySelectorAll(`input[data-k="${x.id}"]:checked`)].map(c=>x.o[+c.dataset.i][0]);upd()}};
  el.onclick=e=>{const b=e.target.closest('.f2sg');if(!b)return;const x=v.in.find(q=>q.id===b.dataset.k);S[x.id]=x.o[+b.dataset.i][0];b.parentNode.querySelectorAll('.f2sg').forEach(s=>{s.classList.toggle('on',s===b);s.setAttribute('aria-pressed',s===b)});upd()};
  upd()}
/* ---------- viz: labelled SVG with tap hotspots ---------- */
function vHot(el,v){
  el.innerHTML=`<svg viewBox="${v.vb}" class="fsvg f2svg" role="group" aria-label="${tx(v.alt||'Labelled diagram')}. Numbered hotspots are buttons.">${v.svg}${v.spots.map((s,i)=>`<g class="f2sp" tabindex="0" role="button" aria-label="${i+1}. ${tx(s.l)}" data-i="${i}"><circle cx="${s.x}" cy="${s.y}" r="12"/><text x="${s.x}" y="${s.y+4}" text-anchor="middle">${i+1}</text></g>`).join('')}</svg>
  <div class="f2spots">${v.spots.map((s,i)=>`<button type="button" class="mini f2spb" data-i="${i}"><b>${i+1}</b> ${tx(s.l)}</button>`).join('')}</div><div class="reveal f2rev" aria-live="polite"><b>Tap a numbered hotspot</b><p class="muted">${tx(v.hint||'Each one explains what it is, why it matters, and how it shows up on the exam.')}</p></div>`;
  const pick=i=>{const s=v.spots[i];el.querySelectorAll('.f2sp').forEach(g=>g.classList.toggle('on',+g.dataset.i===i));el.querySelectorAll('.f2spb').forEach(g=>g.classList.toggle('on',+g.dataset.i===i));
    const rv=el.querySelector('.f2rev');rv.classList.remove('pop');void rv.offsetWidth;rv.classList.add('pop');rv.innerHTML=`<b>${i+1}. ${tx(s.l)}</b><div>${tx(s.t)}</div>`};
  el.onclick=e=>{const g=e.target.closest('.f2sp,.f2spb');if(g)pick(+g.dataset.i)};
  el.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('f2sp')){e.preventDefault();pick(+e.target.dataset.i)}}}
const VIZ2={tree:vTree,steps:vSteps,table:vTable,calc:vCalc,hot:vHot};
/* ---------- figure shell ---------- */
function render2(s,box){const id=f2id();const vs=[].concat(s.viz);
  const notes=s.notes||[];
  const ch=s.chk;let order=ch?ch.o.map((_,i)=>i):[];if(ch){let h=0;for(const c of s.id)h=(h*31+c.charCodeAt(0))%97;const r=h%order.length;order=order.slice(r).concat(order.slice(0,r))}
  box.innerHTML=`<div class="f2"><h3>${s.ico} ${tx(s.name)}</h3><p class="f2sum">${tx(s.sum)}</p>
  ${vs.map((v,i)=>`${v.title?`<h4 class="f2vt">${tx(v.title)}</h4>`:''}<div class="f2viz" data-v="${i}"></div>`).join('')}
  ${notes.length?`<section class="f2notes" aria-label="Tap to learn why"><h4>Tap to dig deeper</h4><div class="f2chips" role="group">${notes.map((n,i)=>`<button type="button" class="f2chip" data-n="${i}" aria-pressed="false"><span>${NOTE2[n[0]][0]}</span>${tx(n[1]||NOTE2[n[0]][1])}</button>`).join('')}</div><div class="reveal f2rev f2nrev" aria-live="polite"><b>Pathophysiology, discriminators, next steps, pitfalls</b><p class="muted">Tap any chip above.</p></div></section>`:''}
  <div class="f2cols">${s.pearls?`<section class="f2pearls"><h4>💎 Board pearls</h4><ul>${s.pearls.map(p=>`<li>${tx(p)}</li>`).join('')}</ul></section>`:''}
  ${ch?`<section class="f2check"><h4>🧠 Check yourself</h4><p><b>${tx(ch.q)}</b></p><div class="f2opts" role="group">${order.map((oi,k)=>`<button type="button" class="f2opt" data-a="${oi}">${tx(ch.o[oi])}</button>`).join('')}</div><div class="f2ans" aria-live="polite"></div></section>`:''}</div>
  <p class="f2src muted"><b>Sources:</b> ${(s.src||[]).map(x=>x[1]?`<a href="${x[1]}" target="_blank" rel="noopener">${tx(x[0])}</a>`:tx(x[0])).join(' · ')}. <i>Educational summary in my own words from public guidance; confirm doses and thresholds against the current source before acting.</i></p></div>`;
  box.querySelectorAll('.f2viz').forEach(el=>VIZ2[vs[+el.dataset.v].type](el,vs[+el.dataset.v]));
  const nr=box.querySelector('.f2nrev');
  box.querySelectorAll('.f2chip').forEach(b=>b.onclick=()=>{const n=notes[+b.dataset.n];box.querySelectorAll('.f2chip').forEach(c=>{c.classList.toggle('on',c===b);c.setAttribute('aria-pressed',c===b)});nr.classList.remove('pop');void nr.offsetWidth;nr.classList.add('pop');nr.innerHTML=`<b>${NOTE2[n[0]][0]} ${tx(n[1]||NOTE2[n[0]][1])}</b><div>${tx(n[2])}</div>`});
  if(ch)box.querySelectorAll('.f2check .f2opt').forEach(b=>b.onclick=()=>{const a=+b.dataset.a,ok=a===ch.a,w=box.querySelector('.f2ans');box.querySelectorAll('.f2check .f2opt').forEach(x=>{x.disabled=true;if(+x.dataset.a===ch.a)x.classList.add('right');else if(x===b)x.classList.add('wrong')});w.innerHTML=`<div class="verdict ${ok?'ok':'warn'}"><b>${ok?'✓ Correct.':'Not quite.'}</b> ${tx(ch.w)}</div>`})}
/* ---------- navigation helper: topic filter + search on top of the original Figures tab strip ---------- */
const GROUPS2=[['all','All'],['prev','Preventive'],['neo','Neonatal'],['hypo','Hypoglycemia'],['adol','Adolescent/Gyn'],['id','Infectious'],['heme','Heme/Onc'],['gen','Genetics'],['mbh','Behavioral'],['abuse','Abuse'],['emerg','Emergency/Tox'],['dev','Growth/Dev'],['allergy','Allergy'],['cards','Cardiology'],['pulm','Pulm'],['gi','GI'],['renal','Renal/GU'],['endo','Endocrine'],['neuro','Neuro'],['msk','Ortho/Rheum'],['derm','Derm/ENT/Eye'],['res','Biostats/Ethics/QI']];
let figs2Decor=null;
if(typeof figures==='function'&&window.FIGS2_NAV!==false){const orig=figures;figures=function(open){orig(open);try{const V0=document.getElementById('view')||V,tabs=V0.querySelector('.figtabs');if(!tabs)return;
  const topicOf=f=>f.topic,tid=f=>f.id;const cur=(FIGS.find(f=>f.id===open)||FIGS[0]);let g=window.FIGS2_GROUP||(open?topicOf(cur):'all'),q='';
  const bar=document.createElement('div');bar.className='f2bar';
  const cnt=k=>k==='all'?FIGS.length:FIGS.filter(f=>topicOf(f)===k).length;
  bar.innerHTML=`<label class="f2find"><span class="f2sr">Search figures</span><input type="search" placeholder="Search ${FIGS.length} figures…" aria-label="Search figures" autocomplete="off"></label><div class="f2groups" role="group" aria-label="Filter by topic">${GROUPS2.filter(x=>cnt(x[0])).map(x=>`<button type="button" class="f2g" data-g="${x[0]}" aria-pressed="false">${x[1]} <small>${cnt(x[0])}</small></button>`).join('')}</div>`;
  tabs.parentNode.insertBefore(bar,tabs);
  const apply=()=>{let n=0;tabs.querySelectorAll('.figtab').forEach(b=>{const f=FIGS.find(x=>x.id===b.dataset.fig),hay=(f.name+' '+f.sub+' '+f.topic).toLowerCase();const ok=(q?hay.includes(q):(g==='all'||topicOf(f)===g));b.hidden=!ok;if(ok)n++});
    bar.querySelectorAll('.f2g').forEach(b=>{const on=!q&&b.dataset.g===g;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    let em=tabs.querySelector('.f2empty');if(!n){if(!em){tabs.insertAdjacentHTML('beforeend','<p class="muted f2empty">No figures match.</p>')}}else if(em)em.remove()};
  bar.addEventListener('click',e=>{const b=e.target.closest('.f2g');if(b){g=b.dataset.g;window.FIGS2_GROUP=g;q='';bar.querySelector('input').value='';apply()}});
  bar.querySelector('input').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();apply()});
  apply()}catch(err){console.warn('figs2 nav',err)}}}
