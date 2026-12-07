import { RASHIS, type RashiDefinition } from '@jyotisham/contracts';
import { normalizeLongitude } from './panchanga.js';

export function getRashiInfo(siderealLongitude: number): {
  rashiIndex: number; // 1..12
  degreeInRashi: number; // 0..30
  rashi: RashiDefinition;
} {
  const lon = normalizeLongitude(siderealLongitude);
  const rashiIndex = Math.min(12, Math.max(1, Math.floor(lon / 30) + 1));
  const degreeInRashi = lon - (rashiIndex - 1) * 30;
  return {
    rashiIndex,
    degreeInRashi,
    rashi: RASHIS[rashiIndex - 1],
  };
}

export function getWholeSignHouse(planetRashiIndex: number, lagnaRashiIndex: number): number {
  return ((planetRashiIndex - lagnaRashiIndex + 12) % 12) + 1;
}

/**
 * Maps a longitude onto Bhava Chalit houses (1..12) using Sripati/Equal house cusps.
 * For Sripati, cusps represent Bhava Madhyas (midpoints), so Bhava Sandhis lie halfway
 * between consecutive cusps. For Equal/Whole Sign, houses start directly at cusp boundaries.
 */
export function getBhavaChalitHouse(
  longitude: number,
  cusps: number[],
  system: 'WHOLE_SIGN' | 'SRIPATI' | 'EQUAL',
  lagnaRashiIndex: number,
): number {
  const lon = normalizeLongitude(longitude);
  if (system === 'WHOLE_SIGN' || cusps.length !== 12) {
    const { rashiIndex } = getRashiInfo(lon);
    return getWholeSignHouse(rashiIndex, lagnaRashiIndex);
  }

  let boundaries: number[];
  if (system === 'SRIPATI') {
    // Bhava Sandhi (start of house i) is the angular midpoint between cusp[i-1] and cusp[i]
    boundaries = cusps.map((cusp, i) => {
      const prev = cusps[(i + 11) % 12];
      const diff = normalizeLongitude(cusp - prev);
      return normalizeLongitude(prev + diff / 2);
    });
  } else {
    boundaries = cusps.map(normalizeLongitude);
  }

  for (let i = 0; i < 12; i++) {
    const start = boundaries[i];
    const end = boundaries[(i + 1) % 12];
    if (start < end) {
      if (lon >= start && lon < end) return i + 1;
    } else {
      // Wraps around 360 -> 0
      if (lon >= start || lon < end) return i + 1;
    }
  }
  return 1;
}

/** D9 Navamsha Mapping Algorithm (Section 4.2) */
export function getD9Rashi(siderealLongitude: number): number {
  const lon = normalizeLongitude(siderealLongitude);
  const { rashiIndex: R, degreeInRashi } = getRashiInfo(lon);
  const nIdx = Math.min(8, Math.max(0, Math.floor(degreeInRashi / (30 / 9))));

  // Movable (1,4,7,10), Fixed (2,5,8,11), Dual (3,6,9,12)
  if (R % 3 === 1) {
    return ((R - 1 + nIdx) % 12) + 1;
  }
  if (R % 3 === 2) {
    return ((R - 1 + 8 + nIdx) % 12) + 1;
  }
  return ((R - 1 + 4 + nIdx) % 12) + 1;
}

/** D10 Dashamsha Mapping Algorithm (Section 4.2) */
export function getD10Rashi(siderealLongitude: number): number {
  const lon = normalizeLongitude(siderealLongitude);
  const { rashiIndex: R, degreeInRashi } = getRashiInfo(lon);
  const dIdx = Math.min(9, Math.max(0, Math.floor(degreeInRashi / 3.0)));
  const isOdd = R % 2 === 1;
  return isOdd ? ((R - 1 + dIdx) % 12) + 1 : ((R - 1 + 8 + dIdx) % 12) + 1;
}

/** D24 Chaturvimshamsha (Siddhamsa) Mapping Algorithm (Section 4.2) */
export function getD24Rashi(siderealLongitude: number): number {
  const lon = normalizeLongitude(siderealLongitude);
  const { rashiIndex: R, degreeInRashi } = getRashiInfo(lon);
  const sIdx = Math.min(23, Math.max(0, Math.floor(degreeInRashi / 1.25)));
  const isOdd = R % 2 === 1;
  return isOdd ? ((5 - 1 + sIdx) % 12) + 1 : ((4 - 1 + sIdx) % 12) + 1;
}

/** D7 Saptamsha Mapping Algorithm (Section 4.2) */
export function getD7Rashi(siderealLongitude: number): number {
  const lon = normalizeLongitude(siderealLongitude);
  const { rashiIndex: R, degreeInRashi } = getRashiInfo(lon);
  const sapIdx = Math.min(6, Math.max(0, Math.floor(degreeInRashi / (30 / 7))));
  const isOdd = R % 2 === 1;
  return isOdd ? ((R - 1 + sapIdx) % 12) + 1 : ((R - 1 + 6 + sapIdx) % 12) + 1;
}

export function buildEmptyRashiMap(): Record<number, string[]> {
  const map: Record<number, string[]> = {};
  for (let i = 1; i <= 12; i++) {
    map[i] = [];
  }
  return map;
}

export function computeVargaTables(
  ascendantLongitude: number,
  planets: Array<{ planet: string; longitude: number }>,
): {
  D1: Record<number, string[]>;
  D9: Record<number, string[]>;
  D10: Record<number, string[]>;
  D24: Record<number, string[]>;
  D7: Record<number, string[]>;
} {
  const D1 = buildEmptyRashiMap();
  const D9 = buildEmptyRashiMap();
  const D10 = buildEmptyRashiMap();
  const D24 = buildEmptyRashiMap();
  const D7 = buildEmptyRashiMap();

  D1[getRashiInfo(ascendantLongitude).rashiIndex].push('Lagna');
  D9[getD9Rashi(ascendantLongitude)].push('Lagna');
  D10[getD10Rashi(ascendantLongitude)].push('Lagna');
  D24[getD24Rashi(ascendantLongitude)].push('Lagna');
  D7[getD7Rashi(ascendantLongitude)].push('Lagna');

  for (const p of planets) {
    D1[getRashiInfo(p.longitude).rashiIndex].push(p.planet);
    D9[getD9Rashi(p.longitude)].push(p.planet);
    D10[getD10Rashi(p.longitude)].push(p.planet);
    D24[getD24Rashi(p.longitude)].push(p.planet);
    D7[getD7Rashi(p.longitude)].push(p.planet);
  }

  return { D1, D9, D10, D24, D7 };
}
