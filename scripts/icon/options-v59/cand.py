import cairosvg,sys
from PIL import Image,ImageDraw
BG='#4f39e8';SH='#3a27c4';WH='#fff';PALE='#cdc6fc';TEAL='#17d1b2';LT='#8cf0dc';CORAL='#ff6a55';AMB='#ffc23e'
def pts(*p):return ' '.join(f'{x},{y}' for x,y in p)
def art(v,cls=False,bold=False,S=1.0,TX=0,TY=0):
    c=(lambda n:f' class="{n}"') if cls else (lambda n:'')
    g=f'<g transform="translate(512 512) scale({S}) translate(-512 -512) translate({TX} {TY})">'
    if v=='A':
        ap,bl,br,P=(520,150),(215,705),(805,683),(540,500)
        rw=34 if not bold else 46
        # incoming beam + exit rays (drawn under prism so they emerge from the edges)
        g+=f'<path{c("bm in")} d="M130 570L352 490" stroke="{WH}" stroke-width="{rw}" fill="none" pathLength="1"/>'
        ex=[(668,400,850,300,CORAL),(672,432,880,425,AMB),(676,466,850,545,TEAL)] if not bold else [(668,410,860,320,CORAL),(676,470,865,540,TEAL)]
        for i,(x1,y1,x2,y2,col) in enumerate(ex):
            g+=f'<path{c(f"bm ry r{i}")} d="M{x1} {y1}L{x2} {y2}" stroke="{col}" stroke-width="{rw*0.8:.0f}" fill="none" pathLength="1"/>'
            g+=f'<circle{c(f"dt d{i}")} cx="{x2}" cy="{y2}" r="{34 if not bold else 44}" fill="{col}"/>'
        g+=f'<g{c("pr")}><polygon points="{pts(ap,bl,P)}" fill="{PALE}"/><polygon points="{pts(ap,br,P)}" fill="{WH}"/><polygon points="{pts(bl,br,P)}" fill="{TEAL}"/>'
        # white medical cross on teal base facet
        cx,cy,a,t=525,617,62,23
        g+=f'<g{c("crs")} fill="{WH}"><rect x="{cx-t}" y="{cy-a}" width="{2*t}" height="{2*a}" rx="5"/><rect x="{cx-a}" y="{cy-t}" width="{2*a}" height="{2*t}" rx="5"/></g></g>'
    else:
        V0,V1,V2=(440,215),(225,690),(610,690);E=(165,-105)
        add=lambda p:(p[0]+E[0],p[1]+E[1])
        rw=30 if not bold else 42
        g+=f'<path{c("bm in")} d="M105 575L{335} {455}" stroke="{WH}" stroke-width="{rw}" fill="none" pathLength="1"/>'
        ex=[(660,260,850,190,CORAL),(690,380,890,360,AMB),(705,495,865,545,TEAL)] if not bold else [(660,280,860,205,CORAL),(700,470,870,530,TEAL)]
        for i,(x1,y1,x2,y2,col) in enumerate(ex):
            g+=f'<path{c(f"bm ry r{i}")} d="M{x1} {y1}L{x2} {y2}" stroke="{col}" stroke-width="{rw*0.8:.0f}" fill="none" pathLength="1"/>'
            g+=f'<circle{c(f"dt d{i}")} cx="{x2}" cy="{y2}" r="{32 if not bold else 42}" fill="{col}"/>'
        g+=f'<g{c("pr")}><polygon points="{pts(V0,V2,add(V2),add(V0))}" fill="{PALE}"/>'
        g+=f'<polygon points="{pts(V1,V2,add(V2),add(V1))}" fill="{SH}"/>'
        g+=f'<polygon points="{pts(V0,V1,V2)}" fill="{WH}"/>'
        g+=f'<path{c("chk")} d="M348 560L410 626L498 480" stroke="{TEAL}" stroke-width="48" stroke-linecap="round" stroke-linejoin="round" fill="none" pathLength="1"/></g>'
    return g+'</g>'
def svg(v,rx=0,**k):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="{rx}" fill="{BG}"/>{art(v,**k)}</svg>'
def meas(png):
    m=Image.open(png).convert('RGB');px=m.load();mx=0;bb=[1024,1024,0,0]
    for y in range(0,1024,2):
        for x in range(0,1024,2):
            p=px[x,y]
            if sum(abs(p[i]-int(BG[1+2*i:3+2*i],16)) for i in range(3))>40:
                mx=max(mx,((x-512)**2+(y-512)**2)**.5);bb=[min(bb[0],x),min(bb[1],y),max(bb[2],x),max(bb[3],y)]
    return round(mx),bb
if __name__=='__main__':
    for v in 'AB':
        open(f'c{v}.svg','w').write(svg(v,S=0.92,TY=75 if v=='A' else 90,TX=0));cairosvg.svg2png(url=f'c{v}.svg',write_to=f'c{v}.png',output_width=1024,output_height=1024);print(v,meas(f'c{v}.png'))
