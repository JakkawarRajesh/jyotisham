'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, Globe2, LoaderCircle, MapPin, X } from 'lucide-react';
import { isValidTimeZone, type GeocodeResult } from '@jyotisham/contracts';
import { geocodePlace } from '../lib/api';
import { useLanguage } from '../i18n';
import { InfoTip } from './InfoTip';

export interface PlaceDraft {
  placeName: string;
  latitude: string;
  longitude: string;
  ianaTimezone: string;
  manual?: boolean;
}

export const emptyPlace: PlaceDraft = { placeName: '', latitude: '', longitude: '', ianaTimezone: '' };

export function selectedPlace(place: Pick<GeocodeResult, 'placeName' | 'latitude' | 'longitude' | 'ianaTimezone'>): PlaceDraft {
  return {
    placeName: place.placeName,
    latitude: place.latitude.toFixed(6),
    longitude: place.longitude.toFixed(6),
    ianaTimezone: place.ianaTimezone,
  };
}

export function hasLocation(place: PlaceDraft) {
  return Boolean(place.placeName.trim() && place.latitude && place.longitude &&
    Math.abs(Number(place.latitude)) <= 90 && Math.abs(Number(place.longitude)) <= 180 &&
    isValidTimeZone(place.ianaTimezone.trim()));
}

const timeZones = Array.from(new Set([
  'Asia/Kolkata', 'UTC', 'Asia/Kathmandu', 'Asia/Colombo', 'Asia/Dubai', 'Asia/Singapore',
  'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney',
  ...(Intl.supportedValuesOf?.('timeZone') ?? []),
]));
const fieldClass = 'h-10 w-full min-w-0 rounded-lg border bg-parchment-page px-2.5 text-sm text-parchment-ink tabular-nums placeholder:text-parchment-muted focus:border-parchment-accent focus:outline-none';
const labelClass = 'mb-1 flex items-center gap-1.5 text-[13px] font-medium text-parchment-secondary';

interface PlaceFieldProps {
  id: 'birth' | 'event';
  value: PlaceDraft;
  onChange: (update: PlaceDraft) => void;
}

export function PlaceField({ id, value, onChange }: PlaceFieldProps) {
  const { t: tr } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const zone = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<GeocodeResult[]>([]);
  const [highlight, setHighlight] = useState(-1);
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [zoneInvalid, setZoneInvalid] = useState(false);
  const [clipped, setClipped] = useState(false);
  const query = value.placeName.trim();
  const manual = Boolean(value.manual);
  const selected = !manual && hasLocation(value);
  const canSearch = !selected && !manual && query.length >= 2;
  const showResults = open && canSearch;
  const listId = id + '-places';
  const badPlace = !query || (!manual && !selected);
  const badZone = manual && !isValidTimeZone(value.ianaTimezone.trim());

  // Only repeat a selected address below the field if it cannot fit on one line.
  useEffect(() => {
    const field = input.current;
    if (!selected || !field) return;
    const observe = new ResizeObserver(() => setClipped(field.scrollWidth > field.clientWidth));
    observe.observe(field);
    return () => observe.disconnect();
  }, [selected, query]);

  useEffect(() => {
    input.current?.setCustomValidity(badPlace ? tr('Choose a city or enter coordinates manually.') : '');
    zone.current?.setCustomValidity(badZone ? tr('Enter a valid time zone, such as Asia/Kolkata.') : '');
  }, [badPlace, badZone, manual, tr]);

  // Suggestions use the local gazetteer only. Third-party map searches always
  // require an explicit press of the online button, never a typing event.
  useEffect(() => {
    if (!showResults) return;
    const controller = new AbortController();
    const { signal } = controller;
    setBusy(true);
    setOptions([]);
    setHighlight(-1);
    setError('');
    let timeout: number | undefined;
    const timer = window.setTimeout(async () => {
      timeout = window.setTimeout(() => {
        controller.abort();
        setError('Place search is unavailable. Try again or enter coordinates manually.');
        setBusy(false);
      }, online ? 11000 : 5000);
      try {
        const { results, unavailable } = await geocodePlace(query, { local: !online, signal });
        if (signal.aborted) return;
        setOptions(results);
        if (unavailable && results.length) setError('Online search is unavailable. Showing local matches.');
        else if (unavailable) setError('Place search is unavailable. Try again or enter coordinates manually.');
        else if (!results.length) setError('No matches. Try a nearby town or add the state or country.');
      } catch {
        if (!signal.aborted) setError('Place search is unavailable. Try again or enter coordinates manually.');
      } finally {
        window.clearTimeout(timeout);
        if (!signal.aborted) setBusy(false);
      }
    }, online ? 0 : 220);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [showResults, value.placeName, query, online, attempt]);

  function dismiss() {
    setOpen(false);
    setOnline(false);
    setOptions([]);
    setHighlight(-1);
    setError('');
    setBusy(false);
  }

  function update(place: PlaceDraft) {
    setInvalid(false);
    setZoneInvalid(false);
    onChange(place);
  }

  function choose(item: GeocodeResult) {
    dismiss();
    update(selectedPlace(item));
    if (window.matchMedia('(pointer: coarse)').matches) input.current?.blur();
  }

  function keyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || manual) return;
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      dismiss();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!canSearch) return;
      e.preventDefault();
      setOpen(true);
      if (!options.length) return;
      const index = e.key === 'ArrowDown' ? (highlight + 1) % options.length
        : highlight <= 0 ? options.length - 1 : highlight - 1;
      setHighlight(index);
      document.getElementById(listId + '-' + index)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && !selected) {
      e.preventDefault();
      if (showResults && options.length) choose(options[Math.max(highlight, 0)]);
      else if (canSearch) {
        setOpen(true);
        setOnline(false);
        if (!busy) setAttempt(n => n + 1);
      } else setInvalid(true);
    }
  }

  const inputId = id + '-place';
  const toggleManual = () => {
    dismiss();
    if (manual) {
      update(hasLocation(value) ? { ...value, manual: false } : { ...emptyPlace, placeName: value.placeName });
    } else {
      update({ ...value, manual: true });
    }
  };

  return (
    <div className="min-w-0" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) dismiss();
    }}>
      <label htmlFor={inputId} className={labelClass}>{tr(id === 'birth' ? 'Birth Place' : 'Place')}</label>
      <div className="relative">
        <MapPin aria-hidden className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-parchment-muted" />
        <input
          id={inputId} ref={input} type="text" autoComplete="off" spellCheck={false} required maxLength={200}
          role={manual ? undefined : 'combobox'} aria-autocomplete={manual ? undefined : 'list'}
          aria-expanded={manual ? undefined : showResults && options.length > 0}
          aria-controls={showResults && options.length ? listId : undefined}
          aria-activedescendant={showResults && highlight >= 0 ? listId + '-' + highlight : undefined}
          aria-invalid={invalid && badPlace} aria-describedby={inputId + '-help'}
          value={value.placeName} title={selected ? query : undefined}
          onChange={e => {
            dismiss();
            update({ ...(manual ? value : emptyPlace), placeName: e.target.value });
            setOpen(!manual);
          }}
          onFocus={() => { if (canSearch) setOpen(true); }}
          onClick={() => { if (canSearch) setOpen(true); }}
          onKeyDown={keyDown}
          onInvalid={event => {
            event.preventDefault();
            const field = event.currentTarget;
            if (field.form?.querySelector('input:invalid') === field) {
              setInvalid(true);
              setOpen(canSearch);
              field.focus();
            }
          }}
          placeholder={tr('Search for a city or town')}
          className={fieldClass + ' scroll-mt-24 pl-9 pr-10'}
        />
        {value.placeName && (
          <button type="button" aria-label={tr('Clear place')} onMouseDown={e => e.preventDefault()} onClick={() => {
            dismiss();
            update(emptyPlace);
            input.current?.focus();
          }} className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-lg text-parchment-muted hover:text-parchment-accent">
            <X aria-hidden className="h-4 w-4" />
          </button>
        )}
      </div>
      <div id={inputId + '-help'} aria-live="polite">
        {invalid && badPlace ? (
          <p className="mt-1.5 text-xs text-[#a22e21]">{tr('Choose a city or enter coordinates manually.')}</p>
        ) : selected ? (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-[#ccdfd5] bg-[#f1f8f3] px-2.5 py-2 text-xs text-[#24573d]">
            <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 break-words">
              <span className="sr-only">{tr('Place selected')}</span>
              {clipped && <p className="mb-0.5 font-semibold">{query}</p>}
              <p className="tabular-nums">{Number(value.latitude).toFixed(4)}°, {Number(value.longitude).toFixed(4)}° · {value.ianaTimezone}</p>
            </div>
          </div>
        ) : !manual && !showResults ? (
          <p className="mt-1.5 text-xs text-parchment-muted">{tr('Type at least 2 letters, then choose a place.')}</p>
        ) : null}
        {showResults && busy && (
          <p className="mt-2 flex items-center gap-2 text-xs text-parchment-secondary">
            <LoaderCircle aria-hidden className="h-4 w-4 animate-spin" /> {tr('Searching for places…')}
          </p>
        )}
        {showResults && error && <p className="mt-1.5 text-xs text-parchment-secondary">{tr(error)}</p>}
      </div>
      {showResults && (
        <div className="mt-1.5">
          {options.length > 0 && (
            <ul id={listId} role="listbox" aria-label={tr('Choose a place from the list.')}
              className="max-h-52 scroll-py-1 overflow-y-auto overscroll-contain rounded-xl border border-[#ddcbb8] bg-parchment-card shadow-sm">
              {options.map((item, i) => {
                const [city, ...region] = item.placeName.split(', ');
                return (
                  <li id={listId + '-' + i} key={i} role="option" aria-selected={highlight === i}
                    onMouseDown={e => e.preventDefault()} onClick={() => choose(item)}
                    className="flex cursor-pointer items-start gap-2 border-b px-3 py-2 last:border-b-0 hover:bg-[#fbf1e4] aria-selected:bg-[#f9ead7]">
                    <MapPin aria-hidden className="mt-1 h-4 w-4 shrink-0 text-parchment-accent" />
                    <div className="min-w-0 break-words">
                      <div className="text-sm font-semibold text-parchment-ink">{city}</div>
                      <div className="text-xs text-parchment-secondary">{region.join(', ') || item.ianaTimezone}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
            {/* WebKit can blur the input before a button receives its click. */}
            <button type="button" disabled={online && busy} onMouseDown={e => e.preventDefault()}
              onClick={() => { setOnline(true); setAttempt(n => n + 1); input.current?.focus(); }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded text-xs font-semibold text-parchment-accent hover:underline disabled:opacity-60">
              <Globe2 aria-hidden className="h-3.5 w-3.5" />{tr('Search online')}
            </button>
            <span className="text-[11px] text-parchment-muted">
              {options.some(item => item.source === 'nominatim') ? (
                <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">© OpenStreetMap contributors</a>
              ) : options.some(item => item.source === 'google-maps') ? 'Google Maps' : (
                <a href="https://www.geonames.org/" rel="noreferrer" target="_blank">GeoNames</a>
              )}
            </span>
          </div>
          <p className="text-xs text-parchment-muted">{tr('Searching online sends just the place name to the map service.')}</p>
        </div>
      )}
      <button type="button" aria-expanded={manual} aria-controls={id + '-coordinates'}
        onMouseDown={e => e.preventDefault()} onClick={toggleManual}
        className="mt-1 flex min-h-8 items-center gap-1.5 rounded text-xs font-medium text-parchment-accent hover:underline">
        <ChevronDown aria-hidden className={'h-4 w-4 shrink-0 transition-transform ' + (manual ? 'rotate-180' : '')} />
        {tr(manual ? 'Manual location' : selected ? 'Edit coordinates' : 'Enter coordinates manually')}
      </button>
      <div id={id + '-coordinates'} hidden={!manual}>
        {manual && (
          <div className="mt-2 space-y-3 rounded-xl border bg-parchment-page/60 p-3">
            <div className="grid grid-cols-2 gap-2">
              {(['latitude', 'longitude'] as const).map(key => {
                const lat = key === 'latitude';
                return (
                  <div className="min-w-0" key={key}>
                    <label htmlFor={id + '-' + key} className={labelClass}>{tr(lat ? 'Latitude' : 'Longitude')}</label>
                    <input id={id + '-' + key} required type="number" step="any" min={lat ? -90 : -180} max={lat ? 90 : 180}
                      value={value[key]} onChange={e => update({ ...value, [key]: e.target.value })}
                      placeholder={lat ? '17.3850' : '78.4867'} className={fieldClass} />
                  </div>
                );
              })}
            </div>
            <div>
              <label htmlFor={id + '-timezone'} className={labelClass}>
                {tr('Timezone (IANA)')}
                <InfoTip title={tr('Historical Timezone (IANA)')} description={tr('Standard region timezone name (such as Asia/Kolkata or America/New_York). Automatically resolves historical Daylight Saving and War Time offsets for the birth date.')} />
              </label>
              <input ref={zone} id={id + '-timezone'} required type="text" autoComplete="off" list={id + '-zones'}
                placeholder="Asia/Kolkata" className={fieldClass}
                value={value.ianaTimezone} onChange={e => update({ ...value, ianaTimezone: e.target.value })}
                onInvalid={() => setZoneInvalid(true)} onBlur={() => setZoneInvalid(badZone)}
                aria-invalid={zoneInvalid && badZone} />
              <datalist id={id + '-zones'}>{timeZones.map(tz => <option value={tz} key={tz} />)}</datalist>
              {zoneInvalid && badZone && <p role="alert" className="mt-1.5 text-xs text-[#a22e21]">{tr('Enter a valid time zone, such as Asia/Kolkata.')}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
