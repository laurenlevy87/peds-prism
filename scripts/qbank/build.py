#!/usr/bin/env python3
"""Build dist/cards.json (augmented), dist/qbank.json, dist/moca.json, dist/qmeta.json from scripts/qbank/src + fixes/*.json
Run from repo root: python3 scripts/qbank/build.py"""
import json,glob,os,collections
R=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(R,'..','..'))
L=lambda f:json.load(open(os.path.join(R,'src',f),encoding='utf-8'))
DOMS=[ # id, name, ABP weight %
('prev','Preventive Pediatrics / Well-Child Care',12),('id','Infectious Diseases',7),('mbh','Mental and Behavioral Health',6),('eent','Eye, Ear, Nose, and Throat',6),
('adol','Adolescent Care',5),('cards','Cardiology',5),('pulm','Pulmonology',5),('gi','Gastroenterology',5),('neo','Fetal and Neonatal Care',4),
('emerg','Emergency and Critical Care',4),('ortho','Orthopedics and Sports Medicine',4),('neuro','Neurology',4),('derm','Skin / Dermatology',4),
('psy','Psychosocial Issues',3),('abuse','Child Abuse and Neglect',3),('heme','Hematology-Oncology',3),('allergy','Allergy and Immunology',3),
('endo','Endocrinology',3),('neph','Nephrology, Fluids, and Electrolytes',3),('gu','Genitourinary System',3),('gen','Genetics, Dysmorphology, and Metabolic Disorders',2),
('rheum','Rheumatology',2),('ethics','Ethics',2),('qi','Patient Safety, QI, and Research Methods',2)]
NAME2ID={n:i for i,n,w in DOMS}
NAME2ID.update({'Preventive Pediatrics/Well-Child Care':'prev','Skin/Dermatology':'derm','Patient Safety, Quality Improvement, and Research Methods':'qi','Fetal and Neonatal Medicine':'neo'})
DNAME={i:n for i,n,w in DOMS}
OLD={('Neonatology',None):'neo',('Neonatal hypoglycemia',None):'neo',('Infectious disease',None):'id',('Oncology/TLS',None):'heme',
 ('Adolescent medicine','Tanner'):'endo',('Adolescent medicine','Puberty'):'endo',('Adolescent medicine','Turner'):'endo',('Adolescent medicine','Oral health'):'prev',('Adolescent medicine',None):'adol',
 ('Endocrine/Genetics','Endocrine'):'endo',('Endocrine/Genetics','Genetics'):'gen',('General peds','Development'):'prev',('General peds','Immunizations'):'prev',
 ('General peds','Cardiology'):'cards',('General peds','GI'):'gi',('General peds','Renal'):'neph',('Infectious disease','Immunizations'):'prev',('Infectious disease','Pneumonia'):'pulm'}
def olddom(c):return OLD.get((c['topic'],c['subtopic'])) or OLD.get((c['topic'],None))
DROP=set('''b-endo-017-turner-syndrome b-endo-026-klinefelter-syndrome gyn-amenorrhea-a-15-year-old-girl-has-never-had-a-perio derm-bacterial-skin-infections-a-4-year-old-has-honey-colored-cru
rheum-iga-vasculitis-a-7-year-old-with-iga-vasculitis-is-reco b-gi-003-pyloric-stenosis b-prev-016-influenza-vaccine rheum-iga-vasculitis-a-5-year-old-with-iga-vasculitis-develop
derm-sun-protection-parents-of-a-4-month-old-ask-about-sun-p allergy-leukocyte-adhesion-deficiency-a-newborn-has-delayed-umbilica allergy-allergic-rhinitis-a-9-year-old-with-seasonal-nasal-congest
b-prev-012-hepatitis-b-vaccine b-gi-023-hepatitis rheum-periodic-fever-a-3-year-old-has-fever-lasting-5-days-ev emerg-hyperkalemia-a-10-year-old-with-acute-kidney-injury-h'''.split())
FIX={}
for f in sorted(glob.glob(os.path.join(R,'fixes','*.json'))):FIX.update(json.load(open(f,encoding='utf-8')))
import re,statistics
def cand(t):
    x=re.sub(r'\s*\([^)]*\)','',t);x=re.split(r';| — | – ',x)[0].strip()
    return x if len(x)>=10 and len(x)<len(t)-8 else None
def load_txt_fixes():
    W=[q for q in L('questions_a.json')+L('questions_b.json') if q['id'] not in DROP]+L('moca.json')
    for f in sorted(glob.glob(os.path.join(R,'fixes','*.txt'))):
        for ln in open(f,encoding='utf-8'):
            ln=ln.strip()
            if not ln:continue
            p=[x.strip() for x in ln.split('¦')];q=W[int(p[0])];fx=FIX.setdefault(q['id'],{});nd=len(q['distractors'])
            for t in p[1:]:
                k,v=t.split(':',1);k=k.strip();v=v.strip()
                if k=='C':fx['b']=(cand(q['back']) or q['back']) if v=='~' else v
                else:fx.setdefault('d',[None]*nd)[int(k)-1]=v
load_txt_fixes()
def norm(q,moca=False):
    d=NAME2ID[q['topic']];o={'id':q['id'],'domain':d,'topic':DNAME[d],'subtopic':q['subtopic'],'front':q['front'],'back':q['back'],'distractors':q['distractors'],'distractor_why':q.get('distractor_why',[]),
      'why':q['why'],'cite':q.get('cite',''),'url':q.get('url',''),'updated':q.get('updated',''),'difficulty':q.get('difficulty','medium'),'exam':'moca' if moca else 'both','type':'moca' if moca else 'vignette'}
    f=FIX.get(q['id'])
    if f:
        if 'b' in f:o['back']=f['b']
        if 'd' in f:
            for i,t in enumerate(f['d']):
                if t is not None:o['distractors'][i]=t
    return o
def main():
    cards=L('cards_orig.json');out=[]
    CW=L('cards_why.json')  # per-option why-wrong text for the original cards (drafted, clinician review pending)
    for c in cards:
        c=dict(c);c['domain']=olddom(c);assert c['domain'],c['id'];c['difficulty']=c.get('difficulty','medium');c['exam']='both';c['type']='recall'
        if c['id'] in CW:
            c={**{k:v for k,v in c.items() if k!='distractor_why'},'distractor_why':CW[c['id']]}
        f=FIX.get(c['id'])
        out.append(c)
    new=[norm(q) for q in L('questions_a.json')+L('questions_b.json') if q['id'] not in DROP]
    ids=[x['id'] for x in out+new];assert len(ids)==len(set(ids))
    moca=[norm(q,True) for q in L('moca.json')]
    for x in new+moca:
        assert len(x['distractors'])==len(x['distractor_why']),x['id']
        opts=[x['back']]+x['distractors'];assert len(set(opts))==len(opts),x['id']
    json.dump(out,open(os.path.join(ROOT,'dist/cards.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    json.dump(new,open(os.path.join(ROOT,'dist/qbank.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    json.dump(moca,open(os.path.join(ROOT,'dist/moca.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    cnt=collections.Counter(x['domain'] for x in out+new);mc=collections.Counter(x['domain'] for x in moca)
    meta={'built':'2026-10-26','total':len(out)+len(new),'moca':len(moca),'domains':[{'id':i,'name':n,'w':w,'n':cnt[i],'moca':mc[i]} for i,n,w in DOMS]}
    json.dump(meta,open(os.path.join(ROOT,'dist/qmeta.json'),'w'),separators=(',',':'))
    print('total',meta['total'],'new',len(new),'moca',len(moca),'dropped',len(DROP))
    for d in meta['domains']:print(d['id'],d['n'],d['moca'])
main()
