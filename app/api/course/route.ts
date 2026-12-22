import { NextRequest, NextResponse } from 'next/server';
import { buildCourse, parseCourseQuery } from '@/lib/service';
import { CourseInputError } from '@/lib/course';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  // 상태 화면 확인용 테스트 훅 — 평소 요청에는 영향이 없고, ?mock=empty | error 일 때만 동작한다.
  //   /?mock=empty 에서 ‘코스 짜기’ → 빈 결과 화면(CourseEmptyState) · /?mock=error → 오류 배너/에러 상태
  const mock = req.nextUrl.searchParams.get('mock');
  if (mock === 'empty') {
    return NextResponse.json(
      { ok: false, code: 'NO_DATA', error: '이 조건에 맞는 실내 장소가 부족해요.' },
      { status: 200, headers: { 'Cache-Control': 'no-store', 'X-Mock': 'empty' } },
    );
  }
  if (mock === 'error') {
    return NextResponse.json(
      { ok: false, code: 'MOCK_ERROR', error: '외부 API 응답이 지연되고 있어요. 잠시 뒤 다시 시도해 주세요.' },
      { status: 503, headers: { 'Cache-Control': 'no-store', 'X-Mock': 'error' } },
    );
  }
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
