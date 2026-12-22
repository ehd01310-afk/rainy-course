import { NextRequest, NextResponse } from 'next/server';
import { buildCourse, parseCourseQuery } from '@/lib/service';
import { CourseInputError } from '@/lib/course';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const query = parseCourseQuery(req.nextUrl.searchParams, true);
    const payload = await buildCourse(query);
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'no-store',
        // lib/service.ts: GENRANK_API_KEY 가 있으면 라이브 API 우선, 없거나 실패하면 스냅샷 폴백
        'X-Data-Source':
          payload.meta.dataSource === 'live'
            ? 'GenRank.com API v2 live (weekly cache) + Open-Meteo'
            : 'GenRank.com API v2 snapshot + Open-Meteo',
        'X-Data-Source-Fallback': payload.meta.dataSource === 'live' ? 'none' : 'snapshot',
      },
    });
  } catch (err) {
    if (err instanceof CourseInputError) {
      return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: 400 });
    }
    console.error('[api/course]', err);
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', error: '코스를 만드는 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.' },
      { status: 500 },
    );
  }
}
