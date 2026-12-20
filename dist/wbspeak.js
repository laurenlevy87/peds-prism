/* generated from functions/_lib/speak.js: spoken-form lexicon for the device-voice fallback */
(()=>{
// Spoken-form normalization for the whiteboard tutor voice (TTS input only; captions keep the written form).
// Order: symbols/ranges -> exact lexicon -> frequencies -> units -> lab-context electrolytes -> roman numerals -> word-acronyms -> spelled acronyms -> generic all-caps rule.
const esc = k => k.replace(/[.*+?^$\{}()|[\]\\]/g, '\\$&');
const EXACT = [
  ['PaCO2', 'P A C O 2'], ['PaO2', 'P A O 2'], ['PAO2', 'alveolar P A O 2'], ['PvCO2', 'P V C O 2'], ['SpO2', 'S P O 2'], ['SaO2', 'S A O 2'], ['SvO2', 'S V O 2'], ['FiO2', 'F I O 2'],
  ['EtCO2', 'end tidal C O 2'], ['ETCO2', 'end tidal C O 2'], ['HCO3-', 'bicarb'], ['HCO3', 'bicarb'], ['CO2', 'C O 2'], ['O2', 'O 2'],
  ['HbA1c', 'hemoglobin A 1 C'], ['Hb A1c', 'hemoglobin A 1 C'], ['A1c', 'A 1 C'], ['A1C', 'A 1 C'], ['HbSS', 'hemoglobin S S'], ['HbSC', 'hemoglobin S C'], ['HbS', 'hemoglobin S'], ['HbF', 'fetal hemoglobin'], ['HbA2', 'hemoglobin A 2'], ['Hgb', 'hemoglobin'], ['Hct', 'hematocrit'],
  ['IgE', 'I G E'], ['IgA', 'I G A'], ['IgG', 'I G G'], ['IgM', 'I G M'], ['IgD', 'I G D'], ['tTG', 'T T G'], ['pH', 'P H'], ['eGFR', 'E G F R'], ['fT4', 'free T 4'], ['β-hCG', 'beta H C G'], ['b-hCG', 'beta H C G'], ['hCG', 'H C G'],
  ['DTaP', 'D tap'], ['Tdap', 'T dap'], ['HepB', 'hep B'], ['HepA', 'hep A'], ['Hib', 'hib'], ['PrEP', 'prep'], ['BiPAP', 'bye pap'], ['MIS-C', 'M I S C'], ['IGF-1', 'I G F 1'],
  ['TEN-4-FACESp', 'TEN 4 FACES P'], ['NSAIDs', 'en-seds'], ['NSAID', 'en-sed'], ['Apgar', 'app-gar'], ['APGAR', 'app-gar'], ['ACEi', 'ace inhibitor'], ['ACE-I', 'ace inhibitor'], ['EKG/ECG', 'E K G'], ['ECG/EKG', 'E K G']
].sort((a, b) => b[0].length - a[0].length);
const WORDS = { NICU: 'nick-you', PICU: 'pick-you', CICU: 'kick-you', GERD: 'gerd', ELISA: 'eliza', MRSA: 'mersa', VACTERL: 'vac-terl', CHARGE: 'charge', SIDS: 'sids', AIDS: 'aids', ECMO: 'eck-mo', CPAP: 'see-pap',
  PEEP: 'peep', PALS: 'pals', LARC: 'lark', PANDAS: 'pandas', TORCH: 'torch', SCID: 'skid', BRUE: 'brew', HELLP: 'help', WAGR: 'wagger', MODY: 'moe-dee', PECARN: 'pea-carn', COVID: 'co-vid', SARS: 'sars', ACE: 'ace',
  POTS: 'pots', HEADSS: 'heads', HEEADSSS: 'heads', SBIRT: 'ess-bert', PEG: 'peg', PEP: 'pep', ROME: 'Rome', RICE: 'rice', NEXUS: 'nexus', CATCH: 'catch', MUDPILES: 'mud piles', SOAP: 'soap', STEMI: 'stem-ee' };
const LETTERS = new Set(('CBC BMP CMP WBC RBC CRP ESR LFT TSH EKG ECG EEG EMG MRI CT UA CSF HIV HPV HSV EBV CMV RSV VZV HAV HBV HCV ABG VBG BUN UTI URI ICU ED ER ENT OT PT PE VCUG RBUS ANA ASO AST ALT ALP GGT LDH LP IUD IUGR SGA LGA AGA ' +
  'ASD VSD PDA TOF TGA HLHS AV AVSD ITP TTP HUS DIC IBD UC IBS SLE JIA JDM KD AOM OME ADHD ODD OCD PTSD ID IQ IEP ABA NAT OI CF DMD SMA NF TSC GBS AML CML ATN AKI CKD ESRD UPJ VUR PUV DDH SCFE ACL MCL ' +
  'AAP CDC ACIP ABP FDA WHO NIH IDSA PIDS ISPAD CPR NRP ETT LMA IO OG NG GT TPN IVF IVIG OCP DMPA STI STD PID ART TB PPD IGRA BCG MMR MMRV IPV PCV MCV RV PCR SSRI SNRI TCA MAOI ARB ADH SIADH DI DM CAH ' +
  'PCOS ACTH GH IGF LH FSH TRH CRH VMA MIBG AFP DKA HHS IV IM PO SQ SC PRN NPO GI GU OB OR US ICP VP CN CNS PNS UMN LMN HR RR BP MAP SBP DBP BMI SDS DXA DEXA RDW MCH MCHC BNP INR PTT APTT NAAT ' +
  'RPR VDRL FTA HSP HSCT BMT NK EPO GCS PEWS SIRS ARDS BPD NEC ROP IVH PVL HIE RDS TTN PPHN MAS CLD PKU MSUD SCD UGI PFT FEV FVC DLCO ICS LABA SABA LTRA OSA ATP ADP ' +
  'USPSTF AHA ACC ATS ACOG NHLBI ADA ESPGHAN NASPGHAN WTF DTP DT TD PEF PTH ALS MS MG UV EMS ANC ALC AED ASA AOM EOM ICD NAS NOWS OUD AUD SUD IPV ACE-I ESBL VRE CRE CLABSI CAUTI').trim().split(/\s+/));
const VOWEL = /[AEIOUY]/;
const ORD = { 3: 'third', 6: 'sixth', 9: 'ninth', 12: 'twelfth' };
const UNIT = { mg: ['milligram', 'milligrams'], mcg: ['microgram', 'micrograms'], 'µg': ['microgram', 'micrograms'], ug: ['microgram', 'micrograms'], g: ['gram', 'grams'], kg: ['kilogram', 'kilograms'],
  mL: ['milliliter', 'milliliters'], ml: ['milliliter', 'milliliters'], L: ['liter', 'liters'], dL: ['deciliter', 'deciliters'], mEq: ['milliequivalent', 'milliequivalents'], mmol: ['millimole', 'millimoles'],
  mOsm: ['milliosmole', 'milliosmoles'], U: ['unit', 'units'], IU: ['international unit', 'international units'], units: ['unit', 'units'], unit: ['unit', 'units'], mmHg: ['millimeter of mercury', 'millimeters of mercury'], 'mm Hg': ['millimeter of mercury', 'millimeters of mercury'],
  cm: ['centimeter', 'centimeters'], mm: ['millimeter', 'millimeters'], h: ['hour', 'hours'], hr: ['hour', 'hours'], hrs: ['hour', 'hours'], min: ['minute', 'minutes'], d: ['day', 'days'], day: ['day', 'days'],
  dose: ['dose', 'doses'], wk: ['week', 'weeks'], mo: ['month', 'months'], yr: ['year', 'years'], y: ['year', 'years'], 'µL': ['microliter', 'microliters'], uL: ['microliter', 'microliters'], mm3: ['cubic millimeter', 'cubic millimeters'],
  m2: ['square meter', 'square meters'], kcal: ['kilocalorie', 'kilocalories'] };
const U1 = '(?:' + Object.keys(UNIT).sort((a, b) => b.length - a.length).map(esc).join('|') + ')';
const UEXPR = new RegExp('(\\d+(?:[.,]\\d+)*)?(\\s*)(' + U1 + '(?:\\s*/\\s*' + U1 + ')*)(?![A-Za-z0-9])', 'g');
const LABS = { Na: 'sodium', K: 'potassium', Cl: 'chloride', Ca: 'calcium', Mg: 'magnesium', Phos: 'phosphorus', Cr: 'creatinine', Hb: 'hemoglobin', Plt: 'platelets', Glu: 'glucose', Alb: 'albumin', Bili: 'bilirubin' };
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
const uw = (p, i, one) => { const u = UNIT[p]; if (!u) return p; return i === 0 ? (one ? u[0] : u[1]) : 'per ' + u[0]; };
function spellTok(t) { const pl = /[A-Z0-9]s$/.test(t) && t.length > 2; if (pl) t = t.slice(0, -1); const out = t.match(/[A-Z]|\d+/g).join(' '); return pl ? out + "'s" : out; }
function speakable(input) {
  let s = ' ' + String(input || '') + ' ';
  s = s.replace(/<-+|->/g, ' ').replace(/[\u2018\u2019]/g, "'");
  s = s.replace(/[x×]\s*10\s*\^?\s*(\d+)\s*\/\s*L\b/g, (m, e) => ' times ten to the ' + (ORD[e] || e + 'th') + ' per liter');
  s = s.replace(/≥/g, ' greater than or equal to ').replace(/≤/g, ' less than or equal to ').replace(/±/g, ' plus or minus ').replace(/→/g, ' leads to ').replace(/~\s*(?=\d)/g, 'about ');
  s = s.replace(/°\s*C\b/g, ' degrees Celsius').replace(/°\s*F\b/g, ' degrees Fahrenheit');
  s = s.replace(/(\d)\s*%/g, '$1 percent');
  s = s.replace(/(\d)\s*[–—-]\s*(\d)/g, '$1 to $2');
  s = s.replace(/<\s*(?=\d)/g, ' less than ').replace(/>\s*(?=\d)/g, ' greater than ');
  s = s.replace(/\bw\/o\b/gi, 'without').replace(/\bw\//gi, 'with ').replace(/\bvs\.?(?=\s)/gi, 'versus').replace(/\be\.g\.,?/gi, 'for example,').replace(/\bi\.e\.,?/gi, 'that is,').replace(/\s&\s/g, ' and ');
  for (const [k, v] of EXACT) s = s.replace(new RegExp('(^|[^A-Za-z0-9])' + esc(k) + '(?![A-Za-z0-9])', 'g'), (m, pre) => pre + v);
  s = s.replace(/\bq\.?\s?(\d+)\s*(?:to|[–-])?\s*(\d+)?\s*(?:h|hr|hrs|hours?)\b/gi, (m, a, b) => 'every ' + a + (b ? ' to ' + b : '') + ' hours');
  s = s.replace(/\b(?:BID|b\.i\.d\.?)(?![A-Za-z])/g, 'twice daily').replace(/\b(?:TID|t\.i\.d\.?)(?![A-Za-z])/g, 'three times daily').replace(/\b(?:QID|q\.i\.d\.?)(?![A-Za-z])/g, 'four times daily')
    .replace(/\b(?:QHS|qhs)\b/g, 'at bedtime').replace(/\b(?:QD|qd)\b/g, 'daily').replace(/\bq\s?(?:AM|am)\b/g, 'every morning');
  s = s.replace(/(\d)\s*\/\s*(µL|uL|mm3|mm³)(?![A-Za-z0-9])/g, '$1 per microliter');
  s = s.replace(UEXPR, (m, num, sp, expr) => {
    const parts = expr.split(/\s*\/\s*/);
    const pre = m.slice(0, m.length - (num || '').length - sp.length - expr.length);
    if (!num && parts.length < 2) return m;              // bare "g", "d", "y" in prose stay as they are
    if (num && !sp && parts.length < 2 && /^(d|y|h|U|L)$/.test(parts[0]) && false) return m;
    const one = num && /^1(?:\.0+)?$/.test(num);
    const w = parts.map((p, i) => uw(p, i, one || !num && false));
    if (!num) w[0] = (UNIT[parts[0]] || [parts[0], parts[0]])[1];
    return pre + (num ? num.replace(/,/g, '') + ' ' : (sp || '')) + w.join(' ');
  });
  s = s.replace(/\bmEq\b/g, 'milliequivalents');
  s = s.replace(/\b(Na|K|Cl|Ca|Mg|Phos|Cr|Hb|Plt|Glu|Alb|Bili)\b(?=\s*(?:of\s+|is\s+|was\s+|[:=]\s*|less than |greater than )?\d)/g, (m, k) => LABS[k]);
  s = s.replace(/\b(type|grade|stage|class|phase|factor|Factor|Type|Grade|Stage|Class|CN|Rome|ROME)\s+(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\b/g, (m, w, r) => (w === 'CN' ? 'cranial nerve' : w === 'ROME' ? 'Rome' : w) + ' ' + ROMAN[r]);
  s = s.replace(/\b[A-Z][A-Z0-9]*[A-Z0-9]s?\b/g, t => {
    const base = /[A-Z0-9]s$/.test(t) && t.length > 2 ? t.slice(0, -1) : t;
    if (WORDS[t]) return WORDS[t]; if (WORDS[base]) return WORDS[base] + 's';
    if (LETTERS.has(t) || LETTERS.has(base)) return spellTok(t);
    if (/\d/.test(base)) return spellTok(t);
    if (!VOWEL.test(base)) return spellTok(t);
    return t.toLowerCase();
  });
  return s.replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}
window.PrismSpeak=speakable;})();
