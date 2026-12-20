import json,re,sys,os,statistics as S
R=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,R)
def worklist():
    import importlib.util
    b=json.load(open(os.path.join(R,'src','questions_a.json')))+json.load(open(os.path.join(R,'src','questions_b.json')))
    drop=set(re.search(r"DROP=set\('''(.*?)'''",open(os.path.join(R,'build.py')).read(),re.S).group(1).split())
    b=[q for q in b if q['id'] not in drop]+json.load(open(os.path.join(R,'src','moca.json')))
    return b
def need(q):
    d=[len(x) for x in q['distractors']];c=len(q['back']);return c>max(d) or c>1.25*S.median(d)
def cand(t):
    x=re.sub(r'\s*\([^)]*\)','',t);x=re.split(r';| — | – ',x)[0].strip()
    return x if len(x)>=10 and len(x)<len(t)-8 else None
def ask(q):
    f=q['front'];s=re.split(r'(?<=[.?!])\s+',f);return (s[-1] if s else f)[:110]
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2]);W=worklist()
    if len(sys.argv)>3:
        B={q['id']:q for q in json.load(open(os.path.join(R,'..','..','dist','qbank.json')))+json.load(open(os.path.join(R,'..','..','dist','moca.json')))};W=[B[q['id']] for q in W]
    for i in range(a,min(b,len(W))):
        q=W[i]
        if not need(q):print(i,'OK');continue
        c=cand(q['back'])
        print(f"{i} {q['subtopic'][:25]}|{ask(q)}\n  C[{len(q['back'])}] {q['back']}"+(f"\n  ~> {c}" if c else '')+"\n  "+' || '.join(f"{j+1}[{len(x)}] {x}" for j,x in enumerate(q['distractors'])))
