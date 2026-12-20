#!/usr/bin/env python3
"""Authoring source for dist/fig/fetal.json. Pixel coords are in each image's own coordinate space (w x h);
the build converts them to % so the SVG overlay and pins stay glued to the art at any size.
Run: python3 figpipeline/manifests/fetal.py"""
import json, os
OUT=os.path.join(os.path.dirname(__file__),'..','..','dist','fig','fetal.json')
IM={
 'mom':{'src':'/fig/fetal-mother.webp','w':864,'h':1152,'alt':'Cross-section of a pregnant woman showing the uterus, a near-term baby head down, the placenta, the umbilical cord and the cervix',
        'prompt':'Professional medical textbook illustration, soft-shaded, clean, sagittal cross-section of a pregnant woman, near-term fetus head down, amniotic fluid, placenta, twisted umbilical cord, cervix, plain white background, no text, no labels'},
 'baby':{'src':'/fig/fetal-baby.webp','w':864,'h':1152,'alt':'A fetus seen from the front with the chest and abdomen opened to show lungs, heart, liver, bowel, umbilical cord and placenta',
        'prompt':'Professional medical textbook illustration, soft-shaded, neutral warm sepia, sleeping baby from the front with a cutaway chest and abdomen showing lungs, heart with great vessels, liver, intestines, umbilical cord to a round placenta disc, no red or blue colour coding, plain white background, no text (redrawn from a coloured draft via reference image)'},
 'heart':{'src':'/fig/fetal-heart.webp','w':900,'h':900,'alt':'Frontal section of the heart with the great vessels: venae cavae, atria, ventricles, pulmonary trunk joined to the aortic arch, pulmonary veins',
        'prompt':'Clean medical textbook schematic of the fetal heart in frontal section, soft-shaded monochrome warm grey-sepia, four rounded chambers, SVC, IVC, pulmonary trunk joined to aortic arch, plain white background, no text, no labels, no arrows, no red or blue'},
}
# pins: (id, name, target(x,y), badge(x,y), text, after, review, dict-of-state-overrides)
S=lambda **k:k
MOM=[
 ('plac','Placenta',(610,262),(700,150),"Maternal blood and fetal blood flow side by side in the placenta and exchange oxygen, nutrients and waste across a thin barrier. Oxygen-rich maternal blood arrives through the uterine (spiral) arteries and leaves through the uterine veins. The placenta also makes hormones (hCG, progesterone) and passes IgG antibodies to the baby.","Delivered after the baby as the “afterbirth”.",0),
 ('cord','Umbilical cord',(562,528),(655,640),"Connects the baby’s belly button to the placenta. It normally has 2 arteries and 1 vein in a protective jelly (Wharton’s jelly). Open the “Cord & placenta” tab to look inside.","Clamped and cut at birth; the stump dries and falls off in about 1 to 3 weeks.",0),
 ('wall','Uterine wall',(752,590),(820,680),"A thick muscular organ (the myometrium) that holds the baby. It grows from the size of a fist to about the size of a watermelon. Its muscle contracts in labour and, after delivery, clamps down on the placental site to limit bleeding.","",0),
 ('amn','Amniotic fluid',(224,440),(96,520),"Fluid in the amniotic sac that cushions the baby and allows movement for limb and lung growth. After the second trimester it is mostly fetal urine. Too little (oligohydramnios) points to renal agenesis or leaking membranes and can cause pulmonary hypoplasia; too much (polyhydramnios) points to swallowing problems such as esophageal atresia.","",0),
 ('baby','Baby (fetus)',(340,610),(250,720),"Shown head down (vertex), the usual position near term. The baby is attached to the mother only through the cord: its blood and the mother’s blood stay in separate vessels.","",0),
 ('cx','Cervix',(436,842),(560,930),"The neck of the uterus, closed and firm during pregnancy. It softens and opens (dilates) in labour so the baby’s head can pass into the vagina.","",0),
]
# Baby (flow) view pins. t may be {'_':default, state:text}
BABY=[
 ('svc','Superior vena cava',(404,330),(185,335),"Brings low-oxygen blood (about 40% saturated) back from the head and arms to the right atrium. Most of it goes down through the tricuspid valve into the right ventricle and out the pulmonary trunk.","",0),
 ('fo','Foramen ovale (shunt)',(424,436),(185,430),
  S(fetus="An opening in the atrial septum (shown schematically; it lies behind the great vessels, see the “Inside the heart” tab). Right atrial pressure is higher than left, so the better-oxygenated IVC stream flows right to left across a flap into the left atrium, then to the left ventricle, heart and brain.",
    birth="At birth, left atrial pressure rises (more blood returns from the lungs) and right atrial pressure falls, so the flap is pushed shut. Functional closure is within minutes to hours; anatomic fusion takes weeks to months.",
    pda="Closed after birth: left atrial pressure is higher than right.",
    pphn="Right-sided pressure is still high, so blood keeps crossing right to left, adding low-oxygen blood to the left heart."),
  "Fossa ovalis. About 1 in 4 adults keeps a probe-patent foramen ovale; a persistent opening can allow paradoxical emboli.",0),
 ('ra','Right atrium',(388,452),(185,525),"Receives the SVC and the IVC. The Eustachian valve and the edge of the atrial septum (crista dividens) steer the well-oxygenated IVC stream across the foramen ovale toward the left atrium; the SVC stream goes mainly down to the right ventricle.","",0),
 ('ivc','Inferior vena cava',(390,510),(185,620),"Carries two streams: low-oxygen blood from the legs and gut (about 40%) and well-oxygenated blood from the ductus venosus. Their mixture is about 70% saturated when it enters the right atrium.","",0),
 ('dv','Ductus venosus (shunt)',(404,578),(185,715),"Shunts part of the umbilical vein blood past the liver straight into the IVC so well-oxygenated blood reaches the heart quickly. Teaching texts often say about half; the fraction varies with gestational age (more early, less near term), so treat it as approximate.","Closes within days to weeks and becomes the ligamentum venosum.",1),
 ('uv','Umbilical vein',(413,892),(185,815),"ONE vein carries the most oxygenated blood in the fetus (about 80% saturated) from the placenta to the baby. It enters at the umbilicus and runs up to the liver.","Becomes the ligamentum teres (round ligament of the liver).",0),
 ('plac','Placenta',(430,1040),(185,1040),"Where the baby gets oxygen and nutrients and gets rid of CO₂ and waste. Maternal and fetal blood run side by side but do not mix. It is a low-resistance circuit, so fetal systemic resistance is low while the placenta is attached.","Delivered after the baby; clamping the cord removes this circuit and systemic resistance rises.",0),
 ('arch','Aortic arch',(470,356),(715,300),"The left ventricle ejects the blood that crossed the foramen ovale into the ascending aorta. It feeds the coronary arteries and, through the arch branches, the head and arms (about 65% saturated), the best oxygen available in the fetus apart from the umbilical vein.","",0),
 ('da','Ductus arteriosus (shunt)',(498,398),(715,395),
  S(fetus="A wide vessel joining the pulmonary trunk to the aorta beyond the arch branches. Because lung resistance is high, most right ventricular output (about 90%) crosses it right to left and bypasses the lungs. Prostaglandin E2 and low oxygen keep it open.",
    birth="Oxygen rises and prostaglandin E2 falls, so the duct constricts over the first hours to days. Here it is closing.",
    pda="The duct has stayed open. Now lung resistance is low and aortic pressure is high, so blood flows LEFT to RIGHT (aorta to pulmonary artery): extra flow to the lungs.",
    pphn="The duct is open and lung resistance is still high, so blood flows right to left. The foot (post-ductal) is less saturated than the right hand (pre-ductal)."),
  "Becomes the ligamentum arteriosum. Indomethacin or ibuprofen helps close a PDA; prostaglandin E1 keeps it open in duct-dependent lesions.",0),
 ('pt','Right ventricle and pulmonary trunk',(436,470),(715,490),
  S(fetus="The right ventricle receives mainly SVC blood and pumps into a high-resistance lung bed, so only about 10% of its output goes to the lungs (higher late in gestation); the rest crosses the ductus. In the fetus the right ventricle does more work than the left, which is why the newborn right ventricle is thick.",
    birth="After birth, lung resistance falls, so the right ventricle now sends all of its output through the lungs.",
    pda="Lung resistance is low, so the right ventricle’s output goes to the lungs, plus extra flow coming back through the open duct.",
    pphn="Lung resistance is still high, so the right ventricle pushes blood through the duct (right to left) instead of through the lungs."),
  "",1),
 ('lung','Lungs',(556,490),(715,585),
  S(fetus="Filled with fluid, not air, so they are not used for gas exchange, and their vessels are tightly constricted (high resistance). They receive only a small share of blood.",
    _="The first breaths push out the fluid, oxygen rises and the lung vessels open. Blood flow to the lungs rises many-fold (roughly 8 to 10 fold)."),"",1),
 ('lv','Left ventricle',(482,505),(715,680),"Supplies the heart, brain and arms in the fetus with blood that crossed the foramen ovale. After birth it must work against higher systemic resistance, so its wall thickens over the first weeks.","",0),
 ('dao','Descending aorta',(522,600),(715,775),"Blood from the ductus mixes with aortic blood here (about 58% saturated) and feeds the lower body and the two umbilical arteries.","",0),
 ('ua','Umbilical arteries (2)',(458,830),(715,870),"TWO arteries carry the least-oxygenated blood (about 58%) from the fetus back to the placenta. A single umbilical artery (2-vessel cord) is linked with renal and other anomalies.","Become the medial umbilical ligaments.",0),
]
HEART=[
 ('svc','Superior vena cava',(285,170),(75,100),"Low-oxygen blood (about 40%) from the head and arms enters the top of the right atrium.","",0),
 ('rpa','Pulmonary artery branches',(190,272),(75,205),"The branches to the lungs are small in the fetus: high lung resistance means only a small share of the right ventricular output goes this way.","",1),
 ('fo','Foramen ovale (shunt)',(418,362),(75,310),
  S(fetus="An opening in the atrial septum. The better-oxygenated IVC stream is steered across it, right to left, into the left atrium (schematic: the opening lies behind the great vessels in this view).",
    birth="Closed: left atrial pressure now exceeds right, so the flap is pushed shut.",
    pda="Closed: left atrial pressure exceeds right.",
    pphn="Right-sided pressure is still high, so blood keeps crossing right to left."),
  "Fossa ovalis. About 1 in 4 adults has a probe-patent foramen ovale.",0),
 ('ra','Right atrium',(255,440),(75,420),"Receives the SVC and IVC (about 62% mixed saturation in the fetus). Part of the IVC stream crosses the foramen ovale; the rest, with the SVC blood, goes to the right ventricle.","",0),
 ('rv','Right ventricle',(300,650),(75,575),"Pumps mostly SVC blood into the pulmonary trunk (about 50% saturated). In the fetus it supplies the lower body through the ductus.","",0),
 ('ivc','Inferior vena cava',(275,780),(75,760),"Mixed blood about 70% saturated (ductus venosus blood plus low-oxygen blood from the lower body). It runs behind the ventricles to enter the lower right atrium.","",0),
 ('arch','Aortic arch and branches',(690,150),(830,95),"The arch branches carry the best-oxygenated blood available (about 65%) to the head, arms and heart, because the left ventricle is filled by the stream that crossed the foramen ovale.","",0),
 ('da','Ductus arteriosus (shunt)',(642,238),(830,205),
  S(fetus="Joins the pulmonary trunk to the aorta beyond the arch branches. Blood flows right to left (lung resistance is high), bypassing the lungs.",
    birth="Constricting over the first hours to days as oxygen rises and prostaglandin E2 falls.",
    pda="Still open. Blood now flows left to right (aorta to pulmonary trunk), so the lungs get too much flow.",
    pphn="Open, with blood flowing right to left: pre-ductal (right hand) saturation is higher than post-ductal (foot)."),
  "Becomes the ligamentum arteriosum.",0),
 ('pt','Pulmonary trunk',(520,262),(830,310),"Carries right ventricular output upward. In the fetus about 90% of it is diverted through the ductus arteriosus to the descending aorta.","",1),
 ('pv','Pulmonary veins',(725,408),(830,415),"Return blood from the lungs to the left atrium. In the fetus this is only a trickle; after birth it becomes the whole output of the right ventricle.","",0),
 ('la','Left atrium',(560,380),(830,520),"Receives the blood that crossed the foramen ovale plus the small lung return. After birth it receives all of the lung blood, so its pressure rises and shuts the foramen.","",0),
 ('lv','Left ventricle',(610,640),(830,650),"Pumps the foramen-ovale stream into the ascending aorta to supply the heart and brain.","",0),
]
def conv(img,rows):
    w,h=IM[img]['w'],IM[img]['h']; out=[]
    for r in rows:
        i,n,at,bd,t,aft,rv=r
        out.append({'id':i,'n':n,'at':[round(at[0]/w*100,2),round(at[1]/h*100,2)],'badge':[round(bd[0]/w*100,2),round(bd[1]/h*100,2)],'t':t,'after':aft,'rv':rv})
    return out
M={'id':'fetal','version':1,'style':'textbook-sepia-v1','images':IM,
   'views':{'mom':{'img':'mom','pins':conv('mom',MOM)},'baby':{'img':'baby','pins':conv('baby',BABY)},'heart':{'img':'heart','pins':conv('heart',HEART)}}}
json.dump(M,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print(OUT,os.path.getsize(OUT),'bytes')
