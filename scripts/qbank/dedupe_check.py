import json,re,itertools
A=json.load(open('/workspace/peds-prism-new-content/questions_new.json'));B=json.load(open('/workspace/peds-prism-new-content-b/questions_covered.json'));M=json.load(open('/workspace/peds-prism-new-content/moca_peds_new.json'))
C=json.load(open('dist/cards.json'))
stop=set('a an the of in is are with and or to for on at by as be this that which what most next best likely has have had his her he she child infant year old month week day presents presented brought'.split())
def tok(s):return set(w for w in re.findall(r'[a-z0-9]+',s.lower()) if w not in stop and len(w)>2)
def sim(a,b):
    return len(a&b)/max(1,min(len(a),len(b)))
new=[('A',q) for q in A]+[('B',q) for q in B]
T=[(s,q,tok(q['front']),tok(q['back'])) for s,q in new]
res=[]
for c in C:
    ct=tok(c['front']);cb=tok(c['back'])
    for s,q,qt,qb in T:
        a=sim(ct,qt);b=sim(cb,qb)
        if a>=0.6 and b>=0.5: res.append((round(a+b,2),'C',c['id'],s,q['id'],c['front'],c['back'],q['front'][:150],q['back']))
for (s1,q1,t1,b1),(s2,q2,t2,b2) in itertools.combinations(T,2):
    if s1==s2:continue
    a=len(t1&t2)/max(1,len(t1|t2));b=sim(b1,b2)
    if a>=0.45 and b>=0.5: res.append((round(a+b,2),s1,q1['id'],s2,q2['id'],q1['front'][:120],q1['back'],q2['front'][:120],q2['back']))
res.sort(reverse=True)
print(len(res))
for r in res[:60]:print(r)
