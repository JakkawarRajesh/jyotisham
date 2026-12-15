import {
  NAKSHATRAS,
  RASHIS,
  type ChartSnapshot,
  type GrahaPosition,
  type KootaResult,
  type KundaliMilanResult,
  type SevenPlanetName,
} from '@jyotisham/contracts';
import { NATURAL_FRIENDSHIP } from './relationships.js';

// ── Varna (BPHS) ─────────────────────────────────────────────────────────────
const RASHI_VARNA: Record<number, 'Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra'> = {
  4: 'Brahmin', 8: 'Brahmin', 12: 'Brahmin',
  1: 'Kshatriya', 5: 'Kshatriya', 9: 'Kshatriya',
  2: 'Vaishya', 6: 'Vaishya', 10: 'Vaishya',
  3: 'Shudra', 7: 'Shudra', 11: 'Shudra',
};
const VARNA_RANK: Record<string, number> = { Brahmin: 4, Kshatriya: 3, Vaishya: 2, Shudra: 1 };

// ── Vasya ─────────────────────────────────────────────────────────────────────
type VasyaGroup = 'Chatushpada' | 'Jalachara' | 'Manava' | 'Vanachara' | 'Kita';
function getVasya({ rashiIndex: rashiIdx, degreeInRashi }: GrahaPosition): VasyaGroup {
  // Drik Panchang, Ashtakuta Vashya Kuta. Dhanu and Makara change at 15°.
  if (rashiIdx === 9) return degreeInRashi < 15 ? 'Manava' : 'Chatushpada';
  if (rashiIdx === 10) return degreeInRashi < 15 ? 'Chatushpada' : 'Jalachara';
  if ([1, 2].includes(rashiIdx)) return 'Chatushpada';
  if (rashiIdx === 5) return 'Vanachara';
  if ([4, 12].includes(rashiIdx)) return 'Jalachara';
  if (rashiIdx === 8) return 'Kita';
  return 'Manava';
}
const VASYA_CONTROLS: Record<VasyaGroup, VasyaGroup[]> = {
  Chatushpada: ['Manava'],
  Manava: ['Vanachara'],
  Vanachara: [],
  Jalachara: [],
  Kita: [],
};

// ── Yoni table ────────────────────────────────────────────────────────────────
type YoniAnimal =
  | 'Ashwa' | 'Gaja' | 'Mesha' | 'Sarpa' | 'Shwana' | 'Marjara' | 'Mushaka'
  | 'Go' | 'Mahisha' | 'Vyaghra' | 'Mriga' | 'Vanara' | 'Nakula' | 'Simha';

const NAK_YONI: Record<number, YoniAnimal> = {
  1: 'Ashwa', 2: 'Gaja', 3: 'Mesha', 4: 'Sarpa', 5: 'Sarpa',
  6: 'Shwana', 7: 'Marjara', 8: 'Mesha', 9: 'Marjara', 10: 'Mushaka',
  11: 'Mushaka', 12: 'Go', 13: 'Mahisha', 14: 'Vyaghra', 15: 'Mahisha',
  16: 'Vyaghra', 17: 'Mriga', 18: 'Mriga', 19: 'Shwana', 20: 'Vanara',
  21: 'Nakula', 22: 'Vanara', 23: 'Simha', 24: 'Ashwa', 25: 'Simha',
  26: 'Go', 27: 'Gaja',
};
// Mutual enemy pairs, Muhurta Chintamani, Vivaha 6.25–26.
const YONI_ENEMIES = new Set([
  'Ashwa-Mahisha', 'Mahisha-Ashwa',
  'Gaja-Simha', 'Simha-Gaja',
  'Mesha-Vanara', 'Vanara-Mesha',
  'Sarpa-Nakula', 'Nakula-Sarpa',
  'Shwana-Mriga', 'Mriga-Shwana',
  'Marjara-Mushaka', 'Mushaka-Marjara',
  'Go-Vyaghra', 'Vyaghra-Go',
]);

// ── Mangal Dosha ──────────────────────────────────────────────────────────────
function hasMangalDosha(snapshot: ChartSnapshot): boolean {
  const mars = snapshot.grahas.find((g) => g.planet === 'Mars');
  if (!mars) return false;
  return [1, 2, 4, 7, 8, 12].includes(mars.house);
}

// ── Koota computations ────────────────────────────────────────────────────────

function varnaKoota(moonRashi1: number, moonRashi2: number): KootaResult {
  const v1 = RASHI_VARNA[moonRashi1] ?? 'Shudra';
  const v2 = RASHI_VARNA[moonRashi2] ?? 'Shudra';
  const score = VARNA_RANK[v1] >= VARNA_RANK[v2] ? 1 : 0;
  return {
    name: 'Varna Koota', sanskritName: 'वर्ण कूट', maxScore: 1, score,
    hasDosha: score === 0,
    description: `Person A: ${v1}, Person B: ${v2}. ${score === 1 ? 'Compatible.' : 'Varna mismatch.'}`,
  };
}

function vasyaKoota(moon1: GrahaPosition, moon2: GrahaPosition): KootaResult {
  const v1 = getVasya(moon1);
  const v2 = getVasya(moon2);
  let score = 0;
  if (v1 === v2) score = 2;
  else if (VASYA_CONTROLS[v1].includes(v2) || VASYA_CONTROLS[v2].includes(v1)) score = 1;
  return {
    name: 'Vasya Koota', sanskritName: 'वश्य कूट', maxScore: 2, score,
    hasDosha: score === 0,
    description: `Person A Vasya: ${v1}, Person B Vasya: ${v2}.`,
  };
}

function taraKoota(nak1: number, nak2: number): KootaResult {
  const AUSPICIOUS_TARA = new Set([1, 2, 4, 6, 8, 9]);
  const tara1 = ((nak2 - nak1 + 27) % 27) + 1;
  const tara1Rem = ((tara1 - 1) % 9) + 1;
  const auspA = AUSPICIOUS_TARA.has(tara1Rem);

  const tara2 = ((nak1 - nak2 + 27) % 27) + 1;
  const tara2Rem = ((tara2 - 1) % 9) + 1;
  const auspB = AUSPICIOUS_TARA.has(tara2Rem);

  const score = auspA && auspB ? 3 : auspA || auspB ? 1.5 : 0;
  return {
    name: 'Tara Koota', sanskritName: 'तारा कूट', maxScore: 3, score,
    hasDosha: score === 0,
    description: `Tara A→B: ${tara1Rem} (${auspA ? 'auspicious' : 'inauspicious'}), B→A: ${tara2Rem} (${auspB ? 'auspicious' : 'inauspicious'}).`,
  };
}

function yoniKoota(nak1: number, nak2: number): KootaResult {
  const y1 = NAK_YONI[nak1] ?? 'Ashwa';
  const y2 = NAK_YONI[nak2] ?? 'Ashwa';
  const pairKey = `${y1}-${y2}`;
  let score: number;
  if (y1 === y2) score = 4;
  else if (YONI_ENEMIES.has(pairKey)) score = 0;
  else score = 2;
  return {
    name: 'Yoni Koota', sanskritName: 'योनि कूट', maxScore: 4, score,
    hasDosha: score === 0, doshaName: score === 0 ? 'Yoni Virodha' : undefined,
    description: `Person A Yoni: ${y1}, Person B Yoni: ${y2}. ${score === 4 ? 'Same Yoni.' : score === 0 ? 'Enemy Yoni pair.' : 'Compatible.'}`,
  };
}

function grahaMaitriKoota(moonRashi1: number, moonRashi2: number): KootaResult {
  const lord1 = RASHIS[moonRashi1 - 1].ruler as SevenPlanetName;
  const lord2 = RASHIS[moonRashi2 - 1].ruler as SevenPlanetName;
  const rel12 = lord1 === lord2 ? 'FRIEND' : NATURAL_FRIENDSHIP[lord1]?.[lord2] ?? 'NEUTRAL';
  const rel21 = lord1 === lord2 ? 'FRIEND' : NATURAL_FRIENDSHIP[lord2]?.[lord1] ?? 'NEUTRAL';
  let score: number;
  if (rel12 === 'FRIEND' && rel21 === 'FRIEND') score = 5;
  else if ((rel12 === 'FRIEND' && rel21 === 'NEUTRAL') || (rel12 === 'NEUTRAL' && rel21 === 'FRIEND')) score = 4;
  else if (rel12 === 'NEUTRAL' && rel21 === 'NEUTRAL') score = 3;
  else if ((rel12 === 'FRIEND' && rel21 === 'ENEMY') || (rel12 === 'ENEMY' && rel21 === 'FRIEND')) score = 1;
  else if ((rel12 === 'NEUTRAL' && rel21 === 'ENEMY') || (rel12 === 'ENEMY' && rel21 === 'NEUTRAL')) score = 0.5;
  else score = 0;
  return {
    name: 'Graha Maitri Koota', sanskritName: 'ग्रह मैत्री कूट', maxScore: 5, score,
    hasDosha: score <= 1,
    description: `${lord1}→${lord2}: ${rel12}, ${lord2}→${lord1}: ${rel21}.`,
  };
}

function ganaKoota(nak1: number, nak2: number): KootaResult {
  const g1 = NAKSHATRAS[nak1 - 1].gana;
  const g2 = NAKSHATRAS[nak2 - 1].gana;
  let score: number;
  if (g1 === g2) score = 6;
  else if ((g1 === 'Deva' && g2 === 'Manushya') || (g1 === 'Manushya' && g2 === 'Deva')) score = 5;
  else if (g1 === 'Deva' || g2 === 'Deva') score = 1; // one Rakshasa
  else score = 0; // Manushya-Rakshasa
  return {
    name: 'Gana Koota', sanskritName: 'गण कूट', maxScore: 6, score,
    hasDosha: score <= 1,
    description: `Person A Gana: ${g1}, Person B Gana: ${g2}.`,
  };
}

function bhakutaKoota(moonRashi1: number, moonRashi2: number): KootaResult {
  const rel12 = ((moonRashi2 - moonRashi1 + 12) % 12) + 1;
  const rel21 = ((moonRashi1 - moonRashi2 + 12) % 12) + 1;
  const BHAKUTA_DOSHA_PAIRS = new Set(['2-12', '12-2', '5-9', '9-5', '6-8', '8-6']);
  const pairKey = `${rel12}-${rel21}`;
  const hasDosha = BHAKUTA_DOSHA_PAIRS.has(pairKey);
  const score = hasDosha ? 0 : 7;
  return {
    name: 'Bhakuta Koota', sanskritName: 'भकुट कूट', maxScore: 7, score,
    hasDosha, doshaName: hasDosha ? 'Bhakuta Dosha' : undefined,
    description: `Rashi positions: A→B = ${rel12}, B→A = ${rel21}. ${hasDosha ? 'Bhakuta Dosha present.' : 'No dosha.'}`,
  };
}

function nadiKoota(nak1: number, nak2: number): KootaResult {
  const n1 = NAKSHATRAS[nak1 - 1].nadi;
  const n2 = NAKSHATRAS[nak2 - 1].nadi;
  const hasDosha = n1 === n2;
  const score = hasDosha ? 0 : 8;
  return {
    name: 'Nadi Koota', sanskritName: 'नाड़ी कूट', maxScore: 8, score,
    hasDosha, doshaName: hasDosha ? 'Nadi Dosha' : undefined,
    description: `Person A Nadi: ${n1}, Person B Nadi: ${n2}. ${hasDosha ? 'Nadi Dosha — same Nadi (serious affliction).' : 'Different Nadis — favourable.'}`,
  };
}

// ── Main export ───────────────────────────────────────────────────────────────

export function computeKundaliMilan(
  chart1: ChartSnapshot,
  chart2: ChartSnapshot,
): KundaliMilanResult {
  const moon1 = chart1.grahas.find((g) => g.planet === 'Moon');
  const moon2 = chart2.grahas.find((g) => g.planet === 'Moon');
  if (!moon1 || !moon2) throw new Error('Moon position missing from one of the charts');

  const rashi1 = moon1.rashiIndex;
  const rashi2 = moon2.rashiIndex;
  const nak1 = moon1.nakshatraIndex;
  const nak2 = moon2.nakshatraIndex;

  const kootas: KootaResult[] = [
    varnaKoota(rashi1, rashi2),
    vasyaKoota(moon1, moon2),
    taraKoota(nak1, nak2),
    yoniKoota(nak1, nak2),
    grahaMaitriKoota(rashi1, rashi2),
    ganaKoota(nak1, nak2),
    bhakutaKoota(rashi1, rashi2),
    nadiKoota(nak1, nak2),
  ];

  const totalScore = kootas.reduce((sum, k) => sum + k.score, 0);

  let compatibility: KundaliMilanResult['compatibility'];
  if (totalScore >= 28) compatibility = 'excellent';
  else if (totalScore >= 24) compatibility = 'good';
  else if (totalScore >= 18) compatibility = 'acceptable';
  else if (totalScore >= 12) compatibility = 'poor';
  else compatibility = 'incompatible';

  // Mangal Dosha
  const md1 = hasMangalDosha(chart1);
  const md2 = hasMangalDosha(chart2);
  // Cancellation: if both have Mangal Dosha, it cancels
  const isCancelled = md1 && md2;

  const doshas = kootas.filter((k) => k.hasDosha).map((k) => k.doshaName ?? k.name);
  const summary =
    `Total: ${totalScore.toFixed(1)}/36 — ${compatibility.toUpperCase()}.` +
    (doshas.length > 0 ? ` Doshas: ${doshas.join(', ')}.` : ' No major doshas.') +
    (md1 && !isCancelled ? ' Person A has Mangal Dosha.' : '') +
    (md2 && !isCancelled ? ' Person B has Mangal Dosha.' : '') +
    (isCancelled ? ' Mangal Dosha mutual cancellation.' : '');

  return {
    chart1Id: chart1.id,
    chart2Id: chart2.id,
    chart1Name: chart1.birthInput.fullName,
    chart2Name: chart2.birthInput.fullName,
    kootas,
    totalScore: Number(totalScore.toFixed(1)),
    maxScore: 36,
    compatibility,
    mangalDosha: { chart1: md1, chart2: md2, isCancelled },
    summary,
  };
}
