'use client';

import React, { useState } from 'react';
import { RASHIS, type ChartSnapshot, type SevenPlanetName } from '@jyotisham/contracts';
import { useLanguage } from '../i18n';
import { chartLabels } from './chartLabels';
import { readingHelp } from './readingHelp';
import { InfoTip } from './InfoTip';
import { GrahaEmblem, RashiEmblem } from './VedicSymbols';

interface StrengthAndYogasProps {
  snapshot: ChartSnapshot;
  onSelectPlanet: (planet: string) => void;
  onSelectYoga?: (yogaId: string) => void;
}

type DetailTab = 'GRAHAS' | 'SHADBALA' | 'ASHTAKAVARGA' | 'YOGAS';

const SEVEN_PLANETS: SevenPlanetName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

function formatDms(deg: number): string {
  const d = Math.floor(deg);
  const mFloat = (deg - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  return `${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}

export function StrengthAndYogas({
  snapshot,
  onSelectPlanet,
  onSelectYoga,
}: StrengthAndYogasProps) {
  const { language, t: tr, tPlanet, tPlanetShort, tRashi, tHouseShort, tNakshatra, tDignity, tMaitriCode, tYoga } = useLanguage();
  const [tab, setTab] = useState<DetailTab>('GRAHAS');
  const [akMode, setAkMode] = useState<'RAW' | 'SODHITA'>('RAW');
  const labels = chartLabels[language];

  const hasSodhana =
    Boolean(snapshot.ashtakavarga.savSodhita?.length) &&
    Boolean(snapshot.ashtakavarga.bavSodhita);
  const activeSav =
    akMode === 'SODHITA' && snapshot.ashtakavarga.savSodhita
      ? snapshot.ashtakavarga.savSodhita
      : snapshot.ashtakavarga.sav;
  const activeBav =
    akMode === 'SODHITA' && snapshot.ashtakavarga.bavSodhita
      ? snapshot.ashtakavarga.bavSodhita
      : snapshot.ashtakavarga.bav;
  const savMax = Math.max(...activeSav, akMode === 'SODHITA' ? 12 : 35);

  return (
    <section id="planets" tabIndex={-1} className="min-w-0 rounded-2xl border bg-parchment-card p-4 sm:p-6">
      <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-serif text-2xl font-normal text-parchment-ink">
          {tr('Graha Bala & Yoga Vichara')}
        </h2>
        <div className="flex flex-wrap rounded-xl border bg-parchment-raised p-1">
          {(
            [
              { id: 'GRAHAS', label: 'Graha Sthiti' },
              { id: 'SHADBALA', label: 'Shadbala & Karakattwa' },
              { id: 'ASHTAKAVARGA', label: 'Ashtakavarga' },
              { id: 'YOGAS', label: 'Yoga & Dosha' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ease-craft ${
                tab === item.id
                  ? 'bg-parchment-card text-parchment-ink shadow-sm'
                  : 'text-parchment-secondary hover:text-parchment-ink'
              }`}
            >
              {tr(item.label)}{item.id === 'YOGAS' ? ` (${snapshot.yogas.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-parchment-secondary">{readingHelp[language][tab]}</p>

      {tab === 'GRAHAS' && (
        <div key="TAB-GRAHAS" className="mt-4 overflow-x-auto animate-panel-swap">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-parchment-muted">
                <th className="py-2.5 font-normal">{tr('Graha')}</th>
                <th className="py-2.5 font-normal">{tr('Rashi')}</th>
                <th className="py-2.5 font-normal">{tr('Degree')}</th>
                <th className="py-2.5 font-normal">{tr('House')}</th>
                <th className="py-2.5 font-normal">{tr('Nakshatra & Pada')}</th>
                <th className="py-2.5 font-normal">{tr('Dignity')}</th>
                <th className="py-2.5 font-normal">{tr('State')}</th>
                <th className="py-2.5 text-right font-normal">{tr('Speed')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              <tr className="bg-parchment-raised/40">
                <td className="py-2.5 font-medium text-parchment-accent">
                  <span className="inline-flex items-center gap-1.5">
                    <GrahaEmblem planet="Lagna" size={14} className="text-parchment-accent" />
                    <span>{tr('Lagna')}</span>
                  </span>
                </td>
                <td className="py-2.5 text-parchment-ink">
                  <span className="inline-flex items-center gap-1.5">
                    <RashiEmblem rashi={snapshot.lagna.rashiIndex} size={15} className="text-parchment-accent" />
                    <span>
                      {tRashi(snapshot.lagna.rashiIndex).full}
                      {''}
                    </span>
                  </span>
                </td>
                <td className="py-2.5 font-mono text-xs tabular-nums">
                  {formatDms(snapshot.lagna.degreeInRashi)}
                </td>
                <td className="py-2.5 font-mono text-xs tabular-nums">{tHouseShort(1)}</td>
                <td className="py-2.5 text-parchment-secondary">
                  {tNakshatra(snapshot.lagna.nakshatra)} {labels.pada}{snapshot.lagna.pada}
                </td>
                <td className="py-2.5 text-xs text-parchment-muted">{tr('Adhipati:')} {tPlanet(snapshot.lagna.lord)}</td>
                <td className="py-2.5 font-mono text-xs text-parchment-muted">—</td>
                <td className="py-2.5 text-right font-mono text-xs text-parchment-muted">—</td>
              </tr>
              {snapshot.grahas.map((g) => {
                const stateTags = [
                  g.isRetrograde ? labels.retrograde : null,
                  g.isCombust ? labels.combust : null,
                  g.dignity === 'Exalted' ? '↑' : null,
                  g.dignity === 'Debilitated' ? '↓' : null,
                  g.isVargottama ? labels.vargottama : null,
                ].filter(Boolean);

                return (
                  <tr
                    key={g.planet}
                    onClick={() => onSelectPlanet(g.planet)}
                    className="cursor-pointer transition-colors ease-craft hover:bg-parchment-raised/60"
                  >
                    <td className="py-2.5 font-medium text-parchment-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <GrahaEmblem planet={g.planet} size={14} className="text-parchment-accent" />
                        <span>{tPlanet(g.planet)}</span>
                      </span>
                    </td>
                    <td className="py-2.5 text-parchment-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <RashiEmblem rashi={g.rashiIndex} size={15} className="text-parchment-secondary" />
                        <span>
                          {tRashi(g.rashiIndex).full}
                          {''}
                        </span>
                      </span>
                    </td>
                    <td className="py-2.5 font-mono text-xs text-parchment-ink tabular-nums">
                      {formatDms(g.degreeInRashi)}
                    </td>
                    <td className="py-2.5 font-mono text-xs text-parchment-secondary tabular-nums">
                      {tHouseShort(g.house)}
                      {g.bhavaChalitHouse !== g.house ? ` (${tr('Chalit')} ${tHouseShort(g.bhavaChalitHouse)})` : ''}
                    </td>
                    <td className="py-2.5 text-parchment-secondary">
                      {tNakshatra(g.nakshatra)} {labels.pada}{g.pada}
                    </td>
                    <td className="py-2.5 text-xs text-parchment-ink">{tDignity(g.dignity)}</td>
                    <td className="py-2.5 font-mono text-xs text-parchment-accent">
                      {stateTags.length > 0 ? stateTags.map((t) => `[${t}]`).join(' ') : '—'}
                    </td>
                    <td className="whitespace-nowrap py-2.5 text-right font-mono text-xs text-parchment-muted tabular-nums">
                      {g.speed.toFixed(3)}°/{labels.day}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'SHADBALA' && (
        <div key="TAB-SHADBALA" className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2 animate-panel-swap">
          <div className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-medium text-parchment-ink">
              <span>{tr('Shadbala (Shad-Varga Bala in Rupas)')}</span>
              <InfoTip
                title={tr('Shadbala (6-Fold Strength)')}
                description={tr('Combines Sthana (positional), Dig (directional), Kala (temporal), Cheshta (motional), Naisargika (natural), and Drik (aspectual) strength. 1 Rupa = 60 Virupas.')}
              />
            </h3>
            {SEVEN_PLANETS.map((p) => {
              const s = snapshot.shadbala[p];
              const pct = Math.min(100, (s.totalRupas / 12) * 100);
              const reqPct = Math.min(100, (s.requiredRupas / 12) * 100);
              return (
                <div
                  key={p}
                  onClick={() => onSelectPlanet(p)}
                  className="cursor-pointer rounded-lg border p-3 transition-colors ease-craft hover:bg-parchment-raised/50"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-parchment-ink">
                      <GrahaEmblem planet={p} size={14} className="text-parchment-accent" />
                      <span>{tPlanet(p)}</span>
                    </span>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      {typeof s.vimshopakaBala === 'number' && (
                        <span
                          title={tr('Vimshopaka Bala (5-Varga score out of 20)')}
                          className="rounded border bg-parchment-page px-1.5 py-0.5 text-[10px] text-parchment-secondary"
                        >
                          {tr('Vim')} {s.vimshopakaBala.toFixed(1)}/20
                        </span>
                      )}
                      <span className={s.isAdequate ? 'text-[#15803d]' : 'text-[#b91c1c]'}>
                        {s.totalRupas} {tr('Rupas')} ({tr('min')} {s.requiredRupas})
                      </span>
                    </div>
                  </div>
                  <div className="relative mt-2 h-2 w-full rounded bg-parchment-raised">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded transition-[width] duration-500 ease-craft ${
                        s.isAdequate ? 'bg-parchment-accent' : 'bg-[#7b7266]'
                      }`}
                    />
                    <div
                      style={{ left: `${reqPct}%` }}
                      className="absolute top-0 h-full w-0.5 bg-parchment-ink/50"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-medium text-parchment-ink">
              <span>
                {tr('Lagna Karakattwa')} ({tRashi(snapshot.lagna.rashiIndex).primary} {tr('Lagna')})
              </span>
              <InfoTip
                title={tr('Lagna Functional Classification')}
                align="right"
                description={tr("Classifies each planet for this Ascendant: Trikona (1,5,9) lords are Benefic; a single lord of both Kendra and Trikona is Yogakaraka; Dusthana (6,8,12) lords are Malefic; 2nd/7th are Maraka.")}
              />
            </h3>
            <div className="divide-y rounded-xl border">
              {snapshot.functionalRoles.map((role) => (
                <div
                  key={role.planet}
                  onClick={() => onSelectPlanet(role.planet)}
                  className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm transition-colors ease-craft hover:bg-parchment-raised/50"
                >
                  <div className="flex items-center gap-2.5">
                    <GrahaEmblem planet={role.planet} size={15} className="text-parchment-accent" />
                    <div>
                      <div className="font-medium text-parchment-ink">{tPlanet(role.planet)}</div>
                      <div className="font-mono text-xs text-parchment-muted">
                        {tr('Houses')} {role.lordOfHouses.map((h) => tHouseShort(h)).join(', ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {role.isMaraka && (
                      <span className="rounded bg-parchment-raised px-2 py-0.5 text-[11px] text-parchment-secondary">
                        {tr('Maraka')}
                      </span>
                    )}
                    <span
                      className={`rounded px-2.5 py-0.5 text-xs font-medium ${
                        role.functionalRole === 'Yogakaraka' || role.functionalRole === 'Benefic'
                          ? 'bg-parchment-accent/10 text-parchment-accent'
                          : 'bg-parchment-raised text-parchment-secondary'
                      }`}
                    >
                      {tr(role.functionalRole)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Visual 7x7 Panchadha Maitri Matrix */}
          <div className="min-w-0 lg:col-span-2 rounded-xl border bg-parchment-page/60 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-medium text-parchment-ink">
                <span>{tr('Panchadha Maitri (5-Fold Friendship Matrix)')}</span>
                <InfoTip
                    title={tr('Panchadha Maitri (Planetary Alliances)')}
                    description={tr('Combines permanent Naisargika friendship with natal Tatkalika proximity: Great Friend (GF), Friend (Fr), Neutral (Nu), Enemy (En), and Great Enemy (GE).')}
                />
              </h3>
              <div className="flex items-center gap-3 font-mono text-[10px] text-parchment-muted">
                <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-[#15803d]/30" /> {tr('Friend')}
                </span>
                <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-parchment-raised" /> {tr('Neutral')}
                </span>
                <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-[#9a3412]/25" /> {tr('Enemy')}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse font-mono text-[11px] tabular-nums">
                <thead>
                  <tr className="border-b text-parchment-muted">
                    <th className="py-1.5 text-left font-sans font-normal">{tr('Planet')}</th>
                    {SEVEN_PLANETS.map((colP) => (
                      <th key={colP} className="py-1.5 text-center font-normal">
                        <span className="inline-flex items-center gap-1">
                          <GrahaEmblem planet={colP} size={12} />
                          <span>{tPlanetShort(colP)}</span>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {SEVEN_PLANETS.map((rowP) => (
                    <tr key={rowP}>
                      <td className="py-1.5 font-sans text-xs font-medium text-parchment-ink">
                        <span className="inline-flex items-center gap-1.5">
                          <GrahaEmblem planet={rowP} size={13} className="text-parchment-accent" />
                          <span>{tPlanet(rowP)}</span>
                        </span>
                      </td>
                      {SEVEN_PLANETS.map((colP) => {
                        const rel = snapshot.maitriMatrix[rowP][colP];
                        const shortCode =
                          rel === 'Great Friend'
                            ? 'GF'
                            : rel === 'Friend'
                              ? 'Fr'
                              : rel === 'Neutral'
                                ? 'Nu'
                                : rel === 'Enemy'
                                  ? 'En'
                                  : rel === 'Great Enemy'
                                    ? 'GE'
                                    : rel === 'Own'
                                      ? '•'
                                      : rel.slice(0, 2);
                        const cellTone =
                          rel === 'Great Friend'
                            ? 'bg-[#15803d]/18 text-[#15803d] font-medium'
                            : rel === 'Friend'
                              ? 'bg-[#15803d]/10 text-[#166534]'
                              : rel === 'Enemy'
                                ? 'bg-[#9a3412]/10 text-[#9a3412]'
                                : rel === 'Great Enemy'
                                  ? 'bg-[#b91c1c]/15 text-[#b91c1c] font-medium'
                                  : 'bg-parchment-raised/60 text-parchment-muted';

                        return (
                          <td key={`${rowP}-${colP}`} className="p-1 text-center">
                            <div
                              title={`${tPlanet(rowP)} → ${tPlanet(colP)}: ${tr(rel)}`}
                              className={`rounded py-1 ${cellTone}`}
                            >
                              {shortCode === '•' ? '•' : tMaitriCode(shortCode)}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'ASHTAKAVARGA' && (
        <div key="TAB-ASHTAKAVARGA" className="mt-5 space-y-6 animate-panel-swap">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-medium text-parchment-ink">
                <span>
                  {akMode === 'SODHITA'
                    ? tr('Sodhita Ashtakavarga (Trikona + Ekadhipatya)')
                    : tr('Sarva Ashtakavarga (SAV Bindu Distribution)')}
                </span>
                <InfoTip
                  title={akMode === 'SODHITA' ? tr('Ashtakavarga Sodhana') : tr('Ashtakavarga (BAV & SAV)')}
                  description={
                    akMode === 'SODHITA'
                      ? tr('Applies Trikona Sodhana across elemental sign trines (BAV) and BPHS Ch. 67 Ekadhipatya Sodhana across dual-ruled signs (SAV) to isolate residual strength.')
                      : tr('Bhinna Ashtakavarga (BAV) scores benefic transit points (0–8) per Rashi for each planet. Sarva Ashtakavarga (SAV) sums all 7 planets per sign (totaling 337); 28+ Bindus indicates strong house support.')
                  }
                />
              </h3>
              <div className="flex items-center gap-3">
                {hasSodhana && (
                  <div className="flex rounded-lg border bg-parchment-raised p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setAkMode('RAW')}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ease-craft ${
                        akMode === 'RAW'
                          ? 'bg-parchment-card text-parchment-ink shadow-sm'
                          : 'text-parchment-secondary hover:text-parchment-ink'
                      }`}
                    >
                      {tr('Raw (337)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAkMode('SODHITA')}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ease-craft ${
                        akMode === 'SODHITA'
                          ? 'bg-parchment-card text-parchment-ink shadow-sm'
                          : 'text-parchment-secondary hover:text-parchment-ink'
                      }`}
                    >
                      {tr('Sodhita')}
                    </button>
                  </div>
                )}
                <span className="font-mono text-xs text-parchment-muted tabular-nums">
                  {tr('Total')}: {activeSav.reduce((a, b) => a + b, 0)} {tr('Bindus')}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
              {RASHIS.map((r, idx) => {
                const val = activeSav[idx] ?? 0;
                const hPct = Math.round((val / savMax) * 100);
                const strong = akMode === 'SODHITA' ? val >= Math.max(8, Math.round(savMax * 0.6)) : val >= 28;
                return (
                  <div
                    key={r.index}
                    title={`${tRashi(r.index).full}: ${val} ${tr('Bindus')}`}
                    className="flex flex-col items-center rounded-lg border bg-parchment-page/70 p-2 transition-colors ease-craft hover:bg-parchment-raised/60"
                  >
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        style={{ height: `${hPct}%` }}
                        className={`w-4 rounded-t transition-[height] duration-500 ease-craft ${
                          strong ? 'bg-parchment-accent' : 'bg-[#7b7266]/60'
                        }`}
                      />
                    </div>
                    <div className="mt-1.5 font-mono text-xs font-medium text-parchment-ink tabular-nums">
                      {val}
                    </div>
                    <RashiEmblem
                      rashi={r.index}
                      size={15}
                      className={`mt-0.5 ${strong ? 'text-parchment-accent' : 'text-parchment-secondary'}`}
                    />
                    <div className="mt-0.5 text-[10px] text-parchment-muted">{tRashi(r.index).short}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b text-parchment-muted">
                  <th className="py-2 text-left font-sans font-normal">
                    {akMode === 'SODHITA' ? tr('Bhinna Ashtakavarga (Trikona Sodhita)') : tr('Bhinna Ashtakavarga')}
                  </th>
                  {RASHIS.map((r) => (
                    <th key={r.index} className="py-2 text-center font-normal">
                      {tRashi(r.index).short}
                    </th>
                  ))}
                  <th className="py-2 text-right font-normal">{tr('Sum')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {SEVEN_PLANETS.map((p) => {
                  const row = activeBav[p] ?? [];
                  return (
                    <tr key={p}>
                      <td className="py-2 font-sans font-medium text-parchment-ink">
                        <span className="inline-flex items-center gap-1.5">
                          <GrahaEmblem planet={p} size={13} className="text-parchment-accent" />
                          <span>{tPlanet(p)}</span>
                        </span>
                      </td>
                      {row.map((v, i) => (
                        <td
                          key={`${p}-${i}`}
                          className={`py-2 text-center ${
                            v >= (akMode === 'SODHITA' ? 3 : 5) ? 'font-medium text-parchment-accent' : 'text-parchment-secondary'
                          }`}
                        >
                          {v}
                        </td>
                      ))}
                      <td className="py-2 text-right text-parchment-muted">
                        {row.reduce((a, b) => a + b, 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'YOGAS' && (
        <div key="TAB-YOGAS" className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 animate-panel-swap">
          {snapshot.yogas.length === 0 ? (
            <p className="text-sm text-parchment-secondary">
              {tr('No major classical Yoga triggers matched in this configuration.')}
            </p>
          ) : (
            snapshot.yogas.map((y) => {
              const yt = tYoga(y);
              return (
              <div
                key={y.id}
                onClick={() => onSelectYoga?.(y.id)}
                className="cursor-pointer rounded-xl border bg-parchment-page/60 p-4 transition-colors ease-craft hover:bg-parchment-raised/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-parchment-ink">
                      <span>{yt.name}</span>
                      {yt.subtitle && (
                        <span className="text-xs font-normal text-parchment-muted">
                          {yt.subtitle}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-parchment-accent">
                      <span>{yt.classicalSource}</span>
                      {y.involvedPlanets.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded border bg-parchment-card px-1.5 py-0.5 text-[10px] text-parchment-secondary">
                          {y.involvedPlanets.map((ip) => (
                            <span key={ip} className="inline-flex items-center gap-0.5">
                              <GrahaEmblem planet={ip} size={11} className="text-parchment-accent" />
                              <span>{tPlanetShort(ip)}</span>
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                      y.isPresent
                        ? y.category === 'DOSHA'
                          ? 'bg-[#b91c1c]/10 text-[#b91c1c]'
                          : 'bg-parchment-accent/10 text-parchment-accent'
                        : 'bg-[#15803d]/10 text-[#15803d]'
                    }`}
                  >
                    {y.isPresent ? `${tr('Active')} (${y.strengthScore})` : tr('Neutralized')}
                  </span>
                </div>
                {yt.description && (
                  <p className="mt-2 text-xs leading-relaxed text-parchment-secondary">
                    {yt.description}
                  </p>
                )}
                {yt.cancellationNotes && yt.cancellationNotes.length > 0 && (
                  <p className="mt-2 rounded-lg bg-parchment-raised px-2.5 py-1.5 text-xs text-parchment-ink">
                    {yt.cancellationNotes.join(' · ')}
                  </p>
                )}
              </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
