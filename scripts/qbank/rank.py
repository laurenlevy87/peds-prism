import json,statistics as S,collections
R='/workspace/peds-prism/dist/'
for f in ('qbank','moca'):
    L=json.load(open(R+f+'.json'));cnt=collections.Counter();strict=[]
    for i,q in enumerate(L):
        d=[len(x) for x in q['distractors']];c=len(q['back'])
        cnt[1+sum(1 for x in d if x>c)]+=1
        if c>1.25*S.median(d) or c>max(d)+6: strict.append(i)
    print(f,len(L),'rank of correct (1=longest):',sorted(cnt.items()),'strict-fail',len(strict))
    if f=='qbank': print(strict)
