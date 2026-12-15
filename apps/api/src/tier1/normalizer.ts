import { DateTime } from 'luxon';
import { getBirthInstants } from '@jyotisham/contracts';
import type {
  AyanamsaMode,
  BirthInput,
  CalculationConfig,
  IEphemerisProvider,
  LuminaryRange,
  LuminarySample,
  NormalizedBirthInput,
  RawEphemerisOutput,
  RawHouseOutput,
} from '@jyotisham/contracts';

/**
 * Converts local civil birth date/time + historical IANA timezone into
 * UTC ISO, Julian Day UT, DST status, and minor-safety classification.
 */
export function normalizeBirthInput(
  input: BirthInput,
  referenceDateUtc?: DateTime,
): NormalizedBirthInput {
  const instants = getBirthInstants(input.birthDate, input.birthTime, input.ianaTimezone);
  if (!instants.length) throw new Error('Invalid or skipped birth date/time or timezone');
  // A repeated hour previously depended on the current season of the server.
  // Older clients without an explicit choice consistently get the earlier instant.
  const localDt = input.utcOffsetMinutes === undefined
    ? instants[0]
    : instants.find((instant) => instant.offset === input.utcOffsetMinutes);
  if (!localDt) throw new Error('The UTC offset does not match the birth date, time and time zone.');

  const utcDt = localDt.toUTC();
  const julianDayUt = 2440587.5 + utcDt.toMillis() / 86400000;
  const ref = referenceDateUtc ?? DateTime.utc();
  const ageYears = ref.diff(utcDt, 'years').years;

  return {
    ...input,
    utcIso: utcDt.toISO() ?? '',
    localIso: localDt.toISO() ?? '',
    utcOffsetMinutes: localDt.offset,
    isDst: localDt.isInDST,
    julianDayUt,
    civilWeekdayIndex: localDt.weekday % 7, // 0 = Sunday .. 6 = Saturday
    ageYearsAtReference: Number(ageYears.toFixed(4)),
    isMinor: ageYears < 18,
  };
}

/**
 * HTTP adapter implementing IEphemerisProvider against the isolated Tier 1 Ganita microservice
 * (either services/ganita-ts or services/ganita-py).
 */
export class HttpEphemerisProvider implements IEphemerisProvider {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public async calculateLuminaries(input: LuminaryRange): Promise<LuminarySample[]> {
    const response = await fetch(`${this.baseUrl}/v1/ganita/luminaries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error(`Tier 1 luminary calculation failed (${response.status})`);
    return await response.json() as LuminarySample[];
  }

  public async calculatePositions(
    input: NormalizedBirthInput,
    config: CalculationConfig,
  ): Promise<RawEphemerisOutput> {
    const response = await fetch(`${this.baseUrl}/v1/ganita/positions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, config }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Tier 1 Ganita service error (${response.status}): ${body}`);
    }

    return (await response.json()) as RawEphemerisOutput;
  }

  public async getHouseCusps(
    julianDayUt: number,
    lat: number,
    lon: number,
    system: string,
    ayanamsa: AyanamsaMode = 'LAHIRI',
  ): Promise<RawHouseOutput> {
    const response = await fetch(`${this.baseUrl}/v1/ganita/houses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        julianDayUt,
        latitude: lat,
        longitude: lon,
        system,
        ayanamsa,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Tier 1 house cusp error (${response.status}): ${body}`);
    }

    return (await response.json()) as RawHouseOutput;
  }
}
