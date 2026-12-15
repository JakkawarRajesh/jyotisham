import { DateTime } from 'luxon';
import { beforeAll, describe, expect, it } from 'vitest';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';

const hyderabad = { latitude: 17.385, longitude: 78.4867, ianaTimezone: 'Asia/Kolkata' };
const lahiri = {
  ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', dashaYearDays: 365.2425,
} as const;

describe('Ganita hourly luminaries for Muhurtha', () => {
  let provider: SwissEphemerisWasmProvider;

  beforeAll(async () => {
    provider = await SwissEphemerisWasmProvider.getInstance();
  });

  it('matches full Lahiri charts at each local hour, including the change of sunrise on the next day', async () => {
    const date = '2024-02-29';
    const birth = {
      ...hyderabad, id: 'hourly', fullName: 'Hourly reference', placeName: 'Hyderabad',
      birthDate: date, birthTime: '00:00:00',
    };
    // The shared Swiss instance must switch back from a preceding non-Lahiri chart.
    await provider.calculatePositions(normalizeBirthInput(birth), { ...lahiri, ayanamsa: 'RAMAN' });
    const samples = await provider.calculateLuminaries({ ...hyderabad, startDate: date, endDate: '2024-03-01' });
    expect(samples).toHaveLength(48);
    expect(samples[0].utcIso).toBe('2024-02-28T18:30:00.000Z');
    expect(samples[47].utcIso).toBe('2024-03-01T17:30:00.000Z');
    expect(new Set(samples.map((sample) => sample.sunriseIso)).size).toBe(2);
    for (const [i, sample] of samples.entries()) {
      const input = normalizeBirthInput({
        ...birth, birthDate: i < 24 ? date : '2024-03-01',
        birthTime: String(i % 24).padStart(2, '0') + ':00:00',
      });
      const full = await provider.calculatePositions(input, lahiri);
      expect(sample.utcIso).toBe(input.utcIso);
      expect(sample.sunLon).toBeCloseTo(full.planets.find((p) => p.planet === 'Sun')!.longitude, 8);
      expect(sample.moonLon).toBeCloseTo(full.planets.find((p) => p.planet === 'Moon')!.longitude, 8);
      expect(sample.sunriseIso).toBe(full.sunriseIso);
      expect(sample.fallback).toBe(false);
    }
  });

  it.each([
    { date: '2024-03-10', count: 23, firstHours: ['00:00 -05:00', '01:00 -05:00', '03:00 -04:00'] },
    { date: '2024-11-03', count: 25, firstHours: ['00:00 -04:00', '01:00 -04:00', '01:00 -05:00'] },
  ])('covers every real hour of the $count-hour New York day on $date', async ({ date, count, firstHours }) => {
    const zone = 'America/New_York';
    const samples = await provider.calculateLuminaries({
      startDate: date, endDate: date, ianaTimezone: zone, latitude: 40.7128, longitude: -74.006,
    });
    expect(samples).toHaveLength(count);
    const hours = samples.map((sample) => DateTime.fromISO(sample.utcIso, { zone }));
    expect(hours.slice(0, 3).map((hour) => hour.toFormat('HH:mm ZZ'))).toEqual(firstHours);
    expect(hours.at(-1)?.hour).toBe(23);
    for (const [i, hour] of hours.entries()) {
      expect(hour.toISODate()).toBe(date);
      expect(hour.toMillis() - hours[0].toMillis()).toBe(i * 3600000);
      expect(samples[i].sunriseIso.slice(0, 10)).toBe(date);
      expect(samples[i].fallback).toBe(false);
    }
  });

  it('marks every hour of a polar night with the local fallback sunrise', async () => {
    const samples = await provider.calculateLuminaries({
      startDate: '2000-12-21', endDate: '2000-12-21',
      latitude: 68.2342, longitude: 14.5683, ianaTimezone: 'Europe/Oslo',
    });
    expect(samples).toHaveLength(24);
    for (const sample of samples) {
      expect(sample.fallback).toBe(true);
      expect(sample.sunriseIso).toBe('2000-12-21T06:00:00.000+01:00');
    }
  });

  it.each([
    { startDate: '2025-02-29' },
    { endDate: '2025-04-31' },
    { ianaTimezone: 'Invalid/Zone' },
    { endDate: '2024-12-31' },
    { endDate: '2025-04-02' }, // 91 days after the start, beyond the provider's cap.
  ])('rejects invalid or excessive sampling ranges %j', async (invalid) => {
    await expect(provider.calculateLuminaries({
      ...hyderabad, startDate: '2025-01-01', endDate: '2025-03-01', ...invalid,
    })).rejects.toThrow(RangeError);
  });
});
