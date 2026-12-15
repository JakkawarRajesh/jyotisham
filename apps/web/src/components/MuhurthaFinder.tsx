'use client';

import React, { useRef, useState } from 'react';
import { PlaceField, hasLocation, selectedPlace, type PlaceDraft } from './PlaceField';
import type { MuhurthaActivityType, MuhurthaScore } from '@jyotisham/contracts';
import { findMuhurtha } from '../lib/api';
import { useLanguage } from '../i18n';
import { InfoTip } from './InfoTip';
import { readingHelp } from './readingHelp';
import { localDate, weekFrom } from '../lib/localDate';

interface PlaceDefaults {
  placeName: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
}

interface MuhurthaFinderProps {
  defaultPlace?: PlaceDefaults | null;
}

const ACTIVITY_LABELS: Record<MuhurthaActivityType, string> = {
  vivaha: 'Vivaha (Marriage)',
  grihapravesh: 'Griha Pravesh (Housewarming)',
  vyapar: 'Vyapar (Business)',
  yatra: 'Yatra (Journey)',
  vidyarambha: 'Vidyarambha (Education)',
  general: 'General Auspiciousness',
};

function recommendBadge(r: MuhurthaScore['recommendation']) {
  if (r === 'excellent') return 'bg-[#15803d]/10 text-[#15803d]';
  if (r === 'good') return 'bg-parchment-accent/10 text-parchment-accent';
  if (r === 'neutral') return 'bg-parchment-raised text-parchment-secondary';
  return 'bg-[#b91c1c]/10 text-[#b91c1c]';
}

export function MuhurthaFinder({ defaultPlace }: MuhurthaFinderProps) {
  const { language, t: tr, tNakshatra, tNakshatraType, tTithi, tVaraSingle, tNityaYoga, tKarana, tRecommendation } = useLanguage();
  const initialPlace = defaultPlace ?? {
    placeName: 'Hyderabad, Telangana, India',
    latitude: 17.385,
    longitude: 78.4867,
    ianaTimezone: 'Asia/Kolkata',
  };

  const [activity, setActivity] = useState<MuhurthaActivityType>('general');
  const [startDate, setStartDate] = useState(() => localDate(initialPlace.ianaTimezone));
  const [endDate, setEndDate] = useState(() => weekFrom(startDate));
  const datesEdited = useRef(false);
  const [place, setPlace] = useState(() => selectedPlace(initialPlace));
  const { placeName, latitude, longitude, ianaTimezone } = place;
  const [slots, setSlots] = useState<MuhurthaScore[]>([]);
  const [sunriseFallback, setSunriseFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timingRequest = useRef(0);

  function resetTimes() {
    timingRequest.current++;
    setSlots([]);
    setSunriseFallback(false);
    setLoading(false);
    setError(null);
  }

  function updatePlace(next: PlaceDraft) {
    resetTimes();
    setPlace(next);
    if (!datesEdited.current && hasLocation(next) && next.ianaTimezone !== ianaTimezone) {
      const today = localDate(next.ianaTimezone.trim());
      setStartDate(today);
      setEndDate(weekFrom(today));
    }
  }

  async function handleFind() {
    if (!hasLocation(place)) {
      setError(tr('Choose a city or enter coordinates manually.'));
      return;
    }
    const request = ++timingRequest.current;
    setSlots([]);
    setSunriseFallback(false);
    setLoading(true);
    setError(null);
    try {
      const data = await findMuhurtha({
        startDate,
        endDate,
        activityType: activity,
        placeName,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        ianaTimezone: ianaTimezone.trim(),
        topN: 15,
      });
      if (request === timingRequest.current) {
        setSlots(data.slots);
        setSunriseFallback(data.sunriseFallbackUsed);
      }
    } catch (e) {
      if (request !== timingRequest.current) return;
      setError(e instanceof Error ? e.message : tr('Failed to find Muhurtha'));
    } finally {
      if (request === timingRequest.current) setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-parchment-card p-4 sm:p-6 animate-craft-enter">
      <div className="flex flex-col gap-1 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-parchment-ink">
            <span>{tr('Muhurtha (Electional Astrology)')}</span>
            <InfoTip
              title={tr('Panchanga Muhurtha Scoring')}
              description={tr('We check the lunar day, weekday from local sunrise, birth star sector, Yoga and Karana for the chosen activity.')}
            />
          </h2>
          <p className="mt-0.5 text-sm text-parchment-secondary">
            {readingHelp[language].timing}
          </p>
        </div>
        {defaultPlace && (defaultPlace.placeName !== placeName || !hasLocation(place)) && (
          <button
            type="button"
            onClick={() => updatePlace(selectedPlace(defaultPlace))}
            className="self-start rounded-lg border bg-parchment-page px-3 py-1.5 text-xs font-medium text-parchment-secondary transition-colors ease-craft hover:text-parchment-ink sm:self-auto"
          >
            {tr('Use Birth Place')}
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="occasion" className="mb-1 block text-xs text-parchment-secondary">{tr('Activity')}</label>
          <select
            id="occasion"
            value={activity}
            onChange={(e) => { resetTimes(); setActivity(e.target.value as MuhurthaActivityType); }}
            className="h-9 w-full rounded-lg border bg-parchment-page px-2 text-sm text-parchment-ink focus:border-parchment-accent focus:outline-none"
          >
            {(Object.entries(ACTIVITY_LABELS) as [MuhurthaActivityType, string][]).map(([k, v]) => (
              <option key={k} value={k}>{tr(v)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="range-start" className="mb-1 block text-xs text-parchment-secondary">{tr('Start Date')}</label>
          <input
            id="range-start"
            type="date"
            value={startDate}
            onChange={(e) => { resetTimes(); datesEdited.current = true; setStartDate(e.target.value); }}
            className="h-9 w-full rounded-lg border bg-parchment-page px-2 font-mono text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="range-end" className="mb-1 block text-xs text-parchment-secondary">{tr('End Date')}</label>
          <input
            id="range-end"
            type="date"
            min={startDate}
            value={endDate}
            onChange={(e) => { resetTimes(); datesEdited.current = true; setEndDate(e.target.value); }}
            className="h-9 w-full rounded-lg border bg-parchment-page px-2 font-mono text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
          />
        </div>

        <div className="min-w-0 sm:col-span-2">
          <PlaceField id="event" value={place} onChange={updatePlace} />
        </div>

        <div className="flex items-start lg:pt-6">
          <button
            type="button"
            onClick={() => void handleFind()}
            disabled={loading}
            className="h-9 w-full rounded-lg bg-parchment-accent px-4 text-xs font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
          >
            {loading ? tr('Finding…') : tr('Find Best Muhurtha')}
          </button>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-[#b91c1c]">{error}</p>}
      {sunriseFallback && (
        <p role="status" className="mt-3 rounded-lg bg-parchment-raised p-3 text-sm text-parchment-accent">
          {readingHelp[language].fallback}
        </p>
      )}

      {slots.length > 0 && (
        <div className="mt-5 overflow-x-auto animate-panel-swap">
          <table className="w-full min-w-[700px] border-collapse text-sm">
            <thead>
              <tr className="border-b text-xs text-parchment-muted">
                <th className="py-2 text-left font-normal">{tr('Date / Time')}</th>
                <th className="py-2 text-left font-normal">{tr('Nakshatra')}</th>
                <th className="py-2 text-left font-normal">{tr('Tithi')}</th>
                <th className="py-2 text-left font-normal">{tr('Vara')}</th>
                <th className="py-2 text-left font-normal">{tr('Nitya Yoga')}</th>
                <th className="py-2 text-left font-normal">{tr('Karana')}</th>
                <th className="py-2 text-right font-normal">{tr('Score')}</th>
                <th className="py-2 pl-3 text-left font-normal">{tr('Rating')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {slots.map((s, i) => (
                <tr key={`${s.date}-${s.time}-${i}`} className="hover:bg-parchment-raised/40">
                  <td className="py-2.5 font-mono text-xs tabular-nums text-parchment-ink">
                    {s.date} {s.time}
                  </td>
                  <td className="py-2.5 text-parchment-secondary">
                    {tNakshatra(s.nakshatra.name)} <span className="text-[11px] text-parchment-muted">({tNakshatraType(s.nakshatra.type)})</span>
                  </td>
                  <td className="py-2.5 text-parchment-secondary">{tTithi(s.tithi.name)}</td>
                  <td className="py-2.5 text-parchment-secondary">{tVaraSingle(s.vara.name)}</td>
                  <td className="py-2.5 text-parchment-secondary">{tNityaYoga(s.nityaYoga.name)}</td>
                  <td className="py-2.5 text-parchment-secondary">{tKarana(s.karana.name)}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-parchment-ink">{s.totalScore}</td>
                  <td className="py-2.5 pl-3">
                    <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${recommendBadge(s.recommendation)}`}>
                      {tRecommendation(s.recommendation)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
