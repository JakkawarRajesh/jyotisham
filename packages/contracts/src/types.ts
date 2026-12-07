export type AyanamsaMode = 'LAHIRI' | 'RAMAN' | 'KP' | 'TRUE_CHITRA';
export type NodeMode = 'TRUE' | 'MEAN';
export type HouseSystemMode = 'WHOLE_SIGN' | 'SRIPATI' | 'EQUAL';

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
  janmaNama?: string; // Optional Janma Nama / Rashi Nama starting from Birth Pada Akshara
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:MM:SS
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

export interface IEphemerisProvider {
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
  };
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
    bav: Record<SevenPlanetName, number[]>;
    sav: number[];
  };
  dashas: DashaNode[];
  yogas: YogaMatch[];
  createdAt: string;
}

export type ReportLanguage = 'en' | 'te' | 'hi';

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
  source: 'nominatim' | 'google-maps';
}
