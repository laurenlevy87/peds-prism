/* Heart atlas: normal heart and 10 congenital lesions. Original art; one parametric drawing, many variants. */
(function(){const PA=window.PrismArt;
const MAPF=v=>35+(v-60)*1.125;               /* atlas colour scale: 60% (blue) to 100% (red) */
const NORM={SVC:75,IVC:75,RA:75,RV:75,PA:75,PAB:75,PV:98,LA:98,LV:98,AAo:98,DAo:98};
const mk=(o)=>Object.assign({},NORM,o);
/* each lesion: id,name,type,sat(state),draw-mods, parts overrides, info */
const L={};
const add=(o)=>{L[o.id]=o};
add({id:'normal',tab:'Normal heart',name:'Normal heart',type:'normal',
 look:'A healthy heart seen from the front. Low-oxygen (blue) blood comes back from the body to the right side and goes to the lungs. Oxygen-rich (red) blood returns from the lungs to the left side and goes out to the body.',
 sat:()=>mk({}),
 info:{shunt:'None. Two circuits in series: right side to lungs, left side to body.',cx:'Not cyanotic',mur:'None (a soft, vibratory “Still’s” murmur is common in healthy children).',loc:['pul','tri'],xr:'Normal heart size and lung markings.',tx:'Nothing needed.',pearl:'Normal oxygen saturations: right heart ≈70 to 75%; left heart and aorta ≥95%. Any step-up in saturation inside the right heart (RA, RV, PA) means a left-to-right shunt.'},
 steps:[{t:'Body to right atrium',d:'Low-oxygen blood returns by the SVC (head, arms) and IVC (trunk, legs) into the right atrium.',hl:['svc','ivc','ra']},{t:'Right ventricle to lungs',d:'Blood passes the tricuspid valve into the right ventricle, then the pulmonary valve and pulmonary artery to the lungs.',hl:['rv','pa','pab']},{t:'Lungs to left atrium',d:'In the lungs it picks up oxygen. Four pulmonary veins bring red blood to the left atrium.',hl:['pv','la']},{t:'Left ventricle to body',d:'Through the mitral valve into the left ventricle, then the aortic valve and aorta to the whole body.',hl:['lv','aao','dao','head']}]});
add({id:'asd',tab:'ASD',name:'Atrial septal defect (ASD)',type:'acyanotic',
 look:'A hole in the wall between the two upper chambers. Pressure is higher on the left, so red blood leaks left to right into the right atrium. The right side then carries extra volume and the lungs get too much blood.',
 states:[{id:'lr',label:'Left-to-right (usual)',desc:'Extra blood flows from the left atrium to the right: the right side and the lungs are overloaded but the child is pink.'},{id:'eis',label:'Eisenmenger (late)',desc:'Years of high lung flow raise lung resistance; the shunt reverses to right-to-left and the child becomes blue.'}],
 sat:s=>s==='lr'?mk({RA:85,RV:85,PA:85,PAB:85,SVC:75,IVC:75}):mk({LA:92,LV:92,AAo:92,DAo:92,RA:75}),
 mods:{asd:1,big:s=>s==='lr'?['ra','rv','pa']:[]},
 shunt:s=>({d:s==='lr'?'M342 252 L258 252':'M258 252 L342 252',s:s==='lr'?98:75,w:10}),
 info:{shunt:'Left to right at the atrial level (LA → RA). Qp:Qs usually 2:1 or more when treated.',cx:'Acyanotic (until Eisenmenger).',mur:'Soft systolic ejection murmur at the left upper sternal border (extra flow across the pulmonic valve) and a FIXED, widely split S2. A mid-diastolic rumble at the LLSB means a large shunt.',loc:['pul'],xr:'Enlarged right atrium and ventricle, dilated pulmonary artery, ↑ lung markings. ECG: right axis, RSR′ in V1; ostium primum has a superior (left) axis.',tx:'Small secundum defects often close by 3 to 4 years. Device or surgical closure (usually at 3 to 5 years) for symptoms or RV volume overload.',pearl:'Fixed split S2 = ASD. Risks: atrial arrhythmias and paradoxical emboli. Ostium primum is common in Down syndrome.'},
 steps:[{t:'Normal path to the left atrium',d:'Red blood returns from the lungs to the left atrium, as in a normal heart.',hl:['pv','la']},{t:'The shunt',d:'Left atrial pressure is higher than right, so some red blood crosses the hole into the right atrium.',hl:['shunt','la','ra']},{t:'Volume load on the right side',d:'The right atrium, right ventricle and pulmonary artery handle extra blood, so they dilate and lung flow rises. The oxygen level jumps up in the right atrium.',hl:['ra','rv','pa','pab']}]});
add({id:'vsd',tab:'VSD',name:'Ventricular septal defect (VSD)',type:'acyanotic',
 look:'A hole in the wall between the two lower chambers. The left ventricle pumps at higher pressure, so red blood squirts left to right into the right ventricle and out to the lungs again.',
 states:[{id:'lr',label:'Left-to-right (usual)',desc:'Blood shunts from LV to RV during systole. Large holes cause heart failure at 4 to 8 weeks of age as lung resistance falls.'},{id:'eis',label:'Eisenmenger (late)',desc:'Untreated large VSD: lung resistance rises, the shunt reverses and the child becomes blue.'}],
 sat:s=>s==='lr'?mk({RV:85,PA:85,PAB:85}):mk({LV:90,AAo:90,DAo:90}),
 mods:{vsd:1,big:s=>s==='lr'?['rv','pa','la','lv']:[]},
 shunt:s=>({d:s==='lr'?'M346 342 L270 342':'M270 342 L346 342',s:s==='lr'?98:75,w:10}),
 info:{shunt:'Left to right at the ventricular level (LV → RV). Qp:Qs >1.5:1 is significant.',cx:'Acyanotic (until Eisenmenger).',mur:'Small defect: loud, harsh holosystolic murmur at the LLSB. Large defect: softer murmur, loud P2, apical mid-diastolic rumble (extra flow through the mitral valve), and signs of heart failure.',loc:['tri'],xr:'Cardiomegaly, ↑ pulmonary markings with large shunts. LA and LV enlarged (volume load).',tx:'Small or muscular VSDs often close on their own. Large defects: diuretics, calories, then surgical closure at about 3 to 6 months if failing to thrive or in heart failure.',pearl:'Most common congenital heart lesion. A SMALL VSD has a LOUDER murmur than a large one.'},
 steps:[{t:'LV pumps at high pressure',d:'The left ventricle is a high-pressure pump (systemic pressure).',hl:['lv']},{t:'The shunt',d:'During systole, some blood takes the easy way out through the hole into the lower-pressure right ventricle.',hl:['shunt','lv','rv']},{t:'Lungs and left heart overloaded',d:'The extra blood goes to the lungs and comes back to the left atrium and ventricle, which dilate. Oxygen steps up in the right ventricle.',hl:['pa','pab','pv','la','lv']}]});
add({id:'pda',tab:'PDA',name:'Patent ductus arteriosus (PDA)',type:'acyanotic',
 look:'The fetal duct that joins the aorta and pulmonary artery has stayed open. After birth the aorta is at higher pressure, so red blood flows backwards from the aorta into the lung circulation all the time.',
 states:[{id:'lr',label:'Left-to-right (usual)',desc:'Aorta to pulmonary artery, in systole AND diastole: continuous flow, so a continuous murmur and a wide pulse pressure.'},{id:'eis',label:'Eisenmenger (late)',desc:'High lung pressure reverses the flow: blue blood enters the aorta beyond the duct, so the TOES are blue but the right hand is pink (differential cyanosis).'}],
 sat:s=>s==='lr'?mk({PA:85,PAB:85}):mk({DAo:80,PA:75}),
 mods:{pda:1,big:s=>s==='lr'?['pa','la','lv']:[]},
 info:{shunt:'Left to right from aorta to pulmonary artery.',cx:'Acyanotic. In Eisenmenger: differential cyanosis, with the lower limbs bluer than the right arm.',mur:'Continuous “machinery” murmur at the left infraclavicular area or LUSB. Bounding pulses and wide pulse pressure.',loc:['infra'],xr:'↑ lung markings, enlarged LA and LV, prominent pulmonary artery.',tx:'Preterm: indomethacin, ibuprofen or acetaminophen if hemodynamically significant. Term or older: transcatheter or surgical closure. Never close a PDA that is keeping the body alive (e.g. critical coarctation, HLHS).',pearl:'Maternal rubella and prematurity are risk factors. The duct is kept open by prostaglandin E2 and closed by indomethacin.'},
 steps:[{t:'High aortic pressure',d:'The aorta pressure exceeds the pulmonary artery pressure.',hl:['dao','da']},{t:'The shunt',d:'Red blood flows from the aorta through the open duct into the pulmonary artery, in systole and diastole.',hl:['shunt','da','pa']},{t:'Extra blood returns to the left heart',d:'The lungs get extra blood, so the left atrium and left ventricle dilate. Diastolic runoff lowers the diastolic pressure (wide pulse pressure).',hl:['pab','pv','la','lv']}]});
add({id:'tof',tab:'Tetralogy',name:'Tetralogy of Fallot (TOF)',type:'cyanotic',
 look:'Four problems together: a hole between the ventricles (VSD), a blocked outflow to the lungs (pulmonary stenosis), an aorta sitting over the hole (overriding aorta) and a thick right ventricle. Blue blood takes the easy route through the hole into the aorta.',
 sat:()=>mk({LV:92,AAo:85,DAo:85,PA:75,PAB:75}),
 mods:{tof:1},shunt:()=>({d:'M270 342 L346 342',s:75,w:10}),
 info:{shunt:'Right to left across the VSD, because the stenosis raises right ventricular pressure.',cx:'Cyanotic (varies from “pink tet” to severe).',mur:'Systolic ejection murmur at the LUSB from the pulmonary stenosis (NOT from the VSD). A louder murmur means LESS obstruction and therefore less cyanosis. Single S2.',loc:['pul'],xr:'“Boot-shaped” heart (upturned apex from RVH, concave pulmonary segment), ↓ lung markings, right aortic arch in 25%.',tx:'Tet spell: knee-to-chest, oxygen, IV fluid, morphine, then phenylephrine or propranolol. Prostaglandin E1 if duct-dependent. Complete repair at about 3 to 6 months.',pearl:'Squatting raises SVR and reduces the right-to-left shunt. Associated with 22q11 deletion. Most common cyanotic lesion beyond infancy.'},
 steps:[{t:'Blue blood arrives in the right ventricle',d:'The right ventricle is thick (RVH) because it pumps against the stenosis.',hl:['rv']},{t:'The obstruction',d:'Narrowing below or at the pulmonary valve limits flow to the lungs.',hl:['pa','pab']},{t:'The shunt',d:'Blood takes the path of least resistance: right to left through the VSD into the overriding aorta.',hl:['shunt','aao']},{t:'Result',d:'Less blood reaches the lungs, and the aorta carries a mix of blue and red blood: cyanosis.',hl:['aao','dao','head']}]});
add({id:'tga',tab:'TGA',name:'Transposition of the great arteries (TGA)',type:'cyanotic',
 look:'The aorta comes off the RIGHT ventricle and the pulmonary artery off the LEFT. Two separate loops run in parallel: blue blood goes around the body again and red blood goes around the lungs again. Life depends on a hole where the loops mix.',
 states:[{id:'duct',label:'Duct and ASD open',desc:'Mixing through the PDA and the foramen ovale lets some red blood reach the body.'},{id:'closed',label:'Duct closes',desc:'With the duct closed and only a small PFO, mixing falls and the baby becomes severely blue and acidotic.'}],
 sat:s=>s==='duct'?mk({SVC:70,IVC:70,RA:70,RV:75,AAo:75,DAo:75,LA:98,LV:92,PA:92,PAB:92,PV:98}):mk({RA:65,RV:65,AAo:62,DAo:62,SVC:65,IVC:65,LA:98,LV:98,PA:98,PAB:98}),
 mods:{tga:1},shunt:s=>({d:'M342 252 L258 252',s:98,w:s==='duct'?10:5}),duct:s=>s==='duct',
 info:{shunt:'Parallel circulations: mixing only through ASD/PFO, PDA or VSD.',cx:'Cyanotic within the first hours to days; does not improve with oxygen (failed hyperoxia test).',mur:'Often no murmur. A single, loud S2 (the anterior aortic valve closes close to the chest wall).',loc:[],xr:'“Egg on a string” (narrow mediastinum), mild cardiomegaly, ↑ lung markings.',tx:'Start prostaglandin E1 to reopen the duct. Balloon atrial septostomy (Rashkind) if mixing is poor. Arterial switch operation in the first 1 to 2 weeks.',pearl:'Most common cyanotic lesion in the newborn. Associated with maternal diabetes. A VSD or PDA improves mixing.'},
 steps:[{t:'Blue loop',d:'Blue blood from the body enters the right atrium and right ventricle, then goes straight out the AORTA back to the body.',hl:['svc','ivc','ra','rv','aao','dao','head']},{t:'Red loop',d:'Red blood from the lungs enters the left atrium and left ventricle, then goes out the PULMONARY ARTERY back to the lungs.',hl:['pv','la','lv','pa','pab']},{t:'Mixing is lifesaving',d:'Only blood that crosses the ASD/PFO, PDA or VSD allows red blood to reach the body. Keep the duct open with prostaglandin E1.',hl:['shunt','da']}]});
add({id:'coa',tab:'Coarctation',name:'Coarctation of the aorta',type:'acyanotic',
 look:'A narrowing of the aorta just after the arteries to the head and arms, around where the duct joins. The upper body gets high pressure and the lower body gets low pressure. The left ventricle works against the narrowing.',
 states:[{id:'duct',label:'Duct still open',desc:'In the newborn, the open duct supplies the lower body, hiding the problem.'},{id:'closed',label:'Duct closes',desc:'The lower body loses its blood supply: shock, acidosis, absent femoral pulses. This is a duct-dependent emergency.'}],
 sat:s=>s==='duct'?mk({DAo:88}):mk({}),
 mods:{coa:1},duct:s=>s==='duct',
 info:{shunt:'None in isolated coarctation. Obstruction to systemic flow.',cx:'Acyanotic. In the newborn with duct closure: shock; legs may be dusky.',mur:'Systolic murmur at the left infrascapular (back) region. Brachio-femoral pulse delay; arm BP higher than leg BP (gradient >20 mmHg).',loc:['back'],xr:'Cardiomegaly in infants. Older child: rib notching and a “3 sign”.',tx:'Newborn shock: prostaglandin E1, then surgical repair. Older children: surgery or balloon/stent. Treat hypertension.',pearl:'Associated with Turner syndrome and bicuspid aortic valve. Measure four-limb blood pressures in any child with hypertension.'},
 steps:[{t:'The narrowing',d:'The aorta narrows beyond the left subclavian artery.',hl:['coa']},{t:'Above the narrowing',d:'The head and arms get high pressure; the left ventricle hypertrophies.',hl:['lv','aao','head']},{t:'Below the narrowing',d:'The legs get low, delayed pulses. In a newborn the duct helps supply this region until it closes.',hl:['dao','da']}]});
add({id:'hlhs',tab:'HLHS',name:'Hypoplastic left heart syndrome (HLHS)',type:'cyanotic',
 look:'The left side of the heart (mitral valve, left ventricle, aortic valve and ascending aorta) did not grow. The right ventricle does all the work: it pumps blood to the lungs AND, through the open duct, to the whole body. The tiny ascending aorta is filled backward from the duct.',
 states:[{id:'duct',label:'Duct open',desc:'The duct carries blood from the right ventricle to the body and backward up the arch. The baby may look well for a few hours.'},{id:'closed',label:'Duct closes',desc:'Systemic flow collapses: gray, shock, acidosis. This is an emergency until prostaglandin E1 is started.'}],
 sat:s=>s==='duct'?mk({RA:85,RV:85,PA:85,PAB:85,AAo:85,DAo:85,LA:98,LV:85,SVC:75,IVC:75}):mk({RA:85,RV:85,PA:85,PAB:85,AAo:60,DAo:60,LV:85}),
 mods:{hlhs:1},duct:s=>s==='duct',shunt:()=>({d:'M342 252 L258 252',s:98,w:10}),
 info:{shunt:'Left atrium → right atrium through the ASD; right ventricle → pulmonary artery → duct → body (right to left).',cx:'Cyanotic and then shock when the duct closes.',mur:'Often no significant murmur. Single S2, weak pulses and poor perfusion when the duct closes.',loc:[],xr:'Cardiomegaly and ↑ lung markings (pulmonary overcirculation).',tx:'Prostaglandin E1 immediately. Avoid excess oxygen (a pulmonary vasodilator that steals systemic flow). Staged repair: Norwood (neonate), then Glenn (4 to 6 months), then Fontan (2 to 4 years).',pearl:'The right ventricle becomes the single systemic ventricle. An adequate atrial septal opening is essential for survival.'},
 steps:[{t:'Red blood is trapped on the left',d:'Pulmonary veins fill a small left atrium. It cannot empty through a tiny or closed mitral valve, so blood crosses the atrial septal defect.',hl:['pv','la','shunt']},{t:'The right ventricle does everything',d:'Mixed blood is pumped into the pulmonary artery.',hl:['ra','rv','pa']},{t:'The duct feeds the body',d:'Blood passes through the open duct into the descending aorta and runs backward up the arch to the head and coronaries.',hl:['da','dao','aao','head']}]});
add({id:'truncus',tab:'Truncus',name:'Truncus arteriosus',type:'cyanotic',
 look:'Instead of two arteries, ONE large vessel with one valve sits over a hole between the ventricles and feeds both the lungs and the body. Blood from both sides mixes. The lungs get too much blood.',
 sat:()=>mk({RV:78,LV:90,AAo:88,PA:88,PAB:88,DAo:88}),
 mods:{truncus:1},shunt:()=>({d:'M270 346 L346 346',s:75,w:8}),
 info:{shunt:'Bidirectional mixing at the VSD; the trunk gets a mix of both ventricles; lungs overcirculated.',cx:'Mild cyanosis, with heart failure as lung resistance falls (2 to 6 weeks).',mur:'Systolic ejection click and murmur; loud single S2; bounding pulses from diastolic runoff.',loc:['tri'],xr:'Cardiomegaly, ↑ lung markings, often a right aortic arch and a small thymus.',tx:'Diuretics for heart failure; surgical repair in the first weeks of life (VSD patch and a conduit from the right ventricle to the pulmonary arteries).',pearl:'Think 22q11 deletion (DiGeorge): low calcium, absent thymus, cleft palate, immunodeficiency. Check calcium and use irradiated blood products.'},
 steps:[{t:'One vessel, two ventricles',d:'The truncal valve sits over the VSD and takes blood from both ventricles.',hl:['trunk','shunt']},{t:'The trunk divides',d:'The pulmonary arteries branch off the trunk, and the rest goes to the aortic arch.',hl:['pab','aao']},{t:'Overcirculation',d:'Pulmonary resistance falls, so too much blood goes to the lungs and the left heart fails.',hl:['pab','pv','la','lv']}]});
add({id:'tapvr',tab:'TAPVR',name:'Total anomalous pulmonary venous return (TAPVR)',type:'cyanotic',
 look:'All four pulmonary veins fail to reach the left atrium. They drain, here through a vertical vein, into the SVC and so into the right atrium. Everything mixes on the right, and blood reaches the left side only through an atrial septal defect.',
 sat:()=>mk({SVC:88,RA:82,RV:82,PA:82,PAB:82,PV:98,LA:82,LV:82,AAo:82,DAo:82}),
 mods:{tapvr:1},shunt:()=>({d:'M258 252 L342 252',s:82,w:10}),
 info:{shunt:'Complete mixing in the right atrium; right to left through the ASD is the only way to reach the body.',cx:'Cyanotic. Obstructed type: severe cyanosis and respiratory distress in the first days.',mur:'Soft systolic flow murmur at the LUSB, fixed split S2, RV heave and a gallop.',loc:['pul'],xr:'Supracardiac: “snowman” (figure-of-8). Obstructed infracardiac: small heart and “ground-glass” pulmonary edema.',tx:'Obstructed TAPVR is a surgical emergency. Prostaglandin E1 can worsen it. Otherwise repair in early infancy.',pearl:'A cyanotic newborn with a normal-sized heart and pulmonary edema on x-ray suggests obstructed TAPVR.'},
 steps:[{t:'Veins miss the left atrium',d:'The pulmonary veins join a vertical vein that goes up to the SVC.',hl:['pv','vv']},{t:'Mixing in the right atrium',d:'Red lung blood mixes with blue body blood on the right side.',hl:['svc','ra','rv']},{t:'ASD is the only exit',d:'Blood reaches the left heart and body only by crossing the atrial septal defect.',hl:['shunt','la','lv','aao']}]});
add({id:'ebstein',tab:'Ebstein',name:'Ebstein anomaly',type:'cyanotic',
 look:'The tricuspid valve sits too low inside the right ventricle. The top part of the right ventricle becomes part of the right atrium (“atrialized”), which gets huge, and only a small right ventricle is left to pump. Blue blood leaks back and crosses the foramen ovale.',
 sat:()=>mk({RA:72,RV:75,PA:75,PAB:75,LA:88,LV:90,AAo:90,DAo:90,PV:98}),
 mods:{ebstein:1},shunt:()=>({d:'M258 252 L342 252',s:72,w:9}),
 info:{shunt:'Right to left at the PFO/ASD, plus tricuspid regurgitation.',cx:'Cyanotic, with severity varying from none to severe in the newborn.',mur:'Holosystolic murmur of tricuspid regurgitation at the LLSB, with a widely split S1 and multiple clicks (“sail sound”). Gallop.',loc:['tri'],xr:'“Box-shaped” massive cardiomegaly from the huge right atrium; ↓ lung markings in severe cases.',tx:'Observation if mild. Prostaglandin E1 in cyanotic newborns. Treat SVT; surgical tricuspid repair or a staged single-ventricle path in severe cases.',pearl:'Associated with Wolff-Parkinson-White (accessory pathway SVT) and maternal lithium use (the association is weak). The atrialized RV is thin-walled.'},
 steps:[{t:'Displaced valve',d:'The tricuspid valve leaflets are pulled down into the right ventricle.',hl:['tv']},{t:'Huge right atrium',d:'The atrialized part of the right ventricle joins the right atrium, which dilates and receives the regurgitant blood.',hl:['ra','atrv']},{t:'Right-to-left shunt',d:'High right atrial pressure pushes blue blood across the PFO to the left heart: cyanosis.',hl:['shunt','la','lv']}]});
const IDS=['normal','asd','vsd','pda','tof','tga','coa','hlhs','truncus','tapvr','ebstein'];
const SCHEM={tga:1,hlhs:1,truncus:1,tapvr:1,ebstein:1};   /* code-drawn on the normal base: faded and tagged "schematic" */
const IMG={src:'/fig/heart-norm.webp?v=1',w:1024,h:1024};
const V=(id,d,s,w,o)=>PA.vs(Object.assign({id,d,s,w},o||{}));
/* chamber outlines on the 1024 base */
const CH={ra:['M262 440 C262 380 300 345 350 345 C400 350 425 400 420 470 C415 520 380 545 330 540 C285 530 262 490 262 440Z',340,445],
 rv:['M305 585 C300 660 335 745 420 815 C470 845 535 845 545 800 C535 720 505 650 470 605 C430 575 360 560 305 585Z',420,710],
 la:['M575 415 C575 355 640 330 710 345 C750 365 752 440 738 482 C690 502 610 497 580 470Z',660,420],
 lv:['M538 545 C565 505 700 495 745 520 C752 640 730 760 650 835 C585 790 542 650 538 545Z',645,670]};
const chm=(id,s,big,anim)=>{const c=CH[id];let d=PA.ch(id,c[0],s);if(big)d='<g transform="translate('+c[1]+' '+c[2]+') scale(1.08) translate('+(-c[1])+' '+(-c[2])+')">'+d+'</g>';return anim===false?d:'<g class="'+(id==='ra'||id==='la'?'beatA':'beat')+'">'+d+'</g>'};
const ring=(x,y,r)=>'<g data-v="shunt"><circle class="shunt" cx="'+x+'" cy="'+y+'" r="'+r+'"/><circle class="shunt2" cx="'+x+'" cy="'+y+'" r="'+r+'"/><circle class="ping" cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="#2b2b3d" stroke-width="5"/></g>';
const tag=(x,y,t,sz)=>'<text class="tag" x="'+x+'" y="'+y+'" font-size="'+(sz||34)+'">'+t+'</text>';
function draw(l,st){PA.map=MAPF;try{return draw0(l,st)}finally{PA.map=null}}
function draw0(l,st){const m=l.mods||{},S=l.sat(st.state),big=(m.big?m.big(st.state):[]),has=k=>big.indexOf(k)>=0;
  const duct=l.duct?l.duct(st.state):true,sch=SCHEM[l.id];let o='';
  if(sch)o+='<rect class="veil" x="0" y="0" width="1024" height="1024" style="opacity:.62"/>';
  /* vessels entering from the margins / behind the heart */
  o+=V('ivc','M326 905 C312 850 304 790 304 730',S.IVC,28);
  o+=V('svc','M338 70 L337 262 C336 320 334 350 335 392',S.SVC,30);
  if(!m.tapvr){o+=V('pv','M850 330 L752 372',S.PV,24)+V('pv','M856 428 L752 438',S.PV,24)}
  else{o+=V('pv','M850 330 C830 336 800 346 760 372',S.PV,24)+V('pv','M856 428 C830 424 800 410 758 400',S.PV,24)+V('vv','M856 380 C915 340 940 220 900 120 C860 40 640 22 480 30 C410 34 370 50 338 75',S.PV,26)}
  o+=V('head','M455 150 C440 112 415 78 380 46',S.AAo,18)+V('head','M538 118 L548 44',S.AAo,18)+V('head','M600 130 L612 60',S.AAo,18);
  /* chambers */
  const hide=m.hlhs;
  o+=chm('ra',S.RA,has('ra'));
  o+=chm('la',m.hlhs?S.LA:S.LA,has('la'));
  o+=chm('rv',S.RV,has('rv'));
  if(m.hlhs)o+='<path d="'+CH.lv[0]+'" fill="#fff" opacity=".8"/><path data-v="lv" d="M626 735 C640 715 672 716 680 740 C682 770 662 790 644 796 C628 780 622 756 626 735Z" fill="'+PA.sat(S.LV)+'"/>'+tag(560,870,'tiny LV',32);
  else o+=chm('lv',S.LV,has('lv'));
  if(m.ebstein)o+='<path class="beat" d="M300 590 C330 600 380 610 425 640 C400 580 360 556 305 585Z" fill="'+PA.sat(S.RA)+'" fill-opacity=".85" stroke="#2b2b3d" stroke-width="4" stroke-dasharray="8 6" data-v="atrv"/>'+tag(318,622,'atrialized RV',30);
  /* normal pathways */
  o+=V('ra','M352 470 C358 520 372 570 392 625',S.RA,24);                 /* tricuspid */
  o+=V('pv','M652 440 C658 490 652 540 645 590',S.LA,24);                  /* mitral inflow */
  if(m.tof){o+=V('rv','M398 690 C440 640 468 590 482 530 C484 500 486 480 488 460',S.RV,22);o+=V('pa','M488 460 C492 410 505 372 530 338',S.PA,10);o+=V('pab','M530 338 C580 288 660 268 790 248',S.PAB,10);
    o+='<g data-v="pa"><path d="M470 455 L530 440 M474 480 L534 470" class="ln" style="stroke:#2b2b3d;stroke-width:9;stroke-linecap:round;fill:none"/></g>'}
  else if(m.tga){o+=V('rv','M398 690 C430 640 468 580 480 520',S.RV,22);
    o+=V('aao','M480 520 C470 450 472 330 480 250 C505 175 580 128 625 168 C650 190 654 224 652 256',S.AAo,30);
    o+=V('pa','M646 700 C600 640 584 560 586 480 C590 400 620 330 680 290',S.PA,26);o+=V('pab','M680 290 C720 270 760 258 800 250',S.PAB,24);
    if(duct)o+=V('da','M652 258 C664 270 676 282 684 292',(S.AAo+S.PA)/2,14)}
  else if(m.truncus){o+=V('rv','M398 690 C440 650 485 620 520 590',S.RV,22);o+=V('lv','M640 700 C600 650 560 620 525 590',S.LV,22);
    o+=V('trunk','M522 590 C500 480 478 360 480 250',S.AAo,48);
    o+=V('aao','M480 250 C505 175 580 128 625 168 C650 190 654 224 652 256',S.AAo,32);
    o+=V('pab','M492 340 C560 306 680 268 800 248',S.PAB,22)}
  else{o+=V('rv','M398 690 C440 640 468 590 482 530 C484 500 486 480 488 460',S.RV,m.hlhs?26:24);
    o+=V('pa','M488 460 C492 410 505 372 530 338',S.PA,has('pa')?36:28);
    o+=V('pab','M530 338 C580 288 660 268 790 248',S.PAB,has('pa')?30:24)}
  if(!m.tga&&!m.truncus){
    if(m.hlhs){o+=duct?V('aao','M652 258 C640 215 628 175 600 150',S.AAo,10):V('aao','M652 258 C640 215 628 175 600 150',S.AAo,10,{gone:1})}
    else{o+=V('lv','M645 690 C592 625 530 590 478 548 C446 515 434 450 436 385 C438 305 434 235 470 185 C510 135 575 125 622 160 C648 188 654 220 652 256',S.LV,m.tof?30:32);}
  }
  /* descending aorta behind the heart (schematic path in the margin) */
  const dY=m.coa?'M652 256 C700 250 790 240 850 270 C890 295 892 360 892 410':'M652 256 C700 250 790 240 850 270 C890 295 892 360 892 420 L892 900';
  if(m.coa){o+=V('dao',dY,S.AAo,26)+V('coa','M892 410 L892 500',S.AAo,duct?6:5)+V('dao','M892 500 L892 900',S.DAo,26)+'<g data-v="coa"><path d="M860 440 L892 468 L924 440 M860 540 L892 512 L924 540" fill="none" stroke="#2b2b3d" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>';
    if(duct)o+=V('da','M652 256 C690 272 740 290 800 280',S.DAo,14)}
  else{o+=V('dao',dY,m.hlhs?S.DAo:S.DAo,m.hlhs&&!duct?24:26,m.hlhs&&!duct?{gone:1}:{})}
  if(m.hlhs){o+=duct?V('da','M700 290 C740 280 790 268 840 270',S.PA,22):V('da','M700 290 C740 280 790 268 840 270',60,8,{gone:1})}
  /* defects */
  if(m.asd||m.tapvr||m.hlhs||m.tga||m.ebstein){o+=ring(437,470,34);
    const eis=st.state==='eis';
    if(m.asd)o+=V('shunt',eis?'M470 470 L404 470':'M404 470 L470 470',eis?75:98,12,{arrow:1});
    else if(m.ebstein||m.tapvr)o+=V('shunt','M404 470 L470 470',75,12,{arrow:1});
    else o+=V('shunt','M404 470 L470 470',90,12,{arrow:1})}
  if(m.vsd||m.tof||m.truncus){o+=ring(535,585,36);
    if(m.vsd)o+=V('shunt',st.state==='eis'?'M500 585 L575 585':'M575 585 L500 585',st.state==='eis'?75:98,12,{arrow:1});
    else if(m.tof)o+=V('shunt','M500 585 L575 585',75,12,{arrow:1})}
  if(m.pda){const lr=st.state!=='eis';o+=ring(655,262,34);o+=V('da',lr?'M690 196 C700 220 690 240 664 262':'M664 262 C690 240 700 220 690 196',lr?98:75,14,{arrow:1})}
  if(m.ebstein)o+='<path class="glow" d="M392 640 C380 600 368 565 352 520" stroke="#b3261e" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="2 14"/>';
  if(m.tof){/* thick RV */o+='<path class="glow" d="M300 640 C300 700 335 760 420 830" fill="none" stroke="#2b2b3d" stroke-width="10" stroke-linecap="round" stroke-opacity=".7"/>'}
  /* big heart pulse over the whole organ */
  o+='<ellipse class="ping" cx="520" cy="620" rx="260" ry="290" stroke="#fff" stroke-width="4" style="opacity:.0"/>';
  if(sch)o+=tag(24,1000,'Schematic: simplified flow drawn over the normal heart',30);
  const pill=(x,y,s)=>PA.pill(x,y,'≈'+Math.round(s)+'%');
  if(l.id==='coa')o+='<g transform="scale(2.6)">'+PA.pill(300,22,'Arm BP ↑')+PA.pill(300,330,'Leg BP ↓')+'</g>';
  return o}
/* numbered pins (positions in image units) */
function parts(l){const m=l.mods||{};const A=[];const P=(n,px,py,t,e)=>A.push(Object.assign({n,px,py,t},e||{}));
  P('Superior vena cava',338,230,'Brings blue blood from the head and arms to the right atrium.');
  P(m.ebstein?'Huge right atrium':'Right atrium',335,445,m.ebstein?'Dilated by the atrialized right ventricle and tricuspid regurgitation: the “box-shaped” heart.':m.tapvr?'Receives blue body blood AND red lung blood, which mix here.':'Receives blood from the SVC and IVC.');
  P(m.ebstein?'Functional RV (small)':'Right ventricle',400,730,m.tof?'Thick (hypertrophied) because it pumps against the pulmonary stenosis.':m.ebstein?'Only the lower part of the right ventricle is left to pump.':m.tga?'Pumps blue blood into the AORTA.':m.hlhs?'The single working ventricle. It supplies the lungs and, through the duct, the body.':'Pumps blood to the lungs through the pulmonary valve.');
  P('Inferior vena cava',312,850,'Brings blue blood from the trunk and legs to the right atrium.');
  P(m.tga?'Aorta (from RV)':m.truncus?'Aortic arch':'Aorta',m.tga?482:440,m.tga?330:260,m.tga?'The aorta comes off the RIGHT ventricle, in front. It carries blue blood to the body.':m.coa?'The arch is normal but the aorta narrows beyond it (see coarctation).':m.hlhs?'The ascending aorta is tiny and is filled backward from the duct.':'Takes red blood from the left ventricle to the body.');
  if(!m.truncus)P(m.tga?'Pulmonary artery (from LV)':'Pulmonary artery',m.tga?590:535,m.tga?420:335,m.tga?'The pulmonary artery comes off the LEFT ventricle, behind. It sends already-red blood to the lungs again.':m.tof?'Narrowed (pulmonary stenosis), so less blood reaches the lungs.':'Carries blue blood from the right ventricle to the lungs.');
  P(m.hlhs?'Tiny left atrium':'Left atrium',660,420,m.tapvr?'Small, since the pulmonary veins do not drain here. It fills only through the ASD.':'Receives red blood from the pulmonary veins.');
  P(m.hlhs?'Tiny left ventricle':'Left ventricle',650,700,m.hlhs?'Too small to pump to the body.':m.tga?'Pumps red blood into the PULMONARY ARTERY.':'Pumps red blood to the body.');
  if(!m.tapvr)P('Pulmonary veins',820,345,'Bring red blood from the lungs to the left atrium.');
  if(m.asd)P('ASD',437,470,'The hole in the atrial septum. Left atrial pressure is higher, so red blood crosses to the right.',{big:1});
  if(m.vsd)P('VSD',535,585,'The hole in the ventricular septum (most often the membranous or perimembranous part).',{big:1});
  if(m.pda||m.hlhs||m.coa)P('Ductus arteriosus',m.pda?655:m.coa?760:760,m.pda?262:m.coa?282:278,m.pda?'The duct that should have closed. Flow is from aorta to pulmonary artery.':m.hlhs?'Carries the right ventricle’s blood to the body. Keep it open with prostaglandin E1.':'The duct can mask the narrowing in a newborn; when it closes, the legs lose blood supply.');
  if(m.tof){P('Thick RV wall',300,690,'The right ventricle thickens because it pumps against the stenosis (this is the “R” of the four problems).',{big:1});P('VSD',535,585,'Large defect directly under the aorta.',{big:1});P('Pulmonary stenosis',500,450,'The key problem. The obstruction decides how blue the child is.',{big:1})}
  if(m.coa)P('Coarctation',892,468,'The narrow segment, just after the left subclavian artery near the duct.',{big:1});
  if(m.truncus){P('Truncus arteriosus',500,470,'One vessel and one valve for both circulations.',{big:1});P('Pulmonary arteries',680,265,'Branch off the trunk instead of the right ventricle.');P('VSD',535,585,'Large defect under the single trunk.',{big:1})}
  if(m.tapvr){P('Vertical vein',925,200,'Carries all the lung blood up to the SVC instead of to the left atrium.',{big:1});P('ASD',437,470,'The only way blood can reach the left side: a right-to-left shunt.',{big:1})}
  if(m.ebstein){P('Displaced tricuspid valve',380,630,'The septal and posterior leaflets are stuck to the wall low in the ventricle.',{big:1});P('PFO / ASD',437,470,'Blue blood crosses to the left side, causing cyanosis.',{big:1})}
  if(m.tga||m.hlhs)P('ASD / PFO',437,470,m.tga?'Allows mixing between the two loops. Essential for survival.':'Lets red lung blood leave the small left atrium.',{big:1});
  /* badge layout: left column for targets left of centre, right column otherwise */
  const R=44,GAP=112,out=[];
  ['L','R'].forEach(sd=>{const g=A.filter(p=>(p.px<500)===(sd==='L')).sort((a,b)=>a.py-b.py);let last=-999;
    g.forEach(p=>{p.by=Math.max(p.py,last+GAP,R+10);last=p.by});
    for(let i=g.length-1,lim=1024-R-10;i>=0;i--){if(g[i].by>lim)g[i].by=lim;lim=g[i].by-GAP}
    g.forEach(p=>{p.bx=sd==='L'?R+14:1024-R-14;out.push(p)})});
  return out.map(p=>({n:p.n,t:(t=>()=>t)(p.t),px:p.px,py:p.py,bx:p.bx,by:p.by,big:p.big}))}
function badge(l){const c=l.type;let b=c==='normal'?'<span class="art-bdg ok">Normal anatomy</span>':c==='cyanotic'?'<span class="art-bdg cy">Cyanotic lesion</span> <span class="art-bdg gr">Check for duct dependence</span>':'<span class="art-bdg ac">Acyanotic lesion</span>';
  if(SCHEM[l.id])b+=' <span class="art-bdg gr">Schematic overlay · clinician review pending</span>';return b}
/* real chest diagram with the four listening areas */
function chest(loc){const pts={aor:[452,440,'Aortic','end'],pul:[582,440,'Pulmonic','start'],tri:[572,600,'Tricuspid','start'],mit:[655,708,'Mitral','start']};
  let o='<svg viewBox="0 0 1024 1024" class="art-chest artsvg" role="img" aria-label="Chest with the four listening areas; the murmur area is highlighted"><image href="/fig/chest.webp?v=1" width="1024" height="1024" decoding="async"/>';
  Object.keys(pts).forEach(k=>{const p=pts[k],on=loc.indexOf(k)>=0;
    o+=(on?'<circle class="ping" cx="'+p[0]+'" cy="'+p[1]+'" r="40" stroke="var(--pri)" stroke-width="8"/>':'')+'<circle class="'+(on?'hot':'hot dim')+'" cx="'+p[0]+'" cy="'+p[1]+'" r="'+(on?34:22)+'"/>'+'<text class="chl" x="'+(p[0]+(p[3]==='end'?-48:48))+'" y="'+(p[1]+14)+'" text-anchor="'+p[3]+'" font-size="'+(on?44:38)+'">'+p[2]+'</text>'});
  if(loc.indexOf('infra')>=0)o+='<circle class="ping" cx="720" cy="320" r="40" stroke="var(--pri)" stroke-width="8"/><circle class="hot" cx="720" cy="320" r="34"/><text class="chl" x="772" y="334" font-size="42">L infraclav.</text>';
  return o+'</svg>'}
function infoBlock(l,st){const i=l.info;const back=i.loc.indexOf('back')>=0;
  return `<div class="art-ab"><div class="art-chestbox">${i.loc.length?chest(i.loc):'<div class="art-nochest">'+(back?'Listen over the LEFT BACK (between the scapulae) and check leg pulses.':'No characteristic murmur.')+'</div>'}<p class="muted art-chcap">${i.loc.length?'Highlighted area = where the murmur is loudest. Chest diagram, adult proportions, for orientation.':''}</p></div>
  <dl class="art-dl"><dt>Blood flow</dt><dd>${i.shunt}</dd><dt>Cyanosis</dt><dd>${i.cx}</dd><dt>Exam / murmur</dt><dd>${i.mur}</dd><dt>X-ray / ECG</dt><dd>${i.xr}</dd><dt>Management</dt><dd>${i.tx}</dd><dt>Board pearl</dt><dd>${i.pearl}</dd></dl></div>`}
const satRow=(l,st)=>{PA.map=MAPF;const S=l.sat(st.state);const it=[['RA',S.RA],['RV',S.RV],['PA',S.PA],['LA',S.LA],['LV',S.LV],['Aorta',S.AAo]];if(S.DAo!==S.AAo)it.push(['Descending aorta',S.DAo]);const r='<div class="art-sats">'+it.map(a=>`<span class="satchip"><i style="background:${PA.sat(a[1])}"></i>${a[0]} ≈${Math.round(a[1])}%</span>`).join('')+'</div>';PA.map=null;return r};
const legend=()=>{PA.map=MAPF;const g=`<span>Oxygen saturation:</span><span class="grad" style="background:linear-gradient(90deg,${PA.sat(62)},${PA.sat(80)},${PA.sat(98)})"></span><span>≈60% (blue) → 100% (red)</span><span>Moving dots show the direction of flow; grey dashed = closed or no flow</span>`;PA.map=null;return g};
const views=IDS.map(id=>{const l=L[id];return {id,label:l.tab,img:Object.assign({alt:l.name+' heart diagram'},IMG),vb:'0 0 1024 1024',pin:true,fs:34,alt:l.name+' heart diagram',look:l.look,badge:()=>badge(l),states:l.states,
  draw:st=>draw(l,st),parts:parts(l),legend:st=>satRow(l,st)+legend(),info:st=>infoBlock(l,st),steps:l.steps,hint:'Tap a numbered pin for what it is and why it matters.'}});
PA.fig({id:'heartAtlas',ico:'❤️',name:'Heart anatomy and congenital heart lesions',sum:'Pick a lesion to see where blood goes, where the shunt is, the oxygen saturations, the murmur and the key board pearls.',views,
 pearls:['Acyanotic with a left-to-right shunt: ASD, VSD, PDA (lungs get too much blood). Cyanotic: TOF, TGA, TAPVR, truncus, tricuspid atresia, Ebstein, HLHS (the “5 Ts” plus Ebstein and HLHS).','Duct-dependent lesions (critical coarctation, HLHS, severe TOF, TGA, pulmonary atresia): start prostaglandin E1 and avoid giving a lot of oxygen.','The hyperoxia test: PaO₂ >150 mmHg on 100% oxygen argues against a fixed cyanotic heart lesion; a rise of <10 to 20 mmHg suggests it.'],
 chk:{q:'A 2-day-old term infant of a diabetic mother is deeply cyanotic. Oxygen does not help. The chest x-ray shows a narrow mediastinum, and there is a single loud S2 with no murmur. What is the most appropriate first step in medical therapy?',o:['Start prostaglandin E1','Give indomethacin','Give furosemide','Start high-flow oxygen and observe'],a:0,w:'This is transposition of the great arteries. Survival depends on mixing, so keep the duct open with prostaglandin E1 and plan balloon atrial septostomy and an arterial switch. Indomethacin would close the duct.'},
 src:[['AAP Pediatrics in Review: Congenital heart disease'],['AHA/ACC pediatric cardiology guidelines']],
 review:'Original illustration. Saturations are typical teaching values, not exact measurements, and anatomy is simplified. Please review the management statements (prostaglandin and oxygen use, repair timing) against current guidelines.',
 notes:[['pit','Classic pitfall','A louder murmur does not mean a worse lesion: small VSDs are louder than large ones, and in tetralogy a louder murmur means less obstruction and less cyanosis.'],['disc','What discriminates','Cyanosis from birth (TGA) versus cyanosis that appears after the first weeks (TOF) versus heart failure and no cyanosis at 4 to 8 weeks (VSD).'],['next','Next best step','Cyanotic newborn: pulse-ox screening, four-limb blood pressures and echocardiogram. Start prostaglandin E1 while you wait if duct-dependent disease is suspected.']]});
window.PRISM_ART_HEART=1})();
