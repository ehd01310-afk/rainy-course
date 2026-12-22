/**
 * GenRank.com API v2 라이브 우선 로더 — lib/service.ts 의 buildCourse() 가 사용한다.
 * ------------------------------------------------------------------------------
 * 1) GENRANK_API_KEY 가 서버 환경변수에 있으면 스냅샷보다 먼저 GenRank API v2 를 호출한다.
 *      GET https://www.genrank.com/api/v2/regions?language=ko
 *      GET https://www.genrank.com/api/v2/categories/{key}/questions?language=ko&region_id={slug}&limit=50
 *      GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko&region_id={slug}
 *    모두 lib/genrank.ts 의 genrankGet() 주간 캐시(메모리 Map + Next fetch revalidate)를 거친다.
 * 2) 응답을 data/regions-sample.json 과 같은 QuestionData/Place 모양으로 가공해
 *    스냅샷 지역 데이터 위에 덮어쓴다(일부 질문이 비면 그 질문만 스냅샷 유지).
 * 3) 키가 없거나 호출이 실패·형식 오류면 예외를 던져 lib/service.ts 가 스냅샷으로 폴백한다.
 * 키 값은 절대 응답·로그·화면에 남기지 않는다.
 */
import type { Kind, Place, QuestionData, QuestionGate, RegionData } from './types';
import { genrankGet } from './genrank';

/** 질문 목록을 받을 때 조회하는 3개 상위 카테고리 */
const LIST_CATEGORIES = ['places-cafes', 'places-study-cafes', 'places-dining'] as const;

/** 질문 slug 의 앞부분(-- 앞) → 유형·라벨. 스냅샷 스크립트(scripts/fetch-snapshot.mjs)와 동일 규칙 */
const CATEGORY_META: Record<string, { kind: Kind; label: string }> = {
  'places-cafes': { kind: 'cafe', label: '카페·베이커리' },
  'places-study-cafes': { kind: 'study', label: '스터디카페' },
  'places-dining': { kind: 'dining', label: '맛집' },
  'places-dining-korean': { kind: 'dining', label: '한식' },
  'places-dining-japanese': { kind: 'dining', label: '일식' },
  'places-dining-western': { kind: 'dining', label: '양식' },
  'places-dining-chinese': { kind: 'dining', label: '중식' },
};

const PLACES_PER_QUESTION = 24;

interface RawGate {
  published?: boolean | null;
  entities?: number | null;
  models_agreeing?: number | null;
  weeks?: number | null;
}

interface RawQuestionListItem {
  slug?: string;
  text?: string;
  gate?: RawGate | null;
}

interface RawQuestionsResponse {
  questions?: RawQuestionListItem[];
}

interface RawCell {
  entity_id?: string;
  model_id?: string;
  mentions?: number;
  mean_rank?: number | null;
}

interface RawEntity {
  id?: string;
  slug?: string;
  name?: string;
}

interface RawResponseEntity {
  id?: string;
  rank?: number | null;
}

interface RawResponse {
  status?: string;
  model_id?: string;
  entities?: RawResponseEntity[];
}

interface RawQuestionResults {
  question?: { text?: string };
  entities?: RawEntity[];
  cells_4w?: { from_week?: string | null; to_week?: string | null; cells?: RawCell[] };
  responses?: RawResponse[];
  meta?: { week_start?: string | null; measured_at?: string | null; methodology_version?: string | null };
}

const round1 = (x: number): number => Math.round(x * 10) / 10;

function buildPlaces(res: RawQuestionResults): Place[] {
  const entityMeta = new Map<string, RawEntity>();
  for (const e of res.entities ?? []) if (e.id) entityMeta.set(e.id, e);

  // 최근 4주 셀 집계 → 장소별 언급 AI 수(models) · 언급 횟수(mentions) · 평균/최고 순위
  const agg = new Map<
    string,
    { models: Set<string>; mentions: number; rankSum: number; rankWeight: number; best: number | null }
  >();
  for (const c of res.cells_4w?.cells ?? []) {
    if (!c.entity_id || !c.model_id) continue;
    let a = agg.get(c.entity_id);
    if (!a) {
      a = { models: new Set(), mentions: 0, rankSum: 0, rankWeight: 0, best: null };
      agg.set(c.entity_id, a);
    }
    const mentions = c.mentions ?? 0;
    if (mentions > 0) {
      a.models.add(c.model_id);
      a.mentions += mentions;
      if (c.mean_rank != null) {
        a.rankSum += c.mean_rank * mentions;
        a.rankWeight += mentions;
        a.best = a.best == null ? c.mean_rank : Math.min(a.best, c.mean_rank);
      }
    }
  }

  // 이번 회차(단일 측정) 각 AI 응답에 나온 횟수 → recentModels · recentRank
  const cur = new Map<string, { models: Set<string>; rankSum: number; n: number }>();
  for (const r of res.responses ?? []) {
    if (r.status !== 'ok' || !r.model_id) continue;
    for (const e of r.entities ?? []) {
      if (!e.id) continue;
      let c = cur.get(e.id);
      if (!c) {
        c = { models: new Set(), rankSum: 0, n: 0 };
        cur.set(e.id, c);
      }
      c.models.add(r.model_id);
      if (e.rank != null) {
        c.rankSum += e.rank;
        c.n += 1;
      }
    }
  }

  const places: Place[] = [];
  for (const [id, a] of agg) {
    if (a.mentions <= 0) continue;
    const meta = entityMeta.get(id);
    if (!meta?.slug || !meta?.name) continue;
    const c = cur.get(id);
    places.push({
      id,
      slug: meta.slug,
      name: meta.name,
      models: a.models.size,
      mentions: a.mentions,
      avgRank: a.rankWeight ? round1(a.rankSum / a.rankWeight) : null,
      bestRank: a.best != null ? Math.round(a.best * 10) / 10 : null,
      modelIds: [...a.models].sort(),
      recentModels: c ? c.models.size : 0,
      recentRank: c && c.n ? round1(c.rankSum / c.n) : null,
    });
  }
  // 합의 순: 참여 AI 수 → 4주 언급 수 → 평균 순위(낮을수록 앞) → 이름
  places.sort(
    (x, y) =>
      y.models - x.models ||
      y.mentions - x.mentions ||
      (x.avgRank ?? 99) - (y.avgRank ?? 99) ||
      x.name.localeCompare(y.name, 'ko'),
  );
  return places.slice(0, PLACES_PER_QUESTION);
}

function buildQuestion(catKey: string, q: RawQuestionListItem, res: RawQuestionResults): QuestionData {
  const meta = CATEGORY_META[catKey];
  const gate = q.gate ?? null;
  const gateOut: QuestionGate | null = gate
    ? {
        published: !!gate.published,
        entities: gate.entities ?? null,
        modelsAgreeing: gate.models_agreeing ?? null,
        weeks: gate.weeks ?? null,
      }
    : null;
  return {
    key: catKey,
    kind: meta.kind,
    label: meta.label,
    slug: q.slug ?? catKey,
    text: q.text ?? res.question?.text ?? '',
    url: `https://www.genrank.com/ko-kr/q/${q.slug ?? catKey}`,
    published: gate?.published ?? null,
    gate: gateOut,
    weekStart: res.meta?.week_start ?? null,
    measuredAt: res.meta?.measured_at ?? null,
    window: { from: res.cells_4w?.from_week ?? null, to: res.cells_4w?.to_week ?? null },
    modelsAgreeing: gate?.models_agreeing ?? 0,
    entityCount: gate?.entities ?? (res.entities?.length ?? 0),
    places: buildPlaces(res),
  };
}

export interface LiveRegionEdition {
  weekStart: string | null;
  methodologyVersion: string | null;
  windowFrom: string | null;
  windowTo: string | null;
}

export interface LiveRegionResult {
  region: RegionData;
  /** 라이브 응답으로 채운 질문 key 목록 */
  liveKeys: string[];
  edition: LiveRegionEdition | null;
}

function hasRegionSlug(data: unknown, slug: string): boolean | null {
  const obj = data as { regions?: unknown } | unknown[] | null;
  const arr: unknown[] | null = Array.isArray(obj)
    ? obj
    : obj && typeof obj === 'object' && Array.isArray((obj as { regions?: unknown }).regions)
      ? ((obj as { regions: unknown[] }).regions)
      : null;
  if (!arr) return null; // 응답 형태를 알 수 없으면 통과
  return arr.some((r) => {
    const o = r as { slug?: string; region_id?: string; id?: string };
    return o?.slug === slug || o?.region_id === slug || o?.id === slug;
  });
}

/**
 * GenRank.com API v2 라이브 호출 (주간 캐시 경유)
 * 실패하면 예외를 던진다 → 호출자(lib/service.ts)가 스냅샷으로 폴백.
 */
export async function fetchLiveRegion(
  slug: string,
  base: RegionData,
  opts: { fresh?: boolean } = {},
): Promise<LiveRegionResult> {
  const listQuery = () => new URLSearchParams({ language: 'ko', region_id: slug, limit: '50' });
  const resultQuery = () => new URLSearchParams({ language: 'ko', region_id: slug });

  // 1) 지역 목록(+slug 확인) + 3개 상위 카테고리 질문 목록 — 4개 병렬 호출
  const [regionsRes, list1, list2, list3] = await Promise.all([
    genrankGet('regions', new URLSearchParams({ language: 'ko' }), opts),
    genrankGet(`categories/${LIST_CATEGORIES[0]}/questions`, listQuery(), opts),
    genrankGet(`categories/${LIST_CATEGORIES[1]}/questions`, listQuery(), opts),
    genrankGet(`categories/${LIST_CATEGORIES[2]}/questions`, listQuery(), opts),
  ]);

  const inLiveList = hasRegionSlug(regionsRes.data, slug);
  if (inLiveList === false) throw new Error(`GenRank 라이브 지역 목록에 ${slug} 없음`);

  const wanted = new Map<string, RawQuestionListItem>();
  for (const r of [list1, list2, list3]) {
    const qs = (r.data as RawQuestionsResponse | null)?.questions ?? [];
    for (const q of qs) {
      if (!q?.slug) continue;
      const catKey = String(q.slug).split('--')[0];
      if (CATEGORY_META[catKey]) wanted.set(catKey, q);
    }
  }
  if (!wanted.size) throw new Error('GenRank 라이브 질문 목록이 비어 있음');

  // 2) 질문별 결과 — 7개 내외 병렬 호출 (GET /questions/{slug}/results?language=ko&region_id={slug})
  const entries = [...wanted.entries()];
  const results = await Promise.all(
    entries.map(async ([catKey, q]) => {
      const r = await genrankGet(`questions/${encodeURIComponent(String(q.slug))}/results`, resultQuery(), opts);
      return { catKey, q, res: (r.data ?? {}) as RawQuestionResults };
    }),
  );

  // 3) 스냅샷 지역 위에 라이브 결과 덮어쓰기 (장소가 비면 그 질문은 스냅샷 유지)
  const questions: Record<string, QuestionData> = { ...base.questions };
  const liveKeys: string[] = [];
  let edition: LiveRegionEdition | null = null;
  for (const { catKey, q, res } of results) {
    const built = buildQuestion(catKey, q, res);
    if (!built.places.length) continue;
    questions[catKey] = built;
    liveKeys.push(catKey);
    if (!edition && res.meta?.week_start) {
      edition = {
        weekStart: res.meta.week_start ?? null,
        methodologyVersion: res.meta.methodology_version ?? null,
        windowFrom: res.cells_4w?.from_week ?? null,
        windowTo: res.cells_4w?.to_week ?? null,
      };
    }
  }

  // 코스 생성에 꼭 필요한 카페·스터디카페·식당(하나 이상)이 라이브로 확보돼야 라이브 채택
  const hasCafe = liveKeys.includes('places-cafes');
  const hasStudy = liveKeys.includes('places-study-cafes');
  const hasDining = liveKeys.some((k) => k.startsWith('places-dining'));
  if (!hasCafe || !hasStudy || !hasDining) {
    throw new Error('GenRank 라이브 응답에 카페·스터디카페·식당 질문이 모두 없음');
  }

  return { region: { ...base, questions }, liveKeys, edition };
}
