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
        .map((g) => `${g.planet} (from B${g.house})`)
    : [];

  const houseOccupants = houseNum
    ? snapshot.grahas.filter((g) => g.house === houseNum).map((g) => g.planet)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1f1b16]/25">
      <div className="flex h-full w-full max-w-md flex-col border-l bg-parchment-card shadow-lg">
        <div className="flex h-14 items-center justify-between border-b px-5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
            <h3 className="text-sm font-medium text-parchment-ink">
              Shastra Pramana (Rule Inspector)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Rule Inspector"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-parchment-secondary transition-colors ease-craft hover:bg-parchment-raised"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {target.type === 'citation' && (
            <div className="rounded-xl border bg-parchment-raised/70 p-4">
              <div className="text-xs font-medium text-parchment-accent">
                {target.citation.classicalSource}
              </div>
              <div className="mt-1 font-medium text-parchment-ink">
                {target.citation.label}
              </div>
              <div className="mt-3 space-y-1 font-mono text-xs text-parchment-secondary tabular-nums">
                <div>JSON Source: {target.citation.jsonPath}</div>
                <div>Math Basis: {target.citation.mathSummary}</div>
              </div>
            </div>
          )}

          {yoga && (
            <div className="rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-parchment-muted">Yoga / Dosha Evaluation</span>
                <span className="font-mono text-[11px] text-parchment-accent">
                  {yoga.isPresent ? `Strength ${yoga.strengthScore}` : 'Neutralized'}
                </span>
              </div>
              <div className="mt-1 font-medium text-parchment-ink">
                {yoga.name} ({yoga.sanskritName})
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-parchment-muted">
                {yoga.classicalSource}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-parchment-secondary">
                {yoga.description}
              </p>
              {yoga.cancellationNotes && yoga.cancellationNotes.length > 0 && (
                <div className="mt-2.5 rounded-lg bg-parchment-raised p-2.5 text-xs text-parchment-ink">
                  Cancellation Notes: {yoga.cancellationNotes.join('; ')}
                </div>
              )}
            </div>
          )}

          {graha && (
            <div className="space-y-4">
              <div className="rounded-xl border p-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-serif text-xl text-parchment-ink">{graha.planet}</span>
                  <span className="rounded bg-parchment-raised px-2 py-0.5 font-mono text-xs text-parchment-ink">
                    {graha.dignity}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-y-2 font-mono text-xs tabular-nums">
                  <span className="text-parchment-muted">Sidereal Longitude</span>
                  <span className="text-right text-parchment-ink">{graha.longitude.toFixed(4)}°</span>
                  <span className="text-parchment-muted">Rashi & Degree</span>
                  <span className="text-right text-parchment-ink">
                    {RASHIS[graha.rashiIndex - 1]?.sanskritName ?? graha.rashi}{' '}
                    {graha.degreeInRashi.toFixed(2)}°
                  </span>
                  <span className="text-parchment-muted">Nakshatra / Pada</span>
                  <span className="text-right text-parchment-ink">
                    {graha.nakshatra} P{graha.pada} ({graha.nakshatraLord})
                  </span>
                  <span className="text-parchment-muted">D1 / Bhava Chalita</span>
                  <span className="text-right text-parchment-ink">
                    Bhava {graha.house} / Chalit B{graha.bhavaChalitHouse}
                  </span>
                  <span className="text-parchment-muted">Drishti (Casts On)</span>
                  <span className="text-right text-parchment-ink">
                    Bhavas {graha.aspectsCast.join(', ')}
                  </span>
                  <span className="text-parchment-muted">Motion Speed</span>
                  <span className="text-right text-parchment-ink">
                    {graha.speed.toFixed(4)}°/d {graha.isRetrograde ? '[Vakri]' : ''}
                  </span>
                  {(graha.isCombust || graha.isVargottama || graha.isPlanetWar) && (
                    <>
                      <span className="text-parchment-muted">Special States</span>
                      <span className="text-right text-parchment-accent">
                        {[
                          graha.isCombust ? 'Astangata (Combust)' : null,
                          graha.isVargottama ? 'Vargottama' : null,
                          graha.isPlanetWar
                            ? `Graha Yuddha (${graha.planetWarResult} vs ${graha.planetWarOpponent})`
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
                    Lagna Karakattwa ({RASHIS[snapshot.lagna.rashiIndex - 1]?.sanskritName ?? snapshot.lagna.rashi} Lagna)
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-medium text-parchment-ink">{funcRole.functionalRole}</span>
                    <span className="font-mono text-xs text-parchment-secondary">
                      Adhipati of Bhavas {funcRole.lordOfHouses.join(', ')}
                    </span>
                  </div>
                </div>
              )}

              {maitriRow && (
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-parchment-muted">
                    Panchadha Maitri (5-Fold Composite Relationship)
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-xs">
                    {SEVEN_PLANETS.filter((p) => p !== graha.planet).map((other) => (
                      <div key={other} className="flex items-center justify-between">
                        <span className="text-parchment-secondary">{other}</span>
                        <span className="text-parchment-ink">{maitriRow[other]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {shadbala && (
                <div className="rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-parchment-muted">Shadbala (6-Fold Strength)</span>
                    <span
                      className={`font-mono text-xs font-medium tabular-nums ${
                        shadbala.isAdequate ? 'text-[#15803d]' : 'text-[#b91c1c]'
                      }`}
                    >
                      {shadbala.totalRupas} / {shadbala.requiredRupas} Rupas
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-y-1.5 font-mono text-xs tabular-nums">
                    <span className="text-parchment-muted">Sthana Bala</span>
                    <span className="text-right">{shadbala.components.sthanaBala}</span>
                    <span className="text-parchment-muted">Dig Bala</span>
                    <span className="text-right">{shadbala.components.digBala}</span>
                    <span className="text-parchment-muted">Kala Bala</span>
                    <span className="text-right">{shadbala.components.kalaBala}</span>
                    <span className="text-parchment-muted">Cheshta Bala</span>
                    <span className="text-right">{shadbala.components.cheshtaBala}</span>
                    <span className="text-parchment-muted">Naisargika Bala</span>
                    <span className="text-right">{shadbala.components.naisargikaBala}</span>
                    <span className="text-parchment-muted">Drik Bala</span>
                    <span className="text-right">{shadbala.components.drikBala}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {bhavaDef && rashiDef && (
            <div className="rounded-xl border p-4">
              <div className="text-xs text-parchment-muted">
                Bhava {bhavaDef.house} ({bhavaDef.sanskritName}) · {rashiDef.sanskritName} (
                {rashiDef.englishName})
              </div>
              <p className="mt-1.5 text-sm text-parchment-ink">{bhavaDef.keyLifeDomains}</p>
              <div className="mt-2.5 space-y-1 font-mono text-xs text-parchment-secondary">
                <div>
                  Adhipati: {rashiDef.ruler} · {rashiDef.element} ·{' '}
                  {bhavaDef.structuralGroupings.join(', ')}
                </div>
                <div>
                  Occupants: {houseOccupants.length > 0 ? houseOccupants.join(', ') : 'Empty'}
                </div>
                <div>
                  Incoming Drishti:{' '}
                  {incomingAspects.length > 0 ? incomingAspects.join(', ') : 'None'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
