#!/usr/bin/env python3
"""Tracing helper: python3 grid.py name [step] -> /tmp/grid-name.png (image with labelled coordinate grid in manifest units)."""
import sys
from PIL import Image,ImageDraw
n=sys.argv[1];st=int(sys.argv[2]) if len(sys.argv)>2 else 100
im=Image.open(f'src/{n}.jpg').convert('RGB');d=ImageDraw.Draw(im,'RGBA')
for x in range(0,im.width,st):
    d.line([(x,0),(x,im.height)],fill=(0,90,255,110),width=1);d.text((x+2,2),str(x),fill=(0,0,200,255))
for y in range(0,im.height,st):
    d.line([(0,y),(im.width,y)],fill=(0,90,255,110),width=1);d.text((2,y+2),str(y),fill=(0,0,200,255))
im.save(f'/tmp/grid-{n}.png')
