import {
  RASHIS,
  type ChartSnapshot,
  type DignityLabel,
  type GocharaResult,
  type PlanetName,
  type RawEphemerisOutput,
  type SevenPlanetName,
  type TransitPlanetResult,
} from '@jyotisham/contracts';
import { getRashiInfo } from './vargas.js';
import {
  SEVEN_PLANETS,
  computePanchadhaMaitriMatrix,
  computeParasharaAspects,
  evaluatePlanetDignity,
} from './relationships.js';
import { getNakshatraPada } from './panchanga.js';

// Phaladeepika 26.2–8, counted from the natal Moon. Nodes are additional conventions.
const GOCHARA_GOOD_HOUSES: Record<string, number[]> = {
  Sun:     [3, 6, 10, 11],
  Moon:    [1, 3, 6, 7, 10, 11],
  Mars:    [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus:   [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn:  [3, 6, 11],
  Rahu:    [3, 6, 10, 11],
  Ketu:    [3, 6, 11],
};

// Vedha: for each planet, which houses obstruct which good house (Phaladeepika Ch. 26)
// Format: goodHouse -> obstructingHouse
const GOCHARA_VEDHA: Record<string, Record<number, number>> = {
  Sun:     { 3: 9, 6: 12, 10: 4, 11: 5 },
  Moon:    { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Mars:    { 3: 12, 6: 9, 11: 5 },
  Mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  // Verse 26.8 lists the 12th before the 11th, with Vedha in the 6th and 3rd.
  Venus:   { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 3, 12: 6 },
  Saturn:  { 3: 12, 6: 9, 11: 5 },
  Rahu:    { 3: 12, 6: 9, 10: 4, 11: 5 },
  Ketu:    { 3: 12, 6: 9, 11: 5 },
};

function isVedhaExemptPair(p1: PlanetName, p2: PlanetName): boolean {
  return (
    (p1 === 'Sun' && p2 === 'Saturn') ||
    (p1 === 'Saturn' && p2 === 'Sun') ||
    (p1 === 'Moon' && p2 === 'Mercury') ||
    (p1 === 'Mercury' && p2 === 'Moon')
  );
}

function getHouseFromMoon(transitRashiIdx: number, moonRashiIdx: number): number {
  return ((transitRashiIdx - moonRashiIdx + 12) % 12) + 1;
}

function getHouseFromLagna(transitRashiIdx: number, lagnaRashiIdx: number): number {
  return ((transitRashiIdx - lagnaRashiIdx + 12) % 12) + 1;
}

export function computeGochara(
  snapshot: ChartSnapshot,
  transitRaw: RawEphemerisOutput,
  transitDate: string,
): GocharaResult {
  const natalMoon = snapshot.grahas.find((g) => g.planet === 'Moon');
  if (!natalMoon) throw new Error('Natal Moon position missing from snapshot');

  const natalMoonRashiIdx = natalMoon.rashiIndex;
  const natalLagnaRashiIdx = snapshot.lagna.rashiIndex;

  // Temporary friendship depends on the positions at the time of transit.
  const transitSigns = {} as Record<SevenPlanetName, number>;
  for (const planet of SEVEN_PLANETS) {
    const position = transitRaw.planets.find((p) => p.planet === planet);
    if (!position) throw new Error(`Transit positions missing ${planet}`);
    transitSigns[planet] = getRashiInfo(position.longitude).rashiIndex;
  }
  const maitriMatrix = computePanchadhaMaitriMatrix(transitSigns);

  const results: TransitPlanetResult[] = [];

  for (const rawP of transitRaw.planets) {
    const { rashiIndex: trRashiIdx, rashi: trRashiDef } = getRashiInfo(rawP.longitude);
    const houseFromMoon = getHouseFromMoon(trRashiIdx, natalMoonRashiIdx);
    const houseFromLagna = getHouseFromLagna(trRashiIdx, natalLagnaRashiIdx);
    const nakData = getNakshatraPada(rawP.longitude);
    // True lunar nodes, unlike mean nodes, can move directly.
    const isRetrograde = rawP.speedLongitude < 0;

    // Dignity in transit sign
    const dignity: DignityLabel = evaluatePlanetDignity(
      rawP.planet,
      rawP.longitude,
      maitriMatrix,
    );

    // Gochara auspiciousness
    const goodHouses = GOCHARA_GOOD_HOUSES[rawP.planet] ?? [];
    const isAuspicious = goodHouses.includes(houseFromMoon);

    // Vedha detection: check if another planet is in the vedha obstructing house
    const vedhaMap = GOCHARA_VEDHA[rawP.planet] ?? {};
    const obstructingHouse = vedhaMap[houseFromMoon];
    let hasVedha = false;
    let vedhaObstructor: PlanetName | undefined;
    if (isAuspicious && obstructingHouse !== undefined) {
      for (const other of transitRaw.planets) {
        if (other.planet === rawP.planet || isVedhaExemptPair(rawP.planet, other.planet)) continue;
        const { rashiIndex: otherRashi } = getRashiInfo(other.longitude);
        const otherHouseFromMoon = getHouseFromMoon(otherRashi, natalMoonRashiIdx);
        if (otherHouseFromMoon === obstructingHouse) {
          hasVedha = true;
          vedhaObstructor = other.planet;
          break;
        }
      }
    }

    // Quality
    let quality: 'shubha' | 'madhya' | 'ashubha';
    if (isAuspicious && !hasVedha) {
      quality = 'shubha';
    } else if (isAuspicious && hasVedha) {
      quality = 'madhya';
    } else {
      quality = 'ashubha';
    }

    // Description
    const houseLabel = `${houseFromMoon}${['st','nd','rd'][houseFromMoon-1] ?? 'th'}`;
    let description = `${rawP.planet} transits ${houseLabel} from natal Moon (${RASHIS[natalMoonRashiIdx-1].sanskritName})`;
    if (isAuspicious) {
      description += ' — favourable';
      if (hasVedha) description += `, but Vedha from ${vedhaObstructor ?? 'another planet'}`;
    } else {
      description += ' — unfavourable';
    }

    // Natal conjunctions (planets in same transit Rashi in natal chart)
    const natalConjunctions = snapshot.grahas
      .filter((g) => g.rashiIndex === trRashiIdx && g.planet !== rawP.planet)
      .map((g) => g.planet);

    // Natal aspects this transit planet casts (Parashara Drishti houses containing natal planets)
    const aspectedLagnaHouses = computeParasharaAspects(
      rawP.planet,
      houseFromLagna,
      snapshot.config.includeRahuKetuAspects ?? true,
    );
    const natalAspects = aspectedLagnaHouses.filter((targetHouse) =>
      snapshot.grahas.some((g) => g.house === targetHouse),
    );

    results.push({
      planet: rawP.planet,
      transitLongitude: Number(rawP.longitude.toFixed(6)),
      transitRashi: trRashiDef.englishName,
      transitRashiIndex: trRashiIdx,
      transitNakshatra: nakData.nakshatra.name,
      transitHouseFromLagna: houseFromLagna,
      transitHouseFromMoon: houseFromMoon,
      isRetrograde,
      dignity,
      gochara: { isAuspicious, hasVedha, vedhaObstructor, quality, description },
      natalConjunctions,
      natalAspects,
    });
  }

  // Overall quality: majority vote
  const shubhaCount = results.filter((r) => r.gochara.quality === 'shubha').length;
  const ashubhaCount = results.filter((r) => r.gochara.quality === 'ashubha').length;
  const overallQuality: 'shubha' | 'madhya' | 'ashubha' =
    shubhaCount > ashubhaCount + 2
      ? 'shubha'
      : ashubhaCount > shubhaCount + 2
        ? 'ashubha'
        : 'madhya';

  const summary = `On ${transitDate}: ${shubhaCount} planets in favourable Gochara, ${ashubhaCount} unfavourable. Overall: ${overallQuality}.`;

  return {
    chartId: snapshot.id,
    transitDate,
    natalMoonRashi: RASHIS[natalMoonRashiIdx - 1].englishName,
    natalMoonRashiIndex: natalMoonRashiIdx,
    natalLagnaRashiIndex: natalLagnaRashiIdx,
    planets: results,
    overallQuality,
    summary,
  };
}
