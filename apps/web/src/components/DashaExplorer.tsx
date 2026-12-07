'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronRight, Clock } from 'lucide-react';
import type { ChartSnapshot, DashaNode } from '@jyotisham/contracts';
import { queryDashaForDate, type DashaTargetResponse } from '../lib/api';
import { InfoTip } from './InfoTip';

interface DashaExplorerProps {
  snapshot: ChartSnapshot;
}

const PLANET_BAND_TONES: Record<string, string> = {
  Ketu: 'bg-[#7b7266]',
  Venus: 'bg-[#9a3412]',
  Sun: 'bg-[#b45309]',
  Moon: 'bg-[#5e554a]',
  Mars: 'bg-[#991b1b]',
  Rahu: 'bg-[#3f3a34]',
  Jupiter: 'bg-[#a16207]',
  Saturn: 'bg-[#292524]',
  Mercury: 'bg-[#166534]',
};

function formatIsoDate(iso: string): string {
  return iso.slice(0, 10);
}

export function DashaExplorer({ snapshot }: DashaExplorerProps) {
  const [expandedMd, setExpandedMd] = useState<string | null>(() => {
    const now = Date.now();
    const active = snapshot.dashas.find(
      (md) => Date.parse(md.startDate) <= now && now < Date.parse(md.endDate),
    );
    return active ? `${active.lord}-${active.startDate}` : null;
  });
  const [expandedAd, setExpandedAd] = useState<string | null>(null);
  const [targetDate, setTargetDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [targetResult, setTargetResult] = useState<DashaTargetResponse | null>(null);
  const [loadingTarget, setLoadingTarget] = useState(false);
  const [targetError, setTargetError] = useState<string | null>(null);

  const nowMs = Date.now();
  const totalYears = useMemo(
    () => snapshot.dashas.reduce((acc, md) => acc + md.durationYears, 0) || 120,
    [snapshot.dashas],
  );

  const activeMdKey = useMemo(() => {
    const active = snapshot.dashas.find(
      (md) => Date.parse(md.startDate) <= nowMs && nowMs < Date.parse(md.endDate),
    );
    return active ? `${active.lord}-${active.startDate}` : null;
  }, [snapshot.dashas, nowMs]);

  const birthMs = Date.parse(snapshot.dashas[0]?.startDate ?? snapshot.createdAt);
  const endMs = Date.parse(
    snapshot.dashas[snapshot.dashas.length - 1]?.endDate ?? snapshot.createdAt,
  );
  const nowPercent =
    endMs > birthMs
      ? Math.min(100, Math.max(0, ((nowMs - birthMs) / (endMs - birthMs)) * 100))
      : 0;

  async function handleTargetLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoadingTarget(true);
    setTargetError(null);
    try {
      const data = await queryDashaForDate(snapshot.id, targetDate);
      setTargetResult(data);
    } catch (err) {
      setTargetError(err instanceof Error ? err.message : 'Unable to resolve Dasha date');
    } finally {
      setLoadingTarget(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-parchment-card p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-parchment-ink">
            <span>Vimshottari Dasha Chakra</span>
            <InfoTip
              title="Vimshottari Dasha System"
              description="120-year planetary period cycle calculated from the Moon's birth Nakshatra balance. Expands from Mahadasha (major era) → Antardasha (sub-period) → Pratyantardasha → Sookshma."
            />
          </h2>
          <p className="mt-1 text-sm text-parchment-secondary">
            120-Varsha Nakshatra cycle from {snapshot.panchanga.nakshatra.name} Pada{' '}
            {snapshot.panchanga.nakshatra.pada} ({snapshot.config.dashaYearDays}-day{' '}
            {snapshot.config.dashaYearDays === 360 ? 'Savana' : 'Saura'} Varsha)
          </p>
        </div>

        <form onSubmit={handleTargetLookup} className="flex items-center gap-2">
          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              aria-label="Target Dasha date"
              className="h-9 rounded-lg border bg-parchment-raised pl-9 pr-3 font-mono text-xs text-parchment-ink tabular-nums focus:border-parchment-accent focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loadingTarget}
            className="h-9 rounded-lg bg-parchment-accent px-4 text-xs font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
          >
            {loadingTarget ? 'Calculating' : 'Check Dasha Date'}
          </button>
        </form>
      </div>

      {targetError && (
        <p className="mt-3 text-xs text-[#b91c1c]">{targetError}</p>
      )}

      {targetResult && (
        <div className="mt-4 rounded-xl border bg-parchment-raised/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-parchment-secondary">
            <Clock className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
            <span>Active Dasha Chain on {targetResult.targetDate}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['mahadasha', 'antardasha', 'pratyantardasha', 'sookshmadasha'] as const).map(
              (tier) => {
                const node = targetResult.activeChain[tier];
                const labels: Record<typeof tier, string> = {
                  mahadasha: 'Mahadasha (MD)',
                  antardasha: 'Antardasha (AD)',
                  pratyantardasha: 'Pratyantardasha (PD)',
                  sookshmadasha: 'Sookshma (SD)',
                };
                return (
                  <div key={tier} className="rounded-lg border bg-parchment-card p-3">
                    <div className="text-xs text-parchment-muted">{labels[tier]}</div>
                    <div className="mt-1 text-base font-medium text-parchment-ink">
                      {node?.lord ?? '—'}
                    </div>
                    {node && (
                      <div className="mt-1 font-mono text-[11px] text-parchment-secondary tabular-nums">
                        {formatIsoDate(node.startDate)} → {formatIsoDate(node.endDate)}
                      </div>
                    )}
                  </div>
                );
              },
            )}
          </div>
        </div>
      )}

      {/* Linear 0-120 Year Timeline Bar */}
      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between text-xs text-parchment-muted">
          <span>0y ({formatIsoDate(snapshot.dashas[0]?.startDate ?? '')})</span>
          <span className="font-medium text-parchment-accent">
            Vartamana Dasha ({new Date().toISOString().slice(0, 10)})
          </span>
          <span>120y</span>
        </div>

        <div className="relative h-10 w-full overflow-hidden rounded-lg border bg-parchment-raised">
          <div className="flex h-full w-full">
            {snapshot.dashas.map((md) => {
              const widthPct = (md.durationYears / totalYears) * 100;
              const mdKey = `${md.lord}-${md.startDate}`;
              const isCurrent = mdKey === activeMdKey;
              return (
                <button
                  key={mdKey}
                  type="button"
                  onClick={() => setExpandedMd(expandedMd === mdKey ? null : mdKey)}
                  style={{ width: `${widthPct}%` }}
                  title={`${md.lord} Mahadasha: ${formatIsoDate(md.startDate)} to ${formatIsoDate(md.endDate)} (${md.durationYears.toFixed(2)}y)`}
                  className={`relative flex h-full items-center justify-center border-r border-[#fdfbf7]/30 px-1 text-[11px] font-medium text-[#fdfbf7] transition-opacity ease-craft hover:opacity-90 ${
                    PLANET_BAND_TONES[md.lord] ?? 'bg-[#5e554a]'
                  } ${isCurrent ? 'ring-2 ring-inset ring-[#fdfbf7]' : ''}`}
                >
                  {widthPct > 5 ? md.lord.slice(0, 3) : ''}
                </button>
              );
            })}
          </div>
          <div
            style={{ left: `${nowPercent}%` }}
            className="pointer-events-none absolute top-0 h-full w-0.5 bg-[#fdfbf7]"
          />
        </div>
      </div>

      {/* Expandable MD -> AD -> PD Hierarchy */}
      <div className="mt-6 divide-y rounded-xl border bg-parchment-card">
        {snapshot.dashas.map((md) => {
          const mdKey = `${md.lord}-${md.startDate}`;
          const isOpen = expandedMd === mdKey;
          const isCurrentMd = mdKey === activeMdKey;

          return (
            <div key={mdKey}>
              <button
                type="button"
                onClick={() => setExpandedMd(isOpen ? null : mdKey)}
                className={`flex h-10 w-full items-center justify-between px-4 text-left text-sm transition-colors ease-craft hover:bg-parchment-raised/60 ${
                  isCurrentMd ? 'bg-parchment-accent/5' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                  )}
                  <span className="font-medium text-parchment-ink">
                    {md.lord} Mahadasha
                  </span>
                  {isCurrentMd && (
                    <span className="rounded bg-parchment-accent/10 px-2 py-0.5 text-[11px] font-medium text-parchment-accent">
                      Vartamana (Active)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-6 font-mono text-xs text-parchment-secondary tabular-nums">
                  <span>
                    {formatIsoDate(md.startDate)} → {formatIsoDate(md.endDate)}
                  </span>
                  <span className="w-16 text-right text-parchment-muted">
                    {md.durationYears.toFixed(2)}y
                  </span>
                </div>
              </button>

              {isOpen && md.children && (
                <div className="border-t bg-parchment-page/60 px-6 py-2">
                  {md.children.map((ad: DashaNode) => {
                    const adKey = `${mdKey}-${ad.lord}-${ad.startDate}`;
                    const adOpen = expandedAd === adKey;
                    const isCurrentAd =
                      Date.parse(ad.startDate) <= nowMs && nowMs < Date.parse(ad.endDate);

                    return (
                      <div key={adKey} className="border-b last:border-b-0">
                        <button
                          type="button"
                          onClick={() => setExpandedAd(adOpen ? null : adKey)}
                          className="flex h-9 w-full items-center justify-between px-2 text-left text-xs transition-colors ease-craft hover:bg-parchment-raised/50"
                        >
                          <div className="flex items-center gap-2">
                            {adOpen ? (
                              <ChevronDown className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                            )}
                            <span className="font-medium text-parchment-ink">
                              {md.lord} / {ad.lord}
                            </span>
                            {isCurrentAd && (
                              <span className="text-[11px] font-medium text-parchment-accent">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-6 font-mono text-parchment-secondary tabular-nums">
                            <span>
                              {formatIsoDate(ad.startDate)} → {formatIsoDate(ad.endDate)}
                            </span>
                            <span className="w-16 text-right text-parchment-muted">
                              {ad.durationYears.toFixed(2)}y
                            </span>
                          </div>
                        </button>

                        {adOpen && ad.children && (
                          <div className="mb-2 ml-6 rounded-lg border bg-parchment-card p-2">
                            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
                              {ad.children.map((pd: DashaNode) => {
                                const isCurrentPd =
                                  Date.parse(pd.startDate) <= nowMs &&
                                  nowMs < Date.parse(pd.endDate);
                                return (
                                  <div
                                    key={`${adKey}-${pd.lord}-${pd.startDate}`}
                                    className={`flex items-center justify-between rounded px-2.5 py-1.5 font-mono text-[11px] tabular-nums ${
                                      isCurrentPd
                                        ? 'bg-parchment-accent/10 text-parchment-accent'
                                        : 'text-parchment-secondary'
                                    }`}
                                  >
                                    <span className="font-medium">
                                      {md.lord.slice(0, 2)}-{ad.lord.slice(0, 2)}-{pd.lord.slice(0, 2)}
                                    </span>
                                    <span>
                                      {formatIsoDate(pd.startDate)} → {formatIsoDate(pd.endDate)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
