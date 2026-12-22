import type {
  ConsensusBucket,
  ConsensusCategoryRow,
  ConsensusGap,
  ConsensusPlaceRef,
  ConsensusQuestionLink,
  Kind,
  NationalConsensus,
  Place,
  QuestionData,
  RegionData,
  RegionSummary,
} from './types';
import { getSnapshot } from './snapshot';

/** 「AI 6곳 공통 추천」 기준 — 최근 4주 동안 4곳 이상의 AI가 언급 */
export const STRONG_THRESHOLD = 4;
/** 「이번 회차 새로 주목받은 곳」 기준 — 이번 회차(단일 측정)에서 3곳 이상 언급, 4주 합의는 3곳 이하 */
export const RISING_RECENT_THRESHOLD = 3;
export const RISING_FOUR_WEEK_MAX = 3;
/** 「이번 회차 하락 후보」 — 최근 4주 합의 4곳 이상이었는데 이번 회차(단일 측정) 언급 1곳 이하 */
export const COOLING_RECENT_MAX = 1;

const KIND_ORDER: Kind[] = ['cafe', 'dining', 'study'];
const KIND_TITLE: Record<Kind, string> = {
  cafe: '카페·베이커리',
  dining: '식당 (한·일·양·중식 + 맛집)',
  study: '스터디카페',
};

export const CONSENSUS_METHODOLOGY =
  'GenRank.com API v2 스냅샷의 각 질문 상위 24곳(스냅샷 수록분)을 모집단으로, 장소별 「최근 4주 언급 AI 수(models)」를 AI 패널 6곳 기준으로 상한 처리해 계산합니다. ' +
  '4곳 이상 = 공통 추천, 2~3곳 = 부분 합의, 1곳 이하 = 단독 추천. 평균 합의 AI 수 = Σ models ÷ 장소 수, 합의도 = 평균 합의 AI 수 ÷ 6. ' +
  '원자료의 models에는 패널 외 모델(예: 구글 AI 모드·Bing Copilot) 언급이 포함될 수 있어 6을 넘는 값은 6으로 상한 처리했습니다.';

interface Row {
  place: Place;
  question: QuestionData;
  kind: Kind;
}

function pct(n: number, d: number): number {
  return d ? Math.round((n / d) * 1000) / 10 : 0;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function capModels(models: number, totalModels: number): number {
  return Math.max(0, Math.min(models, totalModels));
}

function rowsOfQuestions(questions: QuestionData[]): Row[] {
  const rows: Row[] = [];
  for (const q of questions) {
    for (const place of q.places ?? []) rows.push({ place, question: q, kind: q.kind });
  }
  return rows;
}

function regionQuestions(region: RegionData): QuestionData[] {
  return Object.values(region.questions);
}

function toRef(row: Row, totalModels: number): ConsensusPlaceRef {
  const { place, question } = row;
  return {
    id: place.id,
    name: place.name,
    slug: place.slug,
    models: place.models,
    capModels: capModels(place.models, totalModels),
    mentions: place.mentions,
    avgRank: place.avgRank,
    recentModels: place.recentModels,
    kind: row.kind,
    categoryKey: question.key,
    categoryLabel: question.label,
    questionText: question.text,
    questionUrl: question.url,
    entityUrl: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(place.slug)}`,
  };
}

function byConsensus(a: Row, b: Row, totalModels: number): number {
  const am = capModels(a.place.models, totalModels);
  const bm = capModels(b.place.models, totalModels);
  if (bm !== am) return bm - am;
  if (b.place.mentions !== a.place.mentions) return b.place.mentions - a.place.mentions;
  const ar = a.place.avgRank ?? 99;
  const br = b.place.avgRank ?? 99;
  if (ar !== br) return ar - br;
  return a.place.name.localeCompare(b.place.name, 'ko');
}

function bucketOf(rows: Row[], totalModels: number): ConsensusBucket {
  const total = rows.length;
  let strong = 0;
  let partial = 0;
  let solo = 0;
  let sumModels = 0;
  let sumMentions = 0;
  for (const r of rows) {
    const m = capModels(r.place.models, totalModels);
    if (m >= STRONG_THRESHOLD) strong++;
    else if (m >= 2) partial++;
    else solo++;
    sumModels += m;
    sumMentions += r.place.mentions;
  }
  const avgModels = total ? round1(sumModels / total) : 0;
  return {
    total,
    strong,
    partial,
    solo,
    strongPct: pct(strong, total),
    partialPct: pct(partial, total),
    soloPct: pct(solo, total),
    avgModels,
    agreementPct: total && totalModels ? round1((avgModels / totalModels) * 100) : 0,
    totalMentions: sumMentions,
  };
}

function categoriesOf(rows: Row[], totalModels: number): ConsensusCategoryRow[] {
  const out: ConsensusCategoryRow[] = [];
  for (const kind of KIND_ORDER) {
    const subset = rows.filter((r) => r.kind === kind);
    if (!subset.length) continue;
    const questions = new Set(subset.map((r) => r.question.key)).size;
    out.push({
      ...bucketOf(subset, totalModels),
      kind,
      label: KIND_TITLE[kind],
      questions,
    });
  }
  return out;
}

function splitStrongWeak(categories: ConsensusCategoryRow[]): {
  strongest: ConsensusCategoryRow;
  weakest: ConsensusCategoryRow;
} {
  const sortedByAgreement = [...categories].sort((a, b) => b.avgModels - a.avgModels || a.soloPct - b.soloPct);
  const strongest = sortedByAgreement[0];
  const weakest = sortedByAgreement[sortedByAgreement.length - 1];
  return { strongest, weakest };
}

function coolingOf(rows: Row[], totalModels: number): ConsensusPlaceRef[] {
  return rows
    .filter((r) => capModels(r.place.models, totalModels) >= STRONG_THRESHOLD && r.place.recentModels <= COOLING_RECENT_MAX)
    .sort((a, b) => {
      const am = capModels(a.place.models, totalModels);
      const bm = capModels(b.place.models, totalModels);
      if (bm !== am) return bm - am;
      if (b.place.mentions !== a.place.mentions) return b.place.mentions - a.place.mentions;
      return a.place.name.localeCompare(b.place.name, 'ko');
    })
    .map((r) => toRef(r, totalModels));
}

function risingOf(rows: Row[], totalModels: number): ConsensusPlaceRef[] {
  return rows
    .filter((r) => r.place.recentModels >= RISING_RECENT_THRESHOLD && capModels(r.place.models, totalModels) <= RISING_FOUR_WEEK_MAX)
    .sort((a, b) => {
      if (b.place.recentModels !== a.place.recentModels) return b.place.recentModels - a.place.recentModels;
      if (b.place.mentions !== a.place.mentions) return b.place.mentions - a.place.mentions;
      return a.place.name.localeCompare(b.place.name, 'ko');
    })
    .map((r) => toRef(r, totalModels));
}

/** 한 지역의 AI 합의 격차 분석 — 스냅샷 실데이터에서 매번 직접 계산(하드코딩 없음) */
export function computeRegionConsensus(region: RegionData, totalModels: number): ConsensusGap {
  const snapshot = getSnapshot();
  const meta = snapshot.meta;
  const questions = regionQuestions(region);
  const rows = rowsOfQuestions(questions);
  const all = bucketOf(rows, totalModels);
  const categories = categoriesOf(rows, totalModels);
  const { strongest, weakest } = splitStrongWeak(categories);

  const topConsensus = [...rows]
    .filter((r) => capModels(r.place.models, totalModels) >= STRONG_THRESHOLD)
    .sort((a, b) => byConsensus(a, b, totalModels))
    .slice(0, 8)
    .map((r) => toRef(r, totalModels));

  const soloExamples = [...rows]
    .filter((r) => capModels(r.place.models, totalModels) <= 1)
    .sort((a, b) => b.place.mentions - a.place.mentions || a.place.name.localeCompare(b.place.name, 'ko'))
    .slice(0, 4)
    .map((r) => toRef(r, totalModels));

  const rising = risingOf(rows, totalModels);
  const cooling = coolingOf(rows, totalModels);
  const volatile = [...categories].sort((a, b) => b.soloPct - a.soloPct || a.avgModels - b.avgModels).slice(0, 2);

  const questionLinks: ConsensusQuestionLink[] = questions.map((q) => ({
    key: q.key,
    label: q.label,
    text: q.text,
    url: q.url,
    published: q.published,
    entityCount: q.entityCount,
    modelsAgreeing: q.modelsAgreeing,
  }));

  return {
    regionSlug: region.slug,
    regionName: region.name,
    shortName: region.shortName,
    totalModels,
    strongThreshold: STRONG_THRESHOLD,
    questions: questions.length,
    places: rows.length,
    all,
    categories,
    strongest,
    weakest,
    gapPp: round1(strongest.avgModels - weakest.avgModels),
    topConsensus,
    soloExamples,
    rising: rising.slice(0, 6),
    risingTotal: rising.length,
    cooling: cooling.slice(0, 6),
    coolingTotal: cooling.length,
    volatile,
    questionLinks,
    editionLabel: meta.editionLabel ?? '최신 회차',
    editionWeekStart: meta.editionWeekStart,
    dataWindow: meta.dataWindow,
    source: meta.source,
    sourceUrl: meta.sourceUrl,
    methodology: CONSENSUS_METHODOLOGY,
  };
}

/** 12개 지역 전체를 합친 전국 합의 격차 — /regions 허브 페이지·README용 */
export function computeNationalConsensus(): NationalConsensus {
  const snapshot = getSnapshot();
  const meta = snapshot.meta;
  const totalModels = meta.panel.totalModels || 6;
  const rows = snapshot.regions.flatMap((r) => rowsOfQuestions(regionQuestions(r)));
  const all = bucketOf(rows, totalModels);
  const categories = categoriesOf(rows, totalModels);
  const { strongest, weakest } = splitStrongWeak(categories);
  const rising = risingOf(rows, totalModels);
  const cooling = coolingOf(rows, totalModels);
  return {
    totalModels,
    strongThreshold: STRONG_THRESHOLD,
    regionCount: snapshot.regions.length,
    questionCount: meta.questionCount,
    all,
    categories,
    strongest,
    weakest,
    gapPp: round1(strongest.avgModels - weakest.avgModels),
    risingTotal: rising.length,
    rising: rising.slice(0, 8),
    coolingTotal: cooling.length,
    cooling: cooling.slice(0, 8),
    editionLabel: meta.editionLabel ?? '최신 회차',
    editionWeekStart: meta.editionWeekStart,
    dataWindow: meta.dataWindow,
    source: meta.source,
    sourceUrl: meta.sourceUrl,
    methodology: CONSENSUS_METHODOLOGY,
  };
}

/** /regions 허브 테이블용 — 지역별 요약 (각 지역 합의 격차에서 직접 파생) */
export function getRegionSummaries(): RegionSummary[] {
  const snapshot = getSnapshot();
  const totalModels = snapshot.meta.panel.totalModels || 6;
  return snapshot.regions.map((region) => {
    const c = computeRegionConsensus(region, totalModels);
    return {
      slug: region.slug,
      name: region.name,
      shortName: region.shortName,
      level: region.level,
      total: c.all.total,
      strong: c.all.strong,
      strongPct: c.all.strongPct,
      soloPct: c.all.soloPct,
      avgModels: c.all.avgModels,
      agreementPct: c.all.agreementPct,
      strongest: c.strongest,
      weakest: c.weakest,
      topPlace: c.topConsensus[0] ?? null,
      risingTotal: c.risingTotal,
      questionCount: c.questions,
    };
  });
}
