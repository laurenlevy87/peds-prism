/* Peds Prism · Whiteboard mode tutor. An original cartoon tutor ("Prism") reacts to the answer, roasts it out loud
   (uncensored by default; Bleep toggle), live-draws notes, an analogy and doodles in sync with a natural voice, then
   ends with a check question. Medicine comes only from the question's own explanation (server-validated). */
(()=>{
const LSK='prism.wb',lg=(k,d)=>{try{const v=localStorage.getItem(LSK+k);return v==null?d:v}catch{return d}},ls=(k,v)=>{try{localStorage.setItem(LSK+k,v)}catch{}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PROF=/\b(motherfuck\w*|fuck\w*|f\*ck\w*|shit\w*|bullshit\w*|goddamn\w*|damn\w*|dumbass|jackass|asshole\w*|ass|hell|bitch\w*|crap\w*|piss\w*|dick\w*|bastard\w*)\b/gi;
const mask=w=>w.length<=2?w[0]+'*':w[0]+'*'.repeat(w.length-2)+w[w.length-1];
const VOICES=[['asteria','Asteria · energetic'],['perseus','Perseus · confident'],['angus','Angus · Irish'],['luna','Luna · friendly']];
const W={
 enabled:()=>lg('Mode','wb')!=='classic',
 bleep:()=>lg('Bleep','0')==='1',
 voice:()=>{const v=lg('Voice','asteria');return VOICES.some(x=>x[0]===v)?v:'asteria'}
};
/* ---------- audio ---------- */
let AC=null,AN=null;
function ctx(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{AC=new C();AN=AC.createAnalyser();AN.fftSize=64;AN.connect(AC.destination)}catch{AC=null}}return AC}
W.unlock=()=>{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}const c=ctx();if(!c)return;try{if(c.state!=='running')c.resume();const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0)}catch{}};
const decode=(c,ab)=>new Promise((res,rej)=>{try{const p=c.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)}catch(e){rej(e)}});
const TTS=new Map();// voice|text -> Promise<AudioBuffer|null>
function tts(text,voice){const k=voice+'|'+text;if(TTS.has(k))return TTS.get(k);
 const p=fetch('/api/wbtts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,voice})})
  .then(r=>{if(!r.ok)throw new Error('tts '+r.status);W.lastTts=r.headers.get('X-TTS')||'';return r.arrayBuffer()})
  .then(ab=>{const c=ctx();if(!c)throw new Error('no audio');return decode(c,ab)}).catch(e=>{TTS.delete(k);W.ttsErr=String(e&&e.message||e);return null});
 TTS.set(k,p);while(TTS.size>24)TTS.delete(TTS.keys().next().value);return p}
// a beat's audio plan: [{text}|{bleep:true}] (only splits when Bleep is on)
function plan(say,bleep){if(!bleep)return[{text:say}];const out=[];let last=0;say.replace(PROF,(m,_,i)=>{const t=say.slice(last,i).trim();if(t)out.push({text:t});out.push({bleep:true});last=i+m.length;return m});const t=say.slice(last).trim();if(t)out.push({text:t});return out}
async function load(beat,voice,bleep){const segs=plan(beat.say,bleep);const bufs=await Promise.all(segs.map(s=>s.bleep?null:tts(s.text,voice)));
 if(segs.some((s,i)=>!s.bleep&&!bufs[i]))return null;return segs.map((s,i)=>s.bleep?{bleep:true,dur:.42}:{buf:bufs[i],dur:bufs[i].duration})}
/* ---------- art ---------- */
const C=(cx,cy,r)=>'M'+(cx-r)+','+cy+'a'+r+','+r+' 0 1,0 '+(2*r)+',0a'+r+','+r+' 0 1,0 '+(-2*r)+',0';
const P=(d,cl,extra)=>'<path pathLength="1" class="'+(cl||'')+'" d="'+d+'" '+(extra||'')+'/>';
const ICON={
 fridge:P('M30 8h40v84H30z')+P('M30 38h40')+P('M36 20v10M36 46v14'),
 stove:P('M20 40h60v52H20z')+P('M20 56h60')+P(C(36,32,7))+P(C(64,32,7))+P('M32 66h36v18H32z')+P('M34 24q2-8 6-12M62 24q2-8 6-12','wb-r'),
 factory:P('M12 90V50l20 12V50l20 12V50l20 12V24h14v66z')+P('M74 18q4-8 12-8','wb-mu')+P('M24 78h10M46 78h10'),
 warehouse:P('M12 90V40l38-22 38 22v50z')+P('M30 90V58h40v32')+P('M30 70h40M30 80h40'),
 lock:P('M28 48h44v42H28z')+P('M36 48V34a14 14 0 0 1 28 0v14')+P('M50 64v10'),
 key:P(C(30,50,14))+P('M44 50h44M78 50v12M88 50v10'),
 car:P('M10 66h80v-14l-14-4-10-16H34L22 48l-12 4z')+P(C(28,70,8))+P(C(72,70,8)),
 brake:P('M30 20h40v52H30z')+P('M30 34h40M30 48h40M30 62h40')+P('M50 72v18'),
 gas:P('M36 16h28v70H36z')+P('M36 30h28M36 44h28M36 58h28M36 72h28')+P('M50 86v6'),
 faucet:P('M20 40h44q12 0 12 12v10')+P('M40 40V28M30 28h20')+P('M76 70q-2 6 0 10q2-4 0-10','wb-b'),
 sponge:P('M18 40q32-16 64 0v36q-32 12-64 0z')+P(C(36,56,4))+P(C(60,52,5))+P(C(50,66,3)),
 bucket:P('M22 34h56l-8 56H30z')+P('M22 34q28-30 56 0','wb-mu'),
 filter:P('M14 20h72L58 54v30l-16 8V54z'),
 shield:P('M50 10l34 12v26q0 28-34 42Q16 76 16 48V22z')+P('M36 50l10 10 18-22','wb-g'),
 fire:P('M50 90q-30 0-28-28 2-20 18-34 0 16 10 20 2-14 12-28 18 22 16 42-2 28-28 28z','wb-r'),
 snowflake:P('M50 12v76M18 31l64 38M18 69l64-38','wb-b')+P('M42 18l8 8 8-8M42 82l8-8 8 8','wb-b'),
 clock:P(C(50,50,36))+P('M50 50V26M50 50l16 10'),
 battery:P('M14 34h64v32H14z')+P('M78 44h8v12')+P('M20 40h18v20H20z','wb-g'),
 door:P('M28 10h44v80H28z')+P(C(62,52,3)),
 trash:P('M26 26h48l-6 64H32z')+P('M20 26h60M40 26v-8h20v8')+P('M42 38v40M58 38v40'),
 bomb:P(C(46,58,28))+P('M64 34l10-10q6-6 12 0','wb-r'),
 sun:P(C(50,50,16),'wb-y')+P('M50 14v10M50 76v10M14 50h10M76 50h10M24 24l7 7M69 69l7 7M24 76l7-7M69 31l7-7','wb-y'),
 moon:P('M62 14a36 36 0 1 0 22 52A30 30 0 0 1 62 14z'),
 heart:P('M50 86L16 50q-14-20 4-32 18-10 30 10 12-20 30-10 18 12 4 32z','wb-r'),
 brain:P('M50 20q-26-6-32 16-10 6-6 20-2 18 18 22 10 10 20 0 10 10 20 0 20-4 18-22 4-14-6-20-6-22-32-16z')+P('M50 20v58M34 40q8 4 16 0M50 56q8 4 16 0'),
 box:P('M20 34l30-14 30 14v40L50 88 20 74z')+P('M20 34l30 14 30-14M50 48v40')
};
const DOODLE={
 clown:P(C(40,26,14))+P(C(40,28,4),'wb-r wb-fill')+P('M28 14q-8-8-14 0M52 14q8-8 14 0','wb-r')+P('M33 34q7 6 14 0')+P('M40 40v24M40 48l-14 8M40 48l14-6M40 64l-10 14M40 64l10 14'),
 facepalm:P(C(40,30,16))+P('M30 30h8M44 30h8')+P('M24 40q16-6 28 4l6 20','wb-mu')+P('M40 46v24'),
 sweat:P(C(40,34,18))+P('M32 30v2M48 30v2')+P('M32 44q8-4 16 0')+P('M62 14q-6 10 0 14q6-4 0-14','wb-b'),
 trophy:P('M30 14h40v18q0 20-20 22-20-2-20-22z','wb-y')+P('M30 20H20q0 14 12 16M70 20h10q0 14-12 16','wb-y')+P('M50 54v12M36 74h28v-8H36z','wb-y'),
 crown:P('M16 60l6-34 16 18 12-26 12 26 16-18 6 34z','wb-y'),
 brain:ICON.brain,
 skull:P('M50 14q-26 0-26 28 0 14 10 20v12h32V62q10-6 10-20 0-28-26-28z')+P(C(40,42,6))+P(C(60,42,6))+P('M44 68v6M50 68v6M56 68v6'),
 eyeroll:P(C(50,40,22))+P(C(42,36,6))+P(C(58,36,6))+P('M42 31v2M58 31v2','wb-fillk')+P('M42 52h16')
};
const MARK={ok:P('M6 20l10 10L34 6','wb-g'),no:P('M8 8l20 20M28 8L8 28','wb-r')};
/* mascot: original purple prism-gem buddy */
const MASCOT='<svg class="wbm" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="wbg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b7cff"/><stop offset="1" stop-color="#5b3fd6"/></linearGradient><linearGradient id="wbg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs>'
 +'<path d="M60 4l14 20H46z" fill="url(#wbg2)" stroke="#2e1f75" stroke-width="2.5" stroke-linejoin="round"/>'
 +'<rect x="16" y="22" width="88" height="86" rx="34" fill="url(#wbg1)" stroke="#2e1f75" stroke-width="3"/>'
 +'<ellipse cx="44" cy="36" rx="14" ry="6" fill="#fff" opacity=".22"/>'
 +'<g class="ck"><ellipse cx="32" cy="76" rx="7" ry="4" fill="#ff7ab6" opacity=".55"/><ellipse cx="88" cy="76" rx="7" ry="4" fill="#ff7ab6" opacity=".55"/></g>'
 +'<g class="eyes"><ellipse cx="44" cy="60" rx="11" ry="12" fill="#fff" stroke="#2e1f75" stroke-width="2"/><ellipse cx="76" cy="60" rx="11" ry="12" fill="#fff" stroke="#2e1f75" stroke-width="2"/><circle class="pu" cx="46" cy="62" r="5" fill="#1b1340"/><circle class="pu" cx="74" cy="62" r="5" fill="#1b1340"/></g>'
 +'<g class="lid lid-angry"><path d="M32 50l24 10v-14H32z" fill="url(#wbg1)"/><path d="M88 50l-24 10v-14h24z" fill="url(#wbg1)"/></g>'
 +'<g class="lid lid-smug"><path d="M32 48h24v12H32zM64 48h24v12H64z" fill="url(#wbg1)"/><path d="M33 60h22M65 60h22" stroke="#2e1f75" stroke-width="2.5" stroke-linecap="round"/></g>'
 +'<g class="lid lid-happy"><path d="M30 46h28v22H30zM62 46h28v22H62z" fill="url(#wbg1)"/><path d="M34 62q10-12 20 0M66 62q10-12 20 0" fill="none" stroke="#1b1340" stroke-width="3.5" stroke-linecap="round"/></g>'
 +'<g class="br" fill="none" stroke="#1b1340" stroke-width="4" stroke-linecap="round"><path class="b-n" d="M34 42q10-5 20 0M66 42q10-5 20 0"/><path class="b-a" d="M33 40l22 10M87 40l-22 10"/><path class="b-s" d="M34 44h20M66 38q10-6 20 2"/><path class="b-x" d="M34 36q10-8 20-2M66 34q10-6 20 2"/></g>'
 +'<g class="mo"><path class="mo-n" d="M50 86q10 6 20 0" fill="none" stroke="#1b1340" stroke-width="3.5" stroke-linecap="round"/><path class="mo-a" d="M48 90q12-10 24 0" fill="none" stroke="#1b1340" stroke-width="3.5" stroke-linecap="round"/><path class="mo-s" d="M50 88q12 4 22-6" fill="none" stroke="#1b1340" stroke-width="3.5" stroke-linecap="round"/><ellipse class="mo-o" cx="60" cy="88" rx="6" ry="8" fill="#1b1340"/><path class="mo-p" d="M46 84q14 16 28 0z" fill="#1b1340"/>'
 +'<g class="mo-talk"><ellipse class="mt" cx="60" cy="88" rx="9" ry="6" fill="#1b1340"/><ellipse cx="60" cy="91" rx="5" ry="2.4" fill="#ff7ab6"/></g></g>'
 +'<g class="vein"><path d="M92 26l6-6M96 30l8-2M90 22l2-8" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/></g>'
 +'<g class="palm"><path d="M30 52q-4-10 6-10h40q10 0 8 10l-4 14H34z" fill="#f6c7a1" stroke="#2e1f75" stroke-width="2"/><path d="M44 44v-8M56 44v-10M68 44v-8" stroke="#2e1f75" stroke-width="2" stroke-linecap="round"/></g>'
 +'<g class="spark"><path d="M100 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fbbf24"/></g>'
 +'</svg>';
/* ---------- panel ---------- */
let CUR=null;// the single live board (a new one replaces it in place)
const DONE=new Map();// key -> script, for static re-mounts
function shell(){const v=W.voice();return '<section class="wb" aria-label="AI Tutor whiteboard"><header class="wb-h"><span class="wb-t"><b>✦ AI Tutor</b> · Whiteboard mode</span><span class="wb-live" data-st="think"><i></i><span>Thinking…</span></span></header>'
 +'<div class="wb-board"><div class="wb-stage"><div class="wb-av" data-mood="neutral">'+MASCOT+'</div><div class="wb-wave" aria-hidden="true">'+'<i></i>'.repeat(9)+'</div></div>'
 +'<div class="wb-head" hidden></div><div class="wb-items"></div><div class="wb-check" hidden></div></div>'
 +'<div class="wb-cap" aria-live="polite"><span class="wb-capt">Prism is reading your answer…</span></div><details class="wb-tr" hidden><summary>Transcript</summary><p></p></details>'
 +'<div class="wb-ctl"><button class="wb-btn" data-wb="stop" type="button">■ Stop</button><button class="wb-btn" data-wb="replay" type="button" hidden>↻ Replay</button>'
 +'<button class="wb-btn wb-bl" data-wb="bleep" type="button" aria-pressed="'+W.bleep()+'">'+(W.bleep()?'🔇 Bleep on':'🤬 Bleep off')+'</button>'
 +'<label class="wb-vo"><span>Voice</span><select data-wb="voice">'+VOICES.map(x=>'<option value="'+x[0]+'"'+(x[0]===v?' selected':'')+'>'+x[1]+'</option>').join('')+'</select></label>'
 +'<button class="wb-btn" data-wb="again" type="button" title="Write a new roast for this answer">🎲 New roast</button></div>'
 +'<p class="wb-fine">Roast mode: it insults the answer, never you. Medical facts come only from this question\'s explanation and source; verify with the source. <span class="wb-why"></span></p></section>'}
function setMood(b,m){const a=b.el.querySelector('.wb-av');if(a)a.dataset.mood=m||'neutral'}
function status(b,st,txt){const l=b.el.querySelector('.wb-live');if(!l)return;l.dataset.st=st;l.querySelector('span').textContent=txt}
function capText(say,bleep){return say.replace(PROF,m=>bleep?mask(m):m)}
function setCap(b,say,frac){const words=capText(say,W.bleep()).split(/\s+/);const n=Math.round(frac*words.length);const c=b.el.querySelector('.wb-capt');if(!c)return;
 const key=say+'|'+n+'|'+W.bleep();if(c.dataset.k===key)return;c.dataset.k=key;
 c.innerHTML=words.map((w,i)=>'<span class="'+(i<n-1?'w-s':i===n-1?'w-c':'w-u')+'">'+esc(w)+'</span>').join(' ')}
function itemHTML(d){
 if(!d)return '';
 if(d.t==='note')return '<div class="wbi wb-note '+d.mark+'">'+(d.mark!=='none'?'<svg class="wb-mk" viewBox="0 0 40 36">'+MARK[d.mark]+'</svg>':'<span class="wb-dot">•</span>')+'<span class="wb-tx">'+esc(d.text)+'</span></div>';
 if(d.t==='analogy'){const side=(s,good)=>'<div class="wb-an '+(good?'good':'bad')+'"><svg viewBox="0 0 100 100">'+(ICON[s.icon]||ICON.box)+'<g class="wb-ov">'+(good?P('M22 52l18 18 40-44','wb-g wb-thick'):P('M18 18l64 64M82 18L18 82','wb-r wb-thick'))+'</g></svg><span class="wb-tx">'+esc(s.label)+'</span></div>';
  return '<div class="wbi wb-anr">'+side(d.a,d.good==='a')+'<span class="wb-vs">vs</span>'+side(d.b,d.good==='b')+'</div>'}
 if(d.t==='doodle')return '<div class="wbi wb-dood"><svg viewBox="0 0 100 90">'+(DOODLE[d.kind]||DOODLE.clown)+'</svg>'+(d.text?'<span class="wb-tx">'+esc(d.text)+(d.kind==='clown'?' 🤡':d.kind==='eyeroll'?' 🙄':'')+'</span>':'')+'</div>';
 if(d.t==='shout')return '<div class="wbi wb-shout"><span class="wb-tx">'+esc(capText(d.text,W.bleep()))+'</span></div>';
 return ''}
function animate(el,dur){// sequence stroke paths, then text reveal, across ~dur seconds
 const paths=[...el.querySelectorAll('path')],tx=[...el.querySelectorAll('.wb-tx')],ov=[...el.querySelectorAll('.wb-ov path')];
 const base=paths.filter(p=>!ov.includes(p));const n=base.length+tx.length+ov.length||1,step=Math.max(.12,Math.min(.6,dur/n));let t=0;
 base.forEach(p=>{p.style.setProperty('--d',step+'s');p.style.setProperty('--w',t+'s');t+=step*.8});
 tx.forEach(x=>{const d=Math.min(1.6,.05*x.textContent.length+.25);x.style.setProperty('--d',d+'s');x.style.setProperty('--w',t+'s');t+=d*.8});
 ov.forEach(p=>{p.style.setProperty('--d','.35s');p.style.setProperty('--w',t+'s');t+=.3});
 el.classList.add('go')}
function addItem(b,d,dur){if(!d)return;const box=b.el.querySelector('.wb-items');box.insertAdjacentHTML('beforeend',itemHTML(d));const el=box.lastElementChild;if(el){animate(el,dur||1.5);if(b.static)el.classList.add('now')}}
function showHead(b,h){const e=b.el.querySelector('.wb-head');e.hidden=false;e.innerHTML='<span class="wb-tx">'+esc(h)+'</span><svg viewBox="0 0 200 12" preserveAspectRatio="none">'+P('M2 8q50-8 100-2t96-2','wb-u')+'</svg>';animate(e,1);if(b.static)e.classList.add('now')}
function showCheck(b,c){const e=b.el.querySelector('.wb-check');e.hidden=false;e.innerHTML='<b>✏️ Check yourself</b><p>'+esc(c.q)+'</p><button class="wb-btn" data-wb="ans" type="button">Show answer</button><p class="wb-ans" hidden>'+esc(c.a)+'</p>'}
/* playback of one beat; resolves when done or stopped */
function playBeat(b,beat,segs){return new Promise(res=>{
 const c=ctx();let total=segs?segs.reduce((s,x)=>s+x.dur,0):Math.max(2.2,beat.say.length*.065);const t0=performance.now();let stopped=false,srcs=[],utter=null;
 b.stopNow=()=>{stopped=true;srcs.forEach(s=>{try{s.stop()}catch{}});try{if(utter)speechSynthesis.cancel()}catch{}};
 if(segs&&c){try{if(c.state!=='running')c.resume()}catch{}let at=c.currentTime+.05;for(const s of segs){if(s.bleep){const o=c.createOscillator(),g=c.createGain();o.frequency.value=1000;g.gain.value=.18;o.connect(g);g.connect(AN);o.start(at);o.stop(at+s.dur-.04);srcs.push(o)}else{const n=c.createBufferSource();n.buffer=s.buf;n.connect(AN);n.start(at);srcs.push(n)}at+=s.dur}
  b.audio='webaudio'}
 else if('speechSynthesis' in window&&!b.noDevice){try{const say0=W.bleep()?beat.say.replace(PROF,'beep'):beat.say;utter=new SpeechSynthesisUtterance(window.PrismSpeak?PrismSpeak(say0):say0);utter.rate=1.12;const vs=speechSynthesis.getVoices().filter(v=>/^en/.test(v.lang));utter.voice=vs.find(v=>/Samantha|Ava|Natural|Google US/i.test(v.name))||vs[0]||null;utter.onend=()=>{total=Math.min(total,(performance.now()-t0)/1000)};speechSynthesis.speak(utter);b.audio='device'}catch{b.audio='captions'}}
 else b.audio='captions';
 status(b,'talk','Talking');
 const tick=()=>{if(stopped||!b.el.isConnected){if(!b.el.isConnected&&CUR===b)W.stop();return res(false)}
  const el=(performance.now()-t0)/1000,fr=Math.min(1,el/total);setCap(b,beat.say,fr);
  // mouth + waveform from the real signal when available
  let lvl=0;if(AN&&b.audio==='webaudio'){const a=new Uint8Array(AN.frequencyBinCount);AN.getByteFrequencyData(a);lvl=a.slice(1,12).reduce((s,x)=>s+x,0)/(11*255)}else lvl=.35+.3*Math.sin(el*14);
  b.el.style.setProperty('--lvl',Math.max(0,Math.min(1,lvl*1.6)).toFixed(2));
  const bars=b.el.querySelectorAll('.wb-wave i');bars.forEach((x,i)=>x.style.transform='scaleY('+(.15+Math.min(1,lvl*1.8)*(.5+.5*Math.sin(el*9+i*1.3))).toFixed(2)+')');
  if(el>=total+.15)return res(true);requestAnimationFrame(tick)};requestAnimationFrame(tick)})}
async function run(b){
 const s=b.script;b.running=true;b.el.classList.add('playing');b.el.classList.remove('ended');
 b.el.querySelector('[data-wb=stop]').hidden=false;b.el.querySelector('[data-wb=replay]').hidden=true;
 b.el.querySelector('.wb-items').innerHTML='';b.el.querySelector('.wb-check').hidden=true;b.el.querySelector('.wb-tr').hidden=true;b.el.querySelector('.wb-head').hidden=true;
 const voice=W.voice(),bleep=W.bleep();const beats=s.beats.concat([{say:'Check question: '+s.check.q,mood:'neutral',draw:null,check:true}]);
 const loads=beats.map(x=>b.noVoice?Promise.resolve(null):load(x,voice,bleep));// all fetched in parallel, played in order
 showHead(b,s.heading);const run0=b.runId=(b.runId||0)+1;
 for(let i=0;i<beats.length;i++){if(b.runId!==run0||!b.running)return;
  status(b,'think',i?'Talking':'Warming up…');
  let segs=await loads[i];if(b.runId!==run0||!b.running)return;
  if(!segs&&!b.noVoice&&!b.warned){b.warned=true;const w=b.el.querySelector('.wb-why');if(w)w.textContent='Natural voice unavailable right now'+(W.ttsErr&&/503/.test(W.ttsErr)?' (free daily voice allowance used up)':'')+', so this one uses your device voice.'}
  const beat=beats[i];setMood(b,beat.mood);
  const dur=segs?segs.reduce((a,x)=>a+x.dur,0):Math.max(2.2,beat.say.length*.065);
  if(beat.check)showCheck(b,s.check);else addItem(b,beat.draw,Math.min(2.4,dur*.75));
  const ok=await playBeat(b,beat,segs);if(!ok)return}
 finish(b)}
function finish(b){b.running=false;b.el.classList.remove('playing');b.el.classList.add('ended');status(b,'done','Done');setMood(b,b.verdict==='right'?'smug':'angry');
 const c=b.el.querySelector('.wb-capt');if(c){c.dataset.k='';c.textContent='✏️ Your turn: '+b.script.check.q}
 tr(b)
 b.el.querySelector('[data-wb=stop]').hidden=true;b.el.querySelector('[data-wb=replay]').hidden=false;b.el.style.setProperty('--lvl',0);b.el.querySelectorAll('.wb-wave i').forEach(x=>x.style.transform='')}
function tr(b){const d=b.el.querySelector('.wb-tr');if(!d||!b.script)return;d.hidden=false;d.querySelector('p').textContent=capText(b.script.beats.map(x=>x.say).join(' '),W.bleep())}
function renderStatic(b){b.static=true;const s=b.script;b.el.querySelector('.wb-items').innerHTML='';showHead(b,s.heading);s.beats.forEach(x=>addItem(b,x.draw,0));showCheck(b,s.check);b.static=false;finish(b)}
/* per-device history of what Prism already said, so the server never repeats an opener, closer or shout */
const recentGet=()=>{try{const a=JSON.parse(localStorage.getItem('prism.wbRecent')||'[]');return Array.isArray(a)?a.slice(-30):[]}catch{return[]}};
function recentAdd(s){try{const a=recentGet();const bs=s.beats||[];const add=[bs[0]&&bs[0].say,bs.length>3&&bs[bs.length-1].say].concat(bs.filter(x=>x.draw&&x.draw.t==='shout').map(x=>x.draw.text)).filter(Boolean);localStorage.setItem('prism.wbRecent',JSON.stringify(a.concat(add).slice(-30)))}catch{}}
async function fetchScript(b,fresh){status(b,'think','Thinking…');setMood(b,'shocked');b.el.querySelector('.wb-capt').textContent=b.verdict==='right'?'Hm. Let me check that…':'Wait. You picked WHAT?';
 try{const r=await fetch('/api/whiteboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({},b.p,{fresh:!!fresh,recent:recentGet()}))});const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.script)throw new Error(j.error||('Error '+r.status));return j.script}
 catch(e){return {err:String(e&&e.message||e)}}}
async function start(b,fresh,still){const s=await fetchScript(b,fresh);if(CUR!==b)return;
 if(s.err){setMood(b,'facepalm');status(b,'err','Offline');b.el.querySelector('.wb-capt').textContent=(navigator.onLine===false?'You are offline, so I can\'t draw this one.':s.err)+' The written explanation is below.';
  const st=b.el.querySelector('[data-wb=stop]');st.hidden=true;const rp=b.el.querySelector('[data-wb=replay]');rp.hidden=false;rp.textContent='↻ Try again';rp.dataset.retry='1';return}
 b.script=s;DONE.set(b.key,s);recentAdd(s);if(s.template){const y=b.el.querySelector('.wb-why');if(y)y.textContent='Today\'s free AI allowance is used up, so this is a quick board built from the question\'s own explanation.'}if(still)renderStatic(b);else run(b)}
W.stop=()=>{if(!CUR)return;CUR.running=false;CUR.runId++;if(CUR.stopNow)CUR.stopNow();try{speechSynthesis.cancel()}catch{}};
/* mount(host, payload, {auto}) — payload: {key, qid, stem, options[], answer, picked, explain[], takeaway, source} */
W.mount=(host,p,o)=>{if(!host)return;o=o||{};
 if(CUR&&CUR.el.isConnected&&CUR.key===p.key&&host.contains(CUR.el))return;
 W.stop();if(CUR&&CUR.el.isConnected)CUR.el.remove();
 host.innerHTML=shell();const b={el:host.querySelector('.wb'),p,key:p.key,verdict:p.picked===p.answer?'right':'wrong'};CUR=b;
 b.el.addEventListener('click',e=>onBtn(e,b));b.el.addEventListener('change',e=>{if(e.target.dataset.wb==='voice'){ls('Voice',e.target.value);if(b.script){W.stop();run(b)}}});
 const done=DONE.get(p.key);if(done&&o.auto===false){b.script=done;renderStatic(b);return b}
 if(done){b.script=done;run(b);return b}
 start(b,false,o.auto===false);return b};
function onBtn(e,b){const t=e.target.closest('[data-wb]');if(!t)return;const a=t.dataset.wb;
 if(a==='stop'){W.stop();if(b.script)renderStatic(b);}
 else if(a==='replay'){W.unlock();if(t.dataset.retry){delete t.dataset.retry;t.textContent='↻ Replay';t.hidden=true;b.el.querySelector('[data-wb=stop]').hidden=false;start(b,true)}else if(b.script){W.stop();b.running=false;run(b)}}
 else if(a==='again'){W.unlock();W.stop();b.script=null;start(b,true)}
 else if(a==='bleep'){const on=!W.bleep();ls('Bleep',on?'1':'0');t.setAttribute('aria-pressed',on);t.textContent=on?'🔇 Bleep on':'🤬 Bleep off';
  b.el.querySelectorAll('.wb-shout .wb-tx').forEach((x,i)=>{const sh=b.script&&b.script.beats.filter(y=>y.draw&&y.draw.t==='shout')[i];if(sh)x.textContent=capText(sh.draw.text,on)});
  if(b.running){W.stop();run(b)}else tr(b)}
 else if(a==='ans'){const p=b.el.querySelector('.wb-ans');p.hidden=false;t.hidden=true}}
/* Classic / Whiteboard switch, usable anywhere */
W.switchHTML=()=>{const on=W.enabled();return '<span class="wb-seg" role="group" aria-label="Tutor style"><button type="button" data-wbmode="classic" aria-pressed="'+!on+'">Classic</button><button type="button" data-wbmode="wb" aria-pressed="'+on+'">🧑‍🏫 Whiteboard</button></span>'};
document.addEventListener('click',e=>{const t=e.target.closest('[data-wbmode]');if(!t)return;e.preventDefault();e.stopPropagation();const m=t.dataset.wbmode;ls('Mode',m);
 document.querySelectorAll('[data-wbmode]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.wbmode===m));if(m==='classic'){W.stop();document.querySelectorAll('.wb-host').forEach(h=>h.innerHTML='')}else W.unlock();
 document.dispatchEvent(new CustomEvent('wbmode',{detail:m}))},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)W.stop()});
W.esc=esc;window.PrismWB=W;
})();
