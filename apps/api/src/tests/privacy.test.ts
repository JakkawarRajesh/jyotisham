import type { ChartSnapshot } from '@jyotisham/contracts';
import request from 'supertest';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp, TransientChartRepository } from '../app.js';
import { generatePhalitaReport } from '../tier3/synthesis.js';

const createInteraction = vi.hoisted(() => vi.fn());
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    interactions = { create: createInteraction };
  },
}));

describe('Personal chart data', () => {
  const repository = new TransientChartRepository();
  let app: ReturnType<typeof createApiApp>;
  let chart: ChartSnapshot;
  const birthInput = {
    fullName: 'Private Calling Name',
    janmaNama: 'Private Janma Name',
    birthDate: '2025-02-12',
    birthTime: '07:42:00',
    placeName: 'Hyderabad, India',
    latitude: 17.385,
    longitude: 78.4867,
    ianaTimezone: 'Asia/Kolkata',
  };

  beforeAll(async () => {
    app = createApiApp({ repository, ephemerisProvider: await SwissEphemerisWasmProvider.getInstance() });
    const response = await request(app).post('/api/v1/charts/calculate')
      .send({ birthInput }).expect(201).expect('Cache-Control', /no-store/);
    chart = response.body;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    createInteraction.mockReset();
  });

  it('prevents caching of PDFs, JSON and streamed reports', async () => {
    const base = `/api/v1/charts/${chart.id}`;
    await request(app).get(`${base}/pdf`).expect(200).expect('Cache-Control', /no-store/);
    for (const suffix of ['', '?stream=true']) {
      await request(app).post(`${base}/report${suffix}`).send({}).expect(200).expect('Cache-Control', /no-store/);
    }
  });

  it('keeps malformed bodies and internal errors out of logs and responses', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const malformed = await request(app).post('/api/v1/charts/calculate')
      .type('json').send(`{"birthInput":${JSON.stringify(birthInput)}`).expect(400).expect('Cache-Control', /no-store/);
    expect(malformed.text).not.toContain(birthInput.fullName);
    expect(log).not.toHaveBeenCalled();

    vi.spyOn(repository, 'getChartById').mockRejectedValueOnce(new Error(birthInput.fullName));
    const failure = await request(app).get(`/api/v1/charts/${chart.id}/pdf`).expect(500);
    expect(failure.text).not.toContain(birthInput.fullName);
    expect(log).toHaveBeenCalledWith('[Jyotisham Express API] Internal request error', 'GET', '/api/v1/charts/:chartId/pdf');
  });

  it('does not submit a standard report to Gemini even if configured', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-only');
    const report = await generatePhalitaReport(chart);
    expect(report.mode).toBe('deterministic');
    expect(createInteraction).not.toHaveBeenCalled();
  });

  it.each(['en', 'te', 'hi'] as const)('keeps names, identifiers and dates out of Gemini requests in %s', async (language) => {
    vi.stubEnv('GEMINI_API_KEY', 'test-only');
    createInteraction.mockResolvedValueOnce({
      output_text: JSON.stringify({ sections: [
        { key: 'panchanga_namakarana', narrative: 'Incorrect replacement' },
        { key: 'life_timeline', narrative: 'Incorrect replacement' },
        { key: 'temperament_lagna', narrative: 'Test enhancement' },
      ] }),
    });
    const report = await generatePhalitaReport(chart, language, true);
    expect(report.mode).toBe('gemini-grounded');
    expect(createInteraction).toHaveBeenCalledOnce();
    const payload = createInteraction.mock.calls[0][0];
    expect(payload.store).toBe(false);
    expect(JSON.parse(payload.input).isMinor).toBe(true);
    for (const value of [chart.id, birthInput.fullName, birthInput.janmaNama, birthInput.birthTime,
      birthInput.placeName, birthInput.ianaTimezone]) {
      expect(payload.input).not.toContain(value);
    }
    expect(payload.input).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    const rendered = JSON.stringify(report.sections);
    expect(rendered).toContain(birthInput.fullName);
    expect(rendered).toContain(birthInput.janmaNama);
    expect(rendered).toContain('Test enhancement');
    expect(rendered).not.toContain('Incorrect replacement');
  });
});
