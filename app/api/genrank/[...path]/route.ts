import { NextRequest, NextResponse } from 'next/server';
import { genrankCacheStatus, genrankGet, GenrankError, validateGenrankRequest } from '@/lib/genrank';
import { getSnapshot } from '@/lib/snapshot';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GenRank.com API v2 서버 프록시 + 주간 캐시
 *   GET /api/genrank/status                                  → 프록시·스냅샷 상태
 *   GET /api/genrank/regions?language=ko
 *   GET /api/genrank/categories/places-cafes/questions?region_id=ulsan
 *   GET /api/genrank/questions/places-cafes--ulsan/results?region_id=ulsan
 *   (?fresh=1 이면 캐시를 건너뛰고 새로 조회)
 * API 키는 서버 환경변수 GENRANK_API_KEY 에서만 쓴다.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;

  if (path.length === 1 && path[0] === 'status') {
    const meta = getSnapshot().meta;
    return NextResponse.json(
      {
        ok: true,
        proxy: genrankCacheStatus(),
        snapshot: {
          source: meta.source,
          editionWeekStart: meta.editionWeekStart,
          generatedAt: meta.generatedAt,
          regionCount: meta.regionCount,
          questionCount: meta.questionCount,
          placeCount: meta.placeCount,
          methodologyVersion: meta.methodologyVersion,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const raw = new URLSearchParams(req.nextUrl.searchParams);
    const fresh = raw.get('fresh') === '1';
    raw.delete('fresh');
    const { path: apiPath, query, rule } = validateGenrankRequest(path, raw);
    const result = await genrankGet(apiPath, query, { fresh });
    const sMaxAge = Math.min(result.ttlSec, 3600);
    return NextResponse.json(result.data, {
      headers: {
        'Cache-Control': `public, s-maxage=${sMaxAge}, stale-while-revalidate=600`,
        'X-Cache': result.cache,
        'X-Genrank-Week': result.week,
        'X-Genrank-Fetched-At': result.fetchedAt,
        'X-Genrank-Route': rule,
        'X-Data-Source': 'GenRank.com API v2',
      },
    });
  } catch (err) {
    if (err instanceof GenrankError) {
      const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
      if (err.status === 429 && err.retryAfter) headers['Retry-After'] = String(err.retryAfter);
      return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: err.status, headers });
    }
    console.error('[api/genrank]', err);
    return NextResponse.json(
      { ok: false, code: 'UPSTREAM_ERROR', error: 'GenRank API 호출 중 문제가 생겼어요.' },
      { status: 502 },
    );
  }
}
