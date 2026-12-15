import { Settings } from 'luxon';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CalculateChartRequestSchema, getBirthOffsets, isValidTimeZone,
  type BirthInput, type ChartSnapshot,
} from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from '../../../../services/ganita-ts/dist/provider.js';
import { createApiApp } from '../app.js';
import { normalizeBirthInput } from '../tier1/normalizer.js';

const birth: BirthInput = {
  id: 'autumn', fullName: 'Repeated hour', placeName: 'New York',
  latitude: 40.7128, longitude: -74.006, ianaTimezone: 'America/New_York',
  birthDate: '2024-11-03', birthTime: '01:30:00',
};

describe('Civil birth time and named time zones', () => {
  it('lists occurrences by instant, including a half-hour rollback and wartime India', () => {
    expect(getBirthOffsets('2024-11-03', '01:30', 'America/New_York')).toEqual([-240, -300]);
    expect(getBirthOffsets('2024-04-07', '01:45:07', 'Australia/Lord_Howe')).toEqual([660, 630]);
    expect(getBirthOffsets('1943-06-15', '14:15', 'Asia/Kolkata')).toEqual([390]);
    expect(getBirthOffsets('2000-02-29', '00:00:00', 'UTC')).toEqual([0]);
    expect(getBirthOffsets('2000-02-29', '23:59:59', 'Asia/Calcutta')).toEqual([330]);
  });

  it('rejects malformed clock readings, missing hours, and a skipped calendar date', () => {
    for (const time of ['01:3', '1:30', '24:00', '12:60', '01:30Z', '01:30:60', '01:30-04:00']) {
      expect(getBirthOffsets(birth.birthDate, time, birth.ianaTimezone)).toEqual([]);
    }
    expect(getBirthOffsets('2023-02-29', '12:00', 'UTC')).toEqual([]);
    expect(getBirthOffsets('2024-03-10', '02:30', 'America/New_York')).toEqual([]);
    expect(getBirthOffsets('2011-12-30', '12:00', 'Pacific/Apia')).toEqual([]);
    expect(() => normalizeBirthInput({ ...birth, birthDate: '2024-03-10', birthTime: '02:30:00' })).toThrow(/skipped/);
  });

  it('rejects server-local, abbreviated, raw offset and nonexistent time zones', () => {
    for (const zone of ['', 'local', 'system', 'EST', 'UTC+4', '+04:00', '-05', 'Mars/Olympus']) {
      expect(isValidTimeZone(zone)).toBe(false);
      expect(getBirthOffsets(birth.birthDate, birth.birthTime, zone)).toEqual([]);
      expect(CalculateChartRequestSchema.safeParse({ birthInput: { ...birth, ianaTimezone: zone } }).success).toBe(false);
    }
  });

  it('defaults to the earlier occurrence in both the winter and summer of calculation', () => {
    const now = Settings.now;
    try {
      for (const today of ['2026-01-01T00:00:00Z', '2026-07-01T00:00:00Z']) {
        Settings.now = () => Date.parse(today);
        const early = normalizeBirthInput(birth);
        const late = normalizeBirthInput({ ...birth, utcOffsetMinutes: -300 });
        expect(early.utcIso).toBe('2024-11-03T05:30:00.000Z');
        expect(early.isDst).toBe(true);
        expect(late.utcIso).toBe('2024-11-03T06:30:00.000Z');
        expect(late.isDst).toBe(false);
      }
    } finally {
      Settings.now = now;
    }
  });

  it('preserves valid stored offsets, including historical sub-minute offsets', () => {
    const old = normalizeBirthInput({
      ...birth, birthDate: '1850-01-01', birthTime: '06:35:02', ianaTimezone: 'Asia/Kolkata',
    });
    expect(old.utcIso).toBe('1850-01-01T00:41:34.000Z');
    const saved = CalculateChartRequestSchema.parse({ birthInput: old });
    expect(normalizeBirthInput({ ...saved.birthInput, id: 'reopened' }).utcIso).toBe(old.utcIso);
  });
});

describe('Birth offset throughout a chart calculation', () => {
  let app: ReturnType<typeof createApiApp>;
  beforeAll(async () => {
    app = createApiApp({ ephemerisProvider: await SwissEphemerisWasmProvider.getInstance() });
  });

  async function calculate(birthInput: BirthInput): Promise<ChartSnapshot> {
    const res = await request(app).post('/api/v1/charts/calculate').send({ birthInput }).expect(201);
    return res.body;
  }

  it('refuses an unrelated or stale offset before computing a chart', async () => {
    for (const input of [
      { ...birth, utcOffsetMinutes: -270 },
      { ...birth, birthDate: '2024-07-01', utcOffsetMinutes: -300 },
      { ...birth, ianaTimezone: 'UTC', utcOffsetMinutes: 330 },
    ]) {
      expect(() => normalizeBirthInput(input)).toThrow(/UTC offset/);
      const response = await request(app).post('/api/v1/charts/calculate').send({ birthInput: input }).expect(400);
      expect(response.body.error).toMatch(/UTC offset/);
    }
  });

  it('matches independent UTC chart inputs, retains the chosen occurrence and anchors Dasha to it', async () => {
    const first = await calculate(birth);
    const second = await calculate({ ...birth, utcOffsetMinutes: -300 });
    expect(first.birthInput.utcOffsetMinutes).toBe(-240);
    expect(second.birthInput.utcOffsetMinutes).toBe(-300);
    expect(second.julianDayUt - first.julianDayUt).toBeCloseTo(1 / 24, 7);
    expect(second.lagna.degree).not.toBeCloseTo(first.lagna.degree, 3);

    for (const [chart, time] of [[first, '05:30:00'], [second, '06:30:00']] as const) {
      const utc = await calculate({ ...birth, ianaTimezone: 'UTC', birthTime: time });
      expect(chart.julianDayUt).toBe(utc.julianDayUt);
      expect(chart.lagna.degree).toBeCloseTo(utc.lagna.degree, 9);
      expect(chart.grahas.map((g) => g.longitude)).toEqual(utc.grahas.map((g) => g.longitude));
      const lookup = await request(app).post(`/api/v1/charts/${chart.id}/dasha`)
        .send({ targetDate: birth.birthDate }).expect(200);
      expect(lookup.body.targetInstant).toBe(`2024-11-03T${time}.000Z`);
    }

    const reopened = await calculate(second.birthInput);
    expect(reopened.julianDayUt).toBe(second.julianDayUt);
    expect(reopened.lagna).toEqual(second.lagna);
    expect(reopened.birthInput.utcOffsetMinutes).toBe(-300);
  });
});
