import json,re,sys;sys.path.insert(0,'.')
import data1,data2,data3,data4,data5
L=json.load(open('/workspace/peds-prism-screens/figlist.json'))
DM={'renal':['neph','gu'],'msk':['ortho','rheum'],'res':['qi','ethics'],'hypo':['neo','endo'],'dev':['psy','eent','prev','neuro'],'mbh':['mbh','psy']}
STOP=set('the and with for from what when how of in to a an by vs or on its your who'.split())
def words(t):return {w for w in re.findall(r'[a-z]{4,}',t.lower()) if w not in STOP}
out={}
for s in data1.S:
  doms=DM.get(s['id'],[s['id']]);tw=words(' '.join(t for t,_ in s['topics'])+' '+' '.join(' '.join(f) for _,f in s['topics']))
  c=[]
  for f in L:
    sc=len(words(f['name']+' '+str(f.get('topic','')))&tw)
    if set(f['dom'] or [])&set(doms):sc+=3
    if s['id']=='hypo' and not re.search(r'glucos|hypogly|insulin',f['name'],re.I):sc=0
    if s['id']=='dev' and not re.search(r'develop|milestone|autism|hearing|speech|language|growth',f['name'],re.I):sc=0
    if sc>=4:c.append((sc,f['id'],f['name']))
  c.sort(reverse=True);out[s['id']]=[(i,n) for _,i,n in c[:4]]
json.dump(out,open('figpick.json','w'),indent=0)
for k,v in out.items():print(k,len(v),[n[:40] for _,n in v])
