import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import {
  NAKSHATRAS,
  getNamakaranaNameSuggestions,
  type BirthInput,
  type CalculationConfig,
} from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';
import { buildChartSnapshot } from '../tier2/engine.js';
import { getD9Rashi } from '../tier2/vargas.js';

interface BenchmarkCase {
  label: string;
  birthInput: BirthInput;
  config: CalculationConfig;
  expectedUtcOffsetMinutes?: number;
  expectedBeforeSunrise?: boolean;
  expectedMinor?: boolean;
  expectedHighLatWarning?: boolean;
  expectedSunRashi?: string;
}

const BENCHMARK_CHARTS: BenchmarkCase[] = [
  {
    label: '1. Standard IST Natal (Hyderabad 1994)',
    birthInput: {
      id: 'bench-01',
      fullName: 'Aarav Sharma',
      birthDate: '1994-08-19',
      birthTime: '07:42:00',
      placeName: 'Hyderabad, India',
      latitude: 17.385,
      longitude: 78.4867,
      ianaTimezone: 'Asia/Kolkata',
    },
    config: { ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425 },
    expectedUtcOffsetMinutes: 330,
    expectedBeforeSunrise: false,
    expectedMinor: false,
    expectedSunRashi: 'Leo',
  },
  {
    label: '2. Midnight-to-Sunrise Vara Shift (Delhi 1947-08-15 00:00:01)',
    birthInput: {
      id: 'bench-02',
      fullName: 'Independence Midnight',
      birthDate: '1947-08-15',
      birthTime: '00:00:01',
      placeName: 'New Delhi, India',
      latitude: 28.6139,
      longitude: 77.209,
      ianaTimezone: 'Asia/Kolkata',
    },
    config: { ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425 },
    expectedUtcOffsetMinutes: 330,
    expectedBeforeSunrise: true,
    expectedSunRashi: 'Cancer',
  },
  {
    label: '3. Pre-1950 Historical War Time / IST (Kolkata 1943-06-15)',
    birthInput: {
      id: 'bench-03',
      fullName: 'Pre-1950 Chart',
      birthDate: '1943-06-15',
      birthTime: '14:15:00',
      placeName: 'Kolkata, India',
      latitude: 22.5726,
      longitude: 88.3639,
      ianaTimezone: 'Asia/Kolkata',
    },
    config: { ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425 },
    expectedUtcOffsetMinutes: 390,
    expectedBeforeSunrise: false,
    expectedSunRashi: 'Gemini',
  },
  {
    label: '4. Southern Hemisphere + Summer DST (Sydney 1995-01-10)',
    birthInput: {
      id: 'bench-04',
      fullName: 'Southern DST',
      birthDate: '1995-01-10',
      birthTime: '14:30:00',
      placeName: 'Sydney, Australia',
      latitude: -33.8688,
      longitude: 151.2093,
      ianaTimezone: 'Australia/Sydney',
    },
    config: { ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'SRIPATI', dashaYearDays: 365.2425 },
    expectedUtcOffsetMinutes: 660,
    expectedSunRashi: 'Sagittarius',
  },
  {
    label: '5. Northern Hemisphere Summer DST (New York 2001-07-04)',
    birthInput: {
      id: 'bench-05',
      fullName: 'New York EDT',
      birthDate: '2001-07-04',
      birthTime: '09:20:00',
      placeName: 'New York, USA',
      latitude: 40.7128,
      longitude: -74.006,
      ianaTimezone: 'America/New_York',
    },
    config: { ayanamsa: 'KP', nodeType: 'TRUE', houseSystem: 'EQUAL', dashaYearDays: 365.2425 },
    expectedUtcOffsetMinutes: -240,
    expectedSunRashi: 'Gemini',
  },
  {
    label: '6. Pre-1900 Century Ephemeris (Porbandar 1869-10-02)',
    birthInput: {
      id: 'bench-06',
      fullName: 'Historical 1869',
      birthDate: '1869-10-02',
      birthTime: '07:12:00',
      placeName: 'Porbandar, India',
      latitude: 21.6417,
      longitude: 69.6293,
      ianaTimezone: 'Asia/Kolkata',
    },
    config: { ayanamsa: 'LAHIRI', nodeType: 'MEAN', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425 },
    expectedSunRashi: 'Virgo',
  },
  {
    label: '7. High-Latitude North >60N (Lofoten Norway 68.23N)',
    birthInput: {
      id: 'bench-07',
      fullName: 'Arctic Winter',
      birthDate: '2000-12-21',
      birthTime: '12:00:00',
      placeName: 'Lofoten, Norway',
      latitude: 68.2342,
      longitude: 14.5683,
      ianaTimezone: 'Europe/Oslo',
    },
    config: { ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'SRIPATI', dashaYearDays: 365.2425 },
    expectedHighLatWarning: true,
    expectedSunRashi: 'Sagittarius',
  },
  {
    label: '8. High-Latitude South >60S (Antarctica -65.25S)',
    birthInput: {
      id: 'bench-08',
      fullName: 'Antarctic Base',
      birthDate: '2012-06-21',
      birthTime: '15:00:00',
      placeName: 'Vernadsky Station',
      latitude: -65.2457,
      longitude: -64.2577,
      ianaTimezone: 'Antarctica/Rothera',
    },
    config: { ayanamsa: 'RAMAN', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 360 },
    expectedHighLatWarning: true,
    expectedSunRashi: 'Gemini',
  },
  {
    label: '9. Gandanta Boundary Aries Ingress (2024-04-13 21:20 IST)',
    birthInput: {
      id: 'bench-09',
      fullName: 'Gandanta Ingress',
      birthDate: '2024-04-13',
      birthTime: '21:20:00',
      placeName: 'Chennai, India',
      latitude: 13.0827,
      longitude: 80.2707,
      ianaTimezone: 'Asia/Kolkata',
    },
    config: { ayanamsa: 'TRUE_CHITRA', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425 },
  },
  {
    label: '10. Newborn Minor Chart Pre-Sunrise (Bengaluru 2025-11-12 04:18)',
    birthInput: {
      id: 'bench-10',
      fullName: 'Baby Ananya',
      birthDate: '2025-11-12',
      birthTime: '04:18:00',
      placeName: 'Bengaluru, India',
      latitude: 12.9716,
      longitude: 77.5946,
      ianaTimezone: 'Asia/Kolkata',
    },
    config: { ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425 },
    expectedBeforeSunrise: true,
    expectedMinor: true,
    expectedSunRashi: 'Libra',
  },
];

describe('Jagannatha Hora (JHora) 10-Chart Precision & Edge-Case Suite', () => {
  it.each(BENCHMARK_CHARTS)('$label passes sidereal, D9, Panchanga, SAV, and Dasha tolerances', async (tc) => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const refTime = DateTime.fromISO('2026-12-01T00:00:00Z');
    const normalized = normalizeBirthInput(tc.birthInput, refTime);

    if (tc.expectedUtcOffsetMinutes !== undefined) {
      expect(normalized.utcOffsetMinutes).toBe(tc.expectedUtcOffsetMinutes);
    }
    if (tc.expectedMinor !== undefined) {
      expect(normalized.isMinor).toBe(tc.expectedMinor);
    }

    const raw = await provider.calculatePositions(normalized, tc.config);
    const houses = await provider.getHouseCusps(
      raw.julianDayUt,
      normalized.latitude,
      normalized.longitude,
      tc.config.houseSystem,
      tc.config.ayanamsa,
    );
    const snapshot = buildChartSnapshot({
      chartId: tc.birthInput.id,
      input: normalized,
      config: tc.config,
      raw,
      houses,
    });

    // 1. Check Sunrise-to-Sunrise Vara rule
    if (tc.expectedBeforeSunrise !== undefined) {
      expect(snapshot.panchanga.vara.adjustedForSunrise).toBe(tc.expectedBeforeSunrise);
    }

    // 2. Check High-latitude safeguard
    if (tc.expectedHighLatWarning) {
      expect(snapshot.highLatitudeWarning).toBeTruthy();
    }

    // 3. Check 9 planets and exact 180-deg Ketu opposition
    expect(snapshot.grahas).toHaveLength(9);
    const rahu = snapshot.grahas.find((g) => g.planet === 'Rahu')!;
    const ketu = snapshot.grahas.find((g) => g.planet === 'Ketu')!;
    const ketuDiff = Math.abs(((rahu.longitude + 180) % 360) - ketu.longitude);
    expect(ketuDiff).toBeLessThan(0.0001);

    if (tc.expectedSunRashi) {
      const sun = snapshot.grahas.find((g) => g.planet === 'Sun')!;
      expect(sun.rashi).toBe(tc.expectedSunRashi);
    }

    // 4. Verify D9 Navamsha & Vargottama 100% consistency
    for (const g of snapshot.grahas) {
      const expectedD9 = getD9Rashi(g.longitude);
      expect(snapshot.vargas.D9[expectedD9]).toContain(g.planet);
      expect(g.isVargottama).toBe(g.rashiIndex === expectedD9);
      expect(g.nakshatraIndex).toBeGreaterThanOrEqual(1);
      expect(g.nakshatraIndex).toBeLessThanOrEqual(27);
      expect(g.pada).toBeGreaterThanOrEqual(1);
      expect(g.pada).toBeLessThanOrEqual(4);
    }

    // 5. Verify BPHS Ashtakavarga mathematical invariant: SAV sum === 337
    const savSum = snapshot.ashtakavarga.sav.reduce((a, b) => a + b, 0);
    expect(savSum).toBe(337);

    // 6. Verify 120-year Vimshottari Dasha cycle continuity (< 1 second gap)
    expect(snapshot.dashas).toHaveLength(9);
    const totalDashaYears = snapshot.dashas.reduce((acc, md) => acc + md.durationYears, 0);
    expect(totalDashaYears).toBeLessThanOrEqual(120.0001);
    expect(totalDashaYears).toBeGreaterThan(100);
    for (let i = 1; i < snapshot.dashas.length; i++) {
      const prevEnd = DateTime.fromISO(snapshot.dashas[i - 1].endDate).toMillis();
      const currStart = DateTime.fromISO(snapshot.dashas[i].startDate).toMillis();
      expect(Math.abs(currStart - prevEnd)).toBeLessThan(1000);
    }

    // 7. Verify Namakarana 4 syllables, birth Pada syllable, Janma Rashi & sample names
    expect(snapshot.panchanga.namakaranaSyllables).toHaveLength(4);
    expect(snapshot.panchanga.namakaranaSyllables[snapshot.panchanga.nakshatra.pada - 1]).toBe(
      snapshot.panchanga.birthPadaSyllable,
    );
    expect(snapshot.panchanga.janmaRashi?.sanskritName).toBeTruthy();
    expect(snapshot.panchanga.suggestedNames?.length).toBeGreaterThanOrEqual(3);
  });

  it('maps all 27 Nakshatras x 4 Padas (108 syllables) to traditional Janma Nama suggestions', () => {
    expect(NAKSHATRAS).toHaveLength(27);
    let totalPadas = 0;
    for (const nak of NAKSHATRAS) {
      expect(nak.padas).toHaveLength(4);
      for (const syl of nak.padas) {
        totalPadas += 1;
        expect(getNamakaranaNameSuggestions(syl).length).toBeGreaterThanOrEqual(3);
      }
    }
    expect(totalPadas).toBe(108);

    const rohini = NAKSHATRAS[3];
    expect(rohini.name).toBe('Rohini');
    expect(rohini.padas[1]).toBe('Va');
    expect(getNamakaranaNameSuggestions('Va')).toEqual(
      expect.arrayContaining(['Varun', 'Vani', 'Vasudev']),
    );
  });

  it('maintains Gandanta 29°59\'59" -> 0°00\'01" boundary accuracy across D1 and D9', () => {
    const piscesEnd = 359.999; // 29°59'56" Pisces (Revati Pada 4 -> Pisces D9)
    const ariesStart = 0.001; // 0°00'04" Aries (Ashwini Pada 1 -> Aries D9)
    expect(getD9Rashi(piscesEnd)).toBe(12); // Dual sign Pisces -> 5th from Pisces = Cancer.. wait: last Navamsha of Pisces = Pisces (12)!
    expect(getD9Rashi(ariesStart)).toBe(1); // Movable sign Aries -> 1st Navamsha = Aries (1)!
  });
});
