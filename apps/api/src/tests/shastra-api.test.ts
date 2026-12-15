import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp } from '../app.js';
import { buildChartSnapshot } from '../tier2/engine.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';
import {
  evaluateBudhadityaYoga,
  evaluateHamsaYoga,
  evaluateKujaDosha,
} from '../tier2/yogas.js';
import { generatePhalitaReport } from '../tier3/synthesis.js';

describe('Tier 2 Shastra Rules, Tier 3 Framing & Express REST API', () => {
  it('evaluates Hamsa Yoga, Budhaditya 3-deg combustion guard, and Kuja Dosha cancellations', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const norm = normalizeBirthInput({
      id: 'rule-test',
      fullName: 'Rule Test',
      birthDate: '1994-08-19',
      birthTime: '07:42:00',
      placeName: 'Hyderabad, India',
      latitude: 17.385,
      longitude: 78.4867,
      ianaTimezone: 'Asia/Kolkata',
    });
    const config = {
      ayanamsa: 'LAHIRI' as const,
      nodeType: 'TRUE' as const,
      houseSystem: 'WHOLE_SIGN' as const,
      dashaYearDays: 365.2425,
    };
    const raw = await provider.calculatePositions(norm, config);
    const houses = await provider.getHouseCusps(raw.julianDayUt, norm.latitude, norm.longitude, 'WHOLE_SIGN', 'LAHIRI');
    const base = buildChartSnapshot({
      chartId: 'rule-test',
      input: norm,
      config,
      raw,
      houses,
    });

    // Synthetic Cancer Lagna with Exalted Jupiter in House 1 & Mars in House 7 -> Hamsa present + Kuja Dosha neutralized!
    const syntheticCancer = {
      ...base,
      lagna: { ...base.lagna, rashi: 'Cancer', rashiIndex: 4 },
      grahas: base.grahas.map((g) => {
        if (g.planet === 'Jupiter') {
          return { ...g, rashi: 'Cancer', rashiIndex: 4, house: 1, dignity: 'Exalted' as const, isCombust: false, aspectsCast: [5, 7, 9] };
        }
        if (g.planet === 'Mars') {
          return { ...g, rashi: 'Capricorn', rashiIndex: 10, house: 7, dignity: 'Exalted' as const };
        }
        if (g.planet === 'Sun') {
          return { ...g, longitude: 120.0, house: 2, rashiIndex: 5 };
        }
        if (g.planet === 'Mercury') {
          return { ...g, longitude: 121.5, house: 2, rashiIndex: 5 }; // Within 3 deg -> Budhaditya suppressed
        }
        return g;
      }),
    };

    expect(evaluateHamsaYoga(syntheticCancer)?.isPresent).toBe(true);
    expect(evaluateBudhadityaYoga(syntheticCancer)).toBeNull();

    const kuja = evaluateKujaDosha(syntheticCancer);
    expect(kuja).not.toBeNull();
    expect(kuja?.isPresent).toBe(false);
    expect(kuja?.cancellationNotes?.length).toBeGreaterThanOrEqual(2);
  });

  it('enforces Law 4 non-fatalistic minor framing in English, Telugu, and Hindi', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const norm = normalizeBirthInput({
      id: 'minor-chart',
      fullName: 'Baby Aarohi',
      birthDate: '2025-10-05',
      birthTime: '05:10:00',
      placeName: 'Hyderabad, India',
      latitude: 17.385,
      longitude: 78.4867,
      ianaTimezone: 'Asia/Kolkata',
    });
    const config = {
      ayanamsa: 'LAHIRI' as const,
      nodeType: 'TRUE' as const,
      houseSystem: 'WHOLE_SIGN' as const,
      dashaYearDays: 365.2425,
    };
    const raw = await provider.calculatePositions(norm, config);
    const houses = await provider.getHouseCusps(raw.julianDayUt, norm.latitude, norm.longitude, 'WHOLE_SIGN', 'LAHIRI');
    const snap = buildChartSnapshot({ chartId: 'minor-chart', input: norm, config, raw, houses });

    expect(snap.isMinor).toBe(true);

    for (const lang of ['en', 'te', 'hi'] as const) {
      const report = await generatePhalitaReport(snap, lang, false);
      expect(report.isMinorSafeMode).toBe(true);
      expect(report.sections).toHaveLength(7);
      const serialized = JSON.stringify(report).toLowerCase();
      expect(serialized).not.toContain('balarishta');
      expect(serialized).not.toContain('death');
      expect(serialized).not.toContain('longevity estimate');
    }
  });

  it('serves calculation workflows without public list/get endpoints', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const app = createApiApp({ ephemerisProvider: provider });

    const calcRes = await request(app)
      .post('/api/v1/charts/calculate')
      .send({
        birthInput: {
          id: 'caller-controlled-id',
          fullName: 'Integration Native',
          janmaNama: 'Varun',
          birthDate: '1992-03-25',
          birthTime: '11:30:00',
          placeName: 'Mumbai, India',
          latitude: 19.076,
          longitude: 72.8777,
          ianaTimezone: 'Asia/Kolkata',
        },
        config: {
          ayanamsa: 'LAHIRI',
          nodeType: 'TRUE',
          houseSystem: 'WHOLE_SIGN',
          dashaYearDays: 365.2425,
        },
      });

    expect(calcRes.status).toBe(201);
    const chartId = calcRes.body.id as string;
    expect(chartId).toBeTruthy();
    expect(chartId).not.toBe('caller-controlled-id');
    expect(calcRes.body.grahas).toHaveLength(9);
    expect(calcRes.body.birthInput.janmaNama).toBe('Varun');
    expect(calcRes.body.panchanga.janmaRashi?.sanskritName).toBeTruthy();
    expect(calcRes.body.panchanga.suggestedNames?.length).toBeGreaterThanOrEqual(3);

    expect((await request(app).get('/api/v1/charts')).status).toBe(404);
    expect((await request(app).get(`/api/v1/charts/${chartId}`)).status).toBe(404);

    const dashaRes = await request(app)
      .post(`/api/v1/charts/${chartId}/dasha`)
      .send({ targetDate: '2026-12-03' });
    expect(dashaRes.status).toBe(200);
    expect(dashaRes.body.activeChain.mahadasha).toBeTruthy();
    expect(dashaRes.body.activeChain.sookshmadasha).toBeTruthy();

    const reportRes = await request(app)
      .post(`/api/v1/charts/${chartId}/report`)
      .send({ language: 'te', useGemini: false });
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.sections).toHaveLength(7);
    expect(reportRes.body.language).toBe('te');

    const pdfRes = await request(app).get(`/api/v1/charts/${chartId}/pdf`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(Buffer.from(pdfRes.body).toString('utf8', 0, 5)).toBe('%PDF-');

    const deleteRes = await request(app).delete(`/api/v1/charts/${chartId}`);
    expect(deleteRes.status).toBe(200);
    const afterDelete = await request(app)
      .post(`/api/v1/charts/${chartId}/dasha`)
      .send({ targetDate: '2026-12-03' });
    expect(afterDelete.status).toBe(404);
  });

  it('sets security headers, enforces the CORS allowlist, and rate-limits API requests', async () => {
    const app = createApiApp({ corsOrigin: 'https://app.example', rateLimitMax: 2 });
    const allowed = await request(app)
      .get('/api/v1/not-found')
      .set('Origin', 'https://app.example');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://app.example');
    expect(allowed.headers['x-content-type-options']).toBe('nosniff');
    expect(allowed.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(allowed.headers['x-powered-by']).toBeUndefined();

    const blocked = await request(app)
      .get('/api/v1/not-found')
      .set('Origin', 'https://attacker.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();

    const limited = await request(app).get('/api/v1/not-found');
    expect(limited.status).toBe(429);
  });
});
