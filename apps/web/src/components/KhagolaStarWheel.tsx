'use client';

import React, { useMemo, useState } from 'react';
import {
  NAKSHATRAS,
  NAKSHATRA_SPAN_DEG,
  type ChartSnapshot,
  type GrahaPosition,
} from '@jyotisham/contracts';
import { useLanguage } from '../i18n';
import { chartLabels } from './chartLabels';
import {
  NAKSHATRA_STARS,
  RASHI_TRADITIONS,
  TATTVA_STYLE,
  renderRashiPaths,
} from './VedicSymbols';

interface KhagolaStarWheelProps {
  /** Optional birth chart snapshot; when omitted, renders the interactive Sidereal Zodiac Space Explorer */
  snapshot?: ChartSnapshot;
  /** Controlled active Rashi (1..12) for the explorer view */
  activeRashi?: number | null;
  hoveredRashi?: number | null;
  onHoverRashi?: (rashiIndex: number | null) => void;
  onSelectRashi?: (rashiIndex: number) => void;
  activeNakshatra?: number | null;
  onSelectNakshatra?: (rashiIndex: number, nakshatraIndex: number) => void;
  /** Controlled selected planet in natal mode */
  selectedPlanet?: string | null;
  hoveredPlanet?: string | null;
  onHoverPlanet?: (planet: string | null) => void;
  onSelectPlanet?: (planet: string) => void;
  onSelectHouse?: (houseNumber: number, rashiIndex: number) => void;
  compact?: boolean;
}

const CX = 280;
const CY = 280;

const PLANET_SKY_COLORS: Record<string, string> = {
  Sun: '#f59e0b',
  Moon: '#f3efe6',
  Mars: '#ef4444',
  Mercury: '#34d399',
  Jupiter: '#fbbf24',
  Venus: '#e7e5e4',
  Saturn: '#93c5fd',
  Rahu: '#a8a29e',
  Ketu: '#d97706',
};

/** Converts sidereal ecliptic longitude (0°..360°) clockwise from top (12 o'clock) into SVG X/Y */
function polar(deg: number, radius: number): { x: number; y: number } {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: Number((CX + radius * Math.cos(rad)).toFixed(2)),
    y: Number((CY + radius * Math.sin(rad)).toFixed(2)),
  };
}

function sectorPath(
  startDeg: number,
  endDeg: number,
  rInner: number,
  rOuter: number,
): string {
  const p1 = polar(startDeg, rOuter);
  const p2 = polar(endDeg, rOuter);
  const p3 = polar(endDeg, rInner);
  const p4 = polar(startDeg, rInner);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

/** Circular angular distance (0..180) */
function angleDiff(a: number, b: number): number {
  const d = Math.abs((a - b + 540) % 360) - 180;
  return Math.abs(d);
}

// Each of the 27 equal arcs spans 13 degrees and 20 arcminutes.
function starBoundary(index: number): string {
  const minutes = index * 800;
  return `${Math.floor(minutes / 60)}°${minutes % 60 ? (minutes % 60) + '′' : ''}`;
}

function centeredStarPattern(star: (typeof NAKSHATRA_STARS)[number]) {
  const xs = star.stars.map(([x]) => x);
  const ys = star.stars.map(([, y]) => y);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = (Math.min(...ys) + Math.max(...ys)) / 2;
  return `translate(${CX - x * 180} ${CY - 28 - y * 125})`;
}

/** Deterministic background fixed stars inside sky field (hydration-safe) */
const BACKGROUND_STARS = Array.from({ length: 78 }, (_, idx) => {
  const angle = ((idx * 137.508) % 360);
  const dist = 28 + ((idx * 53) % 218);
  const pt = polar(angle, dist);
  const r = idx % 7 === 0 ? 1.3 : idx % 3 === 0 ? 0.95 : 0.65;
  const opacity = idx % 5 === 0 ? 0.48 : 0.22 + (idx % 4) * 0.06;
  return { x: pt.x, y: pt.y, r, opacity };
});

export function KhagolaStarWheel({
  snapshot,
  activeRashi,
  hoveredRashi: externalHoveredRashi,
  onHoverRashi,
  onSelectRashi,
  activeNakshatra,
  onSelectNakshatra,
  selectedPlanet,
  hoveredPlanet: externalHoveredPlanet,
  onHoverPlanet,
  onSelectPlanet,
  onSelectHouse,
  compact = false,
}: KhagolaStarWheelProps) {
  const { language, t: tr, tPlanet, tPlanetShort, tRashi, tHouseShort, tNakshatra } = useLanguage();
  const [internalHoveredRashi, setInternalHoveredRashi] = useState<number | null>(null);
  const [hoveredNakshatra, setHoveredNakshatra] = useState<number | null>(null);
  const [internalHoveredPlanet, setInternalHoveredPlanet] = useState<string | null>(null);

  const effectiveHoveredRashi = externalHoveredRashi === undefined ? internalHoveredRashi : externalHoveredRashi;
  const setHoveredRashi = (rashi: number | null) => {
    setInternalHoveredRashi(rashi);
    onHoverRashi?.(rashi);
  };

  const effectiveHoveredPlanet = externalHoveredPlanet ?? internalHoveredPlanet;
  const setHoveredPlanet = (planet: string | null) => {
    setInternalHoveredPlanet(planet);
    onHoverPlanet?.(planet);
  };

  const focusedRashi = effectiveHoveredRashi ?? activeRashi ?? (snapshot ? snapshot.lagna.rashiIndex : 1);
  const focusedPlanet = effectiveHoveredPlanet ?? selectedPlanet ?? null;

  const activeGraha = useMemo<GrahaPosition | undefined>(
    () => (snapshot && focusedPlanet ? snapshot.grahas.find((g) => g.planet === focusedPlanet) : undefined),
    [snapshot, focusedPlanet],
  );

  /** Stagger nearby planets radially & slightly angularly so tight conjunctions never collide */
  const plottedGrahas = useMemo(() => {
    if (!snapshot) return [];
    const sorted = [...snapshot.grahas].sort((a, b) => a.longitude - b.longitude);
    const placements: Array<{
      graha: GrahaPosition;
      displayDeg: number;
      orbitR: number;
      pt: { x: number; y: number };
      trueAnchor: { x: number; y: number };
    }> = [];

    for (let i = 0; i < sorted.length; i++) {
      const g = sorted[i];
      let tier = 0;
      for (const prev of placements) {
        if (angleDiff(g.longitude, prev.graha.longitude) < 11) {
          tier = Math.max(tier, prev.orbitR === 124 ? 1 : prev.orbitR === 98 ? 2 : 1);
        }
      }
      const orbitR = tier === 0 ? 124 : tier === 1 ? 98 : 74;
      const degNudge = tier === 1 ? 4.5 : tier === 2 ? -4.5 : 0;
      const displayDeg = (g.longitude + degNudge + 360) % 360;
      placements.push({
        graha: g,
        displayDeg,
        orbitR,
        pt: polar(displayDeg, orbitR),
        trueAnchor: polar(g.longitude, 152),
      });
    }
    return placements;
  }, [snapshot]);

  const lagnaDeg = snapshot?.lagna.degree ?? 0;
  const lagnaPt = snapshot ? polar(lagnaDeg, 154) : null;
  const dscPt = snapshot ? polar((lagnaDeg + 180) % 360, 154) : null;

  const rahuPlacement = plottedGrahas.find((p) => p.graha.planet === 'Rahu');
  const ketuPlacement = plottedGrahas.find((p) => p.graha.planet === 'Ketu');
  const sunPlacement = plottedGrahas.find((p) => p.graha.planet === 'Sun');

  const selectedStar = hoveredNakshatra ?? (focusedRashi === activeRashi ? activeNakshatra : null);
  const focusedNakshatraSpec = selectedStar ? NAKSHATRA_STARS[selectedStar - 1] : undefined;
  const focusedNakshatraDef = hoveredNakshatra
    ? NAKSHATRAS[hoveredNakshatra - 1]
    : undefined;

  const activeAspectRashis = useMemo(() => {
    if (!snapshot || !activeGraha) return new Set<number>();
    const set = new Set<number>();
    for (const targetHouse of activeGraha.aspectsCast) {
      const rIdx = ((snapshot.lagna.rashiIndex - 1 + (targetHouse - 1)) % 12) + 1;
      set.add(rIdx);
    }
    return set;
  }, [snapshot, activeGraha]);

  return (
    <div className="flex flex-col items-center">
      <div className={`relative w-full ${!snapshot ? '' : compact ? 'max-w-[440px]' : 'max-w-[500px]'}`}>
        <svg
          viewBox="0 0 560 560"
          className={`h-auto w-full select-none ${snapshot ? 'rounded-2xl border border-[#1f1b16]/20 bg-[#181715]' : ''}`}
          role="img"
          aria-label={
            snapshot
              ? tr('Natal Sidereal Sky Wheel showing 12 Rashis, 27 Nakshatra star constellations, and planetary alignment in space')
              : tr('Interactive Khagola Star Wheel showing how 27 Nakshatra star constellations align across the 12 Hindu Rashis in space')
          }
        >
          <defs>
            {!snapshot && <radialGradient id="zodiac-sky" r="50%">
              <stop stopColor="#313352" />
              <stop offset=".48" stopColor="#121b35" />
              <stop offset="1" stopColor="#090e20" />
            </radialGradient>}
            <radialGradient id="khagola-space-bg" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#24211c" />
              <stop offset="70%" stopColor="#191714" />
              <stop offset="100%" stopColor="#12100e" />
            </radialGradient>
            <marker
              id="drishti-sky-arrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>
          </defs>

          {/* Deep Obsidian Observatory Sky Field */}
          {snapshot ? <rect x="0" y="0" width="560" height="560" rx="14" fill="url(#khagola-space-bg)" /> : (
            <g fill="none" stroke="#eccb89">
              <circle cx={CX} cy={CY} r="272" fill="url(#zodiac-sky)" strokeOpacity=".45" />
              <circle cx={CX} cy={CY} r="268" strokeOpacity=".65" strokeDasharray="1 4" />
              <circle cx={CX} cy={CY} r="149" strokeOpacity=".55" />
              <circle cx={CX} cy={CY} r="143" strokeOpacity=".46" strokeDasharray="1 4" />
            </g>
          )}

          {/* Ambient Fixed Space Stars */}
          <g aria-hidden="true">
            {BACKGROUND_STARS.map((s, idx) => (
              <circle
                key={idx}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="#f7f4ee"
                fillOpacity={s.opacity}
              />
            ))}
          </g>

          {/* Subtle Brass Concentric Observatory Rings */}
          <circle cx={CX} cy={CY} r="264" fill="none" stroke="#efe9df" strokeOpacity="0.16" strokeWidth="1" />
          <circle cx={CX} cy={CY} r="206" fill="none" stroke="#efe9df" strokeOpacity="0.18" strokeWidth="1" />
          <circle cx={CX} cy={CY} r="154" fill="none" stroke="#efe9df" strokeOpacity="0.14" strokeWidth="1" />
          {snapshot && <circle cx={CX} cy={CY} r="62" fill="none" stroke="#efe9df" strokeOpacity="0.12" strokeWidth="0.75" strokeDasharray="2 3" />}

          {/* Degree Tick Marks (every 5°) */}
          <g aria-hidden="true">
            {Array.from({ length: 72 }, (_, i) => {
              const deg = i * 5;
              const isMajor = deg % 30 === 0;
              const p1 = polar(deg, 264);
              const p2 = polar(deg, isMajor ? 255 : 260);
              return (
                <line
                  key={deg}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#efe9df"
                  strokeOpacity={isMajor ? 0.45 : 0.16}
                  strokeWidth={isMajor ? 1.1 : 0.7}
                />
              );
            })}
          </g>

          {/* 12 Rashi Outer Ring (Tradition Emblems + Devanagari + Tattva Accent) */}
          {RASHI_TRADITIONS.map((rashi) => {
            const startDeg = (rashi.index - 1) * 30;
            const midDeg = startDeg + 15;
            const endDeg = startDeg + 30;
            const houseNum = snapshot
              ? ((rashi.index - snapshot.lagna.rashiIndex + 12) % 12) + 1
              : null;
            const isLagnaRashi = snapshot ? rashi.index === snapshot.lagna.rashiIndex : false;
            const isMoonRashi = snapshot
              ? snapshot.grahas.find((g) => g.planet === 'Moon')?.rashiIndex === rashi.index
              : false;
            const isFocused = focusedRashi === rashi.index;
            const isAspected = activeAspectRashis.has(rashi.index);
            const tattvaColor = TATTVA_STYLE[rashi.tattva].hex;

            const iconPos = polar(midDeg, snapshot ? 238 : 234);
            const textPos = polar(midDeg, 217);
            const tattvaArc = sectorPath(startDeg + 1, endDeg - 1, 261, 264);

            return (
              <g
                key={rashi.index}
                className="cursor-pointer"
                onPointerEnter={e => { if (snapshot || e.pointerType !== 'touch') setHoveredRashi(rashi.index); }}
                onPointerLeave={() => setHoveredRashi(null)}
                onClick={() => {
                  onSelectRashi?.(rashi.index);
                  if (snapshot && houseNum) {
                    onSelectHouse?.(houseNum, rashi.index);
                  }
                }}
              >
                <path
                  d={sectorPath(startDeg, endDeg, 206, 264)}
                  fill={isAspected ? '#ea580c' : isFocused || isLagnaRashi ? '#d97706' : '#181715'}
                  fillOpacity={isAspected ? 0.2 : isFocused ? 0.16 : isLagnaRashi ? 0.12 : 0.01}
                  stroke="#efe9df"
                  strokeOpacity={isFocused || isAspected ? 0.42 : 0.14}
                  strokeWidth={isFocused || isAspected ? 1.1 : 0.75}
                  className="transition-[fill-opacity,stroke-opacity,fill] duration-200 ease-craft"
                />

                {/* Tattva rim arc */}
                <path d={tattvaArc} fill={snapshot ? tattvaColor : '#f7ce89'} fillOpacity={isFocused ? 0.95 : snapshot ? 0.65 : 0.23} className="pointer-events-none" />

                {/* Bespoke Hindu Rashi Emblem */}
                <g
                  transform={snapshot ? `translate(${iconPos.x - 10}, ${iconPos.y - 10}) scale(0.84)` : `translate(${iconPos.x - 22}, ${iconPos.y - 22}) scale(1.8333)`}
                  fill={isFocused || isLagnaRashi || isAspected ? '#fbbf24' : '#f7f4ee'}
                  fillOpacity={isFocused || isLagnaRashi || isAspected ? 0.98 : 0.88}
                  className="pointer-events-none"
                >
                  {renderRashiPaths(rashi.index)}
                </g>

                {/* Short identifier / house label */}
                {snapshot && <text
                  x={textPos.x}
                  y={textPos.y + 3}
                  textAnchor="middle"
                  className="pointer-events-none font-mono text-[8.5px]"
                  fill={isLagnaRashi ? '#fbbf24' : isMoonRashi ? '#5eead4' : '#d6cfc2'}
                  fillOpacity={isFocused || isLagnaRashi ? 0.95 : 0.72}
                >
                  {snapshot && houseNum !== null ? `${tHouseShort(houseNum)}·${tRashi(rashi.index).short}` : tRashi(rashi.index).short}
                </text>}
              </g>
            );
          })}

          {/* 27 Nakshatra Star Constellation Ring */}
          {NAKSHATRA_STARS.map((nak) => {
            const startDeg = (nak.index - 1) * NAKSHATRA_SPAN_DEG;
            const endDeg = startDeg + NAKSHATRA_SPAN_DEG;
            // A star group can span two signs. Keep the chosen sign when it
            // shares any of the group's four quarters, even a single one.
            const inSign = (id: number) => (nak.index - 1) * 4 < id * 9 && nak.index * 4 > (id - 1) * 9;
            const nakRashi = !snapshot && activeRashi && inSign(activeRashi) ? activeRashi
              : Math.min(12, Math.floor((startDeg + NAKSHATRA_SPAN_DEG / 2) / 30) + 1);
            const isNakHovered = selectedStar === nak.index;
            const isParentFocused = snapshot ? focusedRashi === nakRashi : inSign(focusedRashi);
            const isMoonNak = snapshot?.panchanga.nakshatra.index === nak.index;
            const isHighlighted = isNakHovered || isParentFocused || isMoonNak;

            const plottedNodes = nak.stars.map(([u, v, mag]) => {
              const deg = startDeg + u * NAKSHATRA_SPAN_DEG;
              const rad = 180 + v * 19;
              return { ...polar(deg, rad), mag };
            });

            return (
              <g
                key={nak.index}
                className="cursor-pointer"
                onPointerEnter={e => {
                  if (!snapshot && e.pointerType === 'touch') return;
                  setHoveredNakshatra(nak.index);
                  setHoveredRashi(nakRashi);
                }}
                onPointerLeave={() => {
                  setHoveredNakshatra(null);
                  setHoveredRashi(null);
                }}
                onClick={() => onSelectNakshatra?.(nakRashi, nak.index)}
              >
                <path
                  d={sectorPath(startDeg, endDeg, 154, 206)}
                  fill={isMoonNak ? '#0f766e' : isHighlighted ? '#d97706' : 'transparent'}
                  fillOpacity={isMoonNak ? 0.2 : isNakHovered ? 0.16 : isParentFocused ? 0.08 : 0}
                  stroke="#efe9df"
                  strokeOpacity={isHighlighted ? 0.24 : 0.08}
                  strokeWidth="0.6"
                  className="transition-[fill-opacity,stroke-opacity] duration-200 ease-craft"
                />

                {/* Constellation alignment stick-lines */}
                {nak.links.map(([aIdx, bIdx], lIdx) => {
                  const pA = plottedNodes[aIdx];
                  const pB = plottedNodes[bIdx];
                  if (!pA || !pB) return null;
                  return (
                    <line
                      key={lIdx}
                      x1={pA.x}
                      y1={pA.y}
                      x2={pB.x}
                      y2={pB.y}
                      stroke={isMoonNak ? '#5eead4' : isHighlighted ? '#fcd34d' : '#efe9df'}
                      strokeOpacity={isHighlighted ? 0.85 : 0.3}
                      strokeWidth={isHighlighted ? 1.15 : 0.7}
                      className="pointer-events-none"
                    />
                  );
                })}

                {/* Real Fixed Star Points */}
                {plottedNodes.map((pt, sIdx) => (
                  <g key={sIdx} className="pointer-events-none">
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHighlighted ? pt.mag * 1.15 : pt.mag * 0.85}
                      fill={isMoonNak ? '#99f6e4' : isHighlighted ? '#fde68a' : '#faf7f0'}
                      fillOpacity={isHighlighted ? 0.98 : 0.72}
                    />
                    {pt.mag >= 2.7 && (
                      <path
                        d={`M ${pt.x - 5} ${pt.y} L ${pt.x + 5} ${pt.y} M ${pt.x} ${pt.y - 5} L ${pt.x} ${pt.y + 5}`}
                        stroke={isMoonNak ? '#99f6e4' : '#fde68a'}
                        strokeOpacity={isHighlighted ? 0.85 : 0.45}
                        strokeWidth="0.7"
                      />
                    )}
                  </g>
                ))}
              </g>
            );
          })}

          {/* NATAL MODE: Horizon Axis, Nodal Chord, Combustion Bonds, Drishti Rays & Planets */}
          {snapshot ? (
            <g>
              {/* Lagna-Descendant Horizon Chord */}
              {lagnaPt && dscPt && (
                <g aria-label={tr('Ascendant Horizon Axis')}>
                  <line
                    x1={lagnaPt.x}
                    y1={lagnaPt.y}
                    x2={dscPt.x}
                    y2={dscPt.y}
                    stroke="#ea580c"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <circle cx={lagnaPt.x} cy={lagnaPt.y} r="4.5" fill="#ea580c" />
                  <text
                    x={polar(lagnaDeg, 138).x}
                    y={polar(lagnaDeg, 138).y + 3}
                    textAnchor="middle"
                    fill="#fb923c"
                    className="font-mono text-[8.5px] font-semibold"
                  >
                    {language === 'en' ? 'ASC' : tPlanetShort('Lagna')}
                  </text>
                </g>
              )}

              {/* Rahu-Ketu 180° Axis */}
              {rahuPlacement && ketuPlacement && (
                <line
                  x1={rahuPlacement.pt.x}
                  y1={rahuPlacement.pt.y}
                  x2={ketuPlacement.pt.x}
                  y2={ketuPlacement.pt.y}
                  stroke="#a8a29e"
                  strokeOpacity="0.32"
                  strokeWidth="0.9"
                  strokeDasharray="2 3"
                />
              )}

              {/* Sun Combustion Links */}
              {sunPlacement &&
                plottedGrahas
                  .filter((p) => p.graha.isCombust)
                  .map((combustP) => (
                    <line
                      key={`combust-${combustP.graha.planet}`}
                      x1={sunPlacement.pt.x}
                      y1={sunPlacement.pt.y}
                      x2={combustP.pt.x}
                      y2={combustP.pt.y}
                      stroke="#f59e0b"
                      strokeOpacity="0.6"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                  ))}

              {/* Active Planetary Drishti Rays Across Space */}
              {activeGraha &&
                (() => {
                  const originPlacement = plottedGrahas.find(
                    (p) => p.graha.planet === activeGraha.planet,
                  );
                  if (!originPlacement) return null;
                  return activeGraha.aspectsCast.map((targetHouse) => {
                    const targetRashiIdx =
                      ((snapshot.lagna.rashiIndex - 1 + (targetHouse - 1)) % 12) + 1;
                    const targetDeg = (targetRashiIdx - 1) * 30 + 15;
                    const dest = polar(targetDeg, 198);
                    return (
                      <line
                        key={`ray-${activeGraha.planet}-${targetHouse}`}
                        x1={originPlacement.pt.x}
                        y1={originPlacement.pt.y}
                        x2={dest.x}
                        y2={dest.y}
                        stroke="#f59e0b"
                        strokeOpacity="0.82"
                        strokeWidth="1.25"
                        strokeDasharray="4 3"
                        markerEnd="url(#drishti-sky-arrow)"
                      />
                    );
                  });
                })()}

              {/* Center Focal Readout in Sky Chamber */}
              <circle cx={CX} cy={CY} r="48" fill="#181715" fillOpacity="0.88" stroke="#efe9df" strokeOpacity="0.2" />
              <g
                transform={`translate(${CX - 13}, ${CY - 27}) scale(1.08)`}
                fill="#f59e0b"
              >
                {renderRashiPaths(snapshot.lagna.rashiIndex)}
              </g>
              <text
                x={CX}
                y={CY + 14}
                textAnchor="middle"
                fill="#f7f4ee"
                className="font-serif text-[12px]"
              >
                {tRashi(snapshot.lagna.rashiIndex).primary}
              </text>
              <text
                x={CX}
                y={CY + 28}
                textAnchor="middle"
                fill="#d6cfc2"
                className="font-mono text-[8.5px]"
              >
                {focusedNakshatraDef
                  ? tNakshatra(focusedNakshatraDef.name)
                  : activeGraha
                    ? `${tPlanet(activeGraha.planet)} · ${tHouseShort(activeGraha.house)}`
                    : tr('Janma Khagola')}
              </text>

              {/* Plot All 9 Navagrahas at Exact Sidereal Positions */}
              {plottedGrahas.map(({ graha, pt, trueAnchor }) => {
                const isSelected = focusedPlanet === graha.planet;
                const color = PLANET_SKY_COLORS[graha.planet] ?? '#f7f4ee';
                const code = tPlanetShort(graha.planet);

                return (
                  <g
                    key={graha.planet}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPlanet(graha.planet)}
                    onMouseLeave={() => setHoveredPlanet(null)}
                    onClick={() => onSelectPlanet?.(graha.planet)}
                  >
                    {/* Fine hairline connecting planet orb to exact degree on star ring */}
                    <line
                      x1={pt.x}
                      y1={pt.y}
                      x2={trueAnchor.x}
                      y2={trueAnchor.y}
                      stroke={color}
                      strokeOpacity={isSelected ? 0.7 : 0.28}
                      strokeWidth="0.75"
                      className="pointer-events-none"
                    />
                    <circle cx={trueAnchor.x} cy={trueAnchor.y} r="1.8" fill={color} className="pointer-events-none" />

                    {/* Highlight halo for Exalted / Vargottama / Selected */}
                    {(isSelected || graha.isVargottama || graha.dignity === 'Exalted') && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 14 : 12}
                        fill="none"
                        stroke={isSelected ? '#fbbf24' : color}
                        strokeOpacity={isSelected ? 0.9 : 0.45}
                        strokeWidth={isSelected ? 1.3 : 0.8}
                        strokeDasharray={graha.isVargottama && !isSelected ? '2 2' : undefined}
                        className="pointer-events-none"
                      />
                    )}

                    {/* Planet Node Badge */}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="10"
                      fill="#1c1917"
                      stroke={color}
                      strokeWidth={isSelected ? 1.8 : 1.25}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 3}
                      textAnchor="middle"
                      fill={color}
                      className="pointer-events-none font-mono text-[8.5px] font-medium"
                    >
                      {code}
                    </text>

                    {/* Retrograde [R] or Combust [C] micro badge */}
                    {(graha.isRetrograde || graha.isCombust) && (
                      <text
                        x={pt.x + 11}
                        y={pt.y - 7}
                        fill={graha.isCombust ? '#f59e0b' : '#cbd5e1'}
                        className="pointer-events-none font-mono text-[7.5px]"
                      >
                        {graha.isCombust ? chartLabels[language].combust : chartLabels[language].retrograde}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          ) : (
            <g className="pointer-events-none" textAnchor="middle">
              {Array.from({ length: 12 }, (_, i) => (
                <path key={i} transform={`rotate(${i * 30} 280 280)`}
                  d="M280 142l3 7-3 7-3-7Z" fill="#ffe2a5" fillOpacity=".7" />
              ))}
              {focusedNakshatraSpec ? (
                <g transform={centeredStarPattern(focusedNakshatraSpec)}>
                  {focusedNakshatraSpec.links.map(([a, b]) => {
                    const [x, y] = focusedNakshatraSpec.stars[a];
                    const [u, v] = focusedNakshatraSpec.stars[b];
                    return <line key={`${a}-${b}`} x1={x * 180} y1={y * 125} x2={u * 180}
                      y2={v * 125} stroke="#f7ce89" strokeOpacity=".75" strokeWidth="2" />;
                  })}
                  {focusedNakshatraSpec.stars.map(([x, y, mag], i) => (
                    <g key={i} transform={`translate(${x * 180} ${y * 125})`}>
                      <circle r={mag * 4.5} fill="#efb464" fillOpacity=".17" />
                      <circle r={mag * 1.9} fill="#fff0c9" />
                    </g>
                  ))}
                </g>
              ) : (
                <g transform="translate(224 195) scale(4.6667)">
                  {renderRashiPaths(focusedRashi)}
                </g>
              )}
              <text x={CX} y={CY + 63} fontSize={selectedStar ? 21 : 29}
                fill="#fff8e9" fontFamily="var(--serif)" fontWeight="600">
                {focusedNakshatraSpec ? tNakshatra(focusedNakshatraSpec.name) : tRashi(focusedRashi).primary}
              </text>
              <text x={CX} y={CY + 91} fontSize="20" fill="#f7ce89">
                {selectedStar
                  ? `${starBoundary(selectedStar - 1)} – ${starBoundary(selectedStar)}`
                  : `${(focusedRashi - 1) * 30}° – ${focusedRashi * 30}°`}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Concise Sky Alignment Status Footer */}
      {snapshot ? (
        <div className="mt-3 w-full space-y-1.5 font-mono text-[11px] text-parchment-secondary">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full bg-[#ea580c]" />
              <span>{tr('ASC Horizon')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-0.5 w-3 border-t border-dashed border-[#d97706]" />
              <span>{tr('Drishti Rays')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full border border-[#f59e0b]" />
              <span>{tr('[C] Astangata · [R] Vakri')}</span>
            </span>
          </div>
          <div className="flex h-6 items-center justify-center">
            {activeGraha ? (
              <span className="max-w-full truncate font-medium text-parchment-accent">
                {tPlanet(activeGraha.planet)} ({activeGraha.degreeInRashi.toFixed(1)}°{' '}
                {tRashi(activeGraha.rashiIndex).primary}) → {tr('Drishti')}{' '}
                {activeGraha.aspectsCast.map((h) => tHouseShort(h)).join(', ')}
              </span>
            ) : (
              <span className="max-w-full truncate text-parchment-muted">
                {tr('Hover any planet in Sky Wheel or card to inspect Drishti rays')}
              </span>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
