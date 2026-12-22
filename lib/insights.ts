/**
 * 「우천 코스」 전수 실측표 — GenRank.com 스냅샷 1,992개 추천 항목을 매번 직접 집계
 * ------------------------------------------------------------------------------
 * - 하드코딩된 발견 수치는 0개. getSnapshot() 의 12개 지역 · 83개 질문 · 1,992개 항목을
 *   전수 순회해 아래 4가지 발견과 카테고리/질문/브랜드 디렉터리 데이터를 계산한다.
 *   ① 지역별 AI 6곳 합의 극단 격차 (단독 추천 · 패널 6/6 만장일치 · 평균 합의)
 *   ② 카테고리(카페·식당·스터디카페) 합의 쏠림 차이
 *   ③ AI 서비스별 독립 추천 성향과 21쌍 겹침률(Jaccard)
 *   ④ 12개 지역 × 2·3·4시간 × 도보·대중교통·자차 = 108개 조합 비 노출 시뮬레이션
 * - /insights 페이지, 홈 상단 하이라이트, README 수치가 모두 이 파일에서 나온다.
 */
import type { Kind, Place, QuestionData, RegionData, Transport } from './types';
import { getSnapshot, findRegion } from './snapshot';
import { capModels, computeRegionConsensus, STRONG_THRESHOLD } from './consensus';
import { planCourse } from './course';
import { getSimForecast } from './weather';
import { TRANSPORT_LABEL, modelKo } from './labels';

export const GENRANK_WEB = 'https://www.genrank.com/ko-kr';
export const INSIGHTS_ANCHOR_SATURDAY = '2026-12-19T14:00:00+09:00';

/** GenRank.com 공개 페이지 URL 패턴 — 2026-12-22 실제 페이지 링크 href 로 확인 */
export const genrankCategoryUrl = (genrankKey: string): string => `${GENRANK_WEB}/c/${genrankKey}`;
export const genrankRegionCategoryUrl = (genrankKey: string, regionSlug: string): string =>
  `${GENRANK_WEB}/c/${genrankKey}/r/${regionSlug}`;
export const genrankEntityUrl = (placeSlug: string): string => `${GENRANK_WEB}/e/${encodeURIComponent(placeSlug)}`;
export const genrankQuestionUrl = (questionSlug: string): string =>
  `${GENRANK_WEB}/q/${encodeURIComponent(questionSlug)}`;

export type CategorySlug = 'cafe' | 'dining' | 'study';

export interface CategoryDef {
  slug: CategorySlug;
  kind: Kind;
  genrankKey: string;
  label: string;
  shortLabel: string;
  title: string;
  description: string;
}

/** /category/[slug] 3개 카테고리 정의 (GenRank 공개 카테고리 키와 동일) */
export const CATEGORIES: CategoryDef[] = [
  {
    slug: 'cafe',
    kind: 'cafe',
    genrankKey: 'places-cafes',
    label: '카페·베이커리',
    shortLabel: '카페',
    title: '카페·베이커리',
    description: '전국 12개 지역 카페·베이커리 질문에서 AI 6곳 중 4곳 이상이 함께 추천한 장소와 지역별 합의 격차',
  },
  {
    slug: 'dining',
    kind: 'dining',
    genrankKey: 'places-dining',
    label: '식당 (한·일·양·중 + 맛집)',
    shortLabel: '식당',
    title: '식당',
    description: '전국 12개 지역 한식·일식·양식·중식·맛집 59개 질문의 AI 6곳 합의 장소와 카테고리별 편차',
  },
  {
    slug: 'study',
    kind: 'study',
    genrankKey: 'places-study-cafes',
    label: '스터디카페',
    shortLabel: '스터디카페',
    title: '스터디카페',
    description: '전국 12개 지역 스터디카페 질문에서 AI 6곳이 가장 많이 함께 추천한 장소와 합의 순위',
  },
];

export function findCategory(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export interface InsightPlace {
  id: string;
  slug: string;
  name: string;
  regionSlug: string;
  regionName: string;
  regionShort: string;
  kind: Kind;
  categoryKey: string;
  categoryLabel: string;
  questionSlug: string;
  questionText: string;
  questionUrl: string;
  entityUrl: string;
  categoryUrl: string;
  regionCategoryUrl: string;
  /** 원자료 최근 4주 언급 AI 수 (패널 외 검색 AI 포함 가능) */
  models: number;
  /** 패널 6곳 기준 상한 처리 값 — 합의 분류에 사용 */
  capModels: number;
  /** 패널 6곳 중 실제 언급한 AI 수 (modelIds ∩ 패널) */
  panelModels: number;
  mentions: number;
  avgRank: number | null;
  bestRank: number | null;
  recentModels: number;
  recentRank: number | null;
  unanimous: boolean;
  solo: boolean;
  /** 같은 지역 안에서 이 장소가 등장한 질문 수 (예: 맛집 + 한식) */
  appearances: { questionKey: string; questionLabel: string; questionText: string; questionUrl: string; questionSlug: string }[];
}

export interface RegionConsensusStat {
  slug: string;
  name: string;
  shortName: string;
  total: number;
  uniquePlaces: number;
  strong: number;
  strongPct: number;
  solo: number;
  soloPct: number;
  avgModels: number;
  agreementPct: number;
  unanimousPanel: number;
  questions: number;
  topPlace: InsightPlace | null;
}

export interface KindStat {
  kind: Kind;
  slug: CategorySlug;
  label: string;
  questions: number;
  rows: number;
  strong: number;
  strongPct: number;
  solo: number;
  soloPct: number;
  avgModels: number;
  agreementPct: number;
  unanimousPanel: number;
  zeroStrongQuestions: number;
  top5MentionSharePct: number;
}

export interface ModelStat {
  id: string;
  name: string;
  koName: string;
  provider: string;
  uniquePlaces: number;
  exclusive: number;
  exclusivePct: number;
  topPair: { name: string; koName: string; jaccardPct: number; overlap: number };
}

export interface ModelPairOverlap {
  a: string;
  b: string;
  aKo: string;
  bKo: string;
  overlap: number;
  union: number;
  jaccardPct: number;
}

export interface RainSimRow {
  regionSlug: string;
  shortName: string;
  hours: 2 | 3 | 4;
  transport: Transport;
  transportLabel: string;
  score: number;
  gradeLabel: string;
  maxPop: number;
  peakCovered: boolean;
  legMinutes: number;
  outdoorPct: number;
  meanAgreementPct: number;
  strongStops: number;
  headline: string;
  stops: { time: string; kindLabel: string; name: string; isPeak: boolean }[];
  courseUrl: string;
}

export interface RainSimByHours {
  hours: 2 | 3 | 4;
  total: number;
  peakCovered: number;
  avgScore: number;
  minScore: number;
  maxScore: number;
}

export interface RainSimByTransport {
  transport: Transport;
  label: string;
  avgScore: number;
  avgLegMinutes: number;
}

export interface InsightsData {
  meta: {
    editionLabel: string;
    editionWeekStart: string | null;
    dataWindow: { from: string | null; to: string | null; weeks: number };
    methodologyVersion: string | null;
    source: string;
    sourceUrl: string;
    totalModels: number;
    regionCount: number;
    questionCount: number;
    placeCount: number;
  };
  totals: {
    rows: number;
    uniquePlaces: number;
    multiQuestionPlaces: number;
    regions: number;
    questions: number;
    panelModels: number;
  };
  regionStats: RegionConsensusStat[];
  regionExtremes: {
    mostAgreed: RegionConsensusStat;
    leastAgreed: RegionConsensusStat;
    mostSolo: RegionConsensusStat;
    leastSolo: RegionConsensusStat;
    mostUnanimous: RegionConsensusStat;
    zeroUnanimous: RegionConsensusStat[];
  };
  kindStats: KindStat[];
  modelStats: ModelStat[];
  modelPairs: ModelPairOverlap[];
  unanimousPlaces: InsightPlace[];
  topPlaces: InsightPlace[];
  rainSim: {
    anchorLabel: string;
    total: number;
    lowest: RainSimRow[];
    highest: RainSimRow[];
    byHours: RainSimByHours[];
    byTransport: RainSimByTransport[];
    peakCoveredTotal: number;
    lowestRegionHours: RainSimRow;
  };
  national: {
    strong: number;
    strongPct: number;
    solo: number;
    soloPct: number;
    avgModels: number;
    agreementPct: number;
  };
}

/** 홈 첫 화면 「빗길 AI 실측표」 카드 1장 — 숫자·분모·근거·회차·GenRank 링크를 모두 담는다 */
export interface HomeEvidenceCard {
  key: 'unanimity' | 'category' | 'models' | 'rain';
  step: string;
  kicker: string;
  /** 결론 숫자 (예: '만장일치 17곳') */
  figure: string;
  /** 분모·비교 대상 (예: '고유 장소 1,888곳 중 0.9%') */
  denominator: string;
  /** 근거 한 줄 (예: '김해 3곳 vs 울산 0곳 — 12개 지역 83개 질문 전수') */
  basis: string;
  /** 계산 위치·회차 (예: 'lib/insights.ts · 2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20') */
  method: string;
  genrankLabel: string;
  genrankUrl: string;
  detailUrl: string;
}

/** 홈 상단(클라이언트 컴포넌트)으로 넘기는 압축 하이라이트 — 직렬화 크기 최소 */
export interface HomeInsights {
  totalRows: number;
  uniquePlaces: number;
  regionCount: number;
  questionCount: number;
  totalModels: number;
  strongPct: number;
  strongCount: number;
  soloPct: number;
  soloCount: number;
  unanimousPlaces: number;
  unanimousMostRegion: { shortName: string; count: number };
  unanimousZeroRegions: string[];
  mostSolo: { shortName: string; soloPct: number; solo: number; total: number };
  leastSolo: { shortName: string; soloPct: number; solo: number; total: number };
  kindStats: { kind: Kind; label: string; avgModels: number; strongPct: number; soloPct: number }[];
  widestModel: { koName: string; uniquePlaces: number; exclusive: number; exclusivePct: number };
  narrowestModel: { koName: string; uniquePlaces: number; exclusive: number; exclusivePct: number };
  mostOverlapPair: { aKo: string; bKo: string; jaccardPct: number };
  rainTotal: number;
  rainLowest: { shortName: string; hours: number; transportLabel: string; score: number; gradeLabel: string };
  rainHighest: { shortName: string; hours: number; transportLabel: string; score: number; gradeLabel: string };
  rainPeakCoveredByHours: { hours: number; peakCovered: number; total: number }[];
  editionLabel: string;
  editionWeekStart: string | null;
  dataWindow: { from: string | null; to: string | null; weeks: number };
  /** 홈 첫 화면 실측 카드 4장 — 숫자·분모·근거·출처 링크 포함 (서버 계산) */
  evidence: HomeEvidenceCard[];
}

const round1 = (n: number): number => Math.round(n * 10) / 10;
const pct = (n: number, d: number): number => (d ? Math.round((n / d) * 1000) / 10 : 0);

interface Row {
  region: RegionData;
  question: QuestionData;
  place: Place;
}

const KIND_SLUG: Record<Kind, CategorySlug> = { cafe: 'cafe', dining: 'dining', study: 'study' };
const KIND_GENRANK: Record<Kind, string> = {
  cafe: 'places-cafes',
  dining: 'places-dining',
  study: 'places-study-cafes',
};
const KIND_TITLE: Record<Kind, string> = {
  cafe: '카페·베이커리',
  dining: '식당 (한식·일식·양식·중식·맛집)',
  study: '스터디카페',
};
const KIND_ORDER: Kind[] = ['cafe', 'dining', 'study'];

function allRows(): Row[] {
  const snap = getSnapshot();
  const rows: Row[] = [];
  for (const region of snap.regions) {
    for (const question of Object.values(region.questions)) {
      for (const place of question.places ?? []) rows.push({ region, question, place });
    }
  }
  return rows;
}

function panelIdSet(): Set<string> {
  return new Set(getSnapshot().meta.panel.models.map((m) => m.id));
}

function panelCount(place: Place, panel: Set<string>): number {
  return new Set(place.modelIds.filter((id) => panel.has(id))).size;
}

function toInsightPlace(row: Row, panel: Set<string>, appearances: Row[]): InsightPlace {
  const { place, question, region } = row;
  const genrankKey = KIND_GENRANK[row.question.kind] ?? genrankKeyOfQuestion(question.key);
  const pc = panelCount(place, panel);
  const cm = capModels(place.models, getSnapshot().meta.panel.totalModels || 6);
  const uniqAppear: InsightPlace['appearances'] = [];
  const seen = new Set<string>();
  for (const a of appearances) {
    if (seen.has(a.question.key)) continue;
    seen.add(a.question.key);
    uniqAppear.push({
      questionKey: a.question.key,
      questionLabel: a.question.label,
      questionText: a.question.text,
      questionUrl: a.question.url,
      questionSlug: a.question.slug,
    });
  }
  return {
    id: place.id,
    slug: place.slug,
    name: place.name,
    regionSlug: region.slug,
    regionName: region.name,
    regionShort: region.shortName,
    kind: question.kind,
    categoryKey: question.key,
    categoryLabel: question.label,
    questionSlug: question.slug,
    questionText: question.text,
    questionUrl: question.url,
    entityUrl: genrankEntityUrl(place.slug),
    categoryUrl: genrankCategoryUrl(genrankKey),
    regionCategoryUrl: genrankRegionCategoryUrl(genrankKey, region.slug),
    models: place.models,
    capModels: cm,
    panelModels: pc,
    mentions: place.mentions,
    avgRank: place.avgRank,
    bestRank: place.bestRank,
    recentModels: place.recentModels,
    recentRank: place.recentRank,
    unanimous: pc >= (getSnapshot().meta.panel.totalModels || 6),
    solo: cm <= 1,
    appearances: uniqAppear,
  };
}

function genrankKeyOfQuestion(key: string): string {
  if (key === 'places-cafes' || key === 'places-study-cafes') return key;
  return 'places-dining';
}

function compareConsensus(a: InsightPlace, b: InsightPlace): number {
  return (
    b.capModels - a.capModels ||
    b.panelModels - a.panelModels ||
    b.mentions - a.mentions ||
    (a.avgRank ?? 99) - (b.avgRank ?? 99) ||
    a.name.localeCompare(b.name, 'ko')
  );
}

/** 고유 장소(중복 질문 등장은 1곳으로 병합) — 합의 순 정렬 */
function uniquePlaces(rows: Row[], panel: Set<string>): InsightPlace[] {
  const byId = new Map<string, Row[]>();
  for (const r of rows) {
    const list = byId.get(r.place.id);
    if (list) list.push(r);
    else byId.set(r.place.id, [r]);
  }
  const out: InsightPlace[] = [];
  for (const list of byId.values()) {
    const best = [...list].sort((x, y) => {
      const xc = capModels(x.place.models, 6) - capModels(y.place.models, 6);
      if (xc !== 0) return -xc;
      if (x.place.mentions !== y.place.mentions) return y.place.mentions - x.place.mentions;
      const xr = x.place.avgRank ?? 99;
      const yr = y.place.avgRank ?? 99;
      return xr - yr;
    })[0];
    out.push(toInsightPlace(best, panel, list));
  }
  return out.sort(compareConsensus);
}

/** 비 노출 시뮬레이션 — 토요일 오후 2시 기준, rain 시나리오 × 108개 조합 전수 계산 */
function simulateRain(): InsightsData['rainSim'] {
  const snap = getSnapshot();
  const anchor = new Date(INSIGHTS_ANCHOR_SATURDAY);
  const rows: RainSimRow[] = [];
  const hoursList: (2 | 3 | 4)[] = [2, 3, 4];
  const transports: Transport[] = ['walk', 'transit', 'car'];
  for (const region of snap.regions) {
    for (const hours of hoursList) {
      for (const transport of transports) {
        const forecast = getSimForecast(anchor, 9, 'rain');
        const c = planCourse(forecast, {
          regionSlug: region.slug,
          hours,
          transport,
          mode: 'rain',
          seed: 0,
          replan: false,
          pins: {},
          avoid: [],
          now: anchor,
        });
        rows.push({
          regionSlug: region.slug,
          shortName: region.shortName,
          hours,
          transport,
          transportLabel: TRANSPORT_LABEL[transport],
          score: c.risk.score,
          gradeLabel: c.risk.gradeLabel,
          maxPop: c.weather.window.maxPop,
          peakCovered: c.risk.peakCovered,
          legMinutes: c.risk.legMinutes,
          outdoorPct: c.risk.outdoorPct,
          meanAgreementPct: c.risk.meanAgreementPct,
          strongStops: c.risk.strongStops,
          headline: c.course.headline,
          stops: c.course.stops.map((s) => ({
            time: s.startLabel,
            kindLabel: s.kindLabel,
            name: s.place.name,
            isPeak: s.weather.isPeak,
          })),
          courseUrl: `/?region=${region.slug}&hours=${hours}&transport=${transport}&mode=rain&seed=0`,
        });
      }
    }
  }
  const sorted = [...rows].sort(
    (a, b) => a.score - b.score || a.outdoorPct - b.outdoorPct || a.shortName.localeCompare(b.shortName, 'ko'),
  );
  const highest = [...rows].sort(
    (a, b) =>
      b.score - a.score || b.legMinutes - a.legMinutes || a.shortName.localeCompare(b.shortName, 'ko'),
  );
  const byHours: RainSimByHours[] = hoursList.map((h) => {
    const sub = rows.filter((r) => r.hours === h);
    return {
      hours: h,
      total: sub.length,
      peakCovered: sub.filter((r) => r.peakCovered).length,
      avgScore: round1(sub.reduce((a, b) => a + b.score, 0) / sub.length),
      minScore: Math.min(...sub.map((r) => r.score)),
      maxScore: Math.max(...sub.map((r) => r.score)),
    };
  });
  const byTransport: RainSimByTransport[] = transports.map((t) => {
    const sub = rows.filter((r) => r.transport === t);
    return {
      transport: t,
      label: TRANSPORT_LABEL[t],
      avgScore: round1(sub.reduce((a, b) => a + b.score, 0) / sub.length),
      avgLegMinutes: round1(sub.reduce((a, b) => a + b.legMinutes, 0) / sub.length),
    };
  });
  return {
    anchorLabel: '토요일 오후 2시 · 비 오는 날 시나리오(강수확률 85→95→80% 피크)',
    total: rows.length,
    lowest: sorted.slice(0, 6),
    highest: highest.slice(0, 6),
    byHours,
    byTransport,
    peakCoveredTotal: rows.filter((r) => r.peakCovered).length,
    lowestRegionHours: sorted[0],
  };
}

let cached: InsightsData | null = null;

export function getInsights(): InsightsData {
  if (cached) return cached;
  const snap = getSnapshot();
  const meta = snap.meta;
  const totalModels = meta.panel.totalModels || 6;
  const panel = panelIdSet();
  const rows = allRows();
  const places = uniquePlaces(rows, panel);

  const nationalConsensus = {
    total: rows.length,
    strong: rows.filter((r) => capModels(r.place.models, totalModels) >= STRONG_THRESHOLD).length,
    solo: rows.filter((r) => capModels(r.place.models, totalModels) <= 1).length,
    avgModels: round1(rows.reduce((a, r) => a + capModels(r.place.models, totalModels), 0) / rows.length),
    agreementPct: Math.round(
      (rows.reduce((a, r) => a + capModels(r.place.models, totalModels), 0) / rows.length / totalModels) * 1000,
    ) / 10,
  };

  // ① 지역별 합의 극단 격차
  const regionStats: RegionConsensusStat[] = snap.regions.map((region) => {
    const c = computeRegionConsensus(region, totalModels);
    const rRows = rows.filter((r) => r.region.slug === region.slug);
    const rPlaces = places.filter((p) => p.regionSlug === region.slug);
    return {
      slug: region.slug,
      name: region.name,
      shortName: region.shortName,
      total: c.all.total,
      uniquePlaces: rPlaces.length,
      strong: c.all.strong,
      strongPct: c.all.strongPct,
      solo: c.all.solo,
      soloPct: c.all.soloPct,
      avgModels: c.all.avgModels,
      agreementPct: c.all.agreementPct,
      unanimousPanel: rPlaces.filter((p) => p.unanimous).length,
      questions: c.questions,
      topPlace: rPlaces[0] ?? null,
    };
  });
  const byAvg = [...regionStats].sort((a, b) => b.avgModels - a.avgModels || a.shortName.localeCompare(b.shortName, 'ko'));
  const bySolo = [...regionStats].sort((a, b) => b.soloPct - a.soloPct || a.shortName.localeCompare(b.shortName, 'ko'));
  const byUnanimous = [...regionStats].sort(
    (a, b) => b.unanimousPanel - a.unanimousPanel || b.avgModels - a.avgModels || a.shortName.localeCompare(b.shortName, 'ko'),
  );
  const zeroUnanimous = regionStats.filter((r) => r.unanimousPanel === 0);
  const regionExtremes = {
    mostAgreed: byAvg[0],
    leastAgreed: byAvg[byAvg.length - 1],
    mostSolo: bySolo[0],
    leastSolo: bySolo[bySolo.length - 1],
    mostUnanimous: byUnanimous[0],
    zeroUnanimous,
  };

  // ② 카테고리 합의 쏠림
  const kindStats: KindStat[] = KIND_ORDER.map((kind) => {
    const kRows = rows.filter((r) => r.question.kind === kind);
    const kPlaces = places.filter((p) => p.kind === kind);
    const qs = snap.regions.flatMap((r) => Object.values(r.questions).filter((q) => q.kind === kind));
    const strongRows = kRows.filter((r) => capModels(r.place.models, totalModels) >= STRONG_THRESHOLD).length;
    const soloRows = kRows.filter((r) => capModels(r.place.models, totalModels) <= 1).length;
    const avg = round1(kRows.reduce((a, r) => a + capModels(r.place.models, totalModels), 0) / kRows.length);
    const shares = qs.map((q) => {
      const sorted = [...q.places].sort((a, b) => b.mentions - a.mentions);
      const totalMentions = sorted.reduce((a, p) => a + p.mentions, 0);
      return totalMentions ? (sorted.slice(0, 5).reduce((a, p) => a + p.mentions, 0) / totalMentions) * 100 : 0;
    });
    return {
      kind,
      slug: KIND_SLUG[kind],
      label: KIND_TITLE[kind],
      questions: qs.length,
      rows: kRows.length,
      strong: strongRows,
      strongPct: pct(strongRows, kRows.length),
      solo: soloRows,
      soloPct: pct(soloRows, kRows.length),
      avgModels: avg,
      agreementPct: round1((avg / totalModels) * 100),
      unanimousPanel: kPlaces.filter((p) => p.unanimous).length,
      zeroStrongQuestions: qs.filter((q) => !q.places.some((p) => capModels(p.models, totalModels) >= STRONG_THRESHOLD)).length,
      top5MentionSharePct: round1(shares.reduce((a, b) => a + b, 0) / shares.length),
    };
  });

  // ③ AI 서비스별 독립 추천 · 겹침
  const modelSets = new Map<string, Set<string>>();
  for (const m of meta.panel.models) modelSets.set(m.id, new Set());
  for (const r of rows) {
    for (const id of new Set(r.place.modelIds)) {
      if (modelSets.has(id)) modelSets.get(id)!.add(r.place.id);
    }
  }
  const pairs: ModelPairOverlap[] = [];
  for (let i = 0; i < meta.panel.models.length; i++) {
    for (let j = i + 1; j < meta.panel.models.length; j++) {
      const A = meta.panel.models[i];
      const B = meta.panel.models[j];
      const sa = modelSets.get(A.id)!;
      const sb = modelSets.get(B.id)!;
      let overlap = 0;
      for (const id of sa) if (sb.has(id)) overlap++;
      const union = sa.size + sb.size - overlap;
      pairs.push({
        a: A.id,
        b: B.id,
        aKo: modelKo(A.id),
        bKo: modelKo(B.id),
        overlap,
        union,
        jaccardPct: round1((overlap / union) * 100),
      });
    }
  }
  const pairsDesc = [...pairs].sort((a, b) => b.jaccardPct - a.jaccardPct);
  const pairsAsc = [...pairs].sort((a, b) => a.jaccardPct - b.jaccardPct);
  const modelStats: ModelStat[] = meta.panel.models
    .map((m) => {
      const set = modelSets.get(m.id)!;
      let exclusive = 0;
      for (const id of set) {
        let onlyThis = true;
        for (const other of meta.panel.models) {
          if (other.id === m.id) continue;
          if (modelSets.get(other.id)!.has(id)) {
            onlyThis = false;
            break;
          }
        }
        if (onlyThis) exclusive++;
      }
      const p1 = pairsDesc.find((p) => p.a === m.id || p.b === m.id);
      const topPair = p1
        ? {
            name: p1.a === m.id ? p1.b : p1.a,
            koName: p1.a === m.id ? p1.bKo : p1.aKo,
            jaccardPct: p1.jaccardPct,
            overlap: p1.overlap,
          }
        : { name: '', koName: '', jaccardPct: 0, overlap: 0 };
      return {
        id: m.id,
        name: m.name,
        koName: modelKo(m.id),
        provider: m.provider,
        uniquePlaces: set.size,
        exclusive,
        exclusivePct: pct(exclusive, set.size),
        topPair,
      };
    })
    .sort((a, b) => b.uniquePlaces - a.uniquePlaces);

  const unanimousPlaces = places.filter((p) => p.unanimous).sort(compareConsensus);
  const topPlaces = places.slice(0, 30);

  const rainSim = simulateRain();

  cached = {
    meta: {
      editionLabel: meta.editionLabel ?? '최신 회차',
      editionWeekStart: meta.editionWeekStart,
      dataWindow: meta.dataWindow,
      methodologyVersion: meta.methodologyVersion,
      source: meta.source,
      sourceUrl: meta.sourceUrl,
      totalModels,
      regionCount: snap.regions.length,
      questionCount: meta.questionCount,
      placeCount: meta.placeCount,
    },
    totals: {
      rows: rows.length,
      uniquePlaces: places.length,
      multiQuestionPlaces: places.filter((p) => p.appearances.length > 1).length,
      regions: snap.regions.length,
      questions: meta.questionCount,
      panelModels: totalModels,
    },
    regionStats,
    regionExtremes,
    kindStats,
    modelStats,
    modelPairs: pairsDesc,
    unanimousPlaces,
    topPlaces,
    rainSim,
    national: {
      strong: nationalConsensus.strong,
      strongPct: pct(nationalConsensus.strong, nationalConsensus.total),
      solo: nationalConsensus.solo,
      soloPct: pct(nationalConsensus.solo, nationalConsensus.total),
      avgModels: nationalConsensus.avgModels,
      agreementPct: nationalConsensus.agreementPct,
    },
  };
  return cached;
}

/** 홈 첫 화면·헤드라인용 압축 하이라이트 */
export function getHomeInsights(): HomeInsights {
  const d = getInsights();
  const snap = getSnapshot();
  const cafe = d.kindStats.find((k) => k.kind === 'cafe')!;
  const dining = d.kindStats.find((k) => k.kind === 'dining')!;
  const study = d.kindStats.find((k) => k.kind === 'study')!;
  const widest = [...d.modelStats].sort((a, b) => b.exclusivePct - a.exclusivePct || b.exclusive - a.exclusive)[0];
  const narrowest = [...d.modelStats].sort((a, b) => a.exclusivePct - b.exclusivePct)[0];
  const topPair = d.modelPairs[0];
  const lowPair = d.modelPairs[d.modelPairs.length - 1];
  const nf = (n: number) => n.toLocaleString('ko-KR');
  const edition = d.meta.editionLabel;
  const dataWindow = d.meta.dataWindow;
  const windowLine = `최근 ${dataWindow.weeks}주 ${dataWindow.from ?? '—'}~${dataWindow.to ?? '—'}`;
  const methodLine = `lib/insights.ts · ${edition} · ${windowLine}`;
  const unanimityPct = d.totals.uniquePlaces ? round1((d.unanimousPlaces.length / d.totals.uniquePlaces) * 100) : 0;
  const h2 = d.rainSim.byHours.find((h) => h.hours === 2)!;
  const h3 = d.rainSim.byHours.find((h) => h.hours === 3)!;
  const h4 = d.rainSim.byHours.find((h) => h.hours === 4)!;
  const soloRatio = cafe.soloPct ? round1(dining.soloPct / cafe.soloPct) : 0;
  const mostUnanimousRegion = snap.regions.find((r) => r.slug === d.regionExtremes.mostUnanimous.slug);
  const unanimityQuestionUrl = mostUnanimousRegion?.questions['places-cafes']?.url ?? GENRANK_WEB;
  const lowestRegion = snap.regions.find((r) => r.slug === d.rainSim.lowest[0].regionSlug);
  const lowestQuestionUrl = lowestRegion?.questions['places-cafes']?.url ?? GENRANK_WEB;
  const evidence: HomeEvidenceCard[] = [
    {
      key: 'unanimity',
      step: '발견 1',
      kicker: '지역별 AI 6곳 합의 격차',
      figure: `만장일치 ${d.unanimousPlaces.length}곳`,
      denominator: `고유 장소 ${nf(d.totals.uniquePlaces)}곳 중 ${unanimityPct}% · 추천 항목 ${nf(d.totals.rows)}개`,
      basis: `${d.regionExtremes.mostUnanimous.shortName} ${d.regionExtremes.mostUnanimous.unanimousPanel}곳 vs ${d.regionExtremes.zeroUnanimous.map((r) => r.shortName).join('·') || '—'} 0곳 — ${d.totals.regions}개 지역 ${d.totals.questions}개 질문 전수`,
      method: methodLine,
      genrankLabel: `GenRank ${d.regionExtremes.mostUnanimous.shortName} 카페 질문`,
      genrankUrl: unanimityQuestionUrl,
      detailUrl: '/insights#finding-region',
    },
    {
      key: 'category',
      step: '발견 2',
      kicker: '식당 vs 카페 합의 쏠림',
      figure: `식당 단독 ${dining.soloPct}% vs 카페 ${cafe.soloPct}%`,
      denominator: `식당 ${dining.solo}/${nf(dining.rows)}개 · 카페 ${cafe.solo}/${nf(cafe.rows)}개 · ${soloRatio}배`,
      basis: `식당 질문 ${dining.questions}개 중 ${dining.zeroStrongQuestions}개는 4곳+ 합의 0곳 · 평균 합의 식당 ${dining.avgModels}/6 vs 카페 ${cafe.avgModels}/6`,
      method: methodLine,
      genrankLabel: 'GenRank 식당 카테고리',
      genrankUrl: genrankCategoryUrl('places-dining'),
      detailUrl: '/insights#finding-category',
    },
    {
      key: 'models',
      step: '발견 3',
      kicker: 'AI 서비스별 독립 추천',
      figure: `Claude 단독 ${d.modelStats.find((m) => m.koName === 'Claude')?.exclusivePct ?? 0}%`,
      denominator: `Claude ${d.modelStats.find((m) => m.koName === 'Claude')?.exclusive ?? 0}/${nf(d.modelStats.find((m) => m.koName === 'Claude')?.uniquePlaces ?? 0)}곳 · ChatGPT ${(d.modelStats.find((m) => m.koName === 'ChatGPT')?.exclusivePct ?? 0).toFixed(1)}% · ${widest.koName} ${widest.exclusivePct.toFixed(1)}%`,
      basis: `패널 AI ${d.meta.totalModels}곳 추천 집합 교차 비교(21쌍) · 최고 겹침 ${topPair.aKo}×${topPair.bKo} ${topPair.jaccardPct}% · 최저 겹침 ${lowPair.aKo}×${lowPair.bKo} ${lowPair.jaccardPct}% · 가장 좁게 추천한 AI는 ${narrowest.koName}(${narrowest.exclusive}/${nf(narrowest.uniquePlaces)}곳)`,
      method: methodLine,
      genrankLabel: 'GenRank.com 패널 6곳',
      genrankUrl: GENRANK_WEB,
      detailUrl: '/insights#finding-models',
    },
    {
      key: 'rain',
      step: '발견 4',
      kicker: '시간대별 비 노출 시뮬레이션',
      figure: `2시간 피크 대피 ${h2.peakCovered}/${h2.total} vs 3·4시간 ${h3.peakCovered + h4.peakCovered}/${h3.total + h4.total}`,
      denominator: `${d.meta.regionCount}개 지역×2·3·4시간×도보·대중교통·자차 = ${d.rainSim.total}개 조합 전수 · 최저 ${d.rainSim.lowest[0].score}점(${d.rainSim.lowest[0].shortName} ${d.rainSim.lowest[0].hours}시간 ${d.rainSim.lowest[0].transportLabel})~최고 ${d.rainSim.highest[0].score}점(${d.rainSim.highest[0].shortName} ${d.rainSim.highest[0].hours}시간 ${d.rainSim.highest[0].transportLabel})`,
      basis: `45분 이상 실내 체류가 강수 피크를 덮은 조합 ${d.rainSim.peakCoveredTotal}/${d.rainSim.total} · lib/risk.ts 비 노출 점수(0~100, 낮을수록 안전)`,
      method: methodLine,
      genrankLabel: 'GenRank.com 장소 원자료',
      genrankUrl: lowestQuestionUrl,
      detailUrl: '/insights#finding-rain',
    },
  ];
  return {
    totalRows: d.totals.rows,
    uniquePlaces: d.totals.uniquePlaces,
    regionCount: d.totals.regions,
    questionCount: d.totals.questions,
    totalModels: d.meta.totalModels,
    strongPct: d.national.strongPct,
    strongCount: d.national.strong,
    soloPct: d.national.soloPct,
    soloCount: d.national.solo,
    unanimousPlaces: d.unanimousPlaces.length,
    unanimousMostRegion: { shortName: d.regionExtremes.mostUnanimous.shortName, count: d.regionExtremes.mostUnanimous.unanimousPanel },
    unanimousZeroRegions: d.regionExtremes.zeroUnanimous.map((r) => r.shortName),
    mostSolo: { shortName: d.regionExtremes.mostSolo.shortName, soloPct: d.regionExtremes.mostSolo.soloPct, solo: d.regionExtremes.mostSolo.solo, total: d.regionExtremes.mostSolo.total },
    leastSolo: { shortName: d.regionExtremes.leastSolo.shortName, soloPct: d.regionExtremes.leastSolo.soloPct, solo: d.regionExtremes.leastSolo.solo, total: d.regionExtremes.leastSolo.total },
    kindStats: [cafe, dining, study].map((k) => ({ kind: k.kind, label: k.label, avgModels: k.avgModels, strongPct: k.strongPct, soloPct: k.soloPct })),
    widestModel: { koName: widest.koName, uniquePlaces: widest.uniquePlaces, exclusive: widest.exclusive, exclusivePct: widest.exclusivePct },
    narrowestModel: { koName: narrowest.koName, uniquePlaces: narrowest.uniquePlaces, exclusive: narrowest.exclusive, exclusivePct: narrowest.exclusivePct },
    mostOverlapPair: { aKo: topPair.aKo, bKo: topPair.bKo, jaccardPct: topPair.jaccardPct },
    rainTotal: d.rainSim.total,
    rainLowest: {
      shortName: d.rainSim.lowest[0].shortName,
      hours: d.rainSim.lowest[0].hours,
      transportLabel: d.rainSim.lowest[0].transportLabel,
      score: d.rainSim.lowest[0].score,
      gradeLabel: d.rainSim.lowest[0].gradeLabel,
    },
    rainHighest: {
      shortName: d.rainSim.highest[0].shortName,
      hours: d.rainSim.highest[0].hours,
      transportLabel: d.rainSim.highest[0].transportLabel,
      score: d.rainSim.highest[0].score,
      gradeLabel: d.rainSim.highest[0].gradeLabel,
    },
    rainPeakCoveredByHours: d.rainSim.byHours.map((h) => ({ hours: h.hours, peakCovered: h.peakCovered, total: h.total })),
    editionLabel: edition,
    editionWeekStart: d.meta.editionWeekStart,
    dataWindow,
    evidence,
  };
}

/* ───────────── /category/[slug] · /question/[id] · /brand/[slug] 페이지 데이터 ───────────── */

export interface CategoryQuestionRow {
  slug: string;
  text: string;
  regionSlug: string;
  regionShort: string;
  questionUrl: string;
  placesCount: number;
  strongCount: number;
  soloCount: number;
  avgModels: number;
  topPlace: InsightPlace | null;
}

export interface CategoryRegionRow {
  slug: string;
  shortName: string;
  name: string;
  rows: number;
  strong: number;
  strongPct: number;
  solo: number;
  soloPct: number;
  avgModels: number;
  unanimousPanel: number;
  topPlace: InsightPlace | null;
  questionUrl: string | null;
  questionSlug: string | null;
  genrankRegionCategoryUrl: string;
}

export interface CategoryData {
  def: CategoryDef;
  stat: KindStat;
  regions: CategoryRegionRow[];
  questions: CategoryQuestionRow[];
  topPlaces: InsightPlace[];
  genrankCategoryUrl: string;
  national: { totalModels: number; strongThreshold: number };
  editionLabel: string;
  meta: {
    editionLabel: string;
    editionWeekStart: string | null;
    dataWindow: { from: string | null; to: string | null; weeks: number };
    methodologyVersion: string | null;
  };
}

export function getCategoryData(slug: string): CategoryData | null {
  const def = findCategory(slug);
  if (!def) return null;
  const d = getInsights();
  const stat = d.kindStats.find((k) => k.kind === def.kind)!;
  const snap = getSnapshot();
  const panel = panelIdSet();
  const totalModels = snap.meta.panel.totalModels || 6;
  const rows = allRows().filter((r) => r.question.kind === def.kind);
  const places = uniquePlaces(rows, panel);
  const topPlaces = places.filter((p) => p.kind === def.kind).slice(0, 24);

  const regions: CategoryRegionRow[] = snap.regions.map((region) => {
    const rRows = rows.filter((r) => r.region.slug === region.slug);
    const rPlaces = places.filter((p) => p.regionSlug === region.slug);
    const q = Object.values(region.questions)
      .filter((x) => x.kind === def.kind)
      .sort((a, b) => b.places.length - a.places.length)[0];
    const strong = rRows.filter((r) => capModels(r.place.models, totalModels) >= STRONG_THRESHOLD).length;
    const solo = rRows.filter((r) => capModels(r.place.models, totalModels) <= 1).length;
    return {
      slug: region.slug,
      shortName: region.shortName,
      name: region.name,
      rows: rRows.length,
      strong,
      strongPct: pct(strong, rRows.length),
      solo,
      soloPct: pct(solo, rRows.length),
      avgModels: rRows.length
        ? round1(rRows.reduce((a, r) => a + capModels(r.place.models, totalModels), 0) / rRows.length)
        : 0,
      unanimousPanel: rPlaces.filter((p) => p.unanimous).length,
      topPlace: rPlaces[0] ?? null,
      questionUrl: q?.url ?? null,
      questionSlug: q?.slug ?? null,
      genrankRegionCategoryUrl: genrankRegionCategoryUrl(def.genrankKey, region.slug),
    };
  });

  const questions: CategoryQuestionRow[] = snap.regions.flatMap((region) =>
    Object.values(region.questions)
      .filter((q) => q.kind === def.kind)
      .map((q) => {
        const qPlaces = uniquePlaces(
          q.places.map((p) => ({ region, question: q, place: p })),
          panel,
        );
        const strong = q.places.filter((p) => capModels(p.models, totalModels) >= STRONG_THRESHOLD).length;
        const solo = q.places.filter((p) => capModels(p.models, totalModels) <= 1).length;
        return {
          slug: q.slug,
          text: q.text,
          regionSlug: region.slug,
          regionShort: region.shortName,
          questionUrl: q.url,
          placesCount: q.places.length,
          strongCount: strong,
          soloCount: solo,
          avgModels: q.places.length
            ? round1(q.places.reduce((a, p) => a + capModels(p.models, totalModels), 0) / q.places.length)
            : 0,
          topPlace: qPlaces[0] ?? null,
        };
      }),
  );
  questions.sort((a, b) => b.strongCount - a.strongCount || b.avgModels - a.avgModels || a.text.localeCompare(b.text, 'ko'));

  return {
    def,
    stat,
    regions,
    questions,
    topPlaces,
    genrankCategoryUrl: genrankCategoryUrl(def.genrankKey),
    national: { totalModels, strongThreshold: STRONG_THRESHOLD },
    editionLabel: d.meta.editionLabel,
    meta: {
      editionLabel: d.meta.editionLabel,
      editionWeekStart: d.meta.editionWeekStart,
      dataWindow: d.meta.dataWindow,
      methodologyVersion: d.meta.methodologyVersion,
    },
  };
}

export interface QuestionDataRow {
  slug: string;
  key: string;
  kind: Kind;
  label: string;
  text: string;
  regionSlug: string;
  regionName: string;
  regionShort: string;
  questionUrl: string;
  genrankCategoryUrl: string;
  genrankRegionCategoryUrl: string;
  published: boolean | null;
  entityCount: number;
  modelsAgreeing: number;
  weekStart: string | null;
  measuredAt: string | null;
  places: InsightPlace[];
  strongCount: number;
  soloCount: number;
  unanimousCount: number;
  avgModels: number;
  top5MentionSharePct: number;
  totalModels: number;
  strongThreshold: number;
  editionLabel: string;
}

/** 질문 slug(id) 로 단일 질문 데이터 조회 */
export function getQuestionById(id: string): QuestionDataRow | null {
  const snap = getSnapshot();
  const panel = panelIdSet();
  const totalModels = snap.meta.panel.totalModels || 6;
  for (const region of snap.regions) {
    for (const q of Object.values(region.questions)) {
      if (q.slug !== id && q.key !== id) continue;
      const rows: Row[] = (q.places ?? []).map((p) => ({ region, question: q, place: p }));
      const places = uniquePlaces(rows, panel);
      const sorted = [...q.places].sort((a, b) => b.mentions - a.mentions);
      const totalMentions = sorted.reduce((a, p) => a + p.mentions, 0);
      const genrankKey = KIND_GENRANK[q.kind] ?? 'places-dining';
      return {
        slug: q.slug,
        key: q.key,
        kind: q.kind,
        label: q.label,
        text: q.text,
        regionSlug: region.slug,
        regionName: region.name,
        regionShort: region.shortName,
        questionUrl: q.url,
        genrankCategoryUrl: genrankCategoryUrl(genrankKey),
        genrankRegionCategoryUrl: genrankRegionCategoryUrl(genrankKey, region.slug),
        published: q.published,
        entityCount: q.entityCount,
        modelsAgreeing: q.modelsAgreeing,
        weekStart: q.weekStart,
        measuredAt: q.measuredAt,
        places,
        strongCount: q.places.filter((p) => capModels(p.models, totalModels) >= STRONG_THRESHOLD).length,
        soloCount: q.places.filter((p) => capModels(p.models, totalModels) <= 1).length,
        unanimousCount: places.filter((p) => p.unanimous).length,
        avgModels: q.places.length
          ? round1(q.places.reduce((a, p) => a + capModels(p.models, totalModels), 0) / q.places.length)
          : 0,
        top5MentionSharePct: totalMentions
          ? round1((sorted.slice(0, 5).reduce((a, p) => a + p.mentions, 0) / totalMentions) * 100)
          : 0,
        totalModels,
        strongThreshold: STRONG_THRESHOLD,
        editionLabel: snap.meta.editionLabel ?? '최신 회차',
      };
    }
  }
  return null;
}

export interface QuestionIndexItem {
  slug: string;
  key: string;
  kind: Kind;
  label: string;
  text: string;
  regionSlug: string;
  regionShort: string;
  avgModels: number;
  strongCount: number;
  placesCount: number;
  published: boolean | null;
}

export function getAllQuestionIndex(): QuestionIndexItem[] {
  const snap = getSnapshot();
  const totalModels = snap.meta.panel.totalModels || 6;
  const out: QuestionIndexItem[] = [];
  for (const region of snap.regions) {
    for (const q of Object.values(region.questions)) {
      out.push({
        slug: q.slug,
        key: q.key,
        kind: q.kind,
        label: q.label,
        text: q.text,
        regionSlug: region.slug,
        regionShort: region.shortName,
        avgModels: q.places.length
          ? round1(q.places.reduce((a, p) => a + capModels(p.models, totalModels), 0) / q.places.length)
          : 0,
        strongCount: q.places.filter((p) => capModels(p.models, totalModels) >= STRONG_THRESHOLD).length,
        placesCount: q.places.length,
        published: q.published,
      });
    }
  }
  return out;
}

/** 홈·카테고리에서 내부 링크로 쓸 주요 질문 18개 (지역별 카페 12 + 대표 식당·스터디 6) */
export function getFeaturedQuestions(limit = 18): QuestionIndexItem[] {
  const all = getAllQuestionIndex();
  const cafes = all.filter((q) => q.kind === 'cafe');
  const others = all
    .filter((q) => q.kind !== 'cafe')
    .sort((a, b) => b.avgModels - a.avgModels || b.strongCount - a.strongCount || a.text.localeCompare(b.text, 'ko'));
  return [...cafes, ...others].slice(0, limit);
}

export interface BrandData {
  place: InsightPlace;
  rank: number;
  totalBrands: number;
  sameRegion: InsightPlace[];
  sameCategoryTop: InsightPlace[];
  regionConsensus: RegionConsensusStat | null;
  regionUrl: string;
  categorySlug: CategorySlug;
}

export function getBrandList(): InsightPlace[] {
  return getInsights().topPlaces;
}

/** /brand/[slug] — 상위 합의 장소 30곳 중 slug 로 조회 (한글 slug는 URL 디코딩 후 전달됨) */
export function getBrandData(slug: string): BrandData | null {
  const d = getInsights();
  const decoded = (() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  })();
  const list = d.topPlaces;
  const idx = list.findIndex((p) => p.slug === slug || p.slug === decoded);
  if (idx < 0) return null;
  const place = list[idx];
  const snap = getSnapshot();
  const region = findRegion(place.regionSlug);
  const panel = panelIdSet();
  const regionPlaces = region
    ? uniquePlaces(
        allRows().filter((r) => r.region.slug === region.slug),
        panel,
      )
    : [];
  const sameRegion = regionPlaces.filter((p) => p.id !== place.id).slice(0, 8);
  const sameCategoryTop = list
    .filter((p) => p.kind === place.kind && p.id !== place.id && p.regionSlug !== place.regionSlug)
    .slice(0, 6);
  return {
    place,
    rank: idx + 1,
    totalBrands: list.length,
    sameRegion,
    sameCategoryTop,
    regionConsensus: d.regionStats.find((r) => r.slug === place.regionSlug) ?? null,
    regionUrl: `/region/${place.regionSlug}`,
    categorySlug: KIND_SLUG[place.kind],
  };
}
