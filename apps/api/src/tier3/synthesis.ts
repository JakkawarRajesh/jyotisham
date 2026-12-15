import { DateTime } from 'luxon';
import { GoogleGenAI } from '@google/genai';
import {
  chartDisplayName,
  RASHIS,
  localizeSuggestedName,
  localizeSyllable,
  getNamakaranaNameSuggestions,
  type ChartSnapshot,
  type GrahaPosition,
  type PhalitaCitationTag,
  type PhalitaReport,
  type PhalitaSection,
  type PlanetName,
  type ReportLanguage,
  type SevenPlanetName,
} from '@jyotisham/contracts';
import {
  calendarYoga, hiOrdinal, karana, planet, sign, star, teOrdinal, tePeriod, tithi as lunarDay, weekday, yoga,
} from './report-terms.js';
import { SEVEN_PLANETS } from '../tier2/relationships.js';

// Keep the canonical chart keys and translate only their display forms.
const SA_LORD: Record<PlanetName, string> = {
  Sun: 'सूर्यस्य', Moon: 'चन्द्रस्य', Mars: 'मङ्गलस्य', Mercury: 'बुधस्य', Jupiter: 'गुरोः',
  Venus: 'शुक्रस्य', Saturn: 'शनेः', Rahu: 'राहोः', Ketu: 'केतोः',
};
const SA_WEEKDAY: Record<SevenPlanetName, string> = {
  Sun: 'रविवासरे', Moon: 'सोमवासरे', Mars: 'मङ्गलवासरे', Mercury: 'बुधवासरे',
  Jupiter: 'गुरुवासरे', Venus: 'शुक्रवासरे', Saturn: 'शनिवासरे',
};
const SA_ORDINAL = [
  'प्रथमे', 'द्वितीये', 'तृतीये', 'चतुर्थे', 'पञ्चमे', 'षष्ठे',
  'सप्तमे', 'अष्टमे', 'नवमे', 'दशमे', 'एकादशे', 'द्वादशे',
];

// Everyday, age-neutral examples from the twelve Bhava domains in contracts.
const HOUSE_THEMES = [
  'how you express yourself', 'family and speech', 'communication and practical skills',
  'home and emotional comfort', 'learning and ideas', 'service and problem solving',
  'partnerships', 'adapting to change', 'study and personal beliefs',
  'work and responsibilities', 'friends and goals', 'quiet time and reflection',
];

function houseTheme(house: number): string {
  return HOUSE_THEMES[house - 1];
}

function planetName(planet: SevenPlanetName, startsSentence = false): string {
  if (planet !== 'Sun' && planet !== 'Moon') return planet;
  return `${startsSentence ? 'The' : 'the'} ${planet}`;
}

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
  throw new Error(`Missing chart placement for ${entity}`);
}

const SECTION_TITLES: Record<ReportLanguage, Record<PhalitaSection['key'], string>> = {
  en: {
    panchanga_namakarana: '1. Your birth star and naming traditions',
    temperament_lagna: '2. Your rising sign',
    education_intellect: '3. Learning and curiosity',
    vitality_lifestyle: '4. Energy and daily routines',
    career_dharma: '5. Work and interests',
    relationships_support: '6. Relationships and support',
    life_timeline: '7. Your current planetary periods',
  },
  te: {
    panchanga_namakarana: '1. జన్మ పంచాంగం మరియు నామకరణ అక్షరాలు',
    temperament_lagna: '2. మీ లగ్నం',
    education_intellect: '3. మీరు నేర్చుకునే తీరు',
    vitality_lifestyle: '4. జీవనశైలి, శక్తి మరియు దినచర్య',
    career_dharma: '5. పని, ఆసక్తులు',
    relationships_support: '6. కుటుంబం, అనుబంధాలు మరియు సహకారం',
    life_timeline: '7. ప్రస్తుతం నడుస్తున్న గ్రహ దశలు',
  },
  hi: {
    panchanga_namakarana: '1. जन्म पञ्चांग एवं नामकरण अक्षर',
    temperament_lagna: '2. आपका लग्न',
    education_intellect: '3. आपके सीखने का तरीक़ा',
    vitality_lifestyle: '4. जीवनशक्ति एवं संतुलित दिनचर्या',
    career_dharma: '5. काम और रुचियाँ',
    relationships_support: '6. परिवार, सहयोग एवं पारस्परिक संबंध',
    life_timeline: '7. आपकी मौजूदा ग्रह दशाएँ',
  },
  sa: {
    panchanga_namakarana: '१. जन्मनक्षत्रं नामकरणं च',
    temperament_lagna: '२. जन्मलग्नम्',
    education_intellect: '३. अध्ययनं जिज्ञासा च',
    vitality_lifestyle: '४. उत्साहः दिनचर्या च',
    career_dharma: '५. कार्यं रुचयश्च',
    relationships_support: '६. सम्बन्धाः परस्परसाहाय्यं च',
    life_timeline: '७. वर्तमानाः ग्रहदशाः',
  },
};

const DISCLAIMERS: Record<ReportLanguage, { adult: string; minor: string }> = {
  sa: {
    adult: 'इदं विवरणं वैदिकज्योतिषस्य परम्पराम् आश्रयति। स्वभावस्य रुचीनां च चिन्तनाय अस्य उपयोगं करोतु। स्वनिर्णयाः परिस्थितयश्च जीवनस्य दिशां परिवर्तयितुं शक्नुवन्ति।',
    minor: 'इदं विवरणं मातापितृभ्यां पालकेभ्यश्च लिखितम्। बालस्य रुचीः अवलोकयन्तु। अध्ययनकाले किम् उपकरोतीति स्नेहेन जानन्तु।',
  },
  en: {
    adult:
      'This reading uses traditional Vedic astrology to explore your birth chart. Treat it as a starting point for reflection. Your choices and circumstances shape what happens next.',
    minor:
      'This reading is for parents and caregivers. Use it to explore a child’s interests at their own pace and notice what helps them feel supported.',
  },
  te: {
    adult:
      'ఈ జాతక వివరణ సంప్రదాయ వైదిక జ్యోతిషం ఆధారంగా రూపొందించాం. మీ ఆసక్తులు, అలవాట్ల గురించి ఆలోచించడానికి దీన్ని ఉపయోగించండి. మీ నిర్ణయాలు, పరిస్థితులు కూడా ముఖ్యమే.',
    minor:
      'ఈ వివరణ తల్లిదండ్రులు, సంరక్షకుల కోసం. పిల్లలు తమకు అనువైన వేగంతో నేర్చుకునే అవకాశం ఇవ్వండి. వారి ఆసక్తులు, వారికి ఏ సహాయం అవసరమో గమనించండి.',
  },
  hi: {
    adult:
      'यह विवरण वैदिक ज्योतिष की परम्परा पर आधारित है। इसे अपनी रुचियों और आदतों पर विचार करने के लिए पढ़ें। आपके निर्णय और परिस्थितियाँ भी मायने रखती हैं।',
    minor:
      'यह विवरण माता-पिता और देखभाल करने वालों के लिए है। बच्चे को अपनी गति से सीखने दें। देखें कि उसकी रुचि किन बातों में है और किस तरह का सहयोग उसे अच्छा लगता है।',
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

  const fourthLord = findGraha(snapshot, getHouseLord(snapshot, 4));
  const tenthLord = findGraha(snapshot, getHouseLord(snapshot, 10));
  const seventhLord = findGraha(snapshot, getHouseLord(snapshot, 7));

  const d9LagnaRashiIdx = findRashiInVarga(snapshot.vargas.D9, 'Lagna');
  const d9LagnaRashi = sign[d9LagnaRashiIdx];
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
  const highestCount = Math.max(...Object.values(elementsCount));
  const dominantElement = Object.keys(elementsCount)
    .filter((element) => elementsCount[element] === highestCount)
    .join(' / ');

  const zone = snapshot.birthInput.ianaTimezone;
  const periodFormatter = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: zone,
  });
  const periodDate = (iso: string) => periodFormatter.format(new Date(iso));
  const localDate = (iso: string) => DateTime.fromISO(iso, { zone }).toISODate();
  const nowMs = Date.now();
  const currentMd =
    snapshot.dashas.find((md) => Date.parse(md.startDate) <= nowMs && nowMs < Date.parse(md.endDate));
  const currentAd =
    currentMd?.children?.find((ad) => Date.parse(ad.startDate) <= nowMs && nowMs < Date.parse(ad.endDate));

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
  const displayName = chartDisplayName(snapshot.birthInput, language);
  const janmaNamaLabel = snapshot.birthInput.janmaNama;
  const nameExamples = suggestedNames.map((name) => localizeSuggestedName(name, language)).join(', ');
  const vargottamaPlanets = snapshot.grahas.filter((g) => g.isVargottama).map((g) => g.planet);

  const { nakshatra, tithi, vara, birthPadaSyllable } = snapshot.panchanga;
  const birthStar = star[nakshatra.index];
  const birthSign = sign[janmaRashi.index];
  const day = weekday[vara.name];
  const lunarDate = lunarDay[tithi.name];
  const dayYoga = calendarYoga[snapshot.panchanga.nityaYoga.name];
  const dayKarana = karana[snapshot.panchanga.karana.name];
  const startingSound = localizeSyllable(birthPadaSyllable, language);
  const sounds = snapshot.panchanga.namakaranaSyllables.map((s) => localizeSyllable(s, language)).join(', ');
  const lagnaSign = sign[snapshot.lagna.rashiIndex];
  const lagnaPlanet = planet[lagnaLord.planet];
  const saHouse = (house: number) => `${SA_ORDINAL[house - 1]} भावे`;
  const saLabels: Record<string, string> = {
    'cit-panchanga-tithi': `${lunarDate.sa} · वेदाङ्गज्योतिषम्`,
    'cit-nakshatra-namakarana': `${birthStar.sa} · नक्षत्रपादः`,
    'cit-janma-vyavaharika-nama': `नामकरणम् · “${startingSound}”`,
    'cit-lagna-lord': `लग्नेशः ${planet[lagnaLord.planet].sa} · बृहत्पाराशरहोराशास्त्रम् ११`,
    'cit-vargottama': 'वर्गोत्तमाः · फलदीपिका ३',
    'cit-intellect-mercury': 'बुधः · बृहत्पाराशरहोराशास्त्रम् १६',
    'cit-vitality-sun-moon': 'सूर्यचन्द्रौ · बृहज्जातकम् २',
    'cit-career-d10': 'दशमभावः षड्बलं च · बृहत्पाराशरहोराशास्त्रम् २१, २७',
    'cit-relationships-h7': 'सप्तमभावः · बृहत्पाराशरहोराशास्त्रम् १८',
    'cit-kuja-dosha': 'कुजदोषविचारः · बृहत्पाराशरहोराशास्त्रम्',
    'cit-dasha-range': 'विंशोत्तरीदशा · बृहत्पाराशरहोराशास्त्रम् ४६',
    'cit-dasha-active': 'महादशा अन्तर्दशा च · बृहत्पाराशरहोराशास्त्रम् ४६',
  };
  const hiLabels: Record<string, string> = {
    'cit-panchanga-tithi': `${lunarDate.hi} · वेदांग ज्योतिष`,
    'cit-nakshatra-namakarana': `${birthStar.hi} · चरण ${nakshatra.pada}`,
    'cit-janma-vyavaharika-nama': `नामकरण · “${startingSound}”`,
    'cit-lagna-lord': `लग्न के स्वामी ${lagnaPlanet.hi} · बृहत् पाराशर होरा शास्त्र ११`,
    'cit-vargottama': 'वर्गोत्तम ग्रह · फलदीपिका ३',
    'cit-intellect-mercury': 'बुध और शिक्षा · बृहत् पाराशर होरा शास्त्र १६',
    'cit-vitality-sun-moon': 'सूर्य और चंद्रमा · बृहत् जातक २',
    'cit-career-d10': 'दसवाँ भाव और षड्बल · बृहत् पाराशर होरा शास्त्र २१, २७',
    'cit-relationships-h7': 'सातवाँ भाव · बृहत् पाराशर होरा शास्त्र १८',
    'cit-kuja-dosha': 'मंगल दोष · बृहत् पाराशर होरा शास्त्र',
    'cit-dasha-range': 'विंशोत्तरी दशा · बृहत् पाराशर होरा शास्त्र ४६',
    'cit-dasha-active': 'महादशा और अंतरदशा · बृहत् पाराशर होरा शास्त्र ४६',
  };
  const teLabels: Record<string, string> = {
    'cit-panchanga-tithi': `${lunarDate.te} · వేదాంగ జ్యోతిషం`,
    'cit-nakshatra-namakarana': `${birthStar.te} · ${teOrdinal[nakshatra.pada - 1]} పాదం`,
    'cit-janma-vyavaharika-nama': `నామకరణం · “${startingSound}”`,
    'cit-lagna-lord': `లగ్నాధిపతి ${lagnaPlanet.te} · బృహత్ పరాశర హోరా శాస్త్రం 11`,
    'cit-vargottama': 'వర్గోత్తమ గ్రహాలు · ఫలదీపిక 3',
    'cit-intellect-mercury': 'బుధుడు, విద్య · బృహత్ పరాశర హోరా శాస్త్రం 16',
    'cit-vitality-sun-moon': 'సూర్యచంద్రులు · బృహజ్జాతకం 2',
    'cit-career-d10': 'పదో భావం, షడ్బలం · బృహత్ పరాశర హోరా శాస్త్రం 21, 27',
    'cit-relationships-h7': 'ఏడో భావం · బృహత్ పరాశర హోరా శాస్త్రం 18',
    'cit-kuja-dosha': 'కుజ దోషం · బృహత్ పరాశర హోరా శాస్త్రం',
    'cit-dasha-range': 'వింశోత్తరి దశ · బృహత్ పరాశర హోరా శాస్త్రం 46',
    'cit-dasha-active': 'మహాదశ, అంతర్దశ · బృహత్ పరాశర హోరా శాస్త్రం 46',
  };
  const cite = (c: PhalitaCitationTag): PhalitaCitationTag => {
    if (language === 'en') return c;
    const labels = { hi: hiLabels, te: teLabels, sa: saLabels }[language];
    const label = labels[c.id] ?? (c.yogaId && yoga[c.yogaId]?.[language]);
    return { ...c, label: label || c.label };
  };

  // Build language-specific grounded paragraphs
  const buildText = (en: string, te: string, hi: string, sa: string): string =>
    ({ en, te, hi, sa })[language];

  const sections: PhalitaSection[] = [
    {
      key: 'panchanga_namakarana',
      title: titles.panchanga_namakarana,
      paragraphs: [
        {
          text: buildText(
            `In the Vedic calendar, your birth fell on ${snapshot.panchanga.vara.name} (${snapshot.panchanga.vara.sanskritName}).${snapshot.panchanga.vara.adjustedForSunrise ? ' The day starts at sunrise, so this chart uses the previous weekday for your early morning birth.' : ''} Your lunar day, or Tithi, was ${snapshot.panchanga.tithi.name} in the ${snapshot.panchanga.tithi.paksha === 'Shukla' ? 'waxing' : 'waning'} half of the lunar month.`,
            `పంచాంగం ప్రకారం మీరు పుట్టిన రోజు ${day.te}.${vara.adjustedForSunrise ? ' మీరు సూర్యోదయానికి ముందే పుట్టారు కాబట్టి పంచాంగంలో ముందు రోజు వారాన్ని తీసుకున్నాం.' : ''} పుట్టినప్పటి తిథి ${tithi.paksha === 'Shukla' ? 'శుక్ల పక్ష' : 'కృష్ణ పక్ష'} ${lunarDate.te}. ఆ సమయంలో నిత్యయోగం ${dayYoga.te}, కరణం ${dayKarana.te}.`,
            `पंचांग के अनुसार आपके जन्म का दिन ${day.hi} था।${vara.adjustedForSunrise ? ' आपका जन्म सूर्योदय से पहले हुआ था। पंचांग में दिन सूर्योदय से शुरू होता है, इसलिए पिछला वार लिया गया है।' : ''} जन्म की तिथि ${tithi.paksha === 'Shukla' ? 'शुक्ल' : 'कृष्ण'} पक्ष की ${lunarDate.hi} थी। उस समय ${dayYoga.hi} योग और ${dayKarana.hi} करण था।`,
            `पञ्चाङ्गानुसारं जन्म ${SA_WEEKDAY[vara.planetRuler]} अभवत्।${vara.adjustedForSunrise ? ' जन्म सूर्योदयात् पूर्वम् अभवत्। अतः पूर्वदिनस्य वारः गृहीतः।' : ''} तदा ${tithi.paksha === 'Shukla' ? 'शुक्लपक्षस्य' : 'कृष्णपक्षस्य'} ${lunarDate.sa} तिथिः आसीत्।`,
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
            `At birth, the Moon was in ${janmaRashi.name} (${janmaRashi.sanskritName}), your Moon sign. Its position also gives your birth star, or Nakshatra, as ${snapshot.panchanga.nakshatra.name}. This star’s section of the sky has four quarters. The Moon was in quarter ${snapshot.panchanga.nakshatra.pada}, traditionally linked to the starting sound “${snapshot.panchanga.birthPadaSyllable}”.`,
            `మీ జన్మ రాశి ${birthSign.te}. మీరు పుట్టినప్పుడు చంద్రుడు ${birthStar.te} నక్షత్రంలోని ${teOrdinal[nakshatra.pada - 1]} పాదంలో ఉన్నాడు. ప్రతి నక్షత్రానికీ నాలుగు పాదాలు ఉంటాయి. ఈ నక్షత్రానికి నామకరణ అక్షరాలు ${sounds}. మీ పాదానికి సంబంధించిన అక్షరం “${startingSound}”.`,
            `आपकी चंद्र राशि ${birthSign.hi} है। जन्म के समय चंद्रमा ${birthStar.hi} नक्षत्र के ${hiOrdinal[nakshatra.pada - 1]} चरण में था। हर नक्षत्र के चार भाग होते हैं, जिन्हें चरण कहते हैं। इस नक्षत्र के चार नामाक्षर हैं ${sounds}। आपके चरण का अक्षर “${startingSound}” है।`,
            `जन्मकाले चन्द्रस्य राशिः ${sign[janmaRashi.index].sa} आसीत्। जन्मनक्षत्रं ${birthStar.sa}। प्रत्येकं नक्षत्रं चतुर्धा विभज्यते। चन्द्रः ${SA_ORDINAL[nakshatra.pada - 1]} पादे आसीत्। अस्य पादस्य नामाक्षरं “${startingSound}” इति।`,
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
            `Your everyday name is ${displayName}. ${janmaNamaLabel ? `Your recorded birth name is ${janmaNamaLabel}.` : 'Some families also choose a birth name, called a Janma Nama, for ceremonies.'} Examples for the sound “${snapshot.panchanga.birthPadaSyllable}” include ${suggestedNames.join(', ')}.`,
            `మీ రోజువారీ పేరు ${displayName}. ${janmaNamaLabel ? `మీరు నమోదు చేసిన జన్మ నామం ${janmaNamaLabel}.` : 'కొన్ని కుటుంబాల్లో పూజల కోసం ప్రత్యేకంగా జన్మ నామం ఎంచుకుంటారు.'} “${startingSound}”తో మొదలయ్యే కొన్ని పేర్లు ${nameExamples}.`,
            `आपका रोज़मर्रा का नाम ${displayName} है। ${janmaNamaLabel ? `आपने जन्म नाम ${janmaNamaLabel} दर्ज किया है।` : 'कुछ परिवार पूजा के लिए अलग से जन्म नाम चुनते हैं।'} “${startingSound}” से शुरू होने वाले कुछ नाम हैं ${nameExamples}।`,
            `व्यवहारे नाम “${displayName}” इति। ${janmaNamaLabel ? `अत्र लिखितं जन्मनाम “${janmaNamaLabel}” इति।` : 'केषुचित् कुटुम्बेषु पूजादिषु प्रयोगाय पृथक् जन्मनाम चिन्वन्ति।'} “${startingSound}” इत्यनेन अक्षरेण आरभ्यमाणानि कानिचन नामानि ${nameExamples} इति।`,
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
            `${snapshot.lagna.rashi} was rising on the eastern horizon at birth. This is your rising sign, or Lagna. It marks the first of twelve houses, each linked to an area of life. ${planetName(snapshot.lagna.lord, true)} rules ${snapshot.lagna.rashi} and sits in house ${lagnaLord.house}, which relates to ${houseTheme(lagnaLord.house)}.`,
            `మీరు పుట్టినప్పుడు తూర్పున ఉదయిస్తున్న రాశి ${lagnaSign.te}. దీన్నే లగ్నం అంటారు. లగ్నం నుంచి మొదలై జాతకంలో పన్నెండు భావాలు ఉంటాయి. మీ లగ్నాధిపతి ${lagnaPlanet.te} ${teOrdinal[lagnaLord.house - 1]} భావంలో ఉన్నారు. నవాంశ చక్రంలో మీ లగ్నం ${d9LagnaRashi.te}.`,
            `आपके जन्म के समय पूर्व दिशा में ${lagnaSign.hi} राशि उदय हो रही थी। इसे आपका लग्न कहते हैं। कुंडली के बारह भावों की गिनती यहीं से शुरू होती है। लग्न के स्वामी ${lagnaPlanet.hi} ${hiOrdinal[lagnaLord.house - 1]} भाव में हैं। नवांश कुंडली में आपका लग्न ${d9LagnaRashi.hi} है।`,
            `जन्मसमये पूर्वदिशि यः राशिः उदेति स एव लग्नम्। अत्र लग्नं ${sign[snapshot.lagna.rashiIndex].sa}। लग्नात् आरभ्य द्वादश भावाः गण्यन्ते। लग्नस्य स्वामी ${planet[lagnaLord.planet].sa} ${saHouse(lagnaLord.house)} स्थितः।`,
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
            `In traditional readings, Mercury represents how we work with ideas, and Jupiter represents how we learn from others. Mercury is in house ${mercury.house} (${houseTheme(mercury.house)}) and Jupiter is in house ${jupiter.house} (${houseTheme(jupiter.house)}). ${snapshot.isMinor ? 'Try explaining an idea through a story, then let the child retell it in their own way.' : 'Think about a recent lesson. Did it make more sense after you tried it yourself or talked it through with someone?'}`,
            `జ్యోతిషంలో బుధుడిని ఆలోచించే తీరుతో, గురువును ఇతరుల నుంచి నేర్చుకునే తీరుతో అనుసంధానిస్తారు. బుధుడు ${teOrdinal[mercury.house - 1]} భావంలో, గురువు ${teOrdinal[jupiter.house - 1]} భావంలో ఉన్నారు. ${snapshot.isMinor ? 'పిల్లలకు ఒక కథ చెప్పి, దాన్ని వారి మాటల్లో తిరిగి చెప్పమనండి.' : 'కొత్త విషయం మీకు ఎప్పుడు బాగా అర్థమవుతుంది? స్వయంగా ప్రయత్నించినప్పుడా, ఎవరితోనైనా చర్చించినప్పుడా?'}`,
            `परंपरा में बुध को सोचने के ढंग से और गुरु को दूसरों से सीखने की क्षमता से जोड़ा जाता है। बुध ${hiOrdinal[mercury.house - 1]} भाव में और गुरु ${hiOrdinal[jupiter.house - 1]} भाव में हैं। ${snapshot.isMinor ? 'बच्चे को कोई कहानी सुनाएँ और फिर उसे अपने शब्दों में दोहराने दें।' : 'आपको कोई नई बात कब बेहतर समझ आती है? ख़ुद करके देखने पर या किसी से उस पर चर्चा करने पर?'}`,
            `अध्ययनविषये बुधस्य गुरोश्च स्थानं पश्यन्ति। बुधः ${saHouse(mercury.house)} स्थितः। गुरुः ${saHouse(jupiter.house)} स्थितः। ${snapshot.isMinor ? 'बालाय कथां कथयन्तु। ततः सः स्वशब्दैः तां कथां कथयतु।' : 'नूतनं विषयं ज्ञातुं किम् उपकरोति? स्वयम् अभ्यासः उत मित्रेण सह चर्चा?'}`,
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
            `The Sun is in ${sun.rashi} in house ${sun.house}, linked to ${houseTheme(sun.house)}. The Moon is in ${moon.rashi} in house ${moon.house}, linked to ${houseTheme(moon.house)}. ${snapshot.isMinor ? 'Notice when the child looks for activity and when a quiet break feels welcome.' : 'Think about where you put your energy on a typical day. Which activities leave you feeling refreshed?'}`,
            `మీ జాతకంలో సూర్యుడు ${sign[sun.rashiIndex].te} రాశిలో, ${teOrdinal[sun.house - 1]} భావంలో ఉన్నారు. చంద్రుడు ${sign[moon.rashiIndex].te} రాశిలో, ${teOrdinal[moon.house - 1]} భావంలో ఉన్నారు. ${snapshot.isMinor ? 'పిల్లలు ఎప్పుడు ఆడుకోవాలనుకుంటున్నారో, ఎప్పుడు విశ్రాంతి కోరుకుంటున్నారో గమనించండి.' : 'మీ రోజువారీ పనులను గుర్తు చేసుకోండి. ఏ పనులు చేసిన తర్వాత మీకు ఉత్సాహంగా అనిపిస్తుంది?'}`,
            `आपकी कुंडली में सूर्य ${sign[sun.rashiIndex].hi} राशि में ${hiOrdinal[sun.house - 1]} भाव में हैं। चंद्रमा ${sign[moon.rashiIndex].hi} राशि में ${hiOrdinal[moon.house - 1]} भाव में हैं। ${snapshot.isMinor ? 'ध्यान दें कि बच्चा कब खेलना चाहता है और कब उसे थोड़ी देर शांति से बैठना अच्छा लगता है।' : 'अपनी दिनचर्या पर गौर करें। किन कामों के बाद आप तरोताज़ा महसूस करते हैं?'}`,
            `सूर्यः ${saHouse(sun.house)} स्थितः। चन्द्रः ${saHouse(moon.house)} स्थितः। ${snapshot.isMinor ? 'बालः कदा क्रीडितुम् इच्छति, कदा विश्रान्तिम् इच्छतीति अवलोकयन्तु।' : 'स्वस्य दिनचर्यां स्मरतु। केन कार्येण उत्साहः वर्धते? कदा विश्रान्तिः रुचते?'}`,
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
      title: snapshot.isMinor
        ? buildText('5. Interests to explore', '5. పిల్లల ఆసక్తులు', '5. बच्चे की रुचियाँ', '५. बालस्य रुचयः')
        : titles.career_dharma,
      paragraphs: [
        {
          text: buildText(
            `The tenth house represents work and responsibilities. Its ruling planet, ${planetName(getHouseLord(snapshot, 10))}, is in house ${tenthLord.house}, associated with ${houseTheme(tenthLord.house)}. ${planetName(strongestPlanet, true)} has the highest score in Shadbala, a traditional way to measure a planet’s strength in a chart. ${snapshot.isMinor ? 'Give the child a choice of small tasks and see which ones they return to for fun.' : 'Which responsibilities do you enjoy taking on, even when nobody asks?'}`,
            `పదో భావం పని, బాధ్యతలకు సంబంధించినది. దీని అధిపతి ${planet[tenthLord.planet].te} ${teOrdinal[tenthLord.house - 1]} భావంలో ఉన్నారు. గ్రహాల బలాన్ని ఆరు రకాలుగా కొలిచే పద్ధతిని షడ్బలం అంటారు. ఈ గణనలో ${planet[strongestPlanet].te} మొదటి స్థానంలో ఉన్నారు. ${snapshot.isMinor ? 'పిల్లలకు కొన్ని చిన్న పనులు చూపించి ఏది మళ్లీ చేయడానికి ఇష్టపడతారో గమనించండి.' : 'ఎవరూ అడగకపోయినా ఏ బాధ్యతలను మీరు ఇష్టంగా తీసుకుంటారు?'}`,
            `दसवाँ भाव काम और ज़िम्मेदारियों से जुड़ा है। इसके स्वामी ${planet[tenthLord.planet].hi} ${hiOrdinal[tenthLord.house - 1]} भाव में हैं। ग्रहों के बल को छह तरीकों से मापने की विधि को षड्बल कहते हैं। इस गणना में ${planet[strongestPlanet].hi} का अंक सबसे अधिक है। ${snapshot.isMinor ? 'बच्चे को कुछ छोटे काम चुनने दें और देखें कि वह कौन सा काम दोबारा करना चाहता है।' : 'कौन सी ज़िम्मेदारियाँ आप बिना किसी के कहे ख़ुशी से उठा लेते हैं?'}`,
            `दशमभावः कार्येण सम्बद्धः। तस्य स्वामी ${planet[tenthLord.planet].sa} ${saHouse(tenthLord.house)} स्थितः। षड्बलमिति ग्रहबलमापनस्य पद्धतिः। अत्र ${SA_LORD[strongestPlanet]} बलं सर्वाधिकम्। ${snapshot.isMinor ? 'बालाय लघूनि कार्याणि दर्शयन्तु। सः किम् आनन्देन पुनः करोतीति पश्यन्तु।' : 'किं कार्यं स्वेच्छया पुनः पुनः कर्तुम् इच्छति?'}`,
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
            ...activeYogas.map((y) =>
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
                `The fourth house represents home and the seventh represents working with others. ${planetName(getHouseLord(snapshot, 4), true)} rules the fourth house and ${planetName(getHouseLord(snapshot, 7))} rules the seventh. At home, try a shared game where the child can take turns leading and listening.`,
                `నాలుగో భావం ఇంటికి, ఏడో భావం ఇతరులతో కలిసి పనిచేయడానికి సంబంధించినవి. నాలుగో భావానికి ${planet[fourthLord.planet].te}, ఏడో భావానికి ${planet[seventhLord.planet].te} అధిపతులు. ఇంట్లో పిల్లలతో కలిసి ఒక ఆట ఆడండి. అందరికీ మారుమారుగా ఆటను నడిపే అవకాశం ఇవ్వండి.`,
                `चौथा भाव घर से और सातवाँ भाव दूसरों के साथ मिलकर काम करने से जुड़ा है। चौथे भाव के स्वामी ${planet[fourthLord.planet].hi} हैं और सातवें के ${planet[seventhLord.planet].hi}। घर में कोई ऐसा खेल खेलें जिसमें बारी-बारी से हर किसी को खेल का नेतृत्व करने का मौका मिले।`,
                `चतुर्थभावः गृहेण, सप्तमभावः सहकारेण च सम्बद्धः। चतुर्थभावस्य स्वामी ${planet[fourthLord.planet].sa}। सप्तमभावस्य स्वामी ${planet[seventhLord.planet].sa}। गृहे बालेन सह क्रीडन्तु। क्रमेण प्रत्येकः क्रीडायाः नेतृत्वं करोतु।`,
              )
            : buildText(
                `The seventh house represents close partnerships. ${seventhLord.house === 7 ? `Its ruling planet, ${planetName(getHouseLord(snapshot, 7))}, sits in that same house.` : `Its ruling planet, ${planetName(getHouseLord(snapshot, 7))}, is in house ${seventhLord.house}, linked to ${houseTheme(seventhLord.house)}.`} ${kujaDosha?.isPresent ? `Mars in house ${mars.house} forms a pattern called Kuja Dosha, one factor in traditional chart matching. It cannot tell you whether a relationship will succeed.` : kujaDosha ? 'An exception in the traditional rules clears the Mars pattern known as Kuja Dosha.' : 'This chart shows no Kuja Dosha, a Mars pattern used in traditional chart matching.'}`,
                `ఏడో భావం సన్నిహిత సంబంధాలకు సంబంధించినది. దీని అధిపతి ${planet[seventhLord.planet].te} ${teOrdinal[seventhLord.house - 1]} భావంలో ఉన్నారు. ${kujaDosha?.isPresent ? `కుజుడు ${teOrdinal[mars.house - 1]} భావంలో ఉండటాన్ని సంప్రదాయ జాతక పొంతనలో కుజ దోషంగా పరిగణిస్తారు. ఈ ఒక్క అంశంతో బంధం ఎలా ఉంటుందో చెప్పలేం.` : kujaDosha ? 'సంప్రదాయ నియమాల ప్రకారం ఈ జాతకంలో కుజ దోష భంగం ఉంది.' : 'ఈ జాతకంలో కుజ దోషం లేదు.'}`,
                `सातवाँ भाव क़रीबी रिश्तों से जुड़ा है। इसके स्वामी ${planet[seventhLord.planet].hi} ${hiOrdinal[seventhLord.house - 1]} भाव में हैं। ${kujaDosha?.isPresent ? `मंगल ${hiOrdinal[mars.house - 1]} भाव में हैं। पारंपरिक कुंडली मिलान में इस स्थिति को मंगल दोष कहते हैं। सिर्फ़ इससे किसी रिश्ते का भविष्य तय नहीं होता।` : kujaDosha ? 'पारंपरिक नियमों के अनुसार इस कुंडली में मंगल दोष का निवारण हो जाता है।' : 'इस कुंडली में मंगल दोष नहीं है।'}`,
                `सप्तमभावः परस्परसम्बन्धैः सहकारेण च सम्बद्धः। तस्य स्वामी ${planet[seventhLord.planet].sa} ${saHouse(seventhLord.house)} स्थितः। ${kujaDosha?.isPresent ? `मङ्गलः ${saHouse(mars.house)} स्थितः। कुण्डलीमेलने एतां स्थितिं कुजदोष इति वदन्ति। अनेनैव सम्बन्धस्य फलं निश्चेतुं न शक्यते।` : kujaDosha ? 'अत्र परम्परागतनियमानुसारं कुजदोषस्य भङ्गः भवति।' : 'अत्र कुजदोषः नास्ति।'}`,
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
      paragraphs: !currentMd || !currentAd ? [{
        text: buildText(
          'The calculated timeline has no matching Mahadasha and Antardasha for today.',
          'గణించిన కాలక్రమంలో ఈ రోజుకు సరిపడే మహాదశ, అంతర్దశ వివరాలు లేవు.',
          'गणना की गई समयरेखा में आज के लिए महादशा और अंतरदशा का विवरण उपलब्ध नहीं है।',
          'अद्यतनदिनस्य महादशा अन्तर्दशा च गणिते कालक्रमे नोपलभ्येते।',
        ),
        citations: [cite({
          id: 'cit-dasha-range',
          label: 'Vimshottari Dasha',
          classicalSource: 'BPHS Ch. 46',
          jsonPath: 'dashas',
          mathSummary: 'No matching period pair for the report date.',
        })],
      }] : [
        {
          text: buildText(
            `The Vimshottari timeline divides life into periods named after planets. Your main period (Mahadasha) is ${currentMd.lord}, from ${periodDate(currentMd.startDate)} to ${periodDate(currentMd.endDate)}. Within it, the current shorter period (Antardasha) is ${currentAd.lord}, from ${periodDate(currentAd.startDate)} to ${periodDate(currentAd.endDate)}.`,
            `వింశోత్తరి పద్ధతిలో ఎక్కువ కాలం కొనసాగే దశను మహాదశ అంటారు. ప్రస్తుతం ${tePeriod[currentMd.lord]} మహాదశ నడుస్తోంది (${localDate(currentMd.startDate)} నుంచి ${localDate(currentMd.endDate)} వరకు). అందులో చిన్న కాలాన్ని అంతర్దశ అంటారు. ఇప్పుడు ${tePeriod[currentAd.lord]} అంతర్దశ నడుస్తోంది (${localDate(currentAd.startDate)} నుంచి ${localDate(currentAd.endDate)} వరకు).`,
            `विंशोत्तरी पद्धति में लंबी अवधि को महादशा कहते हैं। अभी ${planet[currentMd.lord].hi} की महादशा चल रही है (${localDate(currentMd.startDate)} से ${localDate(currentMd.endDate)} तक)। इसके भीतर की छोटी अवधि को अंतरदशा कहते हैं। इस समय ${planet[currentAd.lord].hi} की अंतरदशा है (${localDate(currentAd.startDate)} से ${localDate(currentAd.endDate)} तक)।`,
            `विंशोत्तरीपद्धतौ दीर्घः कालखण्डः महादशा इति कथ्यते। इदानीं ${SA_LORD[currentMd.lord]} महादशा वर्तते (${localDate(currentMd.startDate)} तः ${localDate(currentMd.endDate)} पर्यन्तम्)। तस्याः अन्तर्गतः लघुतरः कालखण्डः अन्तर्दशा। इदानीं ${SA_LORD[currentAd.lord]} अन्तर्दशा वर्तते (${localDate(currentAd.startDate)} तः ${localDate(currentAd.endDate)} पर्यन्तम्)।`,
          ),
          citations: [
            cite({
              id: 'cit-dasha-active',
              label: `${currentMd.lord} MD / ${currentAd?.lord ?? currentMd.lord} AD | BPHS Ch. 46 (Vimshottari)`,
              classicalSource: 'BPHS Ch. 46 & Phaladeepika Ch. 19',
              jsonPath: 'dashas',
              planet: currentMd.lord,
              house: findGraha(snapshot, currentMd.lord).house,
              mathSummary: `MD=${currentMd.lord} (${localDate(currentMd.startDate)}..${localDate(currentMd.endDate)}), AD=${currentAd?.lord ?? 'N/A'}`,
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

// Keep naming and dated timelines local. Both contain identifying details in
// their prose even if birthInput and the chart ID are excluded from the request.
const GEMINI_SECTIONS = new Set<PhalitaSection['key']>([
  'temperament_lagna',
  'education_intellect',
  'vitality_lifestyle',
  'career_dharma',
  'relationships_support',
]);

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
      lagna: snapshot.lagna,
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
      baselineSections: baseline.sections.filter((s) => GEMINI_SECTIONS.has(s.key)).map((s) => ({
        key: s.key,
        title: s.title,
        text: s.paragraphs.map((p) => p.text).join(' '),
      })),
    };

    const langLabel = { en: 'English', te: 'Telugu', hi: 'Hindi', sa: 'Sanskrit (Devanagari script)' }[language];
    const systemInstruction = [
      'You are a Classical Vedic Astrology (Jyotisha Shastra) scholar synthesizing a natal Life Blueprint.',
      'STRICT ZERO-HALLUCINATION MANDATE:',
      '1. Use ONLY astrological facts present in the provided JSON payload. Never invent or recalculate planetary degrees, signs, houses, Nakshatras, Yogas, or Dasha dates.',
      '2. Maintain non-fatalistic, constructive, classical framing bound to BPHS, Brihat Jataka, and Phaladeepika.',
      snapshot.isMinor
        ? '3. MINOR/NEWBORN SAFETY: Do NOT mention marriage timing, longevity, Balarishta, death, or medical diagnoses. Focus strictly on cognitive strengths, learning styles, and supportive guidance.'
        : '3. Frame challenges constructively with classical cancellations where present.',
      `4. Write short, everyday sentences in ${langLabel} only for the supplied baselineSections keys. Explain each technical term when first used. Offer a gentle question for reflection instead of predicting outcomes.`,
      '5. Write planet names, calendar terms and zodiac signs in the requested language and script. Do not copy English labels from chart data into a reading in another language.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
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
      if (!GEMINI_SECTIONS.has(baseSection.key)) return baseSection;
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

    if (mergedSections.every((section, i) => section === baseline.sections[i])) return baseline;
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
