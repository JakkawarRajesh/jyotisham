'use client';

import React, { useState } from 'react';
import { RASHIS, type ChartSnapshot, type SevenPlanetName } from '@jyotisham/contracts';
import { InfoTip } from './InfoTip';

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
  const [tab, setTab] = useState<DetailTab>('GRAHAS');

  const savMax = Math.max(...snapshot.ashtakavarga.sav, 35);

  return (
    <section className="rounded-2xl border bg-parchment-card p-6">
      <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-serif text-2xl font-normal text-parchment-ink">
          Graha Bala & Yoga Vichara
        </h2>
        <div className="flex flex-wrap rounded-xl border bg-parchment-raised p-1">
          {(
            [
              { id: 'GRAHAS', label: 'Graha Sthiti' },
              { id: 'SHADBALA', label: 'Shadbala & Karakattwa' },
              { id: 'ASHTAKAVARGA', label: 'Ashtakavarga' },
              { id: 'YOGAS', label: `Yoga & Dosha (${snapshot.yogas.length})` },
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
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'GRAHAS' && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-parchment-muted">
                <th className="py-2.5 font-normal">Graha</th>
                <th className="py-2.5 font-normal">Rashi</th>
                <th className="py-2.5 font-normal">Degree</th>
                <th className="py-2.5 font-normal">House</th>
                <th className="py-2.5 font-normal">Nakshatra & Pada</th>
                <th className="py-2.5 font-normal">Dignity</th>
                <th className="py-2.5 font-normal">State</th>
                <th className="py-2.5 text-right font-normal">Speed</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              <tr className="bg-parchment-raised/40">
                <td className="py-2.5 font-medium text-parchment-accent">Lagna</td>
                <td className="py-2.5 text-parchment-ink">
                  {RASHIS[snapshot.lagna.rashiIndex - 1]?.sanskritName ?? snapshot.lagna.rashi}{' '}
                  <span className="text-xs text-parchment-muted">({snapshot.lagna.rashi})</span>
                </td>
                <td className="py-2.5 font-mono text-xs tabular-nums">
                  {formatDms(snapshot.lagna.degreeInRashi)}
                </td>
                <td className="py-2.5 font-mono text-xs tabular-nums">B1</td>
                <td className="py-2.5 text-parchment-secondary">
                  {snapshot.lagna.nakshatra} P{snapshot.lagna.pada}
                </td>
                <td className="py-2.5 text-xs text-parchment-muted">Adhipati: {snapshot.lagna.lord}</td>
                <td className="py-2.5 font-mono text-xs text-parchment-muted">—</td>
                <td className="py-2.5 text-right font-mono text-xs text-parchment-muted">—</td>
              </tr>
              {snapshot.grahas.map((g) => {
                const stateTags = [
                  g.isRetrograde ? 'R' : null,
                  g.isCombust ? 'C' : null,
                  g.dignity === 'Exalted' ? '↑' : null,
                  g.dignity === 'Debilitated' ? '↓' : null,
                  g.isVargottama ? 'V' : null,
                ].filter(Boolean);

                return (
                  <tr
                    key={g.planet}
                    onClick={() => onSelectPlanet(g.planet)}
                    className="cursor-pointer transition-colors ease-craft hover:bg-parchment-raised/60"
                  >
                    <td className="py-2.5 font-medium text-parchment-ink">{g.planet}</td>
                    <td className="py-2.5 text-parchment-secondary">
                      {RASHIS[g.rashiIndex - 1]?.sanskritName ?? g.rashi}{' '}
                      <span className="text-xs text-parchment-muted">({g.rashi})</span>
                    </td>
                    <td className="py-2.5 font-mono text-xs text-parchment-ink tabular-nums">
                      {formatDms(g.degreeInRashi)}
                    </td>
                    <td className="py-2.5 font-mono text-xs text-parchment-secondary tabular-nums">
                      B{g.house}
                      {g.bhavaChalitHouse !== g.house ? ` (Chalit B${g.bhavaChalitHouse})` : ''}
                    </td>
                    <td className="py-2.5 text-parchment-secondary">
                      {g.nakshatra} P{g.pada}
                    </td>
                    <td className="py-2.5 text-xs text-parchment-ink">{g.dignity}</td>
                    <td className="py-2.5 font-mono text-xs text-parchment-accent">
                      {stateTags.length > 0 ? stateTags.map((t) => `[${t}]`).join(' ') : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs text-parchment-muted tabular-nums">
                      {g.speed.toFixed(3)}°/d
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'SHADBALA' && (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-medium text-parchment-ink">
              <span>Shadbala (Shad-Varga Bala in Rupas)</span>
              <InfoTip
                title="Shadbala (6-Fold Strength)"
                description="Combines Sthana (positional), Dig (directional), Kala (temporal), Cheshta (motional), Naisargika (natural), and Drik (aspectual) strength. 1 Rupa = 60 Virupas."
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
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-parchment-ink">{p}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        s.isAdequate ? 'text-[#15803d]' : 'text-[#b91c1c]'
                      }`}
                    >
                      {s.totalRupas} Rupas (min {s.requiredRupas})
                    </span>
                  </div>
                  <div className="relative mt-2 h-2 w-full rounded bg-parchment-raised">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded ${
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
                Lagna Karakattwa ({RASHIS[snapshot.lagna.rashiIndex - 1]?.sanskritName ?? snapshot.lagna.rashi} Lagna)
              </span>
              <InfoTip
                title="Lagna Functional Classification"
                align="right"
                description="Classifies each planet for this Ascendant: Trikona (1,5,9) lords are Benefic; a single lord of both Kendra and Trikona is Yogakaraka; Dusthana (6,8,12) lords are Malefic; 2nd/7th are Maraka."
              />
            </h3>
            <div className="divide-y rounded-xl border">
              {snapshot.functionalRoles.map((role) => (
                <div
                  key={role.planet}
                  onClick={() => onSelectPlanet(role.planet)}
                  className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm transition-colors ease-craft hover:bg-parchment-raised/50"
                >
                  <div>
                    <div className="font-medium text-parchment-ink">{role.planet}</div>
                    <div className="font-mono text-xs text-parchment-muted">
                      Houses {role.lordOfHouses.join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {role.isMaraka && (
                      <span className="rounded bg-parchment-raised px-2 py-0.5 text-[11px] text-parchment-secondary">
                        Maraka
                      </span>
                    )}
                    <span
                      className={`rounded px-2.5 py-0.5 text-xs font-medium ${
                        role.functionalRole === 'Yogakaraka' || role.functionalRole === 'Benefic'
                          ? 'bg-parchment-accent/10 text-parchment-accent'
                          : 'bg-parchment-raised text-parchment-secondary'
                      }`}
                    >
                      {role.functionalRole}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'ASHTAKAVARGA' && (
        <div className="mt-5 space-y-6">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-medium text-parchment-ink">
                <span>Sarva Ashtakavarga (SAV Bindu Distribution)</span>
                <InfoTip
                  title="Ashtakavarga (BAV & SAV)"
                  description="Bhinna Ashtakavarga (BAV) scores benefic transit points (0–8) per Rashi for each planet. Sarva Ashtakavarga (SAV) sums all 7 planets per sign (totaling 337); 28+ Bindus indicates strong house support."
                />
              </h3>
              <span className="font-mono text-xs text-parchment-muted tabular-nums">
                Total: {snapshot.ashtakavarga.sav.reduce((a, b) => a + b, 0)} Bindus
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
              {RASHIS.map((r, idx) => {
                const val = snapshot.ashtakavarga.sav[idx];
                const hPct = Math.round((val / savMax) * 100);
                const strong = val >= 28;
                return (
                  <div
                    key={r.index}
                    className="flex flex-col items-center rounded-lg border bg-parchment-page/70 p-2"
                  >
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        style={{ height: `${hPct}%` }}
                        className={`w-4 rounded-t ${
                          strong ? 'bg-parchment-accent' : 'bg-[#7b7266]/60'
                        }`}
                      />
                    </div>
                    <div className="mt-1.5 font-mono text-xs font-medium text-parchment-ink tabular-nums">
                      {val}
                    </div>
                    <div className="text-[11px] text-parchment-muted">{r.sanskritName.slice(0, 4)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b text-parchment-muted">
                  <th className="py-2 text-left font-sans font-normal">Bhinna Ashtakavarga</th>
                  {RASHIS.map((r) => (
                    <th key={r.index} className="py-2 text-center font-normal">
                      {r.sanskritName.slice(0, 4)}
                    </th>
                  ))}
                  <th className="py-2 text-right font-normal">Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {SEVEN_PLANETS.map((p) => {
                  const row = snapshot.ashtakavarga.bav[p];
                  return (
                    <tr key={p}>
                      <td className="py-2 font-sans font-medium text-parchment-ink">{p}</td>
                      {row.map((v, i) => (
                        <td
                          key={`${p}-${i}`}
                          className={`py-2 text-center ${
                            v >= 5 ? 'font-medium text-parchment-accent' : 'text-parchment-secondary'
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
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {snapshot.yogas.length === 0 ? (
            <p className="text-sm text-parchment-secondary">
              No major classical Yoga triggers matched in this configuration.
            </p>
          ) : (
            snapshot.yogas.map((y) => (
              <div
                key={y.id}
                onClick={() => onSelectYoga?.(y.id)}
                className="cursor-pointer rounded-xl border bg-parchment-page/60 p-4 transition-colors ease-craft hover:bg-parchment-raised/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-parchment-ink">
                      {y.name}{' '}
                      <span className="text-xs font-normal text-parchment-muted">
                        {y.sanskritName}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-parchment-accent">
                      {y.classicalSource}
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
                    {y.isPresent ? `Active (${y.strengthScore})` : 'Neutralized'}
                  </span>
                </div>
                {y.description && (
                  <p className="mt-2 text-xs leading-relaxed text-parchment-secondary">
                    {y.description}
                  </p>
                )}
                {y.cancellationNotes && y.cancellationNotes.length > 0 && (
                  <p className="mt-2 rounded-lg bg-parchment-raised px-2.5 py-1.5 text-xs text-parchment-ink">
                    {y.cancellationNotes.join(' · ')}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
