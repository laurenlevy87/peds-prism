# Peds Prism icon v59 -- ONE generator, ONE art() source (flat shapes only: no gradients/filters/blur).
# Hero: faceted triangular prism (pale-indigo / white / teal facets) with a white medical cross cut into the teal
# base facet, a white beam entering and three thin flat rays (coral / amber / teal) exiting with answer-bubble dots.
import cairosvg,os
from PIL import Image,ImageDraw
BG='#4f39e8';WH='#ffffff';PALE='#cdc6fc';TEAL='#17d1b2';CORAL='#ff6a55';AMB='#ffc23e'
S,TX,TY=0.97,0,86            # fit inside the maskable safe circle (content radius <= 410)
FS,FTX,FTY=1.16,-6,92        # favicon variant: same art, bold=True (fewer/thicker rays, no dots detail)
def pts(*p):return ' '.join(f'{x},{y}' for x,y in p)
def art(cls=False,bold=False,S=S,TX=TX,TY=TY):
    c=(lambda n:f' class="{n}"') if cls else (lambda n:'')
    ap,bl,br,P=(520,150),(215,705),(805,683),(540,500)
    rw=34 if not bold else 48
    g=f'<g transform="translate(512 512) scale({S}) translate(-512 -512) translate({TX} {TY})">'
    g+=f'<path{c("bm in")} d="M130 570L352 490" stroke="{WH}" stroke-width="{rw}" fill="none" pathLength="1"/>'
    ex=[(668,400,850,300,CORAL),(672,432,880,425,AMB),(676,466,850,545,TEAL)] if not bold else [(668,410,860,320,CORAL),(676,470,865,540,TEAL)]
    for i,(x1,y1,x2,y2,col) in enumerate(ex):
        g+=f'<path{c(f"bm ry r{i}")} d="M{x1} {y1}L{x2} {y2}" stroke="{col}" stroke-width="{rw*0.8:.0f}" fill="none" pathLength="1"/>'
        g+=f'<circle{c(f"dt d{i}")} cx="{x2}" cy="{y2}" r="{34 if not bold else 46}" fill="{col}"/>'
    g+=f'<g{c("pr")}><polygon points="{pts(ap,bl,P)}" fill="{PALE}"/><polygon points="{pts(ap,br,P)}" fill="{WH}"/><polygon points="{pts(bl,br,P)}" fill="{TEAL}"/>'
    cx,cy,a,t=525,617,64,24
    g+=f'<g{c("crs")} fill="{WH}"><rect x="{cx-t}" y="{cy-a}" width="{2*t}" height="{2*a}" rx="5"/><rect x="{cx-a}" y="{cy-t}" width="{2*a}" height="{2*t}" rx="5"/></g></g>'
    return g+'</g>'
def svg(rx=0,**k):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="{rx}" fill="{BG}"/>{art(**k)}</svg>'
CSS='''<style>.bm.ry,.dt{animation:sh 4s ease-in-out infinite}.dt.d1{animation-delay:.12s}.dt.d2{animation-delay:.24s}.bm.r1{animation-delay:.12s}.bm.r2{animation-delay:.24s}
.dt,.crs{transform-box:fill-box;transform-origin:center}.crs{animation:pp 4s ease-in-out infinite}.dt{animation-name:pp}
@keyframes sh{0%,60%{opacity:1}68%{opacity:.35}78%,100%{opacity:1}}
@keyframes pp{0%,60%{transform:scale(1)}70%{transform:scale(1.22)}80%,100%{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){.bm,.dt,.crs{animation:none}}</style>'''
def build(out):
    os.makedirs(out,exist_ok=True);P=lambda f:os.path.join(out,f)
    open(P('icon.svg'),'w').write(svg())
    cairosvg.svg2png(url=P('icon.svg'),write_to=P('icon-1024.png'),output_width=1024,output_height=1024)
    m=Image.open(P('icon-1024.png')).convert('RGB');m.save(P('icon-1024.png'),optimize=True)
    for n,name in((512,'icon-512.png'),(512,'icon-maskable-512.png'),(192,'icon-192.png'),(180,'apple-touch-icon.png')):m.resize((n,n),Image.LANCZOS).save(P(name),optimize=True)
    fs={}
    for n in(16,32,48):
        open(P('_f.svg'),'w').write(svg(bold=True,S=FS,TX=FTX,TY=FTY))
        cairosvg.svg2png(url=P('_f.svg'),write_to=P('_f.png'),output_width=n*8,output_height=n*8)
        fs[n]=Image.open(P('_f.png')).convert('RGB').resize((n,n),Image.LANCZOS)
    for f in('_f.svg','_f.png'):os.remove(P(f))
    fs[48].save(P('favicon.ico'),sizes=[(16,16),(32,32),(48,48)],append_images=[fs[16],fs[32]])
    fs[32].save(P('favicon-32.png'));fs[16].save(P('favicon-16.png'))
    fsvg=svg(rx=230,cls=True,bold=True,S=FS,TX=FTX,TY=FTY)
    open(P('favicon.svg'),'w').write(fsvg.replace('viewBox="0 0 1024 1024">','viewBox="0 0 1024 1024">'+CSS,1).replace(' width="1024" height="1024"',' width="64" height="64"',1))
    strip=lambda s:s.replace(' width="1024" height="1024"','',1).replace(' xmlns="http://www.w3.org/2000/svg"','').replace('<svg ','<svg aria-hidden="true" ',1)
    open(P('logo.svg.txt'),'w').write(strip(svg(rx=230)))
    open(P('splash.svg.txt'),'w').write(strip(svg(rx=230,cls=True)))
    a=Image.open(P('apple-touch-icon.png'));sh=Image.new('RGB',(700,230),(236,236,242))
    sh.paste(a,(20,25));sh.paste(a.resize((120,120),Image.LANCZOS),(220,25));sh.paste(a.resize((60,60),Image.LANCZOS),(360,25))
    mk=Image.new('L',(180,180),0);ImageDraw.Draw(mk).ellipse((0,0,179,179),fill=255);sh.paste(a,(450,25),mk)
    sh.paste(fs[32],(220,170));sh.paste(fs[16],(270,178))
    return sh,m
def radius(m):
    px=m.load();mx=0
    for y in range(0,1024,2):
        for x in range(0,1024,2):
            p=px[x,y]
            if sum(abs(p[i]-int(BG[1+2*i:3+2*i],16)) for i in range(3))>40:mx=max(mx,((x-512)**2+(y-512)**2)**.5)
    return round(mx)
if __name__=='__main__':
    sh,m=build('/workspace/icon4/out')
    D='/workspace/peds-prism-screens/icon/';os.makedirs(D,exist_ok=True)
    sh.save(D+'preview-sheet-v59.png');m.save(D+'icon-master-1024-v59.png');print('max content radius',radius(m))
