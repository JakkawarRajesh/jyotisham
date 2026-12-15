'use client';

import React from 'react';
import { BookOpen, X } from 'lucide-react';
import {
  BHAVAS,
  RASHIS,
  type ChartSnapshot,
  type PhalitaCitationTag,
  type SevenPlanetName,
} from '@jyotisham/contracts';
import { chartLabels } from './chartLabels';
import { useLanguage } from '../i18n';
import { GrahaEmblem, RashiEmblem, TattvaBadge, getRashiTradition } from './VedicSymbols';

export type InspectorTarget =
  | { type: 'planet'; planet: string }
  | { type: 'house'; house: number; rashiIndex: number }
  | { type: 'citation'; citation: PhalitaCitationTag }
  | { type: 'yoga'; yogaId: string }
  | null;

interface RuleInspectorDrawerProps {
  snapshot: ChartSnapshot;
  target: InspectorTarget;
  onClose: () => void;
}

const SEVEN_PLANETS: SevenPlanetName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export function RuleInspectorDrawer({
  snapshot,
  target,
  onClose,
}: RuleInspectorDrawerProps) {
  const { language, tClassicalSource, t: tr, tPlanet, tRashi, tHouseShort, tNakshatra, tDignity, tElement, tBhava, tYoga } = useLanguage();
  if (!target) return null;

  const yoga =
    target.type === 'yoga'
      ? snapshot.yogas.find((y) => y.id === target.yogaId)
      : target.type === 'citation' && target.citation.yogaId
        ? snapshot.yogas.find((y) => y.id === target.citation.yogaId)
        : undefined;

  const planetName =
    target.type === 'planet'
      ? target.planet
      : target.type === 'citation'
        ? target.citation.planet
        : yoga?.involvedPlanets[0];

  const graha = planetName
    ? snapshot.grahas.find((g) => g.planet === planetName)
    : undefined;

  const houseNum =
    target.type === 'house'
      ? target.house
      : target.type === 'citation'
        ? target.citation.house
        : yoga?.involvedHouses[0] ?? graha?.house;

  const bhavaDef = houseNum ? BHAVAS[houseNum - 1] : undefined;
  const rashiIdx =
    target.type === 'house'
      ? target.rashiIndex
      : houseNum
        ? ((snapshot.lagna.rashiIndex - 1 + (houseNum - 1)) % 12) + 1
        : undefined;
  const rashiDef = rashiIdx ? RASHIS[rashiIdx - 1] : undefined;

  const isSevenPlanet = (p: string): p is SevenPlanetName =>
    (SEVEN_PLANETS as string[]).includes(p);

  const shadbala = graha && isSevenPlanet(graha.planet) ? snapshot.shadbala[graha.planet] : undefined;
  const funcRole =
    graha && isSevenPlanet(graha.planet)
      ? snapshot.functionalRoles.find((r) => r.planet === graha.planet)
      : undefined;
  const maitriRow =
    graha && isSevenPlanet(graha.planet) ? snapshot.maitriMatrix[graha.planet] : undefined;

  const incomingAspects = houseNum
    ? snapshot.grahas
        .filter((g) => g.aspectsCast.includes(houseNum))
        .map((g) => `${tPlanet(g.planet)} (${tr('from')} ${tHouseShort(g.house)})`)
    : [];

  const houseOccupants = houseNum
    ? snapshot.grahas.filter((g) => g.house === houseNum).map((g) => tPlanet(g.planet))
    : [];

  const yogaLocalized = yoga ? tYoga(yoga) : null;
  const bhavaLocalized = bhavaDef
    ? tBhava(
        bhavaDef.house,
        bhavaDef.sanskritName,
        bhavaDef.sanskritName,
        bhavaDef.keyLifeDomains,
        bhavaDef.structuralGroupings,
      )
    : null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-[#1f1b16]/25 animate-backdrop-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l bg-parchment-card shadow-lg animate-drawer-in"
      >
        <div className="flex h-14 items-center justify-between border-b px-5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
            <h3 className="text-sm font-medium text-parchment-ink">
              {tr('Shastra Pramana (Rule Inspector)')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Close Rule Inspector')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-parchment-secondary transition-colors ease-craft hover:bg-parchment-raised"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {target.type === 'citation' && (
            <div className="rounded-xl border bg-parchment-raised/70 p-4">
              <div className="text-xs font-medium text-parchment-accent">
                {tClassicalSource(target.citation.classicalSource)}
              </div>
              <div className="mt-1 font-medium text-parchment-ink">
                {target.citation.label}
              </div>
              <details className="mt-3 text-xs text-parchment-secondary">
                <summary className="cursor-pointer font-medium">{tr('Math Basis')}</summary>
                <div className="mt-2 space-y-1 break-words font-mono tabular-nums">
                  <div>{target.citation.mathSummary}</div>
                  <div>{tr('JSON Source')} · {target.citation.jsonPath}</div>
                </div>
              </details>
            </div>
          )}

          {yoga && (
            <div className="rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-parchment-muted">{tr('Yoga / Dosha Evaluation')}</span>
                <span className="font-mono text-[11px] text-parchment-accent">
                  {yoga.isPresent ? `${tr('Strength')} ${yoga.strengthScore}` : tr('Neutralized')}
                </span>
              </div>
              <div className="mt-1 font-medium text-parchment-ink">
                {yogaLocalized && (yogaLocalized.subtitle ? `${yogaLocalized.name} (${yogaLocalized.subtitle})` : yogaLocalized.name)}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-parchment-muted">
                {yogaLocalized?.classicalSource}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-parchment-secondary">
                {yogaLocalized?.description}
              </p>
              {yoga.cancellationNotes && yoga.cancellationNotes.length > 0 && (
                <div className="mt-2.5 rounded-lg bg-parchment-raised p-2.5 text-xs text-parchment-ink">
                  {tr('Cancellation Notes')}: {yogaLocalized?.cancellationNotes?.join('; ')}
                </div>
              )}
            </div>
          )}

          {graha && (
            <div className="space-y-4">
              <div className="rounded-xl border p-4">
                <div className="flex items-baseline justify-between">
                  <span className="inline-flex items-center gap-2 font-serif text-xl text-parchment-ink">
                    <GrahaEmblem planet={graha.planet} size={20} className="text-parchment-accent" />
                    <span>{tPlanet(graha.planet)}</span>
                  </span>
                  <span className="rounded bg-parchment-raised px-2 py-0.5 font-mono text-xs text-parchment-ink">
                    {tDignity(graha.dignity)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-y-2 font-mono text-xs tabular-nums">
                  <span className="text-parchment-muted">{tr('Sidereal Longitude')}</span>
                  <span className="text-right text-parchment-ink">{graha.longitude.toFixed(4)}°</span>
                  <span className="text-parchment-muted">{tr('Rashi & Degree')}</span>
                  <span className="text-right text-parchment-ink">
                    {tRashi(graha.rashiIndex).full}{' '}
                    {graha.degreeInRashi.toFixed(2)}°
                  </span>
                  <span className="text-parchment-muted">{tr('Nakshatra / Pada')}</span>
                  <span className="text-right text-parchment-ink">
                    {tNakshatra(graha.nakshatra)} {chartLabels[language].pada}{graha.pada} ({tPlanet(graha.nakshatraLord)})
                  </span>
                  <span className="text-parchment-muted">{tr('D1 / Bhava Chalita')}</span>
                  <span className="text-right text-parchment-ink">
                    {tr('House')} {graha.house} / {tr('Chalit')} {tHouseShort(graha.bhavaChalitHouse)}
                  </span>
                  <span className="text-parchment-muted">{tr('Drishti (Casts On)')}</span>
                  <span className="text-right text-parchment-ink">
                    {graha.aspectsCast.map((h) => tHouseShort(h)).join(', ')}
                  </span>
                  <span className="text-parchment-muted">{tr('Motion Speed')}</span>
                  <span className="text-right text-parchment-ink">
                    {graha.speed.toFixed(4)}°/{chartLabels[language].day} {graha.isRetrograde ? `[${tr('Vakri')}]` : ''}
                  </span>
                  {(graha.isCombust || graha.isVargottama || graha.isPlanetWar) && (
                    <>
                      <span className="text-parchment-muted">{tr('Special States')}</span>
                      <span className="text-right text-parchment-accent">
                        {[
                          graha.isCombust ? tr('Astangata (Combust)') : null,
                          graha.isVargottama ? tr('Vargottama') : null,
                          graha.isPlanetWar
                            ? `${tr('Graha Yuddha')} (${graha.planetWarResult} vs ${tPlanet(graha.planetWarOpponent ?? '')})`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {funcRole && (
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-parchment-muted">
                    {tr('Lagna Functional Classification')} ({tRashi(snapshot.lagna.rashiIndex).primary} {tr('Lagna')})
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-medium text-parchment-ink">{tr(funcRole.functionalRole)}</span>
                    <span className="font-mono text-xs text-parchment-secondary">
                      {tr('Adhipati of Bhavas')} {funcRole.lordOfHouses.map((h) => tHouseShort(h)).join(', ')}
                    </span>
                  </div>
                </div>
              )}

              {maitriRow && (
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-parchment-muted">
                    {tr('Panchadha Maitri (5-Fold Friendship Matrix)')}
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-xs">
                    {SEVEN_PLANETS.filter((p) => p !== graha.planet).map((other) => (
                      <div key={other} className="flex items-center justify-between">
                        <span className="text-parchment-secondary">{tPlanet(other)}</span>
                        <span className="text-parchment-ink">{tr(maitriRow[other])}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {shadbala && (
                <div className="rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-parchment-muted">{tr('Shadbala (6-Fold Strength)')}</span>
                    <span
                      className={`font-mono text-xs font-medium tabular-nums ${
                        shadbala.isAdequate ? 'text-[#15803d]' : 'text-[#b91c1c]'
                      }`}
                    >
                      {shadbala.totalRupas} / {shadbala.requiredRupas} {tr('Rupas')}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-y-1.5 font-mono text-xs tabular-nums">
                    <span className="text-parchment-muted">{tr('Sthana Bala')}</span>
                    <span className="text-right">{shadbala.components.sthanaBala}</span>
                    <span className="text-parchment-muted">{tr('Dig Bala')}</span>
                    <span className="text-right">{shadbala.components.digBala}</span>
                    <span className="text-parchment-muted">{tr('Kala Bala')}</span>
                    <span className="text-right">{shadbala.components.kalaBala}</span>
                    <span className="text-parchment-muted">{tr('Cheshta Bala')}</span>
                    <span className="text-right">{shadbala.components.cheshtaBala}</span>
                    <span className="text-parchment-muted">{tr('Naisargika Bala')}</span>
                    <span className="text-right">{shadbala.components.naisargikaBala}</span>
                    <span className="text-parchment-muted">{tr('Drik Bala')}</span>
                    <span className="text-right">{shadbala.components.drikBala}</span>
                  </div>
                  {(typeof shadbala.components.saptavargajaBala === 'number' ||
                    typeof shadbala.vimshopakaBala === 'number') && (
                    <div className="mt-3 grid grid-cols-2 gap-y-1.5 border-t pt-2.5 font-mono text-xs tabular-nums">
                      {typeof shadbala.components.saptavargajaBala === 'number' && (
                        <>
                          <span className="text-parchment-muted">{tr('Saptavargaja (7-Varga)')}</span>
                          <span className="text-right">{shadbala.components.saptavargajaBala}</span>
                        </>
                      )}
                      {typeof shadbala.components.shadVargaBala === 'number' && (
                        <>
                          <span className="text-parchment-muted">{tr('Shad-Varga (6-Varga)')}</span>
                          <span className="text-right">{shadbala.components.shadVargaBala}</span>
                        </>
                      )}
                      {typeof shadbala.vimshopakaBala === 'number' && (
                        <>
                          <span className="text-parchment-muted">{tr('Vimshopaka Bala')}</span>
                          <span className="text-right font-medium text-parchment-accent">
                            {shadbala.vimshopakaBala.toFixed(2)} / 20
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {bhavaDef && rashiDef && (
            <div className="rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-parchment-muted">
                  <RashiEmblem rashi={rashiDef.index} size={18} className="text-parchment-accent" />
                  <span>
                    {tr('House')} {bhavaDef.house} ({bhavaLocalized?.sanskrit}) · {tRashi(rashiDef.index).full}
                    {''}
                  </span>
                </div>
                <TattvaBadge tattva={getRashiTradition(rashiDef.index).tattva} compact />
              </div>
              <p className="mt-1.5 text-sm text-parchment-ink">{bhavaLocalized?.keyLifeDomains}</p>
              <div className="mt-2.5 space-y-1 font-mono text-xs text-parchment-secondary">
                <div>
                  {tr('Lord:')} {tPlanet(rashiDef.ruler)} · {tElement(rashiDef.element).label} ·{' '}
                  {bhavaLocalized?.structuralGroupings.join(', ')}
                </div>
                <div>
                  {tr('Occupants')}: {houseOccupants.length > 0 ? houseOccupants.join(', ') : tr('Empty')}
                </div>
                <div>
                  {tr('Incoming Drishti')}:{' '}
                  {incomingAspects.length > 0 ? incomingAspects.join(', ') : tr('None')}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
