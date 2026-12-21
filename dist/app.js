const $=s=>document.querySelector(s),V=$('#view');
const LS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('prism.'+k))??d}catch{return d}},set:(k,v)=>localStorage.setItem('prism.'+k,JSON.stringify(v))};
const MODES=[['plain','Plain summary'],['analogy','Analogy'],['mechanism','Step-by-step'],['visual','Visual 📊'],['mnemonic','Mnemonic'],['compare','Compare table'],['vignette','Vignette'],['student','Like a med student'],['pearls','Board pearls'],['check','Quick check'],['video','Video ▶️']];
const MI={plain:'📝',analogy:'🔗',mechanism:'🪜',visual:'📊',mnemonic:'🧠',compare:'⚖️',vignette:'🏥',student:'🎓',pearls:'💎',check:'❓',video:'🎬'};
const MS={plain:'Plain',analogy:'Analogy',mechanism:'Steps',visual:'Visual',mnemonic:'Mnemonic',compare:'Compare',vignette:'Vignette',student:'Basics',pearls:'Pearls',check:'Quiz',video:'Video'};
const MC={plain:'#8b5cf6',analogy:'#ec4899',mechanism:'#ff6b5b',visual:'#f59e0b',mnemonic:'#14b8a6',compare:'#3b82f6',vignette:'#e11d48',student:'#06b6d4',pearls:'#a855f7',check:'#22c55e',video:'#f97316'};
const ML=Object.fromEntries(MODES);
let CARDS=[],TOPICS=[],RES=[],UPD=[],mode=LS.get('mode','plain'),hist=LS.get('hist',[]),lastQ=LS.get('lastQ','');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
if(window.mermaid)mermaid.initialize({startOnLoad:false,theme:'default',securityLevel:'strict',flowchart:{useMaxWidth:true,htmlLabels:false,nodeSpacing:30,rankSpacing:36},fontSize:matchMedia('(min-width:1024px)').matches?19:15,themeVariables:{fontSize:matchMedia('(min-width:1024px)').matches?'19px':'15px',primaryColor:'#f3e8ff',primaryBorderColor:'#8b5cf6',lineColor:'#ec4899',fontFamily:'Inter,system-ui,sans-serif'}});
let mid=0,busy=false;
function setMode(m){mode=m;LS.set('mode',m);document.querySelectorAll('#modes .chip').forEach(c=>{c.classList.toggle('on',c.dataset.m===m);c.setAttribute('aria-checked',c.dataset.m===m)});const mc=$('#mcur');if(mc)mc.textContent=(MI[m]||'')+' '+ML[m];const q=$('#q');if(q)q.placeholder=`Ask in ${ML[m]} mode… (e.g. TLS)`}
function toast(t){let d=$('#toast');if(!d){d=document.createElement('div');d.id='toast';document.body.appendChild(d)}d.textContent=t;d.className='show';clearTimeout(d._t);d._t=setTimeout(()=>d.className='',2600)}
function md(t){
  const blocks=[];t=t.replace(/```mermaid\s*([\s\S]*?)```/g,(m,c)=>{blocks.push(c.trim());return `\u0000M${blocks.length-1}\u0000`});
  const lines=t.split('\n');let out='',i=0;
  while(i<lines.length){const l=lines[i];
    if(/^\s*\|.*\|\s*$/.test(l)){const rows=[];while(i<lines.length&&/^\s*\|.*\|\s*$/.test(lines[i]))rows.push(lines[i++]);
      const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>inl(c.trim()));
      const body=rows.filter(r=>!/^\s*\|[\s:|-]+\|\s*$/.test(r));
      out+='<div class="tscroll"><table class="tbl"><tr>'+cells(body[0]).map(c=>`<th>${c}</th>`).join('')+'</tr>'+body.slice(1).map(r=>'<tr>'+cells(r).map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')+'</table></div>';continue}
    if(/^\s*[-*] /.test(l)){out+='<ul>';while(i<lines.length&&/^\s*[-*] /.test(lines[i]))out+='<li>'+inl(lines[i++].replace(/^\s*[-*] /,''))+'</li>';out+='</ul>';continue}
    if(/^\s*\d+[.)] /.test(l)){out+='<ol>';while(i<lines.length&&/^\s*\d+[.)] /.test(lines[i]))out+='<li>'+inl(lines[i++].replace(/^\s*\d+[.)] /,''))+'</li>';out+='</ol>';continue}
    const m=l.match(/^\u0000M(\d+)\u0000$/);if(m){out+=`<div class="diagram" data-src="${esc(blocks[+m[1]])}">Rendering diagram…</div>`;i++;continue}
    if(l.trim())out+='<p>'+inl(l.replace(/^#+\s*/,''))+'</p>';i++}
  return out.replace(/\u0000M(\d+)\u0000/g,(m,n)=>`<div class="diagram" data-src="${esc(blocks[+n])}"></div>`)}
function inl(s){return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*]+)\*/g,'$1<i>$2</i>')}
async function renderDiagrams(root){for(const d of root.querySelectorAll('.diagram[data-src]')){const src=d.dataset.src;d.removeAttribute('data-src');
  if(!window.mermaid){d.innerHTML='<pre>'+esc(src)+'</pre>';continue}
  try{const {svg}=await mermaid.render('mm'+(++mid),src);d.innerHTML=svg;d.dataset.ok='1'}catch(e){
    try{const {svg}=await mermaid.render('mm'+(++mid),src.replace(/\(([^)]*)\)/g,' $1').replace(/;/g,','));d.innerHTML=svg;d.dataset.ok='1'}
    catch{d.innerHTML='<div style="color:#333;font-size:13px">Diagram could not render; tap “Visual” again to retry.</div><pre style="color:#333;white-space:pre-wrap;font-size:11px">'+esc(src)+'</pre>'}}}}
/* ---------- Tutor: ONE question + ONE answer at a time; per-mode answer cache; older questions in a collapsed drawer ---------- */
let CQ=LS.get('CQ',null),prevQ=LS.get('prevQ',[]);
if(CQ&&(!CQ.q||!CQ.a))CQ=null;
function saveCur(){LS.set('CQ',CQ);LS.set('prevQ',prevQ.slice(0,15))}
function topOffset(){let o=8;document.querySelectorAll('header,#modes').forEach(e=>{const cs=getComputedStyle(e);if(cs.position==='sticky'||cs.position==='fixed')o+=e.getBoundingClientRect().height});return o}
function toAnswerTop(){const h=$('#qhead');if(!h)return;const off=topOffset(),r=h.getBoundingClientRect();if(r.top<off-1||r.top>innerHeight*.45)window.scrollTo({top:Math.max(0,scrollY+r.top-off),behavior:'auto'});const c=$('#chat');if(c)c.scrollTop=0}
async function ask(q,m=mode,force){
  q=(q||'').trim();if(!q)return;if(busy){toast('Still answering, one moment…');return}
  if(m!==mode)setMode(m);
  if(!CQ||CQ.q.toLowerCase()!==q.toLowerCase()){if(CQ&&Object.keys(CQ.a).length)prevQ=[CQ,...prevQ.filter(p=>p.q.toLowerCase()!==CQ.q.toLowerCase()&&p.q.toLowerCase()!==q.toLowerCase())].slice(0,15);
    else prevQ=prevQ.filter(p=>p.q.toLowerCase()!==q.toLowerCase());CQ={q,a:{},m}}
  lastQ=q;LS.set('lastQ',q);CQ.m=m;Player.close();
  const c=CQ.a[m];
  if(c&&!c.err&&!force){saveCur();drawChat();toAnswerTop();if(m==='video'&&c.vid){Voice.unlock();Player.open(c.vid,true)}return}
  busy=true;saveCur();drawChat(true);toAnswerTop();
  let vid=null;const nt=window.PNotes&&m!=='video'?PNotes.relevant(q):null;
  try{const r=await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({question:q,mode:m,history:[],notes:nt?nt.text:'',fresh:!!force},window.PSettings?PSettings.tutorCtx():{}))});
    const j=await r.json().catch(()=>({}));if(!r.ok||j.error){const er=new Error(j.error||'');er.code=j.code||(r.status===504?'timeout':'upstream');throw er}
    if(m==='video'){if(!j.video){const er=new Error('');er.code='malformed';throw er}CQ.a[m]={vid:j.video};vid=j.video}
    else CQ.a[m]={text:j.answer+(j.truncated?'\n\n*(Answer trimmed for length; tap ↻ Regenerate for another take.)*':''),nu:nt&&nt.used.length?nt.used:undefined}}
  catch(e){CQ.a[m]={err:1,code:e.code||'network',text:'⚠️ '+tutorFriendly(e)}}
  busy=false;saveCur();
  if(CQ.m===m){drawChat();toAnswerTop();if(vid)Player.open(vid,true)}}
function tutorFriendly(e){if(e&&e.code&&e.message)return e.message;if(e&&e.code==='malformed')return "The tutor's answer came back garbled. Tap Retry for a fresh one.";if(!navigator.onLine||/fetch|network|load failed/i.test(e&&e.message||''))return 'You seem to be offline. Reconnect, then tap Retry.';return "The AI tutor didn't answer just now. Tap Retry in a moment."}
window.tutorFriendly=tutorFriendly;
function drawChat(loading){const box=$('#chat');if(!box)return;
  document.querySelectorAll('#modes .seg').forEach(b=>b.classList.toggle('cached',!!(CQ&&CQ.a[b.dataset.m]&&!CQ.a[b.dataset.m].err)));
  const drawer=prevQ.length?`<details class="prevq" id="prevq"><summary>🕘 Previous questions (${prevQ.length})</summary>${prevQ.map((p,i)=>`<button class="mini prev-item" data-prev="${i}">${esc(p.q.slice(0,70))}<span class="muted"> · ${Object.keys(p.a).filter(k=>!p.a[k].err).map(k=>MI[k]).join(' ')}</span></button>`).join('')}</details>`:'';
  if(!CQ){box.innerHTML=`<div class="card empty"><div class="big">💬</div><b>Pick a lens above, then ask about any concept</b><div class="muted">Or tap a starter:</div><div class="row" style="justify-content:center">${['Tumor lysis syndrome','Neonatal hypoglycemia thresholds','Febrile infant 8–60 days','Contraception with migraine with aura'].map(s=>`<button class="mini" data-starter="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`+drawer}
  else{const m=CQ.m,h=CQ.a[m];let body;
    if(loading||!h)body=`<div class="msg a typing" id="ans" style="--c:${MC[m]}"><div class="tag">${MI[m]} ${ML[m]}</div>${m==='video'?'Prism is writing a narrated video script…':'Prism is building a '+ML[m]+' explanation…'}<div class="skel"><i></i><i></i><i></i></div></div>`;
    else if(m==='video'&&h.vid)body=`<div class="msg a" id="ans" style="--c:${MC[m]}"><div class="tag">▶️ Video</div><b>${esc(h.vid.title)}</b><div class="muted">${h.vid.scenes.length} narrated scenes · ${Voice.label()}</div><div class="row"><button class="btn" data-play>▶️ Play video</button><button class="mini" data-m="visual">📊 Show me visually</button><button class="mini" data-m="plain">Plain summary</button></div></div>`;
    else body=`<div class="msg a" id="ans" style="--c:${MC[m]}"><div class="tag">${MI[m]} ${ML[m]}</div>${h.err?'':'<div class="muted ahint">Tap another mode above to swap this answer in place.</div>'}${md(h.text)}${h.nu&&window.PNotes?PNotes.usedHtml(h.nu):''}<div class="row">${h.err?'<button class="btn" data-regen>↻ Retry</button>':`<button class="mini vid" data-m="video">▶️ Watch it explained</button>${m!=='visual'?'<button class="mini" data-m="visual">📊 Show me visually</button>':''}<button class="mini" data-regen>↻ Regenerate</button>`}</div></div>`;
    {const fg=figFor(CQ.q);if((m==='visual'||m==='video')&&fg)body+=`<button class="figlink" data-fg="${fg.id}" style="--c:${fg.c}">${fg.ico} Open the interactive figure: ${fg.name} ›</button>`;if(m==='video')body+=vidCards(null,3,CQ.q)}
    box.innerHTML=`<div class="qhead" id="qhead"><span class="muted">Your question</span><b>${esc(CQ.q)}</b></div>`+body+drawer}
  box.querySelectorAll('[data-starter]').forEach(b=>b.onclick=()=>{if(mode==='video')Voice.unlock();ask(b.dataset.starter)});
  box.querySelectorAll('[data-fg]').forEach(b=>b.onclick=()=>go('figures',b.dataset.fg));setTimeout(mirror,0);box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{if(b.dataset.m==='video')Voice.unlock();ask(CQ.q,b.dataset.m)});
  const rg=box.querySelector('[data-regen]');if(rg)rg.onclick=()=>ask(CQ.q,CQ.m,true);
  const pl=box.querySelector('[data-play]');if(pl)pl.onclick=()=>{Voice.unlock();Player.open(CQ.a.video.vid,true)};
  box.querySelectorAll('[data-prev]').forEach(b=>b.onclick=()=>{if(busy)return toast('Still answering, one moment…');const p=prevQ[+b.dataset.prev];const keep=CQ;prevQ.splice(+b.dataset.prev,1);if(keep&&Object.keys(keep.a).length)prevQ.unshift(keep);CQ=p;lastQ=p.q;LS.set('lastQ',p.q);setMode(p.m);saveCur();Player.close();drawChat();toAnswerTop()});
  renderDiagrams(box).then(mirror)}
function tutor(pref){V.className='v-tutor';V.innerHTML=`<div class="tpane"><div class="seglbl">Explanation mode <b id="mcur">${MI[mode]} ${ML[mode]}</b></div><div class="segs" id="modes" role="radiogroup" aria-label="Explanation mode">${MODES.map(m=>`<button class="chip seg ${m[0]===mode?'on':''}" role="radio" aria-checked="${m[0]===mode}" style="--c:${MC[m[0]]}" data-m="${m[0]}" title="${m[1]}"><span class="i">${MI[m[0]]}</span><span>${MS[m[0]]}</span></button>`).join('')}</div>
  <div id="chat"></div>${window.PNotes?PNotes.bar():''}<form class="ask"><input id="q" placeholder="Ask a new question… (e.g. TLS)" autocomplete="off" enterkeyhint="send"><button class="btn" aria-label="Ask">Ask ✦</button></form>
  <div class="row"><button class="mini" id="clr">Clear all</button></div></div><aside id="stage"><div class="muted stage-empty empty"><div class="big">🔺</div><b>Your visual stage</b>Diagrams and narrated videos appear here. Try “📊 Show me visually” or “▶️ Watch it explained”.</div></aside>`;
  $('#modes').onclick=e=>{const b=e.target.closest('button');const m=b&&b.dataset.m;if(!m)return;if(m==='video')Voice.unlock();
    if(busy){setMode(m);return toast('Still answering… '+ML[m]+' is selected for the next one.')}
    if(CQ)ask(CQ.q,m);else{setMode(m);toast(ML[m]+' selected. Ask anything and it will answer in this mode.')}};
  V.querySelector('form').onsubmit=e=>{e.preventDefault();if(mode==='video')Voice.unlock();const q=$('#q').value;$('#q').value='';ask(q)};
  $('#clr').onclick=()=>{CQ=null;prevQ=[];lastQ='';LS.set('lastQ','');saveCur();Player.close();drawChat()};setMode(mode);drawChat();if(pref)ask(pref);else if(CQ)toAnswerTop()}
const rById=id=>RES.find(r=>r.id===id);
function elsewhere(t){const q=encodeURIComponent(t.q);const free=t.links.map(rById).filter(Boolean);
  const srch=RES.filter(r=>r.search).map(r=>`<a target="_blank" rel="noopener" href="${r.search.replace('{q}',q)}">${esc(r.name.split(' (')[0])}</a>`);
  return `<div class="card"><b>Study this elsewhere</b><div class="muted">Free/open guidance:</div><ul>${free.map(r=>`<li><a target="_blank" rel="noopener" href="${r.url}">${esc(r.name)}</a></li>`).join('')}</ul>
  <div class="muted">Search “${esc(t.q)}” in:</div><div class="row">${srch.map(s=>`<span class="mini">${s}</span>`).join('')}</div>
  <div class="muted" style="margin-top:6px">Paid qbanks (PREP, MedStudy, BoardVitals, Rosh): filter by “${esc(t.name.split(' (')[0])}” inside the app.</div></div>`}
const TC={prev:['🩺','#14b8a6'],neo:['👶','#ec4899'],hypo:['🍬','#ff6b5b'],adol:['🧑','#8b5cf6'],id:['🦠','#22c55e'],heme:['🩸','#f43f5e'],gen:['🧬','#a855f7'],mbh:['🧠','#6366f1'],abuse:['🛡️','#f97316'],emerg:['🚑','#ef4444'],dev:['📏','#06b6d4'],allergy:['🌼','#eab308'],cards:['❤️','#e11d48'],pulm:['🫁','#0ea5e9'],gi:['🍽️','#f59e0b'],renal:['💧','#3b82f6'],endo:['⚖️','#d946ef'],neuro:['⚡','#7c3aed'],msk:['🦴','#10b981'],derm:['👁️','#fb7185'],res:['📊','#64748b']};
const CT={'Neonatology':'neo','Neonatal hypoglycemia':'hypo','Adolescent medicine':'adol','Infectious disease':'id','Oncology/TLS':'heme','Endocrine/Genetics':'gen','General peds':'prev'};
const topicOfCard=n=>TC[CT[n]]||['📘','#8b5cf6'];
function topics(open){V.className='v-topics';const done=LS.get('topicDone',{});
  V.innerHTML='<div class="muted">Weights from the ABP outline · <span class="weak">FOCUS</span> = your weak areas, listed first.</div><div class="tlist">'+[...TOPICS].sort((a,b)=>(b.weak?1:0)-(a.weak?1:0)).map(t=>{const ic=TC[t.id]||['📘','#8b5cf6'];const n=t.sub.filter((s,i)=>done[t.id+':'+i]).length;
  return `<details class="card tcard" id="tp-${t.id}" style="--c:${ic[1]}" ${open===t.id?'open':''}><summary><span class="tico">${ic[0]}</span><span class="tmeta"><b>${esc(t.name)}</b><span class="muted">${t.w} · ${n}/${t.sub.length} done</span> ${t.weak?'<span class="weak">FOCUS</span>':''}<span class="tbar"><i style="width:${100*n/t.sub.length}%"></i></span></span></summary><div class="tbody">
  ${t.sub.map((s,i)=>`<label class="ck"><input type="checkbox" data-k="${t.id}:${i}" ${done[t.id+':'+i]?'checked':''}><span>${esc(s)} <button class="mini" data-ask="${esc(s)}">Explain</button></span></label>`).join('')}
  <div class="row">${window.QB||(TMAP[t.id]&&CARDS.some(c=>c.topic===TMAP[t.id][0]))?`<button class="btn" data-prac="${t.id}">✓ Practice questions</button>`:'<span class="muted">No practice cards for this area yet. Use Explain or the links below.</span>'}${window.PNotes?PNotes.btn('topic',t.id,t.name,{cls:'btn ghost'}):''}</div>${figLinks(t)}${UPD.filter(u=>(u.topics||[]).includes(t.id)).map(u=>`<button class="figlink updlink" data-wn="${esc(u.id)}">🆕 Updated ${fmtD(u.date)}: ${esc(u.title)} ›</button>`).join('')}${vidCards(t.id)}${elsewhere(t)}</div></details>`}).join('')+'</div>';
  V.onchange=e=>{const k=e.target.dataset.k;if(!k)return;const d=LS.get('topicDone',{});d[k]=e.target.checked;LS.set('topicDone',d)};
  V.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.ask,p=b.dataset.prac;if(b.dataset.fg){go('figures',b.dataset.fg);return}if(b.dataset.wn){go('updates',b.dataset.wn);return}if(a){e.preventDefault();go('tutor',a)}if(p)go('practice',window.QB?(({renal:'neph',msk:'ortho',res:'qi',dev:'prev',hypo:'neo'})[p]||p):p)};
  if(open){const el=$('#tp-'+open);if(el)setTimeout(()=>el.scrollIntoView({block:'start',behavior:'smooth'}),50)}}
const figLinks=t=>{const L=FIGS.filter(f=>f.topic===t.id||(t.id==='hypo'&&f.id==='bili')),b=f=>`<button class="figlink" data-fg="${f.id}" style="--c:var(--pri)">${f.ico} Interactive: ${f.name} ›</button>`;
  return !L.length?'':L.length<=3?L.map(b).join(''):`<details class="figmore"><summary>🧩 ${L.length} interactive figures for this topic</summary>${L.map(b).join('')}</details>`};
const TMAP={neo:['Neonatology'],hypo:['Neonatal hypoglycemia'],adol:['Adolescent medicine'],id:['Infectious disease'],heme:['Oncology/TLS'],gen:['Endocrine/Genetics'],endo:['Endocrine/Genetics']};
function practice(tid){V.className='v-practice';V.onclick=null;V.onchange=null;if(window.QB){V.innerHTML='<div id="qb"></div>';QB.mount(tid);return}const st=LS.get('qstats',{});const topicsAll0=[...new Set(CARDS.map(c=>c.topic))];const topicsAll=topicsAll0;
  let cid=null;if(tid&&String(tid).includes('|'))[tid,cid]=String(tid).split('|');const tname=tid?(TMAP[tid]?TMAP[tid][0]:tid):'';let pool=tname?CARDS.filter(c=>c.topic===tname):CARDS;if(!pool.length)pool=CARDS;
  // weight: unseen or missed first, skip ones answered correctly twice
  const all=pool;pool=pool.filter(c=>!(st[c.id]&&st[c.id].c>=2));if(!pool.length)pool=all;
  const missed=pool.filter(c=>st[c.id]&&st[c.id].w>0),fresh=pool.filter(c=>!st[c.id]);
  const src=missed.length&&Math.random()<.4?missed:(fresh.length?fresh:pool);let c=src[Math.floor(Math.random()*src.length)];if(cid){const f=CARDS.find(x=>x.id==cid);if(f)c=f}
  const opts=[c.back,...c.distractors].sort(()=>Math.random()-.5);
  V.innerHTML=`<div class="chips"><button class="chip ${!tid?'on':''}" data-t="">All</button>${topicsAll.map(t=>`<button class="chip ${tname===t?'on':''}" style="--c:${topicOfCard(t)[1]}" data-t="${esc(t)}">${topicOfCard(t)[0]} ${esc(t)}</button>`).join('')}</div>
  <div class="card"><div class="muted">Practice question</div><h3>${esc(c.front)}</h3>${opts.map((o,i)=>`<button class="opt" data-i="${i}">${'ABCD'[i]}. ${esc(o)}</button>`).join('')}<div id="fb"></div></div>`;
  V.querySelector('.chips').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.t!==undefined)practice(b.dataset.t)};
  V.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if($('#fb').innerHTML)return;const ok=opts[+b.dataset.i]===c.back;
    V.querySelectorAll('.opt').forEach(x=>{if(opts[+x.dataset.i]===c.back)x.classList.add('ok')});if(!ok)b.classList.add('no');
    const s=st[c.id]||{c:0,w:0};ok?s.c++:s.w++;st[c.id]=s;LS.set('qstats',st);const tdd=new Date().toDateString(),dy=LS.get('day',{});const D=dy.d===tdd?dy:{d:tdd,n:0,c:0};D.n++;if(ok)D.c++;LS.set('day',D);
    $('#fb').innerHTML=`<p class="muted">${esc(c.topic)} · ${esc(c.subtopic)}</p><p><b>${ok?'✅ Correct':'❌ Not quite'}.</b> ${esc(c.why)}</p>${c.url?`<p class="csrc">📌 ${esc(c.cite||'Source')}${c.updated?' · updated '+fmtD(c.updated):''} · <a href="${esc(c.url)}" target="_blank" rel="noopener">source ↗</a></p>`:''}<div class="row"><button class="btn" id="nx">Next</button><button class="btn ghost" id="ex">Explain with Prism</button><button class="btn ghost" id="vx">📊 Visual</button></div>`;
    $('#nx').onclick=()=>practice(tid);$('#ex').onclick=()=>go('tutor',c.front+' — answer: '+c.back);$('#vx').onclick=()=>{mode='visual';LS.set('mode','visual');go('tutor',c.subtopic+': '+c.front)}})}
function resources(){V.className='v-resources';const done=LS.get('resDone',{});const types=[...new Set(RES.map(r=>r.type))];const TC=['#8b5cf6','#ec4899','#ff6b5b','#f59e0b','#14b8a6','#3b82f6'];
  V.innerHTML=`<div class="muted">${RES.length} resources. Links only; no paid content is reproduced here. Tick what you use or have finished.</div><div class="rlist">`+
  types.map((ty,k)=>`<div class="card"><b>${esc(ty)}</b>${RES.filter(r=>r.type===ty).map(r=>`<label class="ck"><input type="checkbox" data-r="${r.id}" ${done[r.id]?'checked':''}><span><a target="_blank" rel="noopener" href="${r.url}">${esc(r.name)}</a> <span class="muted">· ${esc(r.cost)}</span><br><span class="muted">${esc(r.desc)}</span></span></label>`).join('')}</div>`).join('')+'</div>';
  V.onchange=e=>{const k=e.target.dataset.r;if(!k)return;const d=LS.get('resDone',{});d[k]=e.target.checked;LS.set('resDone',d)};V.onclick=null}
function ring(p,col,label,val){const r=30,c=2*Math.PI*r;return `<div class="ring"><svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="${r}" fill="none" stroke="var(--s3)" stroke-width="8"/><circle cx="38" cy="38" r="${r}" fill="none" style="stroke:${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-Math.min(1,p))}" transform="rotate(-90 38 38)"/><text x="38" y="43" text-anchor="middle" class="v">${val}</text></svg>${label}</div>`}
const examDate=()=>{const x=LS.get('timeline',{}).exam;return new Date((/^\d{4}-\d\d-\d\d$/.test(x||'')?x:'2027-10-12')+'T00:00:00')};
const examIsDefault=()=>{const x=LS.get('timeline',{}).exam;return !x||x==='2027-10-12'};
const examLbl=()=>examIsDefault()?'the ABP exam window · Oct 12–14, 2027':'your exam date · '+examDate().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const DG=()=>{const b=window.PSettings?PSettings.goal():20;return window.PrismLevy&&PrismLevy.goal?PrismLevy.goal(b):b};
function stats(){const td=LS.get('topicDone',{}),rd=LS.get('resDone',{}),st=LS.get('qstats',{});const tot=TOPICS.reduce((a,t)=>a+t.sub.length,0),dn=Object.values(td).filter(Boolean).length;
  const ans=Object.values(st),c=ans.reduce((a,s)=>a+s.c,0),w=ans.reduce((a,s)=>a+s.w,0);const day=LS.get('day',{});const today=new Date().toDateString();const tdy=day.d===today?day:{n:0,c:0};
  return{td,rd,st,tot,dn,c,w,tdy,rdn:Object.values(rd).filter(Boolean).length,days:Math.ceil((examDate()-new Date())/864e5)}}
function progress(){V.className='v-progress';const S=stats();
  const by={};CARDS.forEach(k=>{const s=S.st[k.id];if(!s)return;by[k.topic]=by[k.topic]||{c:0,w:0};by[k.topic].c+=s.c;by[k.topic].w+=s.w});
  V.innerHTML=`<div class="card"><div class="rings">${ring(S.dn/S.tot,'var(--pri)','Outline',S.dn+'/'+S.tot)}${ring(S.c+S.w?S.c/(S.c+S.w):0,'var(--pri)','Accuracy',S.c+S.w?Math.round(100*S.c/(S.c+S.w))+'%':'–')}${ring(S.rdn/RES.length,'var(--pri)','Resources',S.rdn+'/'+RES.length)}${ring(Math.min(1,S.tdy.n/DG()),'var(--pri)','Today',S.tdy.n+'/'+DG())}</div></div>
  ${window.prismTimeline&&prismTimeline.card?prismTimeline.card():`<div class="card"><b>⏳ ${S.days} days</b> until ${examLbl()}.${examIsDefault()?' Registration opens Jan 13, 2027.':''}</div>`}
  ${S.c+S.w?`<div class="card"><b>Practice by topic</b>${Object.entries(by).map(([k,v])=>{const t=topicOfCard(k);return `<div class="weakrow"><span class="tico" style="--c:${t[1]}">${t[0]}</span><div class="tmeta">${esc(k)} <span class="muted">${v.c}/${v.c+v.w}</span><div class="tbar" style="--c:${t[1]}"><i style="width:${100*v.c/(v.c+v.w)}%"></i></div></div></div>`}).join('')}</div>`
   :`<div class="card empty"><div class="big">🎯</div><b>No practice answered yet</b><div class="muted">Start with your weakest area to see your accuracy here.</div><div class="row" style="justify-content:center"><button class="btn" data-go="practice">Start practicing</button></div></div>`}
  <div class="muted">Progress is saved on this device and synced when you sign in.</div>`;V.onclick=e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)}}
const GRP={home:'home',practice:'practice',learn:'learn',tutor:'learn',chat:'learn',topics:'learn',figures:'learn',printables:'learn',planhub:'planhub',plan:'planhub',hours:'planhub',studylog:'planhub',progress:'planhub',tips:'planhub',more:'more',studio:'more',notes:'more',resources:'more',settings:'more',updates:'more',feedback:'more'};
const TOPLVL={home:1,practice:1,learn:1,planhub:1,more:1};
const TABS={learn:'Learn',planhub:'Plan',more:'More',home:'Home',studio:'Studio',figures:'Figures',printables:'Printables',tutor:'Tutor',topics:'Topics',practice:'Practice',resources:'Resources',progress:'Progress',hours:'Study Hours',studylog:'Study log',chat:'Tutor Chat',updates:"What's new",feedback:'Feedback',plan:'Study plan',tips:'Study tips',notes:'Notes',settings:'Settings'};let NAVS=[],cur=null;
if(window.PrismSync)PrismSync.busyWhen(()=>!!(window.speechSynthesis&&speechSynthesis.speaking)||document.body.classList.contains('vplaying'));
function go(t,arg,isBack){if(t!=='tutor')Player.close();if(!isBack&&cur&&!(cur[0]===t&&!arg))NAVS.push(cur);NAVS=NAVS.slice(-20);cur=[t,arg];window.CUR={t,arg};
  const gp=GRP[t]||t;document.querySelectorAll('#tabs button').forEach(b=>{const on=b.classList.contains('sub')?b.dataset.t===t||(t==='chat'&&b.dataset.t==='tutor'):b.dataset.t===gp;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});V.onclick=null;V.onchange=null;
  document.body.classList.toggle('focus',!!(((t==='tutor'||t==='chat')&&!matchMedia('(min-width:1024px)').matches)||(t==='topics'&&arg)||(t==='figures'&&arg&&typeof FIGS!=='undefined'&&FIGS.some(f=>f.id===arg))));
  document.body.dataset.view=t;
  const fn=({home,tutor,topics,practice,resources,progress,figures,studio,hours,chat,updates,feedback,plan,tips,notes,settings,studylog})[t]||(window.PrismHubs&&PrismHubs[t]);fn(arg);if(window.PrismPad)PrismPad.after(t,arg);
  if(t==='home')V.insertAdjacentHTML('beforeend','<footer class="crt crt-home"><span>© 2026 Lauren Levy · Peds Prism<sup class="tm">™</sup>. All rights reserved.</span><span class="crt-act"><span class="crt-sep" aria-hidden="true">·</span><button type="button" class="crt-btn" data-legal>About &amp; Legal</button></span></footer>');
  const sub={learn:'Topics, figures, videos and your tutor',planhub:'Your schedule, study hours, log and progress',more:'Studio, notes, resources and settings',studio:'Upload notes → flashcards, quizzes, notes and a tutor',tutor:'Ask anything, see it every way',topics:'ABP outline, grouped by area',practice:'Tutor, timed, mock and MOCA-style practice',resources:'Every major resource, linked',progress:'Your study at a glance',hours:'Timer, weekly pace, accuracy and export',studylog:'UWorld, PREP, PBR and other banks, combined with your Prism practice',chat:'A conversational tutor that cites your uploads',updates:'Dated guideline changes, with sources',feedback:'Optional and anonymous. Tell us what would help your prep.',printables:'Free printable study sheets for every ABP subject',figures:'Interactive diagrams you can tap, slide and step through',plan:'Week-by-week plan from your exam date, hours and weak areas',tips:'Evidence-based habits, with the limits of the evidence',notes:'Your private notes on topics, figures and questions',settings:'Your account, study plan, appearance, tutor voice and data'}[t];
  if(t!=='home'){const par=GRP[t]!==t&&GRP[t]!=='practice'?GRP[t]:null;window.PHEAD=`<div class="phead${TOPLVL[t]?' top':''}"><button class="back" id="bk" aria-label="Back">‹</button><div>${par?`<a class="crumbs" href="#" data-go="${par}">${TABS[par]}</a>`:''}<h1 class="ptitle">${TABS[t]}</h1><div class="muted psub">${sub}</div></div></div>`;V.insertAdjacentHTML('afterbegin',PHEAD)}
  V.querySelectorAll('h2,h3,.ptitle').forEach(h=>{const n=h.firstChild;if(n&&n.nodeType===3){const r=n.nodeValue.replace(/^[\s\u200d\ufe0f]*(?:\p{Extended_Pictographic}[\ufe0f\u200d]*)+\s*/u,'');if(r!==n.nodeValue)n.nodeValue=r}});
  if(t==='tutor'||t==='chat')V.querySelector('.phead')?.insertAdjacentHTML('afterend',tSwitch(t));
  const bk=$('#bk');if(bk)bk.onclick=()=>{const p=NAVS.pop()||['home'];go(p[0],p[1],true)};
  V.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{e.preventDefault();go(a.dataset.go,a.dataset.arg)});document.title=(t==='home'?'':TABS[t]+' · ')+'Peds Prism';window.scrollTo(0,0)}
const tname0=a=>TMAP[a]?TMAP[a][0]:String(a).split('|')[0];
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t==='video'){setMode('video');go('tutor');toast('Video mode on. Ask a topic and it plays with narration.');return}go(b.dataset.t)};
Promise.all([...['cards','topics','resources'].map(f=>fetch('/'+f+'.json').then(r=>r.json())),fetch('/updates.json').then(r=>r.json()).catch(()=>[])]).then(([a,b,c,u])=>{CARDS=a;TOPICS=b;RES=c;UPD=(Array.isArray(u)?u:[]).sort((x,y)=>y.date.localeCompare(x.date));(typeof vidsP!=='undefined'?vidsP:Promise.resolve()).then(()=>go('home'))});
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;let rl=false;
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>{r.update();setInterval(()=>r.update(),3600e3)}).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=true;location.reload()}})}
window.PRISM_BUILD='13';

/* ---------- Voice: server neural TTS (/api/tts, OpenAI or ElevenLabs) when a key is configured; else the most natural device voice ---------- */
const Voice=(()=>{const s=window.speechSynthesis;let v=null,srv=null,srvVoice='';const au=new Audio();au.preload='auto';au.setAttribute('playsinline','');
  const SIL='data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
  fetch('/api/tts').then(r=>r.ok?r.json():{}).catch(()=>({})).then(j=>{srv=j.provider||false;srvVoice=j.voice||'';window.__tts=srv}).catch(()=>{srv=false});
  const NOVELTY=/\b(Good News|Bad News|Bells|Cellos|Pipe Organ|Organ|Bubbles|Boing|Jester|Superstar|Trinoids|Whisper|Wobble|Zarvox|Albert|Bahh|Fred|Junior|Ralph|Kathy|Princess|Deranged|Hysterical|Grandma|Grandpa|Rocko|Shelley|Flo|Reed|Sandy|Eddy|Agnes|Vicki|Victoria|Bruce)\b|compact|eloquence|novelty/i;
  const PREF=[/premium/i,/enhanced/i,/siri/i,/samantha/i,/\bava\b/i,/allison/i,/susan/i,/\bzoe\b/i,/karen/i,/daniel/i,/^Google US English/i,/Microsoft.*(natural|online)/i];
  function score(x){const n=x.name+' '+(x.voiceURI||'');let p=0;PREF.forEach((r,i)=>{if(r.test(n))p=Math.max(p,(PREF.length-i)*10)});
    if(/en[-_]US/i.test(x.lang))p+=3;if(x.localService)p+=1;return p}
  function pick(){if(!s)return;let vs=[];try{vs=s.getVoices()||[]}catch(e){}if(!vs.length)return;
    const en=vs.filter(x=>/^en([-_]|$)/i.test(x.lang)&&!NOVELTY.test(x.name+' '+(x.voiceURI||'')));
    const pf=window.PSettings&&PSettings.voiceName();v=(pf&&vs.find(x=>x.name===pf))||en.sort((a,b)=>score(b)-score(a))[0]||null;window.__voice=v&&v.name}
  if(s){pick();try{if(s.addEventListener)s.addEventListener('voiceschanged',pick);else s.onvoiceschanged=pick}catch(e){}let n=0;const p=setInterval(()=>{pick();if(++n>20)clearInterval(p)},250)}
  const speechify=t=>t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,'').replace(/\*\*/g,'').replace(/\be\.g\./g,'for example').replace(/\bi\.e\./g,'that is').replace(/\bvs\.?/g,'versus').replace(/(\d)\.(\d)/g,'$1 point $2')
    .replace(/mg\/dL/g,' milligrams per deciliter').replace(/mg\/kg\/min/g,' milligrams per kilo per minute').replace(/mg\/kg/g,' milligrams per kilo').replace(/≥/g,' at least ').replace(/≤/g,' at most ').replace(/</g,' less than ').replace(/>/g,' greater than ').replace(/→/g,', then ').replace(/–/g,' to ');
  const cache=new Map();
  function fetchAudio(text){const k=speechify(text);if(cache.has(k))return cache.get(k);
    const p=fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:k})}).then(r=>{if(!r.ok)throw new Error('tts '+r.status);return r.blob()}).then(b=>URL.createObjectURL(b));
    p.catch(()=>cache.delete(k));cache.set(k,p);return p}
  let unlocked=false,ka=null,tok=0,gap=null;
  return{ok:!!(s&&window.SpeechSynthesisUtterance)||true,device:!!(s&&window.SpeechSynthesisUtterance),
    get server(){return !!srv},repick:pick,
    list(){try{return(s&&s.getVoices()||[]).filter(x=>/^en([-_]|$)/i.test(x.lang)).map(x=>({name:x.name,lang:x.lang,local:x.localService,best:!NOVELTY.test(x.name+' '+(x.voiceURI||''))}))}catch(e){return[]}},
    get current(){return v&&v.name},
    label(){return srv?'🎙 Neural voice ('+srv+' · '+srvVoice+')':v?'🔈 '+v.name+' (device voice)':'captions only'},
    /* call synchronously inside the tap handler: iOS only allows audio/speech started from a user gesture */
    unlock(){try{au.src=SIL;au.muted=false;const p=au.play();p&&p.catch(()=>{})}catch(e){}
      if(this.device)try{s.cancel();const u=new SpeechSynthesisUtterance(' ');u.volume=0;u.lang='en-US';s.speak(u);s.resume()}catch(e){}unlocked=true},
    prefetch(text){if(srv&&text)fetchAudio(text).catch(()=>{})},
    stop(){tok++;clearInterval(ka);clearTimeout(gap);try{au.pause()}catch(e){}if(this.device)try{s.cancel()}catch(e){}},
    /* play a whole scene through the neural voice; onProg(fraction) drives captions; resolves false if the server path fails */
    async scene(text,rate,onProg,done){const my=++tok;let url;try{url=await fetchAudio(text)}catch(e){return false}if(my!==tok)return true;
      au.ontimeupdate=()=>{if(my===tok&&au.duration)onProg(au.currentTime/au.duration)};
      au.onended=()=>{if(my===tok){window.__audioEnds=(window.__audioEnds||0)+1;done()}};
      au.src=url;au.playbackRate=rate;try{await au.play();window.__audioStarts=(window.__audioStarts||0)+1;window.__provider='server';return true}catch(e){window.__audioErr=String(e);return false}},
    /* device voice: speak one sentence, then a short natural pause; calls done() once (timing fallback so playback never stalls) */
    say(text,rate,done){const my=++tok;let fin=false;const words=text.split(/\s+/).length;
      const end=()=>{if(fin||my!==tok)return;fin=true;clearTimeout(fb);clearInterval(ka);gap=setTimeout(()=>{if(my===tok)done()},/[.!?]$/.test(text)?260:140)};
      const fb=setTimeout(end,Math.max(2500,(words/2.6)*1000/rate+1500));
      window.__spoken=(window.__spoken||[]);window.__spoken.push(text);
      if(!this.device)return;try{s.cancel();const u=new SpeechSynthesisUtterance(speechify(text));if(v){u.voice=v;u.lang=v.lang}else u.lang='en-US';if(!v)pick();if(v){u.voice=v;u.lang=v.lang}u.rate=Math.min(2,Math.max(.5,rate*.97));u.pitch=1;u.volume=1;
        u.onstart=()=>{window.__audioStarts=(window.__audioStarts||0)+1;window.__provider='device:'+(v&&v.name)};u.onend=end;u.onerror=e=>{window.__audioErr=e.error;if(e.error!=='interrupted'&&e.error!=='canceled')end()};s.speak(u);
        clearInterval(ka);ka=setInterval(()=>{try{if(s.paused)s.resume()}catch(e){}},4000)}catch(e){}},
    get unlocked(){return unlocked}}})();
/* ---------- Video player: animated scenes + narration + captions ---------- */
const Player=(()=>{let vid=null,si=0,ci=0,playing=false,rate=LS.get('rate',1),stage=null;
  const chunks=sc=>(sc.narration.match(/[^.!?;]+[.!?;]*/g)||[sc.narration]).map(x=>x.trim()).filter(Boolean);
  function el(){stage=$('#stage');return stage}
  function draw(anim){if(!el()||!vid)return;const sc=vid.scenes[si],ch=chunks(sc),nb=(sc.bullets||[]).length;
    const hi=nb?Math.min(nb-1,Math.floor(ci*nb/Math.max(1,ch.length))):-1;
    document.body.classList.add('vplaying');
    stage.innerHTML=`<div class="player"><div class="ptop"><b>🎬 ${esc(vid.title)}</b><button class="mini" id="pclose" aria-label="Close video">✕</button></div>
    <div class="dots">${vid.scenes.map((x,k)=>`<i class="${k<si?'done':k===si?'cur':''}"></i>`).join('')}</div>
    <div class="scene ${anim?'enter':''}"><div class="snum">Scene ${si+1} of ${vid.scenes.length}</div><h3>${esc(sc.title)}</h3>
    ${sc.mermaid?`<div class="diagram big" data-src="${esc(matchMedia('(min-width:1024px)').matches?sc.mermaid:sc.mermaid.replace(/^(flowchart|graph)\s+LR/,'$1 TD'))}"></div>`:''}
    <ul class="sb">${(sc.bullets||[]).map((b,k)=>`<li class="${k===hi?'hi':k<hi?'seen':'todo'}">${inl(b)}</li>`).join('')}</ul></div>
    <div class="cap" id="cap" aria-live="polite">${esc(ch[ci]||'')}</div>
    <div class="ctl"><button class="pc" id="pprev" aria-label="Previous scene">⏮</button><button class="pc main" id="ppl" aria-label="${playing?'Pause':'Play'}">${playing?'⏸':'▶️'}</button><button class="pc" id="pnext" aria-label="Next scene">⏭</button>
    <select id="prate" aria-label="Speed">${[.75,1,1.25,1.5,1.75].map(r=>`<option value="${r}" ${r==rate?'selected':''}>${r}×</option>`).join('')}</select></div>
    <div class="muted vlabel">${Voice.label()}</div></div>`;
    renderDiagrams(stage);
    $('#pclose').onclick=close;$('#ppl').onclick=()=>{Voice.unlock();playing?pause():play()};
    $('#pprev').onclick=()=>{Voice.unlock();jump(si-1)};$('#pnext').onclick=()=>{Voice.unlock();jump(si+1)};
    $('#prate').onchange=e=>{rate=+e.target.value;LS.set('rate',rate);if(playing)speak()}}
  function caption(){const sc=vid.scenes[si],ch=chunks(sc),nb=(sc.bullets||[]).length,hi=nb?Math.min(nb-1,Math.floor(ci*nb/Math.max(1,ch.length))):-1;
    const c=$('#cap');if(c){c.textContent=ch[ci]||'';window.__caps=(window.__caps||[]);window.__caps.push(c.textContent)}
    stage.querySelectorAll('.sb li').forEach((li,k)=>li.className=k===hi?'hi':k<hi?'seen':'todo')}
  let devOnly=false;
  function next(){if(!playing||!vid)return;if(si+1<vid.scenes.length){si++;ci=0;draw(true);speak()}else{playing=false;ci=chunks(vid.scenes[si]).length-1;draw(false);window.__videoDone=true}}
  function speak(){if(!vid)return;const sc=vid.scenes[si],ch=chunks(sc);
    if(si+1<vid.scenes.length)Voice.prefetch(vid.scenes[si+1].narration);
    if(Voice.server&&!devOnly){const my=si;ci=0;caption();const tot=ch.reduce((a,c)=>a+c.length,0)||1;const cum=[];let acc=0;ch.forEach(c=>{acc+=c.length;cum.push(acc/tot)});
      Voice.scene(sc.narration,rate,f=>{const k=Math.min(ch.length-1,cum.findIndex(x=>f<x)<0?ch.length-1:cum.findIndex(x=>f<x));if(k!==ci&&si===my){ci=k;caption()}},next)
        .then(ok=>{if(!ok&&playing&&si===my){devOnly=true;speak()}});return}
    caption();Voice.say(ch[ci],rate,()=>{if(!playing)return;if(ci+1<ch.length){ci++;speak()}else next()})}
  function play(){if(!vid)return;playing=true;const b=$('#ppl');if(b){b.textContent='⏸';b.ariaLabel='Pause'}speak()}
  function pause(){playing=false;Voice.stop();const b=$('#ppl');if(b){b.textContent='▶️';b.ariaLabel='Play'}}
  function jump(k){if(!vid)return;si=Math.max(0,Math.min(vid.scenes.length-1,k));ci=0;Voice.stop();draw(true);if(playing)speak()}
  function close(){Voice.stop();playing=false;vid=null;document.body.classList.remove('vplaying');if(el())stage.innerHTML='<div class="muted stage-empty">Diagrams and videos appear here.</div>';mirror()}
  return{open(v,auto){devOnly=false;vid=v;si=0;ci=0;playing=false;window.__videoDone=false;draw(true);if(auto)play();if(!matchMedia('(min-width:768px)').matches)window.scrollTo(0,0)},close,setRate(r){rate=r},get active(){return !!vid},get state(){return{si,ci,playing,rate}}}})();
/* desktop: mirror the latest chat diagram into the right pane, larger */
function mirror(){const st=$('#stage');if(!st||Player.active||!matchMedia('(min-width:768px)').matches)return;
  const ds=[...document.querySelectorAll('#chat .diagram[data-ok]')];const d=ds[ds.length-1];const w=document.querySelector('#chat .watch');if(!d&&w){w.classList.add('dup');st.innerHTML=w.outerHTML.replace('watch dup','watch');return}
  st.innerHTML=d?`<div class="ptop"><b>📊 Latest diagram</b></div><div class="diagram big">${d.innerHTML}</div>`:'<div class="muted stage-empty empty"><div class="big">🔺</div><b>Your visual stage</b>Diagrams and narrated videos appear here. Try “📊 Show me visually” or “▶️ Watch it explained”.</div>'}

/* ---------- Home dashboard ---------- */
function home(){V.className='v-home';const S=stats();const weak=TOPICS.filter(t=>t.weak).slice(0,3);const by={};CARDS.forEach(k=>{const s=S.st[k.id];if(s){by[k.topic]=by[k.topic]||{c:0,w:0};by[k.topic].c+=s.c;by[k.topic].w+=s.w}});
  const h=new Date().getHours(),greet=h<12?'Good morning':h<18?'Good afternoon':'Good evening';
  const rs=LS.get('qsess',null),canRes=rs&&rs.phase!=='result'&&rs.mode!=='moca'&&rs.ids&&rs.ids.length;
  const qs=LS.get('qstate',{}),redoN=Object.values(qs).filter(x=>x&&(x.f||x.lc===0||(x.lc===1&&x.cf&&x.cf!=='s'))).length;
  const goal=(typeof DG==='function'?DG():20)||20,ans=S.tdy.n;
  const cont=canRes?{k:'resume',t:'Resume your practice session',d:`${Object.keys(rs.ans||{}).length} of ${rs.ids.length} answered`}
    :lastQ?{k:'cont',t:'Continue with the tutor',d:esc(lastQ.slice(0,60))+(lastQ.length>60?'…':'')}
    :{k:'prac',t:'Start with 10 questions',d:'A short block gets today moving'};
  const A=n=>window.PIcon?PIcon(n):'';
  V.innerHTML=`<div class="hg2"><div class="hcl"><div class="hh"><h1 class="ptitle">${(()=>{const n=window.PSettings?PSettings.who():'';return n?greet+', '+esc(n):greet})()}</h1><p class="muted"><b class="hdays">${S.days}</b> days to ${examLbl()}</p></div>
  
  <div class="lvslot">${window.PrismLevy&&PrismLevy.homeChip?PrismLevy.homeChip():''}</div>
  <section class="card hp" aria-label="Today"><button class="hp-go" data-h="${cont.k}"><span class="hp-ic">${A('bolt')}</span><span class="hp-tx"><span class="hp-k">${canRes?'Continue':lastQ?'Continue':'Today'}</span><b>${cont.t}</b><span class="muted">${cont.d}</span></span>${A('chev')}</button>
   <div class="plslot">${window.planHomeCard?planHomeCard():''}</div></section>
  <section class="card hprog hw-only" aria-label="Study progress">${(()=>{const td=LS.get('topicDone',{}),tot=TOPICS.reduce((a,t)=>a+t.sub.length,0),dn=Object.values(td).filter(Boolean).length;let c=0,w=0;Object.values(S.st||{}).forEach(x=>{c+=x.c||0;w+=x.w||0});const n=c+w,pc=tot?Math.round(100*dn/tot):0;return `<div class="hwh"><h2 class="sec">Study progress</h2><button class="lnk" data-go="progress">Details ›</button></div><div class="hpg"><div><b>${pc}%</b><span class="muted">outline covered · ${dn}/${tot}</span><div class="tbar"><i style="width:${pc}%"></i></div></div><div><b>${n}</b><span class="muted">questions answered</span></div><div><b>${n?Math.round(100*c/n)+'%':'—'}</b><span class="muted">accuracy</span></div></div>`})()}</section>
  <button class="prbanner" data-go="printables"><span class="pi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V4h10v5"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6H7z"/></svg></span><span><b>Printables</b><span class="s">Free study sheets for every ABP subject. Print or save as PDF.</span></span></button>
  <div class="hw-only hwn">${typeof wnCard==='function'?wnCard():''}</div>
  </div><div class="hcr"><section class="tstrip" aria-label="Today's progress"><div class="ts-top"><span class="ts-k">Today</span><span class="muted">${ans?`${ans} answered · ${Math.round(100*S.tdy.c/ans)}% correct`:'Nothing answered yet'}</span><span class="ts-n">${ans}/${goal}</span></div><div class="tbar ts-bar"><i style="width:${Math.min(100,100*ans/goal)}%"></i></div></section>
  <section aria-label="Quick start"><h2 class="sec">Quick start</h2><div class="qrow">
   ${cont.k==='prac'?'':`<button class="qa" data-h="prac10">${A('practice')}<b>Practice 10</b><span class="muted">Mixed, tutor mode</span></button>`}
   <button class="qa" data-h="tutor">${A('tutor')}<b>Ask the tutor</b><span class="muted">Explained 11 ways</span></button>
   <button class="qa" data-h="redo">${A('redo')}<b>Review redo</b><span class="muted">${redoN?redoN+' to revisit':'Nothing queued'}</span></button></div></section>
  <section class="card hweak" aria-label="Weak areas"><div class="hwh"><h2 class="sec">Weak areas</h2><button class="lnk" data-h="topics">All topics ›</button></div>${weak.map(t=>{const ic=TC[t.id]||['📘','#8b5cf6'];const n=t.sub.filter((x,i)=>S.td[t.id+':'+i]).length;const cn=TMAP[t.id]&&by[TMAP[t.id][0]];
    return `<div class="weakrow"><div class="tmeta"><b>${esc(t.name.split(' (')[0])}</b><span class="muted">${n}/${t.sub.length} outline${cn?` · ${Math.round(100*cn.c/(cn.c+cn.w))}% correct`:''}</span><div class="tbar"><i style="width:${100*n/t.sub.length}%"></i></div></div>${TMAP[t.id]?`<button class="mini" data-wp="${t.id}">Practice</button>`:''}<button class="mini" data-wt="${t.id}">Study</button></div>`}).join('')}</section></div></div>`;
  if(window.planHomeBind)planHomeBind(V);
  V.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.h;
    if(k==='cont')go('tutor',lastQ);else if(k==='resume'){if(window.QB)QB.quick({a:'resume'});else go('practice')}else if(k==='tutor')go('tutor');else if(k==='prac')go('practice');
    else if(k==='prac10'){if(window.QB)QB.quick({a:'start',prefs:{mode:'tutor',scope:'mix',n:10,diff:''}});else go('practice')}
    else if(k==='redo'){if(window.QB&&redoN)QB.quick({a:'start',prefs:{mode:'tutor',scope:'redo',n:10,diff:''}});else go('practice')}
    else if(k==='topics')go('topics');
    if(b.dataset.wp)go('practice',b.dataset.wp);if(b.dataset.wt)go('topics',b.dataset.wt);if(b.dataset.wn!==undefined)go('updates',b.dataset.wn||undefined)}}
/* ---------- What's new (guideline updates) ---------- */
const fmtD=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})};
function wnCard(){if(!UPD.length)return '';const seen=LS.get('wnSeen','');const nNew=UPD.filter(u=>u.date>seen).length;
  return `<div class="card wn"><div class="wnh"><h3>🆕 What's new</h3>${nNew?`<span class="wnbadge">${nNew} new</span>`:''}</div><p class="muted wnsub">Guideline changes added to your cards, figures and tutor.</p>${[...UPD].sort((x,y)=>(y.key?1:0)-(x.key?1:0)||y.date.localeCompare(x.date)).slice(0,3).map(u=>`<button class="wnrow" data-wn="${esc(u.id)}"><span class="wndate">${fmtD(u.date)}</span><span class="wnt"><b>${esc(u.title)}</b><small>${esc(u.kind)} · ${esc(u.org.split(' (')[0].split(',')[0])}</small></span><span class="wnarr">›</span></button>`).join('')}<button class="mini wnall" data-wn="">See all ${UPD.length} updates ›</button></div>`}
function updates(open){V.className='v-updates';LS.set('wnSeen',UPD.length?UPD[0].date:'');const TN=Object.fromEntries(TOPICS.map(t=>[t.id,t.name.split(' (')[0]]));
  V.innerHTML=`<p class="muted">Each entry is a short summary in our own words. Always read the original for details. Newest first.</p>`+(UPD.length?UPD.map(u=>`<article class="card upd" id="up-${esc(u.id)}"><div class="updtop"><span class="wndate">${fmtD(u.date)}</span><span class="updkind">${esc(u.kind)}</span></div><h3>${esc(u.title)}</h3><div class="muted updorg">${esc(u.org)}</div><p>${esc(u.summary)}</p><ul class="updpts">${u.points.map(x=>`<li>${x}</li>`).join('')}</ul>${u.table?`<div class="tscroll"><table><caption>${esc(u.table.caption)}</caption><tr>${u.table.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${u.table.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`:''}<div class="updsrc">📌 ${esc(u.cite)} · <a href="${esc(u.url)}" target="_blank" rel="noopener">Read the source ↗</a></div><div class="row">${(u.topics||[]).map(t=>TN[t]?`<button class="mini" data-ut="${t}">🗂️ ${esc(TN[t])}</button>`:'').join('')}${u.prac?`<button class="mini" data-up="${esc(u.prac)}">✓ Practice</button>`:''}<button class="mini" data-uq="${esc(u.ask)}">💬 Ask Prism</button></div></article>`).join(''):'<div class="empty"><b>No updates yet.</b></div>');
  V.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ut)go('topics',b.dataset.ut);else if(b.dataset.uq)go('tutor',b.dataset.uq);else if(b.dataset.up){const k=Object.keys(TMAP).find(x=>TMAP[x][0]===b.dataset.up);go('practice',k||b.dataset.up)}};
  if(open){setTimeout(()=>{const el=document.getElementById('up-'+open);if(el){el.classList.add('flash');el.scrollIntoView({block:'start',behavior:'smooth'})}},60)}}
/* ---------- Global search ---------- */
const Srch=(()=>{const o=$('#srch'),q=$('#sq'),r=$('#sres');
  function open(){o.classList.add('open');q.value='';draw();setTimeout(()=>q.focus(),30)}function close(){o.classList.remove('open')}
  function draw(){const t=q.value.trim().toLowerCase();if(!t){r.innerHTML='<div class="empty"><div class="big">🔍</div><b>Search everything</b><div class="muted">Topics, subtopics, practice cards and resources. Try “hypoglycemia”, “HPV”, “TLS”.</div></div>';return}
    const m=x=>String(x||'').toLowerCase().includes(t);const tp=[],sb=[];TOPICS.forEach(x=>{if(m(x.name))tp.push(x);x.sub.forEach(s=>{if(m(s))sb.push([x,s])})});
    const fg=FIGS.filter(f=>m(f.name)||m(f.sub)||(window.figHay?figHay(f):'').includes(t)).slice(0,6),cd=CARDS.filter(c=>m(c.front)).slice(0,8),rs=RES.filter(x=>m(x.name)||m(x.desc)||m(x.type)).slice(0,8);
    const ti=x=>TC[x.id]||['📘','#8b5cf6'];let h='';
    if(tp.length)h+='<div class="sgrp">Topics</div>'+tp.slice(0,6).map(x=>`<button class="sitem" data-st="${x.id}"><span class="tico" style="--c:${ti(x)[1]}">${ti(x)[0]}</span><span>${esc(x.name)}<small>${x.w}</small></span></button>`).join('');
    if(sb.length)h+='<div class="sgrp">Subtopics · tap to explain</div>'+sb.slice(0,8).map(([x,s])=>`<button class="sitem" data-sa="${esc(s)}"><span class="tico" style="--c:${ti(x)[1]}">${ti(x)[0]}</span><span>${esc(s)}<small>${esc(x.name.split(' (')[0])}</small></span></button>`).join('');
    if(fg.length)h+='<div class="sgrp">Interactive figures</div>'+fg.map(f=>`<button class="sitem" data-sf="${f.id}"><span class="tico" style="--c:var(--pri)">${f.ico}</span><span>${esc(f.name)}<small>${esc(f.sub)}</small></span></button>`).join('');
    if(cd.length)h+='<div class="sgrp">Practice cards</div>'+cd.map(c=>`<button class="sitem" data-sc="${esc(c.topic)}|${c.id}"><span class="tico" style="--c:#6d5ef0">❓</span><span>${esc(c.front.slice(0,90))}<small>Practice question</small></span></button>`).join('');
    if(rs.length)h+='<div class="sgrp">Resources</div>'+rs.map(x=>`<a class="sitem" target="_blank" rel="noopener" href="${x.url}"><span class="tico" style="--c:#3b82f6">🔗</span><span>${esc(x.name)}<small>${esc(x.type)} · ${esc(x.cost)}</small></span></a>`).join('');
    r.innerHTML=h||`<div class="empty"><div class="big">🤔</div><b>No matches for “${esc(q.value)}”</b><div class="muted">Ask the tutor instead; it covers the whole outline.</div><div class="row" style="justify-content:center"><button class="btn" data-sa="${esc(q.value)}">✦ Ask Prism about it</button></div></div>`}
  q.oninput=draw;q.onkeydown=e=>{if(e.key==='Escape')close();if(e.key==='Enter'){const f=r.querySelector('.sitem');if(f)f.click()}};$('#sx').onclick=close;o.onclick=e=>{if(e.target===o)close()};
  r.onclick=e=>{const b=e.target.closest('[data-st],[data-sa],[data-sc],[data-sf],a');if(!b)return;if(b.tagName==='A'){close();return}close();
    if(b.dataset.sf)go('figures',b.dataset.sf);else if(b.dataset.st)go('topics',b.dataset.st);else if(b.dataset.sa)go('tutor',b.dataset.sa);else if(b.dataset.sc)go('practice',b.dataset.sc)};
  $('#sbtn').onclick=open;document.addEventListener('keydown',e=>{if((e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))||(e.key==='k'&&(e.metaKey||e.ctrlKey))){e.preventDefault();open()}});return{open,close}})();
function studylog(arg){V.className='v-studylog';if(window.PrismLog)PrismLog.render(V,arg);else V.innerHTML='<div class="card empty">The study log could not load. Reload the page.</div>'}
function settings(arg){V.className='v-settings';if(window.PSettings)PSettings.render(V,arg);else V.innerHTML='<div class="card empty">Settings could not load. Reload the page.</div>'}
/* ---------- theme ---------- */
if($('#theme'))$('#theme').onclick=()=>{const t=document.documentElement.dataset.theme==='light'?'dark':'light';if(window.PSettings)PSettings.setTheme(t);else{document.documentElement.dataset.theme=t;LS.set('theme',t);document.querySelector('meta[name=theme-color]').content=t==='light'?'#f8f8fb':'#15171e'}toast(t==='light'?'☀️ Light mode':'🌙 Dark mode')};
$('#logo').onclick=()=>go('home');
/* v71: size the tutor pane to the viewport so only the answer area scrolls */
(function(){function m(){const tp=document.querySelector('.v-tutor .tpane');if(!tp)return;const t=document.getElementById('tabs');let tab=0;if(t&&getComputedStyle(t).display!=='none'){const r=t.getBoundingClientRect();if(r.width>innerWidth*.6&&r.bottom>=innerHeight-4)tab=Math.round(innerHeight-r.top)}
 const h=document.querySelector('body>header');const st=Math.max(0,Math.round(h?h.getBoundingClientRect().bottom:0))+8;const top=Math.max(st,Math.round(tp.getBoundingClientRect().top));const B=document.body.style;B.setProperty('--tabH',tab+'px');B.setProperty('--stTop',st+'px');B.setProperty('--tpTop',top+'px')}
 addEventListener('scroll',()=>requestAnimationFrame(m),{passive:true});
 addEventListener('resize',m);addEventListener('orientationchange',m);new MutationObserver(()=>requestAnimationFrame(m)).observe(document.getElementById('view')||document.body,{childList:true});setTimeout(m,300)})();
