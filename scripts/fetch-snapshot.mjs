#!/usr/bin/env node
/**
 * GenRank.com API v2 → data/regions-sample.json (public, key-free snapshot)
 * -------------------------------------------------------------------------
 * 실제 GenRank.com API v2 응답(지역 질문 결과 + 4주 셀 집계)을 받아
 * 「우천 코스」가 키 없이도 즉시 동작하도록 가공된 스냅샷을 만든다.
 *
 *   GENRANK_API_KEY=grk_... npm run refresh:data            # 전체 지역
 *   GENRANK_API_KEY=grk_... node scripts/fetch-snapshot.mjs --only ulsan,jinju
 *
 * - API 키는 서버(터미널) 환경변수에서만 읽고, 결과 파일에는 절대 기록하지 않는다.
 * - 한국 지수는 매주 일요일 00:00 KST에 갱신되므로 주 1회 실행하면 된다.
 * - 호출 한도(분당 30 · 하루 1,000)를 지키기 위해 응답 헤더를 보고 페이싱한다.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'regions-sample.json');

const API = 'https://www.genrank.com/api/v2';
const KEY = process.env.GENRANK_API_KEY || '';
if (!KEY) {
  console.error('✗ GENRANK_API_KEY 환경변수가 필요합니다. (.env.local 또는 셸 환경변수에 설정)');
  process.exit(1);
}

/** 스냅샷에 담을 지역 (좌표는 Open-Meteo 날씨 조회용) */
export const REGION_CONFIG = [
  { slug: 'ulsan', name: '울산광역시', shortName: '울산', level: 'sido', lat: 35.5384, lng: 129.3114 },
  { slug: 'busan-seomyeon', name: '부산 부산진구', shortName: '부산 서면', level: 'sigungu', lat: 35.1579, lng: 129.0592 },
  { slug: 'busan-haeundae', name: '부산 해운대구', shortName: '부산 해운대', level: 'sigungu', lat: 35.1631, lng: 129.1636 },
  { slug: 'changwon', name: '창원시', shortName: '창원', level: 'sigungu', lat: 35.2281, lng: 128.6811 },
  { slug: 'jinju', name: '진주시', shortName: '진주', level: 'sigungu', lat: 35.18, lng: 128.0847 },
  { slug: 'gimhae', name: '김해시', shortName: '김해', level: 'sigungu', lat: 35.2285, lng: 128.8894 },
  { slug: 'seoul-gangnam', name: '서울 강남구', shortName: '서울 강남', level: 'sigungu', lat: 37.5172, lng: 127.0473 },
  { slug: 'seoul-jongno', name: '서울 종로구', shortName: '서울 종로', level: 'sigungu', lat: 37.5729, lng: 126.9794 },
  { slug: 'daegu', name: '대구광역시', shortName: '대구', level: 'sido', lat: 35.8714, lng: 128.6014 },
  { slug: 'daejeon', name: '대전광역시', shortName: '대전', level: 'sido', lat: 36.3504, lng: 127.3845 },
  { slug: 'incheon-songdo', name: '인천 연수구', shortName: '인천 송도', level: 'sigungu', lat: 37.3895, lng: 126.6429 },
  { slug: 'jeju', name: '제주특별자치도', shortName: '제주', level: 'sido', lat: 33.4996, lng: 126.5312 },
];

const CATEGORY_META = {
  'places-cafes': { kind: 'cafe', label: '카페·베이커리', listCategory: 'places-cafes' },
  'places-study-cafes': { kind: 'study', label: '스터디카페', listCategory: 'places-study-cafes' },
  'places-dining': { kind: 'dining', label: '맛집', listCategory: 'places-dining' },
  'places-dining-korean': { kind: 'dining', label: '한식', listCategory: 'places-dining' },
  'places-dining-japanese': { kind: 'dining', label: '일식', listCategory: 'places-dining' },
  'places-dining-western': { kind: 'dining', label: '양식', listCategory: 'places-dining' },
  'places-dining-chinese': { kind: 'dining', label: '중식', listCategory: 'places-dining' },
};

const PLACES_PER_QUESTION = 24;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastRateReset = 0;

async function api(pathWithQuery) {
  const url = `${API}${pathWithQuery}`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    // 분당 한도가 1개 이하로 남았으면 리셋 시각까지 대기
    const rem = Number(process.env.__GR_REMAINING ?? '99');
    if (rem <= 1 && lastRateReset > 0) {
      const waitMs = Math.max(0, lastRateReset * 1000 - Date.now() + 1200);
      if (waitMs > 0 && waitMs < 70000) {
        console.log(`  … 분당 한도 대기 ${(waitMs / 1000).toFixed(0)}s`);
        await sleep(waitMs);
      }
    }
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${KEY}`, Accept: 'application/json' },
    });
    const h = res.headers;
    process.env.__GR_REMAINING = h.get('x-ratelimit-remaining') ?? '';
    if (h.get('x-ratelimit-reset')) lastRateReset = Number(h.get('x-ratelimit-reset'));
    if (res.ok) {
      return { data: await res.json(), headers: h };
    }
    if (res.status === 429 || res.status === 503) {
      const retry = Number(h.get('retry-after') ?? '5');
      console.log(`  … ${res.status} ${h.get('x-ratelimit-remaining')} — ${retry}s 대기 후 재시도`);
      await sleep(Math.min(retry + 1, 65) * 1000);
      continue;
    }
    const body = await res.text().catch(() => '');
    throw new Error(`${res.status} ${url} — ${body.slice(0, 200)}`);
  }
  throw new Error(`재시도 실패: ${pathWithQuery}`);
}

const round1 = (x) => Math.round(x * 10) / 10;

function buildPlaces(res) {
  const entityMeta = new Map((res.entities ?? []).map((e) => [e.id, e]));
  const agg = new Map();
  for (const c of res.cells_4w?.cells ?? []) {
    if (!agg.has(c.entity_id)) agg.set(c.entity_id, { models: new Set(), mentions: 0, rankSum: 0, rankWeight: 0, best: null });
    const a = agg.get(c.entity_id);
    if ((c.mentions ?? 0) > 0) {
      a.models.add(c.model_id);
      a.mentions += c.mentions;
      if (c.mean_rank != null) {
        a.rankSum += c.mean_rank * c.mentions;
        a.rankWeight += c.mentions;
        a.best = a.best == null ? c.mean_rank : Math.min(a.best, c.mean_rank);
      }
    }
  }
  // 이번 회차 각 AI의 실제 답변에 나온 횟수 (responses[].entities)
  const cur = new Map();
  for (const r of res.responses ?? []) {
    if (r.status !== 'ok') continue;
    for (const e of r.entities ?? []) {
      if (!cur.has(e.id)) cur.set(e.id, { models: new Set(), rankSum: 0, n: 0 });
      const c = cur.get(e.id);
      c.models.add(r.model_id);
      if (e.rank != null) { c.rankSum += e.rank; c.n += 1; }
    }
  }
  const places = [];
  for (const [id, a] of agg) {
    if (a.mentions <= 0) continue;
    const meta = entityMeta.get(id);
    if (!meta) continue;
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
  places.sort((x, y) => y.models - x.models || y.mentions - x.mentions || (x.avgRank ?? 99) - (y.avgRank ?? 99) || x.name.localeCompare(y.name, 'ko'));
  return places.slice(0, PLACES_PER_QUESTION);
}

function buildQuestion(catKey, q, gate, res) {
  const meta = CATEGORY_META[catKey] ?? { kind: 'other', label: catKey };
  return {
    key: catKey,
    kind: meta.kind,
    label: meta.label,
    slug: q.slug,
    text: q.text ?? res.question?.text ?? '',
    url: `https://www.genrank.com/ko-kr/q/${q.slug}`,
    published: gate?.published ?? null,
    gate: gate ? { published: !!gate.published, entities: gate.entities ?? null, modelsAgreeing: gate.models_agreeing ?? null, weeks: gate.weeks ?? null } : null,
    weekStart: res.meta?.week_start ?? null,
    measuredAt: res.meta?.measured_at ?? null,
    window: { from: res.cells_4w?.from_week ?? null, to: res.cells_4w?.to_week ?? null },
    modelsAgreeing: gate?.models_agreeing ?? Math.max(0, ...(res.entities ? [] : [])),
    entityCount: gate?.entities ?? (res.entities?.length ?? 0),
    places: buildPlaces(res),
  };
}

async function fetchRegion(cfg) {
  console.log(`\n▸ ${cfg.shortName} (${cfg.slug})`);
  // 1) 질문 목록 + 게이트 (카테고리 3개 호출)
  const qLists = {};
  for (const listCat of ['places-cafes', 'places-study-cafes', 'places-dining']) {
    const { data } = await api(`/categories/${listCat}/questions?language=ko&region_id=${encodeURIComponent(cfg.slug)}&limit=50`);
    qLists[listCat] = data.questions ?? [];
    console.log(`  · ${listCat}: 질문 ${qLists[listCat].length}개`);
  }
  const wanted = new Map(); // catKey → { q, gate }
  for (const list of Object.values(qLists)) {
    for (const q of list) {
      const catKey = String(q.slug).split('--')[0];
      if (CATEGORY_META[catKey]) wanted.set(catKey, { q, gate: q.gate });
    }
  }
  // 2) 질문별 결과 (7개 호출)
  const questions = {};
  let edition = null;
  for (const [catKey, { q, gate }] of wanted) {
    const { data: res } = await api(`/questions/${encodeURIComponent(q.slug)}/results?language=ko&region_id=${encodeURIComponent(cfg.slug)}`);
    questions[catKey] = buildQuestion(catKey, q, gate, res);
    edition = edition ?? {
      weekStart: res.meta?.week_start ?? null,
      methodologyVersion: res.meta?.methodology_version ?? null,
      windowFrom: res.cells_4w?.from_week ?? null,
      windowTo: res.cells_4w?.to_week ?? null,
    };
    console.log(`  · ${catKey}: ${questions[catKey].places.length}곳 (상위: ${questions[catKey].places[0]?.name ?? '-'})`);
    await sleep(250);
  }
  return { ...cfg, questions, edition };
}

function summarize(snapshot) {
  const regions = snapshot.regions ?? [];
  let questionCount = 0;
  let placeCount = 0;
  for (const r of regions) {
    for (const q of Object.values(r.questions ?? {})) {
      questionCount += 1;
      placeCount += q.places?.length ?? 0;
    }
  }
  snapshot.meta = { ...(snapshot.meta ?? {}), regionCount: regions.length, questionCount, placeCount };
  return snapshot;
}

async function main() {
  const args = process.argv.slice(2);
  const onlyArg = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
  const only = onlyArg ? new Set(onlyArg.split(',').map((s) => s.trim()).filter(Boolean)) : null;
  const targets = REGION_CONFIG.filter((r) => !only || only.has(r.slug));
  if (!targets.length) { console.error('✗ 대상 지역이 없습니다.'); process.exit(1); }
  console.log(`GenRank 스냅샷 갱신: ${targets.length}개 지역 / ${targets.map((t) => t.shortName).join(', ')}`);

  let snapshot = { schemaVersion: 1, meta: {}, regions: [] };
  try {
    const prev = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
    if (prev && Array.isArray(prev.regions)) snapshot = prev;
  } catch { /* 첫 생성 */ }

  // 패널(모델) 정보 — 1회 호출
  let panelModels = snapshot.meta?.panel?.models ?? null;
  try {
    const { data } = await api('/models?language=ko&scope=regional');
    const arr = data.models ?? data.panel ?? [];
    if (Array.isArray(arr) && arr.length) {
      panelModels = arr.map((m) => ({ id: m.model_id ?? m.id, name: m.name, provider: m.provider, weight: m.weight ?? null }));
    }
  } catch (e) {
    console.warn('  (모델 목록 조회 실패 — 기존 값 유지)', String(e).slice(0, 120));
  }

  const bySlug = new Map(snapshot.regions.map((r) => [r.slug, r]));
  let edition = { weekStart: snapshot.meta?.editionWeekStart ?? null, methodologyVersion: snapshot.meta?.methodologyVersion ?? null, windowFrom: snapshot.meta?.dataWindow?.from ?? null, windowTo: snapshot.meta?.dataWindow?.to ?? null };
  for (const cfg of targets) {
    const r = await fetchRegion(cfg);
    if (r.edition?.weekStart) edition = r.edition;
    const { edition: _e, ...regionData } = r;
    bySlug.set(cfg.slug, regionData);
  }

  // 지역 순서는 REGION_CONFIG 순으로 고정
  snapshot.regions = REGION_CONFIG.map((c) => bySlug.get(c.slug)).filter(Boolean);
  snapshot.schemaVersion = 1;
  snapshot.meta = {
    app: '우천 코스 (Rainy Course)',
    source: 'GenRank.com API v2',
    sourceUrl: 'https://www.genrank.com',
    language: 'ko',
    isRealData: true,
    editionWeekStart: edition.weekStart,
    editionLabel: edition.weekStart ? `${edition.weekStart} 회차` : null,
    dataWindow: { from: edition.windowFrom, to: edition.windowTo, weeks: 4 },
    methodologyVersion: edition.methodologyVersion,
    generatedAt: new Date().toISOString(),
    licenseNote:
      'GenRank.com API v2로 받은 실제 응답을 「우천 코스」용으로 가공한 스냅샷입니다. 화면에 "출처: GenRank.com"과 해당 페이지 링크를 표시하며, 순위표·데이터베이스를 그대로 재판매하지 않습니다.',
    refreshNote: '한국 지수는 매주 일요일 00:00 KST 갱신. 새 회차가 나오면 `npm run refresh:data`로 스냅샷을 다시 만든다.',
    panel: { totalModels: panelModels?.length ?? 6, models: panelModels ?? [] },
    disclaimer:
      'GenRank.com 지수는 AI 서비스들의 답변을 집계한 것으로 실제 영업·운영을 보장하지 않습니다. 방문 전 지도 앱에서 영업시간·휴무를 확인하세요. 「우천 코스」는 GenRank.com 개발 공모전 출품작이며 GenRank.com과 별개로 제작되었습니다.',
  };
  summarize(snapshot);
  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
  const stat = await fs.stat(OUT_FILE);
  console.log(`\n✓ 저장: ${path.relative(ROOT, OUT_FILE)} (${(stat.size / 1024).toFixed(0)} KB) — 지역 ${snapshot.meta.regionCount}, 질문 ${snapshot.meta.questionCount}, 장소 ${snapshot.meta.placeCount}`);
}

main().catch((err) => { console.error('✗ 실패:', err); process.exit(1); });
