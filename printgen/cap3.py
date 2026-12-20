import json,io,collections
from PIL import Image
from playwright.sync_api import sync_playwright
P=json.load(open('figpick.json'));ids=sorted({i for v in P.values() for i,_ in v})
import sys
if len(sys.argv)>1:ids=sys.argv[1].split(',')
prev=json.load(open('figcap.json'))
old={k:[0,0,v[2]] for k,v in json.load(open('figcap.json')).items()};res={};CL=collections.Counter()
HIDE=".figbox g.alabels,.figbox g.al,.figbox .pin,.figbox line.ll,.figbox .breathe,.figbox .ld,.figbox .lh,.figbox .pb,.figbox .pt,.figbox .ping,.figbox .glow,.figbox .ig-tok,.figbox .ig-sweep,.figbox text.tag{display:none!important}"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  pg=b.new_page(viewport={'width':int(__import__('os').environ.get('VW','820')),'height':1100},device_scale_factor=2,reduced_motion='reduce',color_scheme='light')
  pg.goto('https://peds-prism.pages.dev/',wait_until='networkidle')
  for i in ids:
    pg.evaluate(f"go('figures',{json.dumps(i)})");pg.wait_for_timeout(1500)
    pg.add_style_tag(content=HIDE);pg.wait_for_timeout(4000)
    el=pg.evaluate_handle("""(()=>{const box=document.querySelector('.figbox')||document;let best=null,ba=0;for(const e of box.querySelectorAll('svg,canvas,table')){const r=e.getBoundingClientRect();const a=r.width*r.height;if(r.width>250&&a>ba){ba=a;best=e}}return best})()""").as_element()
    info=el.evaluate("s=>{const c=new Set();s.querySelectorAll('[class]').forEach(e=>{const k=e.getAttribute('class');if(getComputedStyle(e).display!=='none')c.add(e.tagName+'.'+k)});return [...c]}")
    CL.update(info)
    extra=pg.evaluate("""(()=>{const h=document.querySelector('.figbox');const t=h.innerText;const m=t.match(/Board pearls\\n([\\s\\S]*?)\\n\\s*Clinician review/);const s=t.match(/Sources:\\s*([^\\n]*)/);return [m?m[1].split('\\n').map(x=>x.trim()).filter(Boolean).slice(0,4):[],s?s[1].trim():'']})()""")
    el.scroll_into_view_if_needed();pg.wait_for_timeout(200)
    im=Image.open(io.BytesIO(el.screenshot())).convert('RGB');im.save(f'../dist/printables/fig/{i}.jpg',quality=84,optimize=True)
    res[i]=[im.width//2,im.height//2,old.get(i,[0,0,[]])[2],extra[0],extra[1]]
    print(i,len(extra[0]),extra[1][:60],flush=True)
  prev.update(res);json.dump(prev,open('figcap.json','w'))
  json.dump(CL.most_common(),open('figclasses.json','w'))
print('done',len(res))
