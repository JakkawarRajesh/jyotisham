'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Clock } from 'lucide-react';
import type { ChartSnapshot, DashaNode } from '@jyotisham/contracts';
import { queryDashaForDate, type DashaTargetResponse } from '../lib/api';
import { useLanguage } from '../i18n';
import { readingHelp } from './readingHelp';
import { localDate } from '../lib/localDate';
import { InfoTip } from './InfoTip';
import { GrahaEmblem } from './VedicSymbols';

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

export function DashaExplorer({ snapshot }: DashaExplorerProps) {
  const timeZone = snapshot.birthInput.ianaTimezone;
  const formatIsoDate = (iso: string) => localDate(timeZone, iso);
  const { language, t: tr, tPlanet, tPlanetShort, tHouseShort, tNakshatra } = useLanguage();
  const initialNowMs = Date.now();
  const [dashaTab, setDashaTab] = useState<'VIMSHOTTARI' | 'ASHTOTTARI'>('VIMSHOTTARI');
  const activeDashas = dashaTab === 'ASHTOTTARI' && snapshot.dashas2 ? snapshot.dashas2 : snapshot.dashas;
  const [expandedMd, setExpandedMd] = useState<string | null>(() => {
    const active = snapshot.dashas.find(
      (md) => Date.parse(md.startDate) <= initialNowMs && initialNowMs < Date.parse(md.endDate),
    );
    return active ? `${active.lord}-${active.startDate}` : null;
  });
  const [expandedAd, setExpandedAd] = useState<string | null>(null);
  const [targetDate, setTargetDate] = useState(() => formatIsoDate(snapshot.createdAt));
  const [nowMs, setNowMs] = useState(initialNowMs);
  const [targetResult, setTargetResult] = useState<DashaTargetResponse | null>(null);
  const [loadingTarget, setLoadingTarget] = useState(false);
  const [targetError, setTargetError] = useState<string | null>(null);

  useEffect(() => {
    const now = Date.now();
    const active = snapshot.dashas.find(
      (md) => Date.parse(md.startDate) <= now && now < Date.parse(md.endDate),
    );
    setDashaTab('VIMSHOTTARI');
    setNowMs(now);
    setTargetDate(localDate(timeZone, now));
    setExpandedMd(active ? `${active.lord}-${active.startDate}` : null);
  }, [snapshot, timeZone]);

  const totalYears = useMemo(
    () => activeDashas.reduce((acc, md) => acc + md.durationYears, 0) || 120,
    [activeDashas],
  );

  const activeMdKey = useMemo(() => {
    const active = activeDashas.find(
      (md) => Date.parse(md.startDate) <= nowMs && nowMs < Date.parse(md.endDate),
    );
    return active ? `${active.lord}-${active.startDate}` : null;
  }, [activeDashas, nowMs]);

  const birthMs = Date.parse(activeDashas[0]?.startDate ?? snapshot.createdAt);
  const endMs = Date.parse(
    activeDashas[activeDashas.length - 1]?.endDate ?? snapshot.createdAt,
  );
  const nowPercent =
    endMs > birthMs
      ? Math.min(100, Math.max(0, ((nowMs - birthMs) / (endMs - birthMs)) * 100))
      : 0;

  async function handleTargetLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoadingTarget(true);
    setTargetError(null);
    setTargetResult(null);
    try {
      const data = await queryDashaForDate(snapshot.id, targetDate);
      setTargetResult(data);
    } catch (err) {
      setTargetError(err instanceof Error ? err.message : tr('Unable to resolve Dasha date'));
    } finally {
      setLoadingTarget(false);
    }
  }

  return (
    <section id="dasha" tabIndex={-1} className="min-w-0 rounded-2xl border bg-parchment-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-[1_1_22rem]">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-parchment-ink">
            <span>{dashaTab === 'ASHTOTTARI' ? tr('Ashtottari Dasha Chakra') : tr('Vimshottari Dasha Chakra')}</span>
            <InfoTip
              title={dashaTab === 'ASHTOTTARI' ? tr('Ashtottari Dasha System') : tr('Vimshottari Dasha System')}
              description={dashaTab === 'ASHTOTTARI' ? tr('108-year conditional planetary period system applied when Rahu occupies a Kendra or Trikona (other than Lagna) from the Lagna lord. Excludes Ketu across 8 planetary lords.') : tr("120-year planetary period cycle calculated from the Moon's birth Nakshatra balance. Expands from Mahadasha (major era) → Antardasha (sub-period) → Pratyantardasha → Sookshma.")}
            />
          </h2>
          <p className="mt-1 text-sm text-parchment-secondary">
            {dashaTab === 'ASHTOTTARI'
              ? tr('108-Varsha Ashtottari cycle from')
              : tr('120-Varsha Nakshatra cycle from')}{' '}
            {tNakshatra(snapshot.panchanga.nakshatra.name)} {tr('Pada')}{' '}
            {snapshot.panchanga.nakshatra.pada}
          </p>
          {snapshot.ashtottariApplicable && snapshot.dashas2 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {(['VIMSHOTTARI', 'ASHTOTTARI'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDashaTab(tab)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ease-craft ${
                    dashaTab === tab
                      ? 'bg-parchment-accent text-[#fdfbf7]'
                      : 'border text-parchment-secondary hover:text-parchment-ink'
                  }`}
                >
                  {tab === 'VIMSHOTTARI' ? tr('Vimshottari (120y)') : tr('Ashtottari (108y)')}
                </button>
              ))}
              <span className="ml-1 self-center text-[11px] text-parchment-muted">
                {tr('Rahu in')} {tHouseShort(snapshot.grahas.find(g => g.planet === 'Rahu')?.house ?? 1)} → {tr('Ashtottari applicable')}
              </span>
            </div>
          )}
        </div>

        {dashaTab === 'VIMSHOTTARI' && (
          <form onSubmit={handleTargetLookup} className="dasha-lookup">
            <input
              type="date"
              required
              disabled={loadingTarget}
              value={targetDate}
              onChange={(e) => {
                setTargetDate(e.target.value);
                setTargetError(null);
                setTargetResult(null);
              }}
              aria-label={tr('Target Dasha date')}
              className="h-10 min-w-0 w-full rounded-lg border bg-parchment-page px-3 text-sm text-parchment-ink tabular-nums focus:border-parchment-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={loadingTarget}
              className="h-10 whitespace-nowrap rounded-lg bg-parchment-accent px-4 text-sm font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
            >
              {loadingTarget ? tr('Calculating') : tr('Check Dasha Date')}
            </button>
          </form>
        )}
      </div>

      <p className="mt-3 text-sm leading-relaxed text-parchment-secondary">{readingHelp[language].periods}</p>

      {dashaTab === 'VIMSHOTTARI' && targetError && (
        <p className="mt-3 text-xs text-[#b91c1c]">{targetError}</p>
      )}

      {dashaTab === 'VIMSHOTTARI' && targetResult && (
        <div key={targetResult.targetDate} className="mt-4 rounded-xl border bg-parchment-raised/70 p-4 animate-panel-swap">
          <div className="flex items-center gap-2 text-xs font-medium text-parchment-secondary">
            <Clock className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
            <span>{tr('Active Dasha Chain on')} {targetResult.targetDate} · {new Date(targetResult.targetInstant).toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' })} ({timeZone})</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['mahadasha', 'antardasha', 'pratyantardasha', 'sookshmadasha'] as const).map(
              (tier) => {
                const node = targetResult.activeChain[tier];
                const labels: Record<typeof tier, string> = {
                  mahadasha: tr('Mahadasha (MD)'),
                  antardasha: tr('Antardasha (AD)'),
                  pratyantardasha: tr('Pratyantardasha (PD)'),
                  sookshmadasha: tr('Sookshma (SD)'),
                };
                return (
                  <div key={tier} className="rounded-lg border bg-parchment-card p-3">
                    <div className="text-xs text-parchment-muted">{labels[tier]}</div>
                    <div className="mt-1 flex items-center gap-1.5 text-base font-medium text-parchment-ink">
                      {node?.lord && (
                        <GrahaEmblem planet={node.lord} size={15} className="text-parchment-accent" />
                      )}
                      <span>{node ? tPlanet(node.lord) : '—'}</span>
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

      {/* The first period starts part-way through its cycle at birth. */}
      <div className="mt-6">
        <div className="dasha-scale mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-parchment-muted">
          <span>0 {tr('Varsha')} ({formatIsoDate(activeDashas[0]?.startDate ?? '')})</span>
          <span className="font-medium text-parchment-accent">
            {tr('Vartamana Dasha')} ({localDate(timeZone, nowMs)})
          </span>
          <span>{Number(totalYears.toFixed(2))} {tr('Varsha')}</span>
        </div>

        <div className="relative h-10 w-full overflow-hidden rounded-lg border bg-parchment-raised">
          <div className="flex h-full w-full">
            {activeDashas.map((md) => {
              const widthPct = (md.durationYears / totalYears) * 100;
              const mdKey = `${md.lord}-${md.startDate}`;
              const isCurrent = mdKey === activeMdKey;
              return (
                <button
                  key={mdKey}
                  type="button"
                  onClick={() => setExpandedMd(expandedMd === mdKey ? null : mdKey)}
                  style={{ width: `${widthPct}%` }}
                  title={`${tPlanet(md.lord)} ${tr('Mahadasha')}: ${formatIsoDate(md.startDate)} → ${formatIsoDate(md.endDate)} (${md.durationYears.toFixed(2)} ${tr('Varsha')})`}
                  className={`relative flex h-full min-w-0 shrink-0 items-center justify-center overflow-hidden border-r border-[#fdfbf7]/30 text-[11px] font-medium text-[#fdfbf7] transition-opacity ease-craft hover:opacity-90 ${
                    PLANET_BAND_TONES[md.lord] ?? 'bg-[#5e554a]'
                  } ${isCurrent ? 'ring-2 ring-inset ring-[#fdfbf7]' : ''}`}
                >
                  {widthPct > 5 ? tPlanetShort(md.lord) : ''}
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
        {activeDashas.map((md) => {
          const mdKey = `${md.lord}-${md.startDate}`;
          const isOpen = expandedMd === mdKey;
          const isCurrentMd = mdKey === activeMdKey;

          return (
            <div key={mdKey}>
              <button
                type="button"
                onClick={() => setExpandedMd(isOpen ? null : mdKey)}
                className={`flex min-h-10 w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-left text-sm transition-colors ease-craft hover:bg-parchment-raised/60 ${
                  isCurrentMd ? 'bg-parchment-accent/5' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                  )}
                  <GrahaEmblem
                    planet={md.lord}
                    size={15}
                    className={isCurrentMd ? 'text-parchment-accent' : 'text-parchment-secondary'}
                  />
                  <span className="font-medium text-parchment-ink">
                    {tPlanet(md.lord)} {tr('Mahadasha')}
                  </span>
                  {isCurrentMd && (
                    <span className="rounded bg-parchment-accent/10 px-2 py-0.5 text-[11px] font-medium text-parchment-accent">
                      {tr('Vartamana (Active)')}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 pl-6 font-mono text-xs text-parchment-secondary tabular-nums sm:gap-6 sm:pl-0">
                  <span>
                    {formatIsoDate(md.startDate)} → {formatIsoDate(md.endDate)}
                  </span>
                  <span className="min-w-14 shrink-0 whitespace-nowrap text-right text-parchment-muted sm:min-w-16">
                    {md.durationYears.toFixed(2).replace(/\.00$/, '')} {tr('Varsha')}
                  </span>
                </div>
              </button>

              {isOpen && md.children && (
                <div className="border-t bg-parchment-page/60 px-3 py-2 sm:px-6 animate-panel-swap">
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
                          className="flex min-h-9 w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 py-1.5 text-left text-xs transition-colors ease-craft hover:bg-parchment-raised/50"
                        >
                          <div className="flex items-center gap-2">
                            {adOpen ? (
                              <ChevronDown className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                            )}
                            <span className="font-medium text-parchment-ink">
                              {tPlanet(md.lord)} / {tPlanet(ad.lord)}
                            </span>
                            {isCurrentAd && (
                              <span className="text-[11px] font-medium text-parchment-accent">
                                {tr('Active')}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 pl-6 font-mono text-parchment-secondary tabular-nums sm:gap-6 sm:pl-0">
                            <span>
                              {formatIsoDate(ad.startDate)} → {formatIsoDate(ad.endDate)}
                            </span>
                            <span className="min-w-14 shrink-0 whitespace-nowrap text-right text-parchment-muted sm:min-w-16">
                              {ad.durationYears.toFixed(2).replace(/\.00$/, '')} {tr('Varsha')}
                            </span>
                          </div>
                        </button>

                        {adOpen && ad.children && (
                          <div className="mb-2 ml-6 rounded-lg border bg-parchment-card p-2 animate-panel-swap">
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
                                      {tPlanetShort(md.lord)}-{tPlanetShort(ad.lord)}-{tPlanetShort(pd.lord)}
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
