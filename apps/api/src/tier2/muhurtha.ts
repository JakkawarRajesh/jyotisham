import { DateTime } from 'luxon';
import {
  MOVABLE_KARANAS,
  NITYA_YOGA_NAMES,
  TITHI_NAMES,
  VARA_DEFINITIONS,
  type LuminarySample,
  type MuhurthaActivityType,
  type MuhurthaScore,
} from '@jyotisham/contracts';
import { getKaranaName, getNakshatraPada, longitudeSector, normalizeLongitude } from './panchanga.js';

// ── Classification tables ─────────────────────────────────────────────────────

type NakshatraType = 'Dhruva' | 'Mridu' | 'Chara' | 'Tikshna' | 'Ugra' | 'Misra' | 'Kshipra';
const NAK_TYPE: Record<number, NakshatraType> = {
  1: 'Kshipra', 2: 'Ugra', 3: 'Misra', 4: 'Dhruva', 5: 'Mridu',
  6: 'Tikshna', 7: 'Chara', 8: 'Kshipra', 9: 'Tikshna', 10: 'Ugra',
  11: 'Ugra', 12: 'Dhruva', 13: 'Kshipra', 14: 'Mridu', 15: 'Chara',
  16: 'Misra', 17: 'Mridu', 18: 'Tikshna', 19: 'Tikshna', 20: 'Ugra',
  21: 'Dhruva', 22: 'Chara', 23: 'Chara', 24: 'Chara', 25: 'Ugra',
  26: 'Dhruva', 27: 'Mridu',
};

function nakQuality(type: NakshatraType): 'shubha' | 'madhya' | 'ashubha' {
  if (['Dhruva', 'Mridu', 'Chara', 'Kshipra'].includes(type)) return 'shubha';
  if (type === 'Misra') return 'madhya';
  return 'ashubha'; // Tikshna, Ugra
}

// Auspicious tithis (Shukla/Krishna 1-7, 10-13) and inauspicious (Rikta 4/9/14, Ashtami 8, Amavasya 30; Purnima 15 is madhya)
const SHUBHA_TITHIS = new Set([1, 2, 3, 5, 6, 7, 10, 11, 12, 13]);
const ASHUBHA_TITHIS = new Set([4, 8, 9, 14, 30]);

function tithiQuality(tithiNum: number): 'shubha' | 'madhya' | 'ashubha' {
  if (tithiNum === 30) return 'ashubha';
  if (tithiNum === 15) return 'madhya';
  const pakshaDay = tithiNum <= 15 ? tithiNum : tithiNum - 15;
  if (SHUBHA_TITHIS.has(pakshaDay)) return 'shubha';
  if (ASHUBHA_TITHIS.has(pakshaDay)) return 'ashubha';
  return 'madhya';
}

// Soumya (gentle) weekdays
const SOUMYA_WEEKDAYS = new Set(['Moon', 'Mercury', 'Jupiter', 'Venus']);

// Nine inauspicious Nitya Yogas in the binary Panchanga classification.
const ASHUBHA_YOGA_INDICES = new Set([1, 6, 9, 10, 13, 15, 17, 19, 27]);

// B. V. Raman, Muhurtha, Panchanga Suddhi: exclude Vishti (Bhadra) for new beginnings.
const SHUBHA_KARANAS = new Set(MOVABLE_KARANAS.filter((name) => name !== 'Vishti'));

// ── Activity weights ──────────────────────────────────────────────────────────
const ACTIVITY_WEIGHTS: Record<
  MuhurthaActivityType,
  { tithi: number; vara: number; nakshatra: number; yoga: number; karana: number }
> = {
  vivaha:       { tithi: 0.25, vara: 0.15, nakshatra: 0.40, yoga: 0.10, karana: 0.10 },
  grihapravesh: { tithi: 0.25, vara: 0.20, nakshatra: 0.30, yoga: 0.15, karana: 0.10 },
  vyapar:       { tithi: 0.20, vara: 0.20, nakshatra: 0.25, yoga: 0.20, karana: 0.15 },
  yatra:        { tithi: 0.20, vara: 0.20, nakshatra: 0.30, yoga: 0.20, karana: 0.10 },
  vidyarambha:  { tithi: 0.20, vara: 0.20, nakshatra: 0.25, yoga: 0.20, karana: 0.15 },
  general:      { tithi: 0.20, vara: 0.20, nakshatra: 0.20, yoga: 0.20, karana: 0.20 },
};

/**
 * Score a single Muhurtha slot from sidereal Sun/Moon longitudes.
 */
export function scoreMuhurthaSlot(params: {
  sunLon: number;
  moonLon: number;
  weekdayPlanet: string; // e.g. 'Moon', 'Mars'
  activityType: MuhurthaActivityType;
  date: string;
  time: string;
}): MuhurthaScore {
  const { sunLon, moonLon, weekdayPlanet, activityType, date, time } = params;

  // Tithi: (moonLon - sunLon) / 12, integer 1..30
  const tithiRaw = normalizeLongitude(moonLon - sunLon) / 12;
  const tithiNum = Math.min(30, Math.max(1, Math.floor(tithiRaw) + 1));
  const tithiName = TITHI_NAMES[tithiNum - 1] ?? 'Pratipada';
  const tithiQ = tithiQuality(tithiNum);

  // Vara: weekday from planet ruler
  const soumya = SOUMYA_WEEKDAYS.has(weekdayPlanet);

  // Nakshatra: Moon's nakshatra
  const { nakshatra: nak, nakshatraIndex } = getNakshatraPada(moonLon);
  const nakType = NAK_TYPE[nakshatraIndex] ?? 'Misra';
  const nakQ = nakQuality(nakType);

  // Nitya Yoga: (sunLon + moonLon) / (360/27)
  const yogaIdx = longitudeSector(sunLon + moonLon, 27);
  const yogaName = NITYA_YOGA_NAMES[yogaIdx] ?? 'Vishkambha';
  const yogaShubha = !ASHUBHA_YOGA_INDICES.has(yogaIdx + 1);

  // Karana: half-tithi (1..60, including 4 fixed Karanas)
  const karanaRaw = normalizeLongitude(moonLon - sunLon) / 6;
  const karanaIndex = Math.min(60, Math.max(1, Math.floor(karanaRaw) + 1));
  const karanaName = getKaranaName(karanaIndex);
  const karanaShubha = SHUBHA_KARANAS.has(karanaName);

  // Scores 0..1 per element
  const tithiScore = tithiQ === 'shubha' ? 1 : tithiQ === 'madhya' ? 0.5 : 0;
  const varaScore = soumya ? 1 : 0.3;
  const nakScore = nakQ === 'shubha' ? 1 : nakQ === 'madhya' ? 0.5 : 0;
  const yogaScore = yogaShubha ? 1 : 0;
  const karanaScore = karanaShubha ? 1 : 0;

  const w = ACTIVITY_WEIGHTS[activityType];
  // Do not rank an excluded Karana as excellent because the other four factors align.
  const totalScore = karanaName === 'Vishti' ? 0 : Math.round(
    (tithiScore * w.tithi + varaScore * w.vara + nakScore * w.nakshatra +
     yogaScore * w.yoga + karanaScore * w.karana) * 100,
  );

  let recommendation: MuhurthaScore['recommendation'];
  if (totalScore >= 80) recommendation = 'excellent';
  else if (totalScore >= 60) recommendation = 'good';
  else if (totalScore >= 40) recommendation = 'neutral';
  else recommendation = 'avoid';

  return {
    date, time,
    tithi: { number: tithiNum, name: tithiName, quality: tithiQ },
    vara: { name: weekdayPlanet, quality: soumya ? 'soumya' : 'krura' },
    nakshatra: { name: nak.name, index: nakshatraIndex, type: nakType, quality: nakQ },
    nityaYoga: { name: yogaName, quality: yogaShubha ? 'shubha' : 'ashubha' },
    karana: { name: karanaName, quality: karanaShubha ? 'shubha' : 'ashubha' },
    totalScore,
    recommendation,
    activityType,
  };
}

/** Rank actual hourly ephemeris samples. The Vedic weekday changes at local sunrise. */
export function findBestMuhurtha(params: {
  samples: readonly LuminarySample[];
  ianaTimezone: string;
  activityType: MuhurthaActivityType;
  topN?: number;
}): MuhurthaScore[] {
  const { samples, ianaTimezone, activityType, topN = 10 } = params;
  const slots = samples.map(({ utcIso, sunriseIso, sunLon, moonLon }) => {
    const local = DateTime.fromISO(utcIso, { zone: ianaTimezone });
    const sunrise = Date.parse(sunriseIso);
    if (!local.isValid || !Number.isFinite(sunrise) || !Number.isFinite(sunLon) || !Number.isFinite(moonLon)) {
      throw new Error('Invalid ephemeris sample for Muhurtha');
    }
    const weekdayIdx = (local.weekday + (local.toMillis() < sunrise ? 6 : 0)) % 7;
    // The same civil clock time can occur twice when daylight saving ends.
    const time = local.getPossibleOffsets().length > 1 ? local.toFormat("HH:mm 'UTC'ZZ") : local.toFormat('HH:mm');
    return scoreMuhurthaSlot({
      sunLon, moonLon,
      weekdayPlanet: VARA_DEFINITIONS[weekdayIdx].planetRuler,
      activityType,
      date: local.toISODate(),
      time,
    });
  });

  return slots
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, topN);
}
