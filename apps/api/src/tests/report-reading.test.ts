import { inflateSync } from 'node:zlib';
import {
  EXAMPLE_CHART_NAMES, NAKSHATRAS, localizeSuggestedName, localizeSyllable,
  type ChartSnapshot, type PhalitaReport,
} from '@jyotisham/contracts';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp } from '../app.js';
import { generateDeterministicPhalitaReport } from '../tier3/synthesis.js';
import { renderJanmaPatrikaPdf } from '../tier3/pdf.js';
import { pdfPersonName, pdfPlaceName } from '../tier3/pdf-locale.js';

// Read only PDFKit's page content streams. Embedded font, image and mask data
// also contain compressed streams, but they aren't page drawing commands.
function readPdfPages(pdf: string) {
  const objects = new Map([...pdf.matchAll(/^(\d+) 0 obj\r?\n([\s\S]*?)\r?\nendobj/gm)]
    .map(([, id, body]) => [id, body] as const));
  const pages = [...objects].filter(([, body]) => /\/Type\s+\/Page\b/.test(body));
  return pages.map(([id, page]) => {
    const contentId = /\/Contents\s+(\d+) 0 R/.exec(page)![1];
    const stream = objects.get(contentId)!;
    const start = stream.indexOf('stream\n') + 'stream\n'.length;
    const length = Number(/\/Length\s+(\d+)/.exec(stream)![1]);
    const data = Buffer.from(stream.slice(start, start + length), 'latin1');
    const commands = (stream.includes('/FlateDecode') ? inflateSync(data) : data).toString('latin1');
    const images = [...commands.matchAll(/\/(\w+)\s+Do\b/g)].map(([, label]) => label);
    return { id, commands, images };
  });
}

// The clipping rectangle picks one cell from the 4×3 sheet. Recover that
// cell from the image transform so twelve copies of one sign won't pass.
function signCrops(commands: string) {
  const clipAndDraw = /^([-\d. ]+) re\s+W n\s+q\s+([-\d. ]+) cm\s+\/(\w+) Do\b/gm;
  return [...commands.matchAll(clipAndDraw)].map(([, rect, matrix, image]) => {
    const [x, y, width, height] = rect.split(' ').map(Number);
    const [sheetWidth, , , sheetHeight, tx, ty] = matrix.split(' ').map(Number);
    expect(sheetWidth / width).toBeCloseTo(4);
    expect(-sheetHeight / height).toBeCloseTo(3);
    const column = (x - tx) / width;
    const row = (y - ty - sheetHeight) / height;
    expect(column).toBeCloseTo(Math.round(column));
    expect(row).toBeCloseTo(Math.round(row));
    return { image, sign: Math.round(row) * 4 + Math.round(column) + 1 };
  });
}

describe('Readable chart reports', () => {
  let chart: ChartSnapshot;
  let app: ReturnType<typeof createApiApp>;

  beforeAll(async () => {
    app = createApiApp({ ephemerisProvider: await SwissEphemerisWasmProvider.getInstance() });
    const response = await request(app).post('/api/v1/charts/calculate').send({
      birthInput: {
        fullName: 'Example Kundali',
        birthDate: '1994-08-19',
        birthTime: '04:42:00',
        placeName: 'Hyderabad, India',
        latitude: 17.385,
        longitude: 78.4867,
        ianaTimezone: 'Asia/Kolkata',
      },
    }).expect(201);
    chart = response.body;
  });

  it('localizes Indian addresses and preserves unrecognized places and overseas namesakes', () => {
    const at = (placeName: string, ianaTimezone = 'Asia/Kolkata') => ({
      ...chart, birthInput: { ...chart.birthInput, placeName, ianaTimezone },
    });
    expect(pdfPlaceName(at('Mumbai, Maharashtra, India'), 'hi')).toBe('मुंबई, महाराष्ट्र, भारत');
    expect(pdfPlaceName(at('Guntur, Andhra Pradesh, India'), 'te')).toBe('గుంటూరు, ఆంధ్ర ప్రదేశ్, భారతదేశం');
    expect(pdfPlaceName(at('Varanasi, Uttar Pradesh, India'), 'sa')).toBe('वाराणसी, उत्तरप्रदेशः, भारतम्');
    expect(pdfPlaceName(at('My village, Telangana, India'), 'te')).toBe('My village, తెలంగాణ, భారతదేశం');
    const overseas = 'Hyderabad, Sindh, Pakistan';
    expect(pdfPlaceName(at(overseas, 'Asia/Karachi'), 'te')).toBe(overseas);
  });

  it('translates the newborn preset without changing personal names', () => {
    const birthInput = { ...chart.birthInput, fullName: 'Baby Ananya', isExample: true, exampleKind: 'newborn' as const };
    expect(pdfPersonName({ ...chart, birthInput }, 'te')).toBe('చిన్నారి అనన్య');
    expect(pdfPersonName({ ...chart, birthInput }, 'hi')).toBe('बालिका अनन्या');
    expect(pdfPersonName({ ...chart, birthInput }, 'sa')).toBe('बालिका अनन्या');
    expect(pdfPersonName({ ...chart, birthInput: { ...birthInput, isExample: false } }, 'te')).toBe('Baby Ananya');
  });

  it('explains the sunrise rule and uses calculated signs and syllables', () => {
    const report = generateDeterministicPhalitaReport(chart);
    const text = report.sections.flatMap((s) => s.paragraphs.map((p) => p.text)).join(' ');
    expect(chart.panchanga.vara.adjustedForSunrise).toBe(true);
    expect(text).toContain('previous weekday');
    expect(text).toContain(chart.panchanga.vara.name);
    expect(text).toContain(chart.panchanga.birthPadaSyllable);
    expect(text).toContain(chart.panchanga.nakshatra.name);
    expect(text).toContain(chart.lagna.rashi);
    expect(text).not.toMatch(/undefined|\bJSON\b|vibrational resonance/i);
  });

  it.each(['en', 'hi', 'te', 'sa'] as const)('retains citations and age-appropriate guidance in %s', (language) => {
    const report = generateDeterministicPhalitaReport({ ...chart, isMinor: true }, language);
    expect(report.sections).toHaveLength(7);
    for (const section of report.sections) {
      for (const paragraph of section.paragraphs) {
        expect(paragraph.citations.length).toBeGreaterThan(0);
        expect(paragraph.citations.every((c) => c.classicalSource && c.jsonPath)).toBe(true);
      }
    }
    expect(JSON.stringify(report)).not.toMatch(/dosha-kuja|kuja dosha|undefined|\bJSON\b/i);
  });

  it('returns all seven Sanskrit sections with localized terms and the original chart references', async () => {
    const response = await request(app).post(`/api/v1/charts/${chart.id}/report`)
      .send({ language: 'sa' }).expect(200);
    const report: PhalitaReport = response.body;
    expect(report.language).toBe('sa');
    expect(report.disclaimer).toContain('वैदिकज्योतिषस्य');
    expect(report.sections).toHaveLength(7);
    expect(report.sections[0].paragraphs[0].text).toContain('सूर्योदयात् पूर्वम्');
    expect(report.sections[6].paragraphs[0].text).toContain('अन्तर्दशा');
    const original = generateDeterministicPhalitaReport(chart);
    for (const [index, section] of report.sections.entries()) {
      expect(section.key).toBe(original.sections[index].key);
      expect(section.title).toMatch(/[\u0900-\u097f]/u);
      for (const [p, paragraph] of section.paragraphs.entries()) {
        expect(paragraph.text.replace(chart.birthInput.fullName, '')).not.toMatch(/[a-z]/i);
        expect(paragraph.citations.map((c) => c.jsonPath))
          .toEqual(original.sections[index].paragraphs[p].citations.map((c) => c.jsonPath));
        for (const citation of paragraph.citations) expect(citation.label).toMatch(/[\u0900-\u097f]/u);
      }
    }
  });

  it.each(['hi', 'te', 'sa'] as const)('keeps all seven example readings and citation labels in %s', (language) => {
    for (const isMinor of [false, true]) {
      const sample = { ...chart, isMinor, birthInput: { ...chart.birthInput, isExample: true } };
      const report = generateDeterministicPhalitaReport(sample, language);
      const script = language === 'te' ? /[\u0c00-\u0c7f]/u : /[\u0900-\u097f]/u;
      const foreign = language === 'te' ? /[A-Za-z\u0900-\u097f]/u : /[A-Za-z\u0c00-\u0c7f]/u;
      expect(report.sections).toHaveLength(7);
      const visible = [report.disclaimer];
      for (const section of report.sections) {
        visible.push(section.title);
        for (const para of section.paragraphs) visible.push(para.text, ...para.citations.map((c) => c.label));
      }
      for (const line of visible) {
        expect(line).toMatch(script);
        expect(line).not.toMatch(foreign);
      }
      const names = report.sections[0].paragraphs.map((p) => p.text).join(' ');
      expect(names).toContain(EXAMPLE_CHART_NAMES[language]);
      expect(names).toContain(localizeSyllable(sample.panchanga.birthPadaSyllable, language));
      for (const suggestion of sample.panchanga.suggestedNames ?? []) {
        expect(names).toContain(localizeSuggestedName(suggestion, language));
      }
    }
  });

  it.each(['hi', 'te', 'sa'] as const)('keeps user-entered names unchanged in %s even when they match built-in examples', (language) => {
    const input = { ...chart.birthInput, fullName: EXAMPLE_CHART_NAMES.en, janmaNama: 'Jayant' };
    const report = generateDeterministicPhalitaReport({ ...chart, birthInput: input }, language);
    const names = report.sections[0].paragraphs[2].text;
    expect(names).toContain(input.fullName);
    expect(names).toContain(input.janmaNama);
  });

  it('covers every Sanskrit naming syllable and handles an unavailable Dasha period', () => {
    for (const star of NAKSHATRAS) {
      for (const [i, syllable] of star.padas.entries()) {
        const report = generateDeterministicPhalitaReport({
          ...chart, dashas: [], isMinor: true,
          panchanga: {
            ...chart.panchanga, birthPadaSyllable: syllable,
            nakshatra: { ...chart.panchanga.nakshatra, index: star.index, name: star.name, pada: i + 1 },
          },
        }, 'sa');
        expect(report.sections[0].paragraphs[1].text).not.toMatch(/[a-z]/i);
        expect(report.sections[6].paragraphs[0].text).toContain('नोपलभ्येते');
        expect(report.sections[5].paragraphs[0].text).not.toContain('कुजदोष');
      }
    }
  });

  it('draws all twelve D1 signs and bookmarks each page of a typical three-page reading', async () => {
    const buffer = await renderJanmaPatrikaPdf(chart, generateDeterministicPhalitaReport(chart));
    const pdf = buffer.toString('latin1');
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    const pages = readPdfPages(pdf);
    expect(pages).toHaveLength(3);
    expect(pdf).toMatch(/\/Outlines\s+\d+ 0 R/);
    const bookmarks = new Set([...pdf.matchAll(/\/Dest\s*\[(\d+) 0 R/g)].map(([, id]) => id));
    for (const page of pages) expect(bookmarks.has(page.id)).toBe(true);

    // Two summary icons precede the D1 cells on the first page.
    const crops = signCrops(pages[0].commands);
    expect(crops).toHaveLength(14);
    expect(crops.map(({ sign }) => sign)).toEqual([
      chart.lagna.rashiIndex, chart.panchanga.janmaRashi!.index,
      12, 1, 2, 3, 11, 4, 10, 5, 9, 8, 7, 6,
    ]);
    const divisionalSigns = (['D9', 'D10', 'D24', 'D7'] as const).map(key =>
      Number(Object.entries(chart.vargas[key]).find(([, planets]) => planets.includes('Lagna'))![0]));
    expect(signCrops(pages[1].commands).map(crop => crop.sign)).toEqual(divisionalSigns);
    const sprite = crops[0].image;
    expect(crops.every((crop) => crop.image === sprite)).toBe(true);
    const banner = pages[0].images.find((image) => image !== sprite);
    expect(banner).toBeDefined();
    for (const page of pages) expect(page.images).toContain(banner);
    expect(new Set(pages.flatMap((page) => page.images))).toEqual(new Set([banner, sprite]));
  });

  it('continues an extended reading onto additional pages without dropping the last paragraph', async () => {
    const report = generateDeterministicPhalitaReport(chart);
    const last = report.sections.at(-1)!;
    const paragraph = last.paragraphs[0];
    // Only the final paragraph needs Telugu, so a missing tail cannot silently pass.
    last.paragraphs = [
      ...Array.from({ length: 24 }, () => paragraph),
      { ...paragraph, text: 'శుభం' },
    ];
    const pdf = (await renderJanmaPatrikaPdf(chart, report)).toString('latin1');
    expect(readPdfPages(pdf).length).toBeGreaterThan(3);
    expect(pdf).toContain('NotoSansTelugu');
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('embeds fonts for Telugu and Devanagari names in an English PDF', async () => {
    const mixed = {
      ...chart,
      birthInput: {
        ...chart.birthInput,
        fullName: 'జక్కా రాజేష్ శ్రీనివాస',
        janmaNama: 'श्री राजेश',
        placeName: 'హైదరాబాద్, तेलंगाना, India',
      },
    };
    const report = generateDeterministicPhalitaReport(mixed);
    const pdf = (await renderJanmaPatrikaPdf(mixed, report)).toString('latin1');
    expect(pdf).toContain('NotoSansTelugu');
    expect(pdf).toContain('NotoSansDevanagari');
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
  });
});
