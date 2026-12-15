export type AyanamsaMode = 'LAHIRI' | 'RAMAN' | 'KP' | 'TRUE_CHITRA';
export type NodeMode = 'TRUE' | 'MEAN';
export type HouseSystemMode = 'WHOLE_SIGN' | 'SRIPATI' | 'EQUAL';
export type MuhurthaActivityType = 'vivaha' | 'grihapravesh' | 'vyapar' | 'yatra' | 'vidyarambha' | 'general';

export type PlanetName =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type SevenPlanetName =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn';

export type DignityLabel =
  | 'Exalted'
  | 'Debilitated'
  | 'Moolatrikona'
  | 'Own'
  | 'Great Friend'
  | 'Friend'
  | 'Neutral'
  | 'Enemy'
  | 'Great Enemy';

export interface BirthInput {
  id: string;
  fullName: string; // Vyavaharika Nama (calling / official name)
  isExample?: boolean; // Only the built-in demos have translatable display names.
  exampleKind?: 'newborn';
  janmaNama?: string; // Optional Janma Nama / Rashi Nama starting from Birth Pada Akshara
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:MM:SS
  utcOffsetMinutes?: number; // Minutes east of UTC, to distinguish repeated local times.
  placeName: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
}

export interface CalculationConfig {
  ayanamsa: AyanamsaMode;
  nodeType: NodeMode;
  houseSystem: HouseSystemMode;
  dashaYearDays: number; // Default: 365.2425
  includeRahuKetuAspects?: boolean;
  dashaSystem?: 'VIMSHOTTARI' | 'ASHTOTTARI'; // Default: VIMSHOTTARI
}

export interface NormalizedBirthInput extends BirthInput {
  utcIso: string;
  localIso: string;
  utcOffsetMinutes: number;
  isDst: boolean;
  julianDayUt: number;
  civilWeekdayIndex: number; // 0 = Sunday .. 6 = Saturday
  ageYearsAtReference: number;
  isMinor: boolean;
}

export interface RawPlanetPosition {
  planet: PlanetName;
  longitude: number; // Sidereal longitude 0..360
  latitude: number; // Ecliptic latitude in degrees
  distanceAu: number;
  speedLongitude: number; // deg/day
  speedLatitude: number;
}

export interface RawEphemerisOutput {
  julianDayUt: number;
  julianDayEt: number;
  deltaTDays: number;
  ayanamsaValue: number;
  ascendantLongitude: number; // Sidereal Ascendant 0..360
  mcLongitude: number; // Sidereal MC 0..360
  planets: RawPlanetPosition[];
  sunriseIso: string;
  sunsetIso: string;
  prevSunriseIso: string;
  nextSunriseIso: string;
  isBeforeSunrise: boolean;
  highLatitudeFallbackUsed: boolean;
  providerName: string;
}

export interface RawHouseOutput {
  system: HouseSystemMode;
  ascendant: number;
  mc: number;
  cusps: number[]; // 12 house cusps [house1..house12] in sidereal degrees
  highLatitudeWarning?: string;
}

export interface LuminaryRange {
  startDate: string;
  endDate: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
}

export interface LuminarySample {
  utcIso: string;
  sunLon: number;
  moonLon: number;
  sunriseIso: string;
  fallback: boolean;
}

export interface IEphemerisProvider {
  calculateLuminaries(input: LuminaryRange): Promise<LuminarySample[]>;
  calculatePositions(
    input: NormalizedBirthInput,
    config: CalculationConfig,
  ): Promise<RawEphemerisOutput>;
  getHouseCusps(
    julianDayUt: number,
    lat: number,
    lon: number,
    system: string,
    ayanamsa?: AyanamsaMode,
  ): Promise<RawHouseOutput>;
}

export interface GrahaPosition {
  planet: PlanetName;
  longitude: number;
  latitude: number;
  rashi: string;
  rashiIndex: number; // 1..12
  degreeInRashi: number; // 0..30
  house: number; // 1..12 (Whole Sign or primary)
  bhavaChalitHouse: number; // 1..12 (Sripati / Equal cusp house)
  nakshatra: string;
  nakshatraIndex: number; // 1..27
  pada: number; // 1..4
  nakshatraLord: PlanetName;
  speed: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: DignityLabel;
  isVargottama: boolean;
  aspectsCast: number[];
  isPlanetWar?: boolean;
  planetWarResult?: 'VICTOR' | 'DEFEATED';
  planetWarOpponent?: PlanetName;
}

export interface DashaNode {
  level: 'MD' | 'AD' | 'PD' | 'SD';
  lord: PlanetName;
  startDate: string;
  endDate: string;
  durationYears: number;
  children?: DashaNode[];
}

export interface YogaMatch {
  id: string;
  name: string;
  sanskritName: string;
  category:
    | 'MAHAPURUSHA'
    | 'RAJA'
    | 'DHANA'
    | 'VIPAREETA'
    | 'NEOCHABHANGA'
    | 'DOSHA';
  isPresent: boolean;
  strengthScore: number; // 0..100
  involvedPlanets: PlanetName[];
  involvedHouses: number[];
  cancellationNotes?: string[];
  classicalSource: string;
  description?: string;
}

export interface FunctionalPlanetRole {
  planet: SevenPlanetName;
  lordOfHouses: number[];
  functionalRole: 'Benefic' | 'Yogakaraka' | 'Malefic' | 'Neutral' | 'Maraka';
  isYogakaraka: boolean;
  isMaraka: boolean;
}

export interface ShadbalaMetric {
  totalRupas: number;
  totalVirupas: number;
  requiredRupas: number;
  isAdequate: boolean;
  components: {
    sthanaBala: number;
    digBala: number;
    kalaBala: number;
    cheshtaBala: number;
    naisargikaBala: number;
    drikBala: number;
    saptavargajaBala: number; // sub-component of sthanaBala
    shadVargaBala: number;    // sub-component: 6-varga score
  };
  vimshopakaBala: number; // 0..20 five-varga Vimshopaka score
}

export interface PanchangaDetails {
  tithi: { number: number; name: string; paksha: 'Shukla' | 'Krishna' };
  vara: { name: string; sanskritName: string; planetRuler: SevenPlanetName; adjustedForSunrise: boolean };
  janmaRashi?: { name: string; sanskritName: string; index: number };
  nakshatra: {
    name: string;
    index: number;
    pada: number;
    lord: PlanetName;
    gana: 'Deva' | 'Manushya' | 'Rakshasa';
    nadi: 'Adi' | 'Madhya' | 'Antya';
  };
  nityaYoga: { name: string; index: number };
  karana: { name: string; index: number };
  namakaranaSyllables: string[];
  birthPadaSyllable: string;
  suggestedNames?: string[];
}

export interface ChartSnapshot {
  id: string;
  birthInput: BirthInput;
  config: CalculationConfig;
  julianDayUt: number;
  ayanamsaValue: number;
  sunrise: string;
  sunset: string;
  isMinor: boolean;
  highLatitudeWarning?: string;
  panchanga: PanchangaDetails;
  lagna: {
    rashi: string;
    rashiIndex: number;
    degree: number;
    degreeInRashi: number;
    nakshatra: string;
    nakshatraIndex: number;
    pada: number;
    lord: SevenPlanetName;
  };
  grahas: GrahaPosition[];
  vargas: {
    D1: Record<number, string[]>;
    D9: Record<number, string[]>;
    D10: Record<number, string[]>;
    D24: Record<number, string[]>;
    D7: Record<number, string[]>;
  };
  bhavaChalit: Record<number, string[]>;
  houseCusps: number[];
  functionalRoles: FunctionalPlanetRole[];
  maitriMatrix: Record<SevenPlanetName, Record<SevenPlanetName, DignityLabel>>;
  shadbala: Record<SevenPlanetName, ShadbalaMetric>;
  ashtakavarga: {
    bav: Record<SevenPlanetName, number[]>;      // raw BAV, 7x12
    sav: number[];                                // raw SAV, 12
    bavSodhita: Record<SevenPlanetName, number[]>; // after Trikona Sodhana
    savSodhita: number[];                         // after both Sodhanas (primary display)
  };
  dashas: DashaNode[];          // Vimshottari
  dashas2?: DashaNode[];        // Ashtottari (only when ashtottariApplicable=true)
  ashtottariApplicable?: boolean;
  yogas: YogaMatch[];
  createdAt: string;
}

export type ReportLanguage = 'en' | 'te' | 'hi' | 'sa';

export interface PhalitaCitationTag {
  id: string;
  label: string;
  classicalSource: string;
  jsonPath: string;
  planet?: PlanetName;
  house?: number;
  yogaId?: string;
  mathSummary: string;
}

export interface PhalitaSection {
  key:
    | 'panchanga_namakarana'
    | 'temperament_lagna'
    | 'education_intellect'
    | 'vitality_lifestyle'
    | 'career_dharma'
    | 'relationships_support'
    | 'life_timeline';
  title: string;
  paragraphs: Array<{
    text: string;
    citations: PhalitaCitationTag[];
  }>;
}

export interface PhalitaReport {
  chartId: string;
  language: ReportLanguage;
  mode: 'deterministic' | 'gemini-grounded';
  isMinorSafeMode: boolean;
  generatedAt: string;
  disclaimer: string;
  sections: PhalitaSection[];
}

export interface GeocodeResult {
  placeName: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
  country?: string;
  source: 'local' | 'nominatim' | 'google-maps';
}

// ─── Muhurtha / Electional ───────────────────────────────────────────────────

export interface MuhurthaScore {
  date: string;
  time: string;
  tithi: { number: number; name: string; quality: 'shubha' | 'madhya' | 'ashubha' };
  vara: { name: string; quality: 'soumya' | 'krura' };
  nakshatra: { name: string; index: number; type: string; quality: 'shubha' | 'madhya' | 'ashubha' };
  nityaYoga: { name: string; quality: 'shubha' | 'ashubha' };
  karana: { name: string; quality: 'shubha' | 'ashubha' };
  totalScore: number;
  recommendation: 'excellent' | 'good' | 'neutral' | 'avoid';
  activityType: MuhurthaActivityType;
}

export interface MuhurthaRequest {
  startDate: string;
  endDate: string;
  activityType: MuhurthaActivityType;
  placeName: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
  topN?: number;
}

// ─── Gochara / Transit ───────────────────────────────────────────────────────

export interface TransitPlanetResult {
  planet: PlanetName;
  transitLongitude: number;
  transitRashi: string;
  transitRashiIndex: number;
  transitNakshatra: string;
  transitHouseFromLagna: number;
  transitHouseFromMoon: number;
  isRetrograde: boolean;
  dignity: DignityLabel;
  gochara: {
    isAuspicious: boolean;
    hasVedha: boolean;
    vedhaObstructor?: PlanetName;
    quality: 'shubha' | 'madhya' | 'ashubha';
    description: string;
  };
  natalConjunctions: PlanetName[];
  natalAspects: number[];
}

export interface GocharaResult {
  chartId: string;
  transitDate: string;
  natalMoonRashi: string;
  natalMoonRashiIndex: number;
  natalLagnaRashiIndex: number;
  planets: TransitPlanetResult[];
  overallQuality: 'shubha' | 'madhya' | 'ashubha';
  summary: string;
}

// ─── Kundali Milan / Ashta Koota ─────────────────────────────────────────────

export interface KootaResult {
  name: string;
  sanskritName: string;
  maxScore: number;
  score: number;
  hasDosha: boolean;
  doshaName?: string;
  description: string;
}

export interface KundaliMilanResult {
  chart1Id: string;
  chart2Id: string;
  chart1Name: string;
  chart2Name: string;
  kootas: KootaResult[];
  totalScore: number;
  maxScore: 36;
  compatibility: 'excellent' | 'good' | 'acceptable' | 'poor' | 'incompatible';
  mangalDosha: { chart1: boolean; chart2: boolean; isCancelled: boolean };
  summary: string;
}
