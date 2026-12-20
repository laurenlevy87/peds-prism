/* Peds Prism study log. Sessions from other question banks (UWorld, AAP PREP, PBR, AMBOSS, BoardVitals, Rosh, MedStudy, other),
   combined with Prism practice and Study Hours. Storage: prism.extlog = {v:1,rows:[...],alias:{}}  (synced with the account; merged per row).
   Row: {id,b:bank,d:'YYYY-MM-DD',n:questions,c:correct,m:minutes,g:abpDomainId,t:topic,cf:'s|u|g',src:'m|csv',u:updatedMs,x:1 if deleted}  */
(function(){
const K='prism.extlog',DAY=864e5;
const BANKS=[['uworld','UWorld'],['prep','AAP PREP'],['pbr','PBR'],['amboss','AMBOSS'],['bv','BoardVitals'],['rosh','Rosh'],['medstudy','MedStudy'],['other','Other']];
const BN=Object.fromEntries(BANKS);
const DOMS=[['prev','Preventive / well-child',12],['id','Infectious diseases',7],['mbh','Mental & behavioral health',6],['eent','Eye, ear, nose, throat',6],['adol','Adolescent care',5],['cards','Cardiology',5],['pulm','Pulmonology',5],['gi','Gastroenterology',5],['neo','Fetal & neonatal',4],['emerg','Emergency & critical care',4],['ortho','Orthopedics & sports med',4],['neuro','Neurology',4],['derm','Dermatology',4],['psy','Psychosocial',3],['abuse','Child abuse & neglect',3],['heme','Heme-onc',3],['allergy','Allergy & immunology',3],['endo','Endocrinology',3],['neph','Nephrology, fluids, lytes',3],['gu','Genitourinary',3],['gen','Genetics & metabolic',2],['rheum','Rheumatology',2],['ethics','Ethics',2],['qi','Safety, QI & research',2]];
const DM=Object.fromEntries(DOMS.map(d=>[d[0],d]));
const CF={g:'Guessing',u:'Unsure',s:'Sure'};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c,12)};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fd=s=>{const d=pd(s);return MON[d.getMonth()]+' '+d.getDate()};
const fdy=s=>fd(s)+', '+s.slice(0,4);
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const pc=(c,n)=>n?Math.round(100*c/n):null;
const pct=(c,n)=>n?Math.round(100*c/n)+'%':'–';
const hrs=m=>{const h=m/60;return(Math.round(h*10)/10).toString().replace(/\.0$/,'')+'h'};
const rid=()=>'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- storage ---------- */
function read(){try{const o=JSON.parse(localStorage.getItem(K)||'null');if(o&&Array.isArray(o.rows))return{v:1,rows:o.rows,alias:o.alias||{}}}catch(e){}return{v:1,rows:[],alias:{}}}
function write(o){const cut=Date.now()-90*DAY;o.rows=o.rows.filter(r=>!r.x||r.u>cut);localStorage.setItem(K,JSON.stringify(o));try{window.dispatchEvent(new Event('prism:extlog'))}catch(e){}}
const live=()=>read().rows.filter(r=>!r.x);
function clean(r){const n=Math.round(+r.n),c=Math.round(+r.c);return{id:r.id||rid(),b:BN[r.b]?r.b:'other',d:r.d,n,c,m:Math.max(0,Math.round(+r.m||0)),g:DM[r.g]?r.g:'',t:String(r.t||'').trim().slice(0,120),cf:CF[r.cf]?r.cf:'',src:r.src==='csv'?'csv':r.src==='levy'?'levy':'m',ug:r.src==='levy'&&r.ug?1:0,u:Date.now()}}
function check(r){const e=[];if(!/^\d{4}-\d\d-\d\d$/.test(r.d||'')||isNaN(pd(r.d))||ymd(pd(r.d))!==r.d)e.push('Date is missing or not valid');else{const t=pd(r.d).getTime();if(t>Date.now()+DAY)e.push('Date is in the future');else if(r.d<'2015-01-01')e.push('Date is before 2015')}
  if(!Number.isFinite(+r.n)||+r.n<1||+r.n>2000)e.push('Questions must be 1 to 2000');
  if(!Number.isFinite(+r.c)||+r.c<0)e.push('Correct is missing');else if(+r.c>+r.n)e.push('Correct is more than questions');
  if(+r.m<0||+r.m>1440)e.push('Minutes must be 0 to 1440');return e}
function upsert(rows){const o=read(),by=new Map(o.rows.map((r,i)=>[r.id,i]));rows.forEach(r=>{if(by.has(r.id))o.rows[by.get(r.id)]=r;else{by.set(r.id,o.rows.length);o.rows.push(r)}});write(o)}
function remove(id){const o=read(),r=o.rows.find(x=>x.id===id);if(r){r.x=1;r.u=Date.now();write(o)}}
function restore(row){const o=read(),r=o.rows.find(x=>x.id===row.id);if(r){delete r.x;r.u=Date.now();write(o)}}
/* merge two devices: union by id, newest change wins, deleted rows stay deleted until a newer edit */
const newerObj=(a,b)=>{try{const x=JSON.parse(a||'null'),y=JSON.parse(b||'null');if(!x||!Array.isArray(x.rows))return b;if(!y||!Array.isArray(y.rows))return a;
  const m=new Map();x.rows.concat(y.rows).forEach(r=>{if(!r||!r.id)return;const p=m.get(r.id);if(!p||(+r.u||0)>(+p.u||0))m.set(r.id,r)});
  const al=Object.assign({},x.alias||{});Object.entries(y.alias||{}).forEach(([k,v])=>{if(!al[k]||(+v[1]||0)>(+al[k][1]||0))al[k]=v});
  return JSON.stringify({v:1,rows:[...m.values()].slice(0,5000),alias:al})}catch(e){return a}};
window.PrismMerge=Object.assign(window.PrismMerge||{},{[K]:newerObj});

/* ---------- topic → ABP domain (keywords; your own assignments win) ---------- */
const KW=[['abuse',/abuse|neglect|maltreat|traffick|nonaccidental/],['neo',/neonat|newborn|fetal|prematur|nicu|perinatal|preterm/],['rheum',/rheum|arthritis|lupus|kawasaki|vasculit|\bjia\b|henoch/],['allergy',/allerg|immunolog|immunodef|urticaria/],['heme',/hemat|oncolog|anemia|leukemi|lymphoma|sickle|coagul|bleeding|transfus|cancer|tumor/],['gen',/genet|dysmorph|metabolic|chromosom|inborn|syndrome/],['endo',/endocrin|diabet|thyroid|adrenal|pituitar|obesity/],['neph',/nephro|renal|kidney|electrolyte|fluids?\b|hyponat|acid.?base|hematuria|proteinuria/],['gu',/genitourin|urolog|\bgu\b|urinary|\buti\b|testic|hypospadias|circumcis|vesicoureter/],['cards',/cardi|heart|murmur|arrhythm|syncope/],['pulm',/pulmon|respirat|asthma|croup|bronch|cystic fibrosis|\blung/],['gi',/gastro|\bgi\b|hepat|liver|diarrhea|constipation|reflux|abdominal|digestive/],['neuro',/neuro|seizure|epilep|headache|cerebral|hydroceph|stroke/],['derm',/derm|skin|rash|eczema|acne|hemangioma|\bburn/],['ortho',/ortho|sports|fracture|musculoskel|scolio|\blimp|\bhip\b/],['eent',/\beye|ophthal|\bear\b|\bent\b|otitis|\bnose|throat|hearing|sinus|tonsil|pharyng|vision/],['mbh',/mental|behavio|psychiat|adhd|autism|depress|anxiety|eating disorder|substance/],['adol',/adolesc|puberty|contracep|gynecol|menstru|pregnan/],['id',/infect|bacteri|viral|fung|parasit|\bhiv\b|\bsti\b|\bstd\b|tubercul|osteomyel|mening|sepsis|antibiotic/],['emerg',/emerg|critical|resusc|trauma|shock|toxicol|poison|ingestion|\bicu\b/],['psy',/psychosocial|foster|adoption|divorce|bereave|grief|bullying|social/],['ethics',/ethic|legal|consent|confidential/],['qi',/safety|quality|\bqi\b|research|biostat|statistic|evidence|\bebm\b/],['prev',/preventive|well.?child|anticipatory|screening|immuniz|vaccin|nutrition|growth|development|milestone|feeding|breastfe|injury prevention|health maintenance|general pediatric|sleep/]];
function guess(t){t=String(t||'').toLowerCase().trim();if(!t)return'';for(const d of DOMS)if(t===d[1].toLowerCase()||t===d[0])return d[0];for(const[id,re]of KW)if(re.test(t))return id;return''}
function domOf(r,alias){if(r.g)return r.g;const k=String(r.t||'').toLowerCase().trim();if(k&&alias[k]&&DM[alias[k][0]])return alias[k][0];return guess(r.t)}

/* ---------- data: external + in-app + Study Hours ---------- */
let APP=null;
const qlog=()=>{try{return JSON.parse(localStorage.getItem('prism.qlog')||'[]')||[]}catch(e){return[]}};
const timer=()=>window.PrismHours?PrismHours.sessions():[];
function ext(){const o=read(),all=o.rows.filter(r=>!r.x),al=o.alias,byDom={},byBank={};let n=0,c=0,m=0,un=0,gn=0;
  const lvd=new Set(all.filter(r=>r.src==='levy'&&r.b==='medstudy').map(r=>r.d)),isOv=r=>r.b==='medstudy'&&r.src!=='levy'&&lvd.has(r.d);
  const rows=all.filter(r=>!isOv(r)),over=all.filter(isOv);
  rows.forEach(r=>{n+=r.n;c+=r.c;m+=r.m;if(!r.ug)gn+=r.n;const g=r.ug?'':domOf(r,al);if(g){const z=byDom[g]||(byDom[g]={n:0,c:0});z.n+=r.n;z.c+=r.c}else un+=r.n;
    const b=byBank[r.b]||(byBank[r.b]={e:0,n:0,c:0,m:0,last:''});b.e++;b.n+=r.n;b.c+=r.c;b.gn=(b.gn||0)+(r.ug?0:r.n);b.m+=r.m;if(r.d>b.last)b.last=r.d});
  return{rows,over,alias:al,byDom,byBank,n,c,m,un,gn}}
function appTotals(){const L=qlog();let c=0,sec=0,last=0;L.forEach(x=>{c+=x[1]?1:0;sec+=+x[3]||0;if(+x[4]>last)last=+x[4]});return{n:L.length,c,m:sec/60,last:last?ymd(new Date(last)):''}}
function combined(X){const A=APP||{};return DOMS.map(([id,nm,w])=>{const a=A[id]||{n:0,c:0},e=X.byDom[id]||{n:0,c:0},n=a.n+e.n,c=a.c+e.c;
  return{id,name:nm,w,n,c,an:a.n,ac:a.c,en:e.n,ec:e.c,acc:n?c/n:null,gap:n?(1-c/n)*w:0}})}
function weakList(X,min){return combined(X||ext()).filter(r=>r.n>=(min||5)).sort((a,b)=>b.gap-a.gap).slice(0,5)}
function weeks(X,n){const m0=monday(new Date()),out=[];const L=qlog(),T=timer();
  for(let i=n-1;i>=0;i--){const s=new Date(m0);s.setDate(s.getDate()-7*i);const e=new Date(s);e.setDate(e.getDate()+7);const a=ymd(s),b=ymd(e),ta=s.getTime(),tb=e.getTime();
    const w={start:a,en:0,ec:0,em:0,mn:0,mc:0,mg:0,mm:0,an:0,ac:0,am:0,tm:0};
    X.rows.forEach(r=>{if(r.d>=a&&r.d<b){if(r.b==='medstudy'){w.mn+=r.n;w.mc+=r.c;w.mg+=r.ug?0:r.n;w.mm+=r.m}else{w.en+=r.n;w.ec+=r.c;w.em+=r.m}}});
    L.forEach(x=>{const t=+x[4];if(t>=ta&&t<tb){w.an++;w.ac+=x[1]?1:0;w.am+=(+x[3]||0)/60}});
    T.forEach(x=>{if(x.date>=a&&x.date<b)w.tm+=x.min});out.push(w)}return out}
function days(X,n){const m=new Map(),get=d=>m.get(d)||(m.set(d,{d,ext:[],an:0,ac:0,am:0,tm:0}),m.get(d));
  const cut=ymd(new Date(Date.now()-n*DAY));X.rows.forEach(r=>{if(r.d>=cut)get(r.d).ext.push(r)});
  qlog().forEach(x=>{const d=ymd(new Date(+x[4]));if(d>=cut){const g=get(d);g.an++;g.ac+=x[1]?1:0;g.am+=(+x[3]||0)/60}});
  timer().forEach(x=>{if(x.date>=cut)get(x.date).tm+=x.min});return[...m.values()].sort((a,b)=>b.d.localeCompare(a.d))}
function calib(X){const o={g:{n:0,c:0},u:{n:0,c:0},s:{n:0,c:0}};X.rows.forEach(r=>{if(r.cf){o[r.cf].n+=r.n;o[r.cf].c+=r.c}});
  const ext=JSON.parse(JSON.stringify(o));qlog().forEach(x=>{const k=x[2];if(o[k]){o[k].n++;o[k].c+=x[1]?1:0}});return{all:o,ext}}

/* ---------- csv ---------- */
function parseCSV(t){t=String(t||'').replace(/^\uFEFF/,'');const first=t.split(/\r?\n/,1)[0]||'';
  const cand=[',',';','\t'].map(d=>[d,first.split(d).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const out=[];let row=[],cur='',q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}
    else if(ch==='"'&&cur==='')q=true;
    else if(ch===cand){row.push(cur);cur=''}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(cur);cur='';if(row.some(x=>x.trim()!==''))out.push(row);row=[]}
    else cur+=ch}
  row.push(cur);if(row.some(x=>x.trim()!==''))out.push(row);return out}
const csvCell=v=>{let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const FIELDS=[['date','Date'],['bank','Bank (optional)'],['n','Questions'],['c','Correct'],['pct','Percent correct'],['m','Time'],['topic','Topic or category'],['dom','ABP domain (optional)']];
const HDR={date:/^(date|day|completed|taken|session date|test date)\b|\bdate\b/i,bank:/^(bank|source|resource|qbank|platform)\b/i,
  n:/(total|attempted|answered|questions?|#\s*q|num)/i,c:/^(?!.*(incorrect|wrong|percent|%))(.*(correct|right).*)$/i,pct:/(%|percent|score|accuracy)/i,
  m:/(minutes?|mins?|time|duration|hours?|seconds?)/i,topic:/(topic|categor|subject|system|content|area|section|discipline)/i,dom:/^(abp|domain)/i};
function autoMap(h){const map={},used=new Set();
  ['date','bank','dom','c','pct','n','m','topic'].forEach(f=>{for(let i=0;i<h.length;i++){if(used.has(i))continue;if(f==='n'&&/correct|right|%|percent|score|time|min/i.test(h[i]))continue;if(f==='m'&&/question/i.test(h[i]))continue;if(HDR[f].test(h[i])){map[f]=i;used.add(i);break}}});return map}
function unitOf(name){return/hour/i.test(name||'')?'h':/second|\bsec\b/i.test(name||'')?'s':'min'}
function parseDate(s,order){s=String(s||'').trim();if(!s)return'';let m;
  if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
  if(m=s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/))return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
  if(m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})/)){let a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;let mo=a,d=b;
    if(order==='dmy'||(order==='auto'&&a>12&&b<=12)){mo=b;d=a}return y+'-'+pad(mo)+'-'+pad(d)}
  const dt=new Date(s+' 12:00');if(!isNaN(dt)&&/[a-z]{3}/i.test(s))return ymd(dt);return''}
function parseMin(v,unit){v=String(v||'').trim();if(!v)return 0;let m;
  if(m=v.match(/^(\d+):(\d{2})(?::(\d{2}))?$/))return m[3]!==undefined?(+m[1])*60+(+m[2])+(+m[3])/60:(+m[1])*60+(+m[2]);
  const f=parseFloat(v.replace(/,/g,''));if(!isFinite(f))return NaN;const lc=v.toLowerCase();
  if(/\bh(ou)?rs?\b|\bhours?\b/.test(lc)||(unit==='h'&&!/min/.test(lc)))return f*60;if(/\bsec/.test(lc)||(unit==='s'&&!/min/.test(lc)))return f/60;return f}
const num=v=>{const s=String(v==null?'':v).replace(/[,%\s]/g,'');return s===''?NaN:Number(s)};
function bankOf(s,def){const t=String(s||'').toLowerCase().replace(/[^a-z]/g,'');if(!t)return def;if(/uworld/.test(t))return'uworld';if(/prep|aap/.test(t))return'prep';if(/pbr|pediatricboardreview|boardreview/.test(t))return'pbr';if(/amboss/.test(t))return'amboss';if(/boardvitals/.test(t))return'bv';if(/rosh/.test(t))return'rosh';if(/medstudy/.test(t))return'medstudy';return'other'}
function domFromText(s){const t=String(s||'').trim().toLowerCase();if(!t)return'';for(const d of DOMS)if(t===d[0]||t===d[1].toLowerCase())return d[0];return guess(t)}
const TPL={uworld:['Date','Subject','Questions','Correct','Time (minutes)'],prep:['Date','Content Area','Questions Answered','Questions Correct','Minutes'],pbr:['Date','Section','Total Questions','Number Correct','Minutes'],
  amboss:['Date','Category','Questions Answered','Percent Correct','Time (min)'],bv:['Date','Topic','Total','Correct','Time (min)'],rosh:['Date','Subject','Questions','Correct','Minutes'],medstudy:['Date','Topic','Questions','Correct','Minutes'],other:['Date','Bank','Topic','Questions','Correct','Minutes','ABP domain']};
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/csv'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function exportCSV(){const X=ext();const L=['Date,Bank,Questions,Correct,Percent,Minutes,ABP domain,Topic,Confidence,Source,Entered by'];
  X.rows.slice().sort((a,b)=>a.d.localeCompare(b.d)).forEach(r=>{const g=domOf(r,X.alias);L.push([r.d,BN[r.b],r.n,r.c,pct(r.c,r.n).replace('%',''),r.m||'',g?DM[g][1]:'',r.t,r.cf?CF[r.cf]:'',BN[r.b]+' (self-reported)',r.src==='csv'?'CSV import':'Manual entry'].map(csvCell).join(','))});
  download('peds-prism-study-log-'+today()+'.csv',L.join('\r\n')+'\r\n')}

/* ---------- UI state ---------- */
const ui={tab:'overview',fb:'all',sort:'weight',imp:null,bank:'uworld',pre:null};
let root=null,toastT=null;
function toast(t){if(typeof window.toast==='function')window.toast(t)}
const TABS=[['overview','Overview'],['entries','Entries'],['domains','Domains'],['banks','Banks'],['import','Import & export']];

/* ---------- views ---------- */
function bar(p,cls){return`<span class="sl-bar ${cls||''}" role="img" aria-label="${p==null?'no data':p+'% correct'}"><i style="width:${p==null?0:p}%"></i></span>`}
function tag(kind){return kind==='levy'?'<span class="sl-tag lv">From Levy app</span>':kind==='ov'?'<span class="sl-tag ov">Replaced by Levy app import</span>':kind==='app'?'<span class="sl-tag app">In-app · graded</span>':kind==='csv'?'<span class="sl-tag">Self-reported · CSV</span>':kind==='timer'?'<span class="sl-tag tm">Timer log</span>':'<span class="sl-tag">Self-reported</span>'}
function head(){return`<div class="card sl-top"><div class="sl-act"><button class="btn" data-sl="add">＋ Log a session</button><button class="btn ghost" data-sl="addms">＋ MedStudy</button><button class="btn ghost" data-sl="tab" data-v="import">Import CSV</button></div>
  <p class="muted sl-fn">Entries from other banks are self-reported. Peds Prism does not verify them, and never shows or copies another bank's questions.</p></div>
  <div class="sl-tabs" role="tablist" aria-label="Study log sections">${TABS.map(t=>`<button type="button" class="chip${ui.tab===t[0]?' on':''}" role="tab" aria-selected="${ui.tab===t[0]}" data-sl="tab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`}
function vOverview(X){
  const W=weeks(X,8),cur=W[W.length-1],A=appTotals(),max=Math.max(2,...W.map(w=>(w.em+w.mm+w.am+w.tm)/60)),ms=X.byBank.medstudy;
  const tiles=`<div class="sl-tiles"><div><b>${cur.en+cur.mn+cur.an}</b><span>questions this week</span></div><div><b>${hrs(cur.em+cur.mm+cur.am+cur.tm)}</b><span>study time this week</span></div><div><b>${X.gn?pct(X.c,X.gn):'–'}</b><span>other-bank accuracy</span></div><div><b>${A.n?pct(A.c,A.n):'–'}</b><span>Prism accuracy</span></div>${ms?`<div class="sl-ms"><b>${ms.gn?pct(ms.c,ms.gn):'–'}</b><span>MedStudy · ${ms.n} questions${ms.gn<ms.n?` (${ms.n-ms.gn} ungraded)`:''}</span></div>`:''}</div>`;
  const chart=`<div class="sl-chart" role="group" aria-label="Study hours per week, last 8 weeks">${W.map(w=>{const tot=(w.em+w.mm+w.am+w.tm)/60;const hh=v=>(100*v/60/max).toFixed(1)+'%';
    return`<div class="sl-col" role="img" aria-label="Week of ${fd(w.start)}: MedStudy ${hrs(w.mm)}, other banks ${hrs(w.em)}, Prism practice ${hrs(w.am)}, Study Hours timer ${hrs(w.tm)}"><span class="sl-v">${tot?hrs(tot*60):''}</span><div class="sl-stack"><i class="tm" style="height:${hh(w.tm)}"></i><i class="app" style="height:${hh(w.am)}"></i><i class="ext" style="height:${hh(w.em)}"></i><i class="ms" style="height:${hh(w.mm)}"></i></div><span class="sl-l">${fd(w.start)}</span></div>`}).join('')}</div>
   <div class="sl-leg"><span><i class="ms"></i>MedStudy</span><span><i class="ext"></i>Other banks</span><span><i class="app"></i>Prism practice</span><span><i class="tm"></i>Study Hours timer</span></div>`;
  const tbl=`<details class="sl-det"><summary>Show the numbers</summary><div class="sl-tw"><table class="sl-t"><thead><tr><th>Week of</th><th>MedStudy Q</th><th>Other-bank Q</th><th>Other-bank time</th><th>Prism Q</th><th>Prism time</th><th>Timer</th></tr></thead><tbody>${W.slice().reverse().map(w=>`<tr><td>${fd(w.start)}</td><td>${w.mn}${w.mg?' · '+pct(w.mc,w.mg):''}</td><td>${w.en}${w.en?' · '+pct(w.ec,w.en):''}</td><td>${w.em?hrs(w.em):'–'}</td><td>${w.an}${w.an?' · '+pct(w.ac,w.an):''}</td><td>${w.am?hrs(w.am):'–'}</td><td>${w.tm?hrs(w.tm):'–'}</td></tr>`).join('')}</tbody></table></div></details>`;
  const D=days(X,14).slice(0,10);
  const feed=D.length?D.map(d=>{const parts=[];const gb={};d.ext.forEach(r=>{const x=gb[r.b]||(gb[r.b]={n:0,c:0,m:0,g:0,lv:0});x.lv=x.lv||r.src==='levy';x.g+=r.ug?0:r.n;x.n+=r.n;x.c+=r.c;x.m+=r.m});
    Object.entries(gb).forEach(([b,x])=>parts.push(`<li><b>${E(BN[b])}</b> ${x.n} Q · ${x.g?pct(x.c,x.g):'ungraded'}${x.m?' · '+hrs(x.m):''} ${tag(x.lv?'levy':'m')}</li>`));
    if(d.an)parts.push(`<li><b>Peds Prism</b> ${d.an} Q · ${pct(d.ac,d.an)}${d.am>=1?' · '+hrs(d.am):''} ${tag('app')}</li>`);
    if(d.tm)parts.push(`<li><b>Study Hours</b> ${hrs(d.tm)} logged ${tag('timer')}</li>`);
    return`<div class="sl-day"><div class="sl-dd">${d.d===today()?'Today':fd(d.d)}</div><ul>${parts.join('')}</ul></div>`}).join(''):'<div class="muted">Nothing logged in the last two weeks. Add a session from another bank, or answer questions here.</div>';
  const W5=weakList(X),weak=W5.length?W5.map(w=>`<div class="sl-wk"><span><b>${E(w.name)}</b><small>${pct(w.c,w.n)} over ${w.n} answers (${w.an} Prism · ${w.en} other) · ${w.w}% of exam</small></span><button class="btn ghost sm" data-sl="prac" data-v="${w.id}">Practice this</button></div>`).join('')+`<div class="sl-act"><button class="btn ghost sm" data-sl="toplan">Use these as my schedule's weak areas</button></div>`:`<div class="muted">Once a domain has 5 or more answers (here or in other banks), your weakest high-yield areas show up here.</div>`;
  const C=calib(X),cb=['s','u','g'].filter(k=>C.all[k].n>0);
  const cal=cb.length?`<div class="sl-cal">${cb.map(k=>`<div><span>${CF[k]}</span>${bar(pc(C.all[k].c,C.all[k].n),k==='s'?'':'dim')}<b>${pct(C.all[k].c,C.all[k].n)}</b><small>${C.all[k].n} answers</small></div>`).join('')}</div>${C.all.s.n>=10&&C.all.s.c/C.all.s.n<.75?`<p class="muted">When you feel sure you are right ${pct(C.all.s.c,C.all.s.n)} of the time. Review your confident misses first, since those are the gaps you cannot feel.</p>`:`<p class="muted">Compare how sure you felt with how often you were right. Add a confidence level when you log a session, or answer "How sure are you?" in Prism practice.</p>`}`:`<div class="muted">Add a confidence level to a log entry, or use the "How sure are you?" chips in Prism practice, to see whether your confidence matches your accuracy.</div>`;
  const un=X.un,unp=X.n?Math.round(100*un/X.n):0;
  return`${tiles}<div class="card"><h3>Combined timeline</h3><div class="muted">Hours per week across other banks, Prism practice and the Study Hours timer. Time from Prism practice is the time you spent answering. Minutes you log in both the timer and a bank entry count twice, so log each session in one place.</div>${chart}${tbl}</div>
   <div class="card"><h3>Recent days</h3>${feed}</div>
   <div class="card"><h3>Weak areas, all sources combined</h3>${weak}</div>
   <div class="card"><h3>Confidence vs accuracy</h3>${cal}</div>
   ${un?`<div class="card sl-un"><b>${un} question${un===1?'':'s'} (${unp}%) from other banks are not mapped to an ABP domain.</b><div class="muted">They count in your totals but not in the domain views.</div><button class="btn ghost sm" data-sl="tab" data-v="domains">Map topics</button></div>`:''}`}
function vEntries(X){
  const rows=X.rows.concat(X.over.map(r=>Object.assign({},r,{ov:1}))).filter(r=>ui.fb==='all'||r.b===ui.fb).sort((a,b)=>b.d.localeCompare(a.d)||(b.u-a.u));
  const used=[...new Set(X.rows.map(r=>r.b))];
  const chips=`<div class="sl-fb"><button type="button" class="chip${ui.fb==='all'?' on':''}" data-sl="fb" data-v="all">All (${X.rows.length})</button>${used.map(b=>`<button type="button" class="chip${ui.fb===b?' on':''}" data-sl="fb" data-v="${b}">${E(BN[b])}</button>`).join('')}</div>`;
  const list=rows.length?rows.slice(0,200).map(r=>{const g=domOf(r,X.alias);return`<button type="button" class="sl-row" data-sl="edit" data-v="${r.id}"><span class="sl-r1"><b>${E(BN[r.b])}</b><span>${fdy(r.d)}</span></span><span class="sl-r2"><span class="sl-acc">${r.ug?'–':pct(r.c,r.n)}</span><span>${r.ug?r.n+' questions, ungraded':r.c+'/'+r.n+' correct'}${r.m?' · '+hrs(r.m):''}</span></span><span class="sl-r3">${g?E(DM[g][1]):'<em>Not mapped to a domain</em>'}${r.t?' · '+E(r.t):''}</span><span class="sl-r4">${tag(r.ov?'ov':r.src==='levy'?'levy':r.src==='csv'?'csv':'m')}${r.cf?`<span class="sl-tag">${CF[r.cf]}</span>`:''}</span></button>`}).join('')+(rows.length>200?`<div class="muted">Showing the 200 most recent of ${rows.length}.</div>`:''):`<div class="card empty"><div class="big">📒</div><b>${X.rows.length?'No entries for this bank':'No sessions logged yet'}</b><div class="muted">Log a block you did in UWorld, AAP PREP, PBR or another bank. It takes about 20 seconds.</div><div class="row" style="justify-content:center"><button class="btn" data-sl="add">＋ Log a session</button></div></div>`;
  return`${X.rows.length?chips:''}<div class="sl-list">${list}</div>`}
function domTable(X){const C=combined(X);
  const rows=C.slice().sort((a,b)=>ui.sort==='gap'?(b.gap-a.gap)||(b.w-a.w):b.w-a.w);
  const cell=(n,c)=>n?`${pct(c,n)} <small>${c}/${n}</small>`:'<span class="muted">–</span>';
  return`<div class="card"><h3>Accuracy by ABP domain</h3><div class="muted">Prism practice and other banks combined. Weights are the ABP content-outline percentages. A domain needs 5 or more answers before it is ranked.</div>
   <div class="sl-act"><button type="button" class="chip${ui.sort==='weight'?' on':''}" data-sl="sort" data-v="weight">By exam weight</button><button type="button" class="chip${ui.sort==='gap'?' on':''}" data-sl="sort" data-v="gap">By biggest gap</button></div>
   <div class="sl-tw"><table class="sl-t sl-dom"><thead><tr><th>Domain</th><th>Exam</th><th>Prism</th><th>Other banks</th><th>Combined</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td class="sl-dn">${E(r.name)}</td><td>${r.w}%</td><td>${cell(r.an,r.ac)}</td><td>${cell(r.en,r.ec)}</td><td>${r.n?`<b>${pct(r.c,r.n)}</b> <small>${r.n}</small> ${bar(pc(r.c,r.n))}`:'<span class="muted">–</span>'}</td><td>${r.n>=5&&r.acc<.8?`<button class="btn ghost sm" data-sl="prac" data-v="${r.id}">Practice</button>`:''}</td></tr>`).join('')}</tbody></table></div></div>`}
function unmapped(X){const m=new Map();X.rows.forEach(r=>{if(domOf(r,X.alias))return;const k=(r.t||'').trim().toLowerCase();const z=m.get(k)||{k,label:r.t||'',n:0,e:0};z.n+=r.n;z.e++;m.set(k,z)});
  const L=[...m.values()].sort((a,b)=>b.n-a.n);if(!L.length)return`<div class="card"><h3>Unmapped topics</h3><div class="muted">Every external entry is mapped to an ABP domain.</div></div>`;
  return`<div class="card"><h3>Unmapped topics</h3><div class="muted">Pick a domain once and every entry with that topic text uses it, now and for future imports.</div>${L.map((z,i)=>`<div class="sl-um"><span><b>${z.label?E(z.label):'<em>No topic text</em>'}</b><small>${z.n} question${z.n===1?'':'s'} · ${z.e} entr${z.e===1?'y':'ies'}</small></span><select data-sl="alias" data-k="${E(z.k)}" aria-label="Domain for ${E(z.label||'entries without a topic')}"><option value="">Choose domain…</option>${DOMS.map(d=>`<option value="${d[0]}">${E(d[1])}</option>`).join('')}</select></div>`).join('')}</div>`}
function vDomains(X){return domTable(X)+unmapped(X)}
function vBanks(X){const A=appTotals();const rows=BANKS.filter(b=>X.byBank[b[0]]).map(b=>({id:b[0],name:b[1],...X.byBank[b[0]]}));
  const line=(nm,e,n,c,m,last,tg,g)=>{g=g==null?n:g;return`<tr><td>${E(nm)} ${tg||''}</td><td>${e}</td><td>${n}</td><td>${g?'<b>'+pct(c,g)+'</b>':'–'}</td><td>${m?hrs(m):'–'}</td><td>${m>=10&&n?Math.round(n/(m/60))+'/h':'–'}</td><td>${last?fd(last):'–'}</td></tr>`};
  return`<div class="card"><h3>By question bank</h3><div class="muted">Accuracy differs between banks because each is written and scored differently. Compare a bank with its own past results more than with another bank.</div>
   <div class="sl-tw"><table class="sl-t"><thead><tr><th>Bank</th><th>Entries</th><th>Questions</th><th>Accuracy</th><th>Time</th><th>Pace</th><th>Last</th></tr></thead><tbody>${rows.map(r=>line(r.name,r.e,r.n,r.c,r.m,r.last,tag('m'),r.gn)).join('')}${line('Peds Prism',A.n?'–':0,A.n,A.c,A.m,A.last,tag('app'))}</tbody></table></div>${rows.length?'':'<div class="muted">No other-bank sessions logged yet.</div>'}</div>`}
function vImport(X){const I=ui.imp;
  const tpl=`<div class="card"><h3>1 · Get a template</h3><div class="muted">Each template has the column names that bank usually uses. Fill in one row per block or session. Dates work as 2026-10-26 or 10/26/2026.</div><div class="sl-fb">${BANKS.map(b=>`<button type="button" class="chip" data-sl="tpl" data-v="${b[0]}">${E(b[1])} template</button>`).join('')}</div>
   <p class="muted">Most banks do not export a file. If yours does not, copy your results into a template, or use <b>Log a session</b> instead. Never paste or upload another bank's question text.</p></div>`;
  const up=`<div class="card"><h3>2 · Choose your CSV</h3><label class="sl-f"><span>Bank for rows that do not name one</span><select id="sl-ibank">${BANKS.map(b=>`<option value="${b[0]}"${ui.bank===b[0]?' selected':''}>${E(b[1])}</option>`).join('')}</select></label>
   <div class="sl-act"><label class="btn sl-file">Choose file<input type="file" id="sl-file" accept=".csv,.txt,text/csv,text/plain" hidden></label><span class="muted" id="sl-fname">${I?E(I.name):'No file chosen'}</span></div>
   <details class="sl-det"><summary>Or paste CSV text</summary><textarea id="sl-paste" rows="5" placeholder="Date,Topic,Questions,Correct,Minutes&#10;2026-10-20,Cardiology,40,29,52" aria-label="Paste CSV text"></textarea><button class="btn ghost sm" data-sl="paste">Preview pasted text</button></details></div>`;
  let map='',prev='';
  if(I&&I.err)prev=`<div class="card"><div class="sl-err">${E(I.err)}</div></div>`;
  else if(I){const H=I.rows[0].map((h,i)=>String(h||'Column '+(i+1)).trim());
    const sel=f=>`<label class="sl-f"><span>${FIELDS.find(x=>x[0]===f)[1]}</span><select data-sl="map" data-f="${f}"><option value="">(none)</option>${H.map((h,i)=>`<option value="${i}"${I.map[f]===i?' selected':''}>${E(h.slice(0,40))}</option>`).join('')}</select></label>`;
    map=`<div class="card"><h3>3 · Match your columns</h3><div class="muted">${I.rows.length-1} data row${I.rows.length===2?'':'s'} found. Check the guesses below.</div><div class="sl-maps">${FIELDS.map(f=>sel(f[0])).join('')}
    <label class="sl-f"><span>Time is in</span><select data-sl="unit"><option value="min"${I.unit==='min'?' selected':''}>minutes</option><option value="h"${I.unit==='h'?' selected':''}>hours</option><option value="s"${I.unit==='s'?' selected':''}>seconds</option></select></label>
    <label class="sl-f"><span>Dates like 3/4/2026 mean</span><select data-sl="order"><option value="auto"${I.order==='auto'?' selected':''}>Automatic (month first)</option><option value="mdy"${I.order==='mdy'?' selected':''}>Month / day</option><option value="dmy"${I.order==='dmy'?' selected':''}>Day / month</option></select></label></div></div>`;
    const P=validate(I,X),ok=P.filter(p=>p.s==='ok').length,dup=P.filter(p=>p.s==='dup').length,bad=P.filter(p=>p.s==='bad').length;
    prev=`<div class="card"><h3>4 · Check before importing</h3><div class="sl-sum"><span class="ok">${ok} ready</span><span>${dup} already logged</span><span class="${bad?'bad':''}">${bad} need fixing</span></div>
     <div class="sl-tw"><table class="sl-t sl-pv"><thead><tr><th>#</th><th>Date</th><th>Bank</th><th>Q</th><th>Correct</th><th>Min</th><th>Topic · domain</th><th>Status</th></tr></thead><tbody>${P.slice(0,150).map(p=>`<tr class="${p.s}"><td>${p.i}</td><td>${p.r.d?fd(p.r.d):'–'}</td><td>${E(BN[p.r.b])}</td><td>${E(p.r.n)}</td><td>${E(p.r.c)}</td><td>${p.r.m||'–'}</td><td>${E(p.r.t||'')}${p.r.g?' · '+E(DM[p.r.g][1]):''}</td><td>${p.s==='ok'?'✓ Ready':p.s==='dup'?'Skipped, already logged':'✗ '+E(p.e.join('; '))}</td></tr>`).join('')}</tbody></table></div>${P.length>150?`<div class="muted">Showing the first 150 of ${P.length} rows. All are checked.</div>`:''}
     <div class="sl-act"><button class="btn" data-sl="commit"${ok?'':' disabled'}>Import ${ok} session${ok===1?'':'s'}</button><button class="btn ghost" data-sl="cancel">Cancel</button></div>${bad?'<div class="muted">Rows that need fixing are skipped. Fix them in your file and choose it again.</div>':''}</div>`}
  const exp=`<div class="card"><h3>Export</h3><div class="muted">Download every logged session as a CSV you can open in Excel or Sheets. Settings › Data and sync exports everything else.</div><div class="sl-act"><button class="btn ghost" data-sl="export"${X.rows.length?'':' disabled'}>Export ${X.rows.length} session${X.rows.length===1?'':'s'} (CSV)</button></div></div>`;
  return tpl+up+map+prev+exp}
function validate(I,X){const H=I.rows[0],seen=new Set(X.rows.map(r=>dkey(r))),out=[];
  I.rows.slice(1,5001).forEach((row,ix)=>{const g=f=>I.map[f]!=null?(row[I.map[f]]||'').trim():'';
    const r={b:bankOf(g('bank'),ui.bank),d:parseDate(g('date'),I.order),n:num(g('n')),c:num(g('c')),m:g('m')?parseMin(g('m'),I.unit):0,t:g('topic').slice(0,120),g:domFromText(g('dom')),src:'csv'};
    const pv=g('pct');if(I.map.c==null||!isFinite(r.c)){if(pv!==''&&isFinite(r.n)){const p=num(pv);if(isFinite(p)&&p>=0&&p<=100)r.c=Math.round(r.n*p/100);else r.c=NaN}}
    r.m=isNaN(r.m)?-1:Math.round(r.m);const e=check(r);let s='ok';if(e.length)s='bad';else{const k=dkey(r);if(seen.has(k))s='dup';else seen.add(k)}
    out.push({i:ix+2,r,e,s})});return out}
const dkey=r=>[r.b,r.d,r.n,r.c,r.m||0,String(r.t||'').toLowerCase()].join('|');
function loadCSV(text,name){const rows=parseCSV(text);
  if(rows.length<2){ui.imp={name,err:rows.length?'That file has a header row but no data rows.':'That file looks empty. Choose a CSV file.',rows:[[]]};return}
  if(rows.length>5001){ui.imp={name,err:'That file has more than 5,000 rows. Split it into smaller files.',rows:[[]]};return}
  const map=autoMap(rows[0].map(h=>String(h||'')));ui.imp={name,rows,map,unit:unitOf(map.m!=null?rows[0][map.m]:''),order:'auto'}}

/* ---------- quick-add sheet ---------- */
let sheet=null;
function openSheet(id,pre){closeSheet(true);const X=ext(),r=id?X.rows.find(x=>x.id===id):null;if(id&&!r)return;
  const last=(()=>{try{return JSON.parse(localStorage.getItem('prism.slpref')||'{}')}catch(e){return{}}})();
  const v=r||{b:(pre&&pre.b)||last.b||'uworld',d:today(),n:'',c:'',m:'',g:(pre&&pre.g)||'',t:'',cf:''};
  const ov=document.createElement('div');ov.className='sl-ov';ov.innerHTML=`<div class="sl-sh" role="dialog" aria-modal="true" aria-labelledby="sl-st"><div class="sl-hd"><b id="sl-st">${r?(r.b==='medstudy'?'Edit MedStudy':'Edit session'):(pre&&pre.ms?'Log MedStudy':'Log a session')}</b><button type="button" class="sl-x" data-sl="close" aria-label="Close">✕</button></div>
   <div class="sl-lbl" id="sl-bl">Bank</div><div class="sl-bk" role="radiogroup" aria-labelledby="sl-bl">${BANKS.map(b=>`<button type="button" class="chip${v.b===b[0]?' on':''}" role="radio" aria-checked="${v.b===b[0]}" data-sl="sbank" data-v="${b[0]}">${E(b[1])}</button>`).join('')}</div>
   <div class="sl-two"><label class="sl-f"><span>Questions</span><input id="sl-n" type="number" inputmode="numeric" min="1" max="2000" value="${E(v.n)}" autocomplete="off"></label><label class="sl-f"><span>Correct</span><input id="sl-c" type="number" inputmode="numeric" min="0" max="2000" value="${E(v.c)}" autocomplete="off"></label></div>
   <div class="sl-live" id="sl-live" aria-live="polite"></div>
   <button type="button" class="lnk sl-more" data-sl="more" aria-expanded="${r||(pre&&pre.ms)?'true':'false'}">${r||(pre&&pre.ms)?'Fewer details ▴':'More details (date, time, topic) ▾'}</button>
   <div class="sl-mp" id="sl-mp"${r||(pre&&pre.ms)?'':' hidden'}><div class="sl-two"><label class="sl-f"><span>Date</span><input id="sl-d" type="date" value="${E(v.d)}" max="${today()}"></label><label class="sl-f"><span>Minutes</span><input id="sl-m" type="number" inputmode="numeric" min="0" max="1440" value="${v.m||''}" placeholder="optional"></label></div>
   <label class="sl-f"><span>ABP domain</span><select id="sl-g"><option value="">Not sure / not mapped</option>${DOMS.map(d=>`<option value="${d[0]}"${v.g===d[0]?' selected':''}>${E(d[1])}</option>`).join('')}</select></label>
   <label class="sl-f"><span>Topic or category</span><input id="sl-t" type="text" maxlength="120" value="${E(v.t)}" placeholder="e.g. Cardiology, or the block name" autocomplete="off"></label>
   <div class="sl-lbl" id="sl-cl">How sure did you feel overall?</div><div class="sl-bk" role="radiogroup" aria-labelledby="sl-cl">${['g','u','s'].map(k=>`<button type="button" class="chip${v.cf===k?' on':''}" role="radio" aria-checked="${v.cf===k}" data-sl="scf" data-v="${k}">${CF[k]}</button>`).join('')}</div></div>
   <div class="sl-err" id="sl-e" role="alert"></div>
   <div class="sl-btns"><button type="button" class="btn" data-sl="save">Save</button>${r?'<button type="button" class="btn ghost sl-del" data-sl="del">Delete</button>':'<button type="button" class="btn ghost" data-sl="saveadd">Save & add another</button>'}</div></div>`;
  ov.dataset.b=v.b;ov.dataset.cf=v.cf||'';ov.dataset.id=r?r.id:'';ov.dataset.src=r?r.src:'m';
  document.body.appendChild(ov);document.documentElement.classList.add('sl-lock');sheet=ov;
  ov.addEventListener('click',e=>{if(e.target===ov){closeSheet();return}const b=e.target.closest('[data-sl]');if(b)sheetAct(b)});
  ov.addEventListener('input',live2);ov.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeSheet()}else if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='date'){e.preventDefault();sheetAct({dataset:{sl:'save'}})}});
  live2();setTimeout(()=>{const f=ov.querySelector('#sl-n');if(f&&!r)f.focus()},50)}
function live2(){if(!sheet)return;const n=+sheet.querySelector('#sl-n').value,c=+sheet.querySelector('#sl-c').value,el=sheet.querySelector('#sl-live');el.textContent=n>0&&sheet.querySelector('#sl-c').value!==''&&c>=0&&c<=n?`${Math.round(100*c/n)}% correct`:''}
function closeSheet(quiet){if(!sheet)return;sheet.remove();sheet=null;document.documentElement.classList.remove('sl-lock')}
function sheetAct(b){const a=b.dataset.sl,S=sheet;if(!S)return;
  if(a==='close')closeSheet();
  else if(a==='sbank'){S.dataset.b=b.dataset.v;S.querySelectorAll('[data-sl=sbank]').forEach(x=>{const on=x.dataset.v===S.dataset.b;x.classList.toggle('on',on);x.setAttribute('aria-checked',on)})}
  else if(a==='scf'){S.dataset.cf=S.dataset.cf===b.dataset.v?'':b.dataset.v;S.querySelectorAll('[data-sl=scf]').forEach(x=>{const on=x.dataset.v===S.dataset.cf;x.classList.toggle('on',on);x.setAttribute('aria-checked',on)})}
  else if(a==='more'){const p=S.querySelector('#sl-mp'),o=p.hidden;p.hidden=!o;b.setAttribute('aria-expanded',o);b.textContent=o?'Fewer details ▴':'More details (date, time, topic) ▾'}
  else if(a==='del'){if(!b.dataset.arm){b.dataset.arm='1';b.textContent='Tap again to delete';b.classList.add('arm');setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent='Delete';b.classList.remove('arm')}},3500);return}
    remove(S.dataset.id);closeSheet();redraw();toast('Entry deleted')}
  else if(a==='save'||a==='saveadd'){const g=id=>S.querySelector(id),err=g('#sl-e');
    const r={id:S.dataset.id||rid(),b:S.dataset.b,d:g('#sl-d').value||today(),n:g('#sl-n').value,c:g('#sl-c').value,m:g('#sl-m').value||0,g:g('#sl-g').value,t:g('#sl-t').value,cf:S.dataset.cf,src:S.dataset.src};
    if(g('#sl-n').value===''||g('#sl-c').value===''){err.textContent='Enter how many questions and how many you got right.';(g('#sl-n').value===''?g('#sl-n'):g('#sl-c')).focus();return}
    const e=check(r);if(e.length){err.textContent=e[0]+'.';return}
    upsert([clean(r)]);try{localStorage.setItem('prism.slpref',JSON.stringify({b:r.b}))}catch(x){}
    if(a==='saveadd'){const b0=r.b;closeSheet();redraw();openSheet(null,{b:b0});toast('Saved. Add another.')}
    else{closeSheet();redraw();toast('Saved to your study log')}}}

/* ---------- page ---------- */
function body(){const X=ext();return ui.tab==='entries'?vEntries(X):ui.tab==='domains'?vDomains(X):ui.tab==='banks'?vBanks(X):ui.tab==='import'?vImport(X):vOverview(X)}
function draw(){if(!root)return;const y=window.scrollY;root.querySelector('#sl-body').innerHTML=body();root.querySelectorAll('.sl-tabs .chip').forEach(c=>{const on=c.dataset.v===ui.tab;c.classList.toggle('on',on);c.setAttribute('aria-selected',on)})}
function redraw(){if(root&&root.isConnected)draw()}
function refreshApp(){if(!(window.QB&&QB.dom))return;QB.dom().then(d=>{if(JSON.stringify(d)!==JSON.stringify(APP||{})){APP=d;redraw()}}).catch(()=>{})}
function onClick(e){const b=e.target.closest('[data-sl]');if(!b||b.tagName==='SELECT'||b.tagName==='INPUT')return;const a=b.dataset.sl,v=b.dataset.v;
  if(a==='add')openSheet();
  else if(a==='addms')openSheet(null,{b:'medstudy',ms:1});
  else if(a==='tab'){ui.tab=v;draw();refreshApp();window.scrollTo(0,0)}
  else if(a==='fb'){ui.fb=v;draw()}
  else if(a==='sort'){ui.sort=v;draw()}
  else if(a==='edit')openSheet(v);
  else if(a==='prac')practice(v);
  else if(a==='toplan')toPlan();
  else if(a==='tpl')download('peds-prism-template-'+v+'.csv',TPL[v].join(',')+'\r\n');
  else if(a==='export')exportCSV();
  else if(a==='paste'){const t=root.querySelector('#sl-paste').value;if(t.trim()){loadCSV(t,'Pasted text');draw()}}
  else if(a==='cancel'){ui.imp=null;draw()}
  else if(a==='commit')commit()}
function onChange(e){const t=e.target;if(t.id==='sl-file'&&t.files[0]){const f=t.files[0];if(f.size>3e6){ui.imp={name:f.name,err:'That file is over 3 MB. Split it into smaller files.',rows:[[]]};draw();return}
    const rd=new FileReader();rd.onload=()=>{loadCSV(String(rd.result),f.name);draw()};rd.onerror=()=>{ui.imp={name:f.name,err:'Could not read that file.',rows:[[]]};draw()};rd.readAsText(f)}
  else if(t.id==='sl-ibank'){ui.bank=t.value;if(ui.imp&&!ui.imp.err)draw()}
  else if(t.dataset.sl==='map'&&ui.imp){const f=t.dataset.f;ui.imp.map[f]=t.value===''?undefined:+t.value;if(f==='m'&&t.value!=='')ui.imp.unit=unitOf(ui.imp.rows[0][+t.value]);draw()}
  else if(t.dataset.sl==='unit'&&ui.imp){ui.imp.unit=t.value;draw()}
  else if(t.dataset.sl==='order'&&ui.imp){ui.imp.order=t.value;draw()}
  else if(t.dataset.sl==='alias'&&t.value){const o=read();o.alias[t.dataset.k]=[t.value,Date.now()];write(o);draw();toast('Mapped to '+DM[t.value][1])}}
function commit(){const X=ext();if(!ui.imp)return;const P=validate(ui.imp,X).filter(p=>p.s==='ok');if(!P.length)return;
  if(X.rows.length+P.length>5000){toast('Too many entries. Limit is 5,000.');return}
  upsert(P.map(p=>clean(Object.assign({id:rid()},p.r))));const n=P.length;ui.imp=null;ui.tab='entries';draw();window.scrollTo(0,0);toast('Imported '+n+' session'+(n===1?'':'s'))}
function practice(id){if(typeof LS!=='undefined'&&LS.set){LS.set('qprefs',Object.assign(LS.get('qprefs',{}),{mode:'tutor',scope:'domain',domain:id,sub:''}))}else{try{const p=JSON.parse(localStorage.getItem('prism.qprefs')||'{}');localStorage.setItem('prism.qprefs',JSON.stringify(Object.assign(p,{mode:'tutor',scope:'domain',domain:id,sub:''})))}catch(e){}}go('practice')}
function toPlan(){const W=weakList(ext()).map(w=>w.id);if(!W.length||!window.prismTimeline)return;const t=prismTimeline.get();prismTimeline.set(Object.assign({},t,{weak:W}));
  toast('Weak areas saved to your timeline. Rebuild your schedule to apply them.');setTimeout(()=>go('plan','build'),700)}
function render(V){root=V;ui.tab=ui.tab||'overview';V.innerHTML=head()+'<div id="sl-body"></div>'+((()=>{const u=window.PrismAccount&&PrismAccount.user();return u&&u.features&&u.features.levyExport&&window.PrismLevy?PrismLevy.mini():''})());
  V.onclick=onClick;V.onchange=onChange;V.oninput=null;draw();
  refreshApp()}
window.PrismLog={render,weak:min=>(window.QB&&QB.dom?QB.dom().catch(()=>({})):Promise.resolve({})).then(d=>{APP=d;return weakList(ext(),min||3)}),
  importLevy:days=>{if(!Array.isArray(days))throw new Error('bad days');const o=read(),out=[];let skip=0;
    days.forEach(x=>{const ug=x.correct==null;const r={id:'lvms-'+x.date,b:'medstudy',d:String(x.date||''),n:+x.questions,c:ug?0:+x.correct,m:+x.minutes||0,t:Array.isArray(x.topics)?x.topics.map(t=>typeof t==='string'?t:(t&&(t.topic||t.name))||'').filter(Boolean).join(', '):String(x.topics||''),src:'levy',ug};
      if(check(r).length){skip++;return}const k=clean(r);k.id=r.id;out.push(k)});
    const had=new Set(o.rows.filter(r=>!r.x).map(r=>r.id));upsert(out);try{refreshApp()}catch(e){}
    return{days:out.length,questions:out.reduce((s,r)=>s+r.n,0),ungraded:out.filter(r=>r.ug).length,updated:out.filter(r=>had.has(r.id)).length,skipped:skip}},
  rows:live,add:r=>{const e=check(r);if(e.length)throw new Error(e[0]);upsert([clean(r)])},open:openSheet,domOf:(r)=>domOf(r,read().alias),_parse:parseCSV,_parseDate:parseDate,_validate:null};
})();
