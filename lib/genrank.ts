/**
 * GenRank.com API v2 서버 프록시 + 주간 캐시 계층
 * ------------------------------------------------------------------
 * - API 키는 서버 환경변수 GENRANK_API_KEY 에서만 읽는다 (브라우저·번들·응답에 절대 노출 안 함).
 * - 한국 지수는 매주 일요일 00:00 KST 갱신 → GenRank 주간 회차(week)를 캐시 키로 사용.
 * - 메모리 캐시 + Next fetch 데이터 캐시(revalidate = 다음 일요일까지) 이중 캐시.
 */
import { genrankWeekStartKst, msUntilNextGenrankWeekKst } from './time';

const API_BASE = 'https://www.genrank.com/api/v2';

export class GenrankError extends Error {
  code: string;
  status: number;
  retryAfter?: number;
  constructor(code: string, status: number, message: string, retryAfter?: number) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

interface CacheEntry {
  week: string;
  path: string;
  query: string;
  fetchedAt: string;
  data: unknown;
}

const globalStore = globalThis as unknown as { __rainyCourseGenrankCache?: Map<string, CacheEntry> };
const store: Map<string, CacheEntry> = globalStore.__rainyCourseGenrankCache ?? (globalStore.__rainyCourseGenrankCache = new Map());

/** 프록시가 허용하는 GenRank 경로 (통과용 오픈 프록시가 되지 않도록 화이트리스트) */
const ROUTE_RULES: { name: string; re: RegExp }[] = [
  { name: 'regions', re: /^regions$/ },
  { name: 'models', re: /^models$/ },
  { name: 'categories', re: /^categories$/ },
  { name: 'category-detail', re: /^categories\/[a-z0-9-]{1,60}$/ },
  { name: 'category-questions', re: /^categories\/[a-z0-9-]{1,60}\/questions$/ },
  { name: 'category-rankings', re: /^categories\/[a-z0-9-]{1,60}\/rankings$/ },
  { name: 'question-results', re: /^questions\/[a-z0-9-]{1,40}(?:--[a-z0-9-]{1,40})?\/results$/ },
  { name: 'questions-bulk', re: /^questions\/results$/ },
];

const ALLOWED_PARAMS: Record<string, string> = {
  region_id: '^[a-z0-9-]{1,40}$',
  limit: '^[0-9]{1,4}$',
  offset: '^[0-9]{1,5}$',
  q: '^.{1,60}$',
  slugs: '^[a-z0-9,\\-]{1,800}$',
  week: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$',
  updated_since: '^[0-9T:.+\\-Z]{10,35}$',
};

export function isLiveKeyConfigured(): boolean {
  return Boolean((process.env.GENRANK_API_KEY ?? '').trim());
}

export function validateGenrankRequest(
  segments: string[],
  search: URLSearchParams,
): { path: string; query: URLSearchParams; rule: string } {
  const path = segments.join('/');
  if (!segments.length || segments.some((s) => !/^[a-z0-9-]{1,60}$/.test(s))) {
    throw new GenrankError('INVALID_PATH', 400, '허용되지 않는 GenRank 경로입니다.');
  }
  const rule = ROUTE_RULES.find((r) => r.re.test(path));
  if (!rule) {
    throw new GenrankError(
      'PATH_NOT_ALLOWED',
      400,
      '이 프록시는 regions, models, categories, questions/results 경로만 허용합니다.',
    );
  }
  const query = new URLSearchParams();
  query.set('language', 'ko'); // 한국 지수 고정
  for (const [k, v] of search.entries()) {
    if (k === 'language') {
      if (v !== 'ko') throw new GenrankError('LANGUAGE_NOT_ALLOWED', 400, 'language=ko만 지원합니다.');
      continue;
    }
    const re = ALLOWED_PARAMS[k];
    if (!re) throw new GenrankError('PARAM_NOT_ALLOWED', 400, `허용되지 않는 파라미터입니다: ${k}`);
    if (!new RegExp(re).test(v)) throw new GenrankError('INVALID_PARAM', 400, `파라미터 형식이 올바르지 않습니다: ${k}`);
    query.set(k, v);
  }
  return { path, query, rule: rule.name };
}

export interface GenrankResult {
  data: unknown;
  cache: 'HIT' | 'MISS';
  week: string;
  fetchedAt: string;
  ttlSec: number;
}

export async function genrankGet(path: string, query: URLSearchParams, opts: { fresh?: boolean } = {}): Promise<GenrankResult> {
  const now = new Date();
  const week = genrankWeekStartKst(now);
  const ttlMs = msUntilNextGenrankWeekKst(now);
  const ttlSec = Math.max(60, Math.floor(ttlMs / 1000));
  const qs = query.toString();
  const key = `${week}|${path}?${qs}`;

  const hit = store.get(key);
  if (!opts.fresh && hit && hit.week === week) {
    return { data: hit.data, cache: 'HIT', week, fetchedAt: hit.fetchedAt, ttlSec };
  }

  const keyValue = (process.env.GENRANK_API_KEY ?? '').trim();
  if (!keyValue) {
    throw new GenrankError(
      'GENRANK_API_KEY_NOT_CONFIGURED',
      503,
      '서버에 GENRANK_API_KEY 환경변수가 설정되지 않았습니다. Vercel 프로젝트 설정(Environment Variables)에 키를 추가하세요.',
    );
  }

  const url = `${API_BASE}/${path}?${qs}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${keyValue}`,
      Accept: 'application/json',
      'User-Agent': 'rainy-course-genrank-proxy/1.0',
    },
    ...(opts.fresh ? { cache: 'no-store' as const } : { next: { revalidate: ttlSec } }),
  });

  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    let message = `GenRank API 오류 (HTTP ${res.status})`;
    try {
      const body = (await res.json()) as { code?: string; error?: string };
      if (body?.code) code = body.code;
      if (body?.error) message = body.error;
    } catch {
      /* 본문 없음 */
    }
    const retryAfter = Number(res.headers.get('retry-after') ?? '');
    throw new GenrankError(code, res.status, message, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined);
  }

  const data = (await res.json()) as unknown;
  const entry: CacheEntry = { week, path, query: qs, fetchedAt: new Date().toISOString(), data };
  store.set(key, entry);
  if (store.size > 300) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  return { data, cache: 'MISS', week, fetchedAt: entry.fetchedAt, ttlSec };
}

export function genrankCacheStatus() {
  return {
    liveKeyConfigured: isLiveKeyConfigured(),
    weekStart: genrankWeekStartKst(),
    entries: store.size,
    ttlSeconds: Math.floor(msUntilNextGenrankWeekKst() / 1000),
    allowedRoutes: ROUTE_RULES.map((r) => r.name),
  };
}
