// ---------- Feedback survey: optional, anonymous, no payments ----------
const FB={
 who:['PGY-1','PGY-2','PGY-3','Fellow','Practicing pediatrician','Other'],
 exam:['Initial certifying exam','MOC / MOCA-Peds','Other'],
 uses:['UWorld-style qbank','PREP / ABP','Pediatric Board Review','Case Files / books','Anki / flashcards','Videos / podcasts','Nothing yet','Other'],
 pay:['Nothing','About $10-15 per month','About $79-99 per year','One-time $99-149 board-year pass','Other'],
 feats:['Board-style question bank','MOC / MOCA-Peds questions','Full-length timed mock exams','Study schedule builder','Study tips and strategy','AI tutor chat','Flashcards with spaced repetition','Interactive figures and diagrams','Guideline updates','Study-hours and progress tracking','Video lessons','Works offline','Other']};
const fbE=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fbPick=(name,type,list,other)=>`<div class="fbopts">${list.map((o,i)=>`<label class="fbo"><input type="${type}" name="${name}" value="${fbE(o)}"><span>${fbE(o)}</span></label>`).join('')}</div>${other?`<input class="fbtx fbother" name="${name}Other" maxlength="120" placeholder="Other: tell us more (optional)" autocomplete="off" hidden>`:''}`;
function fbLink(){if(LS.get('surveyHide',false))return '';return `<div class="fblink"><button class="lnk" data-go="feedback">Help shape Peds Prism: 2-minute anonymous survey</button><button class="fbx" data-fbx aria-label="Dismiss the survey link" title="Dismiss">×</button></div>`}
function fbCard(){return ''}
window.fbLink=fbLink;document.addEventListener('click',e=>{const x=e.target.closest('[data-fbx]');if(x){LS.set('surveyHide',true);const w=x.closest('.fblink');if(w)w.remove()}});
function feedback(){V.className='v-feedback';
 const done=LS.get('feedbackDone',0);
 if(done){V.innerHTML=`<section class="fbthanks"><div class="fbbig">💜</div><h2>Thank you!</h2><p>Your answers were saved. They help decide what to build next.</p><div class="row" style="justify-content:center"><button class="btn" data-go="home">Back to Home</button><button class="btn ghost" id="fbmore">Send another response</button></div></section>`;
  V.querySelector('#fbmore').onclick=()=>{LS.set('feedbackDone',0);go('feedback')};return}
 V.innerHTML=`<form class="fbform" id="fbform" novalidate>
  <section class="fbintro"><h2>Quick survey</h2><p>Everything is optional. Skip any question and send whatever you like.</p>
   <ul><li><b>Survey only.</b> Nothing is sold, no payment is collected, and no price shown here is a commitment.</li><li><b>Anonymous.</b> No account needed. We do not store your name.</li></ul></section>
  <div class="fbwarn" role="note"><b>Please do not enter patient information or any personal health information</b> in this form.</div>
  <section class="card fbq"><h3>Who are you?</h3>${fbPick('who','radio',FB.who)}</section>
  <section class="card fbq"><h3>Which exam are you preparing for?</h3>${fbPick('exam','radio',FB.exam)}</section>
  <section class="card fbq"><h3>What do you use for board prep now?</h3><p class="fbhint">Pick all that apply.</p>${fbPick('uses','checkbox',FB.uses,1)}</section>
  <section class="card fbq"><h3>What would you pay for a tool like this?</h3><p class="fbhint">Just a gut check. This is not an offer, and you will not be charged for anything.</p>${fbPick('pay','radio',FB.pay,1)}</section>
  <section class="card fbq"><h3>Which features matter most to you?</h3><p class="fbhint">Pick all that apply.</p>${fbPick('feats','checkbox',FB.feats,1)}</section>
  <section class="card fbq"><h3>What is missing?</h3><textarea class="fbtx" name="missing" rows="5" maxlength="1500" placeholder="Anything that would make this more useful for your prep…"></textarea><div class="fbcount"><span id="fbc">0</span>/1500</div></section>
  <section class="card fbq"><h3>Email <em>optional</em></h3><p class="fbhint">Only if you are happy for us to follow up with you. Leave it blank to stay anonymous.</p><input class="fbtx" type="email" name="email" maxlength="254" autocomplete="email" inputmode="email" placeholder="you@example.com"></section>
  <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="fbhp">
  <div class="fberr" id="fberr" role="alert" hidden></div>
  <div class="fbsend"><button class="btn" id="fbgo" type="submit">Send feedback</button><span class="muted">Survey only. No payment, no patient information.</span></div>
 </form>`;
 const f=V.querySelector('#fbform');
 f.addEventListener('change',e=>{const i=e.target;if(!i.name)return;const oth=f.querySelector(`[name="${i.name}Other"]`);if(oth){const on=[...f.querySelectorAll(`[name="${i.name}"]`)].some(x=>x.checked&&x.value==='Other');oth.hidden=!on;if(on&&e.target.value==='Other')oth.focus()}});
 f.missing.addEventListener('input',()=>{V.querySelector('#fbc').textContent=f.missing.value.length});
 f.addEventListener('submit',async e=>{e.preventDefault();const er=V.querySelector('#fberr'),btn=V.querySelector('#fbgo');er.hidden=true;
  const one=n=>(f.querySelector(`[name="${n}"]:checked`)||{}).value||'',many=n=>[...f.querySelectorAll(`[name="${n}"]:checked`)].map(x=>x.value);
  const body={who:one('who'),exam:one('exam'),uses:many('uses'),usesOther:f.usesOther.hidden?'':f.usesOther.value,pay:one('pay'),payOther:f.payOther.hidden?'':f.payOther.value,feats:many('feats'),featsOther:f.featsOther.hidden?'':f.featsOther.value,missing:f.missing.value,email:f.email.value,website:f.website.value};
  btn.disabled=true;btn.textContent='Sending…';
  try{const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(j.error||'Could not send. Please try again.');
   LS.set('feedbackDone',Date.now());go('feedback')}
  catch(x){er.textContent=x.message||'Could not send. Check your connection and try again.';er.hidden=false;er.scrollIntoView({block:'center',behavior:'smooth'});btn.disabled=false;btn.textContent='Send feedback'}});
}
