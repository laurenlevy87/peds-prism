import cairosvg
from PIL import Image,ImageDraw
import cand,build_icons as bi
def rnd(s,n):
    open('_t.svg','w').write(s);cairosvg.svg2png(url='_t.svg',write_to='_t.png',output_width=n*4,output_height=n*4)
    return Image.open('_t.png').convert('RGB').resize((n,n),Image.LANCZOS)
V={'A':(lambda n:rnd(bi.svg(),n),lambda n:rnd(bi.svg(bold=True,S=bi.FS,TX=bi.FTX,TY=bi.FTY),n),'A (WINNER): faceted prism, cross in base facet, 3 rays'),
   'B':(lambda n:rnd(cand.svg('B',S=0.92,TY=85),n),lambda n:rnd(cand.svg('B',bold=True,S=1.05,TY=85,TX=-5),n),'B: 3D prism, teal check on front face, 3 rays')}
sh=Image.new('RGB',(1180,300),(236,236,242));d=ImageDraw.Draw(sh)
for i,(k,(big,fav,t)) in enumerate(V.items()):
    x0=i*590+10;b=big(512);d.text((x0,8),'Option '+t,fill=(30,30,50))
    sh.paste(b.resize((180,180),Image.LANCZOS),(x0,30))
    sh.paste(b.resize((60,60),Image.LANCZOS),(x0+200,30))
    mk=Image.new('L',(120,120),0);ImageDraw.Draw(mk).ellipse((0,0,119,119),fill=255);sh.paste(b.resize((120,120),Image.LANCZOS),(x0+280,30),mk)
    sh.paste(b.resize((120,120),Image.LANCZOS),(x0+410,30))
    sh.paste(fav(32),(x0+200,110));sh.paste(fav(16),(x0+245,118));sh.paste(fav(48),(x0+290,160))
    d.text((x0+200,220),'60px / favicons 32,16,48',fill=(90,90,110))
sh.save('/workspace/peds-prism-screens/icon/preview-v59-options.png')
