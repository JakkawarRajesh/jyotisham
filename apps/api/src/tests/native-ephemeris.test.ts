import { describe, expect, it } from 'vitest';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';
import { buildChartSnapshot } from '../tier2/engine.js';

// Same ten civil birth inputs as jhora-benchmark.test.ts. These numeric references
// come from native Swiss Ephemeris 2.10.03 (pysweph 2.10.3.6), NOT a JHora export.
// The native run called utc_to_jd, set_sid_mode, calc_ut(SWIEPH | SIDEREAL | SPEED)
// and houses_ex(SIDEREAL, W/O/E) with the local .se1 files. It checked that the
// SWIEPH flag was returned. Ketu is the point opposite the measured north node.
const bodies = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
const references = [
  {
    local: '1994-08-19T07:42:00', zone: 'Asia/Kolkata', lat: 17.385, lon: 78.4867,
    ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', jdUt: 2449583.591674705,
    longitude: [122.10170718, 274.87475294, 67.70929319, 128.25832199, 194.21083525, 168.01308282, 316.24481557, 205.00878386, 25.00878386],
    asc: 145.38066001, mc: 55.82229015, nodeSpeed: -0.1702104,
  },
  {
    local: '1947-08-15T00:00:01', zone: 'Asia/Kolkata', lat: 28.6139, lon: 77.209,
    ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', jdUt: 2432412.270844907,
    longitude: [117.98902833, 93.98374305, 67.45624531, 103.67429814, 205.8776861, 112.5612098, 110.47305207, 35.74580658, 215.74580658],
    asc: 37.73684861, mc: 291.45744814, nodeSpeed: -0.14370003,
  },
  {
    local: '1943-06-15T14:15:00', zone: 'Asia/Kolkata', lat: 22.5726, lon: 88.3639,
    ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', jdUt: 2430890.822916667,
    longitude: [60.27805159, 201.07216095, 350.84192701, 37.84130558, 93.69007524, 105.15033808, 53.93293292, 114.35768208, 294.35768208],
    asc: 172.90726637, mc: 82.91733333, nodeSpeed: -0.12458409,
  },
  {
    local: '1995-01-10T14:30:00', zone: 'Australia/Sydney', lat: -33.8688, lon: 151.2093,
    ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'SRIPATI', jdUt: 2449727.645837690,
    longitude: [265.62296873, 11.91484517, 128.53322809, 281.28383749, 222.72990914, 218.80676648, 315.00896934, 198.67050078, 18.67050078],
    asc: 12.15052345, mc: 286.66368638, nodeSpeed: 0.00787691,
    cusps: [12.15052345, 43.65491109, 75.15929874, 106.66368638, 135.15929874, 163.65491109, 192.15052345, 223.65491109, 255.15929874, 286.66368638, 315.15929874, 343.65491109],
  },
  {
    local: '2001-07-04T09:20:00', zone: 'America/New_York', lat: 40.7128, lon: -74.006,
    ayanamsa: 'KP', nodeType: 'TRUE', houseSystem: 'EQUAL', jdUt: 2452095.055555354,
    longitude: [78.8492891, 246.72546906, 232.96300547, 59.10069662, 64.32820147, 34.98763033, 45.58454264, 72.61200305, 252.61200305],
    asc: 123.54231509, mc: 27.26584304, nodeSpeed: 0.00243658,
    cusps: [123.54231509, 153.54231509, 183.54231509, 213.54231509, 243.54231509, 273.54231509, 303.54231509, 333.54231509, 3.54231509, 33.54231509, 63.54231509, 93.54231509],
  },
  {
    local: '1869-10-02T07:12:00', zone: 'Asia/Kolkata', lat: 21.6417, lon: 69.6293,
    ayanamsa: 'LAHIRI', nodeType: 'MEAN', houseSystem: 'WHOLE_SIGN', jdUt: 2403972.554629629,
    longitude: [166.84231821, 117.18901884, 206.3296028, 191.70330951, 28.14252837, 204.33752938, 230.32419129, 102.15000063, 282.15000063],
    asc: 167.3486477, mc: 77.24475468, nodeSpeed: -0.05299216,
  },
  {
    local: '2000-12-21T12:00:00', zone: 'Europe/Oslo', lat: 68.2342, lon: 14.5683,
    ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'SRIPATI', jdUt: 2451899.958334484,
    longitude: [246.02263195, 197.8121761, 184.85919606, 243.56465107, 39.32416873, 291.25828575, 31.2661631, 81.72665304, 261.72665304],
    asc: 337.54642016, mc: 246.03197628, nodeSpeed: -0.03897402,
    cusps: [337.54642016, 7.04160553, 36.53679091, 66.03197628, 96.53679091, 127.04160553, 157.54642016, 187.04160553, 216.53679091, 246.03197628, 276.53679091, 307.04160553],
  },
  {
    local: '2012-06-21T15:00:00', zone: 'Antarctica/Rothera', lat: -65.2457, lon: -64.2577,
    ayanamsa: 'RAMAN', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', jdUt: 2456100.249993566,
    longitude: [68.16045454, 92.28675467, 151.43408431, 91.73222271, 39.66410888, 45.5759041, 180.18473024, 222.33372687, 42.33372687],
    asc: 252.4104497, mc: 91.58969095, nodeSpeed: -0.06774942,
  },
  {
    local: '2024-04-13T21:20:00', zone: 'Asia/Kolkata', lat: 13.0827, lon: 80.2707,
    ayanamsa: 'TRUE_CHITRA', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', jdUt: 2460414.159723507,
    longitude: [0.0209587, 64.76409387, 322.67038101, 357.07316219, 25.95409803, 346.30590366, 320.78856686, 351.39277221, 171.39277221],
    asc: 222.52179097, mc: 134.27774031, nodeSpeed: -0.01348879,
  },
  {
    local: '2025-11-12T04:18:00', zone: 'Asia/Kolkata', lat: 12.9716, lon: 77.5946,
    ayanamsa: 'LAHIRI', nodeType: 'TRUE', houseSystem: 'WHOLE_SIGN', jdUt: 2460991.450003125,
    longitude: [205.58180056, 112.20704191, 221.11370597, 222.28424013, 90.9331214, 192.0528006, 331.17119115, 321.91845548, 141.91845548],
    asc: 176.41262747, mc: 85.11297051, nodeSpeed: -0.00610508,
  },
] as const;

describe('Native Swiss Ephemeris cross-check', () => {
  it.each(references)('$local ($zone) matches longitudes, angles and node motion', async (ref) => {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const [birthDate, birthTime] = ref.local.split('T');
    const input = normalizeBirthInput({
      id: ref.local, fullName: 'Reference', birthDate, birthTime, placeName: ref.zone,
      latitude: ref.lat, longitude: ref.lon, ianaTimezone: ref.zone,
    });
    const config = {
      ayanamsa: ref.ayanamsa, nodeType: ref.nodeType, houseSystem: ref.houseSystem,
      dashaYearDays: ref.zone === 'Antarctica/Rothera' ? 360 : 365.2425,
    };
    const raw = await provider.calculatePositions(input, config);
    const houses = await provider.getHouseCusps(raw.julianDayUt, ref.lat, ref.lon, ref.houseSystem, ref.ayanamsa);
    const chart = buildChartSnapshot({ chartId: input.id, input, config, raw, houses });

    if (ref.zone === 'Antarctica/Rothera') {
      expect(houses.highLatitudeWarning).toBeTruthy();
      expect(raw.highLatitudeFallbackUsed).toBe(false);
    }
    expect(Math.abs(raw.julianDayUt - ref.jdUt)).toBeLessThan(1e-7);
    expect(Math.abs(raw.ascendantLongitude - ref.asc)).toBeLessThan(0.0001);
    expect(Math.abs(raw.mcLongitude - ref.mc)).toBeLessThan(0.0001);
    const expectedCusps = 'cusps' in ref ? ref.cusps :
      Array.from({ length: 12 }, (_, i) => (Math.floor(ref.asc / 30) + i) % 12 * 30);
    expect(houses.cusps).toHaveLength(12);
    expectedCusps.forEach((angle, i) => expect(Math.abs(houses.cusps[i] - angle)).toBeLessThan(0.0001));

    bodies.forEach((planet, i) => {
      const position = raw.planets.find((p) => p.planet === planet)!;
      const graha = chart.grahas.find((p) => p.planet === planet)!;
      expect(Math.abs(position.longitude - ref.longitude[i]), planet).toBeLessThan(0.0001);
      expect(Math.abs(graha.longitude - ref.longitude[i]), planet).toBeLessThan(0.0001);
      if (planet === 'Rahu' || planet === 'Ketu') {
        expect(position.speedLongitude).toBeCloseTo(ref.nodeSpeed, 5);
        expect(graha.isRetrograde).toBe(ref.nodeSpeed < 0);
      }
    });
  });
});
