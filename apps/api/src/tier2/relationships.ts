import {
  RASHIS,
  type DignityLabel,
  type FunctionalPlanetRole,
  type PlanetName,
  type RawPlanetPosition,
  type SevenPlanetName,
} from '@jyotisham/contracts';
import { getRashiInfo } from './vargas.js';

export const SEVEN_PLANETS: readonly SevenPlanetName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

type NaturalRelation = 'FRIEND' | 'NEUTRAL' | 'ENEMY';

/** Classical Naisargika Maitri (Natural Friendship) per BPHS Ch. 3 */
export const NATURAL_FRIENDSHIP: Record<SevenPlanetName, Record<SevenPlanetName, NaturalRelation>> = {
  Sun: { Sun: 'FRIEND', Moon: 'FRIEND', Mars: 'FRIEND', Mercury: 'NEUTRAL', Jupiter: 'FRIEND', Venus: 'ENEMY', Saturn: 'ENEMY' },
  Moon: { Sun: 'FRIEND', Moon: 'FRIEND', Mars: 'NEUTRAL', Mercury: 'FRIEND', Jupiter: 'NEUTRAL', Venus: 'NEUTRAL', Saturn: 'NEUTRAL' },
  Mars: { Sun: 'FRIEND', Moon: 'FRIEND', Mars: 'FRIEND', Mercury: 'ENEMY', Jupiter: 'FRIEND', Venus: 'NEUTRAL', Saturn: 'NEUTRAL' },
  Mercury: { Sun: 'FRIEND', Moon: 'ENEMY', Mars: 'NEUTRAL', Mercury: 'FRIEND', Jupiter: 'NEUTRAL', Venus: 'FRIEND', Saturn: 'NEUTRAL' },
  Jupiter: { Sun: 'FRIEND', Moon: 'FRIEND', Mars: 'FRIEND', Mercury: 'ENEMY', Jupiter: 'FRIEND', Venus: 'ENEMY', Saturn: 'NEUTRAL' },
  Venus: { Sun: 'ENEMY', Moon: 'ENEMY', Mars: 'NEUTRAL', Mercury: 'FRIEND', Jupiter: 'NEUTRAL', Venus: 'FRIEND', Saturn: 'FRIEND' },
  Saturn: { Sun: 'ENEMY', Moon: 'ENEMY', Mars: 'ENEMY', Mercury: 'FRIEND', Jupiter: 'NEUTRAL', Venus: 'FRIEND', Saturn: 'FRIEND' },
};

export interface DignityRuleSpec {
  exaltSign: number;
  deepExaltDeg: number;
  debilitSign: number;
  deepDebilDeg: number;
  moolSign: number;
  moolStart: number;
  moolEnd: number;
  ownSigns: number[];
}

/** Dignities & Deep Exaltation Table (Section 4.4) */
export const DIGNITY_TABLE: Record<SevenPlanetName, DignityRuleSpec> = {
  Sun: { exaltSign: 1, deepExaltDeg: 10, debilitSign: 7, deepDebilDeg: 10, moolSign: 5, moolStart: 0, moolEnd: 20, ownSigns: [5] },
  Moon: { exaltSign: 2, deepExaltDeg: 3, debilitSign: 8, deepDebilDeg: 3, moolSign: 2, moolStart: 3, moolEnd: 30, ownSigns: [4] },
  Mars: { exaltSign: 10, deepExaltDeg: 28, debilitSign: 4, deepDebilDeg: 28, moolSign: 1, moolStart: 0, moolEnd: 12, ownSigns: [1, 8] },
  Mercury: { exaltSign: 6, deepExaltDeg: 15, debilitSign: 12, deepDebilDeg: 15, moolSign: 6, moolStart: 15, moolEnd: 20, ownSigns: [3, 6] },
  Jupiter: { exaltSign: 4, deepExaltDeg: 5, debilitSign: 10, deepDebilDeg: 5, moolSign: 9, moolStart: 0, moolEnd: 10, ownSigns: [9, 12] },
  Venus: { exaltSign: 12, deepExaltDeg: 27, debilitSign: 6, deepDebilDeg: 27, moolSign: 7, moolStart: 0, moolEnd: 15, ownSigns: [2, 7] },
  Saturn: { exaltSign: 7, deepExaltDeg: 20, debilitSign: 1, deepDebilDeg: 20, moolSign: 11, moolStart: 0, moolEnd: 20, ownSigns: [10, 11] },
};

export function angularDistance(lonA: number, lonB: number): number {
  const diff = Math.abs(lonA - lonB) % 360;
  return Math.min(diff, 360 - diff);
}

export function isPlanetCombust(
  planet: PlanetName,
  planetLon: number,
  sunLon: number,
  isRetrograde: boolean,
): boolean {
  if (planet === 'Sun' || planet === 'Rahu' || planet === 'Ketu') return false;
  const dist = angularDistance(planetLon, sunLon);
  switch (planet) {
    case 'Moon':
      return dist < 12;
    case 'Mars':
      return dist < 17;
    case 'Mercury':
      return dist < (isRetrograde ? 12 : 14);
    case 'Jupiter':
      return dist < 11;
    case 'Venus':
      return dist < (isRetrograde ? 8 : 10);
    case 'Saturn':
      return dist < 15;
  }
}

/** Planetary War (Graha Yuddha): non-luminaries within 1.0 deg; higher ecliptic latitude wins */
export function evaluatePlanetaryWars(
  planets: RawPlanetPosition[],
): Map<PlanetName, { result: 'VICTOR' | 'DEFEATED'; opponent: PlanetName }> {
  const warriors = planets.filter((p) =>
    (['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as PlanetName[]).includes(p.planet),
  );
  const warMap = new Map<PlanetName, { result: 'VICTOR' | 'DEFEATED'; opponent: PlanetName }>();

  for (let i = 0; i < warriors.length; i++) {
    for (let j = i + 1; j < warriors.length; j++) {
      const a = warriors[i];
      const b = warriors[j];
      if (angularDistance(a.longitude, b.longitude) < 1.0) {
        if (a.latitude >= b.latitude) {
          warMap.set(a.planet, { result: 'VICTOR', opponent: b.planet });
          warMap.set(b.planet, { result: 'DEFEATED', opponent: a.planet });
        } else {
          warMap.set(b.planet, { result: 'VICTOR', opponent: a.planet });
          warMap.set(a.planet, { result: 'DEFEATED', opponent: b.planet });
        }
      }
    }
  }
  return warMap;
}

/** Panchadha Maitri (5-Fold Friendship Matrix) */
export function computePanchadhaMaitriMatrix(
  rashiByPlanet: Record<SevenPlanetName, number>,
): Record<SevenPlanetName, Record<SevenPlanetName, DignityLabel>> {
  const matrix = {} as Record<SevenPlanetName, Record<SevenPlanetName, DignityLabel>>;
  const tempFriendOffsets = new Set([2, 3, 4, 10, 11, 12]);

  for (const pA of SEVEN_PLANETS) {
    matrix[pA] = {} as Record<SevenPlanetName, DignityLabel>;
    for (const pB of SEVEN_PLANETS) {
      if (pA === pB) {
        matrix[pA][pB] = 'Own';
        continue;
      }
      const relPos = ((rashiByPlanet[pB] - rashiByPlanet[pA] + 12) % 12) + 1;
      const isTempFriend = tempFriendOffsets.has(relPos);
      const nat = NATURAL_FRIENDSHIP[pA][pB];

      if (nat === 'FRIEND') {
        matrix[pA][pB] = isTempFriend ? 'Great Friend' : 'Neutral';
      } else if (nat === 'NEUTRAL') {
        matrix[pA][pB] = isTempFriend ? 'Friend' : 'Enemy';
      } else {
        matrix[pA][pB] = isTempFriend ? 'Neutral' : 'Great Enemy';
      }
    }
  }

  return matrix;
}

export function evaluatePlanetDignity(
  planet: PlanetName,
  longitude: number,
  maitriMatrix: Record<SevenPlanetName, Record<SevenPlanetName, DignityLabel>>,
): DignityLabel {
  const { rashiIndex, degreeInRashi, rashi } = getRashiInfo(longitude);

  if (planet === 'Rahu') {
    if (rashiIndex === 2 || rashiIndex === 3) return 'Exalted';
    if (rashiIndex === 8 || rashiIndex === 9) return 'Debilitated';
    if (rashiIndex === 11) return 'Own';
    return NATURAL_FRIENDSHIP.Saturn[rashi.ruler] === 'FRIEND'
      ? 'Friend'
      : NATURAL_FRIENDSHIP.Saturn[rashi.ruler] === 'ENEMY'
        ? 'Enemy'
        : 'Neutral';
  }
  if (planet === 'Ketu') {
    if (rashiIndex === 8 || rashiIndex === 9) return 'Exalted';
    if (rashiIndex === 2 || rashiIndex === 3) return 'Debilitated';
    if (rashiIndex === 8 || rashiIndex === 12) return 'Own';
    return NATURAL_FRIENDSHIP.Mars[rashi.ruler] === 'FRIEND'
      ? 'Friend'
      : NATURAL_FRIENDSHIP.Mars[rashi.ruler] === 'ENEMY'
        ? 'Enemy'
        : 'Neutral';
  }

  const spec = DIGNITY_TABLE[planet];

  if (planet === 'Moon') {
    if (rashiIndex === 2) {
      return degreeInRashi <= 3 ? 'Exalted' : 'Moolatrikona';
    }
    if (rashiIndex === 8) return 'Debilitated';
    if (rashiIndex === 4) return 'Own';
  } else if (planet === 'Mercury') {
    if (rashiIndex === 6) {
      if (degreeInRashi <= 15) return 'Exalted';
      if (degreeInRashi <= 20) return 'Moolatrikona';
      return 'Own';
    }
    if (rashiIndex === 12) return 'Debilitated';
    if (rashiIndex === 3) return 'Own';
  } else {
    if (rashiIndex === spec.exaltSign) return 'Exalted';
    if (rashiIndex === spec.debilitSign) return 'Debilitated';
    if (rashiIndex === spec.moolSign && degreeInRashi >= spec.moolStart && degreeInRashi <= spec.moolEnd) {
      return 'Moolatrikona';
    }
    if (spec.ownSigns.includes(rashiIndex)) return 'Own';
  }

  return maitriMatrix[planet][rashi.ruler];
}

export function computeParasharaAspects(
  planet: PlanetName,
  house: number,
  includeRahuKetuAspects: boolean = true,
): number[] {
  const aspectAt = (offset: number): number => ((house - 1 + offset - 1) % 12) + 1;
  const targets = [aspectAt(7)];

  if (planet === 'Mars') {
    targets.push(aspectAt(4), aspectAt(8));
  } else if (planet === 'Jupiter') {
    targets.push(aspectAt(5), aspectAt(9));
  } else if (planet === 'Saturn') {
    targets.push(aspectAt(3), aspectAt(10));
  } else if ((planet === 'Rahu' || planet === 'Ketu') && includeRahuKetuAspects) {
    targets.push(aspectAt(5), aspectAt(9));
  }

  return Array.from(new Set(targets)).sort((a, b) => a - b);
}

/** Functional classification of each planet by Lagna Rashi (Section 4.4) */
export function computeFunctionalRoles(lagnaRashiIndex: number): FunctionalPlanetRole[] {
  const lordHouses = new Map<SevenPlanetName, number[]>();
  for (const p of SEVEN_PLANETS) lordHouses.set(p, []);

  for (let house = 1; house <= 12; house++) {
    const signIndex = ((lagnaRashiIndex - 1 + (house - 1)) % 12) + 1;
    const ruler = RASHIS[signIndex - 1].ruler;
    lordHouses.get(ruler)?.push(house);
  }

  const kendras = new Set([4, 7, 10]); // Strict Kendra excluding 1 for pure Yogakaraka check
  const trikonas = new Set([1, 5, 9]);
  const nonLagnaTrikonas = new Set([5, 9]);
  const dusthanas = new Set([6, 8, 12]);

  return SEVEN_PLANETS.map((planet) => {
    const houses = lordHouses.get(planet) ?? [];
    const rulesKendra = houses.some((h) => kendras.has(h));
    const rulesNonLagnaTrikona = houses.some((h) => nonLagnaTrikonas.has(h));
    const rulesTrikona = houses.some((h) => trikonas.has(h));
    const rulesDusthana = houses.some((h) => dusthanas.has(h));
    const isMaraka = houses.some((h) => h === 2 || h === 7);

    // Classic Yogakaraka: rules BOTH a Kendra (4,7,10) and a Trikona (5,9) — e.g. Mars (Cancer/Leo), Saturn (Taurus/Libra), Venus (Capricorn/Aquarius)
    const isYogakaraka = rulesKendra && rulesNonLagnaTrikona;

    let functionalRole: FunctionalPlanetRole['functionalRole'] = 'Neutral';
    if (isYogakaraka) {
      functionalRole = 'Yogakaraka';
    } else if (rulesTrikona) {
      functionalRole = 'Benefic';
    } else if (rulesDusthana && !rulesKendra) {
      functionalRole = 'Malefic';
    } else if (isMaraka && !rulesTrikona) {
      functionalRole = 'Maraka';
    }

    return {
      planet,
      lordOfHouses: houses,
      functionalRole,
      isYogakaraka,
      isMaraka,
    };
  });
}
