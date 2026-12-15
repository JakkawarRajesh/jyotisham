import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type { ChartSnapshot, ReportLanguage } from '@jyotisham/contracts';
import { pdfDate, pdfPersonName, pdfPlaceName, pdfTitle } from './pdf-locale.js';

const resolveFont = createRequire(import.meta.url).resolve;
// PDFKit reads PNGs, so these are print copies of the web app's WebP textures.
// The 4 x 3 sheet is in zodiac order, starting with Mesha in the top left.
const signs = fileURLToPath(new URL('../../assets/rashis.png', import.meta.url));
const sun = fileURLToPath(new URL('../../assets/surya.png', import.meta.url));

export const ink = '#16233c', copper = '#943e1b', muted = '#53596a';
export const paper = '#fffdf8', tint = '#f9f2e4', rule = '#d9c6a8', gold = '#c59446';
export const left = 39, width = 517, right = left + width;
export const serif = 'Newsreader', bold = 'Semibold', body = 'Body';

function fontRuns(text: string, face: string) {
  // Keep the vowel signs and joiners of Indic names with their base consonants.
  const weight = face === body ? '' : 'Semibold';
  return text.split(/([\u0900-\u097f][\u0900-\u097f\u200c\u200d]*|[\u0c00-\u0c7f][\u0c00-\u0c7f\u200c\u200d]*)/u)
    .filter(Boolean).map(part => ({
      part, font: /^[\u0900-\u097f]/u.test(part) ? 'Devanagari' + weight
        : /^[\u0c00-\u0c7f]/u.test(part) ? 'Telugu' + weight : face,
    }));
}

/** Coordinates refer to text baselines in points, independent of the script. */
export class PdfLayout {
  private readonly missingAnchors = new Set<string>();

  constructor(readonly doc: PDFKit.PDFDocument, readonly language: ReportLanguage) {
    // Fontkit needs WOFF here. Subsetting WOFF2 can corrupt compound glyphs.
    doc.registerFont(serif, resolveFont('@fontsource/newsreader/files/newsreader-latin-500-normal.woff'));
    doc.registerFont(body, resolveFont('@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff'));
    doc.registerFont(bold, resolveFont('@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff'));
    doc.registerFont('Devanagari', resolveFont('@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff'));
    doc.registerFont('Telugu', resolveFont('@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-400-normal.woff'));
    doc.registerFont('DevanagariSemibold', resolveFont('@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff'));
    doc.registerFont('TeluguSemibold', resolveFont('@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-600-normal.woff'));
  }

  t(en: string, hi: string, te: string, sa: string) { return { en, hi, te, sa }[this.language]; }
  get kundaliTitle() { return pdfTitle(this.language); }
  personName(chart: ChartSnapshot) { return pdfPersonName(chart, this.language); }
  placeName(chart: ChartSnapshot) { return pdfPlaceName(chart, this.language); }
  date(iso: string, zone: string, long = false) { return pdfDate(iso, zone, this.language, long); }

  private shaping(part: string): PDFKit.Mixins.TextOptions {
    // PDFKit accepts a feature map, although its typings only list the array form.
    // Fontkit modifies that map in place, so never share it between text runs.
    return this.missingAnchors.has(part) ? { features: { abvm: false } } as unknown as PDFKit.Mixins.TextOptions : {};
  }

  measure(text: string, size: number, face = body) {
    return fontRuns(text, face).reduce((w, { font, part }) => {
      this.doc.font(font).fontSize(size);
      try {
        return w + this.doc.widthOfString(part, this.shaping(part));
      } catch (error) {
        // Noto Sans Telugu has no above-base anchor for some conjuncts
        // (e.g. శ్రీ). Skip just that positioning lookup on affected words.
        if (!font.startsWith('Telugu') || !(error instanceof TypeError) || !error.message.includes('xCoordinate')) throw error;
        this.missingAnchors.add(part);
        return w + this.doc.widthOfString(part, this.shaping(part));
      }
    }, 0);
  }

  text(value: string, x: number, y: number, size: number, face = body, color = ink,
       maxWidth = Infinity, align: 'left' | 'center' | 'right' = 'left') {
    const text = value.replace(/[\r\n\t]+/gu, ' ').trim();
    if (!text) return;
    const w = this.measure(text, size, face);
    const scale = Math.min(1, maxWidth / w);
    if (align === 'right') x -= w * scale;
    if (align === 'center') x -= w * scale / 2;
    for (const { font, part } of fontRuns(text, face)) {
      this.doc.font(font).fontSize(size * scale).fillColor(color).text(part, x, y, {
        lineBreak: false, baseline: 'alphabetic', ...this.shaping(part),
      });
      x += this.doc.widthOfString(part, this.shaping(part));
    }
  }

  label(value: string, x: number, y: number, color = copper) {
    if (this.language !== 'en') {
      this.text(value, x, y, 8.5, bold, color, right - x);
      return;
    }
    this.doc.font(bold).fontSize(7.6).fillColor(color).text(value.toUpperCase(), x, y, {
      lineBreak: false, baseline: 'alphabetic', characterSpacing: 1.05,
    });
  }

  wrap(text: string, maxWidth: number, size: number, face = body): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.trim().split(/\s+/u)) {
      const next = line ? line + ' ' + word : word;
      if (this.measure(next, size, face) <= maxWidth) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      if (this.measure(word, size, face) <= maxWidth) {
        line = word;
        continue;
      }
      // A long unspaced name must still fit without splitting a conjunct.
      for (const { segment } of new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(word)) {
        if (line && this.measure(line + segment, size, face) > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += segment;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  // Fit long personal details into the space above the chart without
  // truncating a name or printing the whole address on a single tiny line.
  fitLines(value: string, maxWidth: number, size: number, count: number, face = body) {
    let lines = this.wrap(value, maxWidth, size, face);
    while (lines.length > count && size > 3) {
      size -= 0.5;
      lines = this.wrap(value, maxWidth, size, face);
    }
    return { lines, size };
  }

  line(x: number, y: number, x2: number, y2: number, color = rule, thickness = 0.5) {
    this.doc.lineWidth(thickness).moveTo(x, y).lineTo(x2, y2).stroke(color);
  }

  diamond(x: number, y: number, r: number, color = gold) {
    this.doc.polygon([x, y - r], [x + r, y], [x, y + r], [x - r, y]).fill(color);
  }

  lotus(x: number, y: number, r: number, color = gold) {
    const doc = this.doc;
    doc.save().translate(x, y).lineWidth(r / 18);
    for (let i = 0; i < 12; i++) {
      doc.rotate(30).moveTo(0, -r * 0.26)
        .quadraticCurveTo(-r * 0.33, -r * 0.6, 0, -r)
        .quadraticCurveTo(r * 0.33, -r * 0.6, 0, -r * 0.26).stroke(color);
    }
    doc.circle(0, 0, r * 0.16).fill(color).restore();
  }

  sign(index: number, x: number, y: number, size: number) {
    const offset = index - 1;
    this.doc.save().rect(x, y, size, size).clip()
      .image(signs, x - (offset % 4) * size, y - Math.floor(offset / 4) * size, { width: size * 4 })
      .restore();
  }

  page(title: string, cover = false) {
    const doc = this.doc;
    doc.addPage();
    doc.outline.addItem(title);
    const { width: w, height: h } = doc.page;
    doc.rect(0, 0, w, h).fill(paper).lineWidth(0.6).rect(17, 17, w - 34, h - 34).stroke(gold);
    for (const x of [17, w - 17]) for (const y of [17, h - 17]) this.diamond(x, y, 2.6);
    const banner = cover ? 95 : 76;
    doc.save().rect(21, 21, w - 42, banner).clip().rect(21, 21, w - 42, banner).fill(ink);
    const cx = 485, cy = 21 + banner / 2;
    doc.save().translate(cx, cy);
    for (const r of [44, 49, 56, 72, 75, 105, 125]) {
      doc.circle(0, 0, r).lineWidth(0.45).stroke('#887050');
    }
    for (let i = 0; i < 120; i++) {
      doc.rotate(3);
      this.line(0, 49, 0, i % 5 ? 52 : 56, '#c89d5a', 0.52);
      if (i % 10 === 0) {
        doc.moveTo(0, 56).quadraticCurveTo(-30, 90, 0, 122)
          .quadraticCurveTo(30, 90, 0, 56).lineWidth(0.5).stroke('#886f50');
        this.diamond(0, 75, 2.3);
      }
    }
    doc.restore();
    const radius = cover ? 43 : 35;
    doc.image(sun, cx - radius, cy - radius, { width: radius * 2 }).restore();
    this.lotus(49, cover ? 45 : 42, 8.8, '#ffda8d');
    this.label(this.t('Jyotisham', 'ज्योतिषम्', 'జ్యోతిషం', 'ज्योतिषम्'), 65, cover ? 48 : 45, '#ffda8d');
    const english = this.language === 'en';
    this.text(title, left, cover ? (english ? 85 : 82) : 80,
      cover ? (english ? 35 : 29) : (english ? 28 : 23), serif, paper, 355);
    if (cover) this.text(this.t('Vedic birth chart', 'वैदिक जन्मपत्रिका', 'వైదిక జన్మ పత్రిక', 'वैदिकजन्मपत्रिका'),
      left + 1, 103, 10.5, body, '#f4dbab');
    this.line(21, 21 + banner, w - 21, 21 + banner, gold, 1.25);
  }

  finish(name: string) {
    const { count } = this.doc.bufferedPageRange();
    for (let i = 0; i < count; i++) {
      this.doc.switchToPage(i);
      this.line(left, 794, right, 794);
      this.diamond(297.5, 794, 3);
      this.text(this.kundaliTitle, left, 810, 8.8, bold, copper, 70);
      this.text(name, 116, 810, 8.8, body, muted, 338);
      this.text(String(i + 1).padStart(2, '0') + '   /   ' + String(count).padStart(2, '0'),
        right, 810, 9, bold, ink, 70, 'right');
    }
    this.doc.end();
  }
}
