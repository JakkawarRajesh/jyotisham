'use client';

import React from 'react';
import { RASHIS, type ChartSnapshot, type GrahaPosition } from '@jyotisham/contracts';

export type KundaliChartTab = 'D1' | 'D9' | 'D10' | 'D24' | 'D7' | 'BHAVA';
export type KundaliStyle = 'SOUTH' | 'NORTH' | 'EAST';

interface KundaliSvgChartProps {
  snapshot: ChartSnapshot;
  chartType: KundaliChartTab;
  styleMode: KundaliStyle;
  selectedPlanet?: string | null;
  onSelectPlanet?: (planet: string) => void;
  onSelectHouse?: (houseNumber: number, rashiIndex: number) => void;
}

const PLANET_CODE: Record<string, string> = {
  Lagna: 'Asc',
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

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
): { label: string; isAccented: boolean } {
  if (name === 'Lagna') {
    return { label: 'Asc', isAccented: true };
  }
  const g = grahaMap.get(name);
  const code = PLANET_CODE[name] ?? name.slice(0, 2);
  if (!g) return { label: code, isAccented: false };

  const badges: string[] = [];
  if (g.isRetrograde && name !== 'Rahu' && name !== 'Ketu') badges.push('R');
  if (g.isCombust) badges.push('C');
  if (chartType === 'D1' || chartType === 'BHAVA') {
    if (g.dignity === 'Exalted') badges.push('↑');
    if (g.dignity === 'Debilitated') badges.push('↓');
  }
  if (g.isVargottama) badges.push('V');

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
}

/** East Indian (Bengali / Maithili / Odia) fixed-sign counter-clockwise 400x400 grid */
const EAST_RASHIS: EastRashiSpec[] = [
  { rashiIndex: 1, points: '133,0 267,0 267,133 133,133', labelX: 141, labelY: 16, centerX: 200, centerY: 68 },
  { rashiIndex: 2, points: '0,0 133,0 133,133', labelX: 90, labelY: 18, centerX: 94, centerY: 50 },
  { rashiIndex: 3, points: '0,0 133,133 0,133', labelX: 10, labelY: 123, centerX: 40, centerY: 94 },
  { rashiIndex: 4, points: '0,133 133,133 133,267 0,267', labelX: 8, labelY: 149, centerX: 66, centerY: 202 },
  { rashiIndex: 5, points: '0,267 133,267 0,400', labelX: 10, labelY: 284, centerX: 40, centerY: 314 },
  { rashiIndex: 6, points: '133,267 133,400 0,400', labelX: 92, labelY: 390, centerX: 94, centerY: 358 },
  { rashiIndex: 7, points: '133,267 267,267 267,400 133,400', labelX: 141, labelY: 283, centerX: 200, centerY: 336 },
  { rashiIndex: 8, points: '267,267 400,400 267,400', labelX: 274, labelY: 390, centerX: 304, centerY: 358 },
  { rashiIndex: 9, points: '267,267 400,267 400,400', labelX: 356, labelY: 284, centerX: 360, centerY: 314 },
  { rashiIndex: 10, points: '267,133 400,133 400,267 267,267', labelX: 275, labelY: 149, centerX: 334, centerY: 202 },
  { rashiIndex: 11, points: '400,0 400,133 267,133', labelX: 356, labelY: 123, centerX: 360, centerY: 94 },
  { rashiIndex: 12, points: '267,0 400,0 267,133', labelX: 274, labelY: 18, centerX: 304, centerY: 50 },
];

export function KundaliSvgChart({
  snapshot,
  chartType,
  styleMode,
  selectedPlanet,
  onSelectPlanet,
  onSelectHouse,
}: KundaliSvgChartProps) {
  const grahaMap = new Map(snapshot.grahas.map((g) => [g.planet, g]));
  const { lagnaRashiIndex, byRashi, byHouse } = getChartData(snapshot, chartType);
  const meta = CHART_TITLES[chartType];
  const lagnaRashiName = RASHIS[lagnaRashiIndex - 1]?.sanskritName ?? snapshot.lagna.rashi;

  if (styleMode === 'SOUTH') {
    const cellSize = 100;
    return (
      <svg
        viewBox="0 0 400 400"
        className="w-full max-w-[440px] select-none"
        role="img"
        aria-label={`${meta.title} South Indian Kundali chart`}
      >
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
        <text
          x="200"
          y="168"
          textAnchor="middle"
          className="fill-[#1f1b16] font-serif text-[19px] font-medium"
        >
          {meta.title}
        </text>
        <text
          x="200"
          y="189"
          textAnchor="middle"
          className="fill-[#5e554a] font-sans text-[11px]"
        >
          {meta.subtitle}
        </text>
        <line x1="144" y1="204" x2="256" y2="204" stroke="#1f1b16" strokeOpacity="0.12" />
        <text
          x="200"
          y="224"
          textAnchor="middle"
          className="fill-[#9a3412] font-mono text-[11px] font-medium tabular-nums"
        >
          {lagnaRashiName} Lagna · {snapshot.lagna.degreeInRashi.toFixed(2)}°
        </text>
        <text
          x="200"
          y="243"
          textAnchor="middle"
          className="fill-[#6d655a] font-mono text-[10px] tabular-nums"
        >
          {snapshot.config.ayanamsa} {snapshot.ayanamsaValue.toFixed(2)}°
        </text>

        {RASHIS.map((rashi) => {
          const pos = SOUTH_CELLS[rashi.index];
          const x = pos.col * cellSize;
          const y = pos.row * cellSize;
          const houseNum = ((rashi.index - lagnaRashiIndex + 12) % 12) + 1;
          const occupants = byRashi[rashi.index] ?? [];
          const isLagnaCell = rashi.index === lagnaRashiIndex;

          return (
            <g
              key={rashi.index}
              className="cursor-pointer"
              onClick={() => onSelectHouse?.(houseNum, rashi.index)}
            >
              <rect
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                fill={isLagnaCell ? '#9a3412' : '#fdfbf7'}
                fillOpacity={isLagnaCell ? 0.05 : 1}
                stroke="#1f1b16"
                strokeOpacity="0.18"
                strokeWidth="1"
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

              <text
                x={x + (isLagnaCell ? 14 : 6)}
                y={y + 15}
                className="fill-[#6d655a] font-sans text-[8.5px] font-medium"
              >
                {rashi.sanskritName}
              </text>
              <text
                x={x + cellSize - 6}
                y={y + 15}
                textAnchor="end"
                className={`font-mono text-[9px] tabular-nums ${
                  isLagnaCell ? 'fill-[#9a3412] font-medium' : 'fill-[#6d655a]'
                }`}
              >
                B{houseNum}
              </text>

              {occupants.map((name, idx) => {
                const col = idx % 2;
                const row = Math.floor(idx / 2);
                const px = x + 7 + col * 44;
                const py = y + 36 + row * 17;
                const formatted = formatPlanetNode(name, grahaMap, chartType);
                const isSelected = selectedPlanet === name;
                const sizeClass =
                  formatted.label.length >= 6 ? 'text-[9.5px]' : 'text-[10.5px]';

                return (
                  <text
                    key={`${rashi.index}-${name}`}
                    x={px}
                    y={py}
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
      </svg>
    );
  }

  if (styleMode === 'EAST') {
    return (
      <svg
        viewBox="0 0 400 400"
        className="w-full max-w-[440px] select-none"
        role="img"
        aria-label={`${meta.title} East Indian Kundali chart`}
      >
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
        <text
          x="200"
          y="188"
          textAnchor="middle"
          className="fill-[#1f1b16] font-serif text-[14px] font-medium"
        >
          {meta.title}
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
          {snapshot.config.ayanamsa}
        </text>

        {EAST_RASHIS.map((spec) => {
          const rashi = RASHIS[spec.rashiIndex - 1];
          const houseNum = ((spec.rashiIndex - lagnaRashiIndex + 12) % 12) + 1;
          const occupants = (byRashi[spec.rashiIndex] ?? []).filter((n) => n !== 'Lagna');
          const isLagnaCell = spec.rashiIndex === lagnaRashiIndex;

          return (
            <g
              key={spec.rashiIndex}
              className="cursor-pointer"
              onClick={() => onSelectHouse?.(houseNum, spec.rashiIndex)}
            >
              <polygon
                points={spec.points}
                fill={isLagnaCell ? '#9a3412' : '#fdfbf7'}
                fillOpacity={isLagnaCell ? 0.05 : 1}
                stroke="#1f1b16"
                strokeOpacity="0.2"
                strokeWidth="1.1"
              />
              <text
                x={spec.labelX}
                y={spec.labelY}
                className={`font-mono text-[8.5px] tabular-nums ${
                  isLagnaCell ? 'fill-[#9a3412] font-medium' : 'fill-[#6d655a]'
                }`}
              >
                {rashi.sanskritName.slice(0, 4)}·B{houseNum}
              </text>
              {isLagnaCell && occupants.length === 0 && (
                <text
                  x={spec.centerX}
                  y={spec.centerY}
                  textAnchor="middle"
                  className="fill-[#9a3412] font-mono text-[10.5px] font-medium"
                >
                  Asc
                </text>
              )}
              {occupants.map((name, idx) => {
                const offsetY = (idx - (occupants.length - 1) / 2) * 13;
                const formatted = formatPlanetNode(name, grahaMap, chartType);
                const isSelected = selectedPlanet === name;
                return (
                  <text
                    key={`${spec.rashiIndex}-${name}`}
                    x={spec.centerX}
                    y={spec.centerY + offsetY + 4}
                    textAnchor="middle"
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
      </svg>
    );
  }

  // NORTH INDIAN DIAMOND STYLE (Fixed Houses 1..12)
  return (
    <svg
      viewBox="0 0 400 400"
      className="w-full max-w-[440px] select-none"
      role="img"
      aria-label={`${meta.title} North Indian Diamond Kundali chart`}
    >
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

        return (
          <g
            key={spec.house}
            className="cursor-pointer"
            onClick={() => onSelectHouse?.(spec.house, rashiIndex)}
          >
            <polygon
              points={spec.points}
              fill={isLagnaHouse ? '#9a3412' : '#fdfbf7'}
              fillOpacity={isLagnaHouse ? 0.05 : 1}
              stroke="#1f1b16"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
            <text
              x={spec.labelX}
              y={spec.labelY}
              textAnchor="middle"
              className={`font-mono text-[10px] tabular-nums ${
                isLagnaHouse ? 'fill-[#9a3412] font-semibold' : 'fill-[#6d655a]'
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
                Asc · {lagnaRashiName.slice(0, 4)}
              </text>
            )}

            {occupants.map((name, idx) => {
              const offsetY = (idx - (occupants.length - 1) / 2) * 14;
              const formatted = formatPlanetNode(name, grahaMap, chartType);
              const isSelected = selectedPlanet === name;

              return (
                <text
                  key={`${spec.house}-${name}`}
                  x={spec.centerX}
                  y={spec.centerY + offsetY + 3}
                  textAnchor="middle"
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
    </svg>
  );
}
