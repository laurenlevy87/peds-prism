#!/usr/bin/env python3
"""Optimize generated base art -> dist/fig/<name>.webp (<=150KB, lazy-loaded by the figure engine).
usage: python3 figpipeline/optimize.py [src/name.jpg ...]   (default: every file in figpipeline/src)
Drops to lower quality, then smaller width, until the file is <=150KB. Prints name, size, WxH."""
import sys, os, glob
from PIL import Image
ROOT=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(ROOT,'..','dist','fig'); MAX=150*1024
os.makedirs(OUT,exist_ok=True)
files=sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT,'src','*')))
for f in files:
    im=Image.open(f).convert('RGB'); name=os.path.splitext(os.path.basename(f))[0]
    w0=min(im.width,900); done=False
    for w in (w0,int(w0*.9),int(w0*.8),int(w0*.7)):
        im2=im if w==im.width else im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
        for q in (82,78,74,70,66,60):
            p=os.path.join(OUT,name+'.webp'); im2.save(p,'WEBP',quality=q,method=6)
            if os.path.getsize(p)<=MAX: done=True;break
        if done:break
    print(f'{name}.webp {os.path.getsize(p)//1024}KB {im2.width}x{im2.height} q{q}'+('' if done else ' !! >150KB'))
