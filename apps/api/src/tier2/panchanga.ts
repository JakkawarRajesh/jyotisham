import {
  FIXED_KARANAS,
  MOVABLE_KARANAS,
  NAKSHATRAS,
  NAKSHATRA_SPAN_DEG,
  NITYA_YOGA_NAMES,
  RASHIS,
  TITHI_NAMES,
  VARA_DEFINITIONS,
  getNamakaranaNameSuggestions,
  type NakshatraDefinition,
  type NormalizedBirthInput,
  type PanchangaDetails,
  type RawEphemerisOutput,
} from '@jyotisham/contracts';

export function normalizeLongitude(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/** Zero-based half-open sector. Snap only floating-point noise at exact boundaries. */
export function longitudeSector(degrees: number, count: number): number {
  const index = normalizeLongitude(degrees) * count / 360;
  const tolerance = 2 * Number.EPSILON * index;
  return Math.min(count - 1, Math.floor(index + tolerance));
}

export function getNakshatraPada(siderealLongitude: number): {
  nakshatra: NakshatraDefinition;
  nakshatraIndex: number;
  pada: number;
  traversedDeg: number;
  birthPadaSyllable: string;
} {
  const lon = normalizeLongitude(siderealLongitude);
  const globalPada = longitudeSector(lon, 108);
  const nakshatraIndex = Math.floor(globalPada / 4) + 1;
  const traversedDeg = Math.max(0, lon - (nakshatraIndex - 1) * NAKSHATRA_SPAN_DEG);
  const pada = globalPada % 4 + 1;
  const nakshatra = NAKSHATRAS[nakshatraIndex - 1];
  const birthPadaSyllable = nakshatra.padas[pada - 1];

  return {
    nakshatra,
    nakshatraIndex,
    pada,
    traversedDeg,
    birthPadaSyllable,
  };
}

export function getKaranaName(karanaIndex: number): string {
  if (karanaIndex === 1) return FIXED_KARANAS[3]; // Kimstughna
  if (karanaIndex === 58) return FIXED_KARANAS[0]; // Shakuni
  if (karanaIndex === 59) return FIXED_KARANAS[1]; // Chatushpada
  if (karanaIndex === 60) return FIXED_KARANAS[2]; // Naga
  return MOVABLE_KARANAS[(karanaIndex - 2) % 7];
}

export function computeJanmaPanchanga(
  input: NormalizedBirthInput,
  raw: RawEphemerisOutput,
): PanchangaDetails {
  const sun = raw.planets.find((p) => p.planet === 'Sun');
  const moon = raw.planets.find((p) => p.planet === 'Moon');
  if (!sun || !moon) {
    throw new Error('Sun and Moon positions are required for Panchanga computation');
  }

  const sunLon = normalizeLongitude(sun.longitude);
  const moonLon = normalizeLongitude(moon.longitude);

  // Tithi
  const tithiDegrees = normalizeLongitude(moonLon - sunLon);
  const tithiNumber = Math.min(30, Math.max(1, Math.floor(tithiDegrees / 12) + 1));
  const paksha: 'Shukla' | 'Krishna' = tithiNumber <= 15 ? 'Shukla' : 'Krishna';
  const tithiName = TITHI_NAMES[tithiNumber - 1];

  // Vara (Sunrise-to-Sunrise solar boundary)
  const vedicWeekdayIndex = raw.isBeforeSunrise
    ? (input.civilWeekdayIndex + 6) % 7
    : input.civilWeekdayIndex;
  const varaDef = VARA_DEFINITIONS[vedicWeekdayIndex];

  // Moon Rashi (Janma Rashi), Nakshatra & 4 Namakarana syllables
  const janmaRashiIndex = Math.min(12, Math.max(1, Math.floor(moonLon / 30) + 1));
  const janmaRashiDef = RASHIS[janmaRashiIndex - 1];
  const moonNak = getNakshatraPada(moonLon);
  const suggestedNames = getNamakaranaNameSuggestions(moonNak.birthPadaSyllable);

  // Nitya Yoga
  const yogaDegrees = normalizeLongitude(sunLon + moonLon);
  const nityaYogaIndex = longitudeSector(yogaDegrees, 27) + 1;
  const nityaYogaName = NITYA_YOGA_NAMES[nityaYogaIndex - 1];

  // Karana (Half-Tithi)
  const karanaIndex = Math.min(60, Math.max(1, Math.floor(tithiDegrees / 6) + 1));
  const karanaName = getKaranaName(karanaIndex);

  return {
    tithi: {
      number: tithiNumber,
      name: tithiName,
      paksha,
    },
    vara: {
      name: varaDef.english,
      sanskritName: varaDef.sanskrit,
      planetRuler: varaDef.planetRuler,
      adjustedForSunrise: raw.isBeforeSunrise,
    },
    janmaRashi: {
      name: janmaRashiDef.englishName,
      sanskritName: janmaRashiDef.sanskritName,
      index: janmaRashiDef.index,
    },
    nakshatra: {
      name: moonNak.nakshatra.name,
      index: moonNak.nakshatraIndex,
      pada: moonNak.pada,
      lord: moonNak.nakshatra.dashaLord,
      gana: moonNak.nakshatra.gana,
      nadi: moonNak.nakshatra.nadi,
    },
    nityaYoga: {
      name: nityaYogaName,
      index: nityaYogaIndex,
    },
    karana: {
      name: karanaName,
      index: karanaIndex,
    },
    namakaranaSyllables: [...moonNak.nakshatra.padas],
    birthPadaSyllable: moonNak.birthPadaSyllable,
    suggestedNames,
  };
}
