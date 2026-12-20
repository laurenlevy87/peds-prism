/* Illustrated figure engine (lazy). Original SVG art, drawn in code. Views, state toggle, step-through, labelled structures with leader lines. */
(function(){
if(window.PrismArt)return;
const PA=window.PrismArt={};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const tx=s=>String(s==null?'':s).replace(/<(?![a-zA-Z\/!])/g,'&lt;');
/* oxygen saturation -> colour (blue low, purple mid, red high). Red/blue are used for oxygenation only inside figures. */
const STOPS=[[35,[56,104,214]],[60,[134,92,196]],[80,[222,66,62]]];
PA.map=null;
PA.sat=function(s){if(PA.map)s=PA.map(s);s=Math.max(STOPS[0][0],Math.min(STOPS[2][0],s));let i=s<=STOPS[1][0]?0:1;const a=STOPS[i],b=STOPS[i+1],t=(s-a[0])/(b[0]-a[0]);return 'rgb('+a[1].map((v,k)=>Math.round(v+(b[1][k]-v)*t)).join(',')+')'};
/* a vessel: outline + coloured tube + animated flow dots. o:{id,d,s,w,gone,rev,flow,dash} */
const endDir=d=>{const n=(d.match(/-?\d+\.?\d*/g)||[]).map(Number);if(n.length<4)return null;const x=n[n.length-2],y=n[n.length-1];let px=n[n.length-4],py=n[n.length-3];if(/C/.test(d.split('L').pop())&&n.length>=6){px=n[n.length-4];py=n[n.length-3]}const dx=x-px,dy=y-py,l=Math.hypot(dx,dy)||1;return [x,y,dx/l,dy/l]};
PA.vs=o=>{const w=o.w||12,col=o.gone?'var(--mu)':(o.col||PA.sat(o.s));let ah='';if(o.arrow&&!o.gone){const e=endDir(o.d);if(e){const L=w*1.7,H=w*1.25,bx=e[0]-e[2]*L,by=e[1]-e[3]*L;ah=`<path class="vh" d="M${e[0]+e[2]*w*.6} ${e[1]+e[3]*w*.6} L${bx-e[3]*H} ${by+e[2]*H} L${bx+e[3]*H} ${by-e[2]*H} Z" fill="${col}"/>`}}
  return `<g class="vs${o.gone?' gone':''}" data-v="${o.id}"><path d="${o.d}" class="vo" stroke-width="${w+4}"/><path d="${o.d}" class="vc" stroke="${col}" stroke-width="${w}"${o.gone?' stroke-dasharray="5 6"':''}/>${!o.gone&&o.flow!==false?`<path d="${o.d}" class="vf${o.rev?' rev':''}" stroke-width="${Math.max(2.4,w*.26)}"/>`:''}${ah}</g>`};
/* a chamber / organ fill. */
PA.ch=(id,d,s,extra)=>`<path data-v="${id}" class="chm" d="${d}" fill="${PA.sat(s)}" ${extra||''}/>`;
PA.pill=(x,y,t,o)=>{o=o||{};const w=t.length*8.2+12;return `<g class="pill" transform="translate(${x},${y})"><rect x="${-w/2}" y="-12" width="${w}" height="22" rx="11"/><text y="4" text-anchor="middle">${esc(t)}</text></g>`};
PA.num=(x,y,n)=>`<g class="snum" transform="translate(${x},${y})"><circle r="15"/><text y="5" text-anchor="middle">${n}</text></g>`;
function labelSvg(p,i,fs){const lines=String(p.n).split('\n'),w=Math.max(...lines.map(l=>l.length))*fs*.53+8,h=lines.length*(fs+3),a=p.a||(p.x<300?'start':'end');
  const x0=a==='start'?p.x:p.x-w,ex=a==='start'?p.x+w+2:p.x-w-2,ey=p.y-fs*.35+(lines.length>1?-0:0);
  const my=p.y-fs*.38+(lines.length-1)*(fs+3)/2;
  return `<g class="al" data-p="${i}" tabindex="0" role="button" aria-label="${esc(String(p.n).replace(/\n/g,' '))}"><line x1="${ex}" y1="${my}" x2="${p.tx}" y2="${p.ty}" class="ll"/><circle cx="${p.tx}" cy="${p.ty}" r="4.5" class="ld"/><rect x="${x0-4}" y="${p.y-fs-4}" width="${w+8}" height="${Math.max(h,fs)+12}" rx="8" class="lh"/><text x="${p.x}" y="${p.y}" text-anchor="${a}" font-size="${fs}" class="lt">${lines.map((l,k)=>`<tspan x="${p.x}" dy="${k?fs+3:0}">${esc(l)}</tspan>`).join('')}</text></g>`}
/* numbered pin for raster figures: target dot, leader line, numbered badge. p:{px,py,bx,by} in image units; R = badge radius. */
function pinSvg(p,i,R){const n=i+1,nm=esc(String(p.n).replace(/\n/g,' '));
  return `<g class="al pin" data-p="${i}" tabindex="0" role="button" aria-label="${n}. ${nm}"><line x1="${p.bx}" y1="${p.by}" x2="${p.px}" y2="${p.py}" class="ll"/><circle cx="${p.px}" cy="${p.py}" r="${R*.2}" class="ld"/><circle cx="${p.bx}" cy="${p.by}" r="${R+14}" class="lh"/><circle cx="${p.bx}" cy="${p.by}" r="${R}" class="pb"/><text x="${p.bx}" y="${p.by+R*.36}" text-anchor="middle" font-size="${Math.round(R*1.05)}" class="pt">${n}</text></g>`}
/* badge layout for pin lists: pins carry px,py (target) in image units; returns them with bx,by in a left or right column */
PA.layoutPins=function(A,W,H,R,gap){R=R||44;gap=gap||R*2.55;['L','R'].forEach(sd=>{const g=A.filter(p=>(p.px<W/2)===(sd==='L')).sort((a,b)=>a.py-b.py);let last=-999;
  g.forEach(p=>{p.by=Math.max(p.py,last+gap,R+10);last=p.by});
  for(let i=g.length-1,lim=H-R-10;i>=0;i--){if(g[i].by>lim)g[i].by=lim;lim=g[i].by-gap}
  g.forEach(p=>{p.bx=sd==='L'?R+14:W-R-14})});return A};
/* build a figure whose art is raster base + SVG overlay from a JSON manifest (see figpipeline/README.md). build(manifest)->spec */
PA.manifestFig=function(id,url,build){let M=null;const f=box=>{box.innerHTML='<p class="muted f2load" role="status">Loading illustration…</p>';
  (M?Promise.resolve(M):fetch(url).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>(M=j))).then(m=>{if(!box.isConnected)return;PA.fig(build(m));FIG[id](box)}).catch(()=>{box.innerHTML='<p class="muted">Could not load this figure. Check your connection, then <button class="mini" data-f2retry>try again</button>.</p>';const b=box.querySelector('[data-f2retry]');if(b)b.onclick=()=>f(box)})};f._art=1;FIG[id]=f};
PA.pct=(m,img,pt)=>[Math.round(pt[0]*m.images[img].w)/100,Math.round(pt[1]*m.images[img].h)/100];
const NOTE={path:['🧬','Why it happens'],disc:['🔎','What discriminates'],next:['➡️','Next best step'],pit:['⚠️','Classic pitfall']};
let uid=0;
/* spec: {id,ico,name,sum,views:[{id,label,look,vb,fs,draw(st),parts:[],states:[],steps:[],legend:html}],pearls,chk,src,review,notes} */
PA.fig=function(spec){const f=box=>render(spec,box);f._art=1;FIG[spec.id]=f};
function render(spec,box){const id='ar'+(++uid);let vi=0,userTap=false,st={state:null,step:-1,sel:-1};
  const V=()=>spec.views[vi];
  const ch=spec.chk;let order=ch?ch.o.map((_,i)=>i):[];
  box.innerHTML=`<div class="f2 art" id="${id}"><h3>${tx(spec.name)}</h3><p class="f2sum art-sum">${tx(spec.sum)}</p>
  ${spec.views.length>1?`<div class="art-tabs" role="tablist" aria-label="Views">${spec.views.map((v,i)=>`<button type="button" role="tab" class="art-tab" data-vi="${i}">${tx(v.label)}</button>`).join('')}</div>`:''}
  <div class="art-badge" id="${id}b"></div><p class="art-look" id="${id}l"></p><div class="art-states" id="${id}s" role="group"></div>
  <div class="art-mo-row"><button type="button" class="mini art-mo" aria-pressed="false"></button></div><div class="art-stage" id="${id}g"></div><div class="art-legend" id="${id}k"></div><div class="art-info" id="${id}i"></div>
  <div class="art-steps" id="${id}t"></div>
  <div class="reveal f2rev art-rev" id="${id}r" aria-live="polite"></div>
  <details class="art-list" id="${id}d"><summary>All structures as a list</summary><div class="art-chips" id="${id}c"></div></details>
  ${(spec.notes||[]).length?`<section class="f2notes"><h4>Tap to dig deeper</h4><div class="f2chips" role="group">${spec.notes.map((n,i)=>`<button type="button" class="f2chip" data-n="${i}" aria-pressed="false"><span>${NOTE[n[0]][0]}</span>${tx(n[1]||NOTE[n[0]][1])}</button>`).join('')}</div><div class="reveal f2rev art-nrev" aria-live="polite"><b>Why it matters</b><p class="muted">Tap any chip above.</p></div></section>`:''}
  <div class="f2cols">${spec.pearls?`<section class="f2pearls"><h4>Board pearls</h4><ul>${spec.pearls.map(p=>`<li>${tx(p)}</li>`).join('')}</ul></section>`:''}
  ${ch?`<section class="f2check"><h4>Check yourself</h4><p><b>${tx(ch.q)}</b></p><div class="f2opts" role="group">${order.map(oi=>`<button type="button" class="f2opt" data-a="${oi}">${tx(ch.o[oi])}</button>`).join('')}</div><div class="f2ans" aria-live="polite"></div></section>`:''}</div>
  <p class="art-rv muted"><b>Clinician review:</b> ${tx(spec.review||'Original illustration; values are typical teaching figures and vary by source. Confirm against a current text.')}</p>
  <p class="f2src muted"><b>Sources:</b> ${(spec.src||[]).map(x=>x[1]?`<a href="${x[1]}" target="_blank" rel="noopener">${tx(x[0])}</a>`:tx(x[0])).join(' · ')}. <i>Educational summary in my own words; confirm against the current source before acting.</i></p></div>`;
  const root=box.querySelector('#'+id),$=s=>root.querySelector(s);
  const parts=()=>(V().parts||[]).filter(p=>!p.show||p.show(st));
  function revealPart(){const p=parts()[st.sel],r=$('#'+id+'r');r.classList.remove('pop');void r.offsetWidth;r.classList.add('pop');
    if(!p){r.innerHTML=`<b>Tap any label</b><p class="muted">${tx(V().hint||'Each label explains what the structure does, why it matters, and what it becomes or how it goes wrong.')}</p>`;return}
    const t=typeof p.t==='function'?p.t(st):p.t,aft=typeof p.after==='function'?p.after(st):p.after;
    r.innerHTML=`<b>${V().pin?`<span class="cn">${st.sel+1}</span>`:''}${tx(String(p.n).replace(/\n/g,' '))}</b><p>${tx(t)}</p>${aft?`<p class="art-after"><b>After birth:</b> ${tx(aft)}</p>`:''}${p.rv?'<p class="art-flag">Clinician review pending for this value.</p>':''}`;
    if(userTap&&V().pin){const b=r.getBoundingClientRect();if(b.bottom>innerHeight||b.top<0)r.scrollIntoView({block:'nearest',behavior:'smooth'})}}
  function paint(){const v=V(),fs=v.fs||19;
    root.querySelectorAll('.art-tab').forEach((b,i)=>{b.classList.toggle('on',i===vi);b.setAttribute('aria-selected',i===vi)});
    $('#'+id+'b').innerHTML=v.badge?v.badge(st):'';
    $('#'+id+'l').innerHTML=`<b>What you're looking at.</b> ${tx(typeof v.look==='function'?v.look(st):v.look||'')}`;
    const sts=v.states;$('#'+id+'s').innerHTML=sts?sts.map(s=>`<button type="button" class="art-st${st.state===s.id?' on':''}" data-s="${s.id}" aria-pressed="${st.state===s.id}">${tx(s.label)}</button>`).join('')+`<p class="art-sd muted">${tx((sts.find(s=>s.id===st.state)||{}).desc||'')}</p>`:'';
    const P=parts();
    const ph=v.img,g=$('#'+id+'g'),rv=$('#'+id+'r'),dl=$('#'+id+'d');g.classList.toggle('photo',!!ph);root.classList.toggle('pinview',!!v.pin);
    if(v.pin){g.after(rv);dl.open=true}else{dl.before(rv)}
    $('#'+id+'d summary').textContent=v.pin?'Key: tap a number or a name':'All structures as a list';
    g.innerHTML=`<svg viewBox="${v.vb}" class="artsvg${ph?' photo':''}" role="group" aria-label="${esc(v.alt||v.label)}. ${v.pin?'Numbered pins':'Labels'} are buttons."><defs>${v.defs||''}</defs>${ph?`<rect width="${ph.w}" height="${ph.h}" fill="#fff"/><image href="${ph.src}" width="${ph.w}" height="${ph.h}" decoding="async"/>`:''}${v.draw(st)}<g class="alabels">${P.map((p,i)=>v.pin?pinSvg(p,i,Math.round(ph.w*.041)):labelSvg(p,i,fs)).join('')}</g></svg>`;
    $('#'+id+'k').innerHTML=typeof v.legend==='function'?v.legend(st):(v.legend||'');
    $('#'+id+'c').innerHTML=P.map((p,i)=>`<button type="button" class="mini art-chip" data-p="${i}">${v.pin?`<b class="cn">${i+1}</b>`:''}${tx(String(p.n).replace(/\n/g,' '))}</button>`).join('');
    $('#'+id+'i').innerHTML=v.info?v.info(st):'';
    paintSteps();mark();revealPart()}
  function mark(){const svg=$('.artsvg');if(!svg)return;svg.querySelectorAll('.al').forEach(g=>g.classList.toggle('on',+g.dataset.p===st.sel));
    root.querySelectorAll('.art-chip').forEach(g=>g.classList.toggle('on',+g.dataset.p===st.sel));
    const v_=V();let S=v_.steps;if(typeof S==='function')S=(v_.stepIf&&!v_.stepIf(st))?null:v_._S;const cur=S&&S[st.step];const hl=cur?cur.hl:null;svg.classList.toggle('stepping',!!hl);
    svg.querySelectorAll('[data-v]').forEach(e=>e.classList.toggle('hl',!!hl&&hl.includes(e.dataset.v)));
    svg.querySelectorAll('.stepbadge').forEach(e=>e.remove());
    if(cur&&cur.b){svg.insertAdjacentHTML('beforeend',`<g class="stepbadge">${PA.num(cur.b[0],cur.b[1],st.step+1)}</g>`)}}
  function paintSteps(){const v=V(),S=(typeof v.steps==='function'?v.steps(st):v.steps),el=$('#'+id+'t');if(!S||!S.length||(v.stepIf&&!v.stepIf(st))){el.innerHTML=v.nosteps?`<p class="muted art-nosteps">${tx(v.nosteps(st))}</p>`:'';return}
    v._S=S;const i=st.step;
    el.innerHTML=`<h4 class="f2vt">Follow the blood, step by step</h4><div class="f2ticks" role="group" aria-label="Steps">${S.map((x,k)=>`<button type="button" class="f2tick ${k===i?'on':k<i?'done':''}" data-i="${k}" ${k===i?'aria-current="step"':''}>${k+1}</button>`).join('')}</div>
    <div class="f2step" role="region" aria-live="polite">${i<0?`<small>Press Start or tap a number</small><h4>Where does the blood go?</h4><div>The highlighted path shows one step at a time. Colors show oxygen saturation.</div>`:`<small>Step ${i+1} of ${S.length}</small><h4>${tx(S[i].t)}</h4><div>${tx(S[i].d)}</div>`}</div>
    <div class="row f2nav"><button type="button" class="mini" data-d="-1" ${i>0?'':'disabled'}>← Previous</button><button type="button" class="mini" data-d="1" ${i<S.length-1?'':'disabled'}>${i<0?'Start':'Next'} →</button>${i>=0?'<button type="button" class="mini" data-d="x">Show all</button>':''}</div>`}
  root.addEventListener('click',e=>{const t=e.target;
    if(t.closest('.art-mo')){setMo(root.classList.contains('mo-off'));return}
    const tab=t.closest('.art-tab');if(tab){vi=+tab.dataset.vi;st.sel=-1;st.step=-1;const v=V();st.state=v.states?v.states[0].id:null;paint();return}
    const sb=t.closest('.art-st');if(sb){st.state=sb.dataset.s;paint();return}
    const al=t.closest('.al,.art-chip');if(al){st.sel=+al.dataset.p;userTap=true;mark();revealPart();userTap=false;return}
    const tk=t.closest('.f2tick');if(tk){st.step=+tk.dataset.i;paintSteps();mark();return}
    const dn=t.closest('[data-d]');if(dn&&dn.closest('.art-steps')){const S=V()._S;if(dn.dataset.d==='x')st.step=-1;else st.step=Math.max(0,Math.min(S.length-1,st.step+ +dn.dataset.d));paintSteps();mark();return}
    const ft=t.closest('.f2chip');if(ft&&ft.dataset.n!==undefined){const n=spec.notes[+ft.dataset.n];root.querySelectorAll('.f2chip').forEach(c=>{c.classList.toggle('on',c===ft);c.setAttribute('aria-pressed',c===ft)});const nr=$('.art-nrev');nr.classList.remove('pop');void nr.offsetWidth;nr.classList.add('pop');nr.innerHTML=`<b>${NOTE[n[0]][0]} ${tx(n[1]||NOTE[n[0]][1])}</b><div>${tx(n[2])}</div>`;return}
    const op=t.closest('.f2check .f2opt');if(op&&ch){const a=+op.dataset.a,ok=a===ch.a;root.querySelectorAll('.f2check .f2opt').forEach(x=>{x.disabled=true;if(+x.dataset.a===ch.a)x.classList.add('right');else if(x===op)x.classList.add('wrong')});$('.f2ans').innerHTML=`<div class="verdict ${ok?'ok':'warn'}"><b>${ok?'✓ Correct.':'Not quite.'}</b> ${tx(ch.w)}</div>`}});
  root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('al')){e.preventDefault();st.sel=+e.target.dataset.p;mark();revealPart()}});
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setMo(on){root.classList.toggle('mo-off',!on);const b=$('.art-mo');b.textContent=on?'⏸ Pause motion':'▶ Play motion';b.setAttribute('aria-pressed',String(!on));b.setAttribute('aria-label',on?'Pause the animation':'Play the animation')}
  setMo(!reduce);
  const v0=spec.views[0];st.state=v0.states?v0.states[0].id:null;paint()}
PA.ready=1;
document.dispatchEvent(new Event('prismart'))})();
