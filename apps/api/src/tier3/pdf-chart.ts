import { DateTime } from 'luxon';
import {
  RASHIS, getNamakaranaNameSuggestions, localizeSuggestedName, localizeSyllable,
  type ChartSnapshot, type DignityLabel, type ReportLanguage, type SevenPlanetName,
} from '@jyotisham/contracts';
import { PdfLayout, body, bold, copper, gold, ink, left, muted, paper, right, serif, tint, width } from './pdf-layout.js';
import { calendarYoga, karana, planet, sign, star, tithi, weekday } from './report-terms.js';

export const abbreviation: Record<string, string> = {
  Lagna: 'Asc', Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju',
  Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke',
};

type Term = Record<Exclude<ReportLanguage, 'en'>, string>;

const shortNames: Record<string, Term> = {
  Lagna: { hi: 'ल', te: 'ల', sa: 'ल' },
  Sun: { hi: 'सू', te: 'సూ', sa: 'सू' },
  Moon: { hi: 'चं', te: 'చం', sa: 'चं' },
  Mars: { hi: 'मं', te: 'కు', sa: 'मं' },
  Mercury: { hi: 'बु', te: 'బు', sa: 'बु' },
  Jupiter: { hi: 'गु', te: 'గు', sa: 'गु' },
  Venus: { hi: 'शु', te: 'శు', sa: 'शु' },
  Saturn: { hi: 'श', te: 'శ', sa: 'श' },
  Rahu: { hi: 'रा', te: 'రా', sa: 'रा' },
  Ketu: { hi: 'के', te: 'కే', sa: 'के' },
};

export function planetShort(name: string, lang: ReportLanguage): string {
  if (lang === 'en') return abbreviation[name] ?? name;
  return shortNames[name]?.[lang] ?? '–';
}

const dignity: Record<DignityLabel, Term> = {
  Exalted: { hi: 'उच्च', te: 'ఉచ్చ', sa: 'उच्चः' },
  Debilitated: { hi: 'नीच', te: 'నీచ', sa: 'नीचः' },
  Moolatrikona: { hi: 'मूलत्रिकोण', te: 'మూలత్రికోణం', sa: 'मूलत्रिकोणम्' },
  Own: { hi: 'स्वक्षेत्री', te: 'స్వక్షేత్రం', sa: 'स्वक्षेत्री' },
  'Great Friend': { hi: 'परम मित्र', te: 'పరమ మిత్రుడు', sa: 'परममित्रः' },
  Friend: { hi: 'मित्र', te: 'మిత్రుడు', sa: 'मित्रः' },
  Neutral: { hi: 'सम', te: 'సముడు', sa: 'समः' },
  Enemy: { hi: 'शत्रु', te: 'శత్రువు', sa: 'शत्रुः' },
  'Great Enemy': { hi: 'परम शत्रु', te: 'పరమ శత్రువు', sa: 'परमशत्रुः' },
};

const gana = {
  Deva: { hi: 'देव', te: 'దేవ', sa: 'देवः' },
  Manushya: { hi: 'मनुष्य', te: 'మనుష్య', sa: 'मनुष्यः' },
  Rakshasa: { hi: 'राक्षस', te: 'రాక్షస', sa: 'राक्षसः' },
};
const nadi = {
  Adi: { hi: 'आदि', te: 'ఆది', sa: 'आदिः' },
  Madhya: { hi: 'मध्य', te: 'మధ్య', sa: 'मध्यः' },
  Antya: { hi: 'अन्त्य', te: 'అంత్య', sa: 'अन्त्यः' },
};

function term(p: PdfLayout, english: string, translated?: Term): string {
  return p.language === 'en' ? english : translated?.[p.language] ?? '–';
}

function zoneLabel(p: PdfLayout, input: ChartSnapshot['birthInput']) {
  if (p.language === 'en') return input.ianaTimezone;
  // Retain the selected occurrence when the local clock repeats an hour.
  const offset = input.utcOffsetMinutes ?? DateTime.fromISO(
    input.birthDate + 'T' + input.birthTime, { zone: input.ianaTimezone },
  ).offset;
  if (!Number.isFinite(offset)) return '–';
  const minutes = Math.round(Math.abs(offset));
  const pad = (n: number) => String(n).padStart(2, '0');
  return p.t('Time zone', 'समय क्षेत्र', 'సమయ మండలి', 'कालक्षेत्रम्') +
    (offset < 0 ? ' -' : ' +') + pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
}

const southGrid = [12, 1, 2, 3, 11, 0, 0, 4, 10, 0, 0, 5, 9, 8, 7, 6];

export function vargaSign(varga: Record<number, string[]>, occupant: string) {
  return RASHIS.find(sign => varga[sign.index]?.includes(occupant));
}

function degrees(value: number) {
  const t = Math.round(value * 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return pad(Math.floor(t / 3600)) + '°' + pad(Math.floor(t / 60) % 60) + "'" + pad(t % 60) + '"';
}

function birthSummary(p: PdfLayout, chart: ChartSnapshot) {
  const { birthInput: input, panchanga: calendar, lagna } = chart;
  const birthDate = p.date(input.birthDate, input.ianaTimezone, true);
  const coordinate = (value: number, positive: string, negative: string) =>
    Math.abs(value).toFixed(4) + '° ' + (value < 0 ? negative : positive);

  const birthName = input.janmaNama ? p.fitLines(
    p.t('Birth name', 'जन्म नाम', 'జన్మ నామం', 'जन्मनाम') + '   ' + input.janmaNama, 239, 10.5, 2,
  ) : null;
  const name = p.fitLines(p.personName(chart), 239, 21, birthName ? 2 : 3, serif);
  const nameSize = name.lines.length === 1 ? name.size : Math.min(name.size, birthName?.lines.length === 2 ? 13 : 16);
  const nameHeight = name.lines.length * (nameSize + 1);
  const subHeight = birthName ? birthName.lines.length * (birthName.size + 1) + 5 : 0;
  const top = 151 - (nameHeight + subHeight) / 2;
  name.lines.forEach((line, i) => p.text(line, left, top + nameSize + i * (nameSize + 1), nameSize, serif, ink, 239));
  if (birthName) {
    birthName.lines.forEach((line, i) => p.text(line, left, top + nameHeight + 5 + (i + 1) * (birthName.size + 1),
      birthName.size, body, copper, 239));
  }
  p.line(289, 128, 289, 173);
  const place = p.fitLines(p.placeName(chart), 252, 10.4, 3);
  const placeSize = Math.min(place.size, 24 / place.lines.length - 1);
  p.text(birthDate + '    ·    ' + input.birthTime, 304, place.lines.length === 1 ? 138 : 134, 11.5, bold, ink, 252);
  place.lines.forEach((line, i) => p.text(line, 304, 154 + (i - (place.lines.length - 1) / 2) * (placeSize + 1),
    placeSize, body, ink, 252));
  const latitude = coordinate(input.latitude, p.t('N', 'उत्तर', 'ఉత్తరం', 'उत्तरम्'), p.t('S', 'दक्षिण', 'దక్షిణం', 'दक्षिणम्'));
  const longitude = coordinate(input.longitude, p.t('E', 'पूर्व', 'తూర్పు', 'पूर्वम्'), p.t('W', 'पश्चिम', 'పడమర', 'पश्चिमम्'));
  p.text([zoneLabel(p, input), latitude, longitude].join('    ·    '), 304, 171, 8.8, body, muted, 252);

  const moon = calendar.janmaRashi?.index ?? chart.grahas.find(g => g.planet === 'Moon')?.rashiIndex;
  const birthStar = calendar.nakshatra;
  p.doc.rect(left, 186, width, 63).fill(tint);
  const blocks = [
    { title: p.t('Rising sign', 'लग्न', 'లగ్నం', 'लग्नम्'), index: lagna.rashiIndex,
      detail: p.t('Lagna', 'उदय राशि', 'ఉదయ రాశి', 'उदयराशिः') },
    { title: p.t('Moon sign', 'चंद्र राशि', 'చంద్ర రాశి', 'चन्द्रराशिः'), index: moon,
      detail: p.t('Janma Rashi', 'जन्म राशि', 'జన్మ రాశి', 'जन्मराशिः') },
    { title: p.t('Birth star', 'जन्म नक्षत्र', 'జన్మ నక్షత్రం', 'जन्मनक्षत्रम्'), index: undefined,
      detail: p.t('Nakshatra  ·  Pada ', 'चरण ', 'పాదం ', 'पादः ') + birthStar.pada },
  ];
  blocks.forEach(({ title, index, detail }, i) => {
    const x = left + i * width / 3;
    if (i) p.line(x, 195, x, 240);
    if (index) p.sign(index, x + 9, 199, 37);
    else p.lotus(x + 27, 217, 16.5);
    const rashi = index ? RASHIS[index - 1] : undefined;
    p.label(title, x + 53, 203);
    const value = rashi ? term(p, rashi.sanskritName, sign[rashi.index])
      : i === 2 ? term(p, birthStar.name, star[birthStar.index])
      : p.t('Unavailable', 'अनुपलब्ध', 'అందుబాటులో లేదు', 'अनुपलब्धम्');
    p.text(value, x + 53, 222, 14.5, serif, ink, 113);
    p.text(detail + (p.language === 'en' && rashi ? '  ·  ' + rashi.englishName : ''), x + 53, 237, 8.9, body, muted, 113);
  });
}

function rashiChart(p: PdfLayout, chart: ChartSnapshot) {
  const cell = 68, top = 265;
  const { lagna } = chart;
  southGrid.forEach((index, pos) => {
    if (!index) return;
    const x = left + (pos % 4) * cell, y = top + Math.floor(pos / 4) * cell;
    const rising = index === lagna.rashiIndex;
    const occupants = (chart.vargas.D1[index] ?? []).map(name => planetShort(name, p.language));
    const rows = Math.ceil(occupants.length / 3);
    const icon = rows > 2 ? 17 : rows === 2 ? 25 : rows === 1 ? 31 : 37;
    p.doc.lineWidth(0.6).rect(x, y, cell, cell).fillAndStroke(rising ? '#f9e5c8' : paper, '#bc9b6c');
    if (rising) p.line(x, y + 12, x + 12, y, copper, 1.4);
    p.text(term(p, RASHIS[index - 1].sanskritName, sign[index]), x + 34, y + 12, 8.7,
      bold, rising ? copper : ink, 57, 'center');
    const house = (index - lagna.rashiIndex + 12) % 12 + 1;
    p.text(p.t('H', 'भ', 'భ', 'भ') + house, x + 3, y + 25, 7.2, body, muted, 13);
    p.sign(index, x + (cell - icon) / 2, y + (rows ? 16 : 20), icon);
    for (let i = 0; i < rows; i++) {
      const line = occupants.slice(i * 3, i * 3 + 3).join('  ');
      p.text(line, x + 34, y + 60 - (rows - i - 1) * 9.5, 9, bold, copper, 62, 'center');
    }
  });
  const cx = left + 2 * cell, cy = top + 2 * cell;
  p.doc.rect(cx - cell + 0.35, cy - cell + 0.35, cell * 2 - 0.7, cell * 2 - 0.7).fill('#fcf6e9');
  p.lotus(cx, cy - 43, 12);
  p.text(p.t('Rashi Chakra', 'राशि चक्र', 'రాశి చక్రం', 'राशिचक्रम्'), cx, cy - 12, 17, serif, ink, 123, 'center');
  p.text(p.t('Birth chart  ·  D1', 'जन्म कुंडली · वर्ग १', 'జన్మ చక్రం · వర్గం 1', 'जन्मकुण्डली · वर्गः १'),
    cx, cy + 2, 9.5, body, muted, 124, 'center');
  p.line(cx - 42, cy + 13, cx + 42, cy + 13);
  p.diamond(cx, cy + 13, 2.3);
  const risingSign = term(p, RASHIS[lagna.rashiIndex - 1].sanskritName, sign[lagna.rashiIndex]);
  p.text(p.t(risingSign + ' Lagna', 'लग्न · ' + risingSign, 'లగ్నం · ' + risingSign, 'लग्नम् · ' + risingSign),
    cx, cy + 30, 10.3, bold, copper, 125, 'center');
  p.text(degrees(lagna.degreeInRashi), cx, cy + 43, 9.5, body, ink, 125, 'center');
  p.text(term(p, lagna.nakshatra, star[lagna.nakshatraIndex]) + '  ·  ' + lagna.pada,
    cx, cy + 56, 8.5, body, muted, 125, 'center');
}

function calendarAndNaming(p: PdfLayout, chart: ChartSnapshot) {
  const c = chart.panchanga, x = 332;
  p.text(p.t('Birth calendar', 'जन्म पंचांग', 'జన్మ పంచాంగం', 'जन्मपञ्चाङ्गम्'), x, 279, 16.5, serif, ink, 147);
  p.label(p.t('Panchanga', 'जन्म का दिन', 'జన్మ దినం', 'जन्मदिनम्'), 489, 278);
  p.line(x, 288, right, 288, gold);
  const fortnight = c.tithi.paksha === 'Shukla'
    ? p.t('Shukla', 'शुक्ल', 'శుక్ల', 'शुक्लपक्षः') : p.t('Krishna', 'कृष्ण', 'కృష్ణ', 'कृष्णपक्षः');
  const rows = [
    [p.t('Vedic weekday', 'वार', 'వారం', 'वासरः'),
      term(p, c.vara.name + '  ·  ' + c.vara.sanskritName, weekday[c.vara.name])],
    [p.t('Lunar day (Tithi)', 'तिथि', 'తిథి', 'तिथिः'),
      fortnight + ' ' + term(p, c.tithi.name, tithi[c.tithi.name]) + '  ·  ' + c.tithi.number],
    [p.t('Yoga', 'योग', 'యోగం', 'योगः'), term(p, c.nityaYoga.name, calendarYoga[c.nityaYoga.name])],
    [p.t('Karana', 'करण', 'కరణం', 'करणम्'), term(p, c.karana.name, karana[c.karana.name])],
    [p.t('Gana  /  Nadi', 'गण / नाड़ी', 'గణం / నాడి', 'गणः / नाडी'),
      term(p, c.nakshatra.gana, gana[c.nakshatra.gana]) + '  /  ' + term(p, c.nakshatra.nadi, nadi[c.nakshatra.nadi])],
    [p.t('Sunrise  /  Sunset', 'सूर्योदय / सूर्यास्त', 'సూర్యోదయం / అస్తమయం', 'सूर्योदयः / अस्तमयः'),
      chart.sunrise.slice(11, 19) + '  /  ' + chart.sunset.slice(11, 19)],
  ];
  rows.forEach(([key, value], i) => {
    const y = 303 + 20 * i;
    p.text(key, x, y, 9.5, body, muted, 84);
    p.text(value, right, y, 9.5, bold, ink, 136, 'right');
    p.line(x, y + 6.5, right, y + 6.5);
  });

  // Unknown generated terms must never leak a romanized fallback into a
  // localized chart. Personal names above are deliberately kept verbatim.
  const printed = (value: string) => p.language !== 'en' && /[a-z]/iu.test(value) ? '–' : value;
  const start = printed(localizeSyllable(c.birthPadaSyllable, p.language));
  p.text(p.t('Naming sounds', 'नाम के अक्षर', 'నామకరణ అక్షరాలు', 'नामाक्षराणि'), x, 435, 15.5, serif, ink, 142);
  p.text(p.t('Pada ', 'चरण ', 'పాదం ', 'पादः ') + c.nakshatra.pada + '  ·  ' + start,
    right, 434, 10, bold, copper, 78, 'right');
  c.namakaranaSyllables.forEach((sound, i) => {
    const active = i + 1 === c.nakshatra.pada;
    const sx = x + i * 57.5;
    p.doc.roundedRect(sx, 446, 51.5, 27, 3).fill(active ? copper : tint);
    p.text(printed(localizeSyllable(sound, p.language)), sx + 25.75, 463.5, 11.5, bold, active ? paper : muted, 44, 'center');
  });
  p.text(p.t(`Names beginning with “${start}”`, `“${start}” से शुरू होने वाले नाम`,
    `“${start}”తో మొదలయ్యే పేర్లు`, `“${start}” इत्यनेन आरभ्यमाणानि नामानि`), x, 489, 9, body, muted, 224);
  const suggestions = c.suggestedNames?.length ? c.suggestedNames : getNamakaranaNameSuggestions(c.birthPadaSyllable);
  const names = suggestions.map(name => printed(localizeSuggestedName(name, p.language)));
  p.text(names.join('   ·   '), x, 504, 10.6, bold, ink, 224);
  p.text(p.t('Some families use a separate name for ceremonies.', 'कुछ परिवार पूजा के लिए अलग नाम रखते हैं।',
    'కొన్ని కుటుంబాల్లో పూజల కోసం వేరే పేరు పెడతారు.', 'केषुचित् कुटुम्बेषु पूजार्थं पृथक् नाम चिन्वन्ति।'), x, 522, 9.2, body, muted, 224);
  p.text(p.t('You can also use your everyday name.', 'आप अपना रोज़मर्रा का नाम भी रख सकते हैं।',
    'మీ రోజువారీ పేరును కూడా వాడవచ్చు.', 'व्यावहारिकनाम अपि प्रयोक्तुं शक्यते।'), x, 534, 9.2, body, muted, 224);
}

function positions(p: PdfLayout, chart: ChartSnapshot) {
  p.text(p.t('Planetary positions', 'ग्रहों की स्थिति', 'గ్రహ స్థానాలు', 'ग्रहस्थितयः'), left, 568, 17, serif, ink, 168);
  p.text(p.t('Asc = rising sign    ·    H = house    ·    Match the planet initials below.',
    'ल = लग्न    ·    भ = भाव    ·    ग्रहों के संक्षिप्त नाम नीचे देखें।',
    'ల = లగ్నం    ·    భ = భావం    ·    గ్రహాల సంక్షిప్త పేర్లను కింద చూడండి.',
    'ल = लग्नम्    ·    भ = भावः    ·    ग्रहाणां सङ्केताक्षराणि अधः पश्यत।'),
    right, 567, 8.9, body, muted, 345, 'right');
  const columns = [46, 130, 164, 226, 284, 371, 436, 479, 523];
  const headers = [
    p.t('Planet', 'ग्रह', 'గ్రహం', 'ग्रहः'), p.t('House', 'भाव', 'భావం', 'भावः'),
    p.t('Sign', 'राशि', 'రాశి', 'राशिः'), p.t('Position', 'अंश', 'అంశాలు', 'अंशाः'),
    p.t('Star  /  Pada', 'नक्षत्र / चरण', 'నక్షత్రం / పాదం', 'नक्षत्रम् / पादः'),
    p.t('Dignity', 'राशि में स्थिति', 'రాశిలో స్థితి', 'राशिस्थितिः'),
    p.t('D9', 'नवांश', 'నవాంశ', 'नवांशः'), p.t('D10', 'दशांश', 'దశాంశ', 'दशांशः'),
    p.t('Rupas', 'रूप', 'రూపాలు', 'रूपाणि'),
  ];
  function divisionalSign(key: 'D9' | 'D10', name: string) {
    const result = vargaSign(chart.vargas[key], name);
    return result ? term(p, result.englishName, sign[result.index]) : '–';
  }
  p.doc.rect(left, 578, width, 19).fill(ink);
  headers.forEach((title, i) => p.text(title, columns[i], 590.7, 8.7, bold, paper,
    (columns[i + 1] ?? right) - columns[i] - 3));
  chart.grahas.forEach((g, row) => {
    const y = 597 + row * 18;
    if (row % 2 === 0) p.doc.rect(left, y, width, 18).fill('#f7f1e7');
    p.text(planetShort(g.planet, p.language), columns[0], y + 12, 8.7, bold, copper, 15);
    const flags = [
      g.isRetrograde && p.t('R', 'व', 'వ', 'व'),
      g.isCombust && p.t('C', 'अ', 'అ', 'अ'),
      g.isVargottama && p.t('V', 'वो', 'వో', 'वो'),
    ].filter(Boolean).join(p.language === 'en' ? '' : ' ');
    const name = term(p, g.planet, planet[g.planet]);
    p.text(name + (flags ? ' (' + flags + ')' : ''), 63, y + 12, 8.9, bold, ink, 64);
    const strength = chart.shadbala[g.planet as SevenPlanetName];
    const cells = [
      String(g.house), term(p, g.rashi, sign[g.rashiIndex]), degrees(g.degreeInRashi),
      term(p, g.nakshatra, star[g.nakshatraIndex]) + ' / ' + g.pada, term(p, g.dignity, dignity[g.dignity]),
      divisionalSign('D9', g.planet), divisionalSign('D10', g.planet), strength?.totalRupas.toFixed(2) ?? '–',
    ];
    cells.forEach((v, i) => p.text(v, columns[i + 1] + (i ? 0 : 6), y + 12, 8.7,
      body, ink, (columns[i + 2] ?? right) - columns[i + 1] - 4));
  });
  p.text(p.t('R = retrograde    ·    C = close to the Sun    ·    V = same sign in D1 and D9    ·    Pada = quarter of a star',
    'व = वक्री   ·   अ = सूर्य के पास (अस्त)   ·   वो = कुंडली और नवांश में एक ही राशि   ·   चरण = नक्षत्र का चौथा भाग',
    'వ = వక్రగతి   ·   అ = సూర్యునికి దగ్గరగా (అస్తంగతం)   ·   వో = జన్మ చక్రం, నవాంశలో ఒకే రాశి   ·   పాదం = నక్షత్రంలో నాలుగో వంతు',
    'व = वक्री   ·   अ = सूर्यसमीपे अस्तः   ·   वो = राशिचक्रे नवांशे च एकैव राशिः   ·   पादः = नक्षत्रस्य चतुर्थांशः'),
    left, 773, 8.5, body, muted, width);
  p.text(p.t('D9 and D10 show signs in two divisional charts. Rupas measure planetary strength (Shadbala).',
    'नवांश और दशांश दो वर्ग कुंडलियों में ग्रहों की राशियाँ दिखाते हैं। ग्रहों का बल (षड्बल) रूप में मापा जाता है।',
    'నవాంశ, దశాంశ స్తంభాల్లో ఆ రెండు వర్గ చక్రాల రాశులు కనిపిస్తాయి. గ్రహాల బలాన్ని (షడ్బలం) రూపాల్లో కొలుస్తారు.',
    'नवांशे दशांशे च वर्गचक्रयोः ग्रहाणां राशयः दृश्यन्ते। ग्रहाणां षड्बलं रूपैः मीयते।'),
    left, 785, 8.5, body, muted, width);
}

export function chartPage(p: PdfLayout, chart: ChartSnapshot) {
  p.page(p.kundaliTitle, true);
  birthSummary(p, chart);
  rashiChart(p, chart);
  calendarAndNaming(p, chart);
  positions(p, chart);
}
