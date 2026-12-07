import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import cors from 'cors';
import {
  CalculateChartRequestSchema,
  DashaQuerySchema,
  ReportRequestSchema,
  type BirthInput,
  type CalculationConfig,
  type IEphemerisProvider,
} from '@jyotisham/contracts';
import { getPersistenceStatus } from './db/mongo.js';
import { HybridChartRepository, type ChartRepository } from './db/repository.js';
import { searchPlaces } from './services/geocode.js';
import { HttpEphemerisProvider, normalizeBirthInput } from './tier1/normalizer.js';
import { resolveActiveDashaChain } from './tier2/dasha.js';
import { buildChartSnapshot } from './tier2/engine.js';
import { generatePhalitaReport } from './tier3/synthesis.js';
import { renderJanmaPatrikaPdf } from './tier3/pdf.js';

export interface CreateAppOptions {
  ephemerisProvider?: IEphemerisProvider;
  repository?: ChartRepository;
  corsOrigin?: string;
}

function asyncRoute(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createApiApp(options: CreateAppOptions = {}): express.Express {
  const app = express();
  const provider: IEphemerisProvider =
    options.ephemerisProvider ??
    new HttpEphemerisProvider(process.env.GANITA_SERVICE_URL ?? 'http://localhost:8001');
  const repository: ChartRepository = options.repository ?? new HybridChartRepository();

  const rawCorsOrigin = options.corsOrigin ?? process.env.CORS_ORIGIN ?? '*';
  const corsOrigin = rawCorsOrigin.includes(',')
    ? rawCorsOrigin.split(',').map((s) => s.trim())
    : rawCorsOrigin;
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/v1/health', asyncRoute(async (_req: Request, res: Response) => {
    const persistence = getPersistenceStatus();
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
      persistence,
      ganita: {
        status: ganitaStatus,
        url: process.env.GANITA_SERVICE_URL ?? 'http://localhost:8001',
      },
      geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  }));

  app.get('/api/v1/geocode', asyncRoute(async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    if (!q.trim()) {
      res.status(400).json({ error: 'Query parameter q is required' });
      return;
    }
    const results = await searchPlaces(q);
    res.json({ results });
  }));

  app.get('/api/v1/charts', asyncRoute(async (_req: Request, res: Response) => {
    const charts = await repository.listCharts(25);
    res.json({ charts });
  }));

  app.post('/api/v1/charts/calculate', asyncRoute(async (req: Request, res: Response) => {
    const parsed = CalculateChartRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid birth input or calculation config',
        details: parsed.error.flatten(),
      });
      return;
    }

    try {
      const chartId = parsed.data.birthInput.id ?? `chart_${crypto.randomUUID().slice(0, 12)}`;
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
    } catch (err) {
      res.status(500).json({
        error: 'Chart calculation failed',
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }));

  app.get('/api/v1/charts/:chartId', asyncRoute(async (req: Request, res: Response) => {
    const chartId = String(req.params.chartId);
    const snapshot = await repository.getChartById(chartId);
    if (!snapshot) {
      res.status(404).json({ error: `Chart ${chartId} not found` });
      return;
    }
    res.json(snapshot);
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

    const parsed = DashaQuerySchema.safeParse(req.body);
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
    const dashaData = resolveActiveDashaChain(
      moon.longitude,
      normalized.utcIso,
      parsed.data.targetDate,
      snapshot.config.dashaYearDays,
    );

    res.json(dashaData);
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
      res.setHeader('Cache-Control', 'no-cache');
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
    const chartId = String(req.params.chartId);
    const snapshot = await repository.getChartById(chartId);
    if (!snapshot) {
      res.status(404).json({ error: `Chart ${chartId} not found` });
      return;
    }

    // PDFKit built-in Helvetica renders Latin cleanly; English deterministic blueprint ensures crisp typography
    const report = await generatePhalitaReport(snapshot, 'en', false);
    const pdfBuffer = await renderJanmaPatrikaPdf(snapshot, report);

    const safeName = snapshot.birthInput.fullName.replace(/[^a-zA-Z0-9_-]+/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Janma_Patrika_${safeName}.pdf"`);
    res.send(pdfBuffer);
  }));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Jyotisham Express API] Request error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Internal API error',
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  return app;
}
