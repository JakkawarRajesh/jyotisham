'use client';

import React from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Compass,
  Grid2X2,
  Layers,
  ShieldCheck,
} from 'lucide-react';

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
      'Generates 7-section Phalita in English, Telugu, and Hindi with chapter-cited Pramana, printable Janma Patrika PDF, and Bala-Suraksha mode.',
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
  return (
    <div className="space-y-6">
      {/* Editorial Hero Split */}
      <section className="overflow-hidden rounded-2xl border bg-parchment-card p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-parchment-muted">
              <Compass className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
              <span>Drik Ganita · Parashara Hora Shastram</span>
            </div>

            <h1 className="font-serif text-3xl font-normal tracking-tight text-parchment-ink sm:text-5xl sm:leading-[1.08]">
              Janma Kundali & Brihat Hora Shastram
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-parchment-secondary sm:text-base">
              Enter birth details in Janma Vivara to compute Nirayana Graha Sthiti,
              Janma Panchanga, Shodasha Varga, Shadbala, Ashtakavarga, Vimshottari
              Dasha, and Arsha Grantha Phalita.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={calculating}
                onClick={onCalculateCurrent}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-parchment-accent px-5 text-sm font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
              >
                <span>{calculating ? 'Ganana Prarabdha' : 'Calculate Janma Kundali'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>

              <button
                type="button"
                disabled={calculating}
                onClick={onRunExampleChart}
                className="inline-flex h-10 items-center gap-2 rounded-lg border bg-parchment-raised px-4 text-sm font-medium text-parchment-ink transition-colors ease-craft hover:bg-parchment-page disabled:opacity-50"
              >
                <span>Example Kundali View</span>
              </button>
            </div>

            <dl className="grid grid-cols-3 gap-4 border-t pt-5">
              <div>
                <dt className="text-xs text-parchment-muted">Gola Ganita Kosha</dt>
                <dd className="mt-1 font-mono text-xl font-medium text-parchment-ink tabular-nums sm:text-2xl">
                  150 .se1
                </dd>
              </div>
              <div>
                <dt className="text-xs text-parchment-muted">Sarvashtakavarga</dt>
                <dd className="mt-1 font-mono text-xl font-medium text-parchment-ink tabular-nums sm:text-2xl">
                  337 Bindu
                </dd>
              </div>
              <div>
                <dt className="text-xs text-parchment-muted">Vimshottari Chakra</dt>
                <dd className="mt-1 font-mono text-xl font-medium text-parchment-ink tabular-nums sm:text-2xl">
                  120 Varsha
                </dd>
              </div>
            </dl>
          </div>

          {/* Editorial Vedic Sage & Jyotisha Shastra Visual */}
          <div className="flex items-center justify-center lg:col-span-5">
            <div className="relative w-full max-w-[460px] overflow-hidden rounded-xl bg-parchment-card">
              <img
                src="/images/jyotisha-sage-hero.jpg"
                alt="Editorial ink-and-watercolor illustration of a Vedic Rishi examining a Jyotisha Shastra manuscript scroll and brass armillary sphere"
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

      {/* Core Highlights: Shastra Ganita & Phalita Vibhaga */}
      <section className="rounded-2xl border bg-parchment-card p-6 sm:p-8">
        <div className="flex flex-col gap-1 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-serif text-2xl font-normal text-parchment-ink">
            Shastra Ganita & Phalita Vibhaga
          </h2>
          <span className="font-mono text-xs text-parchment-muted">
            Drik Ganita precision grounded in Arsha Jyotisha Granthas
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
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-parchment-secondary">
                  {item.summary}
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
              <span>Mula Jyotisha Granthas (Classical Vedic Sources)</span>
            </h3>
            <span className="font-mono text-xs text-parchment-muted">
              Primary Sanskrit treatises referenced by this engine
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
                    {src.title}
                  </span>
                  <span className="font-mono text-[11px] text-parchment-accent">
                    {src.author}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-parchment-secondary">
                  {src.scope}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2.5 rounded-xl border bg-parchment-page px-4 py-3 text-xs text-parchment-secondary">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803d]" strokeWidth={1.5} />
          <span>
            Ganita Niyama settings (Ayanamsha, Rahu–Ketu, Bhava Paddhati, and Dasha
            Varsha) are preserved per Kundali alongside Bala-Suraksha (minor-safe) Shastra
            framing below age 18.
          </span>
        </div>
      </section>
    </div>
  );
}
