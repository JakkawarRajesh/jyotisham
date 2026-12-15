import PDFDocument from 'pdfkit';
import type { ChartSnapshot, PhalitaReport } from '@jyotisham/contracts';
import { chartPage } from './pdf-chart.js';
import { PdfLayout, body, bold, copper, ink, left, muted, right, serif, tint, width } from './pdf-layout.js';
import { pdfPersonName, pdfTitle } from './pdf-locale.js';
import { timingPages } from './pdf-periods.js';

function readingPages(p: PdfLayout, report: PhalitaReport) {
  const x = left + 29, lineWidth = right - x;
  const native = report.language !== 'en';
  const title = p.t('Your chart reading', 'आपकी कुंडली का फलित', 'మీ జాతక వివరణ', 'जन्मकुण्डलीफलम्');
  const sourceLabel = p.t('Sources', 'संदर्भ', 'ఆధారాలు', 'सन्दर्भाः');
  const continuedLabel = p.t('continued', 'जारी', 'కొనసాగింపు', 'क्रमशः');
  const disclaimer = p.wrap(report.disclaimer, width - 24, 9.8);
  const lineHeight = native ? 15 : 13;
  const noteHeight = native ? 12 : 10;
  const start = 122 + disclaimer.length * (native ? 15 : 12.5);
  const bottom = 787;
  const sections = report.sections.map((s, i) => {
    // Native reading labels carry the original chapter references in the
    // selected script. The raw classicalSource field is always English.
    const sources = new Set(s.paragraphs.flatMap(para => para.citations.map(c => native ? c.label : c.classicalSource)));
    const paragraphs = s.paragraphs.map(para => p.wrap(para.text, lineWidth, 10.3));
    const notes = sources.size ? p.wrap(sourceLabel + '    ' + [...sources].join('   ·   '), lineWidth, 8.3) : [];
    return {
      title: s.title.replace(/^\p{Nd}+\.\s*/u, ''), number: String(i + 1).padStart(2, '0'), paragraphs, notes,
      height: 24 + paragraphs.reduce((n, lines) => n + lines.length * lineHeight + 2, 0) + noteHeight * notes.length,
    };
  });
  // Spend any extra space on separation between sections. Longer readings
  // paginate at a section boundary, or at a line boundary for oversized text.
  const total = sections.reduce((n, section) => n + section.height, 0);
  const gap = Math.max(3, Math.min(16, (bottom - start - total) / sections.length));
  p.page(title);
  p.doc.rect(left, 110, width, start - 110).fill(tint);
  disclaimer.forEach((line, i) => p.text(line, left + 12, 124 + i * (native ? 15 : 12.5), 9.8));
  let y = start;
  for (const section of sections) {
    const heading = (continued: boolean) => {
      p.doc.circle(left + 10, y + 14, 10).fill(tint);
      p.text(section.number, left + 10, y + 17, 8.9, bold, copper, 16, 'center');
      p.text(section.title + (continued ? ' (' + continuedLabel + ')' : ''), x, y + 19, 14.2, serif, ink, lineWidth);
      y += 24;
    };
    if (y + section.height > bottom && y > start) {
      p.page(title);
      y = 107;
    }
    heading(false);
    const line = (text: string, note: boolean) => {
      const leading = note ? noteHeight : lineHeight;
      if (y + leading > bottom) {
        p.page(title);
        y = 107;
        heading(true);
      }
      p.text(text, x, y + leading - (note ? 2 : 3), note ? 8.3 : 10.3, body, note ? muted : ink, lineWidth);
      y += leading;
    };
    for (const paragraph of section.paragraphs) {
      paragraph.forEach(text => line(text, false));
      y += 2;
    }
    section.notes.forEach(text => line(text, true));
    y += gap;
  }
}

export function renderJanmaPatrikaPdf(chart: ChartSnapshot, report: PhalitaReport): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const { language } = report;
    const name = pdfPersonName(chart, language);
    const doc = new PDFDocument({
      size: 'A4', margin: 0, autoFirstPage: false, bufferPages: true, lang: language,
      info: {
        Title: pdfTitle(language) + ' — ' + name,
        Author: { en: 'Jyotisham', hi: 'ज्योतिषम्', te: 'జ్యోతిషం', sa: 'ज्योतिषम्' }[language],
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const layout = new PdfLayout(doc, language);
    chartPage(layout, chart);
    timingPages(layout, chart, report.generatedAt);
    readingPages(layout, report);
    layout.finish(name);
  });
}
