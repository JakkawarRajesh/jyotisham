import { DateTime } from 'luxon';
import {
  NAKSHATRA_SPAN_DEG,
  VIMSHOTTARI_SEQUENCE,
  type DashaNode,
  type PlanetName,
} from '@jyotisham/contracts';
import { getNakshatraPada } from './panchanga.js';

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

  const mdTree = computeVimshottariDashas(moonLongitude, birthUtcIso, dashaYearDays, 'AD');
  const activeMdBase =
    mdTree.find((md) => {
      const s = DateTime.fromISO(md.startDate).toMillis();
      const e = DateTime.fromISO(md.endDate).toMillis();
      return targetMs >= s && targetMs < e;
    }) ?? mdTree[0] ?? null;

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

  // Recompute full 4-level SD depth ONLY for the active Mahadasha for speed & precision
  const fullTreeWithSd = computeVimshottariDashas(moonLongitude, birthUtcIso, dashaYearDays, 'SD');
  const activeMd = fullTreeWithSd.find((md) => md.lord === activeMdBase.lord && md.startDate === activeMdBase.startDate) ?? activeMdBase;

  const findIn = (nodes: DashaNode[] | undefined): DashaNode | null => {
    if (!nodes) return null;
    return (
      nodes.find((n) => {
        const s = DateTime.fromISO(n.startDate).toMillis();
        const e = DateTime.fromISO(n.endDate).toMillis();
        return targetMs >= s && targetMs < e;
      }) ?? nodes[0] ?? null
    );
  };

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
