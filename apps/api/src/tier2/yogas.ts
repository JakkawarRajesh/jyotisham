import {
  RASHIS,
  type ChartSnapshot,
  type GrahaPosition,
  type PlanetName,
  type SevenPlanetName,
  type YogaMatch,
} from '@jyotisham/contracts';
import { DIGNITY_TABLE, SEVEN_PLANETS, angularDistance } from './relationships.js';

export type YogaEvaluator = (chart: ChartSnapshot) => YogaMatch | null;

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const TRIKONA_HOUSES = new Set([1, 5, 9]);
const DUSTHANA_HOUSES = new Set([6, 8, 12]);

function findPlanet(chart: ChartSnapshot, planet: PlanetName): GrahaPosition {
  const g = chart.grahas.find((x) => x.planet === planet);
  if (!g) throw new Error(`Missing Graha ${planet} in ChartSnapshot`);
  return g;
}

function getHouseLords(lagnaRashiIndex: number): Map<number, SevenPlanetName> {
  const map = new Map<number, SevenPlanetName>();
  for (let h = 1; h <= 12; h++) {
    const signIdx = ((lagnaRashiIndex - 1 + (h - 1)) % 12) + 1;
    map.set(h, RASHIS[signIdx - 1].ruler);
  }
  return map;
}

function areConnected(a: GrahaPosition, b: GrahaPosition): boolean {
  if (a.planet === b.planet) return false;
  const conjunct = a.house === b.house;
  const mutualAspect = a.aspectsCast.includes(b.house) && b.aspectsCast.includes(a.house);
  const aOwnsBSign = RASHIS[b.rashiIndex - 1].ruler === a.planet;
  const bOwnsASign = RASHIS[a.rashiIndex - 1].ruler === b.planet;
  const parivartana = aOwnsBSign && bOwnsASign;
  return conjunct || mutualAspect || parivartana;
}

function makeMahapurushaEvaluator(params: {
  id: string;
  planet: 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
  name: string;
  sanskritName: string;
}): YogaEvaluator {
  return (chart) => {
    const g = findPlanet(chart, params.planet);
    const strongDignity = g.dignity === 'Exalted' || g.dignity === 'Own' || g.dignity === 'Moolatrikona';
    if (!KENDRA_HOUSES.has(g.house) || !strongDignity) return null;

    const strengthScore = g.dignity === 'Exalted' ? 95 : g.isVargottama ? 90 : 82;
    return {
      id: params.id,
      name: params.name,
      sanskritName: params.sanskritName,
      category: 'MAHAPURUSHA',
      isPresent: true,
      strengthScore: g.isCombust ? Math.max(40, strengthScore - 25) : strengthScore,
      involvedPlanets: [params.planet],
      involvedHouses: [g.house],
      cancellationNotes: g.isCombust ? [`${params.planet} is combust; expression is moderated`] : undefined,
      classicalSource: 'BPHS Ch. 75 (Pancha Mahapurusha Yoga)',
      description: `${params.planet} is in house ${g.house} in ${g.rashi}, a strong position for this planet (${g.dignity}).`,
    };
  };
}

export const evaluateRuchakaYoga = makeMahapurushaEvaluator({
  id: 'yoga-ruchaka',
  planet: 'Mars',
  name: 'Ruchaka Mahapurusha Yoga',
  sanskritName: 'रुचक महापुरुष योग',
});

export const evaluateBhadraYoga = makeMahapurushaEvaluator({
  id: 'yoga-bhadra',
  planet: 'Mercury',
  name: 'Bhadra Mahapurusha Yoga',
  sanskritName: 'भद्र महापुरुष योग',
});

export const evaluateHamsaYoga = makeMahapurushaEvaluator({
  id: 'yoga-hamsa',
  planet: 'Jupiter',
  name: 'Hamsa Mahapurusha Yoga',
  sanskritName: 'हंस महापुरुष योग',
});

export const evaluateMalavyaYoga = makeMahapurushaEvaluator({
  id: 'yoga-malavya',
  planet: 'Venus',
  name: 'Malavya Mahapurusha Yoga',
  sanskritName: 'मालव्य महापुरुष योग',
});

export const evaluateShashaYoga = makeMahapurushaEvaluator({
  id: 'yoga-shasha',
  planet: 'Saturn',
  name: 'Shasha Mahapurusha Yoga',
  sanskritName: 'शश महापुरुष योग',
});

export const evaluateGajaKesariYoga: YogaEvaluator = (chart) => {
  const jup = findPlanet(chart, 'Jupiter');
  const moon = findPlanet(chart, 'Moon');
  const relHouseFromMoon = ((jup.rashiIndex - moon.rashiIndex + 12) % 12) + 1;
  const inKendraFromMoon = KENDRA_HOUSES.has(relHouseFromMoon);
  if (!inKendraFromMoon) return null;

  if (jup.isCombust || jup.dignity === 'Debilitated') {
    return null;
  }

  const strengthScore =
    jup.dignity === 'Exalted' || jup.dignity === 'Own' ? 92 : moon.dignity === 'Exalted' ? 88 : 78;

  return {
    id: 'yoga-gaja-kesari',
    name: 'Gaja Kesari Yoga',
    sanskritName: 'गजकेसरी योग',
    category: 'RAJA',
    isPresent: true,
    strengthScore,
    involvedPlanets: ['Jupiter', 'Moon'],
    involvedHouses: Array.from(new Set([jup.house, moon.house])),
    classicalSource: 'BPHS Ch. 36 / Phaladeepika Ch. 6',
    description: `Counting the Moon’s sign as house 1, Jupiter is in house ${relHouseFromMoon}. It is neither too close to the Sun nor in its weakest sign.`,
  };
};

export const evaluateBudhadityaYoga: YogaEvaluator = (chart) => {
  const sun = findPlanet(chart, 'Sun');
  const mercury = findPlanet(chart, 'Mercury');
  if (sun.house !== mercury.house) return null;

  const separation = angularDistance(sun.longitude, mercury.longitude);
  if (separation < 3.0) {
    return null;
  }

  return {
    id: 'yoga-budhaditya',
    name: 'Budhaditya Yoga',
    sanskritName: 'बुधादित्य योग',
    category: 'DHANA',
    isPresent: true,
    strengthScore: separation >= 10 ? 85 : 70,
    involvedPlanets: ['Sun', 'Mercury'],
    involvedHouses: [sun.house],
    cancellationNotes:
      mercury.isCombust
        ? [`Mercury is ${separation.toFixed(2)}° from Sun (combust orb, outside 3° inner burn)`]
        : undefined,
    classicalSource: 'BPHS Ch. 35 / Brihat Jataka',
    description: `The Sun and Mercury share house ${sun.house} (${sun.rashi}). They are ${separation.toFixed(2)}° apart.`,
  };
};

export const evaluateRajaYoga: YogaEvaluator = (chart) => {
  const houseLords = getHouseLords(chart.lagna.rashiIndex);
  const kendraLords = new Set<SevenPlanetName>([1, 4, 7, 10].map((h) => houseLords.get(h)!));
  const trikonaLords = new Set<SevenPlanetName>([1, 5, 9].map((h) => houseLords.get(h)!));

  const pairs: Array<[SevenPlanetName, SevenPlanetName]> = [];

  for (const kLord of kendraLords) {
    for (const tLord of trikonaLords) {
      if (kLord === tLord) {
        // Yogakaraka planet in Kendra/Trikona generates Raja Yoga on its own
        const role = chart.functionalRoles.find((r) => r.planet === kLord);
        const g = findPlanet(chart, kLord);
        if (role?.isYogakaraka && (KENDRA_HOUSES.has(g.house) || TRIKONA_HOUSES.has(g.house))) {
          pairs.push([kLord, tLord]);
        }
        continue;
      }
      const gK = findPlanet(chart, kLord);
      const gT = findPlanet(chart, tLord);
      if (areConnected(gK, gT)) {
        const exists = pairs.some(
          ([a, b]) => (a === kLord && b === tLord) || (a === tLord && b === kLord),
        );
        if (!exists) pairs.push([kLord, tLord]);
      }
    }
  }

  if (pairs.length === 0) return null;

  const involvedPlanets = Array.from(new Set(pairs.flat()));
  const involvedHouses = Array.from(new Set(involvedPlanets.map((p) => findPlanet(chart, p).house)));

  return {
    id: 'yoga-raja-kendra-trikona',
    name: 'Kendra-Trikona Raja Yoga',
    sanskritName: 'केन्द्र-त्रिकोण राजयोग',
    category: 'RAJA',
    isPresent: true,
    strengthScore: Math.min(96, 74 + pairs.length * 6),
    involvedPlanets,
    involvedHouses,
    classicalSource: 'BPHS Ch. 41 (Raja Yoga)',
    description: `The rulers of the angular houses (1, 4, 7, 10) and trine houses (1, 5, 9) are linked through ${pairs.map(([a, b]) => (a === b ? `${a} (rules both)` : `${a} and ${b}`)).join(', ')}.`,
  };
};

export const evaluateDhanaYoga: YogaEvaluator = (chart) => {
  const houseLords = getHouseLords(chart.lagna.rashiIndex);
  const wealthLords = new Set<SevenPlanetName>([2, 11].map((h) => houseLords.get(h)!));
  const trikonaLords = new Set<SevenPlanetName>([1, 5, 9].map((h) => houseLords.get(h)!));

  const matches: Array<[SevenPlanetName, SevenPlanetName]> = [];
  for (const w of wealthLords) {
    for (const t of trikonaLords) {
      if (w === t) continue;
      if (areConnected(findPlanet(chart, w), findPlanet(chart, t))) {
        matches.push([w, t]);
      }
    }
  }

  if (matches.length === 0) return null;
  const involvedPlanets = Array.from(new Set(matches.flat()));
  const involvedHouses = Array.from(new Set(involvedPlanets.map((p) => findPlanet(chart, p).house)));

  return {
    id: 'yoga-dhana',
    name: 'Dhana Yoga',
    sanskritName: 'धन योग',
    category: 'DHANA',
    isPresent: true,
    strengthScore: Math.min(92, 72 + matches.length * 6),
    involvedPlanets,
    involvedHouses,
    classicalSource: 'BPHS Ch. 41 (Dhana Yoga)',
    description: `The rulers of houses associated with wealth (2 and 11) connect with those of houses 1, 5 or 9 through ${matches.map(([a, b]) => `${a} and ${b}`).join(', ')}.`,
  };
};

export const evaluateVipareetaRajaYoga: YogaEvaluator = (chart) => {
  const houseLords = getHouseLords(chart.lagna.rashiIndex);
  const matches: Array<{ planet: SevenPlanetName; rulesHouse: number; placedHouse: number }> = [];

  for (const h of [6, 8, 12]) {
    const lord = houseLords.get(h)!;
    const g = findPlanet(chart, lord);
    if (DUSTHANA_HOUSES.has(g.house) && g.house !== h) {
      matches.push({ planet: lord, rulesHouse: h, placedHouse: g.house });
    }
  }

  if (matches.length === 0) return null;

  return {
    id: 'yoga-vipareeta-raja',
    name: 'Vipareeta Raja Yoga',
    sanskritName: 'विपरीत राजयोग',
    category: 'VIPAREETA',
    isPresent: true,
    strengthScore: Math.min(88, 68 + matches.length * 8),
    involvedPlanets: Array.from(new Set(matches.map((m) => m.planet))),
    involvedHouses: Array.from(new Set(matches.map((m) => m.placedHouse))),
    classicalSource: 'BPHS Ch. 41 / Phaladeepika Ch. 6',
    description: matches
      .map((m) => `${m.planet} rules house ${m.rulesHouse} and sits in house ${m.placedHouse}.`)
      .join(' '),
  };
};

export const evaluateNeechaBhangaRajaYoga: YogaEvaluator = (chart) => {
  const moon = findPlanet(chart, 'Moon');
  const cancelledPlanets: SevenPlanetName[] = [];
  const notes: string[] = [];

  for (const planet of SEVEN_PLANETS) {
    const g = findPlanet(chart, planet);
    if (g.dignity !== 'Debilitated') continue;

    const debilSignRuler = RASHIS[g.rashiIndex - 1].ruler;
    const debilRulerPos = findPlanet(chart, debilSignRuler);
    const exaltSign = DIGNITY_TABLE[planet].exaltSign;
    const exaltSignRuler = RASHIS[exaltSign - 1].ruler;
    const exaltRulerPos = findPlanet(chart, exaltSignRuler);

    const isKendraFromMoon = (p: GrahaPosition): boolean =>
      KENDRA_HOUSES.has(((p.rashiIndex - moon.rashiIndex + 12) % 12) + 1);

    const cond1 = KENDRA_HOUSES.has(debilRulerPos.house) || isKendraFromMoon(debilRulerPos);
    const cond2 = KENDRA_HOUSES.has(exaltRulerPos.house) || isKendraFromMoon(exaltRulerPos);
    const cond3 = debilRulerPos.aspectsCast.includes(g.house) || debilRulerPos.house === g.house;

    if (cond1 || cond2 || cond3) {
      cancelledPlanets.push(planet);
      notes.push(
        `${planet} debilitation in ${g.rashi} neutralized (${[
          cond1 ? `${debilSignRuler} in Kendra` : null,
          cond2 ? `${exaltSignRuler} in Kendra` : null,
          cond3 ? `aspected/conjunct by ${debilSignRuler}` : null,
        ]
          .filter(Boolean)
          .join(', ')})`,
      );
    }
  }

  if (cancelledPlanets.length === 0) return null;

  return {
    id: 'yoga-neecha-bhanga',
    name: 'Neecha Bhanga Raja Yoga',
    sanskritName: 'नीचभङ्ग राजयोग',
    category: 'NEOCHABHANGA',
    isPresent: true,
    strengthScore: 80,
    involvedPlanets: cancelledPlanets,
    involvedHouses: cancelledPlanets.map((p) => findPlanet(chart, p).house),
    cancellationNotes: notes,
    classicalSource: 'Phaladeepika Ch. 7 / BPHS',
    description: notes.join('; '),
  };
};

/**
 * Mangal / Kuja Dosha evaluator following exact Section 4.5 decision tree & cancellations.
 */
export const evaluateKujaDosha: YogaEvaluator = (chart) => {
  const mars = findPlanet(chart, 'Mars');
  const jupiter = findPlanet(chart, 'Jupiter');
  const doshaHouses = new Set([1, 2, 4, 7, 8, 12]);

  if (!doshaHouses.has(mars.house)) {
    return null;
  }

  const cancellationNotes: string[] = [];

  // 1. Mars Exalted or Own Sign (Capricorn=10, Aries=1, Scorpio=8)
  if (mars.rashiIndex === 10 || mars.rashiIndex === 1 || mars.rashiIndex === 8) {
    cancellationNotes.push(`Mars is in ${mars.dignity} dignity (${mars.rashi})`);
  }

  // 2. Aspected by Jupiter
  const jupiterAspected = jupiter.aspectsCast.includes(mars.house);
  if (jupiterAspected) {
    cancellationNotes.push(`Mars in house ${mars.house} receives benefic aspect from Jupiter`);
  }

  // 3. Cancer (4) or Leo (5) Lagna exempt (Mars is Yogakaraka)
  if (chart.lagna.rashiIndex === 4 || chart.lagna.rashiIndex === 5) {
    cancellationNotes.push(`${chart.lagna.rashi} Lagna exemption (Mars is Yogakaraka)`);
  }

  const isNeutralized = cancellationNotes.length > 0;

  return {
    id: 'dosha-kuja',
    name: isNeutralized ? 'Kuja Dosha (Neutralized)' : 'Active Kuja / Mangal Dosha',
    sanskritName: 'कुज दोष',
    category: 'DOSHA',
    isPresent: !isNeutralized,
    strengthScore: isNeutralized ? 0 : 65,
    involvedPlanets: jupiterAspected ? ['Mars', 'Jupiter'] : ['Mars'],
    involvedHouses: [mars.house],
    cancellationNotes: isNeutralized ? cancellationNotes : undefined,
    classicalSource: 'BPHS / Brihat Parashara Kuja Dosha Cancellation Rules',
    description: isNeutralized
      ? `Mars is in house ${mars.house}, neutralized by classical cancellation: ${cancellationNotes.join('; ')}.`
      : `Mars occupies house ${mars.house} without classical cancellation criteria.`,
  };
};

export const ALL_YOGA_EVALUATORS: readonly YogaEvaluator[] = [
  evaluateRuchakaYoga,
  evaluateBhadraYoga,
  evaluateHamsaYoga,
  evaluateMalavyaYoga,
  evaluateShashaYoga,
  evaluateGajaKesariYoga,
  evaluateBudhadityaYoga,
  evaluateRajaYoga,
  evaluateDhanaYoga,
  evaluateVipareetaRajaYoga,
  evaluateNeechaBhangaRajaYoga,
  evaluateKujaDosha,
];
