'use client';

import React from 'react';
import { useLanguage } from '../i18n';

export type TattvaKey = 'Agni' | 'Prithvi' | 'Vayu' | 'Jala';

export interface RashiTraditionInfo {
  index: number;
  sanskritName: string;
  devanagari: string;
  englishName: string;
  emblemLabel: string;
  tattva: TattvaKey;
  ruler: string;
  nakshatraSummary: string;
}

export const RASHI_TRADITIONS: readonly RashiTraditionInfo[] = [
  { index: 1, sanskritName: 'Mesha', devanagari: 'मेष', englishName: 'Aries', emblemLabel: 'Ram', tattva: 'Agni', ruler: 'Mars', nakshatraSummary: 'Ashwini, Bharani, Krittika (1)' },
  { index: 2, sanskritName: 'Vrishabha', devanagari: 'वृषभ', englishName: 'Taurus', emblemLabel: 'Bull', tattva: 'Prithvi', ruler: 'Venus', nakshatraSummary: 'Krittika (2–4), Rohini, Mrigashira (1–2)' },
  { index: 3, sanskritName: 'Mithuna', devanagari: 'मिथुन', englishName: 'Gemini', emblemLabel: 'Couple (Veena & Gada)', tattva: 'Vayu', ruler: 'Mercury', nakshatraSummary: 'Mrigashira (3–4), Ardra, Punarvasu (1–3)' },
  { index: 4, sanskritName: 'Karka', devanagari: 'कर्क', englishName: 'Cancer', emblemLabel: 'Crab', tattva: 'Jala', ruler: 'Moon', nakshatraSummary: 'Punarvasu (4), Pushya, Ashlesha' },
  { index: 5, sanskritName: 'Simha', devanagari: 'सिंह', englishName: 'Leo', emblemLabel: 'Lion', tattva: 'Agni', ruler: 'Sun', nakshatraSummary: 'Magha, Purva Phalguni, Uttara Phalguni (1)' },
  { index: 6, sanskritName: 'Kanya', devanagari: 'कन्या', englishName: 'Virgo', emblemLabel: 'Maiden in Boat', tattva: 'Prithvi', ruler: 'Mercury', nakshatraSummary: 'Uttara Phalguni (2–4), Hasta, Chitra (1–2)' },
  { index: 7, sanskritName: 'Tula', devanagari: 'तुला', englishName: 'Libra', emblemLabel: 'Scales', tattva: 'Vayu', ruler: 'Venus', nakshatraSummary: 'Chitra (3–4), Swati, Vishakha (1–3)' },
  { index: 8, sanskritName: 'Vrishchika', devanagari: 'वृश्चिक', englishName: 'Scorpio', emblemLabel: 'Scorpion', tattva: 'Jala', ruler: 'Mars', nakshatraSummary: 'Vishakha (4), Anuradha, Jyeshtha' },
  { index: 9, sanskritName: 'Dhanu', devanagari: 'धनु', englishName: 'Sagittarius', emblemLabel: 'Horse-bodied archer', tattva: 'Agni', ruler: 'Jupiter', nakshatraSummary: 'Mula, Purva Ashadha, Uttara Ashadha (1)' },
  { index: 10, sanskritName: 'Makara', devanagari: 'मकर', englishName: 'Capricorn', emblemLabel: 'Deer-faced Makara with a scaly tail', tattva: 'Prithvi', ruler: 'Saturn', nakshatraSummary: 'Uttara Ashadha (2–4), Shravana, Dhanishta (1–2)' },
  { index: 11, sanskritName: 'Kumbha', devanagari: 'कुम्भ', englishName: 'Aquarius', emblemLabel: 'Water carrier with a pot', tattva: 'Vayu', ruler: 'Saturn', nakshatraSummary: 'Dhanishta (3–4), Shatabhisha, P. Bhadrapada (1–3)' },
  { index: 12, sanskritName: 'Meena', devanagari: 'मीन', englishName: 'Pisces', emblemLabel: 'Twin Fish', tattva: 'Jala', ruler: 'Jupiter', nakshatraSummary: 'P. Bhadrapada (4), U. Bhadrapada, Revati' },
] as const;

export const TATTVA_STYLE: Record<
  TattvaKey,
  { label: string; sanskrit: string; badgeClass: string; barColor: string; hex: string }
> = {
  Agni: {
    label: 'Agni (Fire)',
    sanskrit: 'अग्नि',
    badgeClass: 'border-[#9a3412]/25 bg-[#9a3412]/10 text-[#9a3412]',
    barColor: 'bg-[#9a3412]',
    hex: '#c2410c',
  },
  Prithvi: {
    label: 'Prithvi (Earth)',
    sanskrit: 'पृथ्वी',
    badgeClass: 'border-[#6d655a]/25 bg-[#efe9df] text-[#5e554a]',
    barColor: 'bg-[#7c6a4f]',
    hex: '#a1865e',
  },
  Vayu: {
    label: 'Vayu (Air)',
    sanskrit: 'वायु',
    badgeClass: 'border-[#57534e]/25 bg-[#57534e]/10 text-[#44403c]',
    barColor: 'bg-[#78716c]',
    hex: '#94a3b8',
  },
  Jala: {
    label: 'Jala (Water)',
    sanskrit: 'जल',
    badgeClass: 'border-[#0f766e]/25 bg-[#0f766e]/10 text-[#0f766e]',
    barColor: 'bg-[#0f766e]',
    hex: '#2dd4bf',
  },
};

export interface NakshatraStarSpec {
  index: number; // 1..27
  name: string;
  classicalSymbol: string;
  brightStar: string;
  /** Nodes inside 13°20' span: u = 0..1 across slice, v = -1..1 radial offset, mag = radius px */
  stars: ReadonlyArray<readonly [number, number, number]>;
  /** Stick-figure connections between star indices */
  links: ReadonlyArray<readonly [number, number]>;
}

/**
 * Astronomical star alignments & classical Nakshatra shapes across the 27 Vedic constellations
 */
export const NAKSHATRA_STARS: readonly NakshatraStarSpec[] = [
  { index: 1, name: 'Ashwini', classicalSymbol: 'Horse Head', brightStar: 'Sheratan & Hamal', stars: [[0.22, 0.25, 2.2], [0.52, -0.35, 2.5], [0.78, 0.2, 1.8]], links: [[0, 1], [1, 2]] },
  { index: 2, name: 'Bharani', classicalSymbol: 'Sacred Triad', brightStar: '41 Arietis', stars: [[0.25, 0.3, 1.8], [0.5, -0.35, 2.1], [0.76, 0.28, 1.7]], links: [[0, 1], [1, 2], [2, 0]] },
  { index: 3, name: 'Krittika', classicalSymbol: 'Pleiades Flame', brightStar: 'Alcyone (6 Stars)', stars: [[0.32, -0.1, 2.0], [0.45, -0.32, 2.4], [0.52, 0.05, 1.8], [0.64, -0.18, 1.9], [0.42, 0.3, 1.6], [0.68, 0.24, 1.7]], links: [[0, 1], [1, 2], [2, 3], [0, 4]] },
  { index: 4, name: 'Rohini', classicalSymbol: 'Chariot / Hyades V', brightStar: 'Aldebaran', stars: [[0.2, -0.32, 1.7], [0.42, 0.02, 1.9], [0.56, 0.35, 2.8], [0.7, 0.0, 1.9], [0.84, -0.3, 1.8]], links: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { index: 5, name: 'Mrigashira', classicalSymbol: "Deer's Head", brightStar: 'Meissa Triad', stars: [[0.32, 0.25, 1.8], [0.5, -0.28, 2.2], [0.68, 0.25, 1.8]], links: [[0, 1], [1, 2], [0, 2]] },
  { index: 6, name: 'Ardra', classicalSymbol: 'Bright Teardrop', brightStar: 'Betelgeuse', stars: [[0.5, -0.05, 3.0], [0.25, 0.3, 1.4], [0.75, -0.35, 1.4]], links: [[1, 0], [0, 2]] },
  { index: 7, name: 'Punarvasu', classicalSymbol: 'Bow & Quiver', brightStar: 'Castor & Pollux', stars: [[0.24, -0.38, 2.4], [0.28, 0.32, 2.5], [0.65, -0.18, 1.7], [0.78, 0.22, 1.7]], links: [[0, 2], [1, 3], [0, 1]] },
  { index: 8, name: 'Pushya', classicalSymbol: 'Lotus Arrowhead', brightStar: 'Delta Cancri', stars: [[0.25, 0.15, 1.8], [0.5, -0.32, 2.2], [0.75, 0.15, 1.8]], links: [[0, 1], [1, 2], [0, 2]] },
  { index: 9, name: 'Ashlesha', classicalSymbol: 'Coiled Serpent', brightStar: 'Hydra Ring', stars: [[0.22, -0.1, 1.7], [0.38, -0.4, 1.8], [0.62, -0.32, 2.0], [0.74, 0.05, 1.7], [0.55, 0.35, 1.8], [0.32, 0.28, 1.6]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  { index: 10, name: 'Magha', classicalSymbol: 'Royal Sickle', brightStar: 'Regulus', stars: [[0.5, 0.4, 2.9], [0.46, 0.05, 2.0], [0.35, -0.25, 2.1], [0.58, -0.42, 1.8], [0.76, -0.28, 1.7]], links: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { index: 11, name: 'Purva Phalguni', classicalSymbol: 'Front Hammock', brightStar: 'Zosma & Chertan', stars: [[0.3, -0.28, 2.2], [0.7, 0.28, 2.0]], links: [[0, 1]] },
  { index: 12, name: 'Uttara Phalguni', classicalSymbol: 'Rear Hammock', brightStar: 'Denebola', stars: [[0.28, -0.2, 2.4], [0.66, 0.22, 1.8]], links: [[0, 1]] },
  { index: 13, name: 'Hasta', classicalSymbol: '5-Star Palm', brightStar: 'Corvus Quintet', stars: [[0.24, 0.22, 1.8], [0.36, -0.26, 2.0], [0.56, -0.3, 2.0], [0.68, 0.2, 1.9], [0.84, -0.1, 1.6]], links: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4]] },
  { index: 14, name: 'Chitra', classicalSymbol: 'Single Pearl Jewel', brightStar: 'Spica', stars: [[0.5, 0.0, 3.1], [0.22, -0.28, 1.3], [0.78, 0.26, 1.3]], links: [[1, 0], [0, 2]] },
  { index: 15, name: 'Swati', classicalSymbol: 'Coral Wind Shoot', brightStar: 'Arcturus', stars: [[0.5, -0.15, 3.0], [0.35, 0.3, 1.4], [0.72, 0.22, 1.4]], links: [[1, 0], [0, 2]] },
  { index: 16, name: 'Vishakha', classicalSymbol: 'Triumphal Arch', brightStar: 'Zubenelgenubi', stars: [[0.22, 0.35, 2.2], [0.4, -0.22, 2.1], [0.6, -0.22, 1.9], [0.78, 0.35, 1.8]], links: [[0, 1], [1, 2], [2, 3]] },
  { index: 17, name: 'Anuradha', classicalSymbol: 'Pearl Lotus Row', brightStar: 'Dschubba', stars: [[0.24, -0.28, 2.1], [0.46, 0.0, 2.2], [0.68, 0.28, 1.9]], links: [[0, 1], [1, 2]] },
  { index: 18, name: 'Jyeshtha', classicalSymbol: 'Earring & Umbrella', brightStar: 'Antares', stars: [[0.24, 0.2, 1.9], [0.5, -0.1, 3.0], [0.78, 0.2, 1.9]], links: [[0, 1], [1, 2]] },
  { index: 19, name: 'Mula', classicalSymbol: "Scorpion's Stinger", brightStar: 'Shaula & Lesath', stars: [[0.2, -0.3, 1.7], [0.38, 0.1, 1.8], [0.56, 0.35, 2.0], [0.74, 0.18, 2.5], [0.82, -0.12, 2.1]], links: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { index: 20, name: 'Purva Ashadha', classicalSymbol: 'Fan / Tusk', brightStar: 'Kaus Australis', stars: [[0.26, -0.25, 2.3], [0.36, 0.25, 2.0], [0.68, 0.2, 1.8], [0.74, -0.28, 1.8]], links: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  { index: 21, name: 'Uttara Ashadha', classicalSymbol: 'Universal Quad', brightStar: 'Nunki', stars: [[0.25, -0.28, 2.2], [0.72, -0.22, 1.9], [0.68, 0.28, 1.8], [0.28, 0.26, 1.8]], links: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  { index: 22, name: 'Shravana', classicalSymbol: '3 Sacred Footsteps', brightStar: 'Altair', stars: [[0.26, 0.28, 1.9], [0.5, 0.0, 2.9], [0.74, -0.28, 1.9]], links: [[0, 1], [1, 2]] },
  { index: 23, name: 'Dhanishta', classicalSymbol: 'Damroo Drum', brightStar: 'Delphinus Diamond', stars: [[0.5, -0.36, 1.9], [0.72, 0.0, 2.0], [0.5, 0.36, 1.9], [0.28, 0.0, 2.0]], links: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  { index: 24, name: 'Shatabhisha', classicalSymbol: '100-Star Circle', brightStar: 'Sadalachbia', stars: [[0.5, -0.34, 1.8], [0.74, -0.1, 1.7], [0.68, 0.28, 1.7], [0.32, 0.28, 1.7], [0.26, -0.1, 1.7], [0.5, 0.0, 2.1]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
  { index: 25, name: 'Purva Bhadrapada', classicalSymbol: 'Twin Front Pillars', brightStar: 'Markab & Scheat', stars: [[0.3, -0.3, 2.4], [0.34, 0.3, 2.3]], links: [[0, 1]] },
  { index: 26, name: 'Uttara Bhadrapada', classicalSymbol: 'Twin Rear Pillars', brightStar: 'Algenib & Alpheratz', stars: [[0.66, -0.3, 2.3], [0.68, 0.3, 2.4]], links: [[0, 1]] },
  { index: 27, name: 'Revati', classicalSymbol: 'Guiding Fish Drum', brightStar: 'Zeta Piscium', stars: [[0.2, 0.12, 1.8], [0.46, -0.25, 2.0], [0.68, 0.15, 2.1], [0.84, -0.12, 1.7]], links: [[0, 1], [1, 2], [2, 3]] },
] as const;

export function getRashiTradition(rashiOrIndex: number | string): RashiTraditionInfo {
  if (typeof rashiOrIndex === 'number') {
    return RASHI_TRADITIONS[Math.min(11, Math.max(0, rashiOrIndex - 1))];
  }
  const normalized = rashiOrIndex.trim().toLowerCase();
  return (
    RASHI_TRADITIONS.find(
      (r) =>
        r.englishName.toLowerCase() === normalized ||
        r.sanskritName.toLowerCase() === normalized,
    ) ?? RASHI_TRADITIONS[0]
  );
}

/** The figures follow Varahamihira's Brihat Jataka 1.5, in Mesha-to-Meena order.
 * Crop a single 4 × 3 sprite so chart SVGs and the WebGL dial use the same artwork. */
export function renderRashiPaths(rashiIndex: number): React.ReactNode {
  const cell = rashiIndex - 1;
  return (
    <svg width="24" height="24" overflow="hidden" viewBox={`${cell % 4} ${Math.floor(cell / 4)} 1 1`}>
      <image href="/images/rashis.webp" width="4" height="3" filter="url(#rashi-cutout)" />
    </svg>
  );
}

export function RashiEmblem({
  rashi,
  size = 20,
  className = '',
}: {
  rashi: number | string;
  size?: number;
  className?: string;
}) {
  const { tRashi } = useLanguage();
  const info = getRashiTradition(rashi);
  const localized = tRashi(info.index);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`shrink-0 ${className}`}
      aria-label={`${localized.full} (${localized.emblem})`}
    >
      {renderRashiPaths(info.index)}
    </svg>
  );
}

export function TattvaBadge({
  tattva,
  compact = false,
}: {
  tattva: TattvaKey;
  compact?: boolean;
}) {
  const { t: tr } = useLanguage();
  const meta = TATTVA_STYLE[tattva];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.barColor}`} />
      <span>{compact ? tr(tattva) : tr(meta.label)}</span>
    </span>
  );
}

export function GrahaEmblem({
  planet,
  size = 16,
  className = '',
}: {
  planet: string;
  size?: number;
  className?: string;
}) {
  const renderPlanet = () => {
    switch (planet) {
      case 'Sun':
        return (
          <>
            <circle cx="12" cy="12" r="4" />
            <circle cx="12" cy="12" r="0.8" fill="currentColor" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
          </>
        );
      case 'Moon':
        return <path d="M14.5 5a7 7 0 1 0 4.5 12.2A5.8 5.8 0 0 1 14.5 5Z" />;
      case 'Mars':
        return (
          <>
            <circle cx="10" cy="14" r="4.5" />
            <path d="M13.2 10.8 19 5M14.5 5H19v4.5" />
          </>
        );
      case 'Mercury':
        return (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M8.5 5.5c1 1.8 6 1.8 7 0M12 16v4.5M9.5 18.5h5" />
          </>
        );
      case 'Jupiter':
        return (
          <>
            <path d="M8 6.5c2.2 0 4 1.6 4 3.8 0 2.5-2.5 3.7-4 5.2h9" />
            <path d="M14.5 9v10.5" />
          </>
        );
      case 'Venus':
        return (
          <>
            <circle cx="12" cy="9.5" r="4.5" />
            <path d="M12 14v6M9.5 17.5h5" />
          </>
        );
      case 'Saturn':
        return (
          <>
            <path d="M8 4.5v11.5M5.5 7.5h5M8 12c1.5-2 4.5-2 5.5 0 .7 1.4 0 3.2-1 4.5-.8 1-.3 2.5 1.3 2.5 1.3 0 2.5-.8 3-1.8" />
          </>
        );
      case 'Rahu':
        return (
          <>
            <path d="M7.5 16.5a4.5 4.5 0 1 1 9 0" />
            <circle cx="7.5" cy="17.5" r="1.5" />
            <circle cx="16.5" cy="17.5" r="1.5" />
            <path d="M12 5v4" />
          </>
        );
      case 'Ketu':
        return (
          <>
            <path d="M7.5 7.5a4.5 4.5 0 1 0 9 0" />
            <circle cx="7.5" cy="6.5" r="1.5" />
            <circle cx="16.5" cy="6.5" r="1.5" />
            <path d="M12 15v4.5" />
          </>
        );
      default: // Lagna
        return (
          <>
            <circle cx="12" cy="12" r="7" />
            <path d="M12 8v8M8 12h8" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {renderPlanet()}
    </svg>
  );
}

/**
 * Astronomical Lunar Phase icon derived dynamically from Vedic Tithi (#1..#30)
 */
export function TithiMoonPhase({
  tithiNumber,
  size = 28,
  className = '',
}: {
  tithiNumber: number;
  size?: number;
  className?: string;
}) {
  // Phase fraction 0 = Amavasya (New Moon, 30), 0.5 = Purnima (Full Moon, 15)
  const { t: tr } = useLanguage();
  const clamped = Math.min(30, Math.max(1, tithiNumber));
  const waxing = clamped <= 15;
  const illumination = waxing ? clamped / 15 : (30 - clamped) / 15; // 0..1

  const r = 9.5;
  const cx = 12;
  const cy = 12;
  const topY = cy - r;
  const botY = cy + r;
  const rx = Math.max(0.4, Math.abs(1 - 2 * illumination) * r);
  const sweepTerminator =
    illumination >= 0.5
      ? waxing
        ? 1
        : 0
      : waxing
        ? 0
        : 1;

  let litPath = '';
  if (clamped === 15) {
    litPath = `M ${cx} ${topY} A ${r} ${r} 0 1 1 ${cx} ${botY} A ${r} ${r} 0 1 1 ${cx} ${topY} Z`;
  } else if (clamped === 30) {
    litPath = '';
  } else if (waxing) {
    litPath = `M ${cx} ${topY} A ${r} ${r} 0 0 1 ${cx} ${botY} A ${rx} ${r} 0 0 ${sweepTerminator} ${cx} ${topY} Z`;
  } else {
    litPath = `M ${cx} ${topY} A ${r} ${r} 0 0 0 ${cx} ${botY} A ${rx} ${r} 0 0 ${sweepTerminator} ${cx} ${topY} Z`;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-label={`${tr('Tithi')} #${clamped} (${Math.round(illumination * 100)}%)`}
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#efe9df"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.45"
      />
      {litPath && (
        <path
          d={litPath}
          fill="#d97706"
          fillOpacity="0.72"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeOpacity="0.35"
        />
      )}
    </svg>
  );
}
