import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DateTime } from 'luxon';
import type {
  AyanamsaMode,
  CalculationConfig,
  HouseSystemMode,
  IEphemerisProvider,
  LuminaryRange,
  LuminarySample,
  NormalizedBirthInput,
  PlanetName,
  RawEphemerisOutput,
  RawHouseOutput,
  RawPlanetPosition,
} from '@jyotisham/contracts';
import SwissEPH from 'sweph-wasm';

const require = createRequire(import.meta.url);

interface EmscriptenSwissModule {
  FS: {
    analyzePath: (p: string, dontResolveLastLink?: boolean) => { exists: boolean };
    mkdir: (p: string) => void;
    writeFile: (p: string, data: Uint8Array) => void;
    createDataFile: (
      parent: string,
      name: string,
      data: Uint8Array,
      canRead: boolean,
      canWrite: boolean,
      canOwn: boolean,
    ) => void;
  };
  _malloc: (size: number) => number;
  _free: (ptr: number) => void;
  _swe_set_ephe_path: (ptr: number) => void;
  lengthBytesUTF8: (str: string) => number;
  stringToUTF8: (str: string, outPtr: number, maxBytesToWrite: number) => void;
}

const normalizeDegrees = (deg: number): number => {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
};

/**
 * Pure Tier 1 (Ganita) Swiss Ephemeris WebAssembly provider.
 * Zero astrological interpretations: outputs only astronomical Julian Days,
 * sidereal longitudes/latitudes/speeds, house cusps, and solar rise/set instants.
 */
export class SwissEphemerisWasmProvider implements IEphemerisProvider {
  private static instancePromise: Promise<SwissEphemerisWasmProvider> | null = null;
  private readonly swe: SwissEPH;
  private readonly wasmModule: EmscriptenSwissModule;
  private readonly epheFilesDir: string;
  private readonly mountedFiles = new Set<string>();

  private constructor(swe: SwissEPH, wasmModule: EmscriptenSwissModule, epheFilesDir: string) {
    this.swe = swe;
    this.wasmModule = wasmModule;
    this.epheFilesDir = epheFilesDir;
  }

  public static async getInstance(): Promise<SwissEphemerisWasmProvider> {
    if (!SwissEphemerisWasmProvider.instancePromise) {
      SwissEphemerisWasmProvider.instancePromise = SwissEphemerisWasmProvider.create();
    }
    return SwissEphemerisWasmProvider.instancePromise;
  }

  private static async create(): Promise<SwissEphemerisWasmProvider> {
    const swephEntryDir = path.dirname(require.resolve('sweph-wasm'));
    const wasmPath = path.join(swephEntryDir, 'wasm', 'swisseph.wasm');
    const epheDir = path.join(swephEntryDir, 'ephe');
    const wasmFactoryImport = require('sweph-wasm/wasm/swisseph') as {
      default?: (opts: { wasmBinary: Uint8Array }) => Promise<EmscriptenSwissModule>;
    };
    const wasmFactory = wasmFactoryImport.default;
    if (typeof wasmFactory !== 'function') {
      throw new Error('Unable to load sweph-wasm WASM factory');
    }

    const wasmBinary = fs.readFileSync(wasmPath);
    const mod = await wasmFactory({ wasmBinary });
    const swe = new (SwissEPH as unknown as new (m: EmscriptenSwissModule) => SwissEPH)(mod);

    if (!mod.FS.analyzePath('/ephe', true).exists) {
      mod.FS.mkdir('/ephe');
    }

    const provider = new SwissEphemerisWasmProvider(swe, mod, epheDir);
    provider.mountEphemerisRange(1800, 2399);
    provider.setNativeEphePath('/ephe');
    return provider;
  }

  private setNativeEphePath(ephePath: string): void {
    const byteLen = this.wasmModule.lengthBytesUTF8(ephePath) + 1;
    const ptr = this.wasmModule._malloc(byteLen);
    try {
      this.wasmModule.stringToUTF8(ephePath, ptr, byteLen);
      this.wasmModule._swe_set_ephe_path(ptr);
    } finally {
      this.wasmModule._free(ptr);
    }
  }

  private mountEphemerisForYear(year: number): void {
    // Swiss Ephemeris files cover 600-year blocks: _00 (0..599), _06 (600..1199),
    // _12 (1200..1799), _18 (1800..2399), _24 (2400..2999), m06 (-600..-1), etc.
    const blockStart = Math.floor(year / 600) * 6;
    const suffix = blockStart >= 0 ? `_${String(blockStart).padStart(2, '0')}` : `m${String(Math.abs(blockStart)).padStart(2, '0')}`;
    const prefixes = ['sepl', 'semo', 'seas'];
    let mountedAny = false;

    for (const prefix of prefixes) {
      const fileName = `${prefix}${suffix}.se1`;
      if (this.mountedFiles.has(fileName)) continue;
      const diskPath = path.join(this.epheFilesDir, fileName);
      if (fs.existsSync(diskPath)) {
        const bytes = new Uint8Array(fs.readFileSync(diskPath));
        this.wasmModule.FS.createDataFile('/ephe', fileName, bytes, true, true, true);
        this.mountedFiles.add(fileName);
        mountedAny = true;
      }
    }

    if (mountedAny) {
      this.setNativeEphePath('/ephe');
    }
  }

  private mountEphemerisRange(startYear: number, endYear: number): void {
    for (let y = startYear; y <= endYear; y += 600) {
      this.mountEphemerisForYear(y);
    }
  }

  private resolveAyanamsaFlag(mode: AyanamsaMode): number {
    switch (mode) {
      case 'LAHIRI':
        return this.swe.SE_SIDM_LAHIRI;
      case 'RAMAN':
        return this.swe.SE_SIDM_RAMAN;
      case 'KP':
        return this.swe.SE_SIDM_KRISHNAMURTI;
      case 'TRUE_CHITRA':
        return this.swe.SE_SIDM_TRUE_CITRA;
    }
  }

  private resolveHouseCode(system: string): { code: 'W' | 'O' | 'E'; normalizedSystem: HouseSystemMode } {
    switch (system) {
      case 'SRIPATI':
        return { code: 'O', normalizedSystem: 'SRIPATI' };
      case 'EQUAL':
        return { code: 'E', normalizedSystem: 'EQUAL' };
      case 'WHOLE_SIGN':
      default:
        return { code: 'W', normalizedSystem: 'WHOLE_SIGN' };
    }
  }

  private jdUtToLocalIso(jdUt: number, ianaTimezone: string): string {
    const utc = this.swe.swe_jdut1_to_utc(jdUt, this.swe.SE_GREG_CAL);
    const wholeSec = Math.floor(utc.second);
    const millisecond = Math.round((utc.second - wholeSec) * 1000);
    const dt = DateTime.utc(
      utc.year,
      utc.month,
      utc.day,
      utc.hour,
      utc.minute,
      wholeSec,
      Math.min(999, Math.max(0, millisecond)),
    ).setZone(ianaTimezone);
    return dt.toISO() ?? dt.toUTC().toISO() ?? '';
  }

  private computeSolarEvents(
    localBirth: DateTime,
    ianaTimezone: string,
    lat: number,
    lon: number,
    birthJdUt: number,
  ): {
    sunriseIso: string;
    sunsetIso: string;
    prevSunriseIso: string;
    nextSunriseIso: string;
    isBeforeSunrise: boolean;
    highLatitudeFallbackUsed: boolean;
  } {
    const localStartOfDay = localBirth.startOf('day');
    const utcStart = localStartOfDay.toUTC();
    const startSec = utcStart.second + utcStart.millisecond / 1000;
    const [, startDayJdUt] = this.swe.swe_utc_to_jd(
      utcStart.year,
      utcStart.month,
      utcStart.day,
      utcStart.hour,
      utcStart.minute,
      startSec,
      this.swe.SE_GREG_CAL,
    );

    const flags = this.swe.SEFLG_SWIEPH;
    const riseMask = this.swe.SE_CALC_RISE | this.swe.SE_BIT_DISC_CENTER;
    const setMask = this.swe.SE_CALC_SET | this.swe.SE_BIT_DISC_CENTER;

    let sunriseJd = Number.NaN;
    let sunsetJd = Number.NaN;
    let prevSunriseJd = Number.NaN;
    let nextSunriseJd = Number.NaN;
    let highLatitudeFallbackUsed = false;

    try {
      sunriseJd = this.swe.swe_rise_trans(
        startDayJdUt,
        this.swe.SE_SUN,
        null,
        flags,
        riseMask,
        [lon, lat, 0],
        1013.25,
        15,
      );
      sunsetJd = this.swe.swe_rise_trans(
        Number.isFinite(sunriseJd) && sunriseJd > 0 ? sunriseJd : startDayJdUt,
        this.swe.SE_SUN,
        null,
        flags,
        setMask,
        [lon, lat, 0],
        1013.25,
        15,
      );
      prevSunriseJd = this.swe.swe_rise_trans(
        startDayJdUt - 1.25,
        this.swe.SE_SUN,
        null,
        flags,
        riseMask,
        [lon, lat, 0],
        1013.25,
        15,
      );
      nextSunriseJd = this.swe.swe_rise_trans(
        (Number.isFinite(sunriseJd) && sunriseJd > 0 ? sunriseJd : startDayJdUt) + 0.25,
        this.swe.SE_SUN,
        null,
        flags,
        riseMask,
        [lon, lat, 0],
        1013.25,
        15,
      );
    } catch {
      highLatitudeFallbackUsed = true;
    }

    const validRise = Number.isFinite(sunriseJd) && sunriseJd > startDayJdUt - 0.5 && sunriseJd < startDayJdUt + 1.5;
    const validSet = Number.isFinite(sunsetJd) && sunsetJd > startDayJdUt && sunsetJd < startDayJdUt + 2.0;

    if (!validRise || !validSet) {
      highLatitudeFallbackUsed = true;
      // Solar-mean 06:00 / 18:00 fallback for polar night/day above Arctic/Antarctic circles
      const fallbackRise = localStartOfDay.set({ hour: 6, minute: 0, second: 0 });
      const fallbackSet = localStartOfDay.set({ hour: 18, minute: 0, second: 0 });
      return {
        sunriseIso: fallbackRise.toISO() ?? '',
        sunsetIso: fallbackSet.toISO() ?? '',
        prevSunriseIso: fallbackRise.minus({ days: 1 }).toISO() ?? '',
        nextSunriseIso: fallbackRise.plus({ days: 1 }).toISO() ?? '',
        isBeforeSunrise: localBirth < fallbackRise,
        highLatitudeFallbackUsed,
      };
    }

    return {
      sunriseIso: this.jdUtToLocalIso(sunriseJd, ianaTimezone),
      sunsetIso: this.jdUtToLocalIso(sunsetJd, ianaTimezone),
      prevSunriseIso:
        Number.isFinite(prevSunriseJd) && prevSunriseJd > 0
          ? this.jdUtToLocalIso(prevSunriseJd, ianaTimezone)
          : this.jdUtToLocalIso(sunriseJd - 1, ianaTimezone),
      nextSunriseIso:
        Number.isFinite(nextSunriseJd) && nextSunriseJd > 0
          ? this.jdUtToLocalIso(nextSunriseJd, ianaTimezone)
          : this.jdUtToLocalIso(sunriseJd + 1, ianaTimezone),
      isBeforeSunrise: birthJdUt < sunriseJd,
      highLatitudeFallbackUsed,
    };
  }

  /** One local day of solar events and one Swiss calculation per hourly sample.
   * Step in elapsed time to skip missing hours and preserve both DST folds. */
  public async calculateLuminaries(input: LuminaryRange): Promise<LuminarySample[]> {
    const { startDate, endDate, latitude, longitude, ianaTimezone: zone } = input;
    const start = DateTime.fromISO(startDate, { zone });
    const last = DateTime.fromISO(endDate, { zone });
    if (!start.isValid || !last.isValid || last < start || last.diff(start, 'days').days > 90) {
      throw new RangeError('Invalid date range or timezone');
    }
    const end = last.plus({ days: 1 }).startOf('day');
    const result: LuminarySample[] = [];
    const flags = this.swe.SEFLG_SWIEPH | this.swe.SEFLG_SIDEREAL | this.swe.SEFLG_SPEED;
    this.swe.swe_set_sid_mode(this.swe.SE_SIDM_LAHIRI, 0, 0);
    let date = '';
    let sunriseIso = '';
    let fallback = false;
    for (let dt = start; dt < end; dt = dt.plus({ hours: 1 })) {
      const utc = dt.toUTC();
      const [, jd] = this.swe.swe_utc_to_jd(
        utc.year, utc.month, utc.day, utc.hour, utc.minute, utc.second, this.swe.SE_GREG_CAL,
      );
      if (date !== dt.toISODate()) {
        date = dt.toISODate()!;
        this.mountEphemerisForYear(utc.year);
        const events = this.computeSolarEvents(dt, zone, latitude, longitude, jd);
        sunriseIso = events.sunriseIso;
        fallback = events.highLatitudeFallbackUsed;
      }
      result.push({
        utcIso: utc.toISO()!, sunriseIso, fallback,
        sunLon: normalizeDegrees(this.swe.swe_calc_ut(jd, this.swe.SE_SUN, flags)[0]),
        moonLon: normalizeDegrees(this.swe.swe_calc_ut(jd, this.swe.SE_MOON, flags)[0]),
      });
    }
    return result;
  }

  public async calculatePositions(
    input: NormalizedBirthInput,
    config: CalculationConfig,
  ): Promise<RawEphemerisOutput> {
    const utcDt = DateTime.fromISO(input.utcIso, { zone: 'UTC' });
    if (!utcDt.isValid) {
      throw new Error(`Invalid UTC timestamp: ${input.utcIso}`);
    }

    this.mountEphemerisForYear(utcDt.year);

    const secWithMs = utcDt.second + utcDt.millisecond / 1000;
    const [jdEt, jdUt] = this.swe.swe_utc_to_jd(
      utcDt.year,
      utcDt.month,
      utcDt.day,
      utcDt.hour,
      utcDt.minute,
      secWithMs,
      this.swe.SE_GREG_CAL,
    );
    const deltaTDays = this.swe.swe_deltat(jdUt);

    const ayanamsaFlag = this.resolveAyanamsaFlag(config.ayanamsa);
    this.swe.swe_set_sid_mode(ayanamsaFlag, 0, 0);
    const ayanamsaValue = this.swe.swe_get_ayanamsa_ut(jdUt);

    const calcFlags = this.swe.SEFLG_SWIEPH | this.swe.SEFLG_SIDEREAL | this.swe.SEFLG_SPEED;
    const bodyMap: Array<{ planet: Exclude<PlanetName, 'Ketu'>; id: number }> = [
      { planet: 'Sun', id: this.swe.SE_SUN },
      { planet: 'Moon', id: this.swe.SE_MOON },
      { planet: 'Mars', id: this.swe.SE_MARS },
      { planet: 'Mercury', id: this.swe.SE_MERCURY },
      { planet: 'Jupiter', id: this.swe.SE_JUPITER },
      { planet: 'Venus', id: this.swe.SE_VENUS },
      { planet: 'Saturn', id: this.swe.SE_SATURN },
      {
        planet: 'Rahu',
        id: config.nodeType === 'MEAN' ? this.swe.SE_MEAN_NODE : this.swe.SE_TRUE_NODE,
      },
    ];

    const planets: RawPlanetPosition[] = [];
    for (const item of bodyMap) {
      const res = this.swe.swe_calc_ut(jdUt, item.id, calcFlags);
      planets.push({
        planet: item.planet,
        longitude: normalizeDegrees(res[0]),
        latitude: res[1],
        distanceAu: res[2],
        speedLongitude: res[3],
        speedLatitude: res[4],
      });
    }

    const rahu = planets.find((p) => p.planet === 'Rahu');
    if (!rahu) {
      throw new Error('Failed to compute Rahu lunar node position');
    }

    planets.push({
      planet: 'Ketu',
      longitude: normalizeDegrees(rahu.longitude + 180),
      latitude: -rahu.latitude,
      distanceAu: rahu.distanceAu,
      speedLongitude: rahu.speedLongitude,
      speedLatitude: -rahu.speedLatitude,
    });

    const houseInfo = await this.getHouseCusps(
      jdUt,
      input.latitude,
      input.longitude,
      config.houseSystem,
      config.ayanamsa,
    );

    const solar = this.computeSolarEvents(
      utcDt.setZone(input.ianaTimezone),
      input.ianaTimezone,
      input.latitude,
      input.longitude,
      jdUt,
    );

    return {
      julianDayUt: jdUt,
      julianDayEt: jdEt,
      deltaTDays,
      ayanamsaValue,
      ascendantLongitude: houseInfo.ascendant,
      mcLongitude: houseInfo.mc,
      planets,
      sunriseIso: solar.sunriseIso,
      sunsetIso: solar.sunsetIso,
      prevSunriseIso: solar.prevSunriseIso,
      nextSunriseIso: solar.nextSunriseIso,
      isBeforeSunrise: solar.isBeforeSunrise,
      highLatitudeFallbackUsed: solar.highLatitudeFallbackUsed,
      providerName: 'sweph-wasm',
    };
  }

  public async getHouseCusps(
    julianDayUt: number,
    lat: number,
    lon: number,
    system: string,
    ayanamsa: AyanamsaMode = 'LAHIRI',
  ): Promise<RawHouseOutput> {
    const ayanamsaFlag = this.resolveAyanamsaFlag(ayanamsa);
    this.swe.swe_set_sid_mode(ayanamsaFlag, 0, 0);

    const { code, normalizedSystem } = this.resolveHouseCode(system);
    let highLatitudeWarning: string | undefined;

    if (Math.abs(lat) > 60) {
      highLatitudeWarning = `High-latitude coordinate (${lat.toFixed(2)}°): polar Ascendant and house cusp geometry require Equal/Whole Sign safeguards.`;
    }

    let housesResult = this.swe.swe_houses_ex(
      julianDayUt,
      this.swe.SEFLG_SIDEREAL,
      lat,
      lon,
      code,
    );

    const cuspsRaw = Array.from(housesResult.cusps).slice(1, 13).map(normalizeDegrees);
    const hasInvalidCusp =
      cuspsRaw.length !== 12 || cuspsRaw.some((val) => !Number.isFinite(val)) || !Number.isFinite(housesResult.ascmc[0]);

    if (hasInvalidCusp) {
      highLatitudeWarning = `House system ${normalizedSystem} encountered a high-latitude singularity at ${lat.toFixed(2)}°; reverted to Equal House cusps.`;
      housesResult = this.swe.swe_houses_ex(
        julianDayUt,
        this.swe.SEFLG_SIDEREAL,
        lat,
        lon,
        'E',
      );
    }

    const ascendant = normalizeDegrees(housesResult.ascmc[0]);
    const mc = normalizeDegrees(housesResult.ascmc[1]);

    // Normalize Whole Sign cusps to sign boundaries starting at Lagna's Rashi
    const cusps =
      normalizedSystem === 'WHOLE_SIGN'
        ? Array.from({ length: 12 }, (_, idx) => {
            const lagnaRashiStart = Math.floor(ascendant / 30) * 30;
            return normalizeDegrees(lagnaRashiStart + idx * 30);
          })
        : Array.from(housesResult.cusps).slice(1, 13).map(normalizeDegrees);

    return {
      system: normalizedSystem,
      ascendant,
      mc,
      cusps,
      highLatitudeWarning,
    };
  }
}
