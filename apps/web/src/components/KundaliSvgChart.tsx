'use client';

import React, { useState } from 'react';
import { RASHIS, type ChartSnapshot, type GrahaPosition } from '@jyotisham/contracts';
import { KhagolaStarWheel } from './KhagolaStarWheel';
import { renderRashiPaths } from './VedicSymbols';
import { useLanguage, type AppLanguage } from '../i18n';
import { chartLabels } from './chartLabels';

export type KundaliChartTab = 'D1' | 'D9' | 'D10' | 'D24' | 'D7' | 'BHAVA';
export type KundaliStyle = 'SOUTH' | 'NORTH' | 'EAST' | 'SKY';

interface KundaliSvgChartProps {
  snapshot: ChartSnapshot;
  chartType: KundaliChartTab;
  styleMode: KundaliStyle;
  selectedPlanet?: string | null;
  hoveredPlanet?: string | null;
  onHoverPlanet?: (planet: string | null) => void;
  onSelectPlanet?: (planet: string) => void;
  onSelectHouse?: (houseNumber: number, rashiIndex: number) => void;
}

const CHART_TITLES: Record<KundaliChartTab, { title: string; subtitle: string }> = {
  D1: { title: 'Rashi Chakra (D1)', subtitle: 'Janma Lagna Kundali' },
  D9: { title: 'Navamsha (D9)', subtitle: 'Dharma & Kalatra' },
  D10: { title: 'Dashamsha (D10)', subtitle: 'Karma & Rajya' },
  D24: { title: 'Siddhamsa (D24)', subtitle: 'Vidya & Buddhi' },
  D7: { title: 'Saptamsha (D7)', subtitle: 'Santana & Srijana' },
  BHAVA: { title: 'Bhava Chalita', subtitle: 'Sripati Bhava Madhya' },
};

function formatPlanetNode(
  name: string,
  grahaMap: Map<string, GrahaPosition>,
  chartType: KundaliChartTab,
  tPlanetShort: (p: string) => string,
  language: AppLanguage,
): { label: string; isAccented: boolean } {
  if (name === 'Lagna') {
    return { label: tPlanetShort('Lagna'), isAccented: true };
  }
  const g = grahaMap.get(name);
  const code = tPlanetShort(name);
  if (!g) return { label: code, isAccented: false };

  const badges: string[] = [];
  const labels = chartLabels[language];
  if (g.isRetrograde && name !== 'Rahu' && name !== 'Ketu') badges.push(labels.retrograde);
  if (g.isCombust) badges.push(labels.combust);
  if (chartType === 'D1' || chartType === 'BHAVA') {
    if (g.dignity === 'Exalted') badges.push('↑');
    if (g.dignity === 'Debilitated') badges.push('↓');
  }
  if (g.isVargottama) badges.push(labels.vargottama);

  const suffix = badges.length > 0 ? `[${badges.join('')}]` : '';
  return {
    label: `${code}${suffix}`,
    isAccented: g.dignity === 'Exalted' || g.isVargottama,
  };
}

function getChartData(snapshot: ChartSnapshot, chartType: KundaliChartTab): {
  lagnaRashiIndex: number;
  byRashi: Record<number, string[]>;
  byHouse: Record<number, string[]>;
} {
  if (chartType === 'BHAVA') {
    const byRashi: Record<number, string[]> = {};
    for (let i = 1; i <= 12; i++) byRashi[i] = [];
    for (let h = 1; h <= 12; h++) {
      const rIdx = ((snapshot.lagna.rashiIndex - 1 + (h - 1)) % 12) + 1;
      byRashi[rIdx] = snapshot.bhavaChalit[h] ?? [];
    }
    return {
      lagnaRashiIndex: snapshot.lagna.rashiIndex,
      byRashi,
      byHouse: snapshot.bhavaChalit,
    };
  }

  const vargaMap = snapshot.vargas[chartType];
  let lagnaRashiIndex = snapshot.lagna.rashiIndex;
  for (let r = 1; r <= 12; r++) {
    if (vargaMap[r]?.includes('Lagna')) {
      lagnaRashiIndex = r;
      break;
    }
  }

  const byHouse: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) {
    const rIdx = ((lagnaRashiIndex - 1 + (h - 1)) % 12) + 1;
    byHouse[h] = vargaMap[rIdx] ?? [];
  }

  return { lagnaRashiIndex, byRashi: vargaMap, byHouse };
}

/** Curved quadratic Drishti arc pulling slightly toward chart center (200, 200) */
function curvedDrishtiPath(x1: number, y1: number, x2: number, y2: number): string {
  const mx = ((x1 + x2) / 2) * 0.74 + 200 * 0.26;
  const my = ((y1 + y2) / 2) * 0.74 + 200 * 0.26;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** South Indian grid cell coordinates (col 0..3, row 0..3) keyed by Rashi 1..12 */
const SOUTH_CELLS: Record<number, { col: number; row: number }> = {
  12: { col: 0, row: 0 },
  1: { col: 1, row: 0 },
  2: { col: 2, row: 0 },
  3: { col: 3, row: 0 },
  4: { col: 3, row: 1 },
  5: { col: 3, row: 2 },
  6: { col: 3, row: 3 },
  7: { col: 2, row: 3 },
  8: { col: 1, row: 3 },
  9: { col: 0, row: 3 },
  10: { col: 0, row: 2 },
  11: { col: 0, row: 1 },
};

interface NorthHouseSpec {
  house: number;
  points: string;
  labelX: number;
  labelY: number;
  centerX: number;
  centerY: number;
}

const NORTH_HOUSES: NorthHouseSpec[] = [
  { house: 1, points: '200,0 300,100 200,200 100,100', labelX: 200, labelY: 174, centerX: 200, centerY: 96 },
  { house: 2, points: '0,0 200,0 100,100', labelX: 100, labelY: 78, centerX: 100, centerY: 36 },
  { house: 3, points: '0,0 100,100 0,200', labelX: 76, labelY: 104, centerX: 38, centerY: 100 },
  { house: 4, points: '0,200 100,100 200,200 100,300', labelX: 172, labelY: 204, centerX: 100, centerY: 198 },
  { house: 5, points: '0,200 100,300 0,400', labelX: 76, labelY: 304, centerX: 38, centerY: 300 },
  { house: 6, points: '0,400 100,300 200,400', labelX: 100, labelY: 326, centerX: 100, centerY: 364 },
  { house: 7, points: '200,200 300,300 200,400 100,300', labelX: 200, labelY: 232, centerX: 200, centerY: 304 },
  { house: 8, points: '200,400 300,300 400,400', labelX: 300, labelY: 326, centerX: 300, centerY: 364 },
  { house: 9, points: '400,200 400,400 300,300', labelX: 324, labelY: 304, centerX: 362, centerY: 300 },
  { house: 10, points: '200,200 300,100 400,200 300,300', labelX: 228, labelY: 204, centerX: 300, centerY: 198 },
  { house: 11, points: '400,0 400,200 300,100', labelX: 324, labelY: 104, centerX: 362, centerY: 100 },
  { house: 12, points: '200,0 400,0 300,100', labelX: 300, labelY: 78, centerX: 300, centerY: 36 },
];

interface EastRashiSpec {
  rashiIndex: number;
  points: string;
  labelX: number;
  labelY: number;
  centerX: number;
  centerY: number;
  iconX: number;
  iconY: number;
  iconScale: number;
}

/** East Indian (Bengali / Maithili / Odia) fixed-sign counter-clockwise 400x400 grid */
const EAST_RASHIS: EastRashiSpec[] = [
  { rashiIndex: 1, points: '133,0 267,0 267,133 133,133', labelX: 141, labelY: 16, centerX: 200, centerY: 64, iconX: 236, iconY: 102, iconScale: 0.95 },
  { rashiIndex: 2, points: '0,0 133,0 133,133', labelX: 84, labelY: 18, centerX: 90, centerY: 48, iconX: 108, iconY: 82, iconScale: 0.65 },
  { rashiIndex: 3, points: '0,0 133,133 0,133', labelX: 10, labelY: 123, centerX: 44, centerY: 94, iconX: 10, iconY: 50, iconScale: 0.65 },
  { rashiIndex: 4, points: '0,133 133,133 133,267 0,267', labelX: 8, labelY: 149, centerX: 66, centerY: 200, iconX: 102, iconY: 236, iconScale: 0.95 },
  { rashiIndex: 5, points: '0,267 133,267 0,400', labelX: 10, labelY: 284, centerX: 44, centerY: 312, iconX: 10, iconY: 344, iconScale: 0.65 },
  { rashiIndex: 6, points: '133,267 133,400 0,400', labelX: 84, labelY: 390, centerX: 90, centerY: 356, iconX: 108, iconY: 312, iconScale: 0.65 },
  { rashiIndex: 7, points: '133,267 267,267 267,400 133,400', labelX: 141, labelY: 283, centerX: 200, centerY: 332, iconX: 236, iconY: 370, iconScale: 0.95 },
  { rashiIndex: 8, points: '267,267 400,400 267,400', labelX: 274, labelY: 390, centerX: 310, centerY: 356, iconX: 276, iconY: 312, iconScale: 0.65 },
  { rashiIndex: 9, points: '267,267 400,267 400,400', labelX: 348, labelY: 284, centerX: 356, centerY: 312, iconX: 374, iconY: 344, iconScale: 0.65 },
  { rashiIndex: 10, points: '267,133 400,133 400,267 267,267', labelX: 275, labelY: 149, centerX: 334, centerY: 200, iconX: 370, iconY: 236, iconScale: 0.95 },
  { rashiIndex: 11, points: '400,0 400,133 267,133', labelX: 348, labelY: 123, centerX: 356, centerY: 94, iconX: 374, iconY: 42, iconScale: 0.65 },
  { rashiIndex: 12, points: '267,0 400,0 267,133', labelX: 274, labelY: 18, centerX: 310, centerY: 48, iconX: 276, iconY: 74, iconScale: 0.65 },
];

export function KundaliSvgChart({
  snapshot,
  chartType,
  styleMode,
  selectedPlanet,
  hoveredPlanet: externalHoveredPlanet,
  onHoverPlanet,
  onSelectPlanet,
  onSelectHouse,
}: KundaliSvgChartProps) {
  const { language, t: tr, tPlanet, tPlanetShort, tRashi, tHouseShort } = useLanguage();
  const [internalHoveredPlanet, setInternalHoveredPlanet] = useState<string | null>(null);
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);
  const [showSymbols, setShowSymbols] = useState(true);
  const [showDrishti, setShowDrishti] = useState(true);

  const effectiveHoveredPlanet = externalHoveredPlanet ?? internalHoveredPlanet;
  const setHoveredPlanet = (planet: string | null) => {
    setInternalHoveredPlanet(planet);
    onHoverPlanet?.(planet);
  };

  if (styleMode === 'SKY') {
    return (
      <div key={`SKY-${chartType}`} className="w-full animate-panel-swap">
        <KhagolaStarWheel
          snapshot={snapshot}
          selectedPlanet={selectedPlanet}
          hoveredPlanet={effectiveHoveredPlanet}
          onHoverPlanet={setHoveredPlanet}
          onSelectPlanet={onSelectPlanet}
          onSelectHouse={onSelectHouse}
          compact
        />
      </div>
    );
  }

  const grahaMap = new Map<string, GrahaPosition>(snapshot.grahas.map((g) => [g.planet, g]));
  const { lagnaRashiIndex, byRashi, byHouse } = getChartData(snapshot, chartType);
  const meta = CHART_TITLES[chartType];
  const lagnaRashiName = tRashi(lagnaRashiIndex).primary;

  const drishtiEnabled = showDrishti && (chartType === 'D1' || chartType === 'BHAVA');
  const activePlanetName = effectiveHoveredPlanet ?? selectedPlanet ?? null;
  const activeGraha =
    drishtiEnabled && activePlanetName && activePlanetName !== 'Lagna'
      ? grahaMap.get(activePlanetName)
      : undefined;
  const activeSourceHouse = activeGraha
    ? chartType === 'BHAVA'
      ? activeGraha.bhavaChalitHouse
      : activeGraha.house
    : null;
  const aspectedHouses = new Set<number>(activeGraha?.aspectsCast ?? []);

  const drishtiMarkerDef = (
    <defs>
      <marker
        id="kundali-drishti-arrow"
        viewBox="0 0 10 10"
        refX="7"
        refY="5"
        markerWidth="5"
        markerHeight="5"
        orient="auto-start-reverse"
      >
        <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#9a3412" />
      </marker>
    </defs>
  );

  const controlsFooter = (
    <div className="mt-3 flex h-7 w-full max-w-[440px] flex-nowrap items-center justify-between gap-2 text-[11px] text-parchment-muted">
      <div className="min-w-0 flex-1 truncate font-mono">
        {activeGraha ? (
          <span className="font-medium text-parchment-accent">
            {tr('Drishti')}: {tPlanet(activeGraha.planet)} ({tHouseShort(activeSourceHouse ?? activeGraha.house)}) →{' '}
            {activeGraha.aspectsCast.map((h) => tHouseShort(h)).join(', ')}
          </span>
        ) : (
          <span>
            {chartType === 'D1' || chartType === 'BHAVA'
              ? tr('Hover Graha for Drishti · Click for Pramana')
              : tr('Click Graha or house for Shastra Pramana')}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowSymbols((p) => !p)}
          className={`rounded border px-2 py-0.5 text-[11px] transition-colors ease-craft ${
            showSymbols
              ? 'border-parchment-accent/30 bg-parchment-accent/10 text-parchment-accent'
              : 'bg-parchment-page text-parchment-secondary'
          }`}
        >
          {tr('Rashi Symbols')}
        </button>
        {(chartType === 'D1' || chartType === 'BHAVA') && (
          <button
            type="button"
            onClick={() => setShowDrishti((p) => !p)}
            className={`rounded border px-2 py-0.5 text-[11px] transition-colors ease-craft ${
              showDrishti
                ? 'border-parchment-accent/30 bg-parchment-accent/10 text-parchment-accent'
                : 'bg-parchment-page text-parchment-secondary'
            }`}
          >
            {tr('Drishti Rays')}
          </button>
        )}
      </div>
    </div>
  );

  if (styleMode === 'SOUTH') {
    const cellSize = 100;
    const southCenter = (hNum: number) => {
      const rIdx = ((lagnaRashiIndex - 1 + (hNum - 1)) % 12) + 1;
      const cell = SOUTH_CELLS[rIdx];
      return { x: cell.col * 100 + 50, y: cell.row * 100 + 50 };
    };

    return (
      <div key={`SOUTH-${chartType}`} className="flex w-full flex-col items-center animate-panel-swap">
        <svg
          viewBox="0 0 400 400"
          className="w-full max-w-[440px] select-none"
          role="img"
          aria-label={`${tr(meta.title)} ${tr('South Indian')} ${tr('Kundali chart')}`}
        >
          {drishtiMarkerDef}
          <rect
            x="1"
            y="1"
            width="398"
            height="398"
            rx="10"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />

          {/* Center Info Chamber */}
          <rect
            x="100"
            y="100"
            width="200"
            height="200"
            fill="#f7f4ee"
            stroke="#1f1b16"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
          {showSymbols && (
            <g
              transform="translate(184, 114) scale(1.32)"
              fill="#9a3412"
              fillOpacity="0.82"
              className="pointer-events-none"
            >
              {renderRashiPaths(lagnaRashiIndex)}
            </g>
          )}
          <text
            x="200"
            y="174"
            textAnchor="middle"
            className="fill-[#1f1b16] font-serif text-[19px] font-medium"
          >
            {tr(meta.title)}
          </text>
          <text
            x="200"
            y="194"
            textAnchor="middle"
            className="fill-[#5e554a] font-sans text-[11px]"
          >
            {tr(meta.subtitle)}
          </text>
          <line x1="144" y1="208" x2="256" y2="208" stroke="#1f1b16" strokeOpacity="0.12" />
          <text
            x="200"
            y="228"
            textAnchor="middle"
            className="fill-[#9a3412] font-mono text-[11px] font-medium tabular-nums"
          >
            {lagnaRashiName} {tr('Lagna')} · {snapshot.lagna.degreeInRashi.toFixed(2)}°
          </text>
          <text
            x="200"
            y="247"
            textAnchor="middle"
            className="fill-[#6d655a] font-mono text-[10px] tabular-nums"
          >
            {tr(snapshot.config.ayanamsa)} {snapshot.ayanamsaValue.toFixed(2)}°
          </text>

          {RASHIS.map((rashi) => {
            const pos = SOUTH_CELLS[rashi.index];
            const x = pos.col * cellSize;
            const y = pos.row * cellSize;
            const houseNum = ((rashi.index - lagnaRashiIndex + 12) % 12) + 1;
            const occupants = byRashi[rashi.index] ?? [];
            const isLagnaCell = rashi.index === lagnaRashiIndex;
            const isHovered = hoveredHouse === houseNum;
            const isAspected = aspectedHouses.has(houseNum);
            const isAspectOrigin = activeSourceHouse === houseNum;

            return (
              <g
                key={rashi.index}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredHouse(houseNum)}
                onMouseLeave={() => setHoveredHouse(null)}
                onClick={() => onSelectHouse?.(houseNum, rashi.index)}
              >
                <rect
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  fill={isAspected || isAspectOrigin || isLagnaCell || isHovered ? '#9a3412' : '#fdfbf7'}
                  fillOpacity={
                    isAspectOrigin
                      ? 0.09
                      : isAspected
                        ? 0.07
                        : isLagnaCell
                          ? 0.05
                          : isHovered
                            ? 0.03
                            : 1
                  }
                  stroke={isAspected || isAspectOrigin ? '#9a3412' : '#1f1b16'}
                  strokeOpacity={isAspected || isAspectOrigin ? 0.55 : 0.18}
                  strokeWidth={isAspected || isAspectOrigin ? 1.3 : 1}
                  strokeDasharray={isAspected && !isAspectOrigin ? '3 2' : undefined}
                  className="transition-[fill-opacity,stroke-opacity,fill,stroke] duration-200 ease-craft"
                />

                {isLagnaCell && (
                  <line
                    x1={x}
                    y1={y + 13}
                    x2={x + 13}
                    y2={y}
                    stroke="#9a3412"
                    strokeWidth="1.5"
                  />
                )}

                {/* Hindu Rashi Emblem Watermark inside cell */}
                {showSymbols && (
                  <g
                    transform={`translate(${x + 62}, ${y + 62}) scale(1.28)`}
                    fill={isLagnaCell || isAspected || isHovered ? '#9a3412' : '#1f1b16'}
                    fillOpacity={isHovered || isAspected ? 0.24 : 0.11}
                    className="pointer-events-none"
                  >
                    {renderRashiPaths(rashi.index)}
                  </g>
                )}

                <text
                  x={x + (isLagnaCell ? 14 : 6)}
                  y={y + 15}
                  className="fill-[#6d655a] font-sans text-[8.5px] font-medium"
                >
                  {tRashi(rashi.index).primary}
                </text>
                <text
                  x={x + cellSize - 6}
                  y={y + 15}
                  textAnchor="end"
                  className={`font-mono text-[9px] tabular-nums ${
                    isLagnaCell || isAspected ? 'fill-[#9a3412] font-medium' : 'fill-[#6d655a]'
                  }`}
                >
                  {tHouseShort(houseNum)}
                </text>

                {occupants.map((name, idx) => {
                  const col = idx % 2;
                  const row = Math.floor(idx / 2);
                  const px = x + 7 + col * 44;
                  const py = y + 36 + row * 17;
                  const formatted = formatPlanetNode(name, grahaMap, chartType, tPlanetShort, language);
                  const isSelected = activePlanetName === name;
                  const sizeClass =
                    formatted.label.length >= 6 ? 'text-[9.5px]' : 'text-[10.5px]';

                  return (
                    <text
                      key={`${rashi.index}-${name}`}
                      x={px}
                      y={py}
                      onMouseEnter={() => name !== 'Lagna' && setHoveredPlanet(name)}
                      onMouseLeave={() => setHoveredPlanet(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (name !== 'Lagna') onSelectPlanet?.(name);
                      }}
                      className={`cursor-pointer font-mono tabular-nums ${sizeClass} ${
                        isSelected
                          ? 'fill-[#9a3412] font-semibold underline'
                          : formatted.isAccented
                            ? 'fill-[#9a3412] font-medium'
                            : 'fill-[#1f1b16]'
                      }`}
                    >
                      {formatted.label}
                    </text>
                  );
                })}
              </g>
            );
          })}

          {/* Drishti Sightlines Overlay */}
          {activeGraha && activeSourceHouse && (
            <g className="pointer-events-none">
              {activeGraha.aspectsCast.map((targetHouse) => {
                const start = southCenter(activeSourceHouse);
                const end = southCenter(targetHouse);
                return (
                  <path
                    key={`south-ray-${activeGraha.planet}-${targetHouse}`}
                    d={curvedDrishtiPath(start.x, start.y, end.x, end.y)}
                    fill="none"
                    stroke="#9a3412"
                    strokeOpacity="0.65"
                    strokeWidth="1.4"
                    strokeDasharray="4 3"
                    markerEnd="url(#kundali-drishti-arrow)"
                  />
                );
              })}
            </g>
          )}
        </svg>
        {controlsFooter}
      </div>
    );
  }

  if (styleMode === 'EAST') {
    const eastCenter = (hNum: number) => {
      const rIdx = ((lagnaRashiIndex - 1 + (hNum - 1)) % 12) + 1;
      const spec = EAST_RASHIS[rIdx - 1];
      return { x: spec.centerX, y: spec.centerY };
    };

    return (
      <div key={`EAST-${chartType}`} className="flex w-full flex-col items-center animate-panel-swap">
        <svg
          viewBox="0 0 400 400"
          className="w-full max-w-[440px] select-none"
          role="img"
          aria-label={`${tr(meta.title)} ${tr('East Indian')} ${tr('Kundali chart')}`}
        >
          {drishtiMarkerDef}
          <rect
            x="1"
            y="1"
            width="398"
            height="398"
            rx="10"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />

          {/* Center Info Chamber */}
          <rect
            x="133"
            y="133"
            width="134"
            height="134"
            fill="#f7f4ee"
            stroke="#1f1b16"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
          {showSymbols && (
            <g
              transform="translate(188, 142) scale(1.0)"
              fill="#9a3412"
              fillOpacity="0.8"
              className="pointer-events-none"
            >
              {renderRashiPaths(lagnaRashiIndex)}
            </g>
          )}
          <text
            x="200"
            y="188"
            textAnchor="middle"
            className="fill-[#1f1b16] font-serif text-[14px] font-medium"
          >
            {tr(meta.title)}
          </text>
          <text
            x="200"
            y="207"
            textAnchor="middle"
            className="fill-[#9a3412] font-mono text-[10px] font-medium tabular-nums"
          >
            {lagnaRashiName} {snapshot.lagna.degreeInRashi.toFixed(1)}°
          </text>
          <text
            x="200"
            y="224"
            textAnchor="middle"
            className="fill-[#6d655a] font-mono text-[9px] tabular-nums"
          >
            {tr(snapshot.config.ayanamsa)}
          </text>

          {EAST_RASHIS.map((spec) => {
            const rashi = RASHIS[spec.rashiIndex - 1];
            const houseNum = ((spec.rashiIndex - lagnaRashiIndex + 12) % 12) + 1;
            const occupants = (byRashi[spec.rashiIndex] ?? []).filter((n) => n !== 'Lagna');
            const isLagnaCell = spec.rashiIndex === lagnaRashiIndex;
            const isHovered = hoveredHouse === houseNum;
            const isAspected = aspectedHouses.has(houseNum);
            const isAspectOrigin = activeSourceHouse === houseNum;

            return (
              <g
                key={spec.rashiIndex}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredHouse(houseNum)}
                onMouseLeave={() => setHoveredHouse(null)}
                onClick={() => onSelectHouse?.(houseNum, spec.rashiIndex)}
              >
                <polygon
                  points={spec.points}
                  fill={isAspected || isAspectOrigin || isLagnaCell || isHovered ? '#9a3412' : '#fdfbf7'}
                  fillOpacity={
                    isAspectOrigin
                      ? 0.09
                      : isAspected
                        ? 0.07
                        : isLagnaCell
                          ? 0.05
                          : isHovered
                            ? 0.03
                            : 1
                  }
                  stroke={isAspected || isAspectOrigin ? '#9a3412' : '#1f1b16'}
                  strokeOpacity={isAspected || isAspectOrigin ? 0.55 : 0.2}
                  strokeWidth={isAspected || isAspectOrigin ? 1.3 : 1.1}
                  strokeDasharray={isAspected && !isAspectOrigin ? '3 2' : undefined}
                  className="transition-[fill-opacity,stroke-opacity,fill,stroke] duration-200 ease-craft"
                />

                {showSymbols && (
                  <g
                    transform={`translate(${spec.iconX}, ${spec.iconY}) scale(${spec.iconScale})`}
                    fill={isLagnaCell || isAspected || isHovered ? '#9a3412' : '#1f1b16'}
                    fillOpacity={isHovered || isAspected ? 0.24 : 0.11}
                    className="pointer-events-none"
                  >
                    {renderRashiPaths(spec.rashiIndex)}
                  </g>
                )}

                <text
                  x={spec.labelX}
                  y={spec.labelY}
                  className={`font-mono text-[8.5px] tabular-nums ${
                    isLagnaCell || isAspected ? 'fill-[#9a3412] font-medium' : 'fill-[#6d655a]'
                  }`}
                >
                  {tRashi(spec.rashiIndex).short}·{tHouseShort(houseNum)}
                </text>
                {isLagnaCell && occupants.length === 0 && (
                  <text
                    x={spec.centerX}
                    y={spec.centerY}
                    textAnchor="middle"
                    className="fill-[#9a3412] font-mono text-[10.5px] font-medium"
                  >
                    {tPlanetShort('Lagna')}
                  </text>
                )}
                {occupants.map((name, idx) => {
                  const offsetY = (idx - (occupants.length - 1) / 2) * 13;
                  const formatted = formatPlanetNode(name, grahaMap, chartType, tPlanetShort, language);
                  const isSelected = activePlanetName === name;
                  return (
                    <text
                      key={`${spec.rashiIndex}-${name}`}
                      x={spec.centerX}
                      y={spec.centerY + offsetY + 4}
                      textAnchor="middle"
                      onMouseEnter={() => setHoveredPlanet(name)}
                      onMouseLeave={() => setHoveredPlanet(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPlanet?.(name);
                      }}
                      className={`cursor-pointer font-mono text-[10.5px] tabular-nums ${
                        isSelected
                          ? 'fill-[#9a3412] font-semibold underline'
                          : formatted.isAccented
                            ? 'fill-[#9a3412] font-medium'
                            : 'fill-[#1f1b16]'
                      }`}
                    >
                      {formatted.label}
                    </text>
                  );
                })}
              </g>
            );
          })}

          {activeGraha && activeSourceHouse && (
            <g className="pointer-events-none">
              {activeGraha.aspectsCast.map((targetHouse) => {
                const start = eastCenter(activeSourceHouse);
                const end = eastCenter(targetHouse);
                return (
                  <path
                    key={`east-ray-${activeGraha.planet}-${targetHouse}`}
                    d={curvedDrishtiPath(start.x, start.y, end.x, end.y)}
                    fill="none"
                    stroke="#9a3412"
                    strokeOpacity="0.65"
                    strokeWidth="1.4"
                    strokeDasharray="4 3"
                    markerEnd="url(#kundali-drishti-arrow)"
                  />
                );
              })}
            </g>
          )}
        </svg>
        {controlsFooter}
      </div>
    );
  }

  // NORTH INDIAN DIAMOND STYLE (Fixed Houses 1..12)
  return (
    <div key={`NORTH-${chartType}`} className="flex w-full flex-col items-center animate-panel-swap">
      <svg
        viewBox="0 0 400 400"
        className="w-full max-w-[440px] select-none"
        role="img"
        aria-label={`${tr(meta.title)} ${tr('North Indian')} ${tr('Kundali chart')}`}
      >
        {drishtiMarkerDef}
        <rect
          x="1"
          y="1"
          width="398"
          height="398"
          rx="10"
          fill="#fdfbf7"
          stroke="#1f1b16"
          strokeOpacity="0.24"
          strokeWidth="1.5"
        />

        {NORTH_HOUSES.map((spec) => {
          const rashiIndex = ((lagnaRashiIndex - 1 + (spec.house - 1)) % 12) + 1;
          const occupants = (byHouse[spec.house] ?? []).filter((n) => n !== 'Lagna');
          const isLagnaHouse = spec.house === 1;
          const isHovered = hoveredHouse === spec.house;
          const isAspected = aspectedHouses.has(spec.house);
          const isAspectOrigin = activeSourceHouse === spec.house;

          return (
            <g
              key={spec.house}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredHouse(spec.house)}
              onMouseLeave={() => setHoveredHouse(null)}
              onClick={() => onSelectHouse?.(spec.house, rashiIndex)}
            >
              <polygon
                points={spec.points}
                fill={isAspected || isAspectOrigin || isLagnaHouse || isHovered ? '#9a3412' : '#fdfbf7'}
                fillOpacity={
                  isAspectOrigin
                    ? 0.09
                    : isAspected
                      ? 0.07
                      : isLagnaHouse
                        ? 0.05
                        : isHovered
                          ? 0.03
                          : 1
                }
                stroke={isAspected || isAspectOrigin ? '#9a3412' : '#1f1b16'}
                strokeOpacity={isAspected || isAspectOrigin ? 0.55 : 0.22}
                strokeWidth={isAspected || isAspectOrigin ? 1.3 : 1.2}
                strokeDasharray={isAspected && !isAspectOrigin ? '3 2' : undefined}
                className="transition-[fill-opacity,stroke-opacity,fill,stroke] duration-200 ease-craft"
              />

              {/* Subtle Traditional Hindu Rashi Watermark inside house */}
              {showSymbols && (
                <g
                  transform={`translate(${spec.centerX - 10}, ${spec.centerY - 11}) scale(0.84)`}
                  fill={isLagnaHouse || isAspected || isHovered ? '#9a3412' : '#1f1b16'}
                  fillOpacity={isHovered || isAspected ? 0.24 : 0.11}
                  className="pointer-events-none"
                >
                  {renderRashiPaths(rashiIndex)}
                </g>
              )}

              <text
                x={spec.labelX}
                y={spec.labelY}
                textAnchor="middle"
                className={`font-mono text-[10px] tabular-nums ${
                  isLagnaHouse || isAspected ? 'fill-[#9a3412] font-semibold' : 'fill-[#6d655a]'
                }`}
              >
                {rashiIndex}
              </text>

              {isLagnaHouse && occupants.length === 0 && (
                <text
                  x={spec.centerX}
                  y={spec.centerY}
                  textAnchor="middle"
                  className="fill-[#9a3412] font-mono text-[11px] font-medium"
                >
                  {tPlanetShort('Lagna')} · {tRashi(lagnaRashiIndex).short}
                </text>
              )}

              {occupants.map((name, idx) => {
                const offsetY = (idx - (occupants.length - 1) / 2) * 14;
                const formatted = formatPlanetNode(name, grahaMap, chartType, tPlanetShort, language);
                const isSelected = activePlanetName === name;

                return (
                  <text
                    key={`${spec.house}-${name}`}
                    x={spec.centerX}
                    y={spec.centerY + offsetY + 3}
                    textAnchor="middle"
                    onMouseEnter={() => setHoveredPlanet(name)}
                    onMouseLeave={() => setHoveredPlanet(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPlanet?.(name);
                    }}
                    className={`cursor-pointer font-mono text-[11px] tabular-nums ${
                      isSelected
                        ? 'fill-[#9a3412] font-semibold underline'
                        : formatted.isAccented
                          ? 'fill-[#9a3412] font-medium'
                          : 'fill-[#1f1b16]'
                    }`}
                  >
                    {formatted.label}
                  </text>
                );
              })}
            </g>
          );
        })}

        {activeGraha && activeSourceHouse && (
          <g className="pointer-events-none">
            {activeGraha.aspectsCast.map((targetHouse) => {
              const startSpec = NORTH_HOUSES[activeSourceHouse - 1];
              const endSpec = NORTH_HOUSES[targetHouse - 1];
              if (!startSpec || !endSpec) return null;
              return (
                <path
                  key={`north-ray-${activeGraha.planet}-${targetHouse}`}
                  d={curvedDrishtiPath(startSpec.centerX, startSpec.centerY, endSpec.centerX, endSpec.centerY)}
                  fill="none"
                  stroke="#9a3412"
                  strokeOpacity="0.65"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                  markerEnd="url(#kundali-drishti-arrow)"
                />
              );
            })}
          </g>
        )}
      </svg>
      {controlsFooter}
    </div>
  );
}
