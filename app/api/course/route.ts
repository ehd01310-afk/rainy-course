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
        'X-Data-Source': 'GenRank.com API v2 snapshot + Open-Meteo',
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
