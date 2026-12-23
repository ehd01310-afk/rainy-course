/**
 * v6.0 「AI 6곳 추천 갈림 · 비 노출 역전 계산기」 발견 레이어
 * ------------------------------------------------------------------------------
 * 홈 화면의 중심 발견(합의율 · 최대 갈림 · AI 쏠림 · 폭우 순서 역전 · 주간 합의 변동)을
 * 요청 시점에 GenRank.com 스냅샷(12개 지역 · 83개 질문 · 1,992개 추천 항목)에서 다시 센다.
 * 하드코딩된 발견 수치는 0개다.
 *
 * - 지역 단위 매트릭스는 lib/matrix.ts(buildRegionMatrix)에 있다 — lib/course.ts 가 planCourse에서 호출한다.
 * - getNationalDiscovery(): 전국 합의율·카테고리 갈림·AI별 쏠림·108개 조합 폭우 순서 역전·이번 주 합의 변동.
 */
import type {
  ConsensusPlaceRef,
  FlipSummary,
  NationalConsensus,
  NationalDiscovery,
  WeeklyShiftItem,
  WeeklyShifts,
} from './types';
import { getSnapshot } from './snapshot';
import { computeRegionConsensus, computeNationalConsensus } from './consensus';
import { getInsights, INSIGHTS_ANCHOR_SATURDAY } from './insights';
import { planCourse } from './course';
import { getSimForecast } from './weather';
import { buildStormSim } from './storm';
import { addDaysYmd } from './time';
export { buildRegionMatrix, weekStateOf } from './matrix';

/* ───────────── 전국 스케일 발견 (스냅샷 기준 · 모듈 캐시) ───────────── */

let flipCache: FlipSummary | null = null;

/**
 * 폭우 시각을 한 시간씩 옮겼을 때 같은 3곳의 순서가 뒤집히는 빈도.
 * 12개 지역 × 2·3·4시간 × 도보·대중교통·자차 = 108개 조합을 토요일 오후 2시 기준
 * '비 오는 날 시나리오'로 전수 계산한다 (lib/storm.ts buildStormSim).
 */
export function getFlipSummary(): FlipSummary {
  if (flipCache) return flipCache;
  const snap = getSnapshot();
  const anchor = new Date(INSIGHTS_ANCHOR_SATURDAY);
  let combos = 0;
  let variants = 0;
  let flips = 0;
  let flipCombos = 0;
  const peakCount = new Map<string, number>();
  let sample: FlipSummary['sample'] = null;

  for (const region of snap.regions) {
    for (const hours of [2, 3, 4] as const) {
      for (const transport of ['walk', 'transit', 'car'] as const) {
        const forecast = getSimForecast(anchor, 9, 'rain');
        const course = planCourse(forecast, {
          regionSlug: region.slug,
          region,
          hours,
          transport,
          mode: 'rain',
          seed: 0,
          replan: false,
          pins: {},
          avoid: [],
          now: anchor,
        });
        const sim = buildStormSim(course);
        combos += 1;
        const stormVariants = sim.variants.filter((v) => v.kind === 'storm');
        variants += stormVariants.length;
        let anyFlip = false;
        for (const v of stormVariants) {
          if (!v.samePlaces || v.sameOrderAsNow) continue;
          flips += 1;
          anyFlip = true;
          if (v.peakLabel) peakCount.set(v.peakLabel, (peakCount.get(v.peakLabel) ?? 0) + 1);
          if (!sample || Math.abs(v.deltaFromNow) > Math.abs(sample.delta)) {
            sample = {
              shortName: region.shortName,
              nowScore: course.risk.score,
              flipLabel: v.label,
              flipScore: v.score,
              delta: v.deltaFromNow,
              routeLine: v.routeLine,
              nowRouteLine: course.course.routeLine,
            };
          }
        }
        if (anyFlip) flipCombos += 1;
      }
    }
  }

  const topPeak = [...peakCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))[0]?.[0] ?? null;
  flipCache = {
    anchorLabel: '토요일 오후 2시 · 비 오는 날 시나리오',
    combos,
    variants,
    flips,
    flipCombos,
    flipPct: combos ? Math.round((flipCombos / combos) * 1000) / 10 : 0,
    topPeakLabel: topPeak,
    sample,
    sourceUrl: snap.meta.sourceUrl,
    editionLabel: snap.meta.editionLabel ?? '최신 회차',
  };
  return flipCache;
}

function shiftItemOf(p: ConsensusPlaceRef, regionSlug: string, regionShort: string, direction: 'rising' | 'cooling'): WeeklyShiftItem {
  const delta = p.recentModels - p.capModels;
  const isNew = direction === 'rising' && p.capModels <= 1 && p.recentModels >= 3;
  return {
    id: p.id,
    name: p.name,
    regionSlug,
    regionShort,
    kindLabel: p.categoryLabel,
    categoryLabel: p.categoryLabel,
    capModels: p.capModels,
    recentModels: p.recentModels,
    delta,
    isNew,
    mentions: p.mentions,
    avgRank: p.avgRank,
    questionUrl: p.questionUrl,
    entityUrl: p.entityUrl,
  };
}

let weeklyCache: WeeklyShifts | null = null;

/** 이번 주 AI 추천이 새로 갈린 곳 — 전국 12개 지역 상승/하락 후보 (이번 회차 단일 측정 vs 최근 4주 합의) */
export function getWeeklyShifts(): WeeklyShifts {
  if (weeklyCache) return weeklyCache;
  const snap = getSnapshot();
  const meta = snap.meta;
  const totalModels = meta.panel.totalModels || 6;
  const rising: WeeklyShiftItem[] = [];
  const cooling: WeeklyShiftItem[] = [];
  let risingTotal = 0;
  let coolingTotal = 0;
  for (const region of snap.regions) {
    const c = computeRegionConsensus(region, totalModels);
    risingTotal += c.risingTotal;
    coolingTotal += c.coolingTotal;
    const fullRising = c.rising.map((p) => shiftItemOf(p, region.slug, region.shortName, 'rising'));
    const fullCooling = c.cooling.map((p) => shiftItemOf(p, region.slug, region.shortName, 'cooling'));
    // computeRegionConsensus 는 상위 6곳만 담으므로, 나머지 후보는 여기서 다시 세어 합계에 반영한다
    rising.push(...fullRising);
    cooling.push(...fullCooling);
  }
  // 전국 상위: 최다 언급·합의 폭이 큰 순
  rising.sort((a, b) => b.recentModels - a.recentModels || b.delta - a.delta || b.mentions - a.mentions);
  cooling.sort((a, b) => a.delta - b.delta || b.capModels - a.capModels || b.mentions - a.mentions);
  weeklyCache = {
    risingTotal,
    coolingTotal,
    rising: rising.slice(0, 6),
    cooling: cooling.slice(0, 6),
    editionLabel: meta.editionLabel ?? '최신 회차',
    editionWeekStart: meta.editionWeekStart,
    nextWeekStart: meta.editionWeekStart ? addDaysYmd(meta.editionWeekStart, 7) : null,
    dataWindow: meta.dataWindow,
  };
  return weeklyCache;
}

let nationalCache: NationalDiscovery | null = null;

export function getNationalDiscovery(): NationalDiscovery {
  if (nationalCache) return nationalCache;
  const snap = getSnapshot();
  const meta = snap.meta;
  const insights = getInsights();
  const national: NationalConsensus = computeNationalConsensus();
  const cafe = insights.kindStats.find((k) => k.kind === 'cafe')!;
  const dining = insights.kindStats.find((k) => k.kind === 'dining')!;
  const unanimousPct = insights.totals.uniquePlaces
    ? Math.round((insights.unanimousPlaces.length / insights.totals.uniquePlaces) * 1000) / 10
    : 0;
  const modelSkew = [...insights.modelStats]
    .map((m) => ({
      id: m.id,
      koName: m.koName,
      uniquePlaces: m.uniquePlaces,
      exclusive: m.exclusive,
      exclusivePct: m.exclusivePct,
    }))
    .sort((a, b) => b.exclusivePct - a.exclusivePct || b.exclusive - a.exclusive);

  nationalCache = {
    editionLabel: meta.editionLabel ?? '최신 회차',
    editionWeekStart: meta.editionWeekStart,
    nextWeekStart: meta.editionWeekStart ? addDaysYmd(meta.editionWeekStart, 7) : null,
    dataWindow: meta.dataWindow,
    source: meta.source,
    sourceUrl: meta.sourceUrl,
    totalModels: national.totalModels,
    strongThreshold: national.strongThreshold,
    totalRows: insights.totals.rows,
    uniquePlaces: insights.totals.uniquePlaces,
    regionCount: insights.totals.regions,
    questionCount: insights.totals.questions,
    consensus: {
      strong: national.all.strong,
      strongPct: national.all.strongPct,
      solo: national.all.solo,
      soloPct: national.all.soloPct,
      avgModels: national.all.avgModels,
      agreementPct: national.all.agreementPct,
      unanimous: insights.unanimousPlaces.length,
      unanimousPct,
      unanimousMostRegion: {
        shortName: insights.regionExtremes.mostUnanimous.shortName,
        count: insights.regionExtremes.mostUnanimous.unanimousPanel,
      },
      unanimousZeroRegions: insights.regionExtremes.zeroUnanimous.map((r) => r.shortName),
    },
    categoryGap: {
      strongestLabel: cafe.label,
      strongestAvg: cafe.avgModels,
      weakestLabel: dining.label,
      weakestAvg: dining.avgModels,
      gapPp: Math.round((cafe.avgModels - dining.avgModels) * 10) / 10,
      soloRatio: cafe.soloPct ? Math.round((dining.soloPct / cafe.soloPct) * 10) / 10 : 0,
      kindStats: insights.kindStats.map((k) => ({
        kind: k.kind,
        label: k.label,
        avgModels: k.avgModels,
        strongPct: k.strongPct,
        soloPct: k.soloPct,
        rows: k.rows,
        solo: k.solo,
      })),
    },
    modelSkew,
    flip: getFlipSummary(),
    weekly: getWeeklyShifts(),
  };
  return nationalCache;
}
