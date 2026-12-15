import { DateTime } from 'luxon';
import {
  NAKSHATRA_SPAN_DEG,
  VIMSHOTTARI_SEQUENCE,
  ASHTOTTARI_SEQUENCE,
  ASHTOTTARI_NAKSHATRA_LORD,
  type DashaNode,
  type PlanetName,
} from '@jyotisham/contracts';
import { getNakshatraPada, normalizeLongitude } from './panchanga.js';

const MS_PER_DAY = 86400 * 1000;

function getLordDurationYears(lord: PlanetName): number {
  const entry = VIMSHOTTARI_SEQUENCE.find((x) => x.lord === lord);
  if (!entry) throw new Error(`Unknown Vimshottari lord: ${lord}`);
  return entry.years;
}

function rotatedSequence(startLord: PlanetName): Array<{ lord: PlanetName; years: number }> {
  const startIdx = VIMSHOTTARI_SEQUENCE.findIndex((x) => x.lord === startLord);
  return [
    ...VIMSHOTTARI_SEQUENCE.slice(startIdx),
    ...VIMSHOTTARI_SEQUENCE.slice(0, startIdx),
  ];
}

function yearsToMs(years: number, dashaYearDays: number): number {
  return years * dashaYearDays * MS_PER_DAY;
}

function buildSubPeriods(params: {
  level: 'AD' | 'PD' | 'SD';
  parentLord: PlanetName;
  parentFullStartMs: number;
  parentYears: number;
  clipAfterMs: number;
  dashaYearDays: number;
  maxDepth: 'AD' | 'PD' | 'SD';
}): DashaNode[] {
  const seq = rotatedSequence(params.parentLord);
  const children: DashaNode[] = [];
  let cursorMs = params.parentFullStartMs;

  for (const item of seq) {
    const subYears = (params.parentYears * item.years) / 120;
    const subEndMs = cursorMs + yearsToMs(subYears, params.dashaYearDays);

    if (subEndMs > params.clipAfterMs) {
      const effectiveStartMs = Math.max(cursorMs, params.clipAfterMs);
      const effectiveDurationYears = (subEndMs - effectiveStartMs) / (params.dashaYearDays * MS_PER_DAY);
      const node: DashaNode = {
        level: params.level,
        lord: item.lord,
        startDate: DateTime.fromMillis(effectiveStartMs, { zone: 'UTC' }).toISO() ?? '',
        endDate: DateTime.fromMillis(subEndMs, { zone: 'UTC' }).toISO() ?? '',
        durationYears: Number(effectiveDurationYears.toFixed(6)),
      };

      if (params.level === 'AD' && (params.maxDepth === 'PD' || params.maxDepth === 'SD')) {
        node.children = buildSubPeriods({
          level: 'PD',
          parentLord: item.lord,
          parentFullStartMs: cursorMs,
          parentYears: subYears,
          clipAfterMs: params.clipAfterMs,
          dashaYearDays: params.dashaYearDays,
          maxDepth: params.maxDepth,
        });
      } else if (params.level === 'PD' && params.maxDepth === 'SD') {
        node.children = buildSubPeriods({
          level: 'SD',
          parentLord: item.lord,
          parentFullStartMs: cursorMs,
          parentYears: subYears,
          clipAfterMs: params.clipAfterMs,
          dashaYearDays: params.dashaYearDays,
          maxDepth: params.maxDepth,
        });
      }

      children.push(node);
    }

    cursorMs = subEndMs;
  }

  return children;
}

/**
 * Generates the complete 120-year Vimshottari Mahadasha timeline from birth,
 * including Antardasha (AD) and Pratyantardasha (PD) sub-periods (Section 4.3).
 */
export function computeVimshottariDashas(
  moonLongitude: number,
  birthUtcIso: string,
  dashaYearDays: number = 365.2425,
  maxDepth: 'AD' | 'PD' | 'SD' = 'PD',
): DashaNode[] {
  const birthMs = DateTime.fromISO(birthUtcIso, { zone: 'UTC' }).toMillis();
  const moonNak = getNakshatraPada(moonLongitude);
  const birthLord = moonNak.nakshatra.dashaLord;
  const fullBirthLordYears = getLordDurationYears(birthLord);

  const traversedFraction = moonNak.traversedDeg / NAKSHATRA_SPAN_DEG;
  const remainingFraction = (NAKSHATRA_SPAN_DEG - moonNak.traversedDeg) / NAKSHATRA_SPAN_DEG;
  const balanceYears = remainingFraction * fullBirthLordYears;
  const theoreticalBirthMdStartMs = birthMs - yearsToMs(traversedFraction * fullBirthLordYears, dashaYearDays);

  const sequence = rotatedSequence(birthLord);
  const mahadashas: DashaNode[] = [];
  let cursorMs = birthMs;

  sequence.forEach((entry, idx) => {
    const isFirst = idx === 0;
    const durationYears = isFirst ? balanceYears : entry.years;
    const mdStartMs = cursorMs;
    const mdEndMs = mdStartMs + yearsToMs(durationYears, dashaYearDays);
    const fullStartForSub = isFirst ? theoreticalBirthMdStartMs : mdStartMs;

    mahadashas.push({
      level: 'MD',
      lord: entry.lord,
      startDate: DateTime.fromMillis(mdStartMs, { zone: 'UTC' }).toISO() ?? '',
      endDate: DateTime.fromMillis(mdEndMs, { zone: 'UTC' }).toISO() ?? '',
      durationYears: Number(durationYears.toFixed(6)),
      children: buildSubPeriods({
        level: 'AD',
        parentLord: entry.lord,
        parentFullStartMs: fullStartForSub,
        parentYears: entry.years,
        clipAfterMs: birthMs,
        dashaYearDays,
        maxDepth,
      }),
    });

    cursorMs = mdEndMs;
  });

  return mahadashas;
}

/**
 * Resolves exact active Mahadasha / Antardasha / Pratyantardasha / Sookshmadasha
 * for an arbitrary target calendar date (POST /api/v1/charts/:chartId/dasha).
 */
export function resolveActiveDashaChain(
  moonLongitude: number,
  birthUtcIso: string,
  targetDateIso: string,
  dashaYearDays: number = 365.2425,
): {
  targetDate: string;
  activeChain: {
    mahadasha: DashaNode | null;
    antardasha: DashaNode | null;
    pratyantardasha: DashaNode | null;
    sookshmadasha: DashaNode | null;
  };
  expandedMahadasha: DashaNode | null;
} {
  const targetMs = DateTime.fromISO(
    targetDateIso.includes('T') ? targetDateIso : `${targetDateIso}T12:00:00Z`,
    { zone: 'UTC' },
  ).toMillis();

  const findIn = (nodes: DashaNode[] | undefined): DashaNode | null =>
    nodes?.find((node) =>
      targetMs >= Date.parse(node.startDate) && targetMs < Date.parse(node.endDate),
    ) ?? null;

  const mdTree = computeVimshottariDashas(moonLongitude, birthUtcIso, dashaYearDays, 'AD');
  const activeMdBase = findIn(mdTree);
  if (!activeMdBase) {
    return {
      targetDate: targetDateIso,
      activeChain: {
        mahadasha: null,
        antardasha: null,
        pratyantardasha: null,
        sookshmadasha: null,
      },
      expandedMahadasha: null,
    };
  }

  // Expand the matching period to Sookshmadasha depth.
  const fullTreeWithSd = computeVimshottariDashas(moonLongitude, birthUtcIso, dashaYearDays, 'SD');
  const activeMd = fullTreeWithSd.find((md) => md.lord === activeMdBase.lord && md.startDate === activeMdBase.startDate) ?? activeMdBase;

  const activeAd = findIn(activeMd.children);
  const activePd = findIn(activeAd?.children);
  const activeSd = findIn(activePd?.children);

  return {
    targetDate: targetDateIso,
    activeChain: {
      mahadasha: { ...activeMd, children: undefined },
      antardasha: activeAd ? { ...activeAd, children: undefined } : null,
      pratyantardasha: activePd ? { ...activePd, children: undefined } : null,
      sookshmadasha: activeSd ? { ...activeSd, children: undefined } : null,
    },
    expandedMahadasha: activeMd,
  };
}

// ─── Ashtottari Dasha (BPHS Ch. 46) ─────────────────────────────────────────

type AshtottariLord = Exclude<PlanetName, 'Ketu'>;

function getAshtottariLordYears(lord: AshtottariLord): number {
  const entry = ASHTOTTARI_SEQUENCE.find((x) => x.lord === lord);
  if (!entry) throw new Error(`Unknown Ashtottari lord: ${lord}`);
  return entry.years;
}

function rotatedAshtottariSequence(
  startLord: AshtottariLord,
): Array<{ lord: AshtottariLord; years: number }> {
  const startIdx = ASHTOTTARI_SEQUENCE.findIndex((x) => x.lord === startLord);
  return [
    ...ASHTOTTARI_SEQUENCE.slice(startIdx),
    ...ASHTOTTARI_SEQUENCE.slice(0, startIdx),
  ] as Array<{ lord: AshtottariLord; years: number }>;
}

function buildAshtottariSubPeriods(params: {
  level: 'AD' | 'PD';
  parentLord: AshtottariLord;
  parentFullStartMs: number;
  parentYears: number;
  clipAfterMs: number;
  dashaYearDays: number;
  maxDepth: 'AD' | 'PD';
}): DashaNode[] {
  const seq = rotatedAshtottariSequence(params.parentLord);
  const totalYears = 108;
  const children: DashaNode[] = [];
  let cursorMs = params.parentFullStartMs;

  for (const item of seq) {
    const subYears = (params.parentYears * item.years) / totalYears;
    const subEndMs = cursorMs + yearsToMs(subYears, params.dashaYearDays);

    if (subEndMs > params.clipAfterMs) {
      const effectiveStartMs = Math.max(cursorMs, params.clipAfterMs);
      const effectiveDurationYears =
        (subEndMs - effectiveStartMs) / (params.dashaYearDays * MS_PER_DAY);
      const node: DashaNode = {
        level: params.level,
        lord: item.lord as PlanetName,
        startDate: DateTime.fromMillis(effectiveStartMs, { zone: 'UTC' }).toISO() ?? '',
        endDate: DateTime.fromMillis(subEndMs, { zone: 'UTC' }).toISO() ?? '',
        durationYears: Number(effectiveDurationYears.toFixed(6)),
      };
      if (params.level === 'AD' && params.maxDepth === 'PD') {
        node.children = buildAshtottariSubPeriods({
          level: 'PD',
          parentLord: item.lord,
          parentFullStartMs: cursorMs,
          parentYears: subYears,
          clipAfterMs: params.clipAfterMs,
          dashaYearDays: params.dashaYearDays,
          maxDepth: 'PD',
        });
      }
      children.push(node);
    }
    cursorMs = subEndMs;
  }
  return children;
}

/**
 * Returns true when Ashtottari Dasha is applicable.
 * Trigger (JHora convention): Rahu is in a Dusthana house (6, 8, or 12) from Lagna.
 */
export function isAshtottariApplicable(
  lagnaRashiIndex: number,
  rahuHouse: number,
): boolean {
  return rahuHouse === 6 || rahuHouse === 8 || rahuHouse === 12;
}

const ASHTOTTARI_NAKSHATRA_BLOCKS: Record<
  AshtottariLord,
  { startNak: number; count: number }
> = {
  Sun: { startNak: 6, count: 4 },
  Moon: { startNak: 10, count: 3 },
  Mars: { startNak: 13, count: 4 },
  Mercury: { startNak: 17, count: 3 },
  Saturn: { startNak: 20, count: 3 },
  Jupiter: { startNak: 23, count: 3 },
  Rahu: { startNak: 26, count: 4 },
  Venus: { startNak: 3, count: 3 },
};

/**
 * Generates the complete 108-year Ashtottari Mahadasha timeline from birth.
 */
export function computeAshtottariDashas(
  moonLongitude: number,
  birthUtcIso: string,
  dashaYearDays: number = 365.2425,
  maxDepth: 'AD' | 'PD' = 'AD',
): DashaNode[] {
  const birthMs = DateTime.fromISO(birthUtcIso, { zone: 'UTC' }).toMillis();
  const lon = normalizeLongitude(moonLongitude);
  const moonNak = getNakshatraPada(lon);
  const nakIdx = moonNak.nakshatraIndex;
  const birthLord: AshtottariLord = ASHTOTTARI_NAKSHATRA_LORD[nakIdx] ?? 'Sun';
  const fullBirthLordYears = getAshtottariLordYears(birthLord);
  const block = ASHTOTTARI_NAKSHATRA_BLOCKS[birthLord];
  const blockSpanDeg = block.count * NAKSHATRA_SPAN_DEG;
  // Count whole nakshatras first so a tiny rounding error at a block start
  // cannot wrap a negative residual to almost 360 degrees.
  const wholeNaks = (nakIdx - block.startNak + 27) % 27;
  const traversedInBlockDeg = wholeNaks * NAKSHATRA_SPAN_DEG + moonNak.traversedDeg;

  const traversedFraction = Math.min(1, Math.max(0, traversedInBlockDeg / blockSpanDeg));
  const remainingFraction = 1 - traversedFraction;
  const balanceYears = remainingFraction * fullBirthLordYears;
  const theoreticalBirthMdStartMs =
    birthMs - yearsToMs(traversedFraction * fullBirthLordYears, dashaYearDays);

  const sequence = rotatedAshtottariSequence(birthLord);
  const mahadashas: DashaNode[] = [];
  let cursorMs = birthMs;

  sequence.forEach((entry, idx) => {
    const isFirst = idx === 0;
    const durationYears = isFirst ? balanceYears : entry.years;
    const mdStartMs = cursorMs;
    const mdEndMs = mdStartMs + yearsToMs(durationYears, dashaYearDays);
    const fullStartForSub = isFirst ? theoreticalBirthMdStartMs : mdStartMs;

    mahadashas.push({
      level: 'MD',
      lord: entry.lord as PlanetName,
      startDate: DateTime.fromMillis(mdStartMs, { zone: 'UTC' }).toISO() ?? '',
      endDate: DateTime.fromMillis(mdEndMs, { zone: 'UTC' }).toISO() ?? '',
      durationYears: Number(durationYears.toFixed(6)),
      children: buildAshtottariSubPeriods({
        level: 'AD',
        parentLord: entry.lord,
        parentFullStartMs: fullStartForSub,
        parentYears: entry.years,
        clipAfterMs: birthMs,
        dashaYearDays,
        maxDepth,
      }),
    });
    cursorMs = mdEndMs;
  });

  return mahadashas;
}
