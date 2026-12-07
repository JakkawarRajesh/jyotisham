'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Database,
  Download,
  FileText,
  History,
  MapPin,
  Search,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
} from 'lucide-react';
import {
  RASHIS,
  getNamakaranaNameSuggestions,
  type AyanamsaMode,
  type CalculationConfig,
  type ChartSnapshot,
  type GeocodeResult,
  type HouseSystemMode,
  type NodeMode,
} from '@jyotisham/contracts';
import {
  calculateChart,
  deleteSavedChart,
  fetchChartById,
  fetchHealth,
  geocodePlace,
  getPdfDownloadUrl,
  listSavedCharts,
  type ChartListItem,
  type HealthResponse,
} from '../lib/api';
import {
  KundaliSvgChart,
  type KundaliChartTab,
  type KundaliStyle,
} from '../components/KundaliSvgChart';
import { DashaExplorer } from '../components/DashaExplorer';
import {
  RuleInspectorDrawer,
  type InspectorTarget,
} from '../components/RuleInspectorDrawer';
import { PhalitaBlueprint } from '../components/PhalitaBlueprint';
import { StrengthAndYogas } from '../components/StrengthAndYogas';
import { InfoTip } from '../components/InfoTip';
import { HomeWelcomeView } from '../components/HomeWelcomeView';

const CHART_TABS: Array<{ id: KundaliChartTab; label: string }> = [
  { id: 'D1', label: 'Rashi (D1)' },
  { id: 'D9', label: 'Navamsha (D9)' },
  { id: 'D10', label: 'Dashamsha (D10)' },
  { id: 'D24', label: 'Siddhamsa (D24)' },
  { id: 'D7', label: 'Saptamsha (D7)' },
  { id: 'BHAVA', label: 'Bhava Chalita' },
];

function toSanskritRashi(englishName: string): string {
  return RASHIS.find((r) => r.englishName === englishName)?.sanskritName ?? englishName;
}

function resolveJanmaRashi(snap: ChartSnapshot): {
  name: string;
  sanskritName: string;
  index: number;
} {
  if (snap.panchanga.janmaRashi) {
    return snap.panchanga.janmaRashi;
  }
  const moon = snap.grahas.find((g) => g.planet === 'Moon');
  const moonRashi = moon ? RASHIS[moon.rashiIndex - 1] : undefined;
  if (moonRashi) {
    return {
      name: moonRashi.englishName,
      sanskritName: moonRashi.sanskritName,
      index: moonRashi.index,
    };
  }
  return {
    name: snap.lagna.rashi,
    sanskritName: toSanskritRashi(snap.lagna.rashi),
    index: snap.lagna.rashiIndex,
  };
}

export default function HoraWorkspacePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [savedCharts, setSavedCharts] = useState<ChartListItem[]>([]);
  const [snapshot, setSnapshot] = useState<ChartSnapshot | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Birth input state (empty by default with clear placeholders)
  const [fullName, setFullName] = useState('');
  const [janmaNama, setJanmaNama] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [ianaTimezone, setIanaTimezone] = useState('');

  // Place search
  const [placeResults, setPlaceResults] = useState<GeocodeResult[]>([]);
  const [searchingPlace, setSearchingPlace] = useState(false);

  // Calculation config
  const [ayanamsa, setAyanamsa] = useState<AyanamsaMode>('LAHIRI');
  const [nodeType, setNodeType] = useState<NodeMode>('TRUE');
  const [houseSystem, setHouseSystem] = useState<HouseSystemMode>('WHOLE_SIGN');
  const [dashaYearDays, setDashaYearDays] = useState<365.2425 | 360>(365.2425);
  const [includeRahuKetuAspects, setIncludeRahuKetuAspects] = useState(true);

  // UI View state
  const [chartTab, setChartTab] = useState<KundaliChartTab>('D1');
  const [styleMode, setStyleMode] = useState<KundaliStyle>('SOUTH');
  const [inspectorTarget, setInspectorTarget] = useState<InspectorTarget>(null);
  const [calculating, setCalculating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchHealth().then(setHealth).catch(() => setHealth(null));
    listSavedCharts().then(setSavedCharts).catch(() => setSavedCharts([]));
  }, []);

  async function handleSearchPlace() {
    if (!placeName.trim()) return;
    setSearchingPlace(true);
    try {
      const results = await geocodePlace(placeName);
      setPlaceResults(results);
    } catch {
      setPlaceResults([]);
    } finally {
      setSearchingPlace(false);
    }
  }

  function applyPlace(item: GeocodeResult) {
    setPlaceName(item.placeName);
    setLatitude(item.latitude.toFixed(6));
    setLongitude(item.longitude.toFixed(6));
    setIanaTimezone(item.ianaTimezone);
    setPlaceResults([]);
  }

  async function runChartCalculation(params: {
    id?: string;
    fullName: string;
    janmaNama?: string;
    birthDate: string;
    birthTime: string;
    placeName: string;
    latitude: string;
    longitude: string;
    ianaTimezone: string;
  }) {
    setCalculating(true);
    setErrorMsg(null);
    try {
      const normalizedTime =
        params.birthTime.length === 5 ? `${params.birthTime}:00` : params.birthTime;
      const config: CalculationConfig = {
        ayanamsa,
        nodeType,
        houseSystem,
        dashaYearDays,
        includeRahuKetuAspects,
      };
      const result = await calculateChart(
        {
          ...(params.id ? { id: params.id } : {}),
          fullName: params.fullName.trim(),
          ...(params.janmaNama?.trim() ? { janmaNama: params.janmaNama.trim() } : {}),
          birthDate: params.birthDate,
          birthTime: normalizedTime,
          placeName: params.placeName.trim(),
          latitude: Number.parseFloat(params.latitude),
          longitude: Number.parseFloat(params.longitude),
          ianaTimezone: params.ianaTimezone.trim(),
        },
        config,
      );
      setSnapshot(result);
      setInspectorTarget(null);
      const summaryItem: ChartListItem = {
        id: result.id,
        fullName: result.birthInput.fullName,
        ...(result.birthInput.janmaNama ? { janmaNama: result.birthInput.janmaNama } : {}),
        birthDate: result.birthInput.birthDate,
        placeName: result.birthInput.placeName,
        lagnaRashi: result.lagna.rashi,
        createdAt: result.createdAt,
      };
      setSavedCharts((prev) => [summaryItem, ...prev.filter((c) => c.id !== result.id)]);
      listSavedCharts()
        .then((charts) => {
          setSavedCharts((prev) => {
            const seen = new Set(charts.map((c) => c.id));
            const extras = prev.filter((c) => c.id === result.id && !seen.has(c.id));
            return [...extras, ...charts];
          });
        })
        .catch(() => undefined);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to compute natal chart');
    } finally {
      setCalculating(false);
    }
  }

  async function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    await runChartCalculation({
      fullName,
      janmaNama,
      birthDate,
      birthTime,
      placeName,
      latitude,
      longitude,
      ianaTimezone,
    });
  }

  async function handleCalculateCurrent() {
    if (
      !fullName.trim() ||
      !birthDate ||
      !birthTime ||
      !placeName.trim() ||
      !latitude ||
      !longitude ||
      !ianaTimezone.trim()
    ) {
      formRef.current?.reportValidity();
      nameInputRef.current?.focus();
      return;
    }
    await runChartCalculation({
      fullName,
      janmaNama,
      birthDate,
      birthTime,
      placeName,
      latitude,
      longitude,
      ianaTimezone,
    });
  }

  function handleClearForm() {
    setFullName('');
    setJanmaNama('');
    setBirthDate('');
    setBirthTime('');
    setPlaceName('');
    setLatitude('');
    setLongitude('');
    setIanaTimezone('');
    setPlaceResults([]);
    setErrorMsg(null);
  }

  async function handleDeleteSaved(chartId: string) {
    setDeletingId(chartId);
    setErrorMsg(null);
    try {
      await deleteSavedChart(chartId);
      setSavedCharts((prev) => prev.filter((item) => item.id !== chartId));
      if (snapshot?.id === chartId) {
        setSnapshot(null);
        setInspectorTarget(null);
      }
      listSavedCharts().then(setSavedCharts).catch(() => undefined);
    } catch (err) {
      if (err instanceof Error && err.message.toLowerCase().includes('not found')) {
        setSavedCharts((prev) => prev.filter((item) => item.id !== chartId));
        if (snapshot?.id === chartId) {
          setSnapshot(null);
          setInspectorTarget(null);
        }
        listSavedCharts().then(setSavedCharts).catch(() => undefined);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to delete saved chart');
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleRunExampleChart() {
    const preset = {
      id: 'example_udaharana_kundali',
      fullName: 'Example Kundali',
      birthDate: '1994-08-19',
      birthTime: '07:42:00',
      placeName: 'Hyderabad, Telangana, India',
      latitude: '17.385000',
      longitude: '78.486700',
      ianaTimezone: 'Asia/Kolkata',
    };
    setFullName(preset.fullName);
    setJanmaNama('');
    setBirthDate(preset.birthDate);
    setBirthTime(preset.birthTime);
    setPlaceName(preset.placeName);
    setLatitude(preset.latitude);
    setLongitude(preset.longitude);
    setIanaTimezone(preset.ianaTimezone);
    await runChartCalculation(preset);
  }

  async function handleLoadSaved(chartId: string) {
    setCalculating(true);
    setErrorMsg(null);
    try {
      const loaded = await fetchChartById(chartId);
      setSnapshot(loaded);
      setFullName(loaded.birthInput.fullName);
      setJanmaNama(loaded.birthInput.janmaNama ?? '');
      setBirthDate(loaded.birthInput.birthDate);
      setBirthTime(loaded.birthInput.birthTime);
      setPlaceName(loaded.birthInput.placeName);
      setLatitude(loaded.birthInput.latitude.toFixed(6));
      setLongitude(loaded.birthInput.longitude.toFixed(6));
      setIanaTimezone(loaded.birthInput.ianaTimezone);
      setAyanamsa(loaded.config.ayanamsa);
      setNodeType(loaded.config.nodeType);
      setHouseSystem(loaded.config.houseSystem);
      setDashaYearDays(loaded.config.dashaYearDays === 360 ? 360 : 365.2425);
      setIncludeRahuKetuAspects(loaded.config.includeRahuKetuAspects ?? true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load chart');
    } finally {
      setCalculating(false);
    }
  }

  const selectedPlanetName =
    inspectorTarget?.type === 'planet' ? inspectorTarget.planet : null;
  const janmaRashi = snapshot ? resolveJanmaRashi(snapshot) : null;
  const suggestedNames = snapshot
    ? snapshot.panchanga.suggestedNames && snapshot.panchanga.suggestedNames.length > 0
      ? snapshot.panchanga.suggestedNames
      : getNamakaranaNameSuggestions(snapshot.panchanga.birthPadaSyllable)
    : [];

  return (
    <div className="min-h-screen bg-parchment-page text-parchment-ink lg:flex lg:h-screen lg:flex-col lg:overflow-hidden">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-parchment-card/95 px-3.5 backdrop-blur-sm sm:px-6">
        <button
          type="button"
          onClick={() => {
            setSnapshot(null);
            setInspectorTarget(null);
          }}
          className="flex min-w-0 items-center gap-2 text-left sm:gap-3 focus:outline-none"
          title="Return to overview"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-parchment-accent sm:h-6 sm:w-6"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
          <span className="truncate font-serif text-base font-medium text-parchment-ink sm:text-lg">
            Jyotisha Shastram
          </span>
          <span className="hidden text-xs text-parchment-muted md:inline">
            Brihat Hora · Janma Panchanga
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2.5 text-[11px] sm:gap-4 sm:text-xs">
          <div className="flex items-center gap-1.5 text-parchment-secondary">
            <Compass className="h-4 w-4 shrink-0 text-parchment-muted" strokeWidth={1.5} />
            <span className="font-mono">
              <span className="hidden sm:inline">Ganita: </span>
              {health?.ganita.status === 'online' ? 'Online' : 'Offline'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-parchment-secondary">
            <Database className="h-4 w-4 shrink-0 text-parchment-muted" strokeWidth={1.5} />
            <span className="font-mono">
              {health?.persistence.connected ? (
                <>
                  <span className="hidden sm:inline">MongoDB </span>Connected
                </>
              ) : (
                'Memory Store'
              )}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1520px] flex-col lg:min-h-0 lg:flex-1 lg:flex-row lg:overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-full shrink-0 border-b bg-parchment-card p-4 sm:p-5 lg:h-full lg:w-80 lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-r">
          <form ref={formRef} onSubmit={handleCalculate} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-parchment-ink">Janma Vivara (Birth Details)</h2>
              <div className="flex shrink-0 items-center gap-2.5 text-xs">
                {(fullName || janmaNama || birthDate || birthTime || placeName || latitude || longitude || ianaTimezone) && (
                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="text-parchment-muted transition-colors ease-craft hover:text-parchment-ink"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFullName('Baby Ananya');
                    setJanmaNama('');
                    setBirthDate('2025-11-12');
                    setBirthTime('04:18:00');
                    setPlaceName('Bengaluru, Karnataka, India');
                    setLatitude('12.971600');
                    setLongitude('77.594600');
                    setIanaTimezone('Asia/Kolkata');
                  }}
                  className="font-medium text-parchment-accent hover:underline"
                >
                  Newborn Chart
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                  <span>Full Name (Vyavaharika Nama)</span>
                  <InfoTip
                    title="Vyavaharika Nama (Calling Name)"
                    description="Everyday calling or official name used on school records, Aadhaar, and passports — kept distinct from traditional temple Janma Nama."
                  />
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  required
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="h-9 w-full rounded-lg border bg-parchment-page px-3 text-sm text-parchment-ink placeholder:text-parchment-muted/70 focus:border-parchment-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center justify-between gap-1.5 text-xs text-parchment-secondary">
                  <span className="flex items-center gap-1.5">
                    <span>Janma Nama (Rashi Name)</span>
                    <InfoTip
                      title="Janma Nama / Rashi Nama"
                      description="Traditional birth name starting with the Moon's Nakshatra Pada Akshara, used during temple Sankalpam, pujas, and Janma Patrika records."
                    />
                  </span>
                  <span className="text-[11px] text-parchment-muted">Optional</span>
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={janmaNama}
                  onChange={(e) => setJanmaNama(e.target.value)}
                  placeholder="Optional · Sankalpam / Rashi name"
                  className="h-9 w-full rounded-lg border bg-parchment-page px-3 text-sm text-parchment-ink placeholder:text-parchment-muted/70 focus:border-parchment-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-parchment-secondary">
                    Birth Date
                  </label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2.5 font-mono text-xs text-parchment-ink tabular-nums focus:border-parchment-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-parchment-secondary">
                    Birth Time (24h)
                  </label>
                  <input
                    type="time"
                    step="1"
                    required
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2.5 font-mono text-xs text-parchment-ink tabular-nums focus:border-parchment-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-parchment-secondary">
                  Birth Place
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin
                      className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-parchment-muted"
                      strokeWidth={1.5}
                    />
                    <input
                      type="text"
                      required
                      value={placeName}
                      onChange={(e) => setPlaceName(e.target.value)}
                      placeholder="City, Country"
                      className="h-9 w-full rounded-lg border bg-parchment-page pl-8 pr-3 text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchPlace}
                    disabled={searchingPlace}
                    title="Lookup coordinates and IANA timezone"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-parchment-raised text-parchment-secondary transition-colors ease-craft hover:text-parchment-ink"
                  >
                    <Search className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>

                {placeResults.length > 0 && (
                  <div className="mt-1.5 max-h-40 overflow-y-auto rounded-lg border bg-parchment-card shadow-sm">
                    {placeResults.map((item, idx) => (
                      <button
                        key={`${item.placeName}-${idx}`}
                        type="button"
                        onClick={() => applyPlace(item)}
                        className="block w-full border-b px-3 py-2 text-left text-xs last:border-b-0 hover:bg-parchment-raised"
                      >
                        <div className="truncate font-medium text-parchment-ink">
                          {item.placeName}
                        </div>
                        <div className="font-mono text-[11px] text-parchment-muted tabular-nums">
                          {item.latitude.toFixed(4)}°, {item.longitude.toFixed(4)}° ·{' '}
                          {item.ianaTimezone}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                    <span>Latitude</span>
                    <InfoTip
                      title="Birth Latitude"
                      description="North (+) or South (−) geographic coordinate of birthplace. Automatically filled when you search Birth Place."
                    />
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    min="-90"
                    max="90"
                    required
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="17.3850"
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2.5 font-mono text-xs text-parchment-ink tabular-nums placeholder:text-parchment-muted/70 focus:border-parchment-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                    <span>Longitude</span>
                    <InfoTip
                      title="Birth Longitude"
                      align="right"
                      description="East (+) or West (−) geographic coordinate of birthplace. Used to compute exact Lagna (Ascendant) and local Suryodaya (Sunrise)."
                    />
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    min="-180"
                    max="180"
                    required
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="78.4867"
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2.5 font-mono text-xs text-parchment-ink tabular-nums placeholder:text-parchment-muted/70 focus:border-parchment-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                  <span>Timezone (IANA)</span>
                  <InfoTip
                    title="Historical Timezone (IANA)"
                    description="Standard region timezone name (such as Asia/Kolkata or America/New_York). Automatically resolves historical Daylight Saving and War Time offsets for the birth date."
                  />
                </label>
                <input
                  type="text"
                  required
                  list="iana-timezone-list"
                  value={ianaTimezone}
                  onChange={(e) => setIanaTimezone(e.target.value)}
                  placeholder="Asia/Kolkata"
                  className="h-9 w-full rounded-lg border bg-parchment-page px-3 font-mono text-xs text-parchment-ink placeholder:text-parchment-muted/70 focus:border-parchment-accent focus:outline-none"
                />
                <datalist id="iana-timezone-list">
                  <option value="Asia/Kolkata" />
                  <option value="Asia/Colombo" />
                  <option value="Asia/Kathmandu" />
                  <option value="Asia/Dubai" />
                  <option value="Asia/Singapore" />
                  <option value="Europe/London" />
                  <option value="America/New_York" />
                  <option value="America/Los_Angeles" />
                  <option value="Australia/Sydney" />
                </datalist>
              </div>
            </div>

            {/* Ganita Niyama */}
            <div className="border-t pt-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-parchment-ink">
                  <SlidersHorizontal className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                  <span>Ganita Niyama (Jyotisha Setup)</span>
                </div>
                <InfoTip
                  title="Ganita Niyama"
                  align="right"
                  description="Astronomical calculation standards persisted with every chart so planetary degrees and Dashas remain 100% reproducible."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                    <span>Ayanamsha</span>
                    <InfoTip
                      title="Ayanamsha (Precession Offset)"
                      description="The angular shift between Western tropical and Vedic Nirayana (sidereal) zodiacs. Chitra Paksha (Lahiri) is the official Indian standard."
                    />
                  </label>
                  <select
                    value={ayanamsa}
                    onChange={(e) => setAyanamsa(e.target.value as AyanamsaMode)}
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2 text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
                  >
                    <option value="LAHIRI">Lahiri (Chitra)</option>
                    <option value="RAMAN">B.V. Raman</option>
                    <option value="KP">KP Siddhanta</option>
                    <option value="TRUE_CHITRA">True Chitra</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                    <span>Rahu–Ketu</span>
                    <InfoTip
                      title="Rahu–Ketu Node Model"
                      align="right"
                      description="Sphuta (True Node) tracks the Moon's exact instantaneous orbital node; Madhyama (Mean Node) uses its smoothed average motion."
                    />
                  </label>
                  <select
                    value={nodeType}
                    onChange={(e) => setNodeType(e.target.value as NodeMode)}
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2 text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
                  >
                    <option value="TRUE">Sphuta (True)</option>
                    <option value="MEAN">Madhyama</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                    <span>Bhava Paddhati</span>
                    <InfoTip
                      title="Bhava Paddhati (House Division)"
                      description="Rashi Samana (Whole Sign) sets each zodiac sign as one Bhava from Lagna. Sripati Paddhati trisects quadrants for Bhava Chalita cusps."
                    />
                  </label>
                  <select
                    value={houseSystem}
                    onChange={(e) => setHouseSystem(e.target.value as HouseSystemMode)}
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2 text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
                  >
                    <option value="WHOLE_SIGN">Rashi Samana</option>
                    <option value="SRIPATI">Sripati</option>
                    <option value="EQUAL">Bhava Samana</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs text-parchment-secondary">
                    <span>Dasha Varsha</span>
                    <InfoTip
                      title="Dasha Year Length"
                      align="right"
                      description="Saura Varsha uses the 365.2425-day Gregorian solar year (default); Savana Varsha uses a classical 360-day year."
                    />
                  </label>
                  <select
                    value={String(dashaYearDays)}
                    onChange={(e) =>
                      setDashaYearDays(Number(e.target.value) === 360 ? 360 : 365.2425)
                    }
                    className="h-9 w-full rounded-lg border bg-parchment-page px-2 font-mono text-xs text-parchment-ink focus:border-parchment-accent focus:outline-none"
                  >
                    <option value="365.2425">Saura 365.24d</option>
                    <option value="360">Savana 360d</option>
                  </select>
                </div>
              </div>

              <label className="mt-3 flex cursor-pointer items-center justify-between rounded-lg border bg-parchment-page px-3 py-2 text-xs text-parchment-secondary">
                <span className="flex items-center gap-1.5">
                  <span>Rahu–Ketu 5th & 9th Drishti</span>
                  <InfoTip
                    title="Chaya Graha Special Aspects"
                    description="Per BPHS convention, toggles whether Rahu and Ketu cast full 5th and 9th house Parashara aspects in addition to the 7th."
                  />
                </span>
                <input
                  type="checkbox"
                  checked={includeRahuKetuAspects}
                  onChange={(e) => setIncludeRahuKetuAspects(e.target.checked)}
                  className="h-4 w-4 accent-[#9a3412]"
                />
              </label>
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-[#b91c1c]/25 bg-[#b91c1c]/5 p-3 text-xs text-[#b91c1c]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={calculating}
              className="h-10 w-full rounded-lg bg-parchment-accent px-4 text-sm font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
            >
              {calculating ? 'Computing Kundali' : 'Calculate Janma Kundali'}
            </button>
          </form>

          {/* Saved Charts */}
          <div className="mt-6 border-t pt-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-parchment-secondary">
              <History className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
              <span>Saved Kundalis</span>
            </div>
            {savedCharts.length === 0 ? (
              <p className="text-xs text-parchment-muted">
                No saved snapshots yet
              </p>
            ) : (
              <div className="space-y-1">
                {savedCharts.slice(0, 10).map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-1 rounded-lg transition-colors ease-craft hover:bg-parchment-raised ${
                      snapshot?.id === item.id ? 'bg-parchment-raised font-medium' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSaved(item.id)}
                      className="min-w-0 flex-1 px-2.5 py-2 text-left text-xs"
                    >
                      <div className="truncate text-parchment-ink">{item.fullName}</div>
                      {item.janmaNama && (
                        <div className="truncate text-[11px] text-parchment-secondary">
                          Janma: {item.janmaNama}
                        </div>
                      )}
                      <div className="font-mono text-[11px] text-parchment-muted tabular-nums">
                        {item.birthDate} · {toSanskritRashi(item.lagnaRashi)}
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteSaved(item.id)}
                      aria-label={`Delete ${item.fullName}`}
                      title="Delete saved Kundali"
                      className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-parchment-muted transition-colors ease-craft hover:bg-parchment-card hover:text-[#b91c1c] disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Main Analytical Workspace */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:p-8">
          {!snapshot ? (
            <HomeWelcomeView
              calculating={calculating}
              onCalculateCurrent={handleCalculateCurrent}
              onRunExampleChart={handleRunExampleChart}
            />
          ) : (
            <div className="space-y-6">
              {/* Native Header Strip */}
              <div className="flex flex-col gap-4 rounded-2xl border bg-parchment-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-serif text-3xl font-normal text-parchment-ink">
                      {snapshot.birthInput.fullName}
                    </h1>
                    <span className="rounded-md border bg-parchment-page px-2 py-0.5 text-xs text-parchment-secondary">
                      Vyavaharika Nama
                    </span>
                    {snapshot.birthInput.janmaNama && (
                      <span className="rounded-md border border-parchment-accent/30 bg-parchment-accent/10 px-2.5 py-0.5 text-xs font-medium text-parchment-accent">
                        Janma Nama: {snapshot.birthInput.janmaNama}
                      </span>
                    )}
                    {snapshot.isMinor && (
                      <span className="rounded-md bg-[#15803d]/10 px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
                        Minor-Safe Developmental Mode
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-parchment-secondary tabular-nums">
                    <span>
                      {snapshot.birthInput.birthDate} {snapshot.birthInput.birthTime} (
                      {snapshot.birthInput.ianaTimezone})
                    </span>
                    <span>{snapshot.birthInput.placeName}</span>
                    <span>
                      JD_UT {snapshot.julianDayUt.toFixed(5)} · {snapshot.config.ayanamsa}
                    </span>
                  </div>
                  {snapshot.highLatitudeWarning && (
                    <p className="mt-2 text-xs text-parchment-accent">
                      {snapshot.highLatitudeWarning}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    href={getPdfDownloadUrl(snapshot.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-parchment-accent px-4 text-xs font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.5} />
                    <span>Janma Patrika PDF</span>
                  </a>
                </div>
              </div>

              {/* Primary Visual Grid: Interactive SVG Kundali (2/3) + Janma Panchanga (1/3) */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-2xl border bg-parchment-card p-4 sm:p-6 xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                    <div className="flex flex-wrap gap-1 rounded-xl border bg-parchment-raised p-1">
                      {CHART_TABS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setChartTab(t.id)}
                          className={`h-8 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ease-craft ${
                            chartTab === t.id
                              ? 'bg-parchment-card text-parchment-ink shadow-sm'
                              : 'text-parchment-secondary hover:text-parchment-ink'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex shrink-0 rounded-xl border bg-parchment-raised p-1">
                      {(
                        [
                          { id: 'SOUTH', label: 'South' },
                          { id: 'NORTH', label: 'North' },
                          { id: 'EAST', label: 'East' },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setStyleMode(mode.id)}
                          className={`h-8 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ease-craft ${
                            styleMode === mode.id
                              ? 'bg-parchment-card text-parchment-ink shadow-sm'
                              : 'text-parchment-secondary hover:text-parchment-ink'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col items-center">
                    <KundaliSvgChart
                      snapshot={snapshot}
                      chartType={chartTab}
                      styleMode={styleMode}
                      selectedPlanet={selectedPlanetName}
                      onSelectPlanet={(planet) =>
                        setInspectorTarget({ type: 'planet', planet })
                      }
                      onSelectHouse={(house, rashiIndex) =>
                        setInspectorTarget({ type: 'house', house, rashiIndex })
                      }
                    />
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[11px] text-parchment-muted">
                      <span>[R] Vakri</span>
                      <span>[C] Astangata</span>
                      <span>[↑] Uchcha</span>
                      <span>[↓] Neecha</span>
                      <span>[V] Vargottama</span>
                      <InfoTip
                        title="Graha State Indicators"
                        align="right"
                        description="Vakri (R): Retrograde motion. Astangata (C): Combust near the Sun. Uchcha (↑): Exalted sign. Neecha (↓): Debilitated sign. Vargottama (V): Same Rashi in both D1 and D9."
                      />
                    </div>
                  </div>
                </div>

                {/* Janma Panchanga & Namakarana */}
                <div className="flex flex-col justify-between rounded-2xl border bg-parchment-card p-4 sm:p-6 xl:col-span-5">
                  <div>
                    <div className="flex items-center justify-between border-b pb-4">
                      <div>
                        <h2 className="font-serif text-2xl font-normal text-parchment-ink">
                          Janma Panchanga
                        </h2>
                        <p className="mt-0.5 text-xs text-parchment-secondary">
                          Suryodaya Vara, Tithi & Namakarana Aksharas
                        </p>
                      </div>
                      <Sun className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
                    </div>

                    <dl className="mt-4 divide-y text-sm">
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>Vara (Day)</span>
                          <InfoTip
                            title="Vedic Vara (Sunrise Boundary)"
                            description="A Vedic weekday runs from Suryodaya (sunrise) to the next sunrise. Births between midnight and sunrise belong to the previous weekday (D−1)."
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {snapshot.panchanga.vara.sanskritName} ({snapshot.panchanga.vara.name})
                          {snapshot.panchanga.vara.adjustedForSunrise && (
                            <span className="ml-2 rounded bg-parchment-accent/10 px-1.5 py-0.5 text-[11px] text-parchment-accent">
                              Pre-Suryodaya D−1
                            </span>
                          )}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>Tithi</span>
                          <InfoTip
                            title="Janma Tithi (Lunar Day)"
                            description="Each Tithi represents a 12° angular separation between Moon and Sun across Shukla Paksha (waxing 1–15) and Krishna Paksha (waning 16–30)."
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {snapshot.panchanga.tithi.paksha} {snapshot.panchanga.tithi.name} (#
                          {snapshot.panchanga.tithi.number})
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>Janma Rashi</span>
                          <InfoTip
                            title="Janma Rashi (Moon Sign)"
                            description="The Moon's sidereal Rashi at birth. Paired with the Nakshatra Pada syllable so temple Sankalpam can invoke the exact birth sign."
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {janmaRashi?.sanskritName} ({janmaRashi?.name})
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>Janma Nakshatra</span>
                          <InfoTip
                            title="Nakshatra & Pada"
                            description="The Moon's 13°20' lunar mansion at birth (1 of 27), divided into 4 Padas of 3°20' each. Sets the starting Vimshottari Dasha lord."
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {snapshot.panchanga.nakshatra.name} · Pada{' '}
                          {snapshot.panchanga.nakshatra.pada} ({snapshot.panchanga.nakshatra.lord})
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>Gana & Nadi</span>
                          <InfoTip
                            title="Gana & Nadi"
                            description="Classical Nakshatra temperament (Deva, Manushya, Rakshasa) and constitutional Nadi (Adi, Madhya, Antya) used in Ashtakoota matching."
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {snapshot.panchanga.nakshatra.gana} · {snapshot.panchanga.nakshatra.nadi}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>Nitya Yoga</span>
                          <InfoTip
                            title="Nitya Yoga"
                            description="One of 27 lunisolar divisions derived from the combined sidereal longitudes of Sun and Moon."
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {snapshot.panchanga.nityaYoga.name} (#{snapshot.panchanga.nityaYoga.index})
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>Karana</span>
                          <InfoTip
                            title="Karana (Half-Tithi)"
                            description="Half of a Tithi (6° Sun–Moon separation), cycling through 7 movable and 4 fixed Karanas."
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {snapshot.panchanga.karana.name} (#{snapshot.panchanga.karana.index})
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 space-y-3 rounded-xl border bg-parchment-page p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-parchment-muted">
                          <span>Namakarana Aksharas ({snapshot.panchanga.nakshatra.name})</span>
                          <InfoTip
                            title="108-Pada Namakarana Tradition"
                            description="The 360° zodiac has 27 Nakshatras × 4 Padas = 108 quarters, each mapped to a phonetic Sanskrit sound (Akshara). The highlighted sound matches the native's Birth Pada."
                          />
                        </div>
                        <span className="font-mono text-[11px] font-medium text-parchment-accent">
                          Pada {snapshot.panchanga.nakshatra.pada} · &ldquo;{snapshot.panchanga.birthPadaSyllable}&rdquo;
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {snapshot.panchanga.namakaranaSyllables.map((syl, idx) => {
                          const isBirthPada = idx + 1 === snapshot.panchanga.nakshatra.pada;
                          return (
                            <div
                              key={`${syl}-${idx}`}
                              className={`rounded-lg border px-2 py-2 text-center ${
                                isBirthPada
                                  ? 'border-parchment-accent bg-parchment-accent/10 text-parchment-accent'
                                  : 'bg-parchment-card text-parchment-secondary'
                              }`}
                            >
                              <div className="font-mono text-[10px] opacity-75">P{idx + 1}</div>
                              <div className="mt-0.5 text-sm font-medium">{syl}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                        <div className="rounded-lg border bg-parchment-card p-2.5">
                          <div className="text-[11px] font-medium text-parchment-accent">
                            Janma Nama (Rashi Name)
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-parchment-ink">
                            {snapshot.birthInput.janmaNama
                              ? snapshot.birthInput.janmaNama
                              : `Starts with "${snapshot.panchanga.birthPadaSyllable}"`}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-parchment-muted">
                            Used in temple Sankalpam, pujas &amp; Janma Patrika ({janmaRashi?.sanskritName} Rashi).
                          </p>
                        </div>
                        <div className="rounded-lg border bg-parchment-card p-2.5">
                          <div className="text-[11px] font-medium text-parchment-secondary">
                            Vyavaharika Nama (Calling)
                          </div>
                          <div className="mt-0.5 truncate text-xs font-medium text-parchment-ink">
                            {snapshot.birthInput.fullName}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-parchment-muted">
                            Everyday official name for school, Aadhaar &amp; passports.
                          </p>
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-parchment-muted">
                          Sample birth names for &ldquo;{snapshot.panchanga.birthPadaSyllable}&rdquo; ({snapshot.panchanga.nakshatra.name} Pada {snapshot.panchanga.nakshatra.pada}):
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {suggestedNames.map((name) => (
                            <span
                              key={name}
                              className="rounded-md border bg-parchment-card px-2 py-0.5 text-xs font-medium text-parchment-ink"
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      </div>

                      <p className="border-t pt-2.5 text-[11px] leading-relaxed text-parchment-secondary">
                        <span className="font-medium text-parchment-ink">Why it matters (Manas &amp; Nada):</span>{' '}
                        Moon governs the mind (Manas) and sound carries subtle resonance (Nada). Aligning the birth Akshara (&ldquo;{snapshot.panchanga.birthPadaSyllable}&rdquo;) harmonizes mental temperament and lets a priest recognize {janmaRashi?.sanskritName} Rashi during temple Sankalpam.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4 font-mono text-xs tabular-nums">
                    <div className="flex items-center gap-2 text-parchment-secondary">
                      <Sunrise className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                      <span>Suryodaya {snapshot.sunrise.slice(11, 19)}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2 text-parchment-secondary">
                      <Sunset className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                      <span>Suryastamaya {snapshot.sunset.slice(11, 19)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Graha Sthiti, Shadbala, Ashtakavarga, Yogas */}
              <StrengthAndYogas
                snapshot={snapshot}
                onSelectPlanet={(planet) => setInspectorTarget({ type: 'planet', planet })}
                onSelectYoga={(yogaId) => setInspectorTarget({ type: 'yoga', yogaId })}
              />

              {/* Interactive Dasha Explorer */}
              <DashaExplorer snapshot={snapshot} />

              {/* Grounded Phalita Life Blueprint */}
              <PhalitaBlueprint
                snapshot={snapshot}
                geminiEnabled={Boolean(health?.geminiEnabled)}
                onInspectCitation={(citation) =>
                  setInspectorTarget({ type: 'citation', citation })
                }
              />

              {/* Reproducibility Footer */}
              <footer className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-parchment-card px-5 py-3 font-mono text-xs text-parchment-muted tabular-nums">
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4" strokeWidth={1.5} />
                  Snapshot ID: {snapshot.id}
                </span>
                <span>
                  Config: {snapshot.config.ayanamsa} / {snapshot.config.nodeType} /{' '}
                  {snapshot.config.houseSystem} / {snapshot.config.dashaYearDays}d
                </span>
              </footer>
            </div>
          )}
        </main>
      </div>

      {/* Sliding Classical Rule Inspector Drawer */}
      {snapshot && (
        <RuleInspectorDrawer
          snapshot={snapshot}
          target={inspectorTarget}
          onClose={() => setInspectorTarget(null)}
        />
      )}
    </div>
  );
}
