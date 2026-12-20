// ---------- Tutor Chat: conversational tutor grounded in Studio uploads (Spark.E-style) ----------
const TC_KEY='tchat.threads',TC_CUR='tchat.cur';
const tcThreads=()=>LS.get(TC_KEY,[]),tcSave=a=>LS.set(TC_KEY,a.slice(0,40));
const tcNew=(src)=>{const t={id:'t'+Date.now().toString(36),title:'New chat',src:src||'',created:Date.now(),updated:Date.now(),msgs:[]};const a=tcThreads();a.unshift(t);tcSave(a);LS.set(TC_CUR,t.id);return t};
const tcGet=()=>{const a=tcThreads();return a.find(t=>t.id===LS.get(TC_CUR,''))||a[0]||tcNew()};
const tcPut=t=>{t.updated=Date.now();const a=tcThreads().filter(x=>x.id!==t.id);a.unshift(t);tcSave(a)};
let TC_STICK=true,TC_SETS=[],TC_BUSY=false,TC_SIDE=false,TC_AUDIO=null,TC_REC=null;
const STOP=new Set('the a an and or of to in on for with is are was be by at as it this that what how why when which from your my me i you do does can should about'.split(' '));
const toks=s=>String(s).toLowerCase().match(/[a-z0-9]{3,}/g)?.filter(w=>!STOP.has(w))||[];
function passages(set){const out=[];(set.chunks||[]).forEach((c,i)=>{const parts=String(c).split(/\n\n+/);let cur='',j=0;
  const push=()=>{if(cur.trim()){out.push({n:out.length+1,sec:i+1,part:++j,text:cur.trim()});cur=''}};
  for(const p of parts){if((cur+'\n'+p).length>750&&cur)push();cur+=(cur?'\n':'')+p;while(cur.length>1100){const x=cur.slice(0,900);cur=cur.slice(900);out.push({n:out.length+1,sec:i+1,part:++j,text:x})}}push()});return out}
function retrieve(set,q){const P=passages(set);if(!P.length)return[];const qt=new Set(toks(q));
  const sc=P.map(p=>{const pt=toks(p.text);let s=0;for(const w of pt)if(qt.has(w))s++;return[s/Math.sqrt(pt.length+5),p]});
  const top=sc.sort((a,b)=>b[0]-a[0]);let pick=top.filter(x=>x[0]>0).slice(0,6).map(x=>x[1]);if(!pick.length)pick=P.slice(0,4);
  let len=0;pick=pick.filter(p=>(len+=p.text.length)<6000);return pick.sort((a,b)=>a.n-b.n)}
const plain=t=>String(t).replace(/\[S\d+\]/g,'').replace(/```[\s\S]*?```/g,'').replace(/\|/g,' ').replace(/[*_#>`]/g,'').replace(/\s+/g,' ').trim();
function tcMd(m){let h=md(m.text||'');if(m.cites)h=h.replace(/\[S(\d+)\]/g,(x,n)=>m.cites[n]?`<button class="cite" data-cite="${n}" aria-label="Source excerpt ${n}">§${m.cites[n].sec}.${m.cites[n].part}</button>`:'');return h}
function tSwitch(t){return `<div class="tsw" role="tablist" aria-label="Tutor type"><button role="tab" class="${t==='tutor'?'on':''}" data-go="tutor" aria-selected="${t==='tutor'}"><span>🔆</span> Topic explainer</button><button role="tab" class="${t==='chat'?'on':''}" data-go="chat" aria-selected="${t==='chat'}"><span>💬</span> Chat tutor</button></div>`}
const CHIPS=[['simpler','🪶','Explain simpler'],['example','🩺','Give an example'],['mnemonic','🧠','Make a mnemonic'],['quiz','❓','Quiz me'],['cards','🃏','Make flashcards'],['plan','🗓️','Add to study plan']];
const STARTERS=['Walk me through neonatal hypoglycemia thresholds','How do I approach a febrile infant 8–21 days old?','Tumor lysis syndrome: what do boards test?','Contraception options for a teen with migraine with aura'];
async function chat(arg){V.className='v-chat';V.innerHTML='';try{TC_SETS=(await DB.all()).filter(s=>(s.chunks||[]).length).sort((a,b)=>b.created-a.created)}catch{TC_SETS=[]}
  let t=tcGet();if(arg&&arg.q){t=tcNew(t.src);setTimeout(()=>tcSend(arg.q),50)}
  if(t.src&&!TC_SETS.some(s=>s.id===t.src))t.src='';
  const th=tcThreads();
  const HEAD=[...V.querySelectorAll('.phead,.tsw')].map(e=>e.outerHTML).join('');
  V.innerHTML=HEAD+`<div class="tcw ${TC_SIDE?'side':''}"><aside class="tcside" aria-label="Saved chats"><div class="tcsh"><b>Saved chats</b><button class="btn tcnew" data-new>+ New</button></div>
   <div class="tclist">${tcList(t)}</div></aside>
  <section class="tcmain"><div class="tcbar"><button class="chip tcthr" data-side aria-label="Show saved chats">☰ <span>Chats (${th.length})</span></button>
   <label class="tcsrc"><span class="sr">Ground answers in</span><select id="tc-src" class="hin">${'<option value="">🩺 General pediatrics boards</option>'+TC_SETS.map(s=>`<option value="${s.id}"${s.id===t.src?' selected':''}>📄 ${esc(s.name)}</option>`).join('')}</select></label>
   <button class="chip" data-new aria-label="New chat">＋</button></div>
   ${TC_SETS.length?'':'<div class="tchint">Tip: upload notes or a PDF in <a href="#" data-go="studio">Studio</a> to chat with your own material, with citations.</div>'}
   <div class="tcmsgs" id="tcmsgs" aria-live="polite">${t.msgs.length?t.msgs.map((m,i)=>tcMsg(m,i)).join(''):tcEmpty(t)}</div>
   <div class="tcchips" role="toolbar" aria-label="Quick actions">${CHIPS.map(c=>`<button class="chip tchip" data-act="${c[0]}"><span>${c[1]}</span>${c[2]}</button>`).join('')}</div>
   ${window.PNotes?PNotes.bar():''}<form class="tccomp" id="tc-f"><button type="button" class="tcmic" id="tc-mic" aria-label="Speak your question">🎙️</button><textarea id="tc-q" rows="1" placeholder="Ask Prism anything…" enterkeyhint="send" aria-label="Message"></textarea><button class="btn tcsend" aria-label="Send">➤</button></form></section></div>`;
  const box=$('#tcmsgs');TC_STICK=true;renderDiagrams&&renderDiagrams(box);box.addEventListener('scroll',()=>{TC_STICK=box.scrollHeight-box.scrollTop-box.clientHeight<80},{passive:true});tcFit();tcBottom(box);
  const ta=$('#tc-q');ta.oninput=()=>{ta.style.height='auto';ta.style.height=Math.min(140,ta.scrollHeight)+'px'};
  ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#tc-f').requestSubmit()}};
  $('#tc-f').onsubmit=e=>{e.preventDefault();const q=ta.value.trim();if(q){ta.value='';ta.style.height='auto';tcSend(q)}};
  $('#tc-src').onchange=e=>{const tt=tcGet();tt.src=e.target.value;tcPut(tt);toast(e.target.value?'Answers will cite '+e.target.selectedOptions[0].text.slice(3):'General pediatrics mode')};
  tcMicSetup();
  V.onclick=e=>{if(e.target.closest('#bk')){const p=NAVS.pop()||['home'];go(p[0],p[1],true);return}const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go);return}
    if(e.target.closest('[data-new]')){tcNew(tcGet().src);TC_SIDE=false;chat();return}
    if(e.target.closest('[data-side]')){TC_SIDE=!TC_SIDE;$('.tcw').classList.toggle('side',TC_SIDE);return}
    const o=e.target.closest('[data-open]');if(o){LS.set(TC_CUR,o.dataset.open);TC_SIDE=false;chat();return}
    const d=e.target.closest('[data-delt]');if(d){if(confirm('Delete this chat?')){tcSave(tcThreads().filter(x=>x.id!==d.dataset.delt));chat()}return}
    const s=e.target.closest('[data-start]');if(s){tcSend(s.dataset.start);return}
    const a=e.target.closest('[data-act]');if(a){tcAction(a.dataset.act);return}
    const c=e.target.closest('[data-cite]');if(c){tcCite(c);return}
    const p=e.target.closest('[data-pick]');if(p){tcPick(+p.dataset.mi,+p.dataset.pick);return}
    const sp=e.target.closest('[data-say]');if(sp){tcSay(+sp.dataset.say,sp);return}
    const rt=e.target.closest('[data-retry]');if(rt){const tt=tcGet();const m=tt.msgs[+rt.dataset.retry];tt.msgs.splice(+rt.dataset.retry,1);tcPut(tt);m.retry&&tcRun(m.retry.action,m.retry.q,true);return}
    const oc=e.target.closest('[data-ocards]');if(oc){go('studio',{set:oc.dataset.ocards});return}
    if(e.target.closest('[data-oplan]')){go('studio',{tab:'plan'});return}}}
function tcList(t){return tcThreads().map(x=>`<div class="tci ${x.id===t.id?'on':''}"><button class="tco" data-open="${x.id}"><b>${esc(x.title)}</b><small>${x.msgs.length} msg · ${new Date(x.updated).toLocaleDateString([], {month:'short',day:'numeric'})}${x.src?' · 📄':''}</small></button><button class="tcx" data-delt="${x.id}" aria-label="Delete chat">✕</button></div>`).join('')}
function tcEmpty(t){return `<div class="tcempty"><div class="tcav">✦</div><b>${(()=>{const n=window.PSettings?PSettings.who():'';return n?'Hi '+String(n).replace(/[<>&"]/g,''):'Hi'})()}, I'm Prism.</b><p class="muted">Ask in your own words, by typing or with the mic. I remember this chat, can quiz you with board-style vignettes, turn our chat into flashcards, and cite your Studio uploads when you pick one above.</p><div class="tcst">${STARTERS.map(s=>`<button class="chip" data-start="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`}
function tcMsg(m,i){if(m.role==='user')return `<div class="tcm me"><div class="tcb">${esc(m.text)}</div></div>`;
  if(m.kind==='err')return `<div class="tcm ai"><div class="tcb err">⚠️ ${esc(m.text)} <button class="chip" data-retry="${i}">Retry</button></div></div>`;
  if(m.kind==='quiz'){const z=m.quiz,picked=m.picked;return `<div class="tcm ai"><div class="tcb tcq"><div class="tcqh">❓ Board-style question${window.PrismWB?' '+PrismWB.switchHTML():''}</div><p>${esc(z.stem)}</p><div class="tcopts">${z.options.map((o,k)=>{const cls=picked==null?'':k===z.answer?'ok':k===picked?'no':'dim';return `<button class="tcopt ${cls}" data-mi="${i}" data-pick="${k}" ${picked!=null?'disabled':''}><b>${'ABCDE'[k]}</b><span>${esc(o.replace(/^[A-E][.)]\s*/,''))}${picked!=null&&z.explain[k]?`<small>${esc(z.explain[k])}</small>`:''}</span></button>`}).join('')}</div>
   ${picked!=null?`<div class="tcfb ${picked===z.answer?'ok':'no'}">${z.topic?'<div class="muted qb-lbl">'+esc(z.topic)+'</div>':''}${picked===z.answer?'✅ Correct!':'❌ Not quite. The answer is '+'ABCDE'[z.answer]+'.'}<div><b>Takeaway:</b> ${esc(z.takeaway)}</div>${z.source?`<div class="muted">Source: ${esc(z.source)}</div>`:''}</div>${window.PrismWB&&PrismWB.enabled()?`<div class="wb-host" data-wbmi="${i}"></div>`:''}<div class="row"><button class="chip" data-act="quiz">Another question</button><button class="chip" data-act="simpler">Explain the concept</button></div>`:'<div class="muted">Tap your answer.</div>'}</div></div>`}
  if(m.kind==='cards')return `<div class="tcm ai"><div class="tcb"><div class="tcqh">🃏 ${m.cards.length} flashcards saved to Studio</div>${m.cards.map(c=>`<div class="tccard"><b>${esc(c.q)}</b><span>${esc(c.a)}</span></div>`).join('')}<div class="row"><button class="btn" data-ocards="${m.setId}">Study them in Studio</button></div></div></div>`;
  if(m.kind==='plan')return `<div class="tcm ai"><div class="tcb">🗓️ Added <b>${esc(m.text)}</b> to your study plan. <button class="chip" data-oplan>Open plan</button></div></div>`;
  return `<div class="tcm ai"><div class="tcav sm">✦</div><div class="tcb md">${tcMd(m)}${m.nu&&window.PNotes?PNotes.usedHtml(m.nu):''}<div class="tcfoot">${m.srcName?`<span class="tcsrcl">📄 ${esc(m.srcName)}</span>`:''}<button class="tcsay" data-say="${i}" aria-label="Read aloud">🔊 Listen</button></div></div></div>`}
function tcRender(){const box=$('#tcmsgs');if(!box)return;const t=tcGet();box.innerHTML=(t.msgs.length?t.msgs.map((m,i)=>tcMsg(m,i)).join(''):tcEmpty(t))+(TC_BUSY?'<div class="tcm ai"><div class="tcav sm">✦</div><div class="tcb typing"><i></i><i></i><i></i></div></div>':'');renderDiagrams&&renderDiagrams(box);if(TC_STICK)tcBottom(box);
  tcWB(t);const tl=$('.tclist');if(tl)tl.innerHTML=tcList(t);const th=$('.tcthr span');if(th)th.textContent='Chats ('+tcThreads().length+')'}
const tcHist=t=>t.msgs.filter(m=>m.kind!=='err').map(m=>({role:m.role,text:m.kind==='quiz'?`[Quiz question] ${m.quiz.stem}\nOptions: ${m.quiz.options.join(' | ')}\n${m.picked!=null?`Student answered ${'ABCDE'[m.picked]}; correct ${'ABCDE'[m.quiz.answer]}.`:'Not answered yet.'}`:m.kind==='cards'?'[Made flashcards]':m.text}));
function tcSend(q){TC_STICK=true;const t=tcGet();t.msgs.push({role:'user',text:q});if(t.title==='New chat')t.title=q.slice(0,48);tcPut(t);tcRun('ask',q)}
function tcAction(a){const t=tcGet();const lastU=[...t.msgs].reverse().find(m=>m.role==='user');
  if(a==='plan'){const title=(t.title!=='New chat'?t.title:(lastU&&lastU.text)||'').slice(0,60);if(!title){toast('Chat about a topic first');return}
    const P=LS.get('planAdds',[]);P.unshift({id:'p'+Date.now().toString(36),title,at:Date.now(),done:false});LS.set('planAdds',P.slice(0,60));t.msgs.push({role:'assistant',kind:'plan',text:title});tcPut(t);tcRender();return}
  if(!t.msgs.length&&a!=='quiz'){toast('Ask a question first');return}
  const label={simpler:'Explain that more simply',example:'Give me an example',mnemonic:'Make a mnemonic',quiz:'Quiz me',cards:'Make flashcards from this'}[a];
  t.msgs.push({role:'user',text:label});tcPut(t);tcRun(a,a==='quiz'&&!lastU?'general pediatrics, weighted to neonatology and infectious disease':'')}
async function tcRun(action,q,retry){if(TC_BUSY)return;TC_BUSY=true;tcRender();const t=tcGet();
  const set=TC_SETS.find(s=>s.id===t.src);let ctx='',cites=null;
  if(set){const lastU=[...t.msgs].reverse().find(m=>m.role==='user'&&m.text.length>25);const P=retrieve(set,(q||'')+' '+(lastU?lastU.text:'')+' '+t.title);cites={};
    ctx=P.map(p=>{cites[p.n]={sec:p.sec,part:p.part,text:p.text.slice(0,600)};return `[S${p.n}] (section ${p.sec}, part ${p.part})\n${p.text}`}).join('\n\n')}
  const h=tcHist(t);if(h.length&&h.at(-1).role==='user')h.pop();
  const lastQ=[...t.msgs].reverse().filter(m=>m.role==='user'&&m.text&&m.text.length>12).slice(0,2).map(m=>m.text).join(' ');const nt=window.PNotes?PNotes.relevant((q||'')+' '+lastQ+' '+(t.title&&t.title!=='New chat'?t.title:'')):null;
  try{const r=await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({mode:'chat',action,question:q||(action==='ask'?'':''),history:h,context:ctx,source:set?set.name:'',notes:nt?nt.text:''},window.PSettings?PSettings.tutorCtx():{}))});
    const j=await r.json().catch(()=>({}));if(!r.ok||j.error){const er=new Error(j.error||'');er.code=j.code||(r.status===504?'timeout':'upstream');throw er}
    if(j.quiz)t.msgs.push({role:'assistant',kind:'quiz',quiz:j.quiz,picked:null});
    else if(j.cards){const id='tutor-cards';let s=null;try{s=await DB.get(id)}catch{}
      s=s||{id,name:'Tutor Chat flashcards',created:Date.now(),text:'',chunks:[],cards:[],quiz:[],notes:[],chat:[],color:'#ec4899',icon:'💬',status:'ready'};
      s.cards.push(...j.cards.map((c,k)=>Object.assign(c,{id:'tc-'+Date.now().toString(36)+'-'+k,src:-1})));await DB.put(s);t.msgs.push({role:'assistant',kind:'cards',cards:j.cards,setId:id})}
    else{const used={};if(cites)String(j.answer).replace(/\[S(\d+)\]/g,(x,n)=>{if(cites[n])used[n]=cites[n]});t.msgs.push({role:'assistant',text:j.answer,cites:Object.keys(used).length?used:null,srcName:set?set.name:'',nu:nt&&nt.used.length?nt.used:undefined})}
  }catch(e){t.msgs.push({role:'assistant',kind:'err',text:window.tutorFriendly?tutorFriendly(e):'The AI tutor didn\'t answer just now. Tap Retry in a moment.',retry:{action,q}})}
  TC_BUSY=false;tcPut(t);tcRender()}
let TC_WBF=null;
function tcWB(t){if(!window.PrismWB||!PrismWB.enabled())return;const hs=document.querySelectorAll('#tcmsgs .wb-host[data-wbmi]');const h=hs[hs.length-1];if(!h)return;const mi=+h.dataset.wbmi,m=t.msgs[mi];if(!m||m.kind!=='quiz'||m.picked==null)return;const z=m.quiz;
  PrismWB.mount(h,{key:'c:'+(t.id||'')+':'+mi+':'+m.picked+':'+z.stem.length,qid:'chat',stem:z.stem,options:z.options.map(o=>String(o).replace(/^[A-E][.)]\s*/,'')),answer:z.answer,picked:m.picked,explain:z.explain||[],takeaway:z.takeaway||'',source:z.source||'',topic:z.topic||''},{auto:TC_WBF===mi});TC_WBF=null}
document.addEventListener('wbmode',()=>{if(document.getElementById('tcmsgs'))tcRender()});
function tcPick(mi,k){const t=tcGet(),m=t.msgs[mi];if(!m||m.picked!=null)return;if(window.PrismWB&&PrismWB.enabled()){PrismWB.unlock();TC_WBF=mi}m.picked=k;const ok=k===m.quiz.answer;
  const st=LS.get('tutorQuiz',{c:0,w:0,by:{}});ok?st.c++:st.w++;const tp=m.quiz.topic||'General';st.by[tp]=st.by[tp]||{c:0,w:0};ok?st.by[tp].c++:st.by[tp].w++;LS.set('tutorQuiz',st);
  const D=LS.get('day',{}),tdd=new Date().toDateString(),DD=D.d===tdd?D:{d:tdd,n:0,c:0};DD.n++;if(ok)DD.c++;LS.set('day',DD);tcPut(t);tcRender()}
function tcCite(b){const t=tcGet(),i=[...document.querySelectorAll('#tcmsgs .tcm')].indexOf(b.closest('.tcm'));const m=t.msgs[i];const c=m&&m.cites&&m.cites[b.dataset.cite];if(!c)return;
  document.querySelector('.tcpop')?.remove();const p=document.createElement('div');p.className='tcpop';p.setAttribute('role','dialog');
  p.innerHTML=`<div class="tcqh">📄 ${esc(m.srcName||'Your material')} · section ${c.sec}, part ${c.part}</div><div class="tcpt">${esc(c.text)}${c.text.length>=600?'…':''}</div><button class="btn ghost" data-x>Close</button>`;document.body.appendChild(p);p.onclick=e=>{if(e.target.closest('[data-x]')||e.target===p)p.remove()}}
function tcStopAudio(){if(TC_AUDIO){TC_AUDIO.pause();TC_AUDIO=null}try{speechSynthesis.cancel()}catch{}document.querySelectorAll('.tcsay.on').forEach(b=>{b.classList.remove('on');b.textContent='🔊 Listen'})}
async function tcSay(i,btn){if(btn.classList.contains('on')){tcStopAudio();return}tcStopAudio();const m=tcGet().msgs[i];if(!m)return;const txt=plain(m.text).slice(0,1400);
  btn.classList.add('on');btn.textContent='⏳ Loading';
  const done=()=>{btn.classList.remove('on');btn.textContent='🔊 Listen'};
  try{const r=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:txt})});if(!r.ok)throw 0;
    const a=new Audio(URL.createObjectURL(await r.blob()));a.setAttribute('playsinline','');TC_AUDIO=a;a.onended=done;await a.play();btn.textContent='⏹ Stop'}
  catch{try{const u=new SpeechSynthesisUtterance(txt);const vs=speechSynthesis.getVoices().filter(v=>/^en/.test(v.lang));u.voice=vs.find(v=>/Samantha|Ava|Natural|Google US/i.test(v.name))||vs[0]||null;u.rate=1;u.onend=done;speechSynthesis.speak(u);btn.textContent='⏹ Stop'}catch{done();toast('Read-aloud is not available here')}}}
const TC_SIL=2800;
function tcMicStop(send){const m=TC_REC;if(!m)return;m.want=false;clearTimeout(m.tm);TC_REC=null;try{m.r.stop()}catch{}const b=$('#tc-mic'),st=$('#tc-mst');if(b){b.classList.remove('on');b.setAttribute('aria-pressed','false')}if(st)st.remove();
  if(send){const ta=$('#tc-q');const q=ta&&ta.value.trim();if(q){ta.value='';ta.style.height='auto';tcSend(q)}}}
function tcMicSetup(){const b=$('#tc-mic'),R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){b.title='Voice input needs Safari or Chrome';b.onclick=()=>toast('Voice input is not supported in this browser. On iPhone you can also tap the keyboard mic.');return}
  b.title='Tap to talk. Tap again to stop. Sends after a few seconds of silence.';
  b.onclick=()=>{if(TC_REC){tcMicStop(false);$('#tc-q').focus();return}
    const ta=$('#tc-q'),base=ta.value.trim(),m={want:true,fin:'',heard:false,tm:0,tries:0};TC_REC=m;b.classList.add('on');b.setAttribute('aria-pressed','true');
    const st=document.createElement('div');st.id='tc-mst';st.className='tcmst';st.setAttribute('role','status');st.innerHTML='<i></i>Listening… take your time. Tap 🎙️ to stop, or Send.';$('#tc-f').before(st);
    const arm=()=>{clearTimeout(m.tm);if(m.heard)m.tm=setTimeout(()=>{if(TC_REC===m)tcMicStop(true)},TC_SIL)};
    const show=s=>{ta.value=[base,s].filter(Boolean).join(' ');if(ta.oninput)ta.oninput()};
    const go=()=>{const r=new R();m.r=r;r.lang='en-US';r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
      r.onresult=e=>{if(TC_REC!==m)return;let fin='',im='';for(let k=0;k<e.results.length;k++){const x=e.results[k];(x.isFinal?(fin+=x[0].transcript):(im+=x[0].transcript))}
        const s=[m.fin,fin,im].map(t=>t.trim()).filter(Boolean).join(' ');m.cur=[m.fin,fin].map(t=>t.trim()).filter(Boolean).join(' ');if(s){m.heard=true;show(s)}arm()};
      r.onspeechstart=()=>{clearTimeout(m.tm)};
      r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){toast('Allow microphone access to talk to Prism');m.want=false;tcMicStop(false)}};
      r.onend=()=>{if(TC_REC!==m||!m.want)return;m.fin=(m.cur||m.fin||'').trim();m.cur=m.fin;if(++m.tries>40){tcMicStop(false);return}setTimeout(()=>{if(TC_REC===m&&m.want){try{go()}catch{tcMicStop(false)}}},120)};
      r.start()};
    try{go()}catch{tcMicStop(false)}}
  const ta=$('#tc-q');ta.addEventListener('keydown',e=>{if(TC_REC&&e.key!=='Enter')tcMicStop(false)});
  const f=$('#tc-f');f.addEventListener('submit',()=>{if(TC_REC)tcMicStop(false)},true)}
// Show "Added from Tutor Chat" topics inside Studio's study plan tab
if(typeof sPlan==='function'){const _sp=sPlan;sPlan=function(P,sets){const r=_sp(P,sets);Promise.resolve(r).then(()=>{const A=LS.get('planAdds',[]);if(!A.length||!P)return;
  P.insertAdjacentHTML('afterbegin',`<div class="card tcplan"><b>🗓️ Added from Tutor Chat</b>${A.map(a=>`<label class="tcpi"><input type="checkbox" data-pa="${a.id}" ${a.done?'checked':''}><span>${esc(a.title)}</span><small>${new Date(a.at).toLocaleDateString([], {month:'short',day:'numeric'})}</small><button class="tcx" data-pad="${a.id}" aria-label="Remove">✕</button></label>`).join('')}</div>`);
  P.querySelector('.tcplan').onclick=e=>{const c=e.target.closest('[data-pa]'),d=e.target.closest('[data-pad]');let L=LS.get('planAdds',[]);
    if(c){L.forEach(a=>{if(a.id===c.dataset.pa)a.done=c.checked});LS.set('planAdds',L)}if(d){e.preventDefault();LS.set('planAdds',L.filter(a=>a.id!==d.dataset.pad));d.closest('label').remove()}}});return r}}

// iPad/desktop: messages scroll on their own, composer pinned above the keyboard
function tcBottom(box){box=box||$('#tcmsgs');if(!box)return;const go=()=>{box.scrollTop=box.scrollHeight};go();requestAnimationFrame(go)}
function tcFit(){const m=document.querySelector('.v-chat .tcmain'),on=!!m&&matchMedia('(min-width:768px)').matches;document.body.classList.toggle('tcfit',on);
  if(!on){if(m)m.style.height='';return}const vv=window.visualViewport,bot=vv?vv.offsetTop+vv.height:innerHeight,top=m.getBoundingClientRect().top;
  const kb=vv?Math.max(0,innerHeight-vv.height-vv.offsetTop):0;if(document.body.classList.contains('tckb')!==(kb>80)){document.body.classList.toggle('tckb',kb>80);requestAnimationFrame(tcFit)}
  m.style.height=Math.max(280,Math.round(bot-Math.max(top,vv?vv.offsetTop:0)-8))+'px';const box=$('#tcmsgs');if(box&&TC_STICK)tcBottom(box)}
(function(){let f=0;const q=()=>{cancelAnimationFrame(f);f=requestAnimationFrame(tcFit)};addEventListener('resize',q);addEventListener('orientationchange',()=>setTimeout(tcFit,250));
  if(window.visualViewport){visualViewport.addEventListener('resize',q);visualViewport.addEventListener('scroll',q)}
  document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='tc-q')setTimeout(tcFit,300)})})();
