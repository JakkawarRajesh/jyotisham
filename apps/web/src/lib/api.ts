import type {
  BirthInput,
  CalculationConfig,
  ChartSnapshot,
  DashaNode,
  GeocodeResult,
  PhalitaReport,
  ReportLanguage,
} from '@jyotisham/contracts';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000';

export interface HealthResponse {
  status: string;
  service: string;
  storage: 'browser-only';
  ganita: {
    status: string;
    url: string;
  };
  geminiEnabled: boolean;
}

export interface ChartListItem {
  id: string;
  fullName: string;
  janmaNama?: string;
  birthDate: string;
  placeName: string;
  lagnaRashi: string;
  createdAt: string;
}

export interface DashaTargetResponse {
  targetDate: string;
  targetInstant: string;
  activeChain: {
    mahadasha: DashaNode | null;
    antardasha: DashaNode | null;
    pratyantardasha: DashaNode | null;
    sookshmadasha: DashaNode | null;
  };
  expandedMahadasha: DashaNode | null;
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errText = await res.text();
    let msg = `Request failed (${res.status})`;
    try {
      const parsed = JSON.parse(errText) as { message?: string; error?: string };
      msg = parsed.message || parsed.error || msg;
    } catch {
      if (errText) msg = errText;
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/health`, { cache: 'no-store' });
  return handleJson<HealthResponse>(res);
}

export async function geocodePlace(
  query: string,
  { local, signal }: { local: boolean; signal: AbortSignal },
): Promise<{ results: GeocodeResult[]; unavailable?: boolean }> {
  const params = new URLSearchParams({ q: query });
  if (local) params.set('local', '1');
  const res = await fetch(
    `${API_BASE}/api/v1/geocode?${params}`,
    { cache: 'no-store', signal },
  );
  return handleJson(res);
}

export async function calculateChart(
  birthInput: Omit<BirthInput, 'id'> & { id?: string },
  config: CalculationConfig,
): Promise<ChartSnapshot> {
  const res = await fetch(`${API_BASE}/api/v1/charts/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ birthInput, config }),
  });
  return handleJson<ChartSnapshot>(res);
}

export async function deleteSavedChart(
  chartId: string,
): Promise<{ deleted: boolean; chartId: string }> {
  const res = await fetch(`${API_BASE}/api/v1/charts/${encodeURIComponent(chartId)}`, {
    method: 'DELETE',
  });
  return handleJson<{ deleted: boolean; chartId: string }>(res);
}

export async function queryDashaForDate(
  chartId: string,
  targetDate: string,
): Promise<DashaTargetResponse> {
  const res = await fetch(
    `${API_BASE}/api/v1/charts/${encodeURIComponent(chartId)}/dasha`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetDate }),
    },
  );
  return handleJson<DashaTargetResponse>(res);
}

export async function generateReport(
  chartId: string,
  language: ReportLanguage,
  useGemini: boolean,
): Promise<PhalitaReport> {
  const res = await fetch(
    `${API_BASE}/api/v1/charts/${encodeURIComponent(chartId)}/report`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, useGemini }),
    },
  );
  return handleJson<PhalitaReport>(res);
}

export async function streamReport(
  chartId: string,
  language: ReportLanguage,
  useGemini: boolean,
  callbacks: {
    onMeta?: (meta: Pick<PhalitaReport, 'chartId' | 'language' | 'mode' | 'isMinorSafeMode' | 'disclaimer'>) => void;
    onSection?: (section: PhalitaReport['sections'][number]) => void;
  },
  signal?: AbortSignal,
): Promise<PhalitaReport> {
  const res = await fetch(
    `${API_BASE}/api/v1/charts/${encodeURIComponent(chartId)}/report?stream=true`,
    {
      signal,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ language, useGemini }),
    },
  );

  if (!res.ok) {
    return handleJson<PhalitaReport>(res);
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('text/event-stream') || !res.body) {
    return (await res.json()) as PhalitaReport;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalReport: PhalitaReport | null = null;
  let metaInfo: Pick<PhalitaReport, 'chartId' | 'language' | 'mode' | 'isMinorSafeMode' | 'disclaimer'> | null = null;
  const streamedSections: PhalitaReport['sections'] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      const lines = block.split('\n');
      let eventType = 'message';
      let dataStr = '';
      for (const line of lines) {
        if (line.startsWith('event:')) eventType = line.slice(6).trim();
        else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
      }
      if (!dataStr) continue;
      const parsed = JSON.parse(dataStr) as Record<string, unknown>;
      if (eventType === 'meta') {
        metaInfo = parsed as unknown as Pick<PhalitaReport, 'chartId' | 'language' | 'mode' | 'isMinorSafeMode' | 'disclaimer'>;
        callbacks.onMeta?.(metaInfo);
      } else if (eventType === 'section') {
        const sec = parsed as unknown as PhalitaReport['sections'][number];
        streamedSections.push(sec);
        callbacks.onSection?.(sec);
      } else if (eventType === 'done' && parsed.report) {
        finalReport = parsed.report as PhalitaReport;
      }
    }
  }

  if (finalReport) return finalReport;
  if (metaInfo) {
    return {
      ...metaInfo,
      generatedAt: new Date().toISOString(),
      sections: streamedSections,
    };
  }
  return generateReport(chartId, language, useGemini);
}

export function getPdfDownloadUrl(chartId: string, language: ReportLanguage): string {
  return `${API_BASE}/api/v1/charts/${encodeURIComponent(chartId)}/pdf?language=${encodeURIComponent(language)}`;
}

// ── New features ──────────────────────────────────────────────────────────────

export async function getGochara(
  chartId: string,
  date: string,
): Promise<import('@jyotisham/contracts').GocharaResult> {
  const res = await fetch(
    `${API_BASE}/api/v1/charts/${encodeURIComponent(chartId)}/gochara?date=${encodeURIComponent(date)}`,
    { cache: 'no-store' },
  );
  return handleJson<import('@jyotisham/contracts').GocharaResult>(res);
}

export async function computeMilan(
  chart1Id: string,
  chart2Id: string,
  fallbacks?: {
    chart1Input?: { birthInput: BirthInput; config: CalculationConfig };
    chart2Input?: { birthInput: BirthInput; config: CalculationConfig };
  },
): Promise<import('@jyotisham/contracts').KundaliMilanResult> {
  const res = await fetch(`${API_BASE}/api/v1/milan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chart1Id, chart2Id, ...fallbacks }),
  });
  return handleJson<import('@jyotisham/contracts').KundaliMilanResult>(res);
}

interface MuhurthaResponse {
  slots: import('@jyotisham/contracts').MuhurthaScore[];
  sunriseFallbackUsed: boolean;
}

export async function findMuhurtha(
  request: import('@jyotisham/contracts').MuhurthaRequest,
): Promise<MuhurthaResponse> {
  const res = await fetch(`${API_BASE}/api/v1/muhurtha/find`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  return handleJson<MuhurthaResponse>(res);
}
