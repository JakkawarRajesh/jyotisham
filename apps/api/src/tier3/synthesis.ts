import { GoogleGenAI } from '@google/genai';
import {
  RASHIS,
  getNamakaranaNameSuggestions,
  type ChartSnapshot,
  type GrahaPosition,
  type PhalitaCitationTag,
  type PhalitaReport,
  type PhalitaSection,
  type ReportLanguage,
  type SevenPlanetName,
} from '@jyotisham/contracts';
import { SEVEN_PLANETS } from '../tier2/relationships.js';

function findGraha(snapshot: ChartSnapshot, planet: string): GrahaPosition {
  const g = snapshot.grahas.find((x) => x.planet === planet);
  if (!g) throw new Error(`Graha ${planet} missing from ChartSnapshot`);
  return g;
}

function getHouseLord(snapshot: ChartSnapshot, house: number): SevenPlanetName {
  const rashiIdx = ((snapshot.lagna.rashiIndex - 1 + (house - 1)) % 12) + 1;
  return RASHIS[rashiIdx - 1].ruler;
}

function findRashiInVarga(vargaMap: Record<number, string[]>, entity: string): number {
  for (let r = 1; r <= 12; r++) {
    if (vargaMap[r]?.includes(entity)) return r;
  }
  return 1;
}

const SECTION_TITLES: Record<ReportLanguage, Record<PhalitaSection['key'], string>> = {
  en: {
    panchanga_namakarana: '1. Janma Panchanga & Namakarana',
    temperament_lagna: '2. Core Temperament & Physical Nature',
    education_intellect: '3. Intellect & Educational Aptitudes',
    vitality_lifestyle: '4. Vitality & Lifestyle Inclinations',
    career_dharma: '5. Career Aptitudes & Public Impact',
    relationships_support: '6. Relationships & Support Systems',
    life_timeline: '7. Life Timeline (Vimshottari Dasha Roadmap)',
  },
  te: {
    panchanga_namakarana: '1. జన్మ పంచాంగం మరియు నామకరణ అక్షరాలు',
    temperament_lagna: '2. సహజ స్వభావం మరియు లగ్న బలం',
    education_intellect: '3. బుద్ధి, విద్య మరియు అభ్యాస సామర్థ్యం',
    vitality_lifestyle: '4. జీవనశైలి, శక్తి మరియు దినచర్య',
    career_dharma: '5. వృత్తి, ధర్మం మరియు సామాజిక ప్రభావం',
    relationships_support: '6. కుటుంబం, అనుబంధాలు మరియు సహకారం',
    life_timeline: '7. జీవిత కాలచక్రం (వింశోత్తరి దశా మార్గదర్శి)',
  },
  hi: {
    panchanga_namakarana: '1. जन्म पञ्चांग एवं नामकरण अक्षर',
    temperament_lagna: '2. मूल स्वभाव, लग्न एवं व्यक्तित्व',
    education_intellect: '3. बुद्धि, शिक्षा एवं सीखने की प्रवृत्ति',
    vitality_lifestyle: '4. जीवनशक्ति एवं संतुलित दिनचर्या',
    career_dharma: '5. कर्म, आजीविका एवं सामाजिक योगदान',
    relationships_support: '6. परिवार, सहयोग एवं पारस्परिक संबंध',
    life_timeline: '7. जीवन कालक्रम (विंशोत्तरी दशा मार्गदर्शिका)',
  },
};

const DISCLAIMERS: Record<ReportLanguage, { adult: string; minor: string }> = {
  en: {
    adult:
      'Classical Jyotisham outlines karmic inclinations, aptitudes, and temporal cycles; every statement below is strictly grounded in verified Tier 1 & Tier 2 JSON data.',
    minor:
      'Developmental & Minor-Safe Framing Active: This blueprint focuses exclusively on cognitive strengths, creative aptitudes, and supportive learning environments. Longevity, medical, or fatalistic claims are strictly excluded.',
  },
  te: {
    adult:
      'శాస్త్రీయ జ్యోతిష్యం సహజ ప్రవృత్తులు, ప్రతిభ మరియు కాలచక్ర ధోరణులను సూచిస్తుంది. ఈ నివేదిక పూర్తిగా గణిత మరియు శాస్త్ర నిర్ధారిత JSON డేటాపై ఆధారపడి ఉంది.',
    minor:
      'బాల్య/వికాస సురక్షిత నివేదిక: ఇది కేవలం మేధో బలాలు, అభ్యాస శైలి మరియు సహాయక వాతావరణంపై మాత్రమే దృష్టి పెడుతుంది.',
  },
  hi: {
    adult:
      'शास्त्रीय ज्योतिष केवल स्वाभाविक प्रवृत्तियों, क्षमताओं और समय-चक्र का मार्गदर्शन देता है। यह विवरण पूर्णतः सत्यापित गणितीय एवं शास्त्रीय JSON डेटा पर आधारित है।',
    minor:
      'बाल-सुरक्षित विकास मार्गदर्शन: यह विवरण केवल बौद्धिक क्षमताओं, सीखने की शैली और सहायक वातावरण पर केंद्रित है।',
  },
};

export function generateDeterministicPhalitaReport(
  snapshot: ChartSnapshot,
  language: ReportLanguage = 'en',
): PhalitaReport {
  const titles = SECTION_TITLES[language];
  const moon = findGraha(snapshot, 'Moon');
  const sun = findGraha(snapshot, 'Sun');
  const mercury = findGraha(snapshot, 'Mercury');
  const jupiter = findGraha(snapshot, 'Jupiter');
  const venus = findGraha(snapshot, 'Venus');
  const mars = findGraha(snapshot, 'Mars');
  const lagnaLord = findGraha(snapshot, snapshot.lagna.lord);

  const fifthLord = findGraha(snapshot, getHouseLord(snapshot, 5));
  const fourthLord = findGraha(snapshot, getHouseLord(snapshot, 4));
  const tenthLord = findGraha(snapshot, getHouseLord(snapshot, 10));
  const seventhLord = findGraha(snapshot, getHouseLord(snapshot, 7));

  const d9LagnaRashiIdx = findRashiInVarga(snapshot.vargas.D9, 'Lagna');
  const d9LagnaRashi = RASHIS[d9LagnaRashiIdx - 1].englishName;
  const d10TenthLordRashi = RASHIS[findRashiInVarga(snapshot.vargas.D10, tenthLord.planet) - 1].englishName;
  const d24MercuryRashi = RASHIS[findRashiInVarga(snapshot.vargas.D24, 'Mercury') - 1].englishName;

  const strongestPlanet = SEVEN_PLANETS.reduce((best, curr) =>
    snapshot.shadbala[curr].totalRupas > snapshot.shadbala[best].totalRupas ? curr : best,
  'Sun' as SevenPlanetName);

  const activeYogas = snapshot.yogas.filter((y) => y.isPresent && y.category !== 'DOSHA');
  const kujaDosha = snapshot.yogas.find((y) => y.id === 'dosha-kuja');

  const elementsCount: Record<string, number> = {};
  for (const g of snapshot.grahas) {
    const elem = RASHIS[g.rashiIndex - 1].element;
    elementsCount[elem] = (elementsCount[elem] ?? 0) + 1;
  }
  const dominantElement = Object.entries(elementsCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Agni (Fire)';

  const nowMs = Date.now();
  const currentMd =
    snapshot.dashas.find((md) => Date.parse(md.startDate) <= nowMs && nowMs < Date.parse(md.endDate)) ??
    snapshot.dashas[0];
  const currentAd =
    currentMd?.children?.find((ad) => Date.parse(ad.startDate) <= nowMs && nowMs < Date.parse(ad.endDate)) ??
    currentMd?.children?.[0];

  const lagnaRashiDef = RASHIS[snapshot.lagna.rashiIndex - 1];
  const moonRashiDef = RASHIS[moon.rashiIndex - 1];
  const janmaRashi = snapshot.panchanga.janmaRashi ?? {
    name: moonRashiDef.englishName,
    sanskritName: moonRashiDef.sanskritName,
    index: moonRashiDef.index,
  };
  const suggestedNames =
    snapshot.panchanga.suggestedNames && snapshot.panchanga.suggestedNames.length > 0
      ? snapshot.panchanga.suggestedNames
      : getNamakaranaNameSuggestions(snapshot.panchanga.birthPadaSyllable);
  const janmaNamaLabel = snapshot.birthInput.janmaNama?.trim();
  const vargottamaPlanets = snapshot.grahas.filter((g) => g.isVargottama).map((g) => g.planet);

  const cite = (c: PhalitaCitationTag): PhalitaCitationTag => c;

  // Build language-specific grounded paragraphs
  const buildText = (en: string, te: string, hi: string): string =>
    language === 'te' ? te : language === 'hi' ? hi : en;

  const sections: PhalitaSection[] = [
    {
      key: 'panchanga_namakarana',
      title: titles.panchanga_namakarana,
      paragraphs: [
        {
          text: buildText(
            `Birth occurred on ${snapshot.panchanga.vara.sanskritName} (${snapshot.panchanga.vara.name}, ruled by ${snapshot.panchanga.vara.planetRuler})${snapshot.panchanga.vara.adjustedForSunrise ? ' — mapped to the prior Vedic solar day because birth preceded local sunrise' : ''}, under ${snapshot.panchanga.tithi.paksha} Paksha ${snapshot.panchanga.tithi.name} (Tithi #${snapshot.panchanga.tithi.number}), ${snapshot.panchanga.nityaYoga.name} Nitya Yoga, and ${snapshot.panchanga.karana.name} Karana.`,
            `జన్మదినం ${snapshot.panchanga.vara.sanskritName} (${snapshot.panchanga.vara.planetRuler} అధిపతి), ${snapshot.panchanga.tithi.paksha} పక్ష ${snapshot.panchanga.tithi.name} తిథి (#${snapshot.panchanga.tithi.number}), ${snapshot.panchanga.nityaYoga.name} నిత్య యోగం మరియు ${snapshot.panchanga.karana.name} కరణంలో జరిగింది.`,
            `जन्म ${snapshot.panchanga.vara.sanskritName} (${snapshot.panchanga.vara.planetRuler} स्वामी), ${snapshot.panchanga.tithi.paksha} पक्ष ${snapshot.panchanga.tithi.name} तिथि (#${snapshot.panchanga.tithi.number}), ${snapshot.panchanga.nityaYoga.name} नित्य योग और ${snapshot.panchanga.karana.name} करण में हुआ।`,
          ),
          citations: [
            cite({
              id: 'cit-panchanga-tithi',
              label: `${snapshot.panchanga.tithi.paksha} ${snapshot.panchanga.tithi.name} · ${snapshot.panchanga.vara.sanskritName} | Vedanga Jyotisha`,
              classicalSource: 'Vedanga Jyotisha & Surya Siddhanta Panchanga',
              jsonPath: 'panchanga',
              mathSummary: `Tithi #${snapshot.panchanga.tithi.number}, Vara=${snapshot.panchanga.vara.sanskritName}, Yoga=${snapshot.panchanga.nityaYoga.name}, Karana=${snapshot.panchanga.karana.name}`,
            }),
          ],
        },
        {
          text: buildText(
            `Janma Rashi (Moon Sign) is ${janmaRashi.sanskritName} (${janmaRashi.name}) and Janma Nakshatra is ${snapshot.panchanga.nakshatra.name} Pada ${snapshot.panchanga.nakshatra.pada} (Dasha Lord: ${snapshot.panchanga.nakshatra.lord}, Gana: ${snapshot.panchanga.nakshatra.gana}, Nadi: ${snapshot.panchanga.nakshatra.nadi}). Across the 27 Nakshatras (108 Padas), the 4 Namakarana starting syllables for ${snapshot.panchanga.nakshatra.name} are ${snapshot.panchanga.namakaranaSyllables.join(', ')}, with Pada ${snapshot.panchanga.nakshatra.pada} assigning "${snapshot.panchanga.birthPadaSyllable}". Traditional birth-name examples beginning with "${snapshot.panchanga.birthPadaSyllable}" include ${suggestedNames.join(', ')}.`,
            `జన్మ రాశి ${janmaRashi.sanskritName} (${janmaRashi.name}) మరియు జన్మ నక్షత్రం ${snapshot.panchanga.nakshatra.name} పాదం ${snapshot.panchanga.nakshatra.pada} (దశాధిపతి: ${snapshot.panchanga.nakshatra.lord}, గణం: ${snapshot.panchanga.nakshatra.gana}, నాడి: ${snapshot.panchanga.nakshatra.nadi}). మొత్తం 108 నక్షత్ర పాదాలలో ఈ నక్షత్రానికి నాలుగు నామకరణ అక్షరాలు ${snapshot.panchanga.namakaranaSyllables.join(', ')} — పాదం ${snapshot.panchanga.nakshatra.pada} అక్షరం "${snapshot.panchanga.birthPadaSyllable}". దీనికి తగిన సంప్రదాయ జన్మ నామ ఉదాహరణలు: ${suggestedNames.join(', ')}.`,
            `जन्म राशि ${janmaRashi.sanskritName} (${janmaRashi.name}) और जन्म नक्षत्र ${snapshot.panchanga.nakshatra.name} चरण ${snapshot.panchanga.nakshatra.pada} (दशा स्वामी: ${snapshot.panchanga.nakshatra.lord}, गण: ${snapshot.panchanga.nakshatra.gana}, नाड़ी: ${snapshot.panchanga.nakshatra.nadi}) है। 108 चरणों की परंपरा में इस नक्षत्र के चार नामकरण अक्षर ${snapshot.panchanga.namakaranaSyllables.join(', ')} हैं, जिनमें चरण ${snapshot.panchanga.nakshatra.pada} का अक्षर "${snapshot.panchanga.birthPadaSyllable}" है (उदाहरण नाम: ${suggestedNames.join(', ')})।`,
          ),
          citations: [
            cite({
              id: 'cit-nakshatra-namakarana',
              label: `${snapshot.panchanga.nakshatra.name} Pada ${snapshot.panchanga.nakshatra.pada} ("${snapshot.panchanga.birthPadaSyllable}") | BPHS Nakshatra Pada`,
              classicalSource: 'Traditional Namakarana & BPHS Ch. 3',
              jsonPath: 'panchanga.namakaranaSyllables',
              planet: 'Moon',
              mathSummary: `Moon at ${moon.longitude.toFixed(2)}° (${janmaRashi.sanskritName}) -> Nakshatra #${snapshot.panchanga.nakshatra.index} Pada ${snapshot.panchanga.nakshatra.pada} -> "${snapshot.panchanga.birthPadaSyllable}"`,
            }),
          ],
        },
        {
          text: buildText(
            `Janma Nama vs. Vyavaharika Nama: ${janmaNamaLabel ? `Recorded Janma Nama (Rashi Name) is "${janmaNamaLabel}" alongside Vyavaharika Nama (calling/official name) "${snapshot.birthInput.fullName}".` : `Vyavaharika Nama (everyday/official name) is "${snapshot.birthInput.fullName}", while the traditional Janma Nama (Rashi Name) begins with "${snapshot.panchanga.birthPadaSyllable}".`} Because the Moon governs the mind (Manas) and speech carries vibrational resonance (Nada), aligning the sacred Janma Nama with the Moon's Pada Akshara harmonizes mental disposition and enables priests during temple Sankalpam to recognize the native's Janma Rashi (${janmaRashi.sanskritName}) directly from the birth name.`,
            `జన్మ నామం vs వ్యవహారిక నామం: ${janmaNamaLabel ? `నమోదు చేసిన జన్మ (రాశి) నామం "${janmaNamaLabel}" మరియు వ్యవహారిక (రోజువారీ/అధికారిక) నామం "${snapshot.birthInput.fullName}".` : `వ్యవహారిక (అధికారిక) నామం "${snapshot.birthInput.fullName}" కాగా, సంప్రదాయ జన్మ (రాశి) నామం "${snapshot.panchanga.birthPadaSyllable}" అక్షరంతో ప్రారంభమవుతుంది.`} చంద్రుడు మనస్సుకు (మనస్సు-నాద స్పందనకు) కారకుడవడం వల్ల జన్మ నామాన్ని చంద్ర పాదాక్షరంతో అనుసంధానించడం మానసిక సమతుల్యతను ఇస్తుంది; అలాగే ఆలయ సంకల్పంలో పూజారి జన్మ నామం వినగానే జన్మ రాశి (${janmaRashi.sanskritName}) వెంటనే గుర్తించగలరు.`,
            `जन्म नाम बनाम व्यावहारिक नाम: ${janmaNamaLabel ? `अभिलेखित जन्म (राशि) नाम "${janmaNamaLabel}" और व्यावहारिक (दैनिक/आधिकारिक) नाम "${snapshot.birthInput.fullName}" है।` : `व्यावहारिक (आधिकारिक) नाम "${snapshot.birthInput.fullName}" है, जबकि पारंपरिक जन्म (राशि) नाम "${snapshot.panchanga.birthPadaSyllable}" अक्षर से आरंभ होता है।`} चंद्रमा मन (मनस) का कारक है और नाद ध्वनि की ऊर्जा से जुड़ा है; इसलिए जन्म नाम को चंद्र नक्षत्र चरण के अक्षर से जोड़ने से मानसिक सामंजस्य बनता है और मंदिर संकल्प में जन्म नाम सुनकर ही जन्म राशि (${janmaRashi.sanskritName}) स्पष्ट हो जाती है।`,
          ),
          citations: [
            cite({
              id: 'cit-janma-vyavaharika-nama',
              label: `Janma Nama ("${snapshot.panchanga.birthPadaSyllable}" / ${janmaRashi.sanskritName}) vs. Vyavaharika Nama | Grihya & Muhurta Tradition`,
              classicalSource: 'Grihya Sutras Namakarana Samskara & BPHS Moon (Manas)',
              jsonPath: 'panchanga.birthPadaSyllable',
              planet: 'Moon',
              mathSummary: `Janma Rashi=${janmaRashi.sanskritName}, Pada Akshara="${snapshot.panchanga.birthPadaSyllable}", Examples=[${suggestedNames.join(', ')}]`,
            }),
          ],
        },
      ],
    },
    {
      key: 'temperament_lagna',
      title: titles.temperament_lagna,
      paragraphs: [
        {
          text: buildText(
            `The Ascendant (Lagna) rises in ${snapshot.lagna.rashi} (${lagnaRashiDef.element}, ${lagnaRashiDef.modality}) at ${snapshot.lagna.degreeInRashi.toFixed(2)}° in ${snapshot.lagna.nakshatra} Pada ${snapshot.lagna.pada}. Lagna Lord ${lagnaLord.planet} is placed in House ${lagnaLord.house} (${lagnaLord.rashi}) with ${lagnaLord.dignity} dignity${lagnaLord.isVargottama ? ' and Vargottama reinforcement' : ''}, shaping a core temperament anchored by ${moon.nakshatra} Moon (${moon.rashi}, House ${moon.house}) and D9 Navamsha Lagna in ${d9LagnaRashi}.`,
            `లగ్నం ${snapshot.lagna.rashi} రాశిలో ${snapshot.lagna.degreeInRashi.toFixed(2)}° వద్ద (${snapshot.lagna.nakshatra} పాదం ${snapshot.lagna.pada}) ఉదయించింది. లగ్నాధిపతి ${lagnaLord.planet} ${lagnaLord.house}వ భావంలో (${lagnaLord.rashi}, ${lagnaLord.dignity}) స్థితి చెందడం, ${moon.nakshatra} చంద్రుడు మరియు నవాంశ లగ్నం ${d9LagnaRashi} సహజ వ్యక్తిత్వాన్ని బలపరుస్తాయి.`,
            `लग्न ${snapshot.lagna.rashi} (${lagnaRashiDef.element}) में ${snapshot.lagna.degreeInRashi.toFixed(2)}° पर (${snapshot.lagna.nakshatra} चरण ${snapshot.lagna.pada}) उदित है। लग्नेश ${lagnaLord.planet} भाव ${lagnaLord.house} (${lagnaLord.rashi}, ${lagnaLord.dignity}) में स्थित हैं तथा चंद्रमा ${moon.nakshatra} में और नवमांश लग्न ${d9LagnaRashi} में है।`,
          ),
          citations: [
            cite({
              id: 'cit-lagna-lord',
              label: `Lagna ${snapshot.lagna.rashi} · Lord ${lagnaLord.planet} in House ${lagnaLord.house} (${lagnaLord.dignity}) | BPHS Ch. 11`,
              classicalSource: 'BPHS Ch. 11 & Brihat Jataka Ch. 1',
              jsonPath: `grahas[${lagnaLord.planet}]`,
              planet: lagnaLord.planet,
              house: lagnaLord.house,
              mathSummary: `Lagna=${snapshot.lagna.degree.toFixed(2)}°, Lord=${lagnaLord.planet} @ ${lagnaLord.degreeInRashi.toFixed(2)}° ${lagnaLord.rashi}`,
            }),
            ...(vargottamaPlanets.length > 0
              ? [
                  cite({
                    id: 'cit-vargottama',
                    label: `Vargottama (${vargottamaPlanets.join(', ')}) | Phaladeepika Ch. 3`,
                    classicalSource: 'Phaladeepika Ch. 3 (Vargottama Strength)',
                    jsonPath: 'vargas.D9',
                    mathSummary: `Same sign in D1 & D9: ${vargottamaPlanets.join(', ')}`,
                  }),
                ]
              : []),
          ],
        },
      ],
    },
    {
      key: 'education_intellect',
      title: titles.education_intellect,
      paragraphs: [
        {
          text: buildText(
            `Cognitive and learning patterns center on House 5 (Lord ${fifthLord.planet} in House ${fifthLord.house}, ${fifthLord.dignity}) and House 4 (Lord ${fourthLord.planet} in House ${fourthLord.house}). Mercury (${mercury.dignity}, House ${mercury.house}, Shadbala ${snapshot.shadbala.Mercury.totalRupas} Rupas) and Jupiter (${jupiter.dignity}, House ${jupiter.house}, Shadbala ${snapshot.shadbala.Jupiter.totalRupas} Rupas) guide analytical clarity, with Mercury placed in ${d24MercuryRashi} in the D24 Chaturvimshamsha learning chart.`,
            `విద్య మరియు బుద్ధి వికాసానికి 5వ భావాధిపతి ${fifthLord.planet} (${fifthLord.house}వ భావం, ${fifthLord.dignity}) మరియు 4వ భావాధిపతి ${fourthLord.planet} (${fourthLord.house}వ భావం) కీలకం. బుధుడు (${mercury.dignity}, D24 లో ${d24MercuryRashi}) మరియు గురువు (${jupiter.dignity}) అభ్యాస స్పష్టతను అందిస్తారు.`,
            `बौद्धिक और शैक्षणिक प्रवृत्तियाँ पंचमेश ${fifthLord.planet} (भाव ${fifthLord.house}, ${fifthLord.dignity}) और चतुर्थेश ${fourthLord.planet} (भाव ${fourthLord.house}) से निर्देशित होती हैं। बुध (${mercury.dignity}, D24 में ${d24MercuryRashi}) और गुरु (${jupiter.dignity}) सीखने की स्पष्टता को दर्शाते हैं।`,
          ),
          citations: [
            cite({
              id: 'cit-intellect-mercury',
              label: `Mercury in House ${mercury.house} (${mercury.rashi}, ${mercury.dignity}) · D24 ${d24MercuryRashi} | BPHS Ch. 16`,
              classicalSource: 'BPHS Ch. 16 & D24 Siddhamsa',
              jsonPath: 'vargas.D24',
              planet: 'Mercury',
              house: mercury.house,
              mathSummary: `Mercury Shadbala=${snapshot.shadbala.Mercury.totalRupas} Rupas (req ${snapshot.shadbala.Mercury.requiredRupas}), D24=${d24MercuryRashi}`,
            }),
          ],
        },
      ],
    },
    {
      key: 'vitality_lifestyle',
      title: titles.vitality_lifestyle,
      paragraphs: [
        {
          text: buildText(
            `Vitality and daily rhythm reflect the ${dominantElement} elemental emphasis across the natal chart, alongside Sun in House ${sun.house} (${sun.rashi}, ${sun.dignity}) and Moon in House ${moon.house} (${moon.rashi}, ${moon.dignity}). Balanced routines aligned with ${dominantElement} tendencies—steady sleep, hydration, and structured physical movement—support sustained vigor without extreme exertion.`,
            `జాతకంలో ${dominantElement} తత్వం ప్రధానంగా ఉండి, సూర్యుడు ${sun.house}వ భావంలో (${sun.dignity}) మరియు చంద్రుడు ${moon.house}వ భావంలో (${moon.dignity}) ఉన్నారు. క్రమబద్ధమైన దినచర్య, సమతుల్య విశ్రాంతి ఉత్సాహాన్ని నిలుపుతాయి.`,
            `कुंडली में ${dominantElement} तत्व की प्रधानता है और सूर्य भाव ${sun.house} (${sun.dignity}) तथा चंद्रमा भाव ${moon.house} (${moon.dignity}) में स्थित हैं। नियमित दिनचर्या और संतुलित विश्राम ऊर्जा को बनाए रखते हैं।`,
          ),
          citations: [
            cite({
              id: 'cit-vitality-sun-moon',
              label: `Sun House ${sun.house} (${sun.dignity}) · Moon House ${moon.house} (${moon.dignity}) | Brihat Jataka Ch. 2`,
              classicalSource: 'Brihat Jataka Ch. 2 (Elemental & Luminary Balance)',
              jsonPath: 'grahas[Sun]',
              planet: 'Sun',
              house: sun.house,
              mathSummary: `Dominant element=${dominantElement}, Sun=${sun.dignity}, Moon=${moon.dignity}`,
            }),
          ],
        },
      ],
    },
    {
      key: 'career_dharma',
      title: titles.career_dharma,
      paragraphs: [
        {
          text: buildText(
            `Public impact and vocational direction are anchored by House 10 Lord ${tenthLord.planet} in House ${tenthLord.house} (${tenthLord.dignity}) and placed in ${d10TenthLordRashi} in the D10 Dashamsha chart. In Shadbala, ${strongestPlanet} leads with ${snapshot.shadbala[strongestPlanet].totalRupas} Rupas (${snapshot.shadbala[strongestPlanet].isAdequate ? 'above classical threshold' : 'building strength'}). ${activeYogas.length > 0 ? `Supporting classical combinations include ${activeYogas.map((y) => y.name).join(', ')}.` : 'Consistent effort across House 10 themes builds steady mastery.'}`,
            `కర్మ స్థానం (10వ భావాధిపతి ${tenthLord.planet}) ${tenthLord.house}వ భావంలో (${tenthLord.dignity}) మరియు D10 దశాంశలో ${d10TenthLordRashi} లో ఉంది. షడ్బలంలో ${strongestPlanet} (${snapshot.shadbala[strongestPlanet].totalRupas} రూపాలు) అగ్రస్థానంలో ఉంది.${activeYogas.length > 0 ? ` చురుకైన యోగాలు: ${activeYogas.map((y) => y.name).join(', ')}.` : ''}`,
            `कर्म और सामाजिक योगदान दशमेश ${tenthLord.planet} (भाव ${tenthLord.house}, ${tenthLord.dignity}) तथा D10 दशमांश में ${d10TenthLordRashi} स्थिति से जुड़ा है। षड्बल में ${strongestPlanet} (${snapshot.shadbala[strongestPlanet].totalRupas} रूप) सर्वाधिक बलवान हैं।${activeYogas.length > 0 ? ` प्रमुख योग: ${activeYogas.map((y) => y.name).join(', ')}।` : ''}`,
          ),
          citations: [
            cite({
              id: 'cit-career-d10',
              label: `10th Lord ${tenthLord.planet} in House ${tenthLord.house} · D10 ${d10TenthLordRashi} · Strongest ${strongestPlanet} (${snapshot.shadbala[strongestPlanet].totalRupas} Rupas) | BPHS Ch. 21 & 27`,
              classicalSource: 'BPHS Ch. 21 (Karma Bhava) & Ch. 27 (Shadbala)',
              jsonPath: `shadbala.${strongestPlanet}`,
              planet: tenthLord.planet,
              house: tenthLord.house,
              mathSummary: `10th Lord=${tenthLord.planet} in H${tenthLord.house}; Strongest Shadbala=${strongestPlanet} (${snapshot.shadbala[strongestPlanet].totalRupas} Rupas)`,
            }),
            ...activeYogas.slice(0, 3).map((y) =>
              cite({
                id: `cit-${y.id}`,
                label: `${y.name} | ${y.classicalSource}`,
                classicalSource: y.classicalSource,
                jsonPath: `yogas[${y.id}]`,
                yogaId: y.id,
                planet: y.involvedPlanets[0],
                house: y.involvedHouses[0],
                mathSummary: y.description ?? y.name,
              }),
            ),
          ],
        },
      ],
    },
    {
      key: 'relationships_support',
      title: titles.relationships_support,
      paragraphs: [
        {
          text: snapshot.isMinor
            ? buildText(
                `Supportive family and peer foundations reflect House 2, House 4 (${fourthLord.planet} in House ${fourthLord.house}), and House 7 (${seventhLord.planet} in House ${seventhLord.house}), alongside Jupiter (${jupiter.dignity}) and Venus (${venus.dignity}). Encouraging collaborative play, emotional security at home, and respectful communication nurtures healthy social development.`,
                `కుటుంబ వాతావరణం మరియు స్నేహపూర్వక సహకారానికి 2, 4 (${fourthLord.planet}), 7వ భావాలు మరియు గురు-శుక్రుల స్థితి ఆధారం. ప్రోత్సాహకరమైన కుటుంబ వాతావరణం సామాజిక నైపుణ్యాలను పెంపొందిస్తుంది.`,
                `परिवार और सहयोग की नींव द्वितीय, चतुर्थ (${fourthLord.planet}) और सप्तम भाव (${seventhLord.planet}) तथा गुरु-शुक्र की स्थिति से बनती है। सहयोगी और सुरक्षित पारिवारिक वातावरण सकारात्मक सामाजिक विकास देता है।`,
              )
            : buildText(
                `Relational harmony and support networks draw from House 2, House 4 (${fourthLord.planet} in House ${fourthLord.house}), and House 7 (Lord ${seventhLord.planet} in House ${seventhLord.house}, ${seventhLord.dignity}), supported by Venus (${venus.dignity}, House ${venus.house}) and Jupiter (${jupiter.dignity}, House ${jupiter.house}). ${kujaDosha ? (kujaDosha.isPresent ? `Mars in House ${mars.house} indicates active Kuja Dosha considerations for partnership matching.` : `Mars in House ${mars.house} triggers a Kuja Dosha check that is classically neutralized (${kujaDosha.cancellationNotes?.join('; ')}).`) : `Mars in House ${mars.house} lies outside Kuja Dosha houses.`}`,
                `కుటుంబం మరియు భాగస్వామ్య సంబంధాలు 2, 4, 7వ భావాధిపతి ${seventhLord.planet} (${seventhLord.house}వ భావం, ${seventhLord.dignity}) మరియు శుక్ర-గురుల స్థితిపై ఆధారపడతాయి. ${kujaDosha ? (kujaDosha.isPresent ? `కుజుడు ${mars.house}వ భావంలో ఉండటం వల్ల కుజ దోష పరిశీలన అవసరం.` : `కుజ దోషం శాస్త్రీయంగా నివృత్తి చెందింది (${kujaDosha.cancellationNotes?.join('; ')}).`) : `కుజుడు ${mars.house}వ భావంలో దోష రహితంగా ఉన్నాడు.`}`,
                `पारिवारिक और साझेदारी संबंध द्वितीय, चतुर्थ एवं सप्तमेश ${seventhLord.planet} (भाव ${seventhLord.house}, ${seventhLord.dignity}) तथा शुक्र-गुरु की स्थिति से जुड़े हैं। ${kujaDosha ? (kujaDosha.isPresent ? `मंगल भाव ${mars.house} में होने से कुज दोष विचारणीय है।` : `मंगल भाव ${mars.house} में है, परंतु शास्त्रीय नियम से दोष निरस्त है (${kujaDosha.cancellationNotes?.join('; ')})।`) : `मंगल भाव ${mars.house} में कुज दोष से मुक्त है।`}`,
              ),
          citations: [
            cite({
              id: 'cit-relationships-h7',
              label: `7th Lord ${seventhLord.planet} in House ${seventhLord.house} · Venus ${venus.dignity} | BPHS Ch. 18`,
              classicalSource: 'BPHS Ch. 18 & D9 Navamsha',
              jsonPath: `grahas[${seventhLord.planet}]`,
              planet: seventhLord.planet,
              house: seventhLord.house,
              mathSummary: `7th Lord=${seventhLord.planet} (H${seventhLord.house}), Venus=${venus.dignity} (H${venus.house})`,
            }),
            ...(kujaDosha && !snapshot.isMinor
              ? [
                  cite({
                    id: 'cit-kuja-dosha',
                    label: `${kujaDosha.name} | ${kujaDosha.classicalSource}`,
                    classicalSource: kujaDosha.classicalSource,
                    jsonPath: 'yogas[dosha-kuja]',
                    yogaId: 'dosha-kuja',
                    planet: 'Mars',
                    house: mars.house,
                    mathSummary: kujaDosha.description ?? kujaDosha.name,
                  }),
                ]
              : []),
          ],
        },
      ],
    },
    {
      key: 'life_timeline',
      title: titles.life_timeline,
      paragraphs: [
        {
          text: buildText(
            `The active Vimshottari Mahadasha is ${currentMd.lord} (${currentMd.startDate.slice(0, 10)} to ${currentMd.endDate.slice(0, 10)}), currently running ${currentAd?.lord ?? currentMd.lord} Antardasha${currentAd ? ` (${currentAd.startDate.slice(0, 10)} to ${currentAd.endDate.slice(0, 10)})` : ''}. As a ${snapshot.functionalRoles.find((r) => r.planet === currentMd.lord)?.functionalRole ?? 'karmic'} significator for ${snapshot.lagna.rashi} Lagna placed in House ${findGraha(snapshot, currentMd.lord).house}, this cycle emphasizes the themes of House ${findGraha(snapshot, currentMd.lord).house} and ${currentMd.lord}'s natal dignity (${findGraha(snapshot, currentMd.lord).dignity}).`,
            `ప్రస్తుత వింశోత్తరి మహాదశ ${currentMd.lord} (${currentMd.startDate.slice(0, 10)} నుండి ${currentMd.endDate.slice(0, 10)} వరకు), అంతర్దశ ${currentAd?.lord ?? currentMd.lord}. ${currentMd.lord} ${findGraha(snapshot, currentMd.lord).house}వ భావంలో (${findGraha(snapshot, currentMd.lord).dignity}) ఉండటం ఈ కాలపు ప్రధాన ఫలితాలను నిర్దేశిస్తుంది.`,
            `वर्तमान विंशोत्तरी महादशा ${currentMd.lord} (${currentMd.startDate.slice(0, 10)} से ${currentMd.endDate.slice(0, 10)}) एवं अंतरदशा ${currentAd?.lord ?? currentMd.lord} चल रही है। ${currentMd.lord} भाव ${findGraha(snapshot, currentMd.lord).house} (${findGraha(snapshot, currentMd.lord).dignity}) में स्थित होने से इस अवधि की मुख्य दिशा तय करते हैं।`,
          ),
          citations: [
            cite({
              id: 'cit-dasha-active',
              label: `${currentMd.lord} MD / ${currentAd?.lord ?? currentMd.lord} AD | BPHS Ch. 46 (Vimshottari)`,
              classicalSource: 'BPHS Ch. 46 & Phaladeepika Ch. 19',
              jsonPath: 'dashas',
              planet: currentMd.lord,
              house: findGraha(snapshot, currentMd.lord).house,
              mathSummary: `MD=${currentMd.lord} (${currentMd.startDate.slice(0, 10)}..${currentMd.endDate.slice(0, 10)}), AD=${currentAd?.lord ?? 'N/A'}`,
            }),
          ],
        },
      ],
    },
  ];

  return {
    chartId: snapshot.id,
    language,
    mode: 'deterministic',
    isMinorSafeMode: snapshot.isMinor,
    generatedAt: new Date().toISOString(),
    disclaimer: snapshot.isMinor ? DISCLAIMERS[language].minor : DISCLAIMERS[language].adult,
    sections,
  };
}

/**
 * Generates a grounded Phalita Life Blueprint strictly from the validated ChartSnapshot JSON.
 * Uses Gemini 4 Hydrogen (@google/genai) when requested and GEMINI_API_KEY is configured,
 * preserving deterministic citations and falling back cleanly to classical templates otherwise.
 */
export async function generatePhalitaReport(
  snapshot: ChartSnapshot,
  language: ReportLanguage = 'en',
  useGemini: boolean = false,
): Promise<PhalitaReport> {
  const baseline = generateDeterministicPhalitaReport(snapshot, language);
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!useGemini || !apiKey) {
    return baseline;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const groundedPayload = {
      language,
      isMinor: snapshot.isMinor,
      names: {
        vyavaharikaNama: snapshot.birthInput.fullName,
        janmaNama: snapshot.birthInput.janmaNama,
      },
      lagna: snapshot.lagna,
      panchanga: snapshot.panchanga,
      grahas: snapshot.grahas.map((g) => ({
        planet: g.planet,
        rashi: g.rashi,
        degreeInRashi: g.degreeInRashi,
        house: g.house,
        nakshatra: g.nakshatra,
        pada: g.pada,
        dignity: g.dignity,
        isRetrograde: g.isRetrograde,
        isCombust: g.isCombust,
        isVargottama: g.isVargottama,
      })),
      shadbala: snapshot.shadbala,
      yogas: snapshot.yogas.map((y) => ({
        id: y.id,
        name: y.name,
        isPresent: y.isPresent,
        classicalSource: y.classicalSource,
        cancellationNotes: y.cancellationNotes,
      })),
      dashas: snapshot.dashas.slice(0, 5).map((md) => ({
        lord: md.lord,
        startDate: md.startDate.slice(0, 10),
        endDate: md.endDate.slice(0, 10),
      })),
      baselineSections: baseline.sections.map((s) => ({
        key: s.key,
        title: s.title,
        text: s.paragraphs.map((p) => p.text).join(' '),
      })),
    };

    const langLabel = language === 'te' ? 'Telugu' : language === 'hi' ? 'Hindi' : 'English';
    const systemInstruction = [
      'You are a Classical Vedic Astrology (Jyotisha Shastra) scholar synthesizing a natal Life Blueprint.',
      'STRICT ZERO-HALLUCINATION MANDATE:',
      '1. Use ONLY astrological facts present in the provided JSON payload. Never invent or recalculate planetary degrees, signs, houses, Nakshatras, Yogas, or Dasha dates.',
      '2. Maintain non-fatalistic, constructive, classical framing bound to BPHS, Brihat Jataka, and Phaladeepika.',
      snapshot.isMinor
        ? '3. MINOR/NEWBORN SAFETY: Do NOT mention marriage timing, longevity, Balarishta, death, or medical diagnoses. Focus strictly on cognitive strengths, learning styles, and supportive guidance.'
        : '3. Frame challenges constructively with classical cancellations where present.',
      `4. Write concise, eloquent prose in ${langLabel} for each of the 7 section keys.`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input: JSON.stringify(groundedPayload),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  key: { type: 'string' },
                  narrative: { type: 'string' },
                },
                required: ['key', 'narrative'],
              },
            },
          },
          required: ['sections'],
        },
      },
    });

    const rawText = interaction.output_text;
    if (!rawText) return baseline;

    const parsed = JSON.parse(rawText) as { sections?: Array<{ key: string; narrative: string }> };
    if (!parsed.sections || parsed.sections.length === 0) return baseline;

    const mergedSections = baseline.sections.map((baseSection) => {
      const enhanced = parsed.sections?.find((s) => s.key === baseSection.key);
      if (!enhanced?.narrative?.trim()) return baseSection;
      const allCitations = baseSection.paragraphs.flatMap((p) => p.citations);
      return {
        ...baseSection,
        paragraphs: [
          {
            text: enhanced.narrative.trim(),
            citations: allCitations,
          },
        ],
      };
    });

    return {
      ...baseline,
      mode: 'gemini-grounded',
      sections: mergedSections,
    };
  } catch {
    // Graceful fallback to deterministic grounded synthesis
    return baseline;
  }
}
