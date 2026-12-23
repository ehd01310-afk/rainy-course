/**
 * v6.0 「AI 6곳 추천 갈림」 지역 매트릭스 — lib/course.ts(planCourse)와 lib/discovery.ts가 함께 쓰는 계산 모듈.
 * 라이브 API로 해석된 region을 그대로 받아 그 지역의 6-AI × 장소 합의 매트릭스와 쏠림·갈림 수치를 계산한다.
 */
import type { MatrixRow, PanelModelLite, RegionData, RegionMatrix } from './types';
import { getSnapshot } from './snapshot';
import { capModels, computeRegionConsensus, STRONG_THRESHOLD } from './consensus';
import { modelKo } from './labels';

/** 매트릭스 열 헤더용 2줄 라벨 — 좁은 모바일(390px)에서도 6개 AI 열이 겹치지 않게 */
const MATRIX_LABEL: Record<string, [string, string]> = {
  'serpapi/naver-ai-overview': ['네이버', '브리핑'],
  'openai/gpt-6-luna': ['GPT', ''],
  'anthropic/claude-haiku-5.5': ['Claude', ''],
  'serpapi/google-ai-overview': ['구글', 'AI'],
  'google/gemini-3.5-flash-lite': ['Gemini', ''],
  'serpapi/naver-ai-mode': ['네이버', 'AI탭'],
};

const KIND_LABEL_KO: Record<string, string> = { cafe: '카페', dining: '식당', study: '스터디카페' };

function panelModels(): PanelModelLite[] {
  return getSnapshot().meta.panel.models.map((m) => ({
    id: m.id,
    koName: modelKo(m.id),
    provider: m.provider,
    label: MATRIX_LABEL[m.id] ?? [modelKo(m.id), ''],
  }));
}

/** 이번 회차 단일 측정과 최근 4주 합의의 차이로 주간 상태를 나눈다 */
export function weekStateOf(cap: number, recent: number): { weekDelta: number; state: MatrixRow['state'] } {
  const weekDelta = recent - cap;
  if (recent >= 3 && cap <= 3) return { weekDelta, state: 'rising' };
  if (cap >= STRONG_THRESHOLD && recent <= 1) return { weekDelta, state: 'cooling' };
  return { weekDelta, state: 'steady' };
}

/**
 * 한 지역의 AI 6곳 합의 매트릭스 — 라이브 API로 해석된 region을 그대로 받는다.
 * rows: 합의 상위 5곳 + 단독 추천 예시 2곳(서로 겹치지 않게) → 화면에서 코스 3곳을 앞에 끼워 보여 준다.
 */
export function buildRegionMatrix(region: RegionData, totalModels: number): RegionMatrix {
  const models = panelModels();
  const panelIds = models.map((m) => m.id);
  const panelSet = new Set(panelIds);
  const snapMeta = getSnapshot().meta;

  interface Acc {
    place: RegionData['questions'][string]['places'][number];
    question: RegionData['questions'][string];
    order: number;
    appearances: number;
  }
  const byId = new Map<string, Acc>();
  let order = 0;
  for (const q of Object.values(region.questions)) {
    for (const place of q.places ?? []) {
      const hit = byId.get(place.id);
      if (hit) {
        hit.appearances += 1;
        // 대표 질문은 더 구체적인 유형(카페·스터디카페 > 세부 식당 > 맛집)을 우선한다
        if (hit.question.key === 'places-dining' && q.key !== 'places-dining') {
          hit.question = q;
        }
        continue;
      }
      byId.set(place.id, { place, question: q, order: order++, appearances: 1 });
    }
  }

  // 지역 내 AI별 언급 장소 수(쏠림) — 패널 6곳 modelIds 기준
  const modelCounts = models.map((m) => ({ id: m.id, koName: m.koName, count: 0 }));
  const rowsAll: MatrixRow[] = [];
  for (const acc of byId.values()) {
    const { place, question } = acc;
    const panelList = panelIds.filter((id) => new Set(place.modelIds).has(id));
    for (const id of panelList) {
      const mc = modelCounts.find((x) => x.id === id);
      if (mc) mc.count += 1;
    }
    const cap = capModels(place.models, totalModels);
    const { weekDelta, state } = weekStateOf(cap, place.recentModels);
    rowsAll.push({
      id: place.id,
      slug: place.slug,
      name: place.name,
      kind: question.kind,
      kindLabel: question.kind === 'dining' ? question.label : KIND_LABEL_KO[question.kind] ?? question.kind,
      categoryKey: question.key,
      categoryLabel: question.label,
      questionText: question.text,
      questionUrl: question.url,
      entityUrl: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(place.slug)}`,
      rawModels: place.models,
      capModels: cap,
      panelModels: panelList.length,
      modelIds: panelList,
      mentions: place.mentions,
      avgRank: place.avgRank,
      recentModels: place.recentModels,
      weekDelta,
      state,
      unanimous: panelList.length >= totalModels,
      solo: cap <= 1,
      role: 'top',
    });
  }
  rowsAll.sort(
    (a, b) =>
      b.capModels - a.capModels ||
      b.panelModels - a.panelModels ||
      b.mentions - a.mentions ||
      (a.avgRank ?? 99) - (b.avgRank ?? 99) ||
      a.name.localeCompare(b.name, 'ko'),
  );

  const top = rowsAll.filter((r) => !r.solo).slice(0, 5).map((r) => ({ ...r, role: 'top' as const }));
  const topIds = new Set(top.map((r) => r.id));
  const solo = rowsAll
    .filter((r) => r.solo && !topIds.has(r.id))
    .sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name, 'ko'))
    .slice(0, 2)
    .map((r) => ({ ...r, role: 'solo' as const }));

  const c = computeRegionConsensus(region, totalModels);
  const qLinks = Object.values(region.questions)
    .filter((q) => q.key === 'places-cafes' || q.key === 'places-study-cafes' || q.key === 'places-dining')
    .slice(0, 3)
    .map((q) => ({ label: q.label, text: q.text, url: q.url }));

  return {
    regionSlug: region.slug,
    regionName: region.name,
    shortName: region.shortName,
    totalModels,
    strongThreshold: STRONG_THRESHOLD,
    models,
    rows: [...top, ...solo],
    modelCounts: modelCounts.sort((a, b) => b.count - a.count || a.koName.localeCompare(b.koName, 'ko')),
    summary: c.all,
    strongest: { label: c.strongest.label, avgModels: c.strongest.avgModels, soloPct: c.strongest.soloPct },
    weakest: { label: c.weakest.label, avgModels: c.weakest.avgModels, soloPct: c.weakest.soloPct },
    gapPp: c.gapPp,
    risingTotal: c.risingTotal,
    coolingTotal: c.coolingTotal,
    questionLinks: qLinks,
    sourceUrl: snapMeta.sourceUrl,
    editionLabel: snapMeta.editionLabel ?? '최신 회차',
    dataWindow: snapMeta.dataWindow,
    methodology: c.methodology,
  };
}

