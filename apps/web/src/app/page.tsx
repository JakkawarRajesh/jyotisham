'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Compass,
  Download,
  HardDrive,
  History,
  Orbit,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Users,
} from 'lucide-react';
import {
  RASHIS,
  getBirthOffsets,
  isValidTimeZone,
  EXAMPLE_CHART_NAMES,
  NEWBORN_CHART_NAMES,
  chartDisplayName,
  localizeSyllable,
  localizeSuggestedName,
  getNamakaranaNameSuggestions,
  type AyanamsaMode,
  type CalculationConfig,
  type ChartSnapshot,
  type HouseSystemMode,
  type NodeMode,
} from '@jyotisham/contracts';
import {
  calculateChart,
  deleteSavedChart,
  fetchHealth,
  getPdfDownloadUrl,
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
import { PlaceField, emptyPlace, hasLocation, selectedPlace, type PlaceDraft } from '../components/PlaceField';
import { InfoTip } from '../components/InfoTip';
import { HomeWelcomeView } from '../components/HomeWelcomeView';
import { Landing, Lotus, type Destination } from '../components/landing/Landing';
import { copy } from '../components/landing/copy';
import { guide } from '../components/landing/guide';
import { VitalKundaliOverview } from '../components/VitalKundaliOverview';
import { GrahaEmblem, RashiEmblem, TithiMoonPhase } from '../components/VedicSymbols';
import { GocharaView } from '../components/GocharaView';
import { KundaliMilanView } from '../components/KundaliMilanView';
import { MuhurthaFinder } from '../components/MuhurthaFinder';
import { APP_LANGUAGES, useLanguage } from '../i18n';
import { chartLabels } from '../components/chartLabels';
import { readingHelp } from '../components/readingHelp';

function utcLabel(offset: number) {
  const seconds = Math.round(Math.abs(offset) * 60);
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  if (seconds % 60) parts.push(seconds % 60);
  return 'UTC' + (offset < 0 ? '−' : '+') + parts.map(n => String(n).padStart(2, '0')).join(':');
}

type WorkspaceMode = 'KUNDALI' | 'GOCHARA' | 'MILAN' | 'MUHURTHA';

const CHART_TABS: Array<{ id: KundaliChartTab; label: string }> = [
  { id: 'D1', label: 'Rashi (D1)' },
  { id: 'D9', label: 'Navamsha (D9)' },
  { id: 'D10', label: 'Dashamsha (D10)' },
  { id: 'D24', label: 'Siddhamsa (D24)' },
  { id: 'D7', label: 'Saptamsha (D7)' },
  { id: 'BHAVA', label: 'Bhava Chalita' },
];

const LOCAL_CHARTS_KEY = 'jyotisham.saved-charts.v1';

// Only these fields are read locally. The API recalculates the rest before display.
function isStoredChart(value: unknown): value is ChartSnapshot {
  const chart = value as Partial<ChartSnapshot> | null;
  const input = chart?.birthInput;
  return typeof chart?.id === 'string' && !!chart.id &&
    typeof chart.createdAt === 'string' && typeof chart.lagna?.rashi === 'string' &&
    !!chart.config && typeof chart.config === 'object' &&
    typeof input?.fullName === 'string' &&
    (input.janmaNama == null || typeof input.janmaNama === 'string') &&
    typeof input.birthDate === 'string' && typeof input.birthTime === 'string' &&
    typeof input.placeName === 'string' && typeof input.ianaTimezone === 'string' &&
    Number.isFinite(input.latitude) && Number.isFinite(input.longitude);
}

function readLocalCharts(): ChartSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_CHARTS_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isStoredChart) : [];
  } catch {
    return [];
  }
}

function writeLocalCharts(charts: ChartSnapshot[]): boolean {
  try {
    window.localStorage.setItem(LOCAL_CHARTS_KEY, JSON.stringify(charts));
    return true;
  } catch {
    return false;
  }
}

function summarizeLocalChart(chart: ChartSnapshot): ChartListItem {
  return {
    id: chart.id,
    fullName: chart.birthInput.fullName,
    ...(chart.birthInput.janmaNama ? { janmaNama: chart.birthInput.janmaNama } : {}),
    birthDate: chart.birthInput.birthDate,
    placeName: chart.birthInput.placeName,
    lagnaRashi: chart.lagna.rashi,
    createdAt: chart.createdAt,
  };
}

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
  const {
    language,
    setLanguage,
    t: tr,
    tPlanet,
    tRashi,
    tHouseShort,
    tNakshatra,
    tGana,
    tNadi,
    tPaksha,
    tTithi,
    tVara,
    tNityaYoga,
    tKarana,
  } = useLanguage();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [localSnapshots, setLocalSnapshots] = useState<ChartSnapshot[]>([]);
  const savedCharts = useMemo(() => localSnapshots.map(summarizeLocalChart), [localSnapshots]);
  const [snapshot, setSnapshot] = useState<ChartSnapshot | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('KUNDALI');
  const [inWorkspace, setInWorkspace] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const resultsRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Birth input state (empty by default with clear placeholders)
  // A null form name belongs only to the untouched sample. Typing a name
  // immediately switches to literal user input, even if it matches the sample.
  const [enteredName, setFullName] = useState<string | null>('');
  const [newbornExample, setNewbornExample] = useState(false);
  const fullName = enteredName ?? (newbornExample ? NEWBORN_CHART_NAMES : EXAMPLE_CHART_NAMES)[language];
  const [janmaNama, setJanmaNama] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthPlace, setBirthPlace] = useState<PlaceDraft>(emptyPlace);
  const { placeName, latitude, longitude, ianaTimezone } = birthPlace;
  const birthTimeRef = useRef<HTMLInputElement>(null);
  const [chosenOffset, setChosenOffset] = useState<number>();
  const offsets = useMemo(() => getBirthOffsets(birthDate, birthTime, ianaTimezone.trim()),
    [birthDate, birthTime, ianaTimezone]);
  const skippedTime = Boolean(birthDate && birthTime && isValidTimeZone(ianaTimezone.trim()) && !offsets.length);
  const skippedMessage = tr('That local time was skipped when the clocks changed. Check the birth time and time zone.');
  const hasDetails = Boolean(fullName || janmaNama || birthDate || birthTime || placeName || latitude || longitude || ianaTimezone);

  // Calculation config
  const [ayanamsa, setAyanamsa] = useState<AyanamsaMode>('LAHIRI');
  const [nodeType, setNodeType] = useState<NodeMode>('TRUE');
  const [houseSystem, setHouseSystem] = useState<HouseSystemMode>('WHOLE_SIGN');
  const [dashaYearDays, setDashaYearDays] = useState<365.2425 | 360>(365.2425);
  const [includeRahuKetuAspects, setIncludeRahuKetuAspects] = useState(true);

  // UI View state
  const [chartTab, setChartTab] = useState<KundaliChartTab>('D1');
  const [styleMode, setStyleMode] = useState<KundaliStyle>('SOUTH');
  const [hoveredChartPlanet, setHoveredChartPlanet] = useState<string | null>(null);
  const [inspectorTarget, setInspectorTarget] = useState<InspectorTarget>(null);
  const [calculating, setCalculating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLocalSnapshots(readLocalCharts());
    function syncView() {
      setInWorkspace(window.location.hash === '#workspace');
      setInspectorTarget(null);
    }
    syncView();
    window.addEventListener('hashchange', syncView);
    return () => window.removeEventListener('hashchange', syncView);
  }, []);

  useEffect(() => {
    if (inWorkspace) fetchHealth().then(setHealth).catch(() => setHealth(null));
    else if (window.location.hash === '#privacy') document.getElementById('privacy')?.scrollIntoView();
  }, [inWorkspace]);

  function enter(destination: Destination) {
    const mode = typeof destination === 'object' || destination === 'SAMPLE' ? 'KUNDALI' : destination;
    setWorkspaceMode(mode);
    setShowForm(destination === 'KUNDALI');
    setErrorMsg(null);
    setInWorkspace(true);
    window.location.hash = 'workspace';
    if (mode === 'KUNDALI') {
      setSnapshot(null);
      setChartTab('D1');
      if (typeof destination === 'object') void handleLoadSaved(destination.savedId);
      else if (destination === 'SAMPLE') void handleRunExampleChart();
      else if (snapshot) handleClearForm();
    }
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      if (destination === 'KUNDALI') {
        nameInputRef.current?.focus({ preventScroll: true });
      } else {
        resultsRef.current?.scrollIntoView({ block: 'start' });
      }
    });
  }

  useEffect(() => {
    if (snapshot && inWorkspace) {
      setShowForm(false);
      resultsRef.current?.scrollTo(0, 0);
      resultsRef.current?.scrollIntoView({ block: 'start' });
    }
  }, [snapshot?.id]);

  useEffect(() => {
    if (errorMsg) setShowForm(true);
  }, [errorMsg]);

  useEffect(() => {
    nameInputRef.current?.setCustomValidity(fullName.trim() ? '' : tr('Enter a name.'));
    birthTimeRef.current?.setCustomValidity(skippedTime ? skippedMessage : '');
  }, [inWorkspace, fullName, tr, skippedTime, skippedMessage]);

  function editDetails() {
    if (enteredName === null) setFullName(fullName);
    setErrorMsg(null);
  }

  async function runChartCalculation(params: {
    example?: boolean;
    newborn?: boolean;
    utcOffsetMinutes?: number;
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
          fullName: params.fullName.trim(),
          ...(params.example || params.newborn ? { isExample: true } : {}),
          ...(params.newborn ? { exampleKind: 'newborn' as const } : {}),
          ...(params.janmaNama?.trim() ? { janmaNama: params.janmaNama.trim() } : {}),
          birthDate: params.birthDate,
          birthTime: normalizedTime,
          ...(params.utcOffsetMinutes !== undefined ? { utcOffsetMinutes: params.utcOffsetMinutes } : {}),
          placeName: params.placeName.trim(),
          latitude: Number.parseFloat(params.latitude),
          longitude: Number.parseFloat(params.longitude),
          ianaTimezone: params.ianaTimezone.trim(),
        },
        config,
      );
      setSnapshot(result);
      if (workspaceMode === 'MILAN' || workspaceMode === 'MUHURTHA') {
        setWorkspaceMode('KUNDALI');
      }
      setInspectorTarget(null);
      if (!params.example && !params.newborn) {
        const nextLocal = [result, ...readLocalCharts().filter((chart) => chart.id !== result.id)];
        if (writeLocalCharts(nextLocal)) {
          setLocalSnapshots(nextLocal);
        } else {
          setErrorMsg(tr('Chart computed, but browser storage is unavailable. It will not be available after refresh.'));
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error && err.message !== 'Failed to fetch' ? tr(err.message) : tr('Unable to compute natal chart'));
    } finally {
      setCalculating(false);
    }
  }

  async function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    if (calculating) return;
    await runChartCalculation({
      fullName, janmaNama, birthDate, birthTime, placeName, latitude, longitude, ianaTimezone,
      example: enteredName === null && !newbornExample,
      newborn: enteredName === null && newbornExample,
      utcOffsetMinutes: offsets.length > 1 ? chosenOffset : undefined,
    });
  }

  function handleCalculateCurrent() {
    if (!showForm && !window.matchMedia('(min-width:1024px)').matches) {
      setShowForm(true);
      requestAnimationFrame(() => nameInputRef.current?.focus());
      return;
    }
    // Both calculation buttons must run the same field and time-zone validation.
    formRef.current?.requestSubmit();
  }

  function handleClearForm() {
    setFullName('');
    setJanmaNama('');
    setBirthDate('');
    setBirthTime('');
    setBirthPlace(emptyPlace);
    setChosenOffset(undefined);
    setNewbornExample(false);
    requestAnimationFrame(() => nameInputRef.current?.focus());
    setErrorMsg(null);
  }

  async function handleDeleteSaved(chartId: string) {
    const chartName = savedCharts.find((chart) => chart.id === chartId)?.fullName ?? 'this chart';
    const confirmMsg =
      language === 'hi'
        ? `"${chartName}" को इस ब्राउज़र से हटाएँ? यह पूर्ववत् नहीं हो सकता।`
        : language === 'te'
          ? `"${chartName}" ను ఈ బ్రౌజర్ నుండి తొలగించాలా? దీనిని తిరిగి పొందలేరు.`
          : language === 'sa'
            ? `"${chartName}" इतः विचरकात् अपनयतु किम्? एतत् पुनः न प्राप्यते।`
            : `Delete "${chartName}" from this browser? This cannot be undone.`;
    if (!window.confirm(confirmMsg)) return;

    setDeletingId(chartId);
    setErrorMsg(null);
    const nextLocal = readLocalCharts().filter((chart) => chart.id !== chartId);
    if (!writeLocalCharts(nextLocal)) {
      setErrorMsg(tr('Could not delete the chart because browser storage is unavailable.'));
      setDeletingId(null);
      return;
    }

    setLocalSnapshots(nextLocal);
    if (snapshot?.id === chartId) {
      setSnapshot(null);
      setInspectorTarget(null);
      handleClearForm();
      setShowForm(true);
    }
    try {
      await deleteSavedChart(chartId);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Unknown API error';
      if (!reason.toLowerCase().includes('not found')) {
        setErrorMsg(`${tr('Chart was removed from this browser, but its temporary API copy could not be cleared:')} ${reason}`);
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleRunExampleChart() {
    const preset = {
      example: true,
      fullName: EXAMPLE_CHART_NAMES.en,
      birthDate: '1994-08-19',
      birthTime: '07:42:00',
      placeName: 'Hyderabad, Telangana, India',
      latitude: '17.385000',
      longitude: '78.486700',
      ianaTimezone: 'Asia/Kolkata',
    };
    setNewbornExample(false);
    setChosenOffset(undefined);
    setFullName(null);
    setJanmaNama('');
    setBirthDate(preset.birthDate);
    setBirthTime(preset.birthTime);
    setBirthPlace({ placeName: preset.placeName, latitude: preset.latitude,
      longitude: preset.longitude, ianaTimezone: preset.ianaTimezone });
    await runChartCalculation(preset);
  }

  async function handleRehydrateSnapshot(stale: ChartSnapshot): Promise<ChartSnapshot> {
    const rehydrated = await calculateChart(stale.birthInput, stale.config);
    const nextSnapshot: ChartSnapshot = { ...rehydrated, createdAt: stale.createdAt };
    const charts = readLocalCharts();
    if (charts.some((chart) => chart.id === stale.id)) {
      const updatedLocal = charts.map((chart) => chart.id === stale.id ? nextSnapshot : chart);
      if (writeLocalCharts(updatedLocal)) {
        setLocalSnapshots(updatedLocal);
        // Recalculation issues a fresh server ID. Retire the superseded cache entry.
        if (stale.id !== nextSnapshot.id) void deleteSavedChart(stale.id).catch(() => undefined);
      }
    }
    setSnapshot((current) => current?.id === stale.id ? nextSnapshot : current);
    return nextSnapshot;
  }

  async function handleLoadSaved(chartId: string) {
    setCalculating(true);
    setErrorMsg(null);
    try {
      const loaded = readLocalCharts().find((chart) => chart.id === chartId);
      if (!loaded) throw new Error(tr('Saved chart was not found on this device'));
      const nextSnapshot = await handleRehydrateSnapshot(loaded);
      setSnapshot(nextSnapshot);
      setInspectorTarget(null);
      setChosenOffset(nextSnapshot.birthInput.utcOffsetMinutes);
      if (workspaceMode === 'MILAN' || workspaceMode === 'MUHURTHA') {
        setWorkspaceMode('KUNDALI');
      }
      setFullName(nextSnapshot.birthInput.fullName);
      setJanmaNama(nextSnapshot.birthInput.janmaNama ?? '');
      setBirthDate(nextSnapshot.birthInput.birthDate);
      setBirthTime(nextSnapshot.birthInput.birthTime);
      setBirthPlace(selectedPlace(nextSnapshot.birthInput));
      setAyanamsa(nextSnapshot.config.ayanamsa);
      setNodeType(nextSnapshot.config.nodeType);
      setHouseSystem(nextSnapshot.config.houseSystem);
      setDashaYearDays(nextSnapshot.config.dashaYearDays === 360 ? 360 : 365.2425);
      setIncludeRahuKetuAspects(nextSnapshot.config.includeRahuKetuAspects ?? true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : tr('Failed to load chart'));
    } finally {
      setCalculating(false);
    }
  }

  if (!inWorkspace) return <Landing enter={enter} savedCharts={savedCharts} />;

  const chartName = snapshot ? chartDisplayName(snapshot.birthInput, language) : undefined;
  const labels = chartLabels[language];
  const birthSound = snapshot ? localizeSyllable(snapshot.panchanga.birthPadaSyllable, language) : '';
  const selectedPlanetName =
    inspectorTarget?.type === 'planet' ? inspectorTarget.planet : null;
  const janmaRashi = snapshot ? resolveJanmaRashi(snapshot) : null;
  const suggestedNames = snapshot
    ? snapshot.panchanga.suggestedNames && snapshot.panchanga.suggestedNames.length > 0
      ? snapshot.panchanga.suggestedNames
      : getNamakaranaNameSuggestions(snapshot.panchanga.birthPadaSyllable)
    : [];

  return (
    <div className="workspace min-h-screen overflow-x-clip bg-parchment-page text-parchment-ink lg:flex lg:h-screen lg:flex-col lg:overflow-hidden">
      {/* Top Navigation Bar */}
      <header className="workspace-header sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => {
            window.location.hash = 'home';
            setInWorkspace(false);
            window.scrollTo(0, 0);
          }}
          className="flex min-w-0 items-center gap-2 text-left sm:gap-3"
          title={tr('Return to overview')}
        >
          <span className="w-8 shrink-0 text-[#a65318] sm:w-9"><Lotus /></span>
          <span className="workspace-brand truncate">
            {copy[language].brand}
          </span>
          <span className="ml-2 hidden border-l border-[#e3d5c3] pl-5 text-sm text-[#705b4b] lg:inline">
            {tr('Brihat Hora · Janma Panchanga')}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[11px] sm:gap-4 sm:text-xs">
          <div className="flex items-center gap-2 text-[#645344]">
            <span className={`h-2 w-2 rounded-full ${health?.ganita.status === 'online' ? 'bg-emerald-600' : 'bg-amber-600'}`} />
            <span className="max-[360px]:sr-only">
              <span className="hidden sm:inline">{tr('Ganita:')} </span>
              {health?.ganita.status === 'online' ? tr('Online') : tr('Offline')}
            </span>
          </div>
          <a href="#privacy" className="hidden items-center gap-2 hover:underline sm:flex" title={guide[language].privacyLink}>
            <HardDrive className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>
              {tr('Browser Storage')}
            </span>
          </a>
          <label className="sr-only" htmlFor="ui-language">{tr('Language')}</label>
          <select
            id="ui-language"
            aria-label={tr('Language')}
            value={language}
            onChange={(event) => {
              const selected = APP_LANGUAGES.find((item) => item.code === event.target.value);
              if (selected) setLanguage(selected.code);
            }}
            className="h-9 max-w-[82px] rounded-lg border px-1.5 text-xs sm:max-w-none sm:px-2 sm:text-sm"
          >
            {APP_LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1520px] flex-col lg:min-h-0 lg:flex-1 lg:flex-row lg:overflow-hidden">
        {/* Left Sidebar */}
        <button className="flex items-center justify-between gap-2 border-b bg-parchment-card px-5 py-3 text-sm font-medium lg:hidden"
          aria-expanded={showForm} aria-controls="birth-panel" onClick={() => setShowForm(!showForm)}>
          <span>{tr('Janma Vivara (Birth Details)')}</span>
          <span aria-hidden="true" className="text-xl text-parchment-accent">{showForm ? '−' : '+'}</span>
        </button>
        <aside id="birth-panel" className={`${showForm ? '' : 'hidden lg:block'} w-full min-w-0 shrink-0 border-b bg-parchment-card p-4 sm:p-5 lg:h-full lg:w-[22rem] lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-r xl:w-96`}>
          <form ref={formRef} onSubmit={handleCalculate}>
            <fieldset disabled={calculating} className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="hidden font-serif text-xl font-medium text-parchment-ink lg:block">{tr('Janma Vivara (Birth Details)')}</h2>
                {hasDetails ? (
                  <button type="button" onClick={handleClearForm}
                    className="ml-auto rounded text-xs font-medium text-parchment-accent hover:underline">
                    {tr('Clear')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setNewbornExample(true);
                      setFullName(null);
                      setJanmaNama('');
                      setBirthDate('2025-11-12');
                      setBirthTime('04:18:00');
                      setChosenOffset(undefined);
                      setBirthPlace({ placeName: 'Bengaluru, Karnataka, India', latitude: '12.971600',
                        longitude: '77.594600', ianaTimezone: 'Asia/Kolkata' });
                      setErrorMsg(null);
                    }}
                    className="ml-auto rounded text-xs font-medium text-parchment-accent hover:underline"
                  >
                    {tr('Example for a newborn')}
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="birth-full-name" className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-parchment-secondary">
                    <span>{tr('Full Name (Vyavaharika Nama)')}</span>
                    <InfoTip
                      title={tr('Vyavaharika Nama (Calling Name)')}
                      description={tr("Everyday calling or official name used on school records, Aadhaar, and passports — kept distinct from traditional temple Janma Nama.")}
                    />
                  </label>
                  <input
                    id="birth-full-name"
                    ref={nameInputRef}
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    autoComplete="name"
                    onChange={(e) => { setFullName(e.target.value); setErrorMsg(null); }}
                    placeholder={tr('e.g. Priya Sharma')}
                    className="h-10 w-full rounded-lg border bg-parchment-page px-3 text-sm text-parchment-ink placeholder:text-parchment-muted focus:border-parchment-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="birth-janma-nama" className="mb-1 flex items-center justify-between gap-1.5 text-[13px] font-medium text-parchment-secondary">
                    <span className="flex items-center gap-1.5">
                      <span>{tr('Janma Nama (Rashi Name)')}</span>
                      <InfoTip
                        title={tr('Janma Nama / Rashi Nama')}
                        description={tr("Traditional birth name starting with the Moon's Nakshatra Pada Akshara, used during temple Sankalpam, pujas, and Janma Patrika records.")}
                      />
                    </span>
                    <span className="text-xs font-normal text-parchment-muted">{tr('Optional')}</span>
                  </label>
                  <input
                    id="birth-janma-nama"
                    type="text"
                    maxLength={100}
                    value={janmaNama}
                    onChange={(e) => { editDetails(); setJanmaNama(e.target.value); }}
                    placeholder={tr('e.g. Janaki')}
                    className="h-10 w-full rounded-lg border bg-parchment-page px-3 text-sm text-parchment-ink placeholder:text-parchment-muted focus:border-parchment-accent focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
                  <div className="flex min-w-0 flex-col justify-end">
                    <label htmlFor="birth-date" className="mb-1 block text-[13px] font-medium text-parchment-secondary">
                      {tr('Birth Date')}
                    </label>
                    <input
                      id="birth-date"
                      type="date"
                      required
                      autoComplete="bday"
                      max="9999-12-31"
                      value={birthDate}
                      onChange={(e) => { editDetails(); setChosenOffset(undefined); setBirthDate(e.target.value); }}
                      className="h-10 w-full min-w-0 rounded-lg border bg-parchment-page px-2 text-sm text-parchment-ink tabular-nums focus:border-parchment-accent focus:outline-none"
                    />
                  </div>
                  <div className="flex min-w-0 flex-col justify-end">
                    <label htmlFor="birth-time" className="mb-1 block text-[13px] font-medium text-parchment-secondary">
                      {tr('Birth time')}
                    </label>
                    <input
                      id="birth-time"
                      ref={birthTimeRef}
                      onInvalid={event => {
                        if (!skippedTime) return;
                        event.preventDefault();
                        const field = event.currentTarget;
                        if (field.form?.querySelector('input:invalid') === field) field.focus();
                      }}
                      aria-describedby="birth-offset"
                      aria-invalid={skippedTime}
                      type="time"
                      step="1"
                      required
                      value={birthTime}
                      onChange={(e) => { editDetails(); setChosenOffset(undefined); setBirthTime(e.target.value); }}
                      className="h-10 w-full min-w-0 rounded-lg border bg-parchment-page px-2 text-sm text-parchment-ink tabular-nums focus:border-parchment-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div id="birth-offset" aria-live="polite" className="text-xs text-parchment-muted">
                  {skippedTime ? (
                    <p role="alert" className="text-[#a22e21]">{skippedMessage}</p>
                  ) : offsets.length > 1 ? (
                    <fieldset className="min-w-0 rounded-lg border border-[#e6c294] bg-[#fff8ea] px-3 py-2 text-parchment-ink">
                      <legend className="px-1 font-semibold">{tr('This time occurred twice when the clocks changed. Which one was it?')}</legend>
                      {offsets.map((offset, i) => (
                        <label key={offset} className="flex min-h-10 cursor-pointer items-center gap-2">
                          <input type="radio" name="birth-offset-choice" value={offset} required
                            checked={chosenOffset === offset} onChange={() => setChosenOffset(offset)}
                            className="h-4 w-4 shrink-0 accent-parchment-accent" />
                          <span>{tr(i ? 'Second occurrence' : 'First occurrence')} · {utcLabel(offset)}</span>
                        </label>
                      ))}
                    </fieldset>
                  ) : (
                    <p>{tr('Use the local time at birth.')}{offsets.length === 1 && ' ' + utcLabel(offsets[0])}</p>
                  )}
                </div>
                <PlaceField id="birth" value={birthPlace} onChange={place => {
                  editDetails();
                  if (place.ianaTimezone !== birthPlace.ianaTimezone) setChosenOffset(undefined);
                  setBirthPlace(place);
                }} />
              </div>

              {/* Ganita Niyama */}
              <details className="group border-y open:pb-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2.5 text-[13px] font-medium text-parchment-ink hover:text-parchment-accent focus-visible:outline-parchment-accent [&::-webkit-details-marker]:hidden">
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-parchment-accent" strokeWidth={1.5} />
                  <span>{tr('Ganita Niyama (Jyotisha Setup)')}</span>
                  <InfoTip
                    title={tr("Ganita Niyama")}
                    align="right"
                    description={tr("Astronomical calculation standards persisted with every chart so planetary degrees and Dashas remain 100% reproducible.")}
                  />
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="ml-auto h-4 w-4 shrink-0 text-parchment-muted group-open:rotate-180">
                    <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                  </svg>
                </summary>

                <div className="mt-1 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  <div className="min-w-0">
                    <label htmlFor="birth-ayanamsa" className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-parchment-secondary">
                      <span>{tr('Ayanamsha')}</span>
                      <InfoTip
                        title={tr("Ayanamsha (Precession Offset)")}
                        description={tr("The angular shift between Western tropical and Vedic Nirayana (sidereal) zodiacs. Chitra Paksha (Lahiri) is the official Indian standard.")}
                      />
                    </label>
                    <select
                      id="birth-ayanamsa"
                      value={ayanamsa}
                      onChange={(e) => setAyanamsa(e.target.value as AyanamsaMode)}
                      className="h-10 w-full min-w-0 rounded-lg border bg-parchment-page px-2.5 text-sm text-parchment-ink focus:border-parchment-accent focus:outline-none"
                    >
                      <option value="LAHIRI">{tr('Lahiri (Chitra)')}</option>
                      <option value="RAMAN">{tr('B.V. Raman')}</option>
                      <option value="KP">{tr('KP Siddhanta')}</option>
                      <option value="TRUE_CHITRA">{tr('True Chitra')}</option>
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label htmlFor="birth-node-type" className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-parchment-secondary">
                      <span>{tr('Rahu–Ketu')}</span>
                      <InfoTip
                        title={tr("Rahu–Ketu Node Model")}
                        align="right"
                        description={tr("Sphuta (True Node) tracks the Moon's exact instantaneous orbital node; Madhyama (Mean Node) uses its smoothed average motion.")}
                      />
                    </label>
                    <select
                      id="birth-node-type"
                      value={nodeType}
                      onChange={(e) => setNodeType(e.target.value as NodeMode)}
                      className="h-10 w-full min-w-0 rounded-lg border bg-parchment-page px-2.5 text-sm text-parchment-ink focus:border-parchment-accent focus:outline-none"
                    >
                      <option value="TRUE">{tr('Sphuta (True)')}</option>
                      <option value="MEAN">{tr('Madhyama')}</option>
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label htmlFor="birth-house-system" className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-parchment-secondary">
                      <span>{tr('Bhava Paddhati')}</span>
                      <InfoTip
                        title={tr("Bhava Paddhati (House Division)")}
                        description={tr("Rashi Samana (Whole Sign) sets each zodiac sign as one Bhava from Lagna. Sripati Paddhati trisects quadrants for Bhava Chalita cusps.")}
                      />
                    </label>
                    <select
                      id="birth-house-system"
                      value={houseSystem}
                      onChange={(e) => setHouseSystem(e.target.value as HouseSystemMode)}
                      className="h-10 w-full min-w-0 rounded-lg border bg-parchment-page px-2.5 text-sm text-parchment-ink focus:border-parchment-accent focus:outline-none"
                    >
                      <option value="WHOLE_SIGN">{tr('Rashi Samana')}</option>
                      <option value="SRIPATI">{tr('Sripati')}</option>
                      <option value="EQUAL">{tr('Bhava Samana')}</option>
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label htmlFor="birth-dasha-year" className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-parchment-secondary">
                      <span>{tr('Dasha Varsha')}</span>
                      <InfoTip
                        title={tr("Dasha Year Length")}
                        align="right"
                        description={tr("Saura Varsha uses the 365.2425-day Gregorian solar year (default); Savana Varsha uses a classical 360-day year.")}
                      />
                    </label>
                    <select
                      id="birth-dasha-year"
                      value={String(dashaYearDays)}
                      onChange={(e) =>
                        setDashaYearDays(Number(e.target.value) === 360 ? 360 : 365.2425)
                      }
                      className="h-10 w-full min-w-0 rounded-lg border bg-parchment-page px-2.5 text-sm text-parchment-ink tabular-nums focus:border-parchment-accent focus:outline-none"
                    >
                      <option value="365.2425">{tr('Saura 365.24d')}</option>
                      <option value="360">{tr('Savana 360d')}</option>
                    </select>
                  </div>
                </div>

                <label className="mt-3 flex cursor-pointer items-center justify-between gap-2 rounded-lg border bg-parchment-page px-3 py-2.5 text-[13px] text-parchment-secondary">
                  <span className="flex items-center gap-1.5">
                    <span>{tr('Rahu–Ketu 5th & 9th Drishti')}</span>
                    <InfoTip
                      title={tr("Chaya Graha Special Aspects")}
                      description={tr("Per BPHS convention, toggles whether Rahu and Ketu cast full 5th and 9th house Parashara aspects in addition to the 7th.")}
                    />
                  </span>
                  <input
                    type="checkbox"
                    checked={includeRahuKetuAspects}
                    onChange={(e) => setIncludeRahuKetuAspects(e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-parchment-accent"
                  />
                </label>
              </details>

              {errorMsg && (
                <div role="alert" className="rounded-lg border border-[#b91c1c]/25 bg-[#b91c1c]/5 p-3 text-xs text-[#b91c1c]">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={calculating}
                className="min-h-11 w-full rounded-lg bg-parchment-accent px-4 py-2.5 text-sm font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
              >
                {calculating ? tr('Computing Kundali') : tr('Calculate Janma Kundali')}
              </button>
            </fieldset>
          </form>

          {/* Saved Charts */}
          <div className="mt-6 border-t pt-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-parchment-secondary">
              <History className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
              <span>{tr('Saved Kundalis')}</span>
            </div>
            {savedCharts.length === 0 ? (
              <p className="text-xs text-parchment-muted">
                {tr('No saved snapshots yet')}
              </p>
            ) : (
              <div className="space-y-1">
                {savedCharts.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-1 rounded-lg transition-colors ease-craft hover:bg-parchment-raised ${
                      snapshot?.id === item.id ? 'bg-parchment-raised font-medium' : ''
                    }`}
                  >
                    <button
                      type="button"
                      disabled={calculating}
                      onClick={() => handleLoadSaved(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left text-xs"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                          snapshot?.id === item.id
                            ? 'border-parchment-accent/30 bg-parchment-accent/10 text-parchment-accent'
                            : 'bg-parchment-page text-parchment-secondary'
                        }`}
                      >
                        <RashiEmblem rashi={item.lagnaRashi} size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-parchment-ink">{item.fullName}</div>
                        {item.janmaNama && (
                          <div className="truncate text-[11px] text-parchment-secondary">
                            {tr('Janma:')} {item.janmaNama}
                          </div>
                        )}
                        <div className="font-mono text-[11px] text-parchment-muted tabular-nums">
                          {item.birthDate} · {tRashi(item.lagnaRashi).full}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={calculating || deletingId === item.id}
                      onClick={() => handleDeleteSaved(item.id)}
                      aria-label={`${tr('Delete')} ${item.fullName}`}
                      title={tr('Delete saved Kundali')}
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
        <main ref={resultsRef} className="min-w-0 flex-1 scroll-mt-16 p-3 sm:p-5 lg:h-full lg:overflow-y-auto lg:overscroll-contain xl:p-6">
          {/* Top-Level Jyotisha Module Bar */}
          <nav
            aria-label={tr('Jyotisha Workspace Modules')}
            className="mb-6 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="grid w-full grid-cols-2 gap-1 rounded-2xl border bg-parchment-card p-1.5 shadow-sm sm:grid-cols-4">
              {(
                [
                  { id: 'KUNDALI', label: 'Janma Kundali', icon: Compass },
                  { id: 'GOCHARA', label: 'Gochara (Transits)', icon: Orbit },
                  { id: 'MILAN', label: 'Kundali Milan', icon: Users },
                  { id: 'MUHURTHA', label: 'Muhurtha', icon: CalendarClock },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = workspaceMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWorkspaceMode(item.id)}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-1.5 py-2 text-[13px] font-semibold transition-colors ease-craft xl:text-sm ${
                      active
                        ? 'text-parchment-accent'
                        : 'text-parchment-secondary hover:bg-parchment-raised/60 hover:text-parchment-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                    <span>{tr(item.label)}</span>
                    {item.id === 'MILAN' && savedCharts.length > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums ${
                          active
                            ? 'bg-[#f0c99d] text-[#70330e]'
                            : 'bg-parchment-raised text-parchment-muted'
                        }`}
                      >
                        {savedCharts.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {snapshot && workspaceMode === 'GOCHARA' && (
              <div className="flex items-center gap-2 rounded-lg border bg-parchment-card px-3 py-1.5 text-xs text-parchment-secondary">
                <span className="text-parchment-muted">{tr('Active Kundali')}:</span>
                <span className="font-medium text-parchment-ink">{chartName}</span>
                <span className="font-mono text-[11px] text-parchment-muted">
                  {tr('Janma Lagna')} · {tRashi(snapshot.lagna.rashi).primary}
                </span>
              </div>
            )}
          </nav>

          {workspaceMode === 'GOCHARA' ? (
            snapshot ? (
              <GocharaView
                snapshot={snapshot}
                onRehydrateSnapshot={handleRehydrateSnapshot}
              />
            ) : (
              <section className="rounded-2xl border bg-parchment-card p-6 sm:p-8 animate-craft-enter">
                <h2 className="font-serif text-2xl font-normal text-parchment-ink">
                  {tr('Gochara (Transit Analysis)')}
                </h2>
                <p className="mt-1 text-sm text-parchment-secondary">
                  {tr('Select a saved Kundali or calculate a natal chart first to evaluate current planetary transits and Vedha relative to your Janma Rashi.')}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={calculating}
                    onClick={handleRunExampleChart}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-parchment-accent px-4 text-xs font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover disabled:opacity-50"
                  >
                    <span>{calculating ? tr('Calculating') : tr('Example Kundali View')}</span>
                  </button>
                  {savedCharts.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={calculating}
                      onClick={() => handleLoadSaved(item.id)}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border bg-parchment-page px-3 text-xs font-medium text-parchment-ink transition-colors ease-craft hover:bg-parchment-raised disabled:opacity-50"
                    >
                      <RashiEmblem rashi={item.lagnaRashi} size={14} className="text-parchment-accent" />
                      <span>{item.fullName}</span>
                    </button>
                  ))}
                </div>
              </section>
            )
          ) : workspaceMode === 'MILAN' ? (
            <KundaliMilanView
              savedCharts={savedCharts}
              savedSnapshots={localSnapshots}
              activeChartId={snapshot?.id}
              onGoToBirthForm={() => {
                setWorkspaceMode('KUNDALI');
                setShowForm(true);
                requestAnimationFrame(() => nameInputRef.current?.focus());
              }}
            />
          ) : workspaceMode === 'MUHURTHA' ? (
            <MuhurthaFinder
              defaultPlace={
                snapshot
                  ? {
                      placeName: snapshot.birthInput.placeName,
                      latitude: snapshot.birthInput.latitude,
                      longitude: snapshot.birthInput.longitude,
                      ianaTimezone: snapshot.birthInput.ianaTimezone,
                    }
                  : hasLocation(birthPlace)
                    ? {
                        placeName,
                        latitude: Number.parseFloat(latitude),
                        longitude: Number.parseFloat(longitude),
                        ianaTimezone: ianaTimezone.trim(),
                      }
                    : null
              }
            />
          ) : !snapshot ? (
            <HomeWelcomeView
              calculating={calculating}
              onCalculateCurrent={handleCalculateCurrent}
              onRunExampleChart={handleRunExampleChart}
            />
          ) : (
            <div key={snapshot.id} className="space-y-6 animate-craft-enter">
              {/* Native Header Strip */}
              <div className="flex flex-col gap-4 rounded-2xl border bg-parchment-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-serif text-3xl font-normal text-parchment-ink">
                      {chartName}
                    </h1>
                    {snapshot.birthInput.janmaNama && (
                      <span className="rounded-md border border-parchment-accent/30 bg-parchment-accent/10 px-2.5 py-0.5 text-xs font-medium text-parchment-accent">
                        {tr('Janma Nama:')} {snapshot.birthInput.janmaNama}
                      </span>
                    )}
                    {snapshot.isMinor && (
                      <span className="rounded-md bg-[#15803d]/10 px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
                        {tr('Minor-Safe Developmental Mode')}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-parchment-secondary tabular-nums">
                    <span>
                      {snapshot.birthInput.birthDate} {snapshot.birthInput.birthTime} (
                      {snapshot.birthInput.ianaTimezone})
                    </span>
                    <span>{snapshot.birthInput.isExample ? tr(snapshot.birthInput.placeName) : snapshot.birthInput.placeName}</span>
                  </div>
                  {janmaRashi && (
                    <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-parchment-ink">
                      {readingHelp[language].introduction(
                        tRashi(snapshot.lagna.rashiIndex).primary,
                        tRashi(janmaRashi.index).primary,
                        tNakshatra(snapshot.panchanga.nakshatra.name),
                      )}
                    </p>
                  )}
                  {snapshot.highLatitudeWarning && (
                    <p className="mt-2 text-xs text-parchment-accent">
                      {snapshot.highLatitudeWarning}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    href={getPdfDownloadUrl(snapshot.id, language)}
                    hrefLang={language}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-parchment-accent px-4 text-xs font-medium text-[#fdfbf7] transition-colors ease-craft hover:bg-parchment-accentHover"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.5} />
                    <span>{tr('Janma Patrika PDF')}</span>
                  </a>
                </div>
              </div>

              {/* Vital Visual Identity, Moon Phase, Tattvas & Solar Rhythm */}
              <VitalKundaliOverview
                snapshot={snapshot}
                onSelectPlanet={(planet) => setInspectorTarget({ type: 'planet', planet })}
              />

              {/* Primary Visual Grid: Interactive SVG Kundali (2/3) + Janma Panchanga (1/3) */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
                <div className="min-w-0 rounded-2xl border bg-parchment-card p-4 sm:p-6 xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                    <div className="flex flex-wrap gap-1 rounded-xl border bg-parchment-raised p-1">
                      {CHART_TABS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={chartTab === t.id && styleMode !== 'SKY'}
                          onClick={() => {
                            if (styleMode === 'SKY') setStyleMode('SOUTH');
                            setChartTab(t.id);
                          }}
                          className={`h-8 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ease-craft ${
                            chartTab === t.id && styleMode !== 'SKY'
                              ? 'bg-parchment-card text-parchment-ink shadow-sm'
                              : 'text-parchment-secondary hover:text-parchment-ink'
                          }`}
                        >
                          {tr(t.label)}
                        </button>
                      ))}
                    </div>

                    <div className="flex shrink-0 rounded-xl border bg-parchment-raised p-1">
                      {(
                        [
                          { id: 'SOUTH', label: 'South' },
                          { id: 'NORTH', label: 'North' },
                          { id: 'EAST', label: 'East' },
                          { id: 'SKY', label: 'Sky Wheel' },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          aria-pressed={styleMode === mode.id}
                          onClick={() => setStyleMode(mode.id)}
                          className={`h-8 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ease-craft ${
                            styleMode === mode.id
                              ? 'bg-parchment-card text-parchment-ink shadow-sm'
                              : 'text-parchment-secondary hover:text-parchment-ink'
                          }`}
                        >
                          {tr(mode.label)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p aria-live="polite" className="mt-4 text-sm leading-relaxed text-parchment-secondary">
                    {readingHelp[language][styleMode === 'SKY' ? 'SKY' : chartTab]}
                  </p>
                  <div className="mt-4 flex flex-col items-center">
                    <KundaliSvgChart
                      snapshot={snapshot}
                      chartType={chartTab}
                      styleMode={styleMode}
                      selectedPlanet={selectedPlanetName}
                      hoveredPlanet={hoveredChartPlanet}
                      onHoverPlanet={setHoveredChartPlanet}
                      onSelectPlanet={(planet) =>
                        setInspectorTarget({ type: 'planet', planet })
                      }
                      onSelectHouse={(house, rashiIndex) =>
                        setInspectorTarget({ type: 'house', house, rashiIndex })
                      }
                    />
                    {styleMode !== 'SKY' && (
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[11px] text-parchment-muted">
                        <span>{tr('[R] Vakri')}</span>
                        <span>{tr('[C] Astangata')}</span>
                        <span>{tr('[↑] Uchcha')}</span>
                        <span>{tr('[↓] Neecha')}</span>
                        <span>{tr('[V] Vargottama')}</span>
                        <InfoTip
                          title={tr('Graha State Indicators')}
                          align="right"
                          description={tr('Vakri (R): Retrograde motion. Astangata (C): Combust near the Sun. Uchcha (↑): Exalted sign. Neecha (↓): Debilitated sign. Vargottama (V): Same Rashi in both D1 and D9.')}
                        />
                      </div>
                    )}

                    {/* Quick Interactive Navagraha Visual Placement Strip */}
                    <div className="mt-4 w-full border-t pt-4">
                      <div className="mb-2 flex items-center justify-between text-[11px] text-parchment-muted">
                        <span className="font-medium text-parchment-secondary">
                          {tr('Navagraha Sthiti (Hover to preview Drishti · Click for Pramana)')}
                        </span>
                        <span className="font-mono">{tr(snapshot.config.ayanamsa)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {snapshot.grahas.map((g) => {
                          const flags = [
                            g.isRetrograde ? labels.retrograde : null,
                            g.isCombust ? labels.combust : null,
                            g.dignity === 'Exalted' ? '↑' : null,
                            g.dignity === 'Debilitated' ? '↓' : null,
                            g.isVargottama ? labels.vargottama : null,
                          ]
                            .filter(Boolean)
                            .join('');
                          const isHighlighted =
                            hoveredChartPlanet === g.planet || selectedPlanetName === g.planet;
                          return (
                            <button
                              key={g.planet}
                              type="button"
                              onMouseEnter={() => setHoveredChartPlanet(g.planet)}
                              onMouseLeave={() => setHoveredChartPlanet(null)}
                              onClick={() => setInspectorTarget({ type: 'planet', planet: g.planet })}
                              className={`flex flex-col gap-1 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors ease-craft ${
                                isHighlighted
                                  ? 'border-parchment-accent/40 bg-parchment-accent/10'
                                  : 'bg-parchment-page/70 hover:bg-parchment-raised/70'
                              }`}
                            >
                              <span className="flex items-center justify-between gap-1.5">
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <GrahaEmblem
                                    planet={g.planet}
                                    size={13}
                                    className={
                                      isHighlighted ? 'text-parchment-accent' : 'text-parchment-secondary'
                                    }
                                  />
                                  <span className="truncate font-medium text-parchment-ink">
                                    {tPlanet(g.planet)}
                                  </span>
                                </span>
                                {flags && (
                                  <span className="shrink-0 font-mono text-[10px] text-parchment-accent">
                                    [{flags}]
                                  </span>
                                )}
                              </span>
                              <span className="flex items-center justify-between gap-1 font-mono text-[9.5px] text-parchment-muted tabular-nums">
                                <span className="inline-flex min-w-0 items-center gap-1 text-parchment-secondary">
                                  <RashiEmblem rashi={g.rashiIndex} size={11} />
                                  <span className="truncate">{tRashi(g.rashi).full}</span>
                                </span>
                                <span className="shrink-0 whitespace-nowrap">
                                  {g.degreeInRashi.toFixed(1)}°·{tHouseShort(g.house)}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Janma Panchanga & Namakarana */}
                <div className="flex min-w-0 flex-col justify-between rounded-2xl border bg-parchment-card p-4 sm:p-5 xl:col-span-5">
                  <div>
                    <div className="flex items-center justify-between border-b pb-3">
                      <div>
                        <h2 className="font-serif text-2xl font-normal text-parchment-ink">
                          {tr('Janma Panchanga')}
                        </h2>
                        <p className="mt-0.5 text-xs text-parchment-secondary">
                          {tr('Suryodaya Vara, Tithi & Namakarana Aksharas')}
                        </p>
                      </div>
                      <Sun className="h-4 w-4 text-parchment-accent" strokeWidth={1.5} />
                    </div>

                    <dl className="mt-3 divide-y text-sm">
                      <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Vara (Day)')}</span>
                          <InfoTip
                            title={tr('Vedic Vara (Sunrise Boundary)')}
                            description={tr('A Vedic weekday runs from Suryodaya (sunrise) to the next sunrise. Births between midnight and sunrise belong to the previous weekday (D−1).')}
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {tVara(snapshot.panchanga.vara.name, snapshot.panchanga.vara.sanskritName)}
                          {snapshot.panchanga.vara.adjustedForSunrise && (
                            <span className="ml-2 rounded bg-parchment-accent/10 px-1.5 py-0.5 text-[11px] text-parchment-accent">
                              {tr('Pre-Suryodaya D−1')}
                            </span>
                          )}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Tithi')}</span>
                          <InfoTip
                            title={tr('Janma Tithi (Lunar Day)')}
                            description={tr('Each Tithi represents a 12° angular separation between Moon and Sun across Shukla Paksha (waxing 1–15) and Krishna Paksha (waning 16–30).')}
                          />
                        </dt>
                        <dd className="flex items-center justify-end gap-2 text-right font-medium text-parchment-ink">
                          <TithiMoonPhase tithiNumber={snapshot.panchanga.tithi.number} size={18} />
                          <span>
                            {tPaksha(snapshot.panchanga.tithi.paksha)} {tTithi(snapshot.panchanga.tithi.name)} (#
                            {snapshot.panchanga.tithi.number})
                          </span>
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Janma Rashi')}</span>
                          <InfoTip
                            title={tr('Janma Rashi (Moon Sign)')}
                            description={tr("The Moon's sidereal Rashi at birth. Paired with the Nakshatra Pada syllable so temple Sankalpam can invoke the exact birth sign.")}
                          />
                        </dt>
                        <dd className="flex items-center justify-end gap-1.5 text-right font-medium text-parchment-ink">
                          {janmaRashi && (
                            <RashiEmblem rashi={janmaRashi.index} size={16} className="text-parchment-accent" />
                          )}
                          <span>
                            {janmaRashi ? tRashi(janmaRashi.index).full : ''}
                          </span>
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Janma Nakshatra')}</span>
                          <InfoTip
                            title={tr('Nakshatra & Pada')}
                            description={tr("The Moon's 13°20' lunar mansion at birth (1 of 27), divided into 4 Padas of 3°20' each. Sets the starting Vimshottari Dasha lord.")}
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {tNakshatra(snapshot.panchanga.nakshatra.name)} · {tr('Pada')}{' '}
                          {snapshot.panchanga.nakshatra.pada} ({tPlanet(snapshot.panchanga.nakshatra.lord)})
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Gana & Nadi')}</span>
                          <InfoTip
                            title={tr('Gana & Nadi')}
                            description={tr('Classical Nakshatra temperament (Deva, Manushya, Rakshasa) and constitutional Nadi (Adi, Madhya, Antya) used in Ashtakoota matching.')}
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {tGana(snapshot.panchanga.nakshatra.gana)} · {tNadi(snapshot.panchanga.nakshatra.nadi)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Nitya Yoga')}</span>
                          <InfoTip
                            title={tr('Nitya Yoga')}
                            description={tr('One of 27 lunisolar divisions derived from the combined sidereal longitudes of Sun and Moon.')}
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {tNityaYoga(snapshot.panchanga.nityaYoga.name)} (#{snapshot.panchanga.nityaYoga.index})
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="flex shrink-0 items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Karana')}</span>
                          <InfoTip
                            title={tr('Karana (Half-Tithi)')}
                            description={tr('Half of a Tithi (6° Sun–Moon separation), cycling through 7 movable and 4 fixed Karanas.')}
                          />
                        </dt>
                        <dd className="text-right font-medium text-parchment-ink">
                          {tKarana(snapshot.panchanga.karana.name)} (#{snapshot.panchanga.karana.index})
                        </dd>
                      </div>
                    </dl>

                    <div id="naming" className="mt-3 space-y-2.5 rounded-xl border bg-parchment-page p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-parchment-muted">
                          <span>{tr('Namakarana Aksharas')} ({tNakshatra(snapshot.panchanga.nakshatra.name)})</span>
                          <InfoTip
                            title={tr('108-Pada Namakarana Tradition')}
                            description={tr("The 360° zodiac has 27 Nakshatras × 4 Padas = 108 quarters, each mapped to a phonetic Sanskrit sound (Akshara). The highlighted sound matches the native's Birth Pada.")}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-medium text-parchment-accent">
                          {tr('Pada')} {snapshot.panchanga.nakshatra.pada} · &ldquo;{birthSound}&rdquo;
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
                              <div className="whitespace-nowrap text-[11px] opacity-75">{labels.pada}{idx + 1}</div>
                              <div className="mt-0.5 text-sm font-medium">{localizeSyllable(syl, language)}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                        <div className="rounded-lg border bg-parchment-card p-2.5">
                          <div className="text-[11px] font-medium text-parchment-accent">
                            {tr('Janma Nama (Rashi Name)')}
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-parchment-ink">
                            {snapshot.birthInput.janmaNama
                              ? snapshot.birthInput.janmaNama
                              : `${tr('Starts with')} "${birthSound}"`}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-parchment-muted">
                            {tr('Used in temple Sankalpam, pujas & Janma Patrika')} ({janmaRashi ? tRashi(janmaRashi.index).primary : ''} {tr('Rashi')}).
                          </p>
                        </div>
                        <div className="rounded-lg border bg-parchment-card p-2.5">
                          <div className="text-[11px] font-medium text-parchment-secondary">
                            {tr('Vyavaharika Nama (Calling)')}
                          </div>
                          <div className="mt-0.5 truncate text-xs font-medium text-parchment-ink">
                            {chartName}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-parchment-muted">
                            {tr('Everyday official name for school, Aadhaar & passports.')}
                          </p>
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-parchment-muted">
                          {tr('Sample birth names for')} &ldquo;{birthSound}&rdquo; ({tNakshatra(snapshot.panchanga.nakshatra.name)} {tr('Pada')} {snapshot.panchanga.nakshatra.pada}):
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {suggestedNames.map((name) => (
                            <span
                              key={name}
                              className="rounded-md border bg-parchment-card px-2 py-0.5 text-xs font-medium text-parchment-ink"
                            >
                              {localizeSuggestedName(name, language)}
                            </span>
                          ))}
                        </div>
                      </div>

                      <p className="border-t pt-2.5 text-[11px] leading-relaxed text-parchment-secondary">
                        {readingHelp[language].naming}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4 font-mono text-xs tabular-nums">
                    <div className="flex items-center gap-2 text-parchment-secondary">
                      <Sunrise className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                      <span>{tr('Suryodaya')} {snapshot.sunrise.slice(11, 19)}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2 text-parchment-secondary">
                      <Sunset className="h-4 w-4 text-parchment-muted" strokeWidth={1.5} />
                      <span>{tr('Suryastamaya')} {snapshot.sunset.slice(11, 19)}</span>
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
              <details className="rounded-xl border bg-parchment-card px-5 py-3 text-xs text-parchment-secondary">
                <summary className="cursor-pointer font-medium">{tr('Ganita Niyama')}</summary>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-mono tabular-nums">
                  <span>{tr(snapshot.config.ayanamsa)} / {tr(snapshot.config.nodeType === 'TRUE' ? 'Sphuta (True)' : 'Madhyama')} /{' '}
                    {tr({ WHOLE_SIGN: 'Rashi Samana', EQUAL: 'Bhava Samana', SRIPATI: 'Sripati' }[snapshot.config.houseSystem])} /{' '}
                    {snapshot.config.dashaYearDays} {tr('days')}</span>
                  <span>JD_UT {snapshot.julianDayUt.toFixed(5)}</span>
                  <span className="break-all">{tr('Snapshot ID')} · {snapshot.id}</span>
                </div>
              </details>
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
