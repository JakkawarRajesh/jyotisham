import type { ChartSnapshot, PlanetName, YogaMatch } from '@jyotisham/contracts';
import type { PdfLayout } from './pdf-layout.js';
import { hiOrdinal, planet, sign, teOrdinal, yoga } from './report-terms.js';

export function periodSettings(p: PdfLayout, chart: ChartSnapshot): string {
  const { ayanamsa, nodeType, houseSystem, dashaYearDays: days } = chart.config;
  const ayan = {
    LAHIRI: p.t('Lahiri', 'लाहिड़ी', 'లాహిరి', 'लाहिरी'),
    RAMAN: p.t('Raman', 'रमन', 'రామన్', 'रामन्'),
    KP: p.t('Kp', 'के.पी.', 'కె.పి.', 'के.पी.'),
    TRUE_CHITRA: p.t('True chitra', 'सत्य चित्रा', 'నిజ చిత్ర', 'सत्यचित्रा'),
  }[ayanamsa];
  const nodes = nodeType === 'TRUE'
    ? p.t('True nodes', 'स्फुट राहु–केतु', 'స్ఫుట రాహు–కేతువులు', 'स्फुटौ राहुकेतू')
    : p.t('Mean nodes', 'मध्यम राहु–केतु', 'మధ్యమ రాహు–కేతువులు', 'मध्यमौ राहुकेतू');
  const houses = {
    WHOLE_SIGN: p.t('Whole sign houses', 'राशि समान भाव', 'రాశి సమాన భావాలు', 'राशिसमभावाः'),
    SRIPATI: p.t('Sripati houses', 'श्रीपति पद्धति', 'శ్రీపతి పద్ధతి', 'श्रीपतिपद्धतिः'),
    EQUAL: p.t('Equal houses', 'समान भाव', 'సమాన భావాలు', 'समभावाः'),
  }[houseSystem];
  return [
    `${ayan} ${p.t('ayanamsa', 'अयनांश', 'అయనాంశం', 'अयनांशः')} ${chart.ayanamsaValue.toFixed(4)}°`,
    nodes, houses,
    p.t(`${days} days per Dasha year`, `एक दशा वर्ष में ${days} दिन`, `దశా సంవత్సరానికి ${days} రోజులు`, `दशावर्षे ${days} दिनानि`),
  ].join('    ·    ');
}

export function periodWarning(p: PdfLayout, chart: ChartSnapshot): string {
  const original = chart.highLatitudeWarning ?? '';
  if (!original || p.language === 'en') return original;
  const lat = chart.birthInput.latitude.toFixed(2) + '°';
  // Both Ganita providers distinguish a latitude advisory from a real fallback.
  return /reverted to Equal/i.test(original)
    ? p.t(original, `ऊँचे अक्षांश (${lat}) पर चुनी हुई पद्धति से भावों की गणना संभव नहीं थी। समान भाव पद्धति अपनाई गई है।`,
      `అధిక అక్షాంశం (${lat}) వద్ద ఎంచుకున్న పద్ధతిలో భావాలను లెక్కించలేకపోవడంతో సమాన భావ పద్ధతి వాడాం.`,
      `उच्चाक्षांशे (${lat}) चयनितपद्धत्या भावगणना न शक्या। अतः समभावपद्धतिः प्रयुक्ता।`)
    : p.t(original, `ऊँचे अक्षांश (${lat}) पर लग्न और भावों की सीमाएँ तय करते समय समान भाव या राशि समान पद्धति में विशेष सावधानी आवश्यक है।`,
      `అధిక అక్షాంశం (${lat}) వద్ద లగ్నం, భావాల సరిహద్దులు లెక్కించేటప్పుడు సమాన భావ లేదా రాశి సమాన పద్ధతిలో ప్రత్యేక శ్రద్ధ అవసరం.`,
      `उच्चाक्षांशे (${lat}) लग्नस्य भावसन्धीनां च गणनायां समभावपद्धतौ राशिसमपद्धतौ वा विशेषसावधानता आवश्यकी।`);
}

const saHouse = [
  'प्रथमभावे', 'द्वितीयभावे', 'तृतीयभावे', 'चतुर्थभावे', 'पञ्चमभावे', 'षष्ठभावे',
  'सप्तमभावे', 'अष्टमभावे', 'नवमभावे', 'दशमभावे', 'एकादशभावे', 'द्वादशभावे',
];

/** Describe the match recorded by the engine. Never emit an English source or
 * cancellation note as a fallback in an Indic-language document. */
export function periodYoga(p: PdfLayout, chart: ChartSnapshot, match: YogaMatch) {
  const lang = p.language;
  if (lang === 'en') {
    const text = match.description || match.classicalSource;
    const moderation = match.cancellationNotes?.length && (match.category === 'MAHAPURUSHA' || match.id === 'yoga-budhaditya')
      ? ` ${match.id === 'yoga-budhaditya' ? 'Mercury' : match.involvedPlanets[0]} is combust, which moderates this combination.` : '';
    return { name: match.name, description: text + moderation };
  }

  const name = match.id === 'dosha-kuja'
    ? (match.isPresent
      ? p.t('', 'मंगल दोष', 'కుజ దోషం', 'कुजदोषः')
      : p.t('', 'मंगल दोष का निवारण', 'కుజ దోష భంగం', 'कुजदोषभङ्गः'))
    : yoga[match.id]?.[lang] ?? p.t('', 'ग्रह योग', 'గ్రహ యోగం', 'ग्रहयोगः');
  const graha = (key: PlanetName) => chart.grahas.find((g) => g.planet === key);
  const label = (key: PlanetName) => planet[key][lang];
  const house = (n: number) => p.t('', `${hiOrdinal[n - 1]} भाव में`, `${teOrdinal[n - 1]} భావంలో`, saHouse[n - 1]);
  const first = graha(match.involvedPlanets[0]);
  const positions = match.involvedPlanets.map((key) => {
    const g = graha(key);
    return g ? `${label(key)} (${p.t('', 'भाव', 'భావం', 'भावः')} ${g.house})` : label(key);
  }).join(', ');

  let description = positions;
  if (match.category === 'MAHAPURUSHA' && first) {
    const place = house(first.house);
    const rashi = sign[first.rashiIndex][lang];
    const condition = first.dignity === 'Exalted' ? p.t('', 'उच्च', 'ఉచ్చ', 'उच्चम्')
      : first.dignity === 'Moolatrikona' ? p.t('', 'मूलत्रिकोण', 'మూలత్రికోణం', 'मूलत्रिकोणम्')
      : p.t('', 'स्वराशि', 'స్వరాశి', 'स्वराशिः');
    const lord = label(first.planet);
    description = p.t('', `${lord} ${place} ${rashi} राशि में हैं। यह इनकी बलवान स्थिति है (${condition})।`,
      `${lord} ${place} ఉన్నారు. ${rashi} ఈ గ్రహానికి బలమైన స్థానం (${condition}).`,
      `${lord} ${place} बली। राशिः ${rashi} (${condition})।`);
    if (match.cancellationNotes?.length) {
      description += p.t('', ' सूर्य के निकट होने से इस योग का प्रभाव कम होता है।',
        ' సూర్యునికి దగ్గరగా ఉండటం వల్ల ఈ యోగం ప్రభావం తగ్గుతుంది.', ' अस्तङ्गतत्वाद् योगबलं न्यूनम्।');
    }
  } else if (match.id === 'yoga-gaja-kesari') {
    const jupiter = graha('Jupiter'), moon = graha('Moon');
    if (jupiter && moon) {
      const place = house((jupiter.rashiIndex - moon.rashiIndex + 12) % 12 + 1);
      description = p.t('', `चंद्र राशि से गिनने पर गुरु ${place} हैं। गुरु न तो अस्त हैं, न नीच राशि में हैं।`,
        `చంద్ర రాశి నుంచి లెక్కిస్తే గురువు ${place} ఉన్నారు. గురువుకు అస్తంగత్వం, నీచ స్థితి లేవు.`,
        `चन्द्रराशेः ${place} गुरुः स्थितः। स नास्तङ्गतो न च नीचराशिस्थः।`);
    }
  } else if (match.id === 'yoga-budhaditya' && first) {
    const place = house(first.house);
    const rashi = sign[first.rashiIndex][lang];
    const separation = match.description?.match(/(\d+(?:\.\d+)?)°/)?.[0];
    description = p.t('', `सूर्य और बुध ${place} एक ही राशि (${rashi}) में हैं।`,
      `సూర్యుడు, బుధుడు ${place} ఒకే రాశిలో (${rashi}) ఉన్నారు.`, `सूर्यबुधौ ${place} एकस्मिन् राशौ (${rashi}) स्थितौ।`);
    if (separation) description += p.t('', ` दोनों के बीच ${separation} का अंतर है।`,
      ` వీరి మధ్య దూరం ${separation}.`, ` तयोः अन्तरं ${separation}।`);
    if (match.cancellationNotes?.length) description += p.t('', ' सूर्य के निकट होने से बुध अस्त हैं।',
      ' సూర్యుని సమీపంలో బుధుడు అస్తంగతుడయ్యారు.', ' सूर्यसामीप्याद् बुधः अस्तङ्गतः।');
  } else if (match.id === 'yoga-raja-kendra-trikona' || match.id === 'yoga-dhana') {
    description = match.id === 'yoga-dhana'
      ? p.t('', 'धन भावों (2, 11) और त्रिकोण भावों (1, 5, 9) के स्वामियों में संबंध है।',
        'ధన భావాల (2, 11) అధిపతులకు త్రికోణ భావాల (1, 5, 9) అధిపతులతో సంబంధం ఉంది.',
        'धनभावानाम् (2, 11) अधिपतीनां त्रिकोणभावानाम् (1, 5, 9) अधिपतिभिः सह सम्बन्धः अस्ति।')
      : p.t('', 'केन्द्र भावों (1, 4, 7, 10) और त्रिकोण भावों (1, 5, 9) के स्वामियों में संबंध है।',
        'కేంద్ర భావాల (1, 4, 7, 10) అధిపతులకు త్రికోణ భావాల (1, 5, 9) అధిపతులతో సంబంధం ఉంది.',
        'केन्द्रभावानाम् (1, 4, 7, 10) अधिपतीनां त्रिकोणभावानाम् (1, 5, 9) अधिपतिभिः सह सम्बन्धः अस्ति।');
    description += ' ' + positions;
  } else if (match.id === 'yoga-vipareeta-raja') {
    const placements = match.involvedPlanets.flatMap((key) => {
      const g = graha(key);
      const rules = chart.functionalRoles.find((role) => role.planet === key)?.lordOfHouses ?? [];
      if (!g) return [];
      return rules.filter((h) => [6, 8, 12].includes(h) && h !== g.house).map((h) =>
        p.t('', `${hiOrdinal[h - 1]} भाव के स्वामी ${label(key)} ${house(g.house)} हैं।`,
          `${teOrdinal[h - 1]} భావాధిపతి ${label(key)} ${house(g.house)} ఉన్నారు.`,
          `${h} इत्यस्य भावस्य अधिपतिः ${label(key)} ${house(g.house)} स्थितः।`));
    });
    description = placements.join(' ') || positions;
  } else if (match.id === 'yoga-neecha-bhanga') {
    description = match.involvedPlanets.map((key, index) => {
      const g = graha(key);
      if (!g) return label(key);
      const place = house(g.house);
      const rashi = sign[g.rashiIndex][lang];
      const outcome = p.t('', `${place} ${rashi} राशि में ${label(key)} की नीच स्थिति का भंग होता है।`,
        `${place} ${rashi} రాశిలో ఉన్న ${label(key)} నీచ స్థితికి భంగం కలిగింది.`,
        `${label(key)} ${place} स्थितः (${rashi})। अत्र नीचत्वस्य भङ्गः।`);
      // The evaluator records a separate set of reasons for each affected planet.
      const note = match.cancellationNotes?.[index] ?? '';
      const reasons = Array.from(note.matchAll(/([A-Za-z]+) in Kendra|aspected\/conjunct by ([A-Za-z]+)/g), ([, angular, related]) => {
        const source = planet[(angular || related) as PlanetName]?.[lang];
        if (!source) return '';
        return angular
          ? p.t('', `${source} केन्द्र में हैं।`, `${source} కేంద్రంలో ఉన్నారు.`, `${source} केन्द्रे स्थितः।`)
          : p.t('', `${source} की दृष्टि या युति है।`, `${source} దృష్టి లేదా యుతి ఉంది.`, `${source} दृष्ट्या युत्या वा सम्बद्धः।`);
      });
      return [outcome, ...new Set(reasons)].join(' ');
    }).join(' ');
  } else if (match.id === 'dosha-kuja' && first) {
    const place = house(first.house);
    description = match.isPresent
      ? p.t('', `मंगल ${place} हैं। दोष भंग की पारंपरिक शर्तें पूरी नहीं हुईं।`,
        `కుజుడు ${place} ఉన్నారు. సంప్రదాయ దోష భంగ నియమాలు వర్తించలేదు.`,
        `मङ्गलः ${place} स्थितः। दोषभङ्गस्य पारम्परिकाः हेतवः न सन्ति।`)
      : p.t('', `मंगल ${place} हैं। पारंपरिक नियमों से दोष का निवारण होता है।`,
        `కుజుడు ${place} ఉన్నారు. సంప్రదాయ నియమాల ప్రకారం దోష భంగం ఉంది.`,
        `मङ्गलः ${place} स्थितः। परम्परानुसारं दोषभङ्गः भवति।`);
    for (const note of match.cancellationNotes ?? []) {
      if (note.includes('dignity')) {
        const rashi = sign[first.rashiIndex][lang];
        description += p.t('', ` ${rashi} में मंगल बलवान हैं।`, ` ${rashi} రాశిలో కుజుడు బలంగా ఉన్నారు.`, ` बलवान् मङ्गलः (${rashi})।`);
      } else if (note.includes('Jupiter')) {
        description += p.t('', ' मंगल पर गुरु की दृष्टि है।', ' కుజునిపై గురు దృష్టి ఉంది.', ' गुरुः मङ्गलं पश्यति।');
      } else if (note.includes('Lagna')) {
        const lagna = sign[chart.lagna.rashiIndex][lang];
        description += p.t('', ` ${lagna} लग्न के लिए मंगल योगकारक हैं।`, ` ${lagna} లగ్నానికి కుజుడు యోగకారకుడు.`,
          ` अत्र लग्नं ${lagna}। मङ्गलः योगकारकः।`);
      }
    }
  }
  return { name, description };
}
