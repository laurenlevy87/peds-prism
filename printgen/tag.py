import json,re
from bs4 import BeautifulSoup
D='../dist/printables';STOP=set('with from that this than when what which their have into after before about under over most more less only also each first other used uses using should does dose doses rate child children infant infants years months days weeks'.split())
W=lambda t:{w for w in re.findall(r'[a-z]{4,}',t.lower()) if w not in STOP}
for s in json.load(open('../dist/printables.json')):
  p=f'{D}/{s["id"]}.html';soup=BeautifulSoup(open(p).read(),'html.parser')
  tps=soup.select('section.tp');tw=[]
  for i,t in enumerate(tps):t['data-t']=str(i);tw.append((W(t.h3.get_text()),W(t.get_text())))
  def best(txt):
    w=W(txt);sc=[3*len(w&a)+len(w&b) for a,b in tw];return str(max(range(len(sc)),key=lambda k:sc[k]))
  for e in soup.select('figure.fig, div.tw, .mn li, .rf li'):e['data-t']=best(e.get_text(' '))
  qs=soup.select('.qs li');an=soup.select('.ans li')
  for q,a in zip(qs,an):t=best(q.get_text(' ')+' '+a.get_text(' '));q['data-t']=t;a['data-t']=t
  open(p,'w').write(str(soup))
print('tagged')
