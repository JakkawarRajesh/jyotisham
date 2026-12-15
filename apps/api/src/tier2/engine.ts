import {
  type CalculationConfig,
  type ChartSnapshot,
  type GrahaPosition,
  type NormalizedBirthInput,
  type RawEphemerisOutput,
  type RawHouseOutput,
  type SevenPlanetName,
  type YogaMatch,
} from '@jyotisham/contracts';
import { computeJanmaPanchanga, getNakshatraPada } from './panchanga.js';
import {
  computeVargaTables,
  getBhavaChalitHouse,
  getD9Rashi,
  getRashiInfo,
  getWholeSignHouse,
} from './vargas.js';
import {
  SEVEN_PLANETS,
  computeFunctionalRoles,
  computePanchadhaMaitriMatrix,
  computeParasharaAspects,
  evaluatePlanetDignity,
  evaluatePlanetaryWars,
  isPlanetCombust,
} from './relationships.js';
import { computeAshtakavarga, computeShadbala } from './strength.js';
import { ALL_YOGA_EVALUATORS } from './yogas.js';
import { computeVimshottariDashas, computeAshtottariDashas, isAshtottariApplicable } from './dasha.js';

/**
 * Pure Tier 2 (Shastra Rule Engine) pipeline:
 * Transforms verified Tier 1 Ganita coordinates into a complete, reproducible ChartSnapshot.
 */
export function buildChartSnapshot(params: {
  chartId: string;
  input: NormalizedBirthInput;
  config: CalculationConfig;
  raw: RawEphemerisOutput;
  houses: RawHouseOutput;
  createdAt?: string;
}): ChartSnapshot {
  const { chartId, input, config, raw, houses, createdAt } = params;

  const lagnaRashiInfo = getRashiInfo(raw.ascendantLongitude);
  const lagnaNak = getNakshatraPada(raw.ascendantLongitude);
  const sunRaw = raw.planets.find((p) => p.planet === 'Sun');
  const moonRaw = raw.planets.find((p) => p.planet === 'Moon');
  if (!sunRaw || !moonRaw) {
    throw new Error('Tier 1 output missing Sun or Moon');
  }

  const rashiBySevenPlanet = {} as Record<SevenPlanetName, number>;
  for (const p of SEVEN_PLANETS) {
    const rawP = raw.planets.find((item) => item.planet === p);
    if (!rawP) throw new Error(`Tier 1 output missing ${p}`);
    rashiBySevenPlanet[p] = getRashiInfo(rawP.longitude).rashiIndex;
  }

  const maitriMatrix = computePanchadhaMaitriMatrix(rashiBySevenPlanet);
  const warMap = evaluatePlanetaryWars(raw.planets);
  const includeRahuKetuAspects = config.includeRahuKetuAspects ?? true;

  const grahas: GrahaPosition[] = raw.planets.map((rawP) => {
    const { rashiIndex, degreeInRashi, rashi } = getRashiInfo(rawP.longitude);
    const house = getWholeSignHouse(rashiIndex, lagnaRashiInfo.rashiIndex);
    const bhavaChalitHouse = getBhavaChalitHouse(
      rawP.longitude,
      houses.cusps,
      config.houseSystem,
      lagnaRashiInfo.rashiIndex,
    );
    const nak = getNakshatraPada(rawP.longitude);
    // The true lunar nodes can briefly move direct, unlike the mean nodes.
    const isRetrograde = rawP.speedLongitude < 0;
    const isCombust = isPlanetCombust(rawP.planet, rawP.longitude, sunRaw.longitude, isRetrograde);
    const dignity = evaluatePlanetDignity(rawP.planet, rawP.longitude, maitriMatrix);
    const isVargottama = rashiIndex === getD9Rashi(rawP.longitude);
    const aspectsCast = computeParasharaAspects(rawP.planet, house, includeRahuKetuAspects);
    const war = warMap.get(rawP.planet);

    return {
      planet: rawP.planet,
      // Date lookup and strength calculations reuse these coordinates. Round only
      // in display components so a point cannot move across a sign or pada.
      longitude: rawP.longitude,
      latitude: Number(rawP.latitude.toFixed(6)),
      rashi: rashi.englishName,
      rashiIndex,
      degreeInRashi,
      house,
      bhavaChalitHouse,
      nakshatra: nak.nakshatra.name,
      nakshatraIndex: nak.nakshatraIndex,
      pada: nak.pada,
      nakshatraLord: nak.nakshatra.dashaLord,
      speed: Number(rawP.speedLongitude.toFixed(6)),
      isRetrograde,
      isCombust,
      dignity,
      isVargottama,
      aspectsCast,
      isPlanetWar: Boolean(war),
      planetWarResult: war?.result,
      planetWarOpponent: war?.opponent,
    };
  });

  const panchanga = computeJanmaPanchanga(input, raw);
  const vargas = computeVargaTables(raw.ascendantLongitude, raw.planets);

  const bhavaChalit: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) bhavaChalit[h] = [];
  bhavaChalit[1].push('Lagna');
  for (const g of grahas) {
    bhavaChalit[g.bhavaChalitHouse].push(g.planet);
  }

  const functionalRoles = computeFunctionalRoles(lagnaRashiInfo.rashiIndex);
  const shadbala = computeShadbala({
    input,
    raw,
    grahas,
    maitriMatrix,
    varaRuler: panchanga.vara.planetRuler,
    houseCusps: houses.cusps,
  });

  const ashtakavarga = computeAshtakavarga({
    ...rashiBySevenPlanet,
    Lagna: lagnaRashiInfo.rashiIndex,
  });

  const dashas = computeVimshottariDashas(
    moonRaw.longitude,
    input.utcIso,
    config.dashaYearDays,
    'PD',
  );

  // Ashtottari Dasha (BPHS Ch. 46) — only when applicable
  const rahuGraha = grahas.find((g) => g.planet === 'Rahu');
  const ashtottariApplicable = rahuGraha
    ? isAshtottariApplicable(lagnaRashiInfo.rashiIndex, rahuGraha.house)
    : false;
  const dashas2 = ashtottariApplicable
    ? computeAshtottariDashas(moonRaw.longitude, input.utcIso, config.dashaYearDays, 'AD')
    : undefined;

  const snapshot: ChartSnapshot = {
    id: chartId,
    birthInput: { ...input, id: chartId },
    config,
    julianDayUt: raw.julianDayUt,
    ayanamsaValue: Number(raw.ayanamsaValue.toFixed(6)),
    sunrise: raw.sunriseIso,
    sunset: raw.sunsetIso,
    isMinor: input.isMinor,
    highLatitudeWarning: houses.highLatitudeWarning,
    panchanga,
    lagna: {
      rashi: lagnaRashiInfo.rashi.englishName,
      rashiIndex: lagnaRashiInfo.rashiIndex,
      degree: raw.ascendantLongitude,
      degreeInRashi: lagnaRashiInfo.degreeInRashi,
      nakshatra: lagnaNak.nakshatra.name,
      nakshatraIndex: lagnaNak.nakshatraIndex,
      pada: lagnaNak.pada,
      lord: lagnaRashiInfo.rashi.ruler,
    },
    grahas,
    vargas,
    bhavaChalit,
    houseCusps: houses.cusps.map((c) => Number(c.toFixed(6))),
    functionalRoles,
    maitriMatrix,
    shadbala,
    ashtakavarga,
    dashas,
    dashas2,
    ashtottariApplicable,
    yogas: [],
    createdAt: createdAt ?? new Date().toISOString(),
  };

  const yogas: YogaMatch[] = ALL_YOGA_EVALUATORS.map((evalFn) => evalFn(snapshot)).filter(
    (y): y is YogaMatch => y !== null,
  );

  return {
    ...snapshot,
    yogas,
  };
}
