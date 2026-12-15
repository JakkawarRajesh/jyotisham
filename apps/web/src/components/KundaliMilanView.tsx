'use client';

import React, { useEffect, useState } from 'react';
import type { ChartSnapshot, KundaliMilanResult } from '@jyotisham/contracts';
import { computeMilan, type ChartListItem } from '../lib/api';
import { useLanguage } from '../i18n';
import { readingHelp } from './readingHelp';
import { InfoTip } from './InfoTip';

interface KundaliMilanViewProps {
  savedCharts: ChartListItem[];
  savedSnapshots?: ChartSnapshot[];
  activeChartId?: string;
  onGoToBirthForm?: () => void;
}

function compatColor(c: KundaliMilanResult['compatibility']) {
  if (c === 'excellent' || c === 'good') return 'text-[#15803d]';
  if (c === 'acceptable') return 'text-[#b45309]';
  return 'text-[#b91c1c]';
}

export function KundaliMilanView({
  savedCharts,
  savedSnapshots = [],
  activeChartId,
  onGoToBirthForm,
}: KundaliMilanViewProps) {
  const { language, t: tr, tKoota, tCompatibility, tMilanSummary } = useLanguage();
  const [personA, setPersonA] = useState(activeChartId);
  const [personB, setPersonB] = useState<string>();
  const chart1Id = savedCharts.find((c) => c.id === personA)?.id ?? savedCharts[0]?.id ?? '';
  const alternatives = savedCharts.filter((c) => c.id !== chart1Id);
  const chart2Id = alternatives.find((c) => c.id === personB)?.id ?? alternatives[0]?.id ?? '';
  const [response, setResponse] = useState<KundaliMilanResult | null>(null);
  const result = response?.chart1Id === chart1Id && response.chart2Id === chart2Id ? response : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setResponse(null);
    setError(null);
  }, [chart1Id, chart2Id]);

  async function handleCalculate() {
    if (!chart1Id || !chart2Id) return;
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const snap1 = savedSnapshots.find((s) => s.id === chart1Id);
      const snap2 = savedSnapshots.find((s) => s.id === chart2Id);
      const data = await computeMilan(chart1Id, chart2Id, {
        ...(snap1 ? { chart1Input: { birthInput: snap1.birthInput, config: snap1.config } } : {}),
        ...(snap2 ? { chart2Input: { birthInput: snap2.birthInput, config: snap2.config } } : {}),
      });
      setResponse(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Milan calculation failed'));
    } finally {
      setLoading(false);
    }
  }

  const scorePercent = result ? Math.round((result.totalScore / 36) * 100) : 0;

  return (
    <section className="rounded-2xl border bg-parchment-card p-4 sm:p-6 animate-craft-enter">
      <div className="flex flex-col gap-1 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-parchment-ink">
            <span>{tr('Kundali Milan (Ashta Koota)')}</span>
            <InfoTip
              title={tr('Ashta Koota Compatibility')}
              description={tr('Classical 36-Guna compatibility across Varna, Vasya, Tara, Yoni, Graha Maitri, Gana, Bhakuta, and Nadi based on Moon Rashis and Nakshatras, paired with Mangal Dosha cancellation checks.')}
            />
          </h2>
          <p className="mt-0.5 text-sm text-parchment-secondary">
            {tr('Compare any two saved charts stored in this browser (36-point Gun Milan & Mangal Dosha)')}
          </p>
        </div>
      </div>

      {savedCharts.length < 2 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-parchment-page p-4 text-xs text-parchment-secondary">
          <span>
            {tr('Calculate and save at least 2 charts in the sidebar (Saved Kundalis) to compare compatibility.')}
          </span>
          {onGoToBirthForm && (
            <button
              type="button"
              onClick={onGoToBirthForm}
              className="rounded-lg border bg-parchment-card px-3 py-1.5 font-medium text-parchment-ink transition-colors ease-craft hover:bg-parchment-raised"
            >
              {tr('Go to Birth Details')}
            </button>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1">
          <label htmlFor="milan-a" className="mb-1 block text-xs text-parchment-secondary">{tr('Person A')}</label>
          <select
            id="milan-a"
            value={chart1Id}
            disabled={loading || !chart1Id}
            onChange={(e) => {
              if (e.target.value === chart2Id) setPersonB(chart1Id);
              setPersonA(e.target.value);
            }}
            className="h-9 w-full rounded-lg border bg-parchment-page px-2 text-sm text-parchment-ink focus:border-parchment-accent focus:outline-none"
          >
            {!chart1Id && <option value="">{tr('Select chart…')}</option>}
            {savedCharts.map((c) => (
              <option key={c.id} value={c.id}>{c.fullName} ({c.birthDate})</option>
            ))}
          </select>
        </div>
        <div className="min-w-[200px] flex-1">
          <label htmlFor="milan-b" className="mb-1 block text-xs text-parchment-secondary">{tr('Person B')}</label>
          <select
            id="milan-b"
            value={chart2Id}
            disabled={loading || !chart2Id}
            onChange={(e) => setPersonB(e.target.value)}
            className="h-9 w-full rounded-lg border bg-parchment-page px-2 text-sm text-parchment-ink focus:border-parchment-accent focus:outline-none"
          >
            {!chart2Id && <option value="">{tr('Select chart…')}</option>}
            {alternatives.map((c) => (
              <option key={c.id} value={c.id}>{c.fullName} ({c.birthDate})</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={!chart1Id || !chart2Id || loading}
          onClick={() => void handleCalculate()}
          className="h-9 rounded-lg bg-parchment-accent px-4 text-xs font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
        >
          {loading ? tr('Calculating…') : tr('Calculate Milan')}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-[#b91c1c]">{error}</p>}

      <p className="mt-3 text-sm leading-relaxed text-parchment-secondary">{readingHelp[language].match}</p>

      {result && (
        <div key={`${result.chart1Id}-${result.chart2Id}`} className="mt-6 space-y-5 animate-panel-swap">
          <div className="flex items-center gap-4 rounded-xl border bg-parchment-page/60 p-4">
            <div className="flex-1">
              <div className="mb-1 flex justify-between text-xs text-parchment-muted">
                <span>{result.chart1Name} ↔ {result.chart2Name}</span>
                <span className={`font-medium ${compatColor(result.compatibility)}`}>
                  {tCompatibility(result.compatibility)}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-parchment-raised">
                <div
                  style={{ width: `${scorePercent}%` }}
                  className="h-full rounded-full bg-parchment-accent transition-[width] duration-500 ease-craft"
                />
              </div>
              <div className="mt-1 text-right font-mono text-xs tabular-nums text-parchment-ink">
                {result.totalScore} / 36
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 text-xs">
            <span className="rounded border bg-parchment-page px-2.5 py-1 text-parchment-secondary">
              {result.chart1Name}: {tr(result.mangalDosha.chart1 ? 'Mangal ⚠ Dosha' : '✓ Clear')}
            </span>
            <span className="rounded border bg-parchment-page px-2.5 py-1 text-parchment-secondary">
              {result.chart2Name}: {tr(result.mangalDosha.chart2 ? 'Mangal ⚠ Dosha' : '✓ Clear')}
            </span>
            {result.mangalDosha.isCancelled && (
              <span className="rounded border border-[#15803d]/30 bg-[#15803d]/10 px-2.5 py-1 text-[#15803d]">
                {tr('Mutual cancellation ✓')}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="border-b text-xs text-parchment-muted">
                  <th className="py-2 text-left font-normal">{tr('Koota')}</th>
                  <th className="py-2 text-right font-normal">{tr('Score')}</th>
                  <th className="py-2 text-right font-normal">{tr('Max')}</th>
                  <th className="py-2 pl-3 text-left font-normal">{tr('Note')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.kootas.map((k) => {
                  const kt = tKoota(k);
                  return (
                  <tr key={k.name} className={k.hasDosha ? 'bg-[#b91c1c]/5' : ''}>
                    <td className="py-2.5">
                      <div className="font-medium text-parchment-ink">
                        {kt.name}
                        {k.hasDosha && k.doshaName && (
                          <span className="ml-1.5 text-[11px] font-normal text-[#b91c1c]">
                            ⚠ {kt.doshaName ?? k.doshaName}
                          </span>
                        )}
                      </div>
                      {kt.scriptSubtitle && (
                        <div className="text-[11px] text-parchment-muted">{kt.scriptSubtitle}</div>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-parchment-ink">{k.score}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-parchment-muted">{k.maxScore}</td>
                    <td className="py-2.5 pl-3 text-xs text-parchment-secondary">{kt.description}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="rounded-lg border bg-parchment-raised/60 p-3 text-xs text-parchment-secondary">
            {tMilanSummary(result)}
          </p>
        </div>
      )}
    </section>
  );
}
