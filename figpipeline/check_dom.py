#!/usr/bin/env python3
"""Live/DOM check at 390px (light + dark): no horizontal overflow, numbered badges do not overlap each other (bounding boxes),
every pin >= 24px target, figure stage not wider than viewport. Usage: python3 figpipeline/check_dom.py <figure-id> [BASE_URL]"""
import sys,re
from playwright.sync_api import sync_playwright
fid=sys.argv[1];BASE=sys.argv[2] if len(sys.argv)>2 else 'https://peds-prism.pages.dev'
bad=0
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  for th in('light','dark'):
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block')
    c.add_init_script(f"localStorage.setItem('prism.theme','\"{th}\"')")
    c.route(re.compile(r'.*(cdn\.jsdelivr|youtube).*'),lambda r:r.abort())
    p=c.new_page();p.goto(BASE+'/',wait_until='networkidle')
    p.evaluate(f"go('figures','{fid}')");p.wait_for_selector('.artsvg',timeout=10000)
    for vi in range(p.locator('.art-tab').count()):
      p.click(f'.art-tab[data-vi="{vi}"]');p.wait_for_timeout(500)
      ov=p.evaluate("document.documentElement.scrollWidth-innerWidth")
      boxes=p.evaluate("[...document.querySelectorAll('.artsvg .pin .pb')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})")
      if ov>0:print(th,vi,'ERROR horizontal overflow',ov);bad+=1
      for i in range(len(boxes)):
        if boxes[i][2]<24:print(th,vi,'ERROR pin',i+1,'too small',boxes[i][2]);bad+=1
        for j in range(i+1,len(boxes)):
          a,q=boxes[i],boxes[j]
          if a[0]<q[0]+q[2] and q[0]<a[0]+a[2] and a[1]<q[1]+q[3] and q[1]<a[1]+a[3]:print(th,vi,'ERROR badges overlap',i+1,j+1);bad+=1
      print(th,'view',vi,'pins',len(boxes),'overflow',ov)
    c.close()
  b.close()
print('FAILED' if bad else 'PASS');sys.exit(1 if bad else 0)
