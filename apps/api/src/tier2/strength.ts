import { DateTime } from 'luxon';
import {
  MINIMUM_SHADBALA_RUPAS,
  type DignityLabel,
  type GrahaPosition,
  type NormalizedBirthInput,
  type RawEphemerisOutput,
  type SevenPlanetName,
  type ShadbalaMetric,
} from '@jyotisham/contracts';
import { normalizeLongitude } from './panchanga.js';
import { getD7Rashi, getD9Rashi, getD10Rashi, getD24Rashi, getRashiInfo } from './vargas.js';
import {
  DIGNITY_TABLE,
  SEVEN_PLANETS,
  angularDistance,
  evaluatePlanetDignity,
} from './relationships.js';

const NAISARGIKA_BALA: Record<SevenPlanetName, number> = {
  Sun: 60.0,
  Moon: 51.43,
  Venus: 42.86,
  Jupiter: 34.29,
  Mercury: 25.71,
  Mars: 17.14,
  Saturn: 8.57,
};

function getD2HoraRashi(lon: number): number {
  const { rashiIndex, degreeInRashi } = getRashiInfo(lon);
  const isOdd = rashiIndex % 2 === 1;
  const firstHalf = degreeInRashi < 15;
  // Leo (5) for Sun Hora, Cancer (4) for Moon Hora
  return (isOdd ? firstHalf : !firstHalf) ? 5 : 4;
}

function getD3DrekkanaRashi(lon: number): number {
  const { rashiIndex, degreeInRashi } = getRashiInfo(lon);
  const part = Math.min(2, Math.floor(degreeInRashi / 10));
  return ((rashiIndex - 1 + part * 4) % 12) + 1;
}

function getD12DwadasamshaRashi(lon: number): number {
  const { rashiIndex, degreeInRashi } = getRashiInfo(lon);
  const part = Math.min(11, Math.floor(degreeInRashi / 2.5));
  return ((rashiIndex - 1 + part) % 12) + 1;
}

function getD30TrimshamshaRashi(lon: number): number {
  const { rashiIndex, degreeInRashi } = getRashiInfo(lon);
  const isOdd = rashiIndex % 2 === 1;
  if (isOdd) {
    if (degreeInRashi < 5) return 1; // Aries (Mars)
    if (degreeInRashi < 10) return 11; // Aquarius (Saturn)
    if (degreeInRashi < 18) return 9; // Sagittarius (Jupiter)
    if (degreeInRashi < 25) return 3; // Gemini (Mercury)
    return 7; // Libra (Venus)
  } else {
    if (degreeInRashi < 5) return 2; // Taurus (Venus)
    if (degreeInRashi < 12) return 6; // Virgo (Mercury)
    if (degreeInRashi < 20) return 12; // Pisces (Jupiter)
    if (degreeInRashi < 25) return 10; // Capricorn (Saturn)
    return 8; // Scorpio (Mars)
  }
}

function saptavargajaScore(dignity: DignityLabel): number {
  switch (dignity) {
    case 'Exalted':
    case 'Moolatrikona':
      return 45;
    case 'Own':
      return 30;
    case 'Great Friend':
      return 22.5;
    case 'Friend':
      return 15;
    case 'Neutral':
      return 7.5;
    case 'Enemy':
      return 3.75;
    case 'Great Enemy':
    case 'Debilitated':
      return 1.875;
  }
}

const CHALDEAN_HORA_ORDER: readonly SevenPlanetName[] = [
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
  'Saturn',
  'Jupiter',
  'Mars',
] as const;

export function computeShadbala(params: {
  input: NormalizedBirthInput;
  raw: RawEphemerisOutput;
  grahas: GrahaPosition[];
  maitriMatrix: Record<SevenPlanetName, Record<SevenPlanetName, DignityLabel>>;
  varaRuler: SevenPlanetName;
  houseCusps: number[];
}): Record<SevenPlanetName, ShadbalaMetric> {
  const { input, raw, grahas, maitriMatrix, varaRuler, houseCusps } = params;
  const sun = grahas.find((g) => g.planet === 'Sun')!;
  const moon = grahas.find((g) => g.planet === 'Moon')!;

  const pakshaAngle = angularDistance(moon.longitude, sun.longitude); // 0..180
  const isWaxing = normalizeLongitude(moon.longitude - sun.longitude) < 180;

  // Solar day / night fractions for Nathonnatha, Tribhaga, and Hora Bala
  const birthDt = DateTime.fromISO(input.localIso);
  const riseDt = DateTime.fromISO(raw.sunriseIso);
  const setDt = DateTime.fromISO(raw.sunsetIso);
  const nextRiseDt = DateTime.fromISO(raw.nextSunriseIso);
  const prevRiseDt = DateTime.fromISO(raw.prevSunriseIso);

  const effectiveRise = raw.isBeforeSunrise ? prevRiseDt : riseDt;
  const effectiveNextRise = raw.isBeforeSunrise ? riseDt : nextRiseDt;
  const isDayBirth = !raw.isBeforeSunrise && birthDt < setDt;

  // Distance from local solar midnight in hours (0..12)
  const solarNoonMs = (riseDt.toMillis() + setDt.toMillis()) / 2;
  const solarMidnightMs = solarNoonMs + 12 * 3600 * 1000;
  const diffFromMidnightHrs = Math.abs(
    ((birthDt.toMillis() - solarMidnightMs) / 3600000 + 24) % 24 - 12,
  );
  const dayFactor = Math.min(1, Math.max(0, (12 - diffFromMidnightHrs) / 12)); // 1 at noon, 0 at midnight

  // Hora ruler (1 hour steps from Vedic sunrise)
  const hoursSinceVedicRise = Math.max(0, (birthDt.toMillis() - effectiveRise.toMillis()) / 3600000);
  const horaIndex = Math.floor(hoursSinceVedicRise);
  const varaStartIdx = CHALDEAN_HORA_ORDER.indexOf(varaRuler);
  const horaRuler = CHALDEAN_HORA_ORDER[(varaStartIdx + horaIndex) % 7];

  // Tribhaga ruler
  let tribhagaRuler: SevenPlanetName = 'Jupiter';
  if (isDayBirth) {
    const daySpan = Math.max(1, setDt.toMillis() - riseDt.toMillis());
    const frac = (birthDt.toMillis() - riseDt.toMillis()) / daySpan;
    tribhagaRuler = frac < 1 / 3 ? 'Mercury' : frac < 2 / 3 ? 'Sun' : 'Saturn';
  } else {
    const nightStart = raw.isBeforeSunrise ? prevRiseDt.plus({ hours: 12 }) : setDt;
    const nightSpan = Math.max(1, effectiveNextRise.toMillis() - nightStart.toMillis());
    const frac = Math.min(1, Math.max(0, (birthDt.toMillis() - nightStart.toMillis()) / nightSpan));
    tribhagaRuler = frac < 1 / 3 ? 'Moon' : frac < 2 / 3 ? 'Venus' : 'Mars';
  }

  const cusps12 = houseCusps.length === 12 ? houseCusps : Array.from({ length: 12 }, (_, i) => normalizeLongitude(raw.ascendantLongitude + i * 30));

  const result = {} as Record<SevenPlanetName, ShadbalaMetric>;

  for (const planet of SEVEN_PLANETS) {
    const g = grahas.find((item) => item.planet === planet)!;
    const spec = DIGNITY_TABLE[planet];

    // 1. Sthana Bala
    const deepDebilLon = (spec.debilitSign - 1) * 30 + spec.deepDebilDeg;
    // BPHS, Graha Bala: zero at deep debilitation, 60 at the opposite point.
    const uchchaBala = angularDistance(g.longitude, deepDebilLon) / 3;

    const vargaRashis = [
      g.rashiIndex,                           // 0: D1
      getD2HoraRashi(g.longitude),            // 1: D2
      getD3DrekkanaRashi(g.longitude),        // 2: D3
      getD7Rashi(g.longitude),               // 3: D7
      getD9Rashi(g.longitude),               // 4: D9
      getD12DwadasamshaRashi(g.longitude),   // 5: D12
      getD30TrimshamshaRashi(g.longitude),   // 6: D30
    ];
    // Saptavargaja Bala: D1,D2,D3,D7,D9,D12,D30 (7 vargas per BPHS Ch. 24)
    let saptavargajaBala = 0;
    for (let vIdx = 0; vIdx < vargaRashis.length; vIdx++) {
      const rashiLon = (vargaRashis[vIdx] - 1) * 30 + 15;
      const dig = vIdx === 0 ? g.dignity : evaluatePlanetDignity(planet, rashiLon, maitriMatrix);
      saptavargajaBala += saptavargajaScore(dig);
    }
    // Shad Varga Bala: D1,D2,D3,D9,D12,D30 (6 vargas — no D7)
    const shadVargaIndices = [0, 1, 2, 4, 5, 6];
    let shadVargaBala = 0;
    for (const vIdx of shadVargaIndices) {
      const rashiLon = (vargaRashis[vIdx] - 1) * 30 + 15;
      const dig = vIdx === 0 ? g.dignity : evaluatePlanetDignity(planet, rashiLon, maitriMatrix);
      shadVargaBala += saptavargajaScore(dig);
    }
    // Vimshopaka Bala: 5 available vargas (D1,D7,D9,D10,D24), weighted 6/1.5/3/1.5/1.5 and normalized to 0..20
    const d10Rashi = getD10Rashi(g.longitude);
    const d24Rashi = getD24Rashi(g.longitude);
    const vimshopakaDefs: Array<{ rashiIdx: number; weight: number; isDig1: boolean }> = [
      { rashiIdx: vargaRashis[0], weight: 6,   isDig1: true  }, // D1
      { rashiIdx: vargaRashis[3], weight: 1.5, isDig1: false }, // D7
      { rashiIdx: vargaRashis[4], weight: 3,   isDig1: false }, // D9
      { rashiIdx: d10Rashi,       weight: 1.5, isDig1: false }, // D10
      { rashiIdx: d24Rashi,       weight: 1.5, isDig1: false }, // D24
    ];
    const totalWeight = vimshopakaDefs.reduce((sum, d) => sum + d.weight, 0);
    let rawVimshopaka = 0;
    for (const def of vimshopakaDefs) {
      const rashiLon = (def.rashiIdx - 1) * 30 + 15;
      const dig = def.isDig1 ? g.dignity : evaluatePlanetDignity(planet, rashiLon, maitriMatrix);
      rawVimshopaka += def.weight * (saptavargajaScore(dig) / 45);
    }
    const vimshopakaBala = Math.min(
      20,
      Number(((rawVimshopaka / totalWeight) * 20).toFixed(2)),
    );

    const d9Rashi = vargaRashis[4];
    const prefersEven = planet === 'Moon' || planet === 'Venus';
    const d1Match = (g.rashiIndex % 2 === 0) === prefersEven ? 15 : 0;
    const d9Match = (d9Rashi % 2 === 0) === prefersEven ? 15 : 0;
    const ojayugmaBala = d1Match + d9Match;

    const kendradiBala =
      [1, 4, 7, 10].includes(g.house) ? 60 : [2, 5, 8, 11].includes(g.house) ? 30 : 15;

    const drekkanaPart = Math.min(2, Math.floor(g.degreeInRashi / 10));
    const drekkanaBala =
      ((planet === 'Sun' || planet === 'Mars' || planet === 'Jupiter') && drekkanaPart === 0) ||
      ((planet === 'Moon' || planet === 'Venus') && drekkanaPart === 1) ||
      ((planet === 'Mercury' || planet === 'Saturn') && drekkanaPart === 2)
        ? 15
        : 0;

    const sthanaBala = uchchaBala + saptavargajaBala + ojayugmaBala + kendradiBala + drekkanaBala;

    // 2. Dig Bala
    let powerlessCusp = cusps12[6]; // 7th cusp default (Sun/Moon/etc overridden below)
    if (planet === 'Mercury' || planet === 'Jupiter') powerlessCusp = cusps12[6]; // 7th
    else if (planet === 'Sun' || planet === 'Mars') powerlessCusp = cusps12[3]; // 4th
    else if (planet === 'Saturn') powerlessCusp = cusps12[0]; // 1st
    else powerlessCusp = cusps12[9]; // 10th for Moon/Venus
    const digBala = angularDistance(g.longitude, powerlessCusp) / 3;

    // 3. Kala Bala
    const nathonnathaBala =
      planet === 'Mercury'
        ? 60
        : planet === 'Sun' || planet === 'Jupiter' || planet === 'Venus'
          ? dayFactor * 60
          : (1 - dayFactor) * 60;

    const isNaturalBenefic = planet === 'Jupiter' || planet === 'Venus' || planet === 'Mercury';
    const pakshaBala =
      planet === 'Moon'
        ? (pakshaAngle / 180) * 60 * 2
        : isNaturalBenefic
          ? (pakshaAngle / 180) * 60
          : ((180 - pakshaAngle) / 180) * 60;

    const tribhagaBala = planet === 'Jupiter' || planet === tribhagaRuler ? 60 : 0;
    const varaBala = planet === varaRuler ? 45 : 0;
    const horaBala = planet === horaRuler ? 60 : 0;

    const tropLonRad = ((normalizeLongitude(g.longitude + raw.ayanamsaValue) * Math.PI) / 180);
    const declination = Math.asin(Math.sin(tropLonRad) * Math.sin((23.4393 * Math.PI) / 180)) * (180 / Math.PI);
    const northStrong = planet === 'Sun' || planet === 'Mars' || planet === 'Jupiter' || planet === 'Venus';
    const ayanaFactor = northStrong ? 24 + declination : 24 - declination;
    const ayanaBala = planet === 'Mercury' ? 30 : Math.min(60, Math.max(0, (ayanaFactor / 48) * 60));

    const kalaBala = nathonnathaBala + pakshaBala + tribhagaBala + varaBala + horaBala + ayanaBala;

    // 4. Cheshta Bala
    let cheshtaBala = 30;
    if (planet === 'Sun') {
      cheshtaBala = ayanaBala;
    } else if (planet === 'Moon') {
      cheshtaBala = (pakshaAngle / 180) * 60;
    } else if (g.isRetrograde) {
      cheshtaBala = 60;
    } else {
      const avgSpeed: Record<'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn', number> = {
        Mars: 0.52,
        Mercury: 1.38,
        Jupiter: 0.083,
        Venus: 1.2,
        Saturn: 0.033,
      };
      const ratio = Math.min(1.5, Math.abs(g.speed) / avgSpeed[planet]);
      cheshtaBala = Math.max(15, 60 - ratio * 25);
    }

    // 5. Naisargika Bala
    const naisargikaBala = NAISARGIKA_BALA[planet];

    // 6. Drik Bala
    let drikNet = 0;
    for (const other of SEVEN_PLANETS) {
      if (other === planet) continue;
      const otherG = grahas.find((x) => x.planet === other)!;
      if (otherG.aspectsCast.includes(g.house)) {
        const beneficAspect =
          other === 'Jupiter' ||
          other === 'Venus' ||
          other === 'Mercury' ||
          (other === 'Moon' && isWaxing);
        drikNet += beneficAspect ? 15 : -15;
      }
    }
    const drikBala = drikNet / 4;

    const totalVirupas = Number(
      (sthanaBala + digBala + kalaBala + cheshtaBala + naisargikaBala + drikBala).toFixed(2),
    );
    const totalRupas = Number((totalVirupas / 60).toFixed(2));
    const requiredRupas = MINIMUM_SHADBALA_RUPAS[planet];

    result[planet] = {
      totalRupas,
      totalVirupas,
      requiredRupas,
      isAdequate: totalRupas >= requiredRupas,
      components: {
        sthanaBala: Number(sthanaBala.toFixed(2)),
        digBala: Number(digBala.toFixed(2)),
        kalaBala: Number(kalaBala.toFixed(2)),
        cheshtaBala: Number(cheshtaBala.toFixed(2)),
        naisargikaBala: Number(naisargikaBala.toFixed(2)),
        drikBala: Number(drikBala.toFixed(2)),
        saptavargajaBala: Number(saptavargajaBala.toFixed(2)),
        shadVargaBala: Number(shadVargaBala.toFixed(2)),
      },
      vimshopakaBala,
    };
  }

  return result;
}

type AshtakavargaSource = SevenPlanetName | 'Lagna';

/**
 * Canonical BPHS Ch. 66-72 Ashtakavarga benefic bindu offsets (1..12 relative to source Rashi).
 * Totals strictly equal: Sun 48, Moon 49, Mars 39, Mercury 54, Jupiter 56, Venus 52, Saturn 39 (SAV = 337).
 */
const ASHTAKAVARGA_RULES: Record<SevenPlanetName, Record<AshtakavargaSource, readonly number[]>> = {
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  Mars: {
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  Mercury: {
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Venus: {
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

/**
 * Computes Bhinna Ashtakavarga (BAV) and Sarva Ashtakavarga (SAV) indexed by Rashi 0..11 (Aries..Pisces).
 * Also applies:
 *   1. Trikona Sodhana (BPHS Ch. 66) — subtract trine minimum from each trine group per planet BAV.
 *   2. Ekadhipatya Sodhana (BPHS Ch. 67) — reduce dual-ruler pairs in SAV.
 */
export function computeAshtakavarga(
  rashiBySource: Record<AshtakavargaSource, number>,
): {
  bav: Record<SevenPlanetName, number[]>;
  sav: number[];
  bavSodhita: Record<SevenPlanetName, number[]>;
  savSodhita: number[];
} {
  const bav = {} as Record<SevenPlanetName, number[]>;
  const sav = new Array<number>(12).fill(0);

  for (const targetPlanet of SEVEN_PLANETS) {
    const signCounts = new Array<number>(12).fill(0);
    const rules = ASHTAKAVARGA_RULES[targetPlanet];

    (Object.keys(rules) as AshtakavargaSource[]).forEach((source) => {
      const sourceRashi = rashiBySource[source]; // 1..12
      for (const offset of rules[source]) {
        const targetSignIdx0 = (sourceRashi - 1 + (offset - 1)) % 12;
        signCounts[targetSignIdx0] += 1;
        sav[targetSignIdx0] += 1;
      }
    });

    bav[targetPlanet] = signCounts;
  }

  // ── Trikona Sodhana (per-planet BAV reduction) ───────────────────────────
  const TRINE_GROUPS = [
    [0, 4, 8],  // Fire: Aries, Leo, Sagittarius
    [1, 5, 9],  // Earth: Taurus, Virgo, Capricorn
    [2, 6, 10], // Air: Gemini, Libra, Aquarius
    [3, 7, 11], // Water: Cancer, Scorpio, Pisces
  ];

  const bavSodhita = {} as Record<SevenPlanetName, number[]>;
  for (const planet of SEVEN_PLANETS) {
    const reduced = [...bav[planet]];
    for (const trineIndices of TRINE_GROUPS) {
      const minVal = Math.min(...trineIndices.map((i) => reduced[i]));
      for (const i of trineIndices) {
        reduced[i] = Math.max(0, reduced[i] - minVal);
      }
    }
    bavSodhita[planet] = reduced;
  }

  // ── Ekadhipatya Sodhana (BPHS Ch. 67 per-planet dual-ruler reduction) ──────
  // Mars: Rashis 1,8 (idx 0,7) | Mercury: 3,6 (2,5) | Jupiter: 9,12 (8,11)
  // Venus: 2,7 (1,6) | Saturn: 10,11 (9,10)
  const DUAL_RULERS: Array<[number, number]> = [
    [0, 7],  // Mars
    [2, 5],  // Mercury
    [8, 11], // Jupiter
    [1, 6],  // Venus
    [9, 10], // Saturn
  ];
  const occupiedSigns = new Set(SEVEN_PLANETS.map((p) => rashiBySource[p] - 1));

  const savSodhita = new Array<number>(12).fill(0);
  for (const planet of SEVEN_PLANETS) {
    const row = [...bavSodhita[planet]];
    for (const [idxA, idxB] of DUAL_RULERS) {
      const valA = row[idxA];
      const valB = row[idxB];
      if (valA === 0 && valB === 0) continue;

      const occA = occupiedSigns.has(idxA);
      const occB = occupiedSigns.has(idxB);
      if (occA && occB) {
        continue;
      } else if (occA && !occB) {
        row[idxB] = valB > valA ? valA : 0;
      } else if (!occA && occB) {
        row[idxA] = valA > valB ? valB : 0;
      } else if (valA === valB) {
        row[idxA] = 0;
        row[idxB] = 0;
      } else {
        const minVal = Math.min(valA, valB);
        row[idxA] = minVal;
        row[idxB] = minVal;
      }
    }
    for (let i = 0; i < 12; i++) {
      savSodhita[i] += row[i];
    }
  }

  return { bav, sav, bavSodhita, savSodhita };
}
