import html,textwrap
E=lambda s:html.escape(s)
F={
'prev':('Catch-up vaccine logic',[('Check the record: which doses are missing?',None),('Never restart a series',None),('Minimum age and interval met?','No → wait until they are'),('Give all due doses today',None),('Live vaccines not given same day?','Space ≥28 days apart')]),
'neo':('Newborn resuscitation (simplified)',[('Warm, dry, stimulate, position airway',None),('Apneic, gasping or HR <100?','No → routine care, monitor'),('PPV within 60 s, check chest rise (MR SOPA)',None),('HR <60 after 30 s good PPV?','No → keep ventilating'),('Compressions 3:1 with 100% O2',None),('HR still <60 → epinephrine 0.02 mg/kg IV/IO',None)]),
'hypo':('At-risk newborn glucose pathway (AAP 2011)',[('Feed within 1 h; check 30 min after',None),('Birth–4 h: glucose <25?','25–40 → refeed or IV'),('Refeed, recheck in 1 h; still <25 → IV dextrose',None),('4–24 h: glucose <35?','35–45 → refeed or IV'),('Target ≥45 before feeds',None)]),
'adol':('Contraception choice',[('Wants contraception: take a history',None),('Pregnancy reasonably excluded?','No → test, or wait'),('Offer LARC first (implant, IUD)',None),('Estrogen contraindication (US MEC 4)?','Yes → progestin-only or copper IUD'),('Start today ("quick start"); STI screening',None)]),
'id':('Febrile well-appearing infant 8–60 d',[('UA + blood culture for all',None),('Age 8–21 d?','Yes → LP, admit, antibiotics'),('22–28 d: inflammatory markers; LP usually',None),('29–60 d: inflammatory markers abnormal?','No → LP optional, close follow-up'),('Abnormal → consider LP, antibiotics',None)]),
'heme':('Fever in sickle cell disease',[('Temp ≥38.5 °C',None),('Exam, CBC, retic, blood culture',None),('IV ceftriaxone within 1 h',None),('Ill-appearing, new infiltrate or low Hb?','Yes → admit (ACS, sequestration)'),('Well → may discharge with follow-up',None)]),
'gen':('Sick newborn: is it metabolic?',[('Lethargy or vomiting after feeds start',None),('Check glucose, gas, ammonia, lactate, ketones',None),('High NH3, no acidosis?','Yes → urea cycle defect'),('Anion-gap acidosis?','Yes → organic acidemia'),('Stop protein, D10 at high rate, call metabolism',None)]),
'mbh':('Positive suicide screen',[('ASQ or PHQ-9 item 9 positive',None),('Brief safety assessment today',None),('Imminent risk?','Yes → emergency evaluation, 1:1'),('Safety plan + lethal-means counseling',None),('Mental health follow-up within days',None)]),
'abuse':('Concerning bruise in an infant',[('TEN-4-FACESp positive or non-mobile infant',None),('Detailed history; check development',None),('Skeletal survey if <2 y',None),('Head imaging, eye exam, labs as indicated',None),('Report to CPS; screen siblings',None)]),
'emerg':('Pediatric cardiac arrest',[('Start CPR, attach monitor',None),('Shockable rhythm?','No → epinephrine ASAP, every 3–5 min'),('Shock 2 J/kg, CPR 2 min',None),('Still shockable → 4 J/kg, epinephrine',None),('Then amiodarone or lidocaine; treat Hs & Ts',None)]),
'dev':('Speech delay',[('Not meeting language milestones',None),('Formal hearing test',None),('Global delay or regression?','Yes → full developmental evaluation'),('Autism screen (M-CHAT-R/F)',None),('Refer speech therapy / early intervention',None)]),
'allergy':('Anaphylaxis',[('Skin + breathing or circulation signs',None),('IM epinephrine 0.01 mg/kg thigh',None),('Lay flat, oxygen, IV fluids',None),('Better in 5–15 min?','No → repeat epinephrine'),('Observe; auto-injector and plan at discharge',None)]),
'cards':('Cyanotic or shocky newborn',[('Pre- and post-ductal SpO2, 4-limb BP',None),('Hyperoxia test fails or weak femorals?',None),('Start prostaglandin E1',None),('Watch for apnea on PGE1','Be ready to intubate'),('Echocardiogram, cardiology',None)]),
'pulm':('Parapneumonic effusion (2026)',[('CAP with effusion: chest ultrasound',None),('Small, uncomplicated?','Yes → antibiotics, observe'),('Moderate with distress, large or purulent',None),('Small-bore tube + intrapleural tPA',None),('Failure or extensive loculation → VATS',None)]),
'gi':('Infant vomiting',[('Is it bilious?','Yes → emergency: malrotation/volvulus'),('Projectile at 3–6 wk?','Yes → ultrasound for pyloric stenosis'),('Poor weight gain or red flags?','Yes → evaluate'),('Happy spitter, gaining weight',None),('Reassure; avoid overfeeding',None)]),
'renal':('Febrile UTI 8 d–5 y (AAP 2026)',[('UA + catheter culture',None),('≥10,000 CFU single organism + abnormal UA',None),('Age 8–28 d?','Yes → IV first, switch early'),('Oral antibiotics, 5–7 d (most)',None),('Renal-bladder ultrasound after first febrile UTI',None),('VCUG only if US abnormal or 2nd febrile UTI',None)]),
'endo':('Early puberty',[('Signs before 8 y (girls) / 9 y (boys)',None),('Bone age + LH',None),('LH pubertal, bone age advanced?','Yes → central: MRI, GnRH agonist'),('LH low, androgens high?','Yes → CAH, tumor, McCune-Albright'),('Isolated, normal growth → benign variant',None)]),
'neuro':('Seizure lasting >5 minutes',[('ABCs, glucose, time it',None),('Benzodiazepine (IV, IM, or intranasal)',None),('Still seizing at 10 min?','No → find the cause'),('Second benzodiazepine dose',None),('Levetiracetam, fosphenytoin or valproate',None)]),
'msk':('Child with a limp and fever',[('Can the child bear weight?',None),('Kocher: non-weight bearing, T>38.5, ESR>40, WBC>12k',None),('≥3 criteria?','No → consider transient synovitis'),('Hip ultrasound + aspiration',None),('Septic joint → drainage + antibiotics',None)]),
'derm':('Infantile hemangioma',[('New red lesion in first weeks',None),('High-risk site or features?','No → watch, photos'),('Refer by 1 month of age',None),('Propranolol if indicated',None),('Segmental face → PHACE work-up',None)]),
'res':('PDSA improvement cycle',[('Plan: aim, prediction, measures',None),('Do: small test of change',None),('Study: run chart, compare to prediction',None),('Act: adopt, adapt or abandon?','Adapt → new cycle'),('Track balancing measures throughout',None)]),
}
def wrap(t,n):return textwrap.wrap(t,n)
def svg(title,steps):
  W=640;y=46;parts=[];bw=330;bx=20
  for i,(s,br) in enumerate(steps):
    L=wrap(s,40);h=18*len(L)+20
    parts.append(f'<rect x="{bx}" y="{y}" width="{bw}" height="{h}" rx="10" class="fb"/>'+''.join(f'<text x="{bx+bw/2}" y="{y+24+18*k}" text-anchor="middle">{E(l)}</text>' for k,l in enumerate(L)))
    if br:
      BL=wrap(br,30);bh=18*len(BL)+20;by=y+(h-bh)/2
      parts.append(f'<line x1="{bx+bw}" y1="{y+h/2}" x2="{398}" y2="{y+h/2}" class="fa" marker-end="url(#ah)"/><rect x="400" y="{by}" width="220" height="{bh}" rx="10" class="fs"/>'+''.join(f'<text x="510" y="{by+24+18*k}" text-anchor="middle" class="st">{E(l)}</text>' for k,l in enumerate(BL)))
    y+=h
    if i<len(steps)-1:parts.append(f'<line x1="{bx+bw/2}" y1="{y}" x2="{bx+bw/2}" y2="{y+20}" class="fa" marker-end="url(#ah)"/>');y+=24
  H=y+12
  return f'<figure class="fig"><svg viewBox="0 0 {W} {H}" role="img" aria-label="{E(title)}: '+E('; '.join(s for s,_ in steps))+f'"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#333"/></marker></defs><text x="{W/2}" y="26" text-anchor="middle" class="tt">{E(title)}</text>{"".join(parts)}</svg><figcaption>Figure: {E(title)} (simplified study algorithm, original)</figcaption></figure>'
