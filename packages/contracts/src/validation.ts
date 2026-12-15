import { z } from 'zod';
import { DateTime, IANAZone } from 'luxon';

export const AyanamsaModeSchema = z.enum(['LAHIRI', 'RAMAN', 'KP', 'TRUE_CHITRA']);
export const NodeModeSchema = z.enum(['TRUE', 'MEAN']);
export const HouseSystemModeSchema = z.enum(['WHOLE_SIGN', 'SRIPATI', 'EQUAL']);

// Luxon also accepts "local", "system" and fixed offsets. Those can change
// across machines or lose the historical rules of the named birth location.
export function isValidTimeZone(zone: string): boolean {
  return zone === 'UTC' || (zone.includes('/') && IANAZone.isValidZone(zone));
}

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;

/** Every instant matching this civil time, earliest first. A skipped time has none. */
export function getBirthInstants(birthDate: string, birthTime: string, ianaTimezone: string): DateTime[] {
  const time = birthTime.length === 5 ? `${birthTime}:00` : birthTime;
  if (!datePattern.test(birthDate) || !timePattern.test(time) || !isValidTimeZone(ianaTimezone)) return [];
  const civilTime = `${birthDate}T${time}`;
  const local = DateTime.fromISO(civilTime, { zone: ianaTimezone });
  // Luxon advances skipped times into the next valid hour or even the next date.
  if (!local.isValid || local.toISO({ includeOffset: false, suppressMilliseconds: true }) !== civilTime) return [];
  return local.getPossibleOffsets().sort((a, b) => a.toMillis() - b.toMillis());
}

/** Offsets in minutes east of UTC, ordered by the instants they represent. */
export function getBirthOffsets(birthDate: string, birthTime: string, ianaTimezone: string): number[] {
  return getBirthInstants(birthDate, birthTime, ianaTimezone).map((instant) => instant.offset);
}

export const BirthInputSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  fullName: z.string().trim().min(1, 'Full name is required').max(100, 'Full name max 100 chars'),
  isExample: z.boolean().optional(),
  exampleKind: z.literal('newborn').optional(),
  janmaNama: z
    .string()
    .trim()
    .max(100, 'Janma Nama max 100 chars')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  birthDate: z
    .string()
    .regex(datePattern, 'birthDate must match YYYY-MM-DD')
    .refine((val) => {
      const dt = DateTime.fromISO(val, { zone: 'UTC' });
      return dt.isValid;
    }, 'Invalid calendar birthDate'),
  birthTime: z
    .string()
    .regex(timePattern, 'birthTime must match HH:MM:SS (24-hour)'),
  // Historical named zones can have offsets that include seconds.
  utcOffsetMinutes: z.number().finite().optional(),
  placeName: z.string().trim().min(1, 'placeName is required').max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  ianaTimezone: z
    .string()
    .min(1)
    .refine(isValidTimeZone, 'Invalid IANA timezone identifier'),
});

export const CalculationConfigSchema = z.object({
  ayanamsa: AyanamsaModeSchema.default('LAHIRI'),
  nodeType: NodeModeSchema.default('TRUE'),
  houseSystem: HouseSystemModeSchema.default('WHOLE_SIGN'),
  dashaYearDays: z
    .number()
    .refine((v) => v === 365.2425 || v === 360, 'dashaYearDays must be 365.2425 or 360')
    .default(365.2425),
  includeRahuKetuAspects: z.boolean().optional().default(true),
});

export const CalculateChartRequestSchema = z.object({
  birthInput: BirthInputSchema.superRefine(({ birthDate, birthTime, ianaTimezone, utcOffsetMinutes }, ctx) => {
    const offsets = getBirthOffsets(birthDate, birthTime, ianaTimezone);
    if (!offsets.length) {
      // Leave malformed input to the individual field validators above.
      if (datePattern.test(birthDate) && timePattern.test(birthTime) && isValidTimeZone(ianaTimezone)
        && DateTime.fromISO(birthDate, { zone: 'UTC' }).isValid) {
        ctx.addIssue({
          code: 'custom', path: ['birthTime'],
          message: 'That local time was skipped when the clocks changed. Check the birth time and time zone.',
        });
      }
    } else if (utcOffsetMinutes !== undefined && !offsets.includes(utcOffsetMinutes)) {
      ctx.addIssue({
        code: 'custom', path: ['utcOffsetMinutes'],
        message: 'The UTC offset does not match the birth date, time and time zone.',
      });
    }
  }),
  config: CalculationConfigSchema.optional(),
});

export const DashaQuerySchema = z.object({
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'targetDate must match YYYY-MM-DD'),
});

export const ReportRequestSchema = z.object({
  language: z.enum(['en', 'te', 'hi', 'sa']).default('en'),
  useGemini: z.boolean().optional().default(false),
});
