import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { IANAZone } from 'luxon';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../app.js';
import { resolveTimezoneForCoordinates, searchPlaces } from '../services/geocode.js';

const path = '/api/v1/geocode';
const provider = vi.fn<typeof fetch>();
let time = Date.UTC(2026, 0, 1);

beforeEach(() => {
  time += 5000;
  vi.spyOn(Date, 'now').mockImplementation(() => time);
  vi.stubEnv('GOOGLE_MAPS_API_KEY', '');
  vi.stubEnv('NOMINATIM_SEARCH_URL', 'https://example.invalid/search');
  vi.stubGlobal('fetch', provider);
});

afterEach(() => {
  provider.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Offline birthplaces', () => {
  it('contains valid coordinates and usable time zones throughout the shipped index', () => {
    const data = readFileSync(new URL('../../assets/places/cities.json.gz', import.meta.url));
    const rows = JSON.parse(gunzipSync(data).toString('utf8')) as
      [string, string, string, string, number, number, string, string[]][];
    expect(rows.length).toBeGreaterThan(60_000);
    expect(rows.filter(row => row[2] === 'IN').length).toBeGreaterThan(6000);
    expect(new Set(rows.map(row => row[2])).size).toBeGreaterThan(200);
    expect(rows.filter(([name, , , , lat, lon]) => !name || !Number.isFinite(lat)
      || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)).toEqual([]);
    const zones = new Set(rows.map(row => row[6]));
    expect([...zones].filter(zone => !IANAZone.isValidZone(zone))).toEqual([]);
  });

  it.each([
    ['Kavali', 'Kavali, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['Warang', 'Warangal, Telangana, India', 'Asia/Kolkata'],
    ['Bangalore, Karnataka', 'Bengaluru, Karnataka, India', 'Asia/Kolkata'],
    ['Bombay', 'Mumbai, Maharashtra, India', 'Asia/Kolkata'],
    ['Madras', 'Chennai, Tamil Nadu, India', 'Asia/Kolkata'],
    ['Calcutta', 'Kolkata, West Bengal, India', 'Asia/Kolkata'],
    ['Vizag', 'Visakhapatnam, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['విశాఖపట్నం', 'Visakhapatnam, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['రాజమండ్రి', 'Rajamahendravaram, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['హైదరాబాద్', 'Hyderabad, Telangana, India', 'Asia/Kolkata'],
    ['విజయవాడ', 'Vijayawada, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['గుంటూరు', 'Guntur, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['తిరుపతి', 'Tirupati, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['వరంగల్', 'Warangal, Telangana, India', 'Asia/Kolkata'],
    ['हैदराबाद', 'Hyderabad, Telangana, India', 'Asia/Kolkata'],
    ['Hyderabad, Pakistan', 'Hyderabad, Sindh, Pakistan', 'Asia/Karachi'],
    ['Rajahmundry', 'Rajamahendravaram, Andhra Pradesh, India', 'Asia/Kolkata'],
    ['London, Ontario', 'London, Ontario, Canada', 'America/Toronto'],
    ['New York, NY', 'New York City, New York, United States', 'America/New_York'],
    ['  Dusseldorf  ', 'Düsseldorf, North Rhine-Westphalia, Germany', 'Europe/Berlin'],
    ['Auckland', 'Auckland, New Zealand', 'Pacific/Auckland'],
  ])('resolves %s without sending it to a provider', async (q, placeName, ianaTimezone) => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY', 'test');
    const response = await request(createApiApp()).get(path).query({ q, local: '1' })
      .expect(200).expect('Cache-Control', /no-store/);
    expect(response.body.results[0]).toMatchObject({ placeName, ianaTimezone, source: 'local' });
    expect(response.body.results.length).toBeLessThanOrEqual(6);
    expect(provider).not.toHaveBeenCalled();
  });

  it('isolates suggestions from other API calls and keeps no-match queries local', async () => {
    const app = createApiApp({ rateLimitMax: 1 });
    for (const q of ['Nonexistentville', 'Nonexistentville2']) {
      await request(app).get(path).query({ q, local: '1' }).expect(200, { results: [] });
    }
    await request(app).get(path).expect(400);
    await request(app).get(path).expect(429);
    await request(app).get(path).query({ q: 'Pune', local: '1' }).expect(200);
    expect(provider).not.toHaveBeenCalled();
  });

  it('never sends malformed local requests to a provider', async () => {
    const app = createApiApp();
    for (const query of ['local=1&local=0&q=Pune', 'local=true&q=Pune', 'q=+', 'q=' + 'A'.repeat(201)]) {
      await request(app).get(path + '?' + query).expect(400);
    }
    expect(provider).not.toHaveBeenCalled();
  });
});

describe('Explicit wider searches', () => {
  it('uses a bounded Google lookup and discards malformed locations independently', async () => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY', 'test key');
    provider.mockResolvedValueOnce(Response.json({
      status: 'OK',
      results: [
        { formatted_address: 'Missing geometry' },
        { formatted_address: 'Invalid', geometry: { location: { lat: 0, lng: 500 } } },
        { formatted_address: 'Kathmandu, Nepal', geometry: { location: { lat: 27.7172, lng: 85.324 } } },
      ],
    }));
    const { results } = await searchPlaces('Kathmandu');
    expect(results).toEqual([expect.objectContaining({
      source: 'google-maps', latitude: 27.7172, longitude: 85.324, ianaTimezone: 'Asia/Kathmandu',
    })]);
    expect(provider).toHaveBeenCalledOnce();
    expect(provider.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('falls back after Google times out and rejects ambiguous or invalid coordinates', async () => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY', 'test key');
    provider.mockRejectedValueOnce(new DOMException('Timed out', 'TimeoutError'))
      .mockResolvedValueOnce(Response.json([
        { display_name: 'Empty', lat: '', lon: '0' },
        { display_name: 'Invalid', lat: '15.12foo', lon: '0' },
        { display_name: 'Impossible', lat: '-91', lon: '0' },
        { display_name: 'Pune, Maharashtra', lat: '18.52', lon: '73.85' },
      ]));
    const response = await request(createApiApp()).get(path).query({ q: 'Pune' }).expect(200);
    expect(response.body.results).toEqual([{
      placeName: 'Pune, Maharashtra', latitude: 18.52, longitude: 73.85,
      ianaTimezone: 'Asia/Kolkata', source: 'nominatim',
    }]);
    expect(provider).toHaveBeenCalledTimes(2);
    const [url, init] = provider.mock.calls[1];
    expect(new URL(String(url)).searchParams.get('q')).toBe('Pune');
    expect(new URL(String(url)).searchParams.has('key')).toBe(false);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(() => resolveTimezoneForCoordinates(NaN, 0)).toThrow();
    expect(() => resolveTimezoneForCoordinates(0, 181)).toThrow();
  });

  it('returns local matches through outages and distinguishes failures from a genuine no-match', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    provider.mockRejectedValueOnce(new TypeError('Network unavailable'))
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
      .mockResolvedValueOnce(Response.json([]));
    const fallback = await searchPlaces('Nellore');
    expect(fallback.unavailable).toBe(true);
    expect(fallback.results[0]).toMatchObject({ source: 'local', ianaTimezone: 'Asia/Kolkata' });
    time += 1000;
    expect(await searchPlaces('Nonexistentville')).toEqual({ results: [], unavailable: true });
    time += 1000;
    expect(await searchPlaces('Nonexistentville')).toEqual({ results: [] });
    expect(log).not.toHaveBeenCalled();
  });

  it('limits Nominatim across app instances without retaining or queueing queries', async () => {
    provider.mockImplementation(async () => Response.json([]));
    await request(createApiApp()).get(path).query({ q: 'Nonexistentville' }).expect(200, { results: [] });
    time += 999;
    await request(createApiApp()).get(path).query({ q: 'AnotherUnknown' })
      .expect(200, { results: [], unavailable: true });
    expect(provider).toHaveBeenCalledOnce();
    time += 1;
    await searchPlaces('ThirdUnknown');
    expect(provider).toHaveBeenCalledTimes(2);
  });
});
