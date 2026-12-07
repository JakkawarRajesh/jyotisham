import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import type { CalculationConfig, NormalizedBirthInput } from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from './provider.js';

function makeNormalizedInput(params: {
  id: string;
  fullName: string;
  birthDate: string;
  birthTime: string;
  placeName: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
}): NormalizedBirthInput {
  const local = DateTime.fromISO(`${params.birthDate}T${params.birthTime}`, {
    zone: params.ianaTimezone,
  });
  const utc = local.toUTC();
  const jdUt = 2440587.5 + utc.toMillis() / 86400000;
  return {
    ...params,
    utcIso: utc.toISO() ?? '',
    localIso: local.toISO() ?? '',
    utcOffsetMinutes: local.offset,
    isDst: local.isInDST,
    julianDayUt: jdUt,
    civilWeekdayIndex: local.weekday % 7,
    ageYearsAtReference: 30,
    isMinor: false,
  };
}

const DEFAULT_CONFIG: CalculationConfig = {
  ayanamsa: 'LAHIRI',
  nodeType: 'TRUE',
  houseSystem: 'WHOLE_SIGN',
  dashaYearDays: 365.2425,
};

describe('Tier 1 SwissEphemerisWasmProvider', () => {
  it('computes Lahiri sidereal longitudes and Ketu 180° opposite Rahu', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const input = makeNormalizedInput({
      id: 'hyderabad-1990',
      fullName: 'Test Chart',
      birthDate: '1990-05-15',
      birthTime: '12:00:00',
      placeName: 'Hyderabad, India',
      latitude: 17.385,
      longitude: 78.4867,
      ianaTimezone: 'Asia/Kolkata',
    });

    const out = await provider.calculatePositions(input, DEFAULT_CONFIG);
    expect(out.planets).toHaveLength(9);
    expect(out.ayanamsaValue).toBeCloseTo(23.7225, 2);
    expect(DateTime.fromISO(out.sunriseIso).isValid).toBe(true);
    expect(DateTime.fromISO(out.sunsetIso).isValid).toBe(true);
    expect(DateTime.fromISO(out.sunriseIso).hour).toBe(5);
    expect(DateTime.fromISO(out.sunsetIso).hour).toBe(18);

    const rahu = out.planets.find((p) => p.planet === 'Rahu')!;
    const ketu = out.planets.find((p) => p.planet === 'Ketu')!;
    expect((rahu.longitude + 180) % 360).toBeCloseTo(ketu.longitude, 6);
    expect(out.isBeforeSunrise).toBe(false);
  });

  it('detects midnight-to-sunrise birth on 1947-08-15 00:00:01 IST', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const input = makeNormalizedInput({
      id: 'delhi-1947',
      fullName: 'Independence Midnight',
      birthDate: '1947-08-15',
      birthTime: '00:00:01',
      placeName: 'New Delhi, India',
      latitude: 28.6139,
      longitude: 77.209,
      ianaTimezone: 'Asia/Kolkata',
    });

    const out = await provider.calculatePositions(input, DEFAULT_CONFIG);
    expect(out.isBeforeSunrise).toBe(true);
    // Sun in Cancer (~118 deg sidereal) around August 15, 1947
    const sun = out.planets.find((p) => p.planet === 'Sun')!;
    expect(sun.longitude).toBeGreaterThan(115);
    expect(sun.longitude).toBeLessThan(122);
  });

  it('handles Southern Hemisphere DST and high-latitude coordinates safely', async () => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const sydney = makeNormalizedInput({
      id: 'sydney-dst',
      fullName: 'Sydney DST',
      birthDate: '1995-01-10',
      birthTime: '14:30:00',
      placeName: 'Sydney, Australia',
      latitude: -33.8688,
      longitude: 151.2093,
      ianaTimezone: 'Australia/Sydney',
    });
    expect(sydney.isDst).toBe(true);
    const sydneyOut = await provider.calculatePositions(sydney, DEFAULT_CONFIG);
    expect(sydneyOut.planets).toHaveLength(9);

    const arctic = makeNormalizedInput({
      id: 'lofoten-arctic',
      fullName: 'Arctic Winter',
      birthDate: '2000-12-21',
      birthTime: '12:00:00',
      placeName: 'Lofoten, Norway',
      latitude: 68.2342,
      longitude: 14.5683,
      ianaTimezone: 'Europe/Oslo',
    });
    const arcticOut = await provider.calculatePositions(arctic, {
      ...DEFAULT_CONFIG,
      houseSystem: 'SRIPATI',
    });
    expect(arcticOut.highLatitudeFallbackUsed).toBe(true);
    expect(arcticOut.planets).toHaveLength(9);
  });
});
