import json,statistics as S,sys,os
R='/workspace/peds-prism/dist/'
def st(L,tag):
    lon=need=0;r=[];gaps=[]
    for q in L:
        d=[len(x) for x in q['distractors']];c=len(q['back']);o=sorted(d+[c],reverse=True)
        if c>max(d):lon+=1
        if c>max(d) or c>1.25*S.median(d):need+=1
        r.append(c/S.median(d));gaps.append(c-S.mean(d))
    n=len(L);print(f"{tag}: n={n} correct-longest={lon} ({100*lon/n:.1f}%) need-fix={need} median ratio c/median(d)={S.median(r):.2f} mean len gap={S.mean(gaps):.1f}")
q=json.load(open(R+'qbank.json'));m=json.load(open(R+'moca.json'))
st(q,'vignettes');st(m,'moca')
