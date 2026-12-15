import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { DateTime } from 'luxon';
import {
  BirthInputSchema,
  CalculateChartRequestSchema,
  DashaQuerySchema,
  ReportRequestSchema,
  type BirthInput,
  type CalculationConfig,
  type ChartSnapshot,
  type IEphemerisProvider,
  type PhalitaReport,
  type ReportLanguage,
} from '@jyotisham/contracts';
import { searchPlaces } from './services/geocode.js';
import { HttpEphemerisProvider, normalizeBirthInput } from './tier1/normalizer.js';
import { resolveActiveDashaChain } from './tier2/dasha.js';
import { buildChartSnapshot } from './tier2/engine.js';
import { computeGochara } from './tier2/gochara.js';
import { computeKundaliMilan } from './tier2/kundali-milan.js';
import { findBestMuhurtha } from './tier2/muhurtha.js';
import { generatePhalitaReport } from './tier3/synthesis.js';
import { renderJanmaPatrikaPdf } from './tier3/pdf.js';
import { pdfPersonName, pdfTitle } from './tier3/pdf-locale.js';

const calendarDate = z.string().date('Expected a valid calendar date in YYYY-MM-DD format');
const dashaDateQuery = DashaQuerySchema.extend({ targetDate: calendarDate });
const muhurthaRequest = BirthInputSchema.pick({
  latitude: true,
  longitude: true,
  ianaTimezone: true,
}).extend({
  startDate: calendarDate,
  endDate: calendarDate,
  activityType: z.enum(['vivaha', 'grihapravesh', 'vyapar', 'yatra', 'vidyarambha', 'general']),
  placeName: z.string().optional(),
  topN: z.number().int().positive().default(10),
});

export interface CreateAppOptions {
  ephemerisProvider?: IEphemerisProvider;
  repository?: ChartRepository;
  corsOrigin?: string;
  rateLimitMax?: number;
}

export interface ChartRepository {
  saveChart(chart: ChartSnapshot): Promise<ChartSnapshot>;
  getChartById(chartId: string): Promise<ChartSnapshot | null>;
  deleteChart(chartId: string): Promise<boolean>;
  saveReport(report: PhalitaReport): Promise<PhalitaReport>;
  getReport(chartId: string, language: ReportLanguage, mode: PhalitaReport['mode']): Promise<PhalitaReport | null>;
}

export class TransientChartRepository implements ChartRepository {
  private charts = new Map<string, ChartSnapshot>();
  private reports = new Map<string, PhalitaReport>();

  async saveChart(chart: ChartSnapshot): Promise<ChartSnapshot> {
    this.charts.set(chart.id, chart);
    if (this.charts.size > 100) {
      const oldest = Array.from(this.charts.values())
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      if (oldest) await this.deleteChart(oldest.id);
    }
    return chart;
  }

  async getChartById(chartId: string): Promise<ChartSnapshot | null> {
    return this.charts.get(chartId) ?? null;
  }

  async deleteChart(chartId: string): Promise<boolean> {
    const deleted = this.charts.delete(chartId);
    for (const key of this.reports.keys()) {
      if (key.startsWith(`${chartId}:`)) this.reports.delete(key);
    }
    return deleted;
  }

  async saveReport(report: PhalitaReport): Promise<PhalitaReport> {
    // A chart can be deleted or evicted while its report is being generated.
    if (!this.charts.has(report.chartId)) return report;
    this.reports.set(`${report.chartId}:${report.language}:${report.mode}`, report);
    return report;
  }

  async getReport(
    chartId: string,
    language: ReportLanguage,
    mode: PhalitaReport['mode'],
  ): Promise<PhalitaReport | null> {
    return this.reports.get(`${chartId}:${language}:${mode}`) ?? null;
  }
}

function asyncRoute(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function getAllowedCorsOrigins(configuredOrigins?: string): Set<string> {
  const rawOrigins = configuredOrigins ??
    (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  const origins = rawOrigins.split(',').map((origin) => origin.trim()).filter(Boolean);
  if (origins.length === 0 || origins.some((origin) => origin.includes('*'))) {
    throw new Error('Set CORS_ORIGIN to a comma-separated allowlist of exact origins; wildcard origins are not allowed');
  }

  for (const origin of origins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid CORS origin: ${origin}`);
    }
    if (parsed.origin !== origin || (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:')) {
      throw new Error(`CORS origin must be an exact origin${process.env.NODE_ENV === 'production' ? ' using HTTPS' : ''}: ${origin}`);
    }
  }
  return new Set(origins);
}

export function createApiApp(options: CreateAppOptions = {}): express.Express {
  const app = express();
  const provider: IEphemerisProvider =
    options.ephemerisProvider ??
    new HttpEphemerisProvider(process.env.GANITA_SERVICE_URL ?? 'http://localhost:8001');
  const repository: ChartRepository = options.repository ?? new TransientChartRepository();

  const allowedOrigins = getAllowedCorsOrigins(options.corsOrigin ?? process.env.CORS_ORIGIN);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
  }));
  // Includes PDFs, streamed reports and error responses, even on invalid input.
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
    next();
  });
  app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: options.rateLimitMax ?? 120,
    skip: req => req.method === 'GET' && req.path === '/v1/geocode' && req.query.local === '1',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
  }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/v1/health', asyncRoute(async (_req: Request, res: Response) => {
    let ganitaStatus = 'unknown';
    try {
      const url = (process.env.GANITA_SERVICE_URL ?? 'http://localhost:8001').replace(/\/+$/, '');
      const resp = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1500) });
      ganitaStatus = resp.ok ? 'online' : `http_${resp.status}`;
    } catch {
      ganitaStatus = 'unreachable';
    }

    res.json({
      status: 'ok',
      service: 'jyotisham-express-api',
      storage: 'browser-only',
      ganita: {
        status: ganitaStatus,
        url: process.env.GANITA_SERVICE_URL ?? 'http://localhost:8001',
      },
      geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  }));

  app.get('/api/v1/geocode', rateLimit({
    windowMs: 60_000,
    limit: 120,
    skip: req => req.query.local !== '1',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many local searches. Please try again shortly.' },
  }), asyncRoute(async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q || q.length > 200) {
      res.status(400).json({ error: 'Query parameter q must contain 1 to 200 characters' });
      return;
    }
    // A malformed or repeated local flag must never turn a suggestion into an external request.
    if (req.query.local !== undefined && req.query.local !== '1') {
      res.status(400).json({ error: 'Use local=1 for local suggestions' });
      return;
    }
    res.json(await searchPlaces(q, req.query.local === '1'));
  }));

  app.post('/api/v1/charts/calculate', asyncRoute(async (req: Request, res: Response) => {
    const parsed = CalculateChartRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid birth input or calculation config',
        details: parsed.error.flatten(),
      });
      return;
    }

    try {
      const chartId = `chart_${crypto.randomUUID()}`;
      const birthInput: BirthInput = {
        ...parsed.data.birthInput,
        id: chartId,
      };
      const config: CalculationConfig = parsed.data.config ?? {
        ayanamsa: 'LAHIRI',
        nodeType: 'TRUE',
        houseSystem: 'WHOLE_SIGN',
        dashaYearDays: 365.2425,
        includeRahuKetuAspects: true,
      };

      const normalized = normalizeBirthInput(birthInput);
      const raw = await provider.calculatePositions(normalized, config);
      const houses = await provider.getHouseCusps(
        raw.julianDayUt,
        normalized.latitude,
        normalized.longitude,
        config.houseSystem,
        config.ayanamsa,
      );

      const snapshot = buildChartSnapshot({
        chartId,
        input: normalized,
        config,
        raw,
        houses,
      });

      await repository.saveChart(snapshot);
      res.status(201).json(snapshot);
    } catch {
      res.status(500).json({ error: 'Chart calculation failed' });
    }
  }));

  app.delete('/api/v1/charts/:chartId', asyncRoute(async (req: Request, res: Response) => {
    const chartId = String(req.params.chartId);
    const deleted = await repository.deleteChart(chartId);
    if (!deleted) {
      res.status(404).json({ error: `Chart ${chartId} not found` });
      return;
    }
    res.json({ deleted: true, chartId });
  }));

  app.post('/api/v1/charts/:chartId/dasha', asyncRoute(async (req: Request, res: Response) => {
    const chartId = String(req.params.chartId);
    const snapshot = await repository.getChartById(chartId);
    if (!snapshot) {
      res.status(404).json({ error: `Chart ${chartId} not found` });
      return;
    }

    const parsed = dashaDateQuery.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid targetDate', details: parsed.error.flatten() });
      return;
    }

    const moon = snapshot.grahas.find((g) => g.planet === 'Moon');
    if (!moon) {
      res.status(500).json({ error: 'Snapshot missing Moon position' });
      return;
    }

    const normalized = normalizeBirthInput(snapshot.birthInput);
    const date = parsed.data.targetDate;
    const zone = snapshot.birthInput.ianaTimezone;
    // Anchor a calendar query to the chart's local noon. On the birthday, use
    // the actual birth instant so a late birth never resolves to before birth.
    const instant = date === snapshot.birthInput.birthDate
      ? normalized.utcIso
      : DateTime.fromISO(date + 'T12:00:00', { zone }).toUTC().toISO();
    if (!instant || DateTime.fromISO(instant, { zone }).toISODate() !== date) {
      res.status(400).json({ error: 'The selected date does not exist in this time zone.' });
      return;
    }
    const dashaData = resolveActiveDashaChain(
      moon.longitude,
      normalized.utcIso,
      instant,
      snapshot.config.dashaYearDays,
    );

    res.json({ ...dashaData, targetDate: date, targetInstant: instant });
  }));

  app.post('/api/v1/charts/:chartId/report', asyncRoute(async (req: Request, res: Response) => {
    const chartId = String(req.params.chartId);
    const snapshot = await repository.getChartById(chartId);
    if (!snapshot) {
      res.status(404).json({ error: `Chart ${chartId} not found` });
      return;
    }

    const parsed = ReportRequestSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid report options', details: parsed.error.flatten() });
      return;
    }

    const { language, useGemini } = parsed.data;
    const mode = useGemini && Boolean(process.env.GEMINI_API_KEY?.trim()) ? 'gemini-grounded' : 'deterministic';

    let report = await repository.getReport(snapshot.id, language, mode);
    if (!report) {
      report = await generatePhalitaReport(snapshot, language, useGemini);
      await repository.saveReport(report);
    }

    const wantsStream =
      req.query.stream === 'true' ||
      req.headers.accept?.includes('text/event-stream');

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Connection', 'keep-alive');
      res.write(`event: meta\ndata: ${JSON.stringify({ chartId: report.chartId, language: report.language, mode: report.mode, isMinorSafeMode: report.isMinorSafeMode, disclaimer: report.disclaimer })}\n\n`);
      for (const section of report.sections) {
        res.write(`event: section\ndata: ${JSON.stringify(section)}\n\n`);
      }
      res.write(`event: done\ndata: ${JSON.stringify({ report })}\n\n`);
      res.end();
      return;
    }

    res.json(report);
  }));

  app.get('/api/v1/charts/:chartId/pdf', asyncRoute(async (req: Request, res: Response) => {
    const parsedLanguage = ReportRequestSchema.shape.language.safeParse(req.query.language);
    if (!parsedLanguage.success) {
      res.status(400).json({ error: 'PDF language must be en, hi, te or sa' });
      return;
    }
    const language = parsedLanguage.data;
    const chartId = String(req.params.chartId);
    const snapshot = await repository.getChartById(chartId);
    if (!snapshot) {
      res.status(404).json({ error: `Chart ${chartId} not found` });
      return;
    }

    const report = await generatePhalitaReport(snapshot, language, false);
    const pdfBuffer = await renderJanmaPatrikaPdf(snapshot, report);
    const title = pdfTitle(language);

    // Preserve Indic vowel marks and conjuncts, excluding path separators, header
    // delimiters, control characters and bidirectional overrides.
    const cleanName = pdfPersonName(snapshot, language).normalize('NFC')
      .replace(/[^\p{L}\p{M}\p{N}\u200c\u200d ._'’-]+/gu, ' ')
      .replace(/\.{2,}/g, ' ')
      .replace(/ +/g, ' ')
      .replace(/^[^\p{L}\p{N}]+/u, '');
    let displayName = '';
    // Leave room for the prefix and extension on 255-byte filesystems.
    const maxNameBytes = 255 - Buffer.byteLength(`${title} - .pdf`);
    for (const { segment } of new Intl.Segmenter().segment(cleanName)) {
      if (Buffer.byteLength(displayName + segment) > maxNameBytes) break;
      displayName += segment;
    }
    displayName = displayName.replace(/[ .]+$/, '');
    const asciiName = (snapshot.birthInput.isExample ? pdfPersonName(snapshot, 'en') : displayName)
      .normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9._'-]+/g, ' ').slice(0, 230).trim();
    const filename = (prefix: string, name: string) => name ? `${prefix} - ${name}.pdf` : `${prefix}.pdf`;
    const fallback = filename(pdfTitle('en'), /[A-Za-z0-9]/.test(asciiName) ? asciiName : '');
    // RFC 6266 / RFC 8187. Legacy clients use the quoted ASCII filename.
    const encoded = encodeURIComponent(filename(title, displayName)).replace(/'/g, '%27');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Language', language);
    res.setHeader('Content-Disposition', `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`);
    res.send(pdfBuffer);
  }));

  // ── Gochara (Transit) ──────────────────────────────────────────────────────
  app.get('/api/v1/charts/:chartId/gochara', asyncRoute(async (req: Request, res: Response) => {
    const chartId = String(req.params.chartId);
    const snapshot = await repository.getChartById(chartId);
    if (!snapshot) {
      res.status(404).json({ error: `Chart ${chartId} not found` });
      return;
    }

    const date = calendarDate.safeParse(req.query.date ?? DateTime.now().setZone(snapshot.birthInput.ianaTimezone).toISODate());
    if (!date.success) {
      res.status(400).json({ error: 'date query parameter must be a valid YYYY-MM-DD date' });
      return;
    }
    const dateStr = date.data;

    // Build a transit NormalizedBirthInput for noon on the transit date at the natal chart's location
    const transitBirthInput: BirthInput = {
      id: `transit_${dateStr}`,
      fullName: 'Transit',
      birthDate: dateStr,
      birthTime: '12:00:00',
      placeName: snapshot.birthInput.placeName,
      latitude: snapshot.birthInput.latitude,
      longitude: snapshot.birthInput.longitude,
      ianaTimezone: snapshot.birthInput.ianaTimezone,
    };
    const transitNormalized = normalizeBirthInput(transitBirthInput);
    const transitRaw = await provider.calculatePositions(transitNormalized, snapshot.config);
    const result = computeGochara(snapshot, transitRaw, dateStr);
    res.json(result);
  }));

  // ── Kundali Milan (Compatibility) ─────────────────────────────────────────
  app.post('/api/v1/milan', asyncRoute(async (req: Request, res: Response) => {
    const body = req.body as {
      chart1Id?: string;
      chart2Id?: string;
      chart1Input?: unknown;
      chart2Input?: unknown;
    };
    if (typeof body?.chart1Id !== 'string' || !body.chart1Id || typeof body.chart2Id !== 'string' || !body.chart2Id) {
      res.status(400).json({ error: 'chart1Id and chart2Id are required' });
      return;
    }

    const resolveOrCompute = async (chartId: string, fallbackPayload: unknown): Promise<ChartSnapshot | null> => {
      const existing = await repository.getChartById(chartId);
      if (existing) return existing;
      if (!fallbackPayload) return null;
      const parsed = CalculateChartRequestSchema.safeParse(fallbackPayload);
      if (!parsed.success) return null;

      const config: CalculationConfig = parsed.data.config ?? {
        ayanamsa: 'LAHIRI',
        nodeType: 'TRUE',
        houseSystem: 'WHOLE_SIGN',
        dashaYearDays: 365.2425,
        includeRahuKetuAspects: true,
      };
      const normalized = normalizeBirthInput({ ...parsed.data.birthInput, id: chartId });
      const raw = await provider.calculatePositions(normalized, config);
      const houses = await provider.getHouseCusps(
        raw.julianDayUt,
        normalized.latitude,
        normalized.longitude,
        config.houseSystem,
        config.ayanamsa,
      );
      const computed = buildChartSnapshot({ chartId, input: normalized, config, raw, houses });
      await repository.saveChart(computed);
      return computed;
    };

    const [chart1, chart2] = await Promise.all([
      resolveOrCompute(String(body.chart1Id), body.chart1Input),
      resolveOrCompute(String(body.chart2Id), body.chart2Input),
    ]);
    if (!chart1) { res.status(404).json({ error: `Chart ${body.chart1Id} not found` }); return; }
    if (!chart2) { res.status(404).json({ error: `Chart ${body.chart2Id} not found` }); return; }
    const result = computeKundaliMilan(chart1, chart2);
    res.json(result);
  }));

  // ── Muhurtha (Electional) ─────────────────────────────────────────────────
  app.post('/api/v1/muhurtha/find', asyncRoute(async (req: Request, res: Response) => {
    const parsed = muhurthaRequest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid Muhurtha search parameters', details: parsed.error.flatten() });
      return;
    }
    const body = parsed.data;
    const startMs = Date.parse(`${body.startDate}T00:00:00Z`);
    const endMs = Date.parse(`${body.endDate}T00:00:00Z`);
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
      res.status(400).json({ error: 'endDate must be on or after startDate' });
      return;
    }
    if ((endMs - startMs) / 86400000 > 90) {
      res.status(400).json({ error: 'Date range cannot exceed 90 days' });
      return;
    }

    const { startDate, endDate, latitude, longitude, ianaTimezone, activityType, topN } = body;
    const samples = await provider.calculateLuminaries({
      startDate, endDate, latitude, longitude, ianaTimezone,
    });
    const slots = findBestMuhurtha({ samples, ianaTimezone, activityType, topN });
    res.json({ slots, sunriseFallbackUsed: samples.some((sample) => sample.fallback) });
  }));

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    // Parser exceptions can include the entire request body. Provider messages can
    // include birth details too. Only log the method and registered route template.
    const status = err && typeof err === 'object' && 'status' in err ? err.status : undefined;
    if (res.headersSent) {
      res.end();
    } else if (status === 400 || status === 413 || status === 415) {
      res.status(status).json({ error: status === 413 ? 'Request too large' : 'Invalid request body' });
    } else {
      console.error('[Jyotisham Express API] Internal request error', req.method, req.route?.path);
      res.status(500).json({ error: 'Internal API error' });
    }
  });

  return app;
}
