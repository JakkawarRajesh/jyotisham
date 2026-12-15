import request from 'supertest';
import { beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import type { ReportLanguage } from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp } from '../app.js';
import { renderJanmaPatrikaPdf } from '../tier3/pdf.js';
import { PdfLayout } from '../tier3/pdf-layout.js';

// Render real documents for language checks and keep filename edge cases lightweight.
vi.mock('../tier3/pdf.js', () => ({
  renderJanmaPatrikaPdf: vi.fn(async () => Buffer.from('%PDF-1.7')),
}));

describe('Janma Kundali download headers', () => {
  let app: ReturnType<typeof createApiApp>;
  let exampleId: string;

  beforeAll(async () => {
    app = createApiApp({ ephemerisProvider: await SwissEphemerisWasmProvider.getInstance() });
    exampleId = await calculate('Example Kundali', true);
  });

  async function calculate(fullName: string, isExample = false): Promise<string> {
    const chart = await request(app).post('/api/v1/charts/calculate').send({
      birthInput: {
        fullName, isExample, birthDate: '1994-08-19', birthTime: '07:42:00', placeName: 'Hyderabad, Telangana, India',
        latitude: 17.385, longitude: 78.4867, ianaTimezone: 'Asia/Kolkata',
      },
    }).expect(201);
    return chart.body.id;
  }

  async function readDownload(id: string, language?: ReportLanguage) {
    const response = await request(app).get(`/api/v1/charts/${id}/pdf`)
      .query(language ? { language } : {})
      .expect('Content-Language', language ?? 'en')
      .expect(200).expect('Content-Type', /application\/pdf/).expect('Cache-Control', /no-store/);
    expect(renderJanmaPatrikaPdf).toHaveBeenLastCalledWith(
      expect.objectContaining({ id }),
      expect.objectContaining({ chartId: id, language: language ?? 'en', mode: 'deterministic' }),
    );
    const disposition = response.headers['content-disposition'] as string;
    const match = /^attachment; filename="([A-Za-z0-9 ._'-]+)"; filename\*=UTF-8''([A-Za-z0-9._%-]+)$/.exec(disposition);
    expect(match, disposition).not.toBeNull();
    return {
      fallback: match![1], filename: decodeURIComponent(match![2]),
      headers: response.headers, pdf: response.body as Buffer,
    };
  }

  async function download(fullName: string, language?: ReportLanguage) {
    return readDownload(await calculate(fullName), language);
  }

  it.each([
    ['en', 'Janma Kundali - Example Kundali.pdf'],
    ['hi', 'जन्म कुंडली - उदाहरण कुंडली.pdf'],
    ['te', 'జన్మ కుండలి - ఉదాహరణ జాతకం.pdf'],
    ['sa', 'जन्मकुण्डली - उदाहरणकुण्डली.pdf'],
  ] as const)('uses %s for the same example chart, report and attachment', async (language, expected) => {
    const renderer = await vi.importActual<typeof import('../tier3/pdf.js')>('../tier3/pdf.js');
    vi.mocked(renderJanmaPatrikaPdf).mockImplementationOnce(renderer.renderJanmaPatrikaPdf);
    const printed = vi.spyOn(PdfLayout.prototype, 'text');
    onTestFinished(() => printed.mockRestore());
    const { filename, fallback, pdf } = await readDownload(exampleId, language);
    expect(filename).toBe(expected);
    expect(fallback).toBe('Janma Kundali - Example Kundali.pdf');
    expect(pdf.includes(`/Lang (${language})`)).toBe(true);
    const lines = printed.mock.calls.map(([value]) => value);
    const [title, name] = expected.slice(0, -4).split(' - ');
    expect(lines).toContain(title);
    expect(lines).toContain(name);
    if (language !== 'en') {
      expect(pdf.includes(language === 'te' ? 'NotoSansTelugu' : 'NotoSansDevanagari')).toBe(true);
      // Only the built-in example is fully translated. Personal input stays verbatim.
      expect(lines.filter(value => /[A-Za-z]/.test(value))).toEqual([]);
    }
  }, 30_000);

  it('defaults to English only when the language parameter is absent', async () => {
    const { filename } = await readDownload(exampleId);
    expect(filename).toBe('Janma Kundali - Example Kundali.pdf');
  });

  it.each(['language=', 'language=fr', 'language=HI', 'language=%20te', 'language=sa&language=en', 'language[]=en'])(
    'rejects malformed or unsupported requests without rendering (%s)', async query => {
      const count = vi.mocked(renderJanmaPatrikaPdf).mock.calls.length;
      await request(app).get(`/api/v1/charts/${exampleId}/pdf?${query}`)
        .expect(400).expect('Cache-Control', /no-store/);
      expect(renderJanmaPatrikaPdf).toHaveBeenCalledTimes(count);
    },
  );

  it('preserves a literal personal name even if it looks like the example label', async () => {
    const { filename, fallback } = await download('Example Kundali', 'te');
    expect(filename).toBe('జన్మ కుండలి - Example Kundali.pdf');
    expect(fallback).toBe('Janma Kundali - Example Kundali.pdf');
  });

  it.each([
    ["Asha O'Neill", "Asha O'Neill"],
    ['Jose\u0301 Alvarez', 'Jose Alvarez'],
    ['जयंत शर्मा', ''],
    ['జయంత్ శర్మ', ''],
    ['लक्ष्मी Rao', 'Rao'],
  ])('preserves %s as a UTF-8 filename with an ASCII fallback', async (name, asciiName) => {
    const { filename, fallback } = await download(name);
    expect(filename).toBe(`Janma Kundali - ${name.normalize('NFC')}.pdf`);
    expect(fallback).toBe(asciiName ? `Janma Kundali - ${asciiName}.pdf` : 'Janma Kundali.pdf');
  });

  it('removes path separators, header delimiters, control characters and bidi overrides', async () => {
    const { filename, fallback, headers } = await download('../Asha"\\..;\r\nX-Injected: bad/Name\u202e');
    expect(headers['x-injected']).toBeUndefined();
    expect(filename).toBe('Janma Kundali - Asha X-Injected bad Name.pdf');
    expect(fallback).toBe(filename);
  });

  it('uses a descriptive generic title if the name contains only punctuation', async () => {
    const { filename, fallback } = await download('.. / : ? * "');
    expect(filename).toBe('Janma Kundali.pdf');
    expect(fallback).toBe(filename);
  });

  it('shortens long names at a grapheme boundary and keeps the PDF suffix', async () => {
    const { filename } = await download('श्री'.repeat(25));
    expect(Buffer.byteLength(filename)).toBeLessThanOrEqual(255);
    expect(filename).toMatch(/^Janma Kundali - (श्री)+\.pdf$/u);
    const hindi = await download('श्री'.repeat(25), 'hi');
    expect(Buffer.byteLength(hindi.filename)).toBeLessThanOrEqual(255);
    expect(hindi.filename).toMatch(/^जन्म कुंडली - (श्री)+\.pdf$/u);
  });
});
