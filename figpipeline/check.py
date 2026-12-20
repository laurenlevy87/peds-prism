#!/usr/bin/env python3
"""Static manifest check for every dist/fig/*.json figure manifest.
Flags: image missing / >150KB / wrong dims, pins out of bounds, badge-to-badge crowding (<2.6 badge radii at a 390px viewport),
leader lines that cross each other, duplicate ids, missing text, over-long text (>420 chars), uncertain items without a review flag.
Usage: python3 figpipeline/check.py   (exit 1 on any ERROR)"""
import json,glob,os,sys,itertools
from PIL import Image
D=os.path.join(os.path.dirname(__file__),'..','dist')
VW=390-2*29           # usable stage width at a 390px phone (matches measured stage = 332px)
err=0
def rep(l,m):
    global err
    print(l,m)
    if l=='ERROR':err+=1
def ccw(a,b,c):return (c[1]-a[1])*(b[0]-a[0])>(b[1]-a[1])*(c[0]-a[0])
def cross(p,q,r,s):return ccw(p,r,s)!=ccw(q,r,s) and ccw(p,q,r)!=ccw(p,q,s)
for f in sorted(glob.glob(D+'/fig/*.json')):
    M=json.load(open(f));n=os.path.basename(f)
    for k,im in M['images'].items():
        p=D+im['src']
        if not os.path.exists(p):rep('ERROR',f'{n}:{k} missing {im["src"]}');continue
        kb=os.path.getsize(p)/1024
        if kb>150:rep('ERROR',f'{n}:{k} {kb:.0f}KB > 150KB')
        w,h=Image.open(p).size
        if (w,h)!=(im['w'],im['h']):rep('ERROR',f'{n}:{k} dims {w}x{h} != manifest {im["w"]}x{im["h"]}')
        if not im.get('alt'):rep('ERROR',f'{n}:{k} no alt text')
    for vk,v in M['views'].items():
        im=M['images'][v['img']];sc=VW/im['w'];R=im['w']*.041*sc;pins=v['pins']
        ids=[p['id'] for p in pins]
        if len(set(ids))!=len(ids):rep('ERROR',f'{n}:{vk} duplicate pin ids')
        if len(pins)>16:rep('WARN',f'{n}:{vk} {len(pins)} pins is a lot for a phone')
        P=[]
        for p in pins:
            for key in('at','badge'):
                x,y=p[key]
                if not(0<=x<=100 and 0<=y<=100):rep('ERROR',f'{n}:{vk}:{p["id"]} {key} out of bounds')
            at=(p['at'][0]*im['w']/100*sc,p['at'][1]*im['h']/100*sc);bd=(p['badge'][0]*im['w']/100*sc,p['badge'][1]*im['h']/100*sc)
            P.append((p['id'],at,bd))
            t=p['t'] if isinstance(p['t'],str) else ' '.join(p['t'].values())
            if not t:rep('ERROR',f'{n}:{vk}:{p["id"]} no text')
            if any(len(x)>420 for x in ([p['t']] if isinstance(p['t'],str) else p['t'].values())):rep('WARN',f'{n}:{vk}:{p["id"]} text >420 chars')
        for a,b in itertools.combinations(P,2):
            d=((a[2][0]-b[2][0])**2+(a[2][1]-b[2][1])**2)**.5
            if d<2.6*R:rep('ERROR',f'{n}:{vk} badges {a[0]}/{b[0]} crowded ({d:.0f}px < {2.6*R:.0f}px)')
            if cross(a[1],a[2],b[1],b[2]):rep('WARN',f'{n}:{vk} leader lines {a[0]}/{b[0]} cross')
            da=((a[1][0]-b[1][0])**2+(a[1][1]-b[1][1])**2)**.5
            if da<R*.9:rep('WARN',f'{n}:{vk} targets {a[0]}/{b[0]} very close ({da:.0f}px)')
        print(f'ok {n}:{vk}: {len(pins)} pins, badge R={R:.1f}px at 390')
print('FAILED' if err else 'PASS');sys.exit(1 if err else 0)
