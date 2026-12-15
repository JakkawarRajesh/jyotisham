import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { NAKSHATRA_SPAN_DEG, type ChartSnapshot, type PlanetName, type RawEphemerisOutput } from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp } from '../app.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';
import { computeAshtottariDashas, isAshtottariApplicable } from '../tier2/dasha.js';
import { buildChartSnapshot } from '../tier2/engine.js';
import { computeGochara } from '../tier2/gochara.js';
import { computeKundaliMilan } from '../tier2/kundali-milan.js';
import { findBestMuhurtha, scoreMuhurthaSlot } from '../tier2/muhurtha.js';
import { computeAshtakavarga } from '../tier2/strength.js';

describe('Newly Introduced Tier 2 Engines & Endpoints', () => {
  it('computes continuous 108-year Ashtottari Dasha cycles across multi-nakshatra spans', () => {
    expect(isAshtottariApplicable(1, 6)).toBe(true);
    expect(isAshtottariApplicable(1, 8)).toBe(true);
    expect(isAshtottariApplicable(1, 12)).toBe(true);
    expect(isAshtottariApplicable(1, 5)).toBe(false);

    // Start of Ardra (Nak 6): Sun starts with full 6.0 years
    const ardraStartLon = 5 * NAKSHATRA_SPAN_DEG + 0.001;
    const d1 = computeAshtottariDashas(ardraStartLon, '2000-01-01T00:00:00Z');
    expect(d1).toHaveLength(8);
    expect(d1[0].lord).toBe('Sun');
    expect(d1[0].durationYears).toBeCloseTo(6, 2);
    expect(d1.some((d) => d.lord === 'Ketu')).toBe(false);
    const total1 = d1.reduce((s, x) => s + x.durationYears, 0);
    expect(total1).toBeCloseTo(108, 2);

    // Start of Punarvasu (Nak 7, 2nd of 4 Sun nakshatras): Sun remaining = 4.5 years
    const punarvasuStartLon = 6 * NAKSHATRA_SPAN_DEG + 0.001;
    const d2 = computeAshtottariDashas(punarvasuStartLon, '2000-01-01T00:00:00Z');
    expect(d2[0].lord).toBe('Sun');
    expect(d2[0].durationYears).toBeCloseTo(4.5, 2);
    expect(d2[1].lord).toBe('Moon');

    // Rahu wrap-around across 360° -> 0° (Start of Bharani = 3/4 through Rahu's 4-nakshatra span)
    const bharaniStartLon = 1 * NAKSHATRA_SPAN_DEG + 0.001;
    const d3 = computeAshtottariDashas(bharaniStartLon, '2000-01-01T00:00:00Z');
    expect(d3[0].lord).toBe('Rahu');
    expect(d3[0].durationYears).toBeCloseTo(3.0, 2);
  });

  it('computes Shadbala varga sub-scores, normalized Vimshopaka (0..20), and BPHS Ashtakavarga Sodhanas', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const norm = normalizeBirthInput({
      id: 'sodhana-test',
      fullName: 'Sodhana Native',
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
    const snap = buildChartSnapshot({ chartId: 'sodhana-test', input: norm, config, raw, houses });

    for (const metric of Object.values(snap.shadbala)) {
      expect(metric.components.saptavargajaBala).toBeGreaterThan(0);
      expect(metric.components.shadVargaBala).toBeGreaterThan(0);
      expect(metric.components.saptavargajaBala).toBeGreaterThan(metric.components.shadVargaBala);
      expect(metric.vimshopakaBala).toBeGreaterThan(0);
      expect(metric.vimshopakaBala).toBeLessThanOrEqual(20);
    }

    // Trikona Sodhana invariant: every trine in bavSodhita has at least one 0
    const trines = [
      [0, 4, 8],
      [1, 5, 9],
      [2, 6, 10],
      [3, 7, 11],
    ];
    for (const row of Object.values(snap.ashtakavarga.bavSodhita)) {
      for (const t of trines) {
        expect(Math.min(...t.map((i) => row[i]))).toBe(0);
      }
    }

    // Direct Ekadhipatya Sodhana check (both empty equal vs one occupied)
    const ak = computeAshtakavarga({
      Sun: 1, Moon: 2, Mars: 3, Mercury: 4, Jupiter: 5, Venus: 6, Saturn: 7, Lagna: 1,
    });
    const savAfterTrikonaSum = Object.values(ak.bavSodhita).reduce(
      (sum, row) => sum + row.reduce((a, b) => a + b, 0),
      0,
    );
    const savSodhitaSum = ak.savSodhita.reduce((a, b) => a + b, 0);
    expect(savSodhitaSum).toBeLessThanOrEqual(savAfterTrikonaSum);
    expect(ak.savSodhita.every((v) => v >= 0)).toBe(true);
  });

  it('evaluates Gochara with corrected Sun Vedha (3<->9, 6<->12), exemptions, and Parashara natalAspects', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const norm = normalizeBirthInput({
      id: 'gochara-base',
      fullName: 'Gochara Native',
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
    const snap = buildChartSnapshot({ chartId: 'gochara-base', input: norm, config, raw, houses });

    const moonRashiIdx = snap.grahas.find((g) => g.planet === 'Moon')!.rashiIndex; // Capricorn (10)
    const signCenterLon = (rashiIdx: number) => ((rashiIdx - 1) % 12) * 30 + 15;
    const rashiFromMoon = (h: number) => ((moonRashiIdx - 1 + (h - 1)) % 12) + 1;

    const makePlanet = (planet: PlanetName, houseFromMoon: number) => ({
      planet,
      longitude: signCenterLon(rashiFromMoon(houseFromMoon)),
      latitude: 0,
      distanceAu: 1,
      speedLongitude: planet === 'Rahu' || planet === 'Ketu' ? -0.05 : 0.5,
      speedLatitude: 0,
    });

    // Sun in 3rd from Moon, Mars in 9th (causes Vedha to Sun in 3rd), Saturn in 12th (does not obstruct Sun in 3rd; also exempt)
    const syntheticTransit: RawEphemerisOutput = {
      ...raw,
      planets: [
        makePlanet('Sun', 3),
        makePlanet('Moon', 1),
        makePlanet('Mars', 9),
        makePlanet('Mercury', 2),
        makePlanet('Jupiter', 5),
        makePlanet('Venus', 4),
        makePlanet('Saturn', 12),
        makePlanet('Rahu', 6),
        makePlanet('Ketu', 12),
      ],
    };

    const gRes = computeGochara(snap, syntheticTransit, '2026-12-10');
    const sunTr = gRes.planets.find((p) => p.planet === 'Sun')!;
    expect(sunTr.gochara.isAuspicious).toBe(true);
    expect(sunTr.gochara.hasVedha).toBe(true);
    expect(sunTr.gochara.vedhaObstructor).toBe('Mars');
    expect(sunTr.gochara.quality).toBe('madhya');

    // Sun-Saturn exemption: if only Saturn is in 9th, Sun in 3rd has NO Vedha
    const exemptTransit: RawEphemerisOutput = {
      ...syntheticTransit,
      planets: syntheticTransit.planets.map((p) =>
        p.planet === 'Mars'
          ? makePlanet('Mars', 1)
          : p.planet === 'Saturn'
            ? makePlanet('Saturn', 9)
            : p,
      ),
    };
    const gExempt = computeGochara(snap, exemptTransit, '2026-12-10');
    const sunExempt = gExempt.planets.find((p) => p.planet === 'Sun')!;
    expect(sunExempt.gochara.hasVedha).toBe(false);
    expect(sunExempt.gochara.quality).toBe('shubha');

    // natalAspects should only list unique Lagna houses actually aspected and occupied by natal planets
    for (const trP of gRes.planets) {
      expect(new Set(trP.natalAspects).size).toBe(trP.natalAspects.length);
      for (const h of trP.natalAspects) {
        expect(snap.grahas.some((g) => g.house === h)).toBe(true);
      }
    }
  });

  it('evaluates Kundali Milan Ashta Koota (Vasya Vanachara, Yoni Shravana/P.Bhadrapada, Graha Maitri)', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const norm = normalizeBirthInput({
      id: 'milan-base',
      fullName: 'Chart Base',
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
    const base = buildChartSnapshot({ chartId: 'milan-base', input: norm, config, raw, houses });

    const withMoonAndMars = (
      id: string,
      name: string,
      moonRashiIdx: number,
      moonNakIdx: number,
      marsHouse: number,
    ): ChartSnapshot => ({
      ...base,
      id,
      birthInput: { ...base.birthInput, id, fullName: name },
      grahas: base.grahas.map((g) => {
        if (g.planet === 'Moon') return { ...g, rashiIndex: moonRashiIdx, nakshatraIndex: moonNakIdx };
        if (g.planet === 'Mars') return { ...g, house: marsHouse };
        return g;
      }),
    });

    // Leo (5, Vanachara) vs Gemini (3, Manava): Manava controls Vanachara -> Vasya = 1
    // Shravana (22, Vanara) vs Purva Ashadha (20, Vanara) -> Yoni = 4 (Same Yoni)
    // Sun (Leo) vs Mercury (Gemini): Sun->Mercury=NEUTRAL, Mercury->Sun=FRIEND -> Graha Maitri = 4
    // Both have Mars in house 7 -> Mangal Dosha mutually cancelled
    const c1 = withMoonAndMars('c1', 'Person A', 3, 20, 7);
    const c2 = withMoonAndMars('c2', 'Person B', 5, 22, 7);
    const milan = computeKundaliMilan(c1, c2);

    const vasya = milan.kootas.find((k) => k.name === 'Vasya Koota')!;
    const yoni = milan.kootas.find((k) => k.name === 'Yoni Koota')!;
    const maitri = milan.kootas.find((k) => k.name === 'Graha Maitri Koota')!;

    expect(vasya.score).toBe(1);
    expect(yoni.score).toBe(4);
    expect(maitri.score).toBe(4);
    expect(milan.mangalDosha).toEqual({ chart1: true, chart2: true, isCancelled: true });

    // Friend + Enemy (Leo=Sun vs Taurus=Venus: Sun->Venus=ENEMY, Venus->Sun=ENEMY -> 0; Leo vs Capricorn=Saturn -> ENEMY/ENEMY -> 0; Aries=Mars vs Gemini=Mercury -> Mars->Mercury=ENEMY, Mercury->Mars=NEUTRAL -> 0.5)
    const cAries = withMoonAndMars('cA', 'A', 1, 1, 3);
    const cGemini = withMoonAndMars('cG', 'B', 3, 6, 3);
    const milan2 = computeKundaliMilan(cAries, cGemini);
    expect(milan2.kootas.find((k) => k.name === 'Graha Maitri Koota')!.score).toBe(0.5);
  });

  it('scores Muhurtha slots accurately including fixed Karanas and local timezone Vara', async () => {
    // Amavasya end (355° moon-sun diff -> tithi 30, karana 60 = Naga)
    const amavasyaSlot = scoreMuhurthaSlot({
      sunLon: 0,
      moonLon: 355,
      weekdayPlanet: 'Saturn',
      activityType: 'general',
      date: '2026-12-10',
      time: '10:00',
    });
    expect(amavasyaSlot.tithi.number).toBe(30);
    expect(amavasyaSlot.tithi.quality).toBe('ashubha');
    expect(amavasyaSlot.karana.name).toBe('Naga');
    expect(amavasyaSlot.karana.quality).toBe('ashubha');

    const provider = await SwissEphemerisWasmProvider.getInstance();
    const samples = await provider.calculateLuminaries({
      startDate: '2026-12-10', endDate: '2026-12-11',
      latitude: 17.385, longitude: 78.4867, ianaTimezone: 'Asia/Kolkata',
    });
    const slots = findBestMuhurtha({ samples, ianaTimezone: 'Asia/Kolkata', activityType: 'general', topN: 48 });
    expect(slots).toHaveLength(48);
    const friPreSunrise = slots.find((s) => s.date === '2026-12-11' && s.time === '05:00')!;
    const friPostSunrise = slots.find((s) => s.date === '2026-12-11' && s.time === '07:00')!;
    expect(friPreSunrise.vara.name).toBe('Jupiter');
    expect(slots.find((s) => s.date === '2026-12-11' && s.time === '06:00')!.vara.name).toBe('Jupiter');
    expect(friPostSunrise.vara.name).toBe('Venus');
  });

  it('serves /gochara, /milan, and /muhurtha/find REST endpoints and validates bounds', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const app = createApiApp({ ephemerisProvider: provider });

    const createChart = async (fullName: string, birthDate: string) => {
      const res = await request(app)
        .post('/api/v1/charts/calculate')
        .send({
          birthInput: {
            fullName,
            birthDate,
            birthTime: '08:30:00',
            placeName: 'Hyderabad, India',
            latitude: 17.385,
            longitude: 78.4867,
            ianaTimezone: 'Asia/Kolkata',
          },
          config: {
            ayanamsa: 'LAHIRI',
            nodeType: 'TRUE',
            houseSystem: 'WHOLE_SIGN',
            dashaYearDays: 365.2425,
          },
        });
      expect(res.status).toBe(201);
      return res.body as ChartSnapshot;
    };

    const c1 = await createChart('Native One', '1994-08-19');
    const c2 = await createChart('Native Two', '1996-04-12');

    const gocharaRes = await request(app).get(`/api/v1/charts/${c1.id}/gochara?date=2026-12-10`);
    expect(gocharaRes.status).toBe(200);
    expect(gocharaRes.body.planets).toHaveLength(9);

    const milanRes = await request(app)
      .post('/api/v1/milan')
      .send({ chart1Id: c1.id, chart2Id: c2.id });
    expect(milanRes.status).toBe(200);
    expect(milanRes.body.kootas).toHaveLength(8);
    expect(milanRes.body.maxScore).toBe(36);

    const muhurthaRes = await request(app)
      .post('/api/v1/muhurtha/find')
      .send({
        startDate: '2026-12-10',
        endDate: '2026-12-12',
        activityType: 'vivaha',
        placeName: 'Hyderabad, India',
        latitude: 17.385,
        longitude: 78.4867,
        ianaTimezone: 'Asia/Kolkata',
        topN: 5,
      });
    expect(muhurthaRes.status).toBe(200);
    expect(muhurthaRes.body.slots).toHaveLength(5);
    expect(muhurthaRes.body.sunriseFallbackUsed).toBe(false);

    const badRangeRes = await request(app)
      .post('/api/v1/muhurtha/find')
      .send({
        startDate: '2026-12-12',
        endDate: '2026-12-10',
        activityType: 'vivaha',
        placeName: 'Hyderabad, India',
        latitude: 17.385,
        longitude: 78.4867,
        ianaTimezone: 'Asia/Kolkata',
      });
    expect(badRangeRes.status).toBe(400);
  });
});
