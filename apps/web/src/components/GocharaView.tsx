'use client';

import React, { useEffect, useRef, useState } from 'react';
import { chartDisplayName, type ChartSnapshot, type GocharaResult, type TransitPlanetResult } from '@jyotisham/contracts';
import { ChevronDown } from 'lucide-react';
import { getGochara } from '../lib/api';
import { localDate } from '../lib/localDate';
import { useLanguage } from '../i18n';
import { chartLabels } from './chartLabels';
import { readingHelp } from './readingHelp';
import { InfoTip } from './InfoTip';
import { GrahaEmblem, RashiEmblem } from './VedicSymbols';

interface GocharaViewProps {
  snapshot: ChartSnapshot;
  onRehydrateSnapshot?: (snap: ChartSnapshot) => Promise<ChartSnapshot>;
}

function qualityBadge(q: 'shubha' | 'madhya' | 'ashubha') {
  if (q === 'shubha') return 'bg-[#15803d]/10 text-[#15803d]';
  if (q === 'madhya') return 'bg-[#b45309]/10 text-[#b45309]';
  return 'bg-[#b91c1c]/10 text-[#b91c1c]';
}

export function GocharaView({ snapshot, onRehydrateSnapshot }: GocharaViewProps) {
  const { language, t: tr, tPlanet, tPlanetShort, tRashi, tHouseShort, tDignity, tGocharaSummary, tOverallQuality } = useLanguage();
  const today = localDate(snapshot.birthInput.ianaTimezone);
  const [date, setDate] = useState(today);
  const [response, setResponse] = useState<GocharaResult | null>(null);
  const result = response?.chartId === snapshot.id && response.transitDate === date ? response : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const restoredId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    setResponse(null);
    setError(null);
    setLoading(!!date);
    if (!date) return;

    async function load() {
      try {
        const data = await getGochara(snapshot.id, date);
        if (active) {
          restoredId.current = null;
          setResponse(data);
        }
      } catch (e) {
        if (!active) return;
        const msg = e instanceof Error ? e.message : tr('Failed to load Gochara');
        if (msg.toLowerCase().includes('not found') && onRehydrateSnapshot && restoredId.current !== snapshot.id) {
          try {
            // Restoring the chart changes its ID and triggers a fresh request.
            const fresh = await onRehydrateSnapshot(snapshot);
            restoredId.current = fresh.id;
          } catch (retryErr) {
            if (active) setError(retryErr instanceof Error ? retryErr.message : msg);
          }
          return;
        }
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.id, date]);

  const natalMoon = snapshot.grahas.find((g) => g.planet === 'Moon');
  const natalMoonRashi = natalMoon
    ? tRashi(natalMoon.rashiIndex).full
    : result?.natalMoonRashi
      ? tRashi(result.natalMoonRashi).full
      : '…';

  function transitEffect(p: TransitPlanetResult) {
    return (
      <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${qualityBadge(p.gochara.quality)}`}>
        <span className="sr-only lg:hidden">{tr('Gochara')} </span>
        {tOverallQuality(p.gochara.quality)}
      </span>
    );
  }

  function natalImpact(p: TransitPlanetResult, compact = false) {
    if (!p.natalConjunctions.length && !p.natalAspects.length) return '—';
    return (
      <>
        {p.natalConjunctions.length > 0 && (
          <span className="mr-1.5 inline-block rounded bg-parchment-accent/10 px-1.5 py-0.5 text-parchment-accent">
            +{p.natalConjunctions.map(c => compact ? tPlanetShort(c) : tPlanet(c)).join(', ')}
          </span>
        )}
        {p.natalAspects.length > 0 && `${tr('Drishti')} ${p.natalAspects.map(h => tHouseShort(h)).join(', ')}`}
      </>
    );
  }

  return (
    <section className="rounded-2xl border bg-parchment-card p-4 sm:p-6 animate-craft-enter">
      <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-parchment-ink">
            <span>{tr('Gochara (Transit Analysis)')}</span>
            <InfoTip
              title={tr('Gochara & Vedha')}
              description={tr('Evaluates current planetary transits relative to the natal Moon sign (Janma Rashi). Auspicious houses (Shubha) can be neutralized into Madhya if another planet occupies the corresponding Vedha house.')}
            />
          </h2>
          <p className="mt-0.5 text-sm text-parchment-secondary">
            {chartDisplayName(snapshot.birthInput, language)} · {tr('Transit from natal Moon')}: {natalMoonRashi}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label={tr('Transit Date')}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 rounded-lg border bg-parchment-raised px-2.5 font-mono text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
          />
          {date !== today && (
            <button
              type="button"
              onClick={() => setDate(today)}
              className="h-9 rounded-lg border bg-parchment-page px-2.5 text-xs font-medium text-parchment-secondary transition-colors ease-craft hover:text-parchment-ink"
            >
              {tr('Today')}
            </button>
          )}
          {result && (
            <span className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${qualityBadge(result.overallQuality)}`}>
              {tOverallQuality(result.overallQuality)}
            </span>
          )}
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-parchment-secondary">{readingHelp[language].transit}</p>

      {loading && (
        <p className="mt-4 text-sm text-parchment-muted">{tr('Calculating…')}</p>
      )}
      {error && (
        <p className="mt-4 text-sm text-[#b91c1c]">{error}</p>
      )}

      {result && !loading && (
        <div key={`${result.chartId}-${result.transitDate}`} className="animate-panel-swap">
          <p className="mt-3 rounded-lg border bg-parchment-page/70 px-3 py-2 text-xs text-parchment-secondary">
            {tGocharaSummary(result)}
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:hidden">
            {result.planets.map(p => (
              <li key={p.planet} className="min-w-0">
                <details className="group rounded-xl border bg-parchment-card open:border-parchment-accent/40">
                  <summary className="cursor-pointer list-none rounded-xl p-3 [&::-webkit-details-marker]:hidden">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-parchment-ink">
                        <GrahaEmblem planet={p.planet} size={18} className="text-parchment-accent" />
                        {tPlanet(p.planet)}
                      </span>
                      <span className="ml-auto inline-flex items-center gap-2">
                        {transitEffect(p)}
                        <ChevronDown aria-hidden="true" className="h-4 w-4 text-parchment-secondary group-open:rotate-180" />
                      </span>
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-parchment-secondary">
                      <span className="sr-only">{tr('Transit Rashi')} </span>
                      <RashiEmblem rashi={p.transitRashiIndex} size={18} />
                      {tRashi(p.transitRashiIndex).full}
                      {p.isRetrograde && <span className="text-xs text-parchment-accent">· {tr('Vakri')}</span>}
                    </span>
                    <span className="mt-2.5 flex flex-wrap justify-between gap-x-2 gap-y-1 border-t pt-2 text-xs text-parchment-secondary">
                      <span>{tr('House (Moon)')} <b className="font-medium text-parchment-ink">{tHouseShort(p.transitHouseFromMoon)}</b></span>
                      <span>{tr('House (Lagna)')} <b className="font-medium text-parchment-ink">{tHouseShort(p.transitHouseFromLagna)}</b></span>
                    </span>
                  </summary>
                  <dl className="space-y-2 rounded-b-xl border-t bg-parchment-page/60 p-3 text-xs text-parchment-secondary [&_dd]:text-right [&_dd]:text-parchment-ink [&_div]:flex [&_div]:justify-between [&_div]:gap-3 [&_dt]:shrink-0">
                    <div><dt>{tr('Dignity')}</dt><dd>{tDignity(p.dignity)}</dd></div>
                    <div>
                      <dt>{tr('Vedha')}</dt>
                      <dd>{p.gochara.hasVedha ? p.gochara.vedhaObstructor ? tPlanet(p.gochara.vedhaObstructor) : '?' : tr('None')}</dd>
                    </div>
                    <div><dt>{tr('Natal Impact')}</dt><dd>{natalImpact(p)}</dd></div>
                  </dl>
                </details>
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-x-auto pb-1 lg:block">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm [overflow-wrap:normal] [&_td]:pr-4 [&_th]:pr-4 [&_th]:align-bottom [&_tr>:last-child]:pr-0">
              <thead>
                <tr className="border-b text-xs text-parchment-muted">
                  <th className="py-2 font-normal">{tr('Graha')}</th>
                  <th className="py-2 font-normal">{tr('Transit Rashi')}</th>
                  <th className="py-2 font-normal">{tr('House (Moon)')}</th>
                  <th className="py-2 font-normal">{tr('House (Lagna)')}</th>
                  <th className="py-2 font-normal">{tr('Dignity')}</th>
                  <th className="py-2 font-normal">{tr('Gochara')}</th>
                  <th className="py-2 font-normal">{tr('Vedha')}</th>
                  <th className="py-2 font-normal">{tr('Natal Impact')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.planets.map((p) => (
                  <tr key={p.planet} className="hover:bg-parchment-raised/40">
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-parchment-ink">
                        <GrahaEmblem planet={p.planet} size={14} className="text-parchment-accent" />
                        <span>{tPlanet(p.planet)}</span>
                        {p.isRetrograde && <span className="font-mono text-[10px] text-parchment-muted">[{chartLabels[language].retrograde}]</span>}
                      </span>
                    </td>
                    <td className="py-2.5 text-parchment-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <RashiEmblem rashi={p.transitRashiIndex} size={14} className="text-parchment-secondary" />
                        <span>{tRashi(p.transitRashiIndex).full}</span>
                      </span>
                    </td>
                    <td className="py-2.5 font-mono text-xs tabular-nums">{tHouseShort(p.transitHouseFromMoon)}</td>
                    <td className="py-2.5 font-mono text-xs tabular-nums text-parchment-muted">{tHouseShort(p.transitHouseFromLagna)}</td>
                    <td className="py-2.5 text-xs text-parchment-ink">{tDignity(p.dignity)}</td>
                    <td className="py-2.5">{transitEffect(p)}</td>
                    <td className="py-2.5 text-xs text-parchment-secondary">
                      {p.gochara.hasVedha
                        ? `${tr('Vedha')}: ${p.gochara.vedhaObstructor ? tPlanet(p.gochara.vedhaObstructor) : '?'}`
                        : '—'}
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-parchment-secondary">
                      {natalImpact(p, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
