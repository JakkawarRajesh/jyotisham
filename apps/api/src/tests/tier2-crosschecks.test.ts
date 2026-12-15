import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { NITYA_YOGA_NAMES, type ChartSnapshot, type RawEphemerisOutput } from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp } from '../app.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';
import { buildChartSnapshot } from '../tier2/engine.js';
import { computeGochara } from '../tier2/gochara.js';
import { computeKundaliMilan } from '../tier2/kundali-milan.js';
import { findBestMuhurtha, scoreMuhurthaSlot } from '../tier2/muhurtha.js';

const config = {
  ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425,
} as const;
let provider: SwissEphemerisWasmProvider;
let raw: RawEphemerisOutput;
let base: ChartSnapshot;

beforeAll(async () => {
  provider = await SwissEphemerisWasmProvider.getInstance();
  const input = normalizeBirthInput({
    id: 'sydney', fullName: 'Sydney fixture', birthDate: '1995-01-10', birthTime: '14:30:00',
    placeName: 'Sydney', latitude: -33.8688, longitude: 151.2093, ianaTimezone: 'Australia/Sydney',
  });
  raw = await provider.calculatePositions(input, config);
  const houses = await provider.getHouseCusps(raw.julianDayUt, input.latitude, input.longitude, 'WHOLE_SIGN', 'LAHIRI');
  base = buildChartSnapshot({ chartId: input.id, input, config, raw, houses });
});

function withMoon(longitude: number): ChartSnapshot {
  return {
    ...base,
    grahas: base.grahas.map((g) => g.planet === 'Moon' ? {
      ...g, longitude, degreeInRashi: longitude % 30,
      rashiIndex: Math.floor(longitude / 30) + 1,
      nakshatraIndex: Math.floor(longitude * 27 / 360) + 1,
    } : g),
  };
}

describe('Kundali Milan', () => {
  // https://www.drikpanchang.com/tutorials/jyotisha/kundali-match/ashta-kuta/vashya-kuta.html
  it('splits Dhanu and Makara at 15 degrees for Vashya', () => {
    const score = (a: number, b: number) =>
      computeKundaliMilan(withMoon(a), withMoon(b)).kootas.find((k) => k.name === 'Vasya Koota')!.score;
    expect(score(254.999, 75)).toBe(2); // early Sagittarius + Gemini
    expect(score(255, 75)).not.toBe(2);
    expect(score(255, 284.999)).toBe(2); // late Sagittarius + early Capricorn
    expect(score(255, 285)).not.toBe(2);
    expect(score(285, 105)).toBe(2); // late Capricorn + Cancer
  });

  it('matches all seven mutual enemy Yoni pairs across all 729 ordered star pairs', () => {
    // Muhurta Chintamani, Vivaha 6.25–26. Each pair lists the two opposing groups of stars.
    const enemies = [
      [[1, 24], [13, 15]], [[2, 27], [23, 25]], [[3, 8], [20, 22]], [[4, 5], [21]],
      [[6, 19], [17, 18]], [[7, 9], [10, 11]], [[12, 26], [14, 16]],
    ];
    const charts = Array.from({ length: 27 }, (_, i) => withMoon((i + 0.5) * 360 / 27));
    for (const [a, first] of charts.entries()) {
      for (const [b, second] of charts.entries()) {
        const match = computeKundaliMilan(first, second);
        const yoni = match.kootas.find((k) => k.name === 'Yoni Koota')!;
        const opposed = enemies.some(([left, right]) =>
          (left.includes(a + 1) && right.includes(b + 1)) || (left.includes(b + 1) && right.includes(a + 1)));
        expect(yoni.score === 0).toBe(opposed);
        expect(match.totalScore).toBe(match.kootas.reduce((sum, k) => sum + k.score, 0));
        expect(match.totalScore).toBeLessThanOrEqual(36);
      }
    }
  });
});

describe('Gochara', () => {
  it('uses actual direct motion of both true nodes in the Sydney ephemeris fixture', () => {
    const transit = computeGochara(base, raw, '1995-01-10');
    for (const name of ['Rahu', 'Ketu']) {
      expect(raw.planets.find((p) => p.planet === name)!.speedLongitude).toBeGreaterThan(0);
      expect(transit.planets.find((p) => p.planet === name)!.isRetrograde).toBe(false);
    }
  });

  it('updates temporary friendship using the transit positions, independent of the natal chart', () => {
    const sunDignity = (venusLongitude: number) => {
      const planets = raw.planets.map((p) => ({
        ...p, longitude: p.planet === 'Sun' ? 45 : p.planet === 'Venus' ? venusLongitude : p.longitude,
      }));
      return computeGochara(base, { ...raw, planets }, '1995-01-10').planets.find((p) => p.planet === 'Sun')!.dignity;
    };
    expect(sunDignity(45)).toBe('Great Enemy'); // Venus, lord of Taurus, is in the same sign
    expect(sunDignity(75)).toBe('Neutral'); // Venus moves into the second sign
  });

  // https://www.siva.sh/phaladeepika/26/6-10 (verse 8)
  it.each([[11, 3, 6], [12, 6, 3]])('uses the correct Vedha for Venus in house %i', (house, block, clear) => {
    const venus = (marsHouse: number) => {
      const planets = raw.planets.map((p) => ({
        ...p, longitude: 15 + 30 * ((p.planet === 'Venus' ? house : p.planet === 'Mars' ? marsHouse : 1) - 1),
      }));
      return computeGochara(withMoon(15), { ...raw, planets }, '1995-01-10')
        .planets.find((p) => p.planet === 'Venus')!.gochara;
    };
    expect(venus(block).vedhaObstructor).toBe('Mars');
    expect(venus(clear).hasVedha).toBe(false);
  });
});

describe('Muhurtha', () => {
  const options = { weekdayPlanet: 'Jupiter', date: '2026-09-03', time: '12:00', activityType: 'general' } as const;

  it('agrees with published New Delhi Bhadra boundaries within three minutes', async () => {
    // https://www.drikpanchang.com/panchang/bhadra-dates-timings.html?date=20%2F09%2F2026&time-format=12hour
    // 3 September 2026, 04:25–15:27 IST. Compare actual ephemeris samples either side.
    for (const [time, expected] of [['04:22', 'Vanija'], ['04:28', 'Vishti'], ['15:24', 'Vishti'], ['15:30', 'Bava']]) {
      const sample = await provider.calculatePositions(normalizeBirthInput({
        id: 'delhi', fullName: 'Delhi fixture', birthDate: options.date, birthTime: `${time}:00`,
        placeName: 'New Delhi', latitude: 28.6139, longitude: 77.209, ianaTimezone: 'Asia/Kolkata',
      }), config);
      const slot = scoreMuhurthaSlot({
        ...options, time, weekdayPlanet: sample.isBeforeSunrise ? 'Mercury' : 'Jupiter',
        sunLon: sample.planets.find((p) => p.planet === 'Sun')!.longitude,
        moonLon: sample.planets.find((p) => p.planet === 'Moon')!.longitude,
      });
      expect(slot.karana.name).toBe(expected);
      if (expected === 'Vishti') {
        expect(slot.karana.quality).toBe('ashubha');
        expect(slot.recommendation).toBe('avoid');
      }
    }
  });

  it('recognizes all nine unfavorable Nitya Yogas and the remaining eighteen as favorable', () => {
    const negative: string[] = [];
    for (let i = 0; i < 27; i++) {
      const slot = scoreMuhurthaSlot({ ...options, sunLon: 0, moonLon: (i + 0.5) * 360 / 27 });
      if (slot.nityaYoga.quality === 'ashubha') negative.push(slot.nityaYoga.name);
    }
    expect(negative).toEqual(['Vishkambha', 'Atiganda', 'Shoola', 'Ganda', 'Vyaghata', 'Vajra', 'Vyatipata', 'Parigha', 'Vaidhriti']);
  });

  it('assigns exact sector boundaries to the new Nakshatra and Yoga, including the wrap to 0°', () => {
    for (let i = 1; i <= 27; i++) {
      const boundary = i * 360 / 27;
      const at = scoreMuhurthaSlot({ ...options, sunLon: 0, moonLon: boundary });
      const before = scoreMuhurthaSlot({ ...options, sunLon: 0, moonLon: boundary - 1e-8 });
      expect(at.nakshatra.index).toBe((i % 27) + 1);
      expect(at.nityaYoga.name).toBe(NITYA_YOGA_NAMES[i % 27]);
      expect(before.nakshatra.index).toBe(i);
      expect(before.nityaYoga.name).toBe(NITYA_YOGA_NAMES[i - 1]);
    }
  });

  it('keeps both fall-back hours distinct and switches Vara at the supplied sunrise', () => {
    const slots = findBestMuhurtha({
      samples: ['05', '06', '11', '12'].map((hour) => ({
        utcIso: `2026-11-01T${hour}:00:00Z`, sunriseIso: '2026-11-01T07:00:00-05:00',
        sunLon: 10, moonLon: 30, fallback: false,
      })),
      ianaTimezone: 'America/New_York', activityType: 'general',
    });
    expect(slots.map((slot) => slot.time).sort()).toEqual(['01:00 UTC-04:00', '01:00 UTC-05:00', '06:00', '07:00']);
    expect(slots.find((s) => s.time === '06:00')!.vara.name).toBe('Saturn');
    expect(slots.find((s) => s.time === '07:00')!.vara.name).toBe('Sun');
  });

  it('discloses the local sunrise fallback for a polar night', async () => {
    const response = await request(createApiApp({ ephemerisProvider: provider })).post('/api/v1/muhurtha/find').send({
      startDate: '2026-12-21', endDate: '2026-12-21', ianaTimezone: 'Europe/Oslo',
      latitude: 69.6492, longitude: 18.9553, activityType: 'general', topN: 24,
    }).expect(200);
    expect(response.body.sunriseFallbackUsed).toBe(true);
    expect(response.body.slots).toHaveLength(24);
  });
});
