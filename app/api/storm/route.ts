import { NextRequest, NextResponse } from 'next/server';
import { buildCourse, parseCourseQuery } from '@/lib/service';
import { CourseInputError } from '@/lib/course';
import { buildStormSim } from '@/lib/storm';
import { KST_OFFSET_MS, kstParts } from '@/lib/time';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * 순서 역전 시뮬레이터 API — 현재 코스의 같은 3곳(lock)을 고정한 채,
 * 코스 안 정시마다 폭우가 온다고 가정하고 순서와 비 노출 점수를 다시 계산한다.
 *   GET /api/storm?region=ulsan&hours=3&transport=walk&mode=rain&seed=0&start=995&lock=id1,id2,id3
 */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = parseCourseQuery(sp, true);

    const lock = (sp.get('lock') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^[A-Za-z0-9-]{1,64}$/.test(s))
      .slice(0, 4);

    // 현재 코스의 출발 시각(start, KST 분)을 오늘 날짜에 그대로 고정해 기준을 맞춘다
    const startRaw = Number(sp.get('start'));
    let anchor: Date | undefined;
    if (Number.isFinite(startRaw) && startRaw >= 0 && startRaw < 2880) {
      const p = kstParts(new Date());
      const utcMidnight = Date.UTC(p.y, p.mo - 1, p.d) - KST_OFFSET_MS;
      anchor = new Date(utcMidnight + Math.floor(startRaw) * 60000);
    }

    const payload = await buildCourse(query, anchor ?? new Date(), { locked: lock.length ? lock : undefined });
    const sim = buildStormSim(payload);
    return NextResponse.json(
      { ok: true, sim },
      {
        headers: {
          'Cache-Control': 'no-store',
          'X-Data-Source':
            payload.meta.dataSource === 'live'
              ? 'GenRank.com API v2 live (weekly cache) + Open-Meteo'
              : 'GenRank.com API v2 snapshot + Open-Meteo',
        },
      },
    );
  } catch (err) {
    if (err instanceof CourseInputError) {
      return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: 400 });
    }
    console.error('[api/storm]', err);
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', error: '순서 역전 시뮬레이션을 계산하지 못했어요.' },
      { status: 500 },
    );
  }
}
