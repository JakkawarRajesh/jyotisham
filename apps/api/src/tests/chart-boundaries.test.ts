import type { ChartSnapshot } from '@jyotisham/contracts';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp, TransientChartRepository } from '../app.js';
import { generatePhalitaReport } from '../tier3/synthesis.js';

const location = {
  placeName: 'Hyderabad, India',
  latitude: 17.385,
  longitude: 78.4867,
  ianaTimezone: 'Asia/Kolkata',
};

describe('Chart dates and transient storage', () => {
  let app: ReturnType<typeof createApiApp>;
  let chart: ChartSnapshot;

  beforeAll(async () => {
    app = createApiApp({ ephemerisProvider: await SwissEphemerisWasmProvider.getInstance() });
    const response = await request(app).post('/api/v1/charts/calculate').send({
      birthInput: {
        ...location,
        fullName: 'Date Test',
        birthDate: '2000-02-29',
        birthTime: '09:00:00',
      },
    }).expect(201);
    chart = response.body;
  });

  it('rejects a skipped local time instead of advancing the recorded time by an hour', async () => {
    const response = await request(app).post('/api/v1/charts/calculate').send({
      birthInput: {
        fullName: 'Skipped Hour', birthDate: '2026-03-08', birthTime: '02:30:00',
        placeName: 'New York', latitude: 40.71, longitude: -74, ianaTimezone: 'America/New_York',
      },
    }).expect(400);
    expect(response.body.error).toMatch(/skipped/);
  });

  it('resolves Dasha dates at chart-local noon and the birth date at the birth instant', async () => {
    const chartRes = await request(app).post('/api/v1/charts/calculate').send({
      birthInput: { ...location, fullName: 'Late Birth', birthDate: '2000-02-29', birthTime: '23:35:00' },
    }).expect(201);
    const path = `/api/v1/charts/${chartRes.body.id}/dasha`;
    const first = await request(app).post(path).send({ targetDate: '2000-02-29' }).expect(200);
    expect(first.body.targetInstant).toBe('2000-02-29T18:05:00.000Z');
    expect(first.body.activeChain.mahadasha.startDate).toBe(first.body.targetInstant);
    const later = await request(app).post(path).send({ targetDate: '2026-10-21' }).expect(200);
    expect(later.body.targetDate).toBe('2026-10-21');
    expect(later.body.targetInstant).toBe('2026-10-21T06:30:00.000Z');
  });

  it('rejects impossible calendar dates for both transit and Dasha queries', async () => {
    const base = `/api/v1/charts/${chart.id}`;
    await request(app).get(`${base}/gochara?date=2026-02-29`).expect(400);
    await request(app).post(`${base}/dasha`).send({ targetDate: '2026-02-29' }).expect(400);
  });

  it.each(['1999-12-31', '2200-01-01'])('returns no active periods outside the timeline on %s', async (targetDate) => {
    const response = await request(app).post(`/api/v1/charts/${chart.id}/dasha`).send({ targetDate }).expect(200);
    expect(response.body.activeChain).toEqual({
      mahadasha: null, antardasha: null, pratyantardasha: null, sookshmadasha: null,
    });
    expect(response.body.expandedMahadasha).toBeNull();
  });

  it.each([
    { startDate: '2026-02-30' },
    { endDate: '2026-02-29' },
    { latitude: -91 },
    { longitude: '78.4867' },
    { ianaTimezone: 'Invalid/Zone' },
    { topN: -1 },
  ])('rejects invalid Muhurtha parameters %j', async (invalid) => {
    await request(app).post('/api/v1/muhurtha/find').send({
      ...location,
      startDate: '2026-02-27',
      endDate: '2026-03-04',
      activityType: 'general',
      ...invalid,
    }).expect(400);
  });

  it('does not describe a future birth period as active in the report', async () => {
    const future = { ...chart.dashas[0], startDate: '2999-01-01T00:00:00Z', endDate: '3000-01-01T00:00:00Z' };
    const report = await generatePhalitaReport({ ...chart, dashas: [future] }, 'en', false);
    const timeline = report.sections.find(section => section.key === 'life_timeline');
    expect(timeline?.paragraphs[0].text).toContain('no matching Mahadasha');
  });

  it('evicts associated reports and ignores late reports for evicted charts', async () => {
    const repository = new TransientChartRepository();
    const report = await generatePhalitaReport(chart, 'en', false);
    const readReport = () => repository.getReport(chart.id, report.language, report.mode);
    await repository.saveChart(chart);
    await repository.saveReport(report);
    expect(await readReport()).toBe(report);

    for (let i = 1; i <= 100; i++) {
      const createdAt = new Date(Date.parse(chart.createdAt) + i).toISOString();
      await repository.saveChart({ ...chart, id: `chart_${i}`, createdAt });
    }
    expect(await repository.getChartById(chart.id)).toBeNull();
    expect(await readReport()).toBeNull();
    await repository.saveReport(report);
    expect(await readReport()).toBeNull();
  });
});
