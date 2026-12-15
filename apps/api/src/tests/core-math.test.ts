import { describe, expect, it } from 'vitest';
import type { CalculationConfig } from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';
import { buildChartSnapshot } from '../tier2/engine.js';
import { getBhavaChalitHouse, getD7Rashi, getD9Rashi, getD10Rashi, getD24Rashi } from '../tier2/vargas.js';
import { computeJanmaPanchanga, getNakshatraPada } from '../tier2/panchanga.js';
import { computeAshtottariDashas, computeVimshottariDashas, resolveActiveDashaChain } from '../tier2/dasha.js';
import { computeAshtakavarga } from '../tier2/strength.js';

const config: CalculationConfig = {
  ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425,
};
const epoch = '2000-01-01T00:00:00.000Z';
const input = normalizeBirthInput({
  id: 'math', fullName: 'Arithmetic test', birthDate: '2000-01-01', birthTime: '00:00:00',
  latitude: 0, longitude: 0, placeName: 'Equator', ianaTimezone: 'UTC',
});

describe('Angular partitions and birth timing', () => {
  it.each([
    { birthTime: '05:59:59', before: true, weekday: 'Wednesday' },
    { birthTime: '06:00:00', before: false, weekday: 'Thursday' },
    { birthTime: '12:00:00', before: false, weekday: 'Thursday' },
  ])('uses the polar fallback sunrise to assign the correct weekday at $birthTime', async ({ birthTime, before, weekday }) => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const polar = normalizeBirthInput({
      id: 'polar-night', fullName: 'Polar night', birthDate: '2000-12-21', birthTime,
      placeName: 'Lofoten', latitude: 68.2342, longitude: 14.5683, ianaTimezone: 'Europe/Oslo',
    });
    const raw = await provider.calculatePositions(polar, config);
    expect(raw.highLatitudeFallbackUsed).toBe(true);
    expect(raw.sunriseIso).toContain('T06:00:00');
    expect(raw.isBeforeSunrise).toBe(before);
    expect(computeJanmaPanchanga(polar, raw).vara.name).toBe(weekday);
  });

  it('assigns all 108 exact pada boundaries to the new pada and corresponding D9 sign', () => {
    // Integer arcminutes avoid using the implementation’s floating-point span.
    for (let i = 0; i < 108; i++) {
      const longitude = i * 200 / 60;
      for (const delta of [-1e-8, 0, 1e-8]) {
        const index = delta < 0 ? (i + 107) % 108 : i;
        const nak = getNakshatraPada(longitude + delta);
        expect(nak.nakshatraIndex).toBe(Math.floor(index / 4) + 1);
        expect(nak.pada).toBe(index % 4 + 1);
        expect(getD9Rashi(longitude + delta)).toBe(index % 12 + 1);
      }
    }
  });

  it.each([
    { n: 7, getSign: getD7Rashi, starts: [1, 8, 3, 10, 5, 12, 7, 2, 9, 4, 11, 6] },
    { n: 10, getSign: getD10Rashi, starts: [1, 10, 3, 12, 5, 2, 7, 4, 9, 6, 11, 8] },
    { n: 24, getSign: getD24Rashi, starts: [5, 4, 5, 4, 5, 4, 5, 4, 5, 4, 5, 4] },
  ])('checks every D$n sign division from both sides', ({ n, getSign, starts }) => {
    const signs = starts.flatMap((start) =>
      Array.from({ length: n }, (_, j) => (start - 1 + j) % 12 + 1));
    signs.forEach((expected, i) => {
      const longitude = i * 30 / n;
      expect(getSign(longitude - 1e-8)).toBe(signs.at(i - 1));
      expect(getSign(longitude)).toBe(expected);
      expect(getSign(longitude + 1e-8)).toBe(expected);
    });
  });

  it('distinguishes equal house starts from Sripati midpoints across 0°', () => {
    const cusps = [350, 20, 50, 80, 110, 140, 170, 200, 230, 260, 290, 320];
    expect(getBhavaChalitHouse(349.99, cusps, 'EQUAL', 12)).toBe(12);
    expect(getBhavaChalitHouse(350, cusps, 'EQUAL', 12)).toBe(1);
    expect(getBhavaChalitHouse(4.99, cusps, 'SRIPATI', 12)).toBe(1);
    expect(getBhavaChalitHouse(5, cusps, 'SRIPATI', 12)).toBe(2);
  });

  it('checks half-tithi transitions, lunar phases, solar day, and yoga at exact boundaries', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const raw = await provider.calculatePositions(input, config);
    function panchanga(moon: number, sun = 0) {
      return computeJanmaPanchanga(input, {
        ...raw, isBeforeSunrise: true,
        planets: raw.planets.map((p) => ({ ...p, longitude: p.planet === 'Moon' ? moon : sun })),
      });
    }
    expect(panchanga(0)).toMatchObject({
      tithi: { number: 1, paksha: 'Shukla' }, karana: { index: 1 }, vara: { name: 'Friday' },
    });
    expect(panchanga(180)).toMatchObject({
      tithi: { number: 16, paksha: 'Krishna' }, karana: { index: 31 },
    });
    expect(panchanga(1, 2)).toMatchObject({ tithi: { number: 30 }, karana: { index: 60 } });
    for (let i = 0; i < 60; i++) {
      const p = panchanga(i * 6);
      expect(p.karana.index).toBe(i + 1);
      expect(p.tithi.number).toBe(Math.floor(i / 2) + 1);
    }
    for (let i = 0; i < 27; i++) expect(panchanga(i * 800 / 60).nityaYoga.index).toBe(i + 1);
  });

  it('checks the 360-day Vimshottari balance and exact transition at the end of the first period', () => {
    // Halfway through Ashwini leaves 3.5 Ketu years, i.e. 1260 days.
    const first = computeVimshottariDashas(20 / 3, epoch, 360)[0];
    expect(first.lord).toBe('Ketu');
    expect(first.durationYears).toBe(3.5);
    const end = Date.parse(epoch) + 1260 * 86400000;
    expect(Date.parse(first.endDate)).toBe(end);
    const lastInstant = resolveActiveDashaChain(20 / 3, epoch, new Date(end - 1).toISOString(), 360);
    expect(lastInstant.activeChain.mahadasha?.lord).toBe('Ketu');
    const next = resolveActiveDashaChain(20 / 3, epoch, new Date(end).toISOString(), 360);
    expect(Object.values(next.activeChain).map((period) => period?.lord)).toEqual(Array(4).fill('Venus'));
  });

  it('starts Ashtottari at the correct balance when the Rahu block wraps through 0°', () => {
    const first = computeAshtottariDashas(25 * 800 / 60, epoch, 360)[0];
    expect(first).toMatchObject({ lord: 'Rahu', durationYears: 12 });
    expect(computeAshtottariDashas(0, epoch, 360)[0]).toMatchObject({ lord: 'Rahu', durationYears: 6 });
  });

  it('keeps the stored Moon longitude precise enough to reproduce birth Dasha boundaries', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const raw = await provider.calculatePositions(input, config);
    const houses = await provider.getHouseCusps(raw.julianDayUt, 0, 0, 'WHOLE_SIGN');
    // Rounding a position just inside Revati to six decimals would produce 360° (Ashwini).
    const planets = raw.planets.map((p) => p.planet === 'Moon' ? { ...p, longitude: 359.9999996 } : p);
    const chart = buildChartSnapshot({ chartId: input.id, input, config, houses, raw: { ...raw, planets } });
    const moon = chart.grahas.find((g) => g.planet === 'Moon')!;
    expect(moon.longitude).toBeLessThan(360);
    expect(moon.degreeInRashi).toBeLessThan(30);
    const lookup = resolveActiveDashaChain(moon.longitude, input.utcIso, input.utcIso, config.dashaYearDays);
    expect(lookup.activeChain.mahadasha?.lord).toBe('Mercury');
    expect(lookup.activeChain.mahadasha?.endDate).toBe(chart.dashas[0].endDate);
  });
});

describe('Strength, signs and yogas', () => {
  it('checks individual BAV totals and sign-wise aggregation, not just the sum of 337', () => {
    const { bav, sav } = computeAshtakavarga({
      Sun: 1, Moon: 2, Mars: 3, Mercury: 4, Jupiter: 5, Venus: 6, Saturn: 7, Lagna: 8,
    });
    const totals = Object.fromEntries(Object.entries(bav).map(([planet, counts]) =>
      [planet, counts.reduce((sum, count) => sum + count, 0)]));
    expect(totals).toEqual({ Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 });
    sav.forEach((total, sign) => {
      expect(total).toBe(Object.values(bav).reduce((sum, row) => sum + row[sign], 0));
    });
  });

  it('gives the Sun 60, 30, and 0 virupas of Uchcha Bala at exaltation, quadrature, and debilitation', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const raw = await provider.calculatePositions(input, config);
    const houses = await provider.getHouseCusps(raw.julianDayUt, 0, 0, 'WHOLE_SIGN');
    for (const [longitude, expected] of [[10, 60], [100, 30], [190, 0]]) {
      const chart = buildChartSnapshot({
        chartId: input.id, input, config, houses,
        raw: {
          ...raw, ascendantLongitude: 0,
          planets: raw.planets.map((p) => p.planet === 'Sun' ? { ...p, longitude } : p),
        },
      });
      // All three are angular houses (60), second decan (0). D1/D9
      // pairs Aries/Cancer, Cancer/Libra and Libra/Capricorn each have one odd sign.
      const { sthanaBala, saptavargajaBala } = chart.shadbala.Sun.components;
      expect(sthanaBala - saptavargajaBala - 60 - 15).toBeCloseTo(expected, 1);
    }
  });

  it('checks angular placement for all five exalted Mahapurusha planets', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const raw = await provider.calculatePositions(input, config);
    const houses = await provider.getHouseCusps(raw.julianDayUt, 0, 0, 'WHOLE_SIGN');
    // Five classical planets in their deep exaltation signs, ascendant varied below.
    const positions = { Mars: 298, Mercury: 165, Jupiter: 95, Venus: 357, Saturn: 200 };
    const planets = raw.planets.map((p) => ({
      ...p, longitude: positions[p.planet as keyof typeof positions] ?? p.longitude,
    }));
    for (const [planet, longitude] of Object.entries(positions)) {
      const check = (ascendantLongitude: number) => buildChartSnapshot({
        chartId: input.id, input, config, houses, raw: { ...raw, ascendantLongitude, planets },
      }).yogas.some((y) => y.category === 'MAHAPURUSHA' && y.involvedPlanets[0] === planet);
      expect(check(longitude), planet).toBe(true);
      expect(check((longitude + 30) % 360), planet).toBe(false);
    }
  });
});
