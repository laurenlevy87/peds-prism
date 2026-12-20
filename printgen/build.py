import sys,json,os,html,re;sys.path.insert(0,'.')
import data1,data2,data3,data4,data5
from bl import BL
from figs import F,svg
from extra import X
from srcs import SRC
PK=json.load(open('figpick2.json'));CP=json.load(open('figcap.json'))
def afig(sid):
  import re as _re
  r=''
  one=lambda d:_re.split(r"(?<=[a-z0-9)]{3}[.!?])\s",_re.sub(r"^After birth: ","",d))[0][:170]
  for i,n in PK.get(sid,[]):
    c=CP.get(i)
    if not c:continue
    w,h,leg,pearls,src=c
    li=''.join(f'<li><b>{E(a)}</b>'+(f' — {E(one(d))}' if d else '')+'</li>' for a,d in leg)
    pl=' · '.join(E(x) for x in pearls[:3])
    r+=f'<figure class="fig"><img class="figimg" src="/printables/fig/{i}.jpg?v=2" width="{w}" height="{h}" alt="{E(n)}"><figcaption><b>Figure: {E(n)}</b> (Peds Prism figure library)</figcaption>'+(f'<ul class="figleg" aria-label="What the figure shows">{li}</ul>' if li else '')+(f'<p class="figpearl"><b>Pearls:</b> {pl}</p>' if pl else '')+'</figure>'
  return r
ICO={'prev':'🛡️','neo':'👶','hypo':'🍬','adol':'🧑','id':'🦠','heme':'🩸','gen':'🧬','mbh':'🧠','abuse':'🤝','emerg':'🚑','dev':'📈','allergy':'🌰','cards':'❤️','pulm':'🫁','gi':'🍽️','renal':'💧','endo':'⚖️','neuro':'⚡','msk':'🦴','derm':'👁️','res':'📊'}
S=data1.S;D='../dist/printables';os.makedirs(D,exist_ok=True)
E=lambda s:html.escape(s,quote=True)
slug=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')[:40]
COL={'prev':'#17b890','neo':'#ff8a5c','adol':'#e255a1','id':'#e5484d','heme':'#c2410c','gen':'#8b5cf6','mbh':'#0ea5e9','abuse':'#d97706','emerg':'#dc2626','dev':'#10b981','allergy':'#f59e0b','cards':'#ef4444','pulm':'#06b6d4','gi':'#84cc16','neph':'#3b82f6','endo':'#a855f7','neuro':'#6366f1','ortho':'#14b8a6','derm':'#ec4899','ethics':'#64748b'}
idx=[]
for s in S:
  c=COL.get(s['dom'],'#6a5cf0')
  tl=lambda t,h,r:f'<div class="tw" role="region" tabindex="0" aria-label="{E(t)} (scrolls sideways)"><table><caption>{E(t)}</caption><thead><tr>{"".join(f"<th scope=col>{E(x)}</th>" for x in h)}</tr></thead><tbody>{"".join("<tr>"+"".join(f"<td>{E(x)}</td>" for x in row)+"</tr>" for row in r)}</tbody></table></div>'
  topics=''.join(f'<section class="tp" id="{slug(t)}"><h3><span class="ti" aria-hidden="true">{ICO.get(s['id'],'◆')}</span>{E(t)}</h3><p class="bl"><b>Bottom line</b> {E(BL[t])}</p><ul>{"".join(f"<li>{E(f)}</li>" for f in fs)}</ul></section>' for t,fs in s['topics'])
  body=f'''<div class="bar no-print"><a class="bk" href="/printables/" onclick="if(document.referrer.indexOf(location.origin)===0&&history.length>1){{history.back();return false}}" aria-label="Back"><span aria-hidden="true">‹</span> Back</a><span class="bbtns"><button type="button" class="pbtn sm pvb" onclick="prPreview()">👁 Preview</button><button type="button" class="pbtn sm" onclick="prPrint()">🖨 Print</button></span></div><div class="pvbar" role="toolbar" aria-label="Print preview"><button type="button" class="pvx" onclick="prPreview(false)">‹ Close preview</button><span>Exactly what will print · Letter, 0.75in margins</span><button type="button" class="pvp" onclick="prPrint()">🖨 Print</button></div><header class="sh"><div class="brand"><span class="logo" aria-hidden="true">{ICO.get(s["id"],"◆")}</span> Peds Prism · Printable study sheet</div>
<h1>{E(s['subj'])}</h1><p class="meta">{len(s['topics'])} topics · ABP outline area · Original study material</p>
<p class="review" role="note"><b>Clinician review pending.</b> Educational board-prep summary, not patient-care advice. Check current guidelines before clinical use.</p>
<div class="acts no-print"><button type="button" onclick="prPreview()" class="pbtn ghost">👁 Print preview</button><button type="button" onclick="prPrint()" class="pbtn">🖨 Print / Save as PDF</button></div>
<nav class="toc" aria-label="Topics on this sheet">{"".join(f'<a href="#{slug(t)}">{E(t)}</a>' for t,_ in s['topics'])}</nav></header>
<h2><span aria-hidden="true">📌</span> Key facts</h2><div class="kf">{topics}</div>
<h2><span aria-hidden="true">🧭</span> Diagram</h2>{svg(*F[s["id"]])}{afig(s["id"])}<h2><span aria-hidden="true">📋</span> Quick tables</h2>{"".join(tl(*t) for t in s['tables']+([X[s['id']]] if s['id'] in X else []))}
<div class="two"><section class="box mn"><h2><span aria-hidden="true">💡</span> Mnemonics</h2><ul>{"".join(f"<li>{E(m)}</li>" for m in s['mnem'])}</ul></section>
<section class="box rf"><h2><span aria-hidden="true">🚩</span> Red flags</h2><ul>{"".join(f"<li>{E(m)}</li>" for m in s['red'])}</ul></section></div>
<section class="qs"><h2><span aria-hidden="true">❓</span> Check yourself</h2><ol>{"".join(f"<li>{E(q)}</li>" for q,a in s['qs'])}</ol></section>
<p class="srcs"><b>Sources:</b> {E(SRC[s["id"]])}. Figures: Peds Prism figure library (original). Summaries are in our own words; check the current source before clinical use.</p>
<section class="ans"><h2><span aria-hidden="true">✅</span> Answers</h2><ol>{"".join(f"<li>{E(a)}</li>" for q,a in s['qs'])}</ol></section>
<footer class="sf">© 2026 Peds Prism · Clinician review pending · Not affiliated with the American Board of Pediatrics</footer>'''
  open(f'{D}/{s["id"]}.html','w').write(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(s["subj"])} · Printable · Peds Prism</title><link rel="stylesheet" href="/printables/sheet.css?v=6"><link rel="stylesheet" id="pcss" media="print" href="/printables/sheet-print.css?v=2"><style>@page{{@top-left{{content:"{E(s["subj"]).replace(chr(34),"")} · Quick review";font:600 8pt system-ui,sans-serif;color:#444}}}}</style></head><body style="--c:{c}"><main class="sheet">{body}</main><div id="prhint" class="prhint no-print" role="status" hidden>If the print dialog didn’t open, tap <b>Share</b> <span aria-hidden="true">⎙</span> then <b>Print</b>.</div><script>(function(){{var ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),sa=navigator.standalone===true||matchMedia("(display-mode: standalone)").matches;function hint(){{document.getElementById("prhint").hidden=false}}function ready(){{var ps=[document.fonts?document.fonts.ready:0].concat([].slice.call(document.images).filter(function(i){{return!i.complete}}).map(function(i){{return new Promise(function(r){{i.onload=i.onerror=r}})}}));return Promise.all(ps)}}window.prPrint=function(){{[].forEach.call(document.images,function(i){{i.loading="eager"}});ready().then(function(){{try{{if(typeof window.print!=="function")return hint();window.print();if(ios&&sa)setTimeout(hint,800)}}catch(e){{hint()}}}})}};window.prPreview=function(on){{on=on!==false;document.getElementById("pcss").media=on?"all":"print";document.body.classList.toggle("pv",on);scrollTo(0,0);var u=new URL(location.href);on?u.searchParams.set("preview","1"):u.searchParams.delete("preview");history.replaceState(null,"",u)}};if(/[?&]preview=1/.test(location.search))prPreview();if(ios&&sa)hint();if(/[?&]print=1/.test(location.search))addEventListener("load",function(){{setTimeout(prPrint,350)}})}})()</script></body></html>')
  txt=' '.join([s['subj']]+[t+' '+' '.join(f) for t,f in s['topics']]+s['mnem']+s['red'])
  idx.append(dict(ico=ICO.get(s['id'],'◆'),id=s['id'],subj=s['subj'],dom=s['dom'],c=c,topics=[t for t,_ in s['topics']],slugs=[slug(t) for t,_ in s['topics']],n=len(s['qs']),txt=txt.lower()))
json.dump(idx,open('../dist/printables.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(idx),sum(len(i['topics']) for i in idx))
import subprocess;subprocess.run(['python3','tag.py'],check=True)
