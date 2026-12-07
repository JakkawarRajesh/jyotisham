import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { z } from 'zod';
import {
  AyanamsaModeSchema,
  CalculationConfigSchema,
  HouseSystemModeSchema,
  type NormalizedBirthInput,
} from '@jyotisham/contracts';
import { SwissEphemerisWasmProvider } from './provider.js';

const PositionsRequestSchema = z.object({
  input: z.object({
    id: z.string(),
    fullName: z.string(),
    birthDate: z.string(),
    birthTime: z.string(),
    placeName: z.string(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    ianaTimezone: z.string(),
    utcIso: z.string(),
    localIso: z.string(),
    utcOffsetMinutes: z.number(),
    isDst: z.boolean(),
    julianDayUt: z.number(),
    civilWeekdayIndex: z.number().int().min(0).max(6),
    ageYearsAtReference: z.number(),
    isMinor: z.boolean(),
  }),
  config: CalculationConfigSchema,
});

const HousesRequestSchema = z.object({
  julianDayUt: z.number(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  system: HouseSystemModeSchema.default('WHOLE_SIGN'),
  ayanamsa: AyanamsaModeSchema.default('LAHIRI'),
});

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? '*' }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', async (_req: Request, res: Response) => {
  try {
    await SwissEphemerisWasmProvider.getInstance();
    res.json({
      status: 'ok',
      tier: 'Tier 1 Ganita Engine',
      provider: 'sweph-wasm',
      ephemeris: 'Swiss Ephemeris JPL DE431/DE441 (.se1)',
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: err instanceof Error ? err.message : 'Unknown initialization error',
    });
  }
});

app.post('/v1/ganita/positions', async (req: Request, res: Response) => {
  const parsed = PositionsRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid Ganita positions payload', details: parsed.error.flatten() });
    return;
  }

  try {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const output = await provider.calculatePositions(
      parsed.data.input as NormalizedBirthInput,
      parsed.data.config,
    );
    res.json(output);
  } catch (err) {
    res.status(500).json({
      error: 'Ganita ephemeris calculation failed',
      message: err instanceof Error ? err.message : 'Unknown calculation error',
    });
  }
});

app.post('/v1/ganita/houses', async (req: Request, res: Response) => {
  const parsed = HousesRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid house cusp payload', details: parsed.error.flatten() });
    return;
  }

  try {
    const provider = await SwissEphemerisWasmProvider.getInstance();
    const output = await provider.getHouseCusps(
      parsed.data.julianDayUt,
      parsed.data.latitude,
      parsed.data.longitude,
      parsed.data.system,
      parsed.data.ayanamsa,
    );
    res.json(output);
  } catch (err) {
    res.status(500).json({
      error: 'House cusp calculation failed',
      message: err instanceof Error ? err.message : 'Unknown house calculation error',
    });
  }
});

const port = Number(process.env.PORT ?? 8001);
if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`[Tier 1 Ganita] Swiss Ephemeris WASM service listening on http://localhost:${port}`);
  });
}

export { app };
