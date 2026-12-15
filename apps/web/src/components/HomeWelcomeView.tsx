'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Compass,
  Grid2X2,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { NAKSHATRA_SPAN_DEG } from '@jyotisham/contracts';
import { useLanguage } from '../i18n';
import { guide } from './landing/guide';
import { KhagolaStarWheel } from './KhagolaStarWheel';
import {
  GrahaEmblem,
  NAKSHATRA_STARS,
  RASHI_TRADITIONS,
  RashiEmblem,
  TATTVA_STYLE,
  TattvaBadge,
} from './VedicSymbols';

interface HomeWelcomeViewProps {
  calculating: boolean;
  onCalculateCurrent: () => void;
  onRunExampleChart: () => void;
}

const HIGHLIGHTS = [
  {
    code: '01 · Ganita Skandha',
    title: 'Nirayana Graha & Suryodaya',
    summary:
      'Computes Nirayana longitudes, Vakri speeds, Ayanamsha precession, and local Suryodaya–Suryastamaya with historical regional clock offsets.',
    icon: Compass,
  },
  {
    code: '02 · Panchanga & Varga',
    title: 'Janma Panchanga & Varga Chakras',
    summary:
      'Constructs D1 Rashi, D9 Navamsha, D10 Dashamsha, D24 Siddhamsa, D7 Saptamsha, and Sripati Bhava Chalit across South, North, and East styles.',
    icon: Grid2X2,
  },
  {
    code: '03 · Bala & Dasha',
    title: 'Shadbala, Ashtakavarga & Yoga Vichara',
    summary:
      'Evaluates 6-fold Virupas, 337-bindu Sarvashtakavarga, 12 classical Yogas with Kuja Dosha Bhanga checks, and 120-Varsha Vimshottari cycles.',
    icon: Layers,
  },
  {
    code: '04 · Phalita & Patrika',
    title: 'Shastra Pramana & Janma Patrika',
    summary:
      'Chart reading and PDF',
    icon: BookOpen,
  },
] as const;

const CLASSICAL_SOURCES = [
  {
    title: 'Brihat Parashara Hora Shastra',
    author: 'Maharshi Parashara',
    scope: 'Shodasha Varga, Panchadha Maitri, Shadbala, 337-bindu Ashtakavarga, Vimshottari Dasha & Kuja Dosha Bhanga',
  },
  {
    title: 'Brihat Jataka',
    author: 'Acharya Varahamihira',
    scope: 'Rashi Tatva (Tattwa balance), Graha Avastha, Budhaditya combustion orb & Lagna temperament',
  },
  {
    title: 'Phaladeepika',
    author: 'Mantreshwara',
    scope: 'Gaja Kesari, Vipareeta Raja Yoga, Neecha Bhanga Raja Yoga & Dasha Phala principles',
  },
  {
    title: 'Vedanga Jyotisha & Drik Ganita',
    author: 'Chitra Paksha Nirayana',
    scope: 'Suryodaya Vara, Tithi, 27 Nakshatras, 108 Namakarana Aksharas, Nitya Yoga & Karana',
  },
] as const;

export function HomeWelcomeView({
  calculating,
  onCalculateCurrent,
  onRunExampleChart,
}: HomeWelcomeViewProps) {
  const { language, t: tr, tPlanet, tRashi, tNakshatra, tNakshatraSymbol, tElement } = useLanguage();
  const [selectedRashi, setSelectedRashi] = useState<number>(1);
  const [hoveredRashi, setHoveredRashi] = useState<number | null>(null);

  const activeRashiIndex = hoveredRashi ?? selectedRashi;
  const activeRashiInfo = RASHI_TRADITIONS[activeRashiIndex - 1];
  const overlappingStars = useMemo(() => {
    const rStart = (activeRashiIndex - 1) * 30;
    const rEnd = rStart + 30;
    return NAKSHATRA_STARS.filter((n) => {
      const nStart = (n.index - 1) * NAKSHATRA_SPAN_DEG;
      const nEnd = nStart + NAKSHATRA_SPAN_DEG;
      return Math.min(rEnd, nEnd) - Math.max(rStart, nStart) > 0.5;
    });
  }, [activeRashiIndex]);

  return (
    <div className="space-y-6 animate-craft-enter">
      {/* Editorial Hero Split */}
      <section className="overflow-hidden rounded-2xl border bg-parchment-card p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-parchment-muted">
              <Compass className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
              <span>{tr('Drik Ganita · Parashara Hora Shastram')}</span>
            </div>

            <h1 className="font-serif text-3xl font-normal tracking-tight text-parchment-ink sm:text-5xl sm:leading-[1.08]">
              {tr('Janma Kundali & Brihat Hora Shastram')}
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-parchment-secondary sm:text-base">
              {guide[language].sections[0].description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={calculating}
                onClick={onCalculateCurrent}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-parchment-accent px-5 text-sm font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
              >
                <span>{calculating ? tr('Ganana Prarabdha') : tr('Calculate Janma Kundali')}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>

              <button
                type="button"
                disabled={calculating}
                onClick={onRunExampleChart}
                className="inline-flex h-10 items-center gap-2 rounded-lg border bg-parchment-raised px-4 text-sm font-medium text-parchment-ink transition-colors ease-craft hover:bg-parchment-page disabled:opacity-50"
              >
                <span>{tr('Example Kundali View')}</span>
              </button>
            </div>

            <a className="flex items-center gap-2 border-t pt-5 text-sm text-parchment-secondary hover:underline" href="#privacy">
              <ShieldCheck className="h-5 w-5 shrink-0 text-parchment-accent" />
              {guide[language].privacyLink}
            </a>
          </div>

          {/* Editorial Vedic Sage & Jyotisha Shastra Visual */}
          <div className="flex items-center justify-center lg:col-span-5">
            <div className="relative w-full max-w-[460px] overflow-hidden rounded-xl bg-parchment-card">
              <img
                src="/images/jyotisha-sage-hero.jpg"
                alt={tr('Editorial ink-and-watercolor illustration of a Vedic Rishi examining a Jyotisha Shastra manuscript scroll and brass armillary sphere')}
                width={920}
                height={690}
                style={{
                  maskImage:
                    'radial-gradient(closest-side, #000 76%, rgba(0, 0, 0, 0.85) 88%, transparent 100%)',
                  WebkitMaskImage:
                    'radial-gradient(closest-side, #000 76%, rgba(0, 0, 0, 0.85) 88%, transparent 100%)',
                }}
                className="h-auto w-full object-contain mix-blend-multiply select-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Khagola Chakra: Interactive Space, Fixed Stars & Hindu Rashi Symbols */}
      <section className="rounded-2xl border bg-parchment-card p-6 sm:p-8">
        <div className="flex flex-col gap-1 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-parchment-ink">
              <Compass className="h-5 w-5 text-parchment-accent" strokeWidth={1.5} />
              <span>{tr('Khagola Chakra — Sidereal Space & Hindu Rashi Symbols')}</span>
            </h2>
            <p className="mt-1 text-sm text-parchment-secondary">
              {tr('How the 27 fixed-star constellations (Nakshatras) and 12 sacred Rashi emblems align across 360° of sidereal space')}
            </p>
          </div>
          <span className="font-mono text-xs text-parchment-muted">
            {tr('Click a Rashi emblem or hover stars')}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <KhagolaStarWheel
              activeRashi={selectedRashi}
              hoveredRashi={hoveredRashi}
              onHoverRashi={setHoveredRashi}
              onSelectRashi={setSelectedRashi}
              compact
            />
          </div>

          <div className="space-y-4 xl:col-span-6">
            {/* 12 Hindu Rashi Traditional Emblem Tiles */}
            <div
              className="grid grid-cols-3 gap-2 sm:grid-cols-4"
              onMouseLeave={() => setHoveredRashi(null)}
            >
              {RASHI_TRADITIONS.map((r) => {
                const isSelected = r.index === activeRashiIndex;
                const tattvaDot = TATTVA_STYLE[r.tattva].barColor;
                return (
                  <button
                    key={r.index}
                    type="button"
                    onClick={() => setSelectedRashi(r.index)}
                    onMouseEnter={() => setHoveredRashi(r.index)}
                    className={`flex flex-col items-center rounded-xl border px-1.5 py-2.5 text-center transition-colors ease-craft ${
                      isSelected
                        ? 'border-parchment-accent bg-parchment-accent/10 text-parchment-ink'
                        : 'bg-parchment-page/70 text-parchment-secondary hover:bg-parchment-raised/70 hover:text-parchment-ink'
                    }`}
                  >
                    <RashiEmblem
                      rashi={r.index}
                      size={40}
                      className={isSelected ? 'text-parchment-accent' : 'text-parchment-ink'}
                    />
                    <div className="mt-1.5 text-xs font-medium text-parchment-ink">
                      {tRashi(r.index).primary}
                    </div>
                    <div className="mt-0.5 flex items-center justify-center gap-1 whitespace-nowrap font-mono text-[9.5px] leading-tight text-parchment-muted">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tattvaDot}`} />
                      <span>{language === 'en' ? r.englishName : tElement(r.tattva).short}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Rashi Constellation & Astronomical Breakdown */}
            <div className="rounded-xl border bg-parchment-page p-4 transition-colors ease-craft">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border bg-parchment-card text-parchment-accent">
                    <RashiEmblem rashi={activeRashiInfo.index} size={40} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-serif text-xl text-parchment-ink">
                        {tRashi(activeRashiInfo.index).primary}
                      </span>
                    </div>
                    <div className="text-xs text-parchment-secondary">
                      {language === 'en' ? `${activeRashiInfo.englishName} · ${tr('Classical Emblem')}: ${tRashi(activeRashiInfo.index).emblem}` : `${tr('Traditional Emblem:')} ${tRashi(activeRashiInfo.index).emblem}`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded border bg-parchment-card px-2 py-0.5 font-mono text-[11px] text-parchment-secondary">
                    <GrahaEmblem planet={activeRashiInfo.ruler} size={13} className="text-parchment-accent" />
                    <span>{tr('Lord:')} {tPlanet(activeRashiInfo.ruler)}</span>
                  </span>
                  <TattvaBadge tattva={activeRashiInfo.tattva} />
                </div>
              </div>

              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px] text-parchment-muted">
                  <span>{tr('Star Constellations Aligned in Sector')}</span>
                  <span className="tabular-nums">
                    {(activeRashiIndex - 1) * 30}° – {activeRashiIndex * 30}° {tr('Sidereal')}
                  </span>
                </div>
                <div className="grid min-h-[82px] grid-cols-1 gap-2 sm:grid-cols-3">
                  {overlappingStars.map((starSpec) => (
                    <div
                      key={starSpec.index}
                      className="rounded-lg border bg-parchment-card px-2.5 py-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium text-parchment-ink">
                          {tNakshatra(starSpec.name)}
                        </span>
                        <span className="font-mono text-[10px] text-parchment-muted">
                          #{starSpec.index}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-parchment-secondary">
                        {tNakshatraSymbol(starSpec.index, starSpec.classicalSymbol)}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-parchment-accent">
                        {starSpec.brightStar}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Highlights: Shastra Ganita & Phalita Vibhaga */}
      <section className="rounded-2xl border bg-parchment-card p-6 sm:p-8">
        <div className="flex flex-col gap-1 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-serif text-2xl font-normal text-parchment-ink">
            {tr('Shastra Ganita & Phalita Vibhaga')}
          </h2>
          <span className="font-mono text-xs text-parchment-muted">
            {tr('Drik Ganita precision grounded in Arsha Jyotisha Granthas')}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.code} className="border-t pt-4">
                <div className="flex items-center gap-2 font-mono text-xs text-parchment-accent">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.code}</span>
                </div>
                <h3 className="mt-2 text-base font-medium text-parchment-ink">
                  {tr(item.title)}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-parchment-secondary">
                  {tr(item.summary)}
                </p>
              </div>
            );
          })}
        </div>

        {/* Mula Jyotisha Granthas (Vedic Sources) */}
        <div className="mt-8 border-t pt-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="flex items-center gap-2 font-serif text-xl font-normal text-parchment-ink">
              <BookMarked className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
              <span>{tr('Mula Jyotisha Granthas (Classical Vedic Sources)')}</span>
            </h3>
            <span className="font-mono text-xs text-parchment-muted">
              {tr('Primary Sanskrit treatises referenced by this engine')}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CLASSICAL_SOURCES.map((src) => (
              <div
                key={src.title}
                className="rounded-xl border bg-parchment-page/70 p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-parchment-ink">
                    {tr(src.title)}
                  </span>
                  <span className="font-mono text-[11px] text-parchment-accent">
                    {tr(src.author)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-parchment-secondary">
                  {tr(src.scope)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2.5 rounded-xl border bg-parchment-page px-4 py-3 text-xs text-parchment-secondary">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803d]" strokeWidth={1.5} />
          <span>{tr('Ganita Niyama settings (Ayanamsha, Rahu–Ketu, Bhava Paddhati, and Dasha Varsha) are preserved per Kundali alongside Bala-Suraksha (minor-safe) Shastra framing below age 18.')}</span>
        </div>
      </section>
    </div>
  );
}
