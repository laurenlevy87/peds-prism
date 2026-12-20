import json,io
from PIL import Image
from playwright.sync_api import sync_playwright
P=json.load(open('figpick.json'));ids=sorted({i for v in P.values() for i,_ in v})
res={}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  pg=b.new_page(viewport={'width':820,'height':1100},device_scale_factor=2,reduced_motion='reduce',color_scheme='light')
  pg.goto('https://peds-prism.pages.dev/',wait_until='networkidle')
  for i in ids:
    pg.evaluate(f"go('figures',{json.dumps(i)})");pg.wait_for_timeout(1800)
    el=pg.evaluate_handle("""(()=>{const box=document.querySelector('.figbox')||document;let best=null,ba=0;for(const e of box.querySelectorAll('svg,canvas,table')){const r=e.getBoundingClientRect();const a=r.width*r.height;if(r.width>250&&a>ba){ba=a;best=e}}return best})()""").as_element()
    if not el:print('none',i);continue
    el.scroll_into_view_if_needed();pg.wait_for_timeout(300)
    im=Image.open(io.BytesIO(el.screenshot())).convert('RGB');im.save(f'../dist/printables/fig/{i}.jpg',quality=84,optimize=True)
    leg=[]
    pins=pg.locator('.figbox svg g[aria-label]')
    for k in range(min(pins.count(),8)):
      try:
        pins.nth(k).click(timeout=1500);pg.wait_for_timeout(150)
        t=pg.evaluate("(()=>{const r=document.querySelector('.figbox .art-rev');if(!r)return null;const ps=[...r.querySelectorAll('p')];const h=ps.find(p=>!p.className);const d=ps.find(p=>p.className.includes('art-after'));return [h?h.textContent.trim():'',d?d.textContent.trim():'']})()")
        if t and t[0]:leg.append(t)
      except Exception as e:pass
    res[i]=[im.width//2,im.height//2,leg];print(i,len(leg),flush=True)
  json.dump(res,open('figcap.json','w'))
print('done',len(ids),len(res))
