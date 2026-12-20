/* Illustrated cardiology figures: fetal circulation (textbook raster art + SVG vessel overlay + numbered pins) and the cord/placenta zoom. Art: AI-generated base images (figpipeline/), vessels/arrows/shunt markers drawn in code. */
(function(){const PA=window.PrismArt;
const cordPath=(x0,y0,y1,A,per,ph)=>{let p='',n=26;for(let i=0;i<=n;i++){const y=y0+(y1-y0)*i/n,x=x0+A*Math.sin(2*Math.PI*(y-y0)/per+ph);p+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}return p};
/* saturation tables per state (clinician review pending: typical teaching values, vary by source) */
const SAT={
 fetus:{UV:80,DV:80,LIVBR:72,IVCL:40,IVCU:70,SVC:40,RA:62,RV:50,PA:50,PAB:50,PV:50,LA:66,LV:66,AAo:66,HEAD:66,DA:58,DAo:58,UA:58,LOW:58,FO:66},
 birth:{IVCL:70,IVCU:70,SVC:70,RA:70,RV:70,PA:70,PAB:70,PV:98,LA:98,LV:98,AAo:98,HEAD:98,DA:98,DAo:98,UA:98,LOW:98,FO:98},
 pda:{IVCL:70,IVCU:70,SVC:70,RA:70,RV:70,PA:84,PAB:84,PV:98,LA:98,LV:98,AAo:98,HEAD:98,DA:98,DAo:98,UA:98,LOW:98,FO:98},
 pphn:{IVCL:70,IVCU:70,SVC:70,RA:70,RV:70,PA:70,PAB:70,PV:98,LA:84,LV:84,AAo:84,HEAD:84,DA:70,DAo:74,UA:74,LOW:74,FO:70}};
const V=(id,d,s,w,o)=>PA.vs(Object.assign({id,d,s,w},o||{}));
const ring=(x,y,r,on)=>on?`<g class="shn"><circle class="shunt" cx="${x}" cy="${y}" r="${r}"/><circle class="shunt2" cx="${x}" cy="${y}" r="${r}"/></g>`:'';
const closedBar=(x1,y1,x2,y2,id)=>`<g data-v="${id}"><path d="${'M'+x1+' '+y1+' L'+x2+' '+y2}" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="${'M'+x1+' '+y1+' L'+x2+' '+y2}" stroke="#6b6b7b" stroke-width="7" stroke-linecap="round"/></g>`;
const flags=st=>{const s=st.state;return{fet:s==='fetus',pdaOpen:s==='pda'||s==='pphn'||s==='fetus',daRev:s==='pda',foOpen:s==='fetus'||s==='pphn',paw:(s==='fetus'||s==='pphn')?8:16}};
const sat0=(S,k,d)=>S[k]==null?d:S[k];
/* ---------- raster overlay: whole baby (864 x 1152) ---------- */
function drawBaby(st){const S=SAT[st.state],F=flags(st),g=!F.fet;let o='';
  const UVs=sat0(S,'UV',80),UAs=S.UA;
  /* lungs: pulmonary artery branches */
  o+=V('pa','M440 424 C410 392 372 388 346 414',S.PAB,F.paw,{arrow:1})+V('pa','M472 404 C500 406 530 420 552 442',S.PAB,F.paw,{arrow:1,rev:F.daRev});
  /* veins */
  o+=V('ivcl','M385 745 C372 700 372 640 376 600 C380 562 388 542 392 524',S.IVCL,10);
  o+=V('ivcu','M392 524 C390 508 388 496 386 480',S.IVCU,14,{arrow:1});
  o+=V('svc','M404 300 C404 332 402 372 398 408',S.SVC,15,{arrow:1});
  /* cord: vein up, arteries down, then liver branches and ductus venosus */
  o+=V('uv','M436 990 C434 955 414 925 412 890 C410 852 428 832 430 792 C432 752 444 735 444 700 C442 672 424 666 420 642 L416 622',UVs,9,{gone:g});
  o+=V('ua','M478 722 C462 728 458 736 458 748 C458 770 448 790 446 802 C444 830 428 850 428 890 C428 930 442 955 444 990',UAs,9,{gone:g,rev:true});
  o+=V('livbr','M416 618 C380 612 344 598 322 574',sat0(S,'LIVBR',72),8,{gone:g})+V('livbr','M418 614 C450 606 482 596 506 580',sat0(S,'LIVBR',72),8,{gone:g});
  o+=V('dv','M414 612 C408 590 400 552 392 524',sat0(S,'DV',80),12,{gone:g,arrow:!g});
  /* heart: chambers tinted, then vessels */
  o+=PA.ch('ra','M372 436 C372 418 390 412 402 424 C412 436 410 462 396 474 C382 478 372 458 372 436 Z',S.RA);
  o+=PA.ch('rv','M410 466 C420 452 446 450 456 466 C464 486 452 510 436 520 C420 508 408 486 410 466 Z',S.RV);
  o+=PA.ch('lv','M452 470 C470 452 494 460 500 482 C504 508 490 528 476 540 C462 522 448 496 452 470 Z',S.LV);
  o+=PA.ch('la','M470 412 C480 404 496 410 496 424 C494 436 480 440 470 432 Z',S.LA);
  o+=V('rvpa','M432 474 C432 446 446 416 470 402',S.PA,14);
  o+=V('aao','M478 520 C464 490 450 462 440 428 C432 402 430 376 438 362 C452 346 480 352 492 372',S.AAo,14);
  o+=V('head','M452 358 C454 338 452 320 450 296',S.HEAD,12,{arrow:1});
  o+=V('dao','M492 372 C506 392 512 420 516 452 C522 504 528 562 522 640 C516 688 496 712 478 722',S.DAo,13);
  /* ductus arteriosus (shunt) */
  if(F.pdaOpen)o+=V('da','M472 402 C484 392 498 392 508 404',S.DA,F.daRev?11:13,{rev:F.daRev});
  else o+=V('da','M472 402 C484 392 498 392 508 404',60,6,{gone:true});
  /* shunt markers + foramen ovale */
  o+=ring(488,398,17,F.pdaOpen);
  o+=ring(402,568,18,F.fet);
  if(F.foOpen)o+=ring(426,436,17,1)+V('fo','M404 438 C416 428 436 428 450 440',S.FO,9,{arrow:1});else o+=closedBar(426,424,426,448,'fo');
  return o}
/* ---------- raster overlay: inside the heart (900 x 900) ---------- */
function drawHeart(st){const S=SAT[st.state],F=flags(st),g=!F.fet;let o='';
  const t=(id,cx,cy,r,s)=>`<circle data-v="${id}" class="chm" cx="${cx}" cy="${cy}" r="${r}" fill="${PA.sat(s)}"/>`;
  o+=t('ra',272,402,86,S.RA)+t('la',545,392,82,S.LA);
  /* venous inflow */
  o+=V('svc','M285 96 L285 296',S.SVC,30,{arrow:1});
  o+=V('ivcu','M275 826 L275 712',S.IVCU,30);
  o+=V('ivcu','M275 712 C262 650 262 570 270 500',S.IVCU,14,{arrow:1,gone:false});
  /* right heart */
  o+=V('ra','M268 480 C262 540 285 600 320 650',S.RV,15,{arrow:1});
  o+=V('rv','M390 720 C418 640 428 540 430 430',S.RV,18);
  o+=V('pa','M430 430 C440 372 470 312 520 274 C556 248 606 240 650 234',S.PA,26);
  o+=V('pa','M402 296 C350 300 270 292 200 276 C170 272 142 276 126 286',S.PAB,F.paw+4,{arrow:1,rev:F.daRev});
  /* pulmonary veins to LA, left heart */
  o+=V('pv','M746 404 C716 404 680 402 636 402',S.PV,15,{arrow:1})+V('pv','M746 436 C716 436 680 430 636 426',S.PV,15,{arrow:1});
  o+=V('lv','M548 470 C540 540 545 610 566 690',S.LV,18,{arrow:1});
  o+=V('aao','M548 690 C534 600 506 520 484 446',S.AAo,22);
  o+=V('aao','M484 446 C470 400 420 330 396 272',S.AAo,12,{gone:false,dash:1});
  o+=V('aao','M396 272 C382 200 434 116 530 112 C620 110 692 150 693 240 C694 340 700 440 700 540',S.AAo,26);
  [[412,120,404,52],[492,112,490,40],[562,112,562,46],[610,118,606,62]].forEach(a=>o+=V('head','M'+a[0]+' '+a[1]+' L'+a[2]+' '+a[3],S.HEAD,13,{arrow:1}));
  /* ductus arteriosus */
  if(F.pdaOpen)o+=V('da','M596 240 C636 236 668 232 696 224',S.DA,F.daRev?20:26,{rev:F.daRev});
  else o+=V('da','M596 240 C636 236 668 232 696 224',60,10,{gone:true});
  o+=ring(646,234,26,F.pdaOpen);
  /* foramen ovale */
  if(F.foOpen)o+=ring(418,362,24,1)+V('fo','M340 372 C378 356 420 356 486 380',S.FO,13,{arrow:1});else o+=closedBar(418,326,418,396,'fo');
  return o}
const gauge=(x,y,l,v,lo,hi)=>'';
/* shared pieces */
const pick=(t,state)=>typeof t==='string'?t:(t[state]||t._||'');
const mkParts=(M,key)=>{const vw=M.views[key],im=M.images[vw.img];return vw.pins.map(p=>({n:p.n,px:p.at[0]*im.w/100,py:p.at[1]*im.h/100,bx:p.badge[0]*im.w/100,by:p.badge[1]*im.h/100,t:st=>pick(p.t,st.state),after:p.after||'',rv:p.rv}))};
const stepsF=(b)=>[
 {t:'The placenta oxygenates the blood',d:'Oxygen and nutrients cross from mother to baby. Blood leaves the placenta in the umbilical vein at about 80% saturation, the highest of anywhere in the fetus.',hl:['uv'],b:b[0]},
 {t:'Umbilical vein to the liver, with a shortcut',d:'Part of the blood supplies the liver; the rest takes the ductus venosus shortcut straight toward the heart.',hl:['uv','dv','livbr'],b:b[1]},
 {t:'Ductus venosus to the IVC to the right atrium',d:'The oxygenated stream mixes with low-oxygen blood from the lower body (about 70% in the IVC) and enters the right atrium.',hl:['dv','ivcu','ra'],b:b[2]},
 {t:'Across the foramen ovale to the left side',d:'The IVC stream is steered across the foramen ovale into the left atrium, then the left ventricle, then the ascending aorta. The heart and brain get the best-oxygenated blood.',hl:['fo','la','lv','aao','head'],b:b[3]},
 {t:'SVC blood goes to the right ventricle and pulmonary trunk',d:'Low-oxygen blood from the head (about 40%) returns by the SVC, enters the right atrium, and passes the tricuspid valve into the right ventricle.',hl:['svc','ra','rv','rvpa','pa'],b:b[4]},
 {t:'Across the ductus arteriosus, bypassing the lungs',d:'Lung resistance is high, so about 90% of the right ventricular output crosses the ductus arteriosus into the descending aorta, beyond the arteries to the head.',hl:['pa','rvpa','da','dao'],b:b[5]},
 {t:'Down the aorta and back to the placenta',d:'The descending aorta supplies the lower body, and the two umbilical arteries carry the least-oxygenated blood (about 58%) back to the placenta to pick up oxygen again.',hl:['dao','ua'],b:b[6]}];
const STATES=[
 {id:'fetus',label:'Before birth',desc:'The fetus: the placenta is the lung, lung resistance is high and the three shunts are open.'},
 {id:'birth',label:'After first breaths',desc:'Cord clamped, lungs inflated: lung resistance falls, body resistance rises, left atrial pressure exceeds right, and the shunts close.'},
 {id:'pda',label:'PDA',desc:'The ductus did not close. After resistance falls, blood runs left to right from aorta to lungs: pulmonary overcirculation.'},
 {id:'pphn',label:'PPHN',desc:'Lung resistance stays high after birth (persistent pulmonary hypertension): blood shunts right to left at the foramen and the ductus.'}];
const legend=st=>{const S=SAT[st.state];return `<span class="art-key"><b>Right hand ≈${S.HEAD}%</b> · <b>Foot ≈${S.DAo}%</b>${S.HEAD-S.DAo>=5?' (foot is lower)':''}</span><span>Oxygen saturation:</span><span class="grad" style="background:linear-gradient(90deg,${PA.sat(35)},${PA.sat(60)},${PA.sat(80)})"></span><span>≈35% → 60% → 80%+</span><span>Dots move with the flow</span><span><i style="background:var(--mu);opacity:.5"></i>Closed or not in use</span><span><svg width="18" height="18" viewBox="-11 -11 22 22" aria-hidden="true"><circle r="8" fill="none" stroke="#2b2b3d" stroke-width="2" stroke-dasharray="4 3"/></svg>Dashed ring = fetal shunt</span>`};
/* ---------- Views 4 and 5: cord cross-section and placental villus (raster art + animated overlay + pins) ---------- */
const CORD={src:'/fig/cord-xs.webp?v=1',w:1024,h:1024,alt:'Cross-section of the umbilical cord: two thick-walled arteries and one large thin-walled vein in Wharton’s jelly'};
const VIL={src:'/fig/villus.webp?v=1',w:1024,h:1024,alt:'A placental villus: fetal capillaries inside a branching villus bathed in maternal blood'};
const pinList=(A,im)=>PA.layoutPins(A.map(p=>Object.assign({},p)),im.w,im.h,42,108).map(p=>({n:p.n,px:p.px,py:p.py,bx:p.bx,by:p.by,t:(t=>()=>t)(p.t),after:p.after||''}));
const CP=[
 {n:'Umbilical vein (1 of 3)',px:510,py:770,t:'One large vein with a thin wall. It carries the MOST oxygenated blood in the fetus (about 80% saturated) from the placenta to the baby.',after:'Becomes the ligamentum teres.'},
 {n:'Umbilical artery (2 of 3)',px:790,py:360,t:'Two small, thick-walled arteries (this is the first). They carry the baby’s LEAST oxygenated blood to the placenta. “Single umbilical artery” (only one) occurs in about 1% of births and warrants a look for kidney and heart anomalies.',after:'Become the medial umbilical ligaments.'},
 {n:'Umbilical artery (3 of 3)',px:262,py:330,t:'The second artery. Its thick muscular wall (the pink ring) lets it pulse and clamp down after birth, which helps stop bleeding from the cord.',after:'Becomes a medial umbilical ligament.'},
 {n:'Wharton’s jelly',px:200,py:560,t:'A soft, gelatinous tissue that surrounds and protects the vessels so the cord does not kink or get squeezed.'},
 {n:'Amnion (outer covering)',px:925,py:520,t:'A thin, shiny membrane covers the cord. A term cord is about 50 to 60 cm long and 1 to 2 cm across.'}];
function drawCord(st){const A=PA.sat(58),Vn=PA.sat(80);let o='';
  o+='<g data-v="cuv" class="beat"><ellipse cx="510" cy="642" rx="170" ry="140" fill="'+Vn+'" fill-opacity=".5"/></g><ellipse class="ping" cx="510" cy="642" rx="150" ry="120" stroke="'+Vn+'" stroke-width="9"/>';
  o+='<g data-v="cua" class="beat"><circle cx="350" cy="330" r="64" fill="'+A+'" fill-opacity=".55"/><circle cx="695" cy="360" r="64" fill="'+A+'" fill-opacity=".55"/></g><circle class="ping" cx="350" cy="330" r="56" stroke="'+A+'" stroke-width="9"/><circle class="ping" cx="695" cy="360" r="56" stroke="'+A+'" stroke-width="9" style="animation-delay:-.4s"/>';
  o+='<text class="tag" x="510" y="640" text-anchor="middle" font-size="40">≈80% O₂</text><text class="tag" x="510" y="690" text-anchor="middle" font-size="34">toward the baby</text>';
  o+='<text class="tag" x="350" y="340" text-anchor="middle" font-size="34">≈58%</text><text class="tag" x="695" y="370" text-anchor="middle" font-size="34">≈58%</text>';
  o+='<text class="tag" x="512" y="990" text-anchor="middle" font-size="34">Arteries: away from the baby · Vein: to the baby</text>';
  return o}
const viewCord={id:'cord',label:'Inside the cord',vb:'0 0 1024 1024',img:CORD,pin:1,alt:CORD.alt+'. Numbered pins are buttons.',
 look:'A slice across the umbilical cord. Two small thick-walled ARTERIES (top) carry oxygen-poor blood away from the baby; one large thin-walled VEIN (bottom) brings oxygen-rich blood back. Wharton’s jelly cushions them. Colors show oxygen saturation; the glow pulses with the heartbeat.',
 draw:drawCord,parts:pinList(CP,CORD),hint:'Tap a number for what it is and what it becomes after birth.',
 legend:()=>`<span><i style="background:${PA.sat(80)}"></i>Vein: best oxygen (≈80%)</span><span><i style="background:${PA.sat(58)}"></i>Arteries: oxygen-poor (≈58%)</span><span>“Two arteries, one vein”: remember AVA, 2 arteries and 1 vein</span>`};
const VP=[
 {n:'Villus (fetal tissue)',px:560,py:110,t:'A finger-like branch of fetal tissue. Thousands of villi give the placenta a huge surface for exchange.'},
 {n:'Baby’s capillaries',px:265,py:255,t:'Tiny fetal vessels inside a villus. Umbilical arteries bring blood in, and the umbilical vein takes oxygenated blood out. The barrier is only a few cell layers thick.'},
 {n:'Thin barrier',px:130,py:345,t:'Only a thin barrier separates the two bloodstreams. Oxygen, glucose, amino acids, IgG and many drugs cross; the bloodstreams themselves do not mix (unless there is a bleed, e.g. fetomaternal hemorrhage).'},
 {n:'Fetal artery (blue) in',px:455,py:470,t:'Branches of the two umbilical arteries bring the baby’s oxygen-poor blood (about 58%) into the villus.'},
 {n:'Fetal vein (red) out',px:565,py:470,t:'Oxygenated blood (about 80%) collects into the umbilical vein and returns to the baby.'},
 {n:'Mother’s blood (intervillous space)',px:790,py:690,t:'Maternal blood spurts in from spiral arteries and bathes the villi. Hemoglobin F in fetal blood binds oxygen more tightly than adult hemoglobin, so oxygen moves from mother to baby.'},
 {n:'Mother’s spiral artery',px:515,py:930,t:'The maternal artery that squirts blood into the pool around the villi. The two bloodstreams run side by side but do not mix.'}];
function drawVil(st){let o='';
  o+=PA.vs({id:'min',d:'M515 990 C470 930 560 900 515 840 C490 800 530 770 515 720',s:92,w:22});
  o+=PA.vs({id:'min',d:'M515 720 C440 690 340 690 250 730',s:92,w:16,arrow:1})+PA.vs({id:'min',d:'M515 720 C600 690 700 690 790 730',s:92,w:16,arrow:1});
  o+=PA.vs({id:'mout',d:'M120 560 C100 650 105 740 140 820',s:62,w:14,arrow:1})+PA.vs({id:'mout',d:'M900 560 C925 650 920 740 890 820',s:62,w:14,arrow:1});
  o+=PA.vs({id:'fua',d:'M470 560 C470 500 470 440 440 380 C410 320 380 290 330 250',s:58,w:11})+PA.vs({id:'fua',d:'M470 520 C400 470 300 430 190 380',s:58,w:11})+PA.vs({id:'fua',d:'M485 470 C520 400 540 260 560 150',s:58,w:11});
  o+=PA.vs({id:'fuv',d:'M200 410 C300 460 410 510 540 540',s:80,w:11,rev:false})+PA.vs({id:'fuv',d:'M345 275 C400 330 440 400 500 470 C520 500 530 530 530 570',s:80,w:11})+PA.vs({id:'fuv',d:'M600 150 C585 270 560 400 535 470',s:80,w:11});
  o+=PA.vs({id:'fuv',d:'M530 570 L530 700',s:80,w:16,rev:false});
  /* gas exchange: O2 into the villus, CO2 out */
  o+='<g data-v="xchg"><g class="bob">'+PA.vs({id:'o2',d:'M170 560 C190 520 210 480 235 450',s:92,w:13,arrow:1})+PA.vs({id:'o2',d:'M830 540 C800 500 770 470 735 440',s:92,w:13,arrow:1})+'</g>'+PA.vs({id:'co2',d:'M360 440 C330 480 300 520 275 550',s:42,w:13,arrow:1})+PA.vs({id:'co2',d:'M690 330 C720 360 750 395 770 430',s:42,w:13,arrow:1})+'</g>';
  o+='<text class="tag" x="60" y="620" font-size="38">O₂ + food in</text><text class="tag" x="705" y="300" font-size="38">CO₂ + waste out</text>';
  return o}
const viewVillus={id:'villus',label:'Placental exchange',vb:'0 0 1024 1024',img:VIL,pin:1,alt:VIL.alt+'. Numbered pins are buttons.',
 look:'A close-up of one placental villus. The baby’s tiny vessels (inside the finger-like villus) sit in a pool of the mother’s blood. Oxygen and food pass from mother to baby, and carbon dioxide and waste pass back, across a very thin barrier. The two bloods never mix.',
 draw:drawVil,parts:pinList(VP,VIL),hint:'Tap a number for what it does.',
 steps:()=>[{t:'Mother’s blood spurts in',d:'A maternal spiral artery fills the pool (the intervillous space) around the villi with oxygen-rich blood.',hl:['min'],b:[515,880]},
  {t:'Gases and food cross',d:'Oxygen, glucose and amino acids cross to the baby; carbon dioxide and waste cross to the mother. Fetal hemoglobin grabs oxygen tightly.',hl:['xchg','o2','co2'],b:[170,610]},
  {t:'Baby’s arteries bring blood in',d:'The umbilical arteries branch into the villus, carrying blood with about 58% oxygen.',hl:['fua'],b:[470,610]},
  {t:'Baby’s vein takes oxygenated blood out',d:'Freshly oxygenated blood (about 80%) gathers into the umbilical vein and returns to the baby.',hl:['fuv'],b:[600,640]}],
 legend:()=>`<span><i style="background:${PA.sat(92)}"></i>Mother’s blood in</span><span><i style="background:${PA.sat(58)}"></i>Baby’s artery</span><span><i style="background:${PA.sat(80)}"></i>Baby’s vein (oxygenated)</span><span>Dots show the direction of flow</span>`};
const look={fetus:'A baby before birth, seen from the front with the chest and belly opened. Color shows how much oxygen the blood carries: red is high, blue is low. Vessels are drawn on top of the anatomy (some really lie behind organs). Dashed rings mark the three fetal shunts. The cord at the bottom connects to the placenta.',birth:'The same baby a few minutes after birth: the cord is clamped (grey), the lungs have air in them, and blood now goes through the lungs. The shunts are closing.',pda:'After birth, but the ductus arteriosus is still open. Red blood flows backwards from the aorta into the lung circulation.',pphn:'After birth, but the lung vessels stay tight. Blue blood is forced across the foramen ovale and the ductus, so the baby is blue and the foot is bluer than the right hand.'};
const lookH={fetus:'The heart opened from the front, with the great vessels. Blood from the venae cavae enters the right atrium; part of it crosses the foramen ovale to the left side, and most right-sided blood skips the lungs through the ductus arteriosus into the aorta. Schematic: shunt openings are drawn over the art.',birth:'After the first breaths: lung blood returns to the left atrium, the foramen ovale is pushed shut and the ductus is closing.',pda:'The ductus is still open, and lung resistance is low, so blood runs from aorta to pulmonary trunk (left to right).',pphn:'Lung resistance is still high: blood crosses the foramen ovale and the ductus right to left.'};
PA.manifestFig('fetal','/fig/fetal.json?v=1',M=>{
 const im=k=>M.images[M.views[k].img];
 const viewMother={id:'mom',label:'Mother & baby',vb:'0 0 '+im('mom').w+' '+im('mom').h,img:im('mom'),pin:1,alt:im('mom').alt,
  look:'A pregnant mother seen from the side. The baby floats in fluid inside the uterus and is connected to the placenta by the cord. Mother’s blood and the baby’s blood run next to each other in the placenta but never mix.',
  draw:()=>'',parts:mkParts(M,'mom'),hint:'Tap a number to learn what it does for the baby.',
  legend:()=>`<span><i style="background:${PA.sat(92)}"></i>Mother’s blood is oxygen-rich going in</span><span><i style="background:${PA.sat(80)}"></i>Baby’s vein: best oxygen (≈80%)</span><span><i style="background:${PA.sat(58)}"></i>Baby’s arteries: ≈58%</span>`};
 const viewFlow={id:'flow',label:'Blood flow & birth',vb:'0 0 '+im('baby').w+' '+im('baby').h,img:im('baby'),pin:1,alt:im('baby').alt+'. Colored vessels show oxygen saturation. Numbered pins are buttons.',
  look:st=>look[st.state],states:STATES,draw:drawBaby,parts:mkParts(M,'baby'),legend,
  steps:()=>stepsF([[450,900],[400,600],[392,500],[426,436],[404,380],[498,396],[452,820]]),stepIf:st=>st.state==='fetus',nosteps:()=>'Switch to “Before birth” to follow the blood step by step.',
  hint:'Tap a number for what it does and what it becomes after birth.'};
 const viewHeart={id:'heart',label:'Inside the heart',vb:'0 0 '+im('heart').w+' '+im('heart').h,img:im('heart'),pin:1,alt:im('heart').alt+'. Colored vessels show oxygen saturation. Numbered pins are buttons.',
  look:st=>lookH[st.state],states:STATES,draw:drawHeart,parts:mkParts(M,'heart'),legend,
  steps:()=>stepsF([[300,860],[480,720],[275,600],[418,362],[285,200],[646,238],[700,500]]).map((s,i)=>s),stepIf:st=>st.state==='fetus',nosteps:()=>'Switch to “Before birth” to follow the blood step by step.',
  hint:'Tap a number for what it does and what it becomes after birth.'};
 return{id:'fetal',ico:'❤️',name:'Fetal circulation',sum:'How a baby gets oxygen before birth, and what changes in the first breaths. Switch between the fetus and the newborn.',views:[viewMother,viewFlow,viewHeart,viewCord,viewVillus],
 pearls:['Fetus: 3 shunts (ductus venosus, foramen ovale, ductus arteriosus). 1 umbilical vein (most oxygenated, ~80%), 2 umbilical arteries (least).','Right to left shunting happens because lung resistance is high; at birth lung resistance falls and body resistance rises, reversing the pressure gradients.','Pre-ductal (right hand) SpO₂ higher than post-ductal (foot) by more than 5 to 10 points suggests PPHN or duct-dependent right-to-left shunting.'],
 chk:{q:'A cyanotic term newborn has right-hand SpO₂ 92% and foot SpO₂ 78%, with a clear chest film and a loud single S2. Which fetal structure is carrying the right-to-left shunt below the aortic arch?',o:['Ductus arteriosus','Ductus venosus','Umbilical vein','Foramen ovale only'],a:0,w:'Post-ductal desaturation means blood is entering the aorta beyond the left subclavian from the pulmonary artery through the ductus arteriosus, as in PPHN. A foramen ovale shunt would lower pre- and post-ductal saturations equally.'},
 src:[['AAP Pediatrics in Review: Fetal circulation'],['Neonatal Resuscitation Program 8th ed.'],['Fetal and neonatal physiology (standard textbooks)']],
 review:'Original textbook-style illustration (AI-generated base art with vessels, arrows and shunt markers drawn on top). Saturation percentages are typical teaching values (umbilical vein ≈80%, SVC ≈40%, descending aorta ≈58%) and differ between sources. Vessel paths are schematic. Items marked “clinician review pending” (shunt fractions, lung flow share) are approximate.'}});
window.PRISM_ART_CARDS=1})();
