import type { ChartSnapshot, PhalitaReport, ReportLanguage } from '@jyotisham/contracts';
import { ChartSnapshotModel, PhalitaReportModel, getPersistenceStatus } from './mongo.js';

export interface ChartSummary {
  id: string;
  fullName: string;
  janmaNama?: string;
  birthDate: string;
  placeName: string;
  lagnaRashi: string;
  createdAt: string;
}

export interface ChartRepository {
  saveChart(snapshot: ChartSnapshot): Promise<ChartSnapshot>;
  getChartById(chartId: string): Promise<ChartSnapshot | null>;
  listCharts(limit?: number): Promise<ChartSummary[]>;
  deleteChart(chartId: string): Promise<boolean>;
  saveReport(report: PhalitaReport): Promise<PhalitaReport>;
  getReport(chartId: string, language: ReportLanguage, mode: PhalitaReport['mode']): Promise<PhalitaReport | null>;
}

const memoryCharts = new Map<string, ChartSnapshot>();
const memoryReports = new Map<string, PhalitaReport>();
const deletedChartIds = new Set<string>();

function toSummary(s: ChartSnapshot): ChartSummary {
  return {
    id: s.id,
    fullName: s.birthInput.fullName,
    ...(s.birthInput.janmaNama ? { janmaNama: s.birthInput.janmaNama } : {}),
    birthDate: s.birthInput.birthDate,
    placeName: s.birthInput.placeName,
    lagnaRashi: s.lagna.rashi,
    createdAt: s.createdAt,
  };
}

export class HybridChartRepository implements ChartRepository {
  public async saveChart(snapshot: ChartSnapshot): Promise<ChartSnapshot> {
    deletedChartIds.delete(snapshot.id);
    memoryCharts.set(snapshot.id, snapshot);

    if (getPersistenceStatus().connected) {
      try {
        await ChartSnapshotModel.findOneAndUpdate(
          { chartId: snapshot.id },
          {
            chartId: snapshot.id,
            fullName: snapshot.birthInput.fullName,
            birthDate: snapshot.birthInput.birthDate,
            snapshot,
            createdAt: new Date(snapshot.createdAt),
          },
          { upsert: true, new: true },
        );
      } catch (err) {
        console.warn('[Persistence] MongoDB saveChart fallback to memory:', err instanceof Error ? err.message : err);
      }
    }
    return snapshot;
  }

  public async getChartById(chartId: string): Promise<ChartSnapshot | null> {
    if (deletedChartIds.has(chartId)) {
      return null;
    }

    if (getPersistenceStatus().connected) {
      try {
        const doc = await ChartSnapshotModel.findOne({ chartId }).lean();
        if (doc?.snapshot) {
          memoryCharts.set(chartId, doc.snapshot);
          return doc.snapshot;
        }
      } catch (err) {
        console.warn('[Persistence] MongoDB getChartById fallback to memory:', err instanceof Error ? err.message : err);
      }
    }
    return memoryCharts.get(chartId) ?? null;
  }

  public async listCharts(limit = 25): Promise<ChartSummary[]> {
    const merged = new Map<string, ChartSummary>();

    for (const s of memoryCharts.values()) {
      if (!deletedChartIds.has(s.id)) {
        merged.set(s.id, toSummary(s));
      }
    }

    if (getPersistenceStatus().connected) {
      try {
        const docs = await ChartSnapshotModel.find({})
          .sort({ createdAt: -1 })
          .limit(limit)
          .lean();
        for (const d of docs) {
          const id = d.snapshot?.id;
          if (id && !deletedChartIds.has(id)) {
            merged.set(id, toSummary(d.snapshot));
          }
        }
      } catch (err) {
        console.warn('[Persistence] MongoDB listCharts fallback to memory:', err instanceof Error ? err.message : err);
      }
    }

    return Array.from(merged.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  public async deleteChart(chartId: string): Promise<boolean> {
    const existedInMemory = memoryCharts.delete(chartId);
    for (const key of memoryReports.keys()) {
      if (key.startsWith(`${chartId}:`)) {
        memoryReports.delete(key);
      }
    }

    let existedInMongo = false;
    if (getPersistenceStatus().connected) {
      try {
        const res = await ChartSnapshotModel.deleteOne({ chartId });
        await PhalitaReportModel.deleteMany({ chartId });
        existedInMongo = res.deletedCount > 0;
      } catch (err) {
        console.warn('[Persistence] MongoDB deleteChart fallback to memory:', err instanceof Error ? err.message : err);
      }
    }

    if (existedInMemory || existedInMongo) {
      deletedChartIds.add(chartId);
      return true;
    }

    return false;
  }

  public async saveReport(report: PhalitaReport): Promise<PhalitaReport> {
    const key = `${report.chartId}:${report.language}:${report.mode}`;
    memoryReports.set(key, report);
    if (getPersistenceStatus().connected) {
      try {
        await PhalitaReportModel.findOneAndUpdate(
          { chartId: report.chartId, language: report.language, mode: report.mode },
          {
            chartId: report.chartId,
            language: report.language,
            mode: report.mode,
            report,
          },
          { upsert: true, new: true },
        );
      } catch (err) {
        console.warn('[Persistence] MongoDB saveReport fallback to memory:', err instanceof Error ? err.message : err);
      }
    }
    return report;
  }

  public async getReport(
    chartId: string,
    language: ReportLanguage,
    mode: PhalitaReport['mode'],
  ): Promise<PhalitaReport | null> {
    if (deletedChartIds.has(chartId)) {
      return null;
    }

    if (getPersistenceStatus().connected) {
      try {
        const doc = await PhalitaReportModel.findOne({ chartId, language, mode }).lean();
        if (doc?.report) return doc.report;
      } catch (err) {
        console.warn('[Persistence] MongoDB getReport fallback to memory:', err instanceof Error ? err.message : err);
      }
    }
    return memoryReports.get(`${chartId}:${language}:${mode}`) ?? null;
  }
}
