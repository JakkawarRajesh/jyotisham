import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { find as findTimezone } from 'geo-tz';
import { IANAZone } from 'luxon';
import { z } from 'zod';
import type { GeocodeResult } from '@jyotisham/contracts';

const LIMIT = 6;
const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

type City = [name: string, region: string, countryCode: string, regionCode: string,
  latitude: number, longitude: number, zone: string, aliases: string[]];
type Entry = { city: City; names: string[] };
let index: Map<string, Entry[]> | undefined;

function normalize(value: string): string {
  // Strip Latin accents, preserving Indic vowel marks and viramas.
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.\u200c\u200d]/g, '')
    .normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

function cityIndex(): Map<string, Entry[]> {
  if (index) return index;
  const data = readFileSync(new URL('../../assets/places/cities.json.gz', import.meta.url));
  const cities = JSON.parse(gunzipSync(data).toString('utf8')) as City[];
  const buckets = new Map<string, Entry[]>();
  for (const city of cities) {
    const names = [city[0], ...city[7]].map(normalize);
    const entry = { city, names };
    for (const key of new Set(names.map(name => name[0]))) {
      const bucket = buckets.get(key);
      if (bucket) bucket.push(entry);
      else buckets.set(key, [entry]);
    }
  }
  index = buckets;
  return index;
}

function matchesRegion(city: City, qualifier: string): boolean {
  const [, region, code, stateCode] = city;
  const country = countryNames.of(code) ?? code;
  const countryAlias = code === 'US' ? 'USA' : code === 'GB' ? 'UK' : code;
  const regions = [region, stateCode];
  const countries = [country, code, countryAlias];
  return [...countries, ...regions.flatMap(state => countries.map(name => state + ' ' + name))]
    .some(value => normalize(value).startsWith(qualifier));
}

function localSearch(query: string): GeocodeResult[] {
  const term = normalize(query);
  if (!term) return [];
  const exact: City[] = [];
  const prefixes: City[] = [];
  const alternatePrefixes: City[] = [];
  // Buckets are already in descending population order.
  for (const { city, names } of cityIndex().get(term[0]) ?? []) {
    if (names.some(name => name === term || (term.startsWith(name + ' ')
      && matchesRegion(city, term.slice(name.length + 1))))) {
      exact.push(city);
      if (exact.length === LIMIT) break;
    } else if (prefixes.length < LIMIT && names[0].startsWith(term)) {
      prefixes.push(city);
    } else if (alternatePrefixes.length < LIMIT && names.some(name => name.startsWith(term))) {
      alternatePrefixes.push(city);
    }
  }

  return [...exact, ...prefixes, ...alternatePrefixes].slice(0, LIMIT).map(
    ([name, region, code, , latitude, longitude, ianaTimezone]) => {
      const country = countryNames.of(code) ?? code;
      const placeName = [...new Set([name, region, country].filter(Boolean))].join(', ');
      return { placeName, latitude, longitude, ianaTimezone, country, source: 'local' };
    },
  );
}

export function resolveTimezoneForCoordinates(latitude: number, longitude: number): string {
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
    throw new RangeError('Invalid place coordinates');
  }
  const zone = findTimezone(latitude, longitude).find(candidate => IANAZone.isValidZone(candidate));
  if (!zone) throw new RangeError('No valid time zone for this location');
  return zone;
}

const label = z.string().trim().min(1).max(200);
const decimal = z.string().trim().regex(/^[+-]?\d+(?:\.\d+)?$/).transform(Number);
const osmResult = z.object({ display_name: label, lat: decimal, lon: decimal })
  .transform(({ display_name, lat, lon }) => [display_name, lat, lon] as const);
const googleResult = z.object({
  formatted_address: label,
  geometry: z.object({ location: z.object({ lat: z.number(), lng: z.number() }) }),
}).transform(({ formatted_address, geometry: { location } }) =>
  [formatted_address, location.lat, location.lng] as const);
const googleResponse = z.object({ status: z.string(), results: z.array(z.unknown()) });

type Provider = Exclude<GeocodeResult['source'], 'local'>;

// Distinguish an actual empty result from a failed or unusable provider response.
function parseResults(rows: unknown[], source: Provider): GeocodeResult[] | null {
  const matches: GeocodeResult[] = [];
  for (const row of rows.slice(0, LIMIT)) {
    try {
      const [placeName, latitude, longitude] = (source === 'google-maps' ? googleResult : osmResult).parse(row);
      const ianaTimezone = resolveTimezoneForCoordinates(latitude, longitude);
      matches.push({ placeName, latitude, longitude, ianaTimezone, source });
    } catch {
      // Invalid coordinates or a bad time zone must not discard valid siblings.
    }
  }
  return matches.length || !rows.length ? matches : null;
}

let nextNominatimRequest = 0;

async function widerSearch(query: string, source: Provider): Promise<GeocodeResult[] | null> {
  try {
    let url: URL;
    if (source === 'google-maps') {
      const key = process.env.GOOGLE_MAPS_API_KEY?.trim();
      if (!key) return null;
      url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      url.searchParams.set('address', query);
      url.searchParams.set('key', key);
    } else {
      const endpoint = process.env.NOMINATIM_SEARCH_URL ?? 'https://nominatim.openstreetmap.org/search';
      if (!endpoint.trim() || Date.now() < nextNominatimRequest) return null;
      // Public Nominatim permits 1 request/second across the application.
      // Never queue raw queries or forward autocomplete requests.
      nextNominatimRequest = Date.now() + 1000;
      url = new URL(endpoint);
      url.searchParams.set('q', query);
      url.searchParams.set('format', 'json');
      url.searchParams.set('featureType', 'settlement');
      url.searchParams.set('limit', String(LIMIT));
    }

    const response = await fetch(url, {
      headers: { 'User-Agent': 'Jyotisham-Hora-App/1.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
      redirect: 'error',
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    if (source === 'nominatim') return Array.isArray(payload) ? parseResults(payload, source) : null;
    const { status, results } = googleResponse.parse(payload);
    if (status === 'ZERO_RESULTS') return [];
    return status === 'OK' ? parseResults(results, source) : null;
  } catch {
    // Never log provider URLs, keys, queries or raw error responses.
    return null;
  }
}

export async function searchPlaces(query: string, localOnly = false): Promise<{
  results: GeocodeResult[];
  unavailable?: boolean;
}> {
  const trimmed = query.trim();
  if (!trimmed) return { results: [] };
  if (localOnly) return { results: localSearch(trimmed) };

  const google = await widerSearch(trimmed, 'google-maps');
  if (google?.length) return { results: google };
  const osm = await widerSearch(trimmed, 'nominatim');
  if (osm?.length) return { results: osm };
  const results = localSearch(trimmed);
  return google === null && osm === null ? { results, unavailable: true } : { results };
}
