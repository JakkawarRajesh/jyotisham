'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { localizeSyllable, type ChartSnapshot } from '@jyotisham/contracts';
import { useLanguage } from '../i18n';
import {
  GrahaEmblem,
  RASHI_TRADITIONS,
  RashiEmblem,
  TATTVA_STYLE,
  TattvaBadge,
  TithiMoonPhase,
  type TattvaKey,
} from './VedicSymbols';

interface VitalKundaliOverviewProps {
  snapshot: ChartSnapshot;
  onSelectPlanet?: (planet: string) => void;
}

function parseHmsToMinutes(hms: string): number {
  const parts = hms.split(':').map((n) => Number.parseInt(n, 10));
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return 360;
  return parts[0] * 60 + parts[1];
}

function SolarHorizonArc({
  sunriseIso,
  sunsetIso,
  birthTime,
}: {
  sunriseIso: string;
  sunsetIso: string;
  birthTime: string;
}) {
  const { language, t: tr, tPlanet, tRashi, tNakshatra, tPaksha, tTithi, tElement } = useLanguage();
  const riseMin = parseHmsToMinutes(sunriseIso.slice(11, 19));
  const setMin = parseHmsToMinutes(sunsetIso.slice(11, 19));
  const birthMin = parseHmsToMinutes(birthTime);

  const isDayBirth = birthMin >= riseMin && birthMin <= setMin && setMin > riseMin;
  let sunX = 60;
  let sunY = 44;

  if (isDayBirth) {
    const frac = (birthMin - riseMin) / (setMin - riseMin); // 0..1
    const rad = Math.PI * (1 - frac); // pi (left horizon) -> 0 (right horizon)
    sunX = Number((60 + 44 * Math.cos(rad)).toFixed(2));
    sunY = Number((44 - 30 * Math.sin(rad)).toFixed(2));
  } else {
    // Night birth plotted smoothly beneath horizon
    const afterSunset =
      birthMin > setMin ? birthMin - setMin : 1440 - setMin + birthMin;
    const nightTotal = Math.max(1, 1440 - (setMin - riseMin));
    const frac = Math.min(1, Math.max(0, afterSunset / nightTotal));
    const rad = Math.PI * frac; // 0 (sunset right) -> pi (sunrise left)
    sunX = Number((60 + 44 * Math.cos(rad)).toFixed(2));
    sunY = Number((44 + 14 * Math.sin(rad)).toFixed(2));
  }

  return (
    <div className="flex items-center gap-3">
      <svg
        width="104"
        height="54"
        viewBox="0 0 120 64"
        className="shrink-0"
        aria-label={tr(isDayBirth ? 'Daytime birth above horizon' : 'Nighttime birth below horizon')}
      >
        {/* Horizon line */}
        <line x1="8" y1="44" x2="112" y2="44" stroke="#1f1b16" strokeOpacity="0.22" strokeWidth="1" />
        {/* Daytime Solar Arc */}
        <path
          d="M 16 44 A 44 30 0 0 1 104 44"
          fill="none"
          stroke="#d97706"
          strokeOpacity="0.45"
          strokeWidth="1.25"
          strokeDasharray="3 2"
        />
        {/* Nighttime Sub-Horizon Arc */}
        <path
          d="M 104 44 A 44 14 0 0 1 16 44"
          fill="none"
          stroke="#5e554a"
          strokeOpacity="0.25"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        {/* Current Birth Solar Marker */}
        <circle
          cx={sunX}
          cy={sunY}
          r="5"
          fill={isDayBirth ? '#d97706' : '#292524'}
          stroke="#fdfbf7"
          strokeWidth="1.2"
        />
      </svg>
      <div className="min-w-0 font-mono text-[11px] leading-tight text-parchment-secondary tabular-nums">
        <div className="font-sans text-xs font-medium text-parchment-ink">
          {tr(isDayBirth ? 'Divasa (Day Birth)' : 'Ratri (Night Birth)')}
        </div>
        <div className="mt-0.5 text-[10px] text-parchment-muted">
          ↑ {sunriseIso.slice(11, 16)} · ↓ {sunsetIso.slice(11, 16)}
        </div>
      </div>
    </div>
  );
}

export function VitalKundaliOverview({
  snapshot,
  onSelectPlanet,
}: VitalKundaliOverviewProps) {
  const { language, t: tr, tPlanet, tRashi, tNakshatra, tPaksha, tTithi, tElement } = useLanguage();
  const [nowMs, setNowMs] = useState<number>(() => Date.parse(snapshot.createdAt));

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const lagnaInfo = RASHI_TRADITIONS[snapshot.lagna.rashiIndex - 1] ?? RASHI_TRADITIONS[0];
  const moonGraha = snapshot.grahas.find((g) => g.planet === 'Moon');
  const moonRashiIndex = snapshot.panchanga.janmaRashi?.index ?? moonGraha?.rashiIndex ?? 1;
  const moonInfo = RASHI_TRADITIONS[moonRashiIndex - 1] ?? RASHI_TRADITIONS[0];

  const tattvaCounts = useMemo(() => {
    const counts: Record<TattvaKey, number> = {
      Agni: 0,
      Prithvi: 0,
      Vayu: 0,
      Jala: 0,
    };
    for (const g of snapshot.grahas) {
      const t = RASHI_TRADITIONS[g.rashiIndex - 1]?.tattva ?? 'Agni';
      counts[t] += 1;
    }
    const order: TattvaKey[] = ['Agni', 'Prithvi', 'Vayu', 'Jala'];
    const dominant = [...order].sort((a, b) => counts[b] - counts[a])[0];
    return { counts, order, dominant, total: Math.max(1, snapshot.grahas.length) };
  }, [snapshot.grahas]);

  const activeDasha = useMemo(() => {
    const md =
      snapshot.dashas.find(
        (d) => Date.parse(d.startDate) <= nowMs && nowMs < Date.parse(d.endDate),
      );
    const ad =
      md?.children?.find(
        (a) => Date.parse(a.startDate) <= nowMs && nowMs < Date.parse(a.endDate),
      );
    const startMs = md ? Date.parse(md.startDate) : nowMs;
    const endMs = md ? Date.parse(md.endDate) : nowMs + 1;
    const progressPct =
      endMs > startMs ? Math.min(100, Math.max(0, ((nowMs - startMs) / (endMs - startMs)) * 100)) : 0;
    return { md, ad, progressPct };
  }, [snapshot.dashas, nowMs]);

  const lagnaDegreePct = Math.min(100, Math.max(0, (snapshot.lagna.degreeInRashi / 30) * 100));

  return (
    <section
      aria-label={tr('Vital Kundali Visual Summary')}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 animate-craft-enter"
    >
      {/* 1. Janma Lagna Emblem & Degree Span */}
      <div className="flex min-w-0 flex-col justify-between rounded-2xl border bg-parchment-card p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-medium text-parchment-muted">
              {tr('Janma Lagna')}
            </span>
            <TattvaBadge tattva={lagnaInfo.tattva} compact />
          </div>
          <div className="mt-2.5 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-parchment-accent/25 bg-parchment-accent/10 text-parchment-accent">
              <RashiEmblem rashi={lagnaInfo.index} size={26} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-serif text-xl leading-tight text-parchment-ink">
                {tRashi(lagnaInfo.index).primary}
                {''}
              </div>
              <div className="text-xs text-parchment-secondary">
                {language === 'en' ? lagnaInfo.englishName : tRashi(lagnaInfo.index).emblem}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-parchment-muted tabular-nums">
            <button
              type="button"
              onClick={() => onSelectPlanet?.(snapshot.lagna.lord)}
              className="inline-flex min-w-0 items-center gap-1 truncate text-parchment-secondary hover:text-parchment-accent"
            >
              <GrahaEmblem planet={snapshot.lagna.lord} size={13} className="shrink-0 text-parchment-accent" />
              <span className="truncate">{tr('Lord')} {tPlanet(snapshot.lagna.lord)}</span>
            </button>
            <span className="shrink-0 whitespace-nowrap">
              {snapshot.lagna.degreeInRashi.toFixed(2)}° / 30°
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-parchment-raised">
            <div
              style={{ width: `${lagnaDegreePct}%` }}
              className="h-full rounded-full bg-parchment-accent transition-[width] duration-500 ease-craft"
            />
          </div>
        </div>
      </div>

      {/* 2. Janma Rashi Emblem + Dynamic Tithi Moon Phase */}
      <div className="flex min-w-0 flex-col justify-between rounded-2xl border bg-parchment-card p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-medium text-parchment-muted">
            {tr('Janma Rashi & Star')}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-parchment-muted">
              <TithiMoonPhase tithiNumber={snapshot.panchanga.tithi.number} size={18} />
              <span>{tr('Tithi')} {snapshot.panchanga.tithi.number}</span>
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-parchment-page text-parchment-ink">
              <RashiEmblem rashi={moonInfo.index} size={26} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-serif text-xl leading-tight text-parchment-ink">
                {tRashi(moonInfo.index).primary}
                {''}
              </div>
              <div className="text-xs text-parchment-secondary">
                {tNakshatra(snapshot.panchanga.nakshatra.name)} · {tr('Pada')} {snapshot.panchanga.nakshatra.pada} ·{' '}
                <span className="font-medium text-parchment-accent">
                  &ldquo;{localizeSyllable(snapshot.panchanga.birthPadaSyllable, language)}&rdquo;
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 text-xs leading-relaxed text-parchment-secondary">
          <span>
            {tPaksha(snapshot.panchanga.tithi.paksha)} {tTithi(snapshot.panchanga.tithi.name)}
          </span>
        </div>
      </div>

      {/* 3. Pancha-Tattva Elemental Distribution */}
      <div className="flex min-w-0 flex-col justify-between rounded-2xl border bg-parchment-card p-4">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-xs font-medium text-parchment-secondary">{tr('Rashi elements')}</div>
            <div className="mt-0.5 font-serif text-xl leading-tight text-parchment-ink">
              {tr(TATTVA_STYLE[tattvaCounts.dominant].label)}
            </div>
          </div>
          <span className="text-xs text-parchment-accent">
            {tattvaCounts.total} {tr('Grahas')}
          </span>
        </div>

        {/* Stacked proportional bar */}
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-parchment-raised">
          {tattvaCounts.order.map((key) => {
            const pct = (tattvaCounts.counts[key] / tattvaCounts.total) * 100;
            if (pct === 0) return null;
            return (
              <div
                key={key}
                style={{ width: `${pct}%` }}
                title={`${tr(TATTVA_STYLE[key].label)}: ${tattvaCounts.counts[key]} ${tr('Grahas')}`}
                className={`h-full border-r border-[#fdfbf7]/60 last:border-r-0 transition-[width] duration-500 ease-craft ${TATTVA_STYLE[key].barColor}`}
              />
            );
          })}
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-1 text-xs text-parchment-secondary tabular-nums">
          {tattvaCounts.order.map((key) => (
            <div key={key} className="flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${TATTVA_STYLE[key].barColor}`} />
              <span>{tElement(key).short}</span>
              <span className="font-medium text-parchment-ink">{tattvaCounts.counts[key]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Vartamana Dasha Progress & Solar Day/Night Rhythm */}
      <div className="flex flex-col justify-between rounded-2xl border bg-parchment-card p-4">
        <div>
          <div className="text-xs font-medium text-parchment-secondary">{tr('Vartamana Dasha')}</div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {activeDasha.md && (
                <GrahaEmblem planet={activeDasha.md.lord} size={16} className="text-parchment-accent" />
              )}
              <div className="text-xs font-medium text-parchment-ink">
                {activeDasha.md ? tPlanet(activeDasha.md.lord) : '—'} → {activeDasha.ad ? tPlanet(activeDasha.ad.lord) : '—'}
              </div>
            </div>
            <span className="font-mono text-[11px] text-parchment-accent tabular-nums">
              {activeDasha.md && `${Math.round(activeDasha.progressPct)}% ${tr('MD')}`}
            </span>
          </div>
        </div>

        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-parchment-raised">
          <div
            style={{ width: `${activeDasha.progressPct}%` }}
            className="h-full rounded-full bg-parchment-accent transition-[width] duration-500 ease-craft"
          />
        </div>

        <div className="mt-2.5 border-t pt-2">
          <SolarHorizonArc
            sunriseIso={snapshot.sunrise}
            sunsetIso={snapshot.sunset}
            birthTime={snapshot.birthInput.birthTime}
          />
        </div>
      </div>
    </section>
  );
}
