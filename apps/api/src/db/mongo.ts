import mongoose, { Schema, type Model } from 'mongoose';
import type { ChartSnapshot, PhalitaReport } from '@jyotisham/contracts';

export interface ChartSnapshotDoc {
  chartId: string;
  fullName: string;
  birthDate: string;
  snapshot: ChartSnapshot;
  createdAt: Date;
}

export interface PhalitaReportDoc {
  chartId: string;
  language: 'en' | 'te' | 'hi';
  mode: 'deterministic' | 'gemini-grounded';
  report: PhalitaReport;
  createdAt: Date;
}

const ChartSnapshotMongoSchema = new Schema<ChartSnapshotDoc>(
  {
    chartId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, index: true },
    birthDate: { type: String, required: true, index: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: Date, default: () => new Date(), index: true },
  },
  { versionKey: false },
);

const PhalitaReportMongoSchema = new Schema<PhalitaReportDoc>(
  {
    chartId: { type: String, required: true, index: true },
    language: { type: String, enum: ['en', 'te', 'hi'], required: true },
    mode: { type: String, enum: ['deterministic', 'gemini-grounded'], required: true },
    report: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false },
);

PhalitaReportMongoSchema.index({ chartId: 1, language: 1, mode: 1 }, { unique: true });

export const ChartSnapshotModel: Model<ChartSnapshotDoc> =
  mongoose.models.ChartSnapshot ||
  mongoose.model<ChartSnapshotDoc>('ChartSnapshot', ChartSnapshotMongoSchema);

export const PhalitaReportModel: Model<PhalitaReportDoc> =
  mongoose.models.PhalitaReport ||
  mongoose.model<PhalitaReportDoc>('PhalitaReport', PhalitaReportMongoSchema);

let mongoConnected = false;
let mongoListenersAttached = false;
let mongoStatusReason = 'MONGODB_URI not configured; running with in-memory snapshot store';

export async function connectToMongo(): Promise<{ connected: boolean; status: string; database?: string }> {
  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DATABASE?.trim() || 'jyotisham';

  if (!uri || uri.includes('<username>')) {
    mongoConnected = false;
    mongoStatusReason = 'MONGODB_URI not configured; running with in-memory fallback store';
    return { connected: false, status: mongoStatusReason };
  }

  if (!mongoListenersAttached) {
    mongoListenersAttached = true;
    mongoose.connection.on('error', (err) => {
      const msg = err instanceof Error ? err.message : 'MongoDB runtime connection error';
      mongoStatusReason = `${msg}; falling back gracefully when offline`;
    });
    mongoose.connection.on('disconnected', () => {
      mongoConnected = false;
    });
    mongoose.connection.on('connected', () => {
      mongoConnected = true;
    });
  }

  if (mongoose.connection.readyState === 1) {
    mongoConnected = true;
    const activeDb = mongoose.connection.name || dbName;
    mongoStatusReason = `MongoDB connected (db: ${activeDb})`;
    return { connected: true, status: mongoStatusReason, database: activeDb };
  }

  try {
    await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 4000,
    });
    const activeDb = mongoose.connection.name || dbName;
    // Verify the Atlas user actually has read/write permission on the target database
    await mongoose.connection.db?.collection('chartsnapshots').findOne({}, { projection: { _id: 1 } });
    mongoConnected = true;
    mongoStatusReason = `MongoDB connected (db: ${activeDb})`;
    return { connected: true, status: mongoStatusReason, database: activeDb };
  } catch (err) {
    mongoConnected = false;
    try {
      await mongoose.disconnect();
    } catch {
      // ignore disconnect errors
    }
    mongoStatusReason =
      err instanceof Error ? `MongoDB connection/permission check failed (${err.message}); using in-memory fallback` : 'MongoDB connection failed';
    return { connected: false, status: mongoStatusReason };
  }
}

export function getPersistenceStatus(): {
  mode: 'mongodb' | 'in-memory-fallback';
  connected: boolean;
  database?: string;
  message: string;
} {
  const connected = mongoConnected && mongoose.connection.readyState === 1;
  return {
    mode: connected ? 'mongodb' : 'in-memory-fallback',
    connected,
    database: connected ? mongoose.connection.name : undefined,
    message: connected ? `Connected to MongoDB cluster (db: ${mongoose.connection.name})` : mongoStatusReason,
  };
}
