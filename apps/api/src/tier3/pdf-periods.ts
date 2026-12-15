import type { ChartSnapshot, DashaNode } from '@jyotisham/contracts';
import { planetShort, vargaSign } from './pdf-chart.js';
import { PdfLayout, body, bold, copper, gold, ink, left, muted, paper, right, rule, serif, tint, width } from './pdf-layout.js';
import { periodSettings, periodWarning, periodYoga } from './pdf-period-terms.js';
import { planet, sign as signName } from './report-terms.js';

const colors: Record<string, string> = {
  Sun: '#a24e1f', Moon: '#4e647f', Mars: '#963a39', Rahu: '#544461', Jupiter: '#906323',
  Saturn: '#243148', Mercury: '#256155', Ketu: '#725547', Venus: '#873753',
};

function periods(p: PdfLayout, chart: ChartSnapshot, generatedAt: string) {
  const zone = chart.birthInput.ianaTimezone;
  const date = (iso: string) => p.date(iso, zone);
  const lord = (d: DashaNode) => p.language === 'en' ? d.lord : planet[d.lord][p.language];
  const now = Date.parse(generatedAt);
  const active = (d: DashaNode) => Date.parse(d.startDate) <= now && now < Date.parse(d.endDate);
  const major = chart.dashas.find(active);
  const sub = major?.children?.find(active);
  p.text(p.t('Vimshottari Dasha', 'विंशोत्तरी दशा', 'వింశోత్తరి దశ', 'विंशोत्तरी दशा'), left, 124, 17, serif);
  p.text(p.t('As of ', 'गणना की तारीख  ', 'గణన తేదీ  ', 'गणनादिनम्  ') + date(generatedAt), right, 123, 10, bold, copper, 220, 'right');
  p.doc.rect(left, 135, width, 44).fill(tint);
  if (major) {
    const period = (x: number, label: string, d: DashaNode) => {
      p.label(label, x, 150);
      p.text(lord(d), x, 168, 13.5, serif, ink, 59);
      p.text(date(d.startDate) + '  –  ' + date(d.endDate), x + 65, 167, 9.6, body, ink, 168);
    };
    period(51, p.t('Major period  /  Mahadasha', 'महादशा', 'మహాదశ', 'महादशा'), major);
    if (sub) {
      p.line(297.5, 143, 297.5, 171);
      period(310, p.t('Subperiod  /  Antardasha', 'अंतरदशा', 'అంతర్దశ', 'अन्तर्दशा'), sub);
    }
  } else {
    p.text(chart.dashas.length
      ? p.t('The report date falls outside the available planetary periods.',
        'गणना की तारीख उपलब्ध दशाओं की अवधि से बाहर है।', 'గణన తేదీ అందుబాటులో ఉన్న దశల పరిధిలో లేదు.', 'गणनादिनम् उपलब्धदशानां कालसीमायाः बहिः अस्ति।')
      : p.t('No planetary periods are available for this chart.',
        'इस कुंडली के लिए दशाएँ उपलब्ध नहीं हैं।', 'ఈ జాతకానికి దశలు అందుబాటులో లేవు.', 'अस्याः कुण्डल्याः दशाः नोपलभ्यन्ते।'),
    left + 12, 162, 10.5, body, ink, width - 24);
    if (!chart.dashas.length) return 210;
  }

  // A short first Dasha is the balance remaining at birth. Keep its actual
  // proportion even when the segment is too narrow to print the initials.
  const years = chart.dashas.reduce((total, d) => total + d.durationYears, 0);
  let x = left;
  chart.dashas.forEach((d, i) => {
    const w = years > 0 ? width * d.durationYears / years : 0;
    const color = colors[d.lord] ?? ink;
    p.doc.rect(x, 191, w, 21).fill(color);
    if (w > 17) p.text(planetShort(d.lord, p.language), x + w / 2, 205, 9, bold, paper, w - 4, 'center');
    if (d === major) {
      const fraction = (now - Date.parse(d.startDate)) / (Date.parse(d.endDate) - Date.parse(d.startDate));
      const marker = x + w * fraction;
      p.doc.polygon([marker - 4, 184], [marker + 4, 184], [marker, 191]).fill(copper);
    }
    x += w;
    const y = 237 + 18 * i;
    if (i % 2 === 0 || d === major) p.doc.rect(left, y, width, 18).fill(d === major ? '#f6e1c1' : '#f8f3e9');
    p.diamond(50, y + 9, 3.3, color);
    const face = d === major ? bold : body;
    p.text(lord(d), 62, y + 12.5, 9.7, bold, ink, 52);
    if (d === major) p.text(p.t('Current', 'वर्तमान', 'ప్రస్తుతం', 'वर्तमाना'), 117, y + 12.5, 8.8, bold, copper, 62);
    p.text(date(d.startDate), 185, y + 12.5, 9.7, face, ink, 124);
    p.text(date(d.endDate), 314, y + 12.5, 9.7, face, ink, 160);
    p.text(d.durationYears.toFixed(2), 537, y + 12.5, 9.7, face, ink, 60, 'right');
  });
  [p.t('Major period', 'महादशा', 'మహాదశ', 'महादशा'), p.t('Start date', 'आरंभ', 'ప్రారంభం', 'आरम्भः'),
    p.t('End date', 'समाप्ति', 'ముగింపు', 'समाप्तिः'), p.t('Years', 'वर्ष', 'సంవత్సరాలు', 'वर्षाणि')].forEach((label, i) =>
    p.text(label, [46, 185, 314, 514][i], 229, 9.2, bold, muted));
  p.line(left, 235, right, 235, gold);
  const bottom = 237 + 18 * chart.dashas.length;
  p.text(p.t('Dates use ' + zone + ' time. The first period shows the time remaining at birth.',
    'तारीखें जन्मस्थान के स्थानीय समय के अनुसार हैं। पहली दशा में जन्म के समय बची अवधि दिखाई गई है।',
    'తేదీలు జన్మస్థానంలోని స్థానిక సమయం ప్రకారం ఉన్నాయి. మొదటి దశలో పుట్టినప్పుడు మిగిలిన కాలాన్ని చూపించాం.',
    'दिनाङ्काः जन्मस्थानस्य स्थानीयसमयानुसारं दर्शिताः। प्रथमदशायां जन्मसमये शिष्टः कालः दर्शितः।'),
  left, bottom + 13, 8.9, body, muted, width);
  return bottom + 40;
}

function divisions(p: PdfLayout, chart: ChartSnapshot, y: number) {
  p.text(p.t('Rising signs in divisional charts', 'वर्ग कुंडलियों के लग्न', 'వర్గ చక్రాల్లో లగ్నాలు', 'वर्गकुण्डलीनां लग्नानि'), left, y, 15.7, serif);
  const divisions = [
    ['D9', p.t('D9  ·  Navamsha', 'नवांश', 'నవాంశం', 'नवांशः')],
    ['D10', p.t('D10  ·  Dashamsha', 'दशांश', 'దశాంశం', 'दशांशः')],
    ['D24', p.t('D24  ·  Siddhamsha', 'सिद्धांश', 'సిద్ధాంశం', 'सिद्धांशः')],
    ['D7', p.t('D7  ·  Saptamsha', 'सप्तांश', 'సప్తాంశం', 'सप्तांशः')],
  ] as const;
  p.doc.rect(left, y + 10, width, 47).fill(tint);
  divisions.forEach(([id, name], i) => {
    const sign = vargaSign(chart.vargas[id], 'Lagna');
    const x = left + width * i / 4;
    if (i) p.line(x, y + 17, x, y + 50);
    if (sign) p.sign(sign.index, x + 7, y + 18.5, 30);
    p.text(name, x + 42, y + 28, 8.5, bold, copper, 83);
    const rising = sign && (p.language === 'en' ? sign.sanskritName : signName[sign.index][p.language]);
    p.text(rising ?? '–', x + 42, y + 45, 12.5, serif, ink, 82);
  });
  return y + 84;
}

export function timingPages(p: PdfLayout, chart: ChartSnapshot, generatedAt: string) {
  p.page(p.t('Planetary periods', 'ग्रह दशाएँ', 'గ్రహ దశలు', 'ग्रहदशाः'));
  let y = divisions(p, chart, periods(p, chart, generatedAt));
  const yogas = chart.yogas.filter(yoga => !chart.isMinor || yoga.category !== 'DOSHA');
  const patterns = p.t('Planetary patterns', 'ग्रह योग', 'గ్రహ యోగాలు', 'ग्रहयोगाः');
  p.text(patterns, left, y, 16, serif);
  p.text(p.t('Traditional combinations of planets are called Yogas.',
    'ग्रहों की विशेष स्थितियों और संबंधों को योग कहते हैं।', 'గ్రహాల ప్రత్యేక స్థానాలు, సంబంధాలను యోగాలు అంటారు.',
    'ग्रहाणां विशिष्टाः स्थितयः सम्बन्धाश्च योगाः कथ्यन्ते।'), right, y - 1, 9.2, body, muted, 316, 'right');
  y += 9;
  if (!yogas.length) {
    p.text(p.t('No additional patterns are listed for this chart.', 'इस कुंडली में कोई अन्य योग नहीं दिया गया है।',
      'ఈ జాతకంలో ఇతర యోగాలు నమోదు కాలేదు.', 'अस्यां कुण्डल्याम् अन्ये योगाः न निर्दिष्टाः।'), left, y + 18, 10);
    y += 28;
  }
  for (const yoga of yogas) {
    const { name, description } = periodYoga(p, chart, yoga);
    const lines = p.wrap(description, 352, 9.3);
    const leading = p.language === 'en' ? 10.8 : 13;
    const height = Math.max(24, leading * lines.length + 7);
    if (y + height > 767) {
      p.page(patterns);
      y = 117;
    }
    p.line(left, y, right, y, rule);
    p.text(name, left, y + 14, 9.5, bold, copper, 153);
    lines.forEach((line, i) => p.text(line, 204, y + 14 + i * leading, 9.3));
    y += height;
  }

  const warning = chart.highLatitudeWarning ? p.wrap(periodWarning(p, chart), width, 9, bold) : [];
  if (y + warning.length * 12 > 767) {
    p.page(p.t('Calculation details', 'गणना का विवरण', 'గణన వివరాలు', 'गणनाविवरणम्'));
    y = 120;
  }
  warning.forEach((line, i) => p.text(line, left, y + 12 + i * 12, 9, bold, copper));
  p.line(left, 772, right, 772);
  p.text(periodSettings(p, chart), left, 786, 8.9, body, muted, width);
}
