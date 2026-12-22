import { NextRequest, NextResponse } from 'next/server';
import { findRegion } from '@/lib/snapshot';
import { getLiveForecast } from '@/lib/weather';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('region') ?? 'ulsan';
  const region = findRegion(slug);
  if (!region) {
    return NextResponse.json({ ok: false, code: 'INVALID_REGION', error: '지원하지 않는 지역입니다.' }, { status: 400 });
  }
  const fresh = req.nextUrl.searchParams.get('fresh') === '1';
  const forecast = await getLiveForecast(region, { fresh });
  return NextResponse.json(
    {
      ok: forecast.source === 'open-meteo',
      region: { slug: region.slug, name: region.name, shortName: region.shortName },
      source: forecast.source,
      label: forecast.label,
      fetchedAt: forecast.fetchedAt,
      current: forecast.current,
      hours: forecast.hours.slice(0, 8).map((h) => ({ hh: h.hh, pop: h.pop, tempC: h.tempC, text: h.text })),
    },
    { headers: { 'Cache-Control': fresh ? 'no-store' : 'public, s-maxage=300, stale-while-revalidate=600' } },
  );
}
