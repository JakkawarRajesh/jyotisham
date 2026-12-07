import { z } from 'zod';
import { DateTime } from 'luxon';

export const AyanamsaModeSchema = z.enum(['LAHIRI', 'RAMAN', 'KP', 'TRUE_CHITRA']);
export const NodeModeSchema = z.enum(['TRUE', 'MEAN']);
export const HouseSystemModeSchema = z.enum(['WHOLE_SIGN', 'SRIPATI', 'EQUAL']);

export const BirthInputSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  fullName: z.string().trim().min(1, 'Full name is required').max(100, 'Full name max 100 chars'),
  janmaNama: z
    .string()
    .trim()
    .max(100, 'Janma Nama max 100 chars')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'birthDate must match YYYY-MM-DD')
    .refine((val) => {
      const dt = DateTime.fromISO(val, { zone: 'UTC' });
      return dt.isValid;
    }, 'Invalid calendar birthDate'),
  birthTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/, 'birthTime must match HH:MM:SS (24-hour)'),
  placeName: z.string().trim().min(1, 'placeName is required').max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  ianaTimezone: z
    .string()
    .min(1)
    .refine((tz) => {
      const dt = DateTime.now().setZone(tz);
      return dt.isValid;
    }, 'Invalid IANA timezone identifier'),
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
  birthInput: BirthInputSchema,
  config: CalculationConfigSchema.optional(),
});

export const DashaQuerySchema = z.object({
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'targetDate must match YYYY-MM-DD'),
});

export const ReportRequestSchema = z.object({
  language: z.enum(['en', 'te', 'hi']).default('en'),
  useGemini: z.boolean().optional().default(false),
});
