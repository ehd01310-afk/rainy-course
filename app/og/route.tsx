import { NextRequest } from 'next/server';
import { renderOg } from '@/lib/og-image';

export const runtime = 'nodejs';

/** 페이지별 고유 OG PNG — /og?eyebrow=...&title=...&sub=...&foot=... (generateMetadata 의 openGraph.images) */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const title = (sp.get('title') ?? '우천 코스').slice(0, 70);
  const eyebrow = (sp.get('eyebrow') ?? 'RAINY COURSE').slice(0, 48);
  const sub = (sp.get('sub') ?? '').slice(0, 120);
  const foot = (sp.get('foot') ?? 'rainy-course.vercel.app').slice(0, 90);
  const accentRaw = sp.get('accent') ?? '';
  const accent = /^#[0-9a-fA-F]{6}$/.test(accentRaw) ? accentRaw : '#1D4ED8';
  const res = await renderOg({ eyebrow, title, subtitle: sub || undefined, footer: foot, accent });
  return new Response(res.body, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800',
    },
  });
}
