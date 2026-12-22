import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import RegionView from '@/components/RegionView';
import { findRegion, getRegionsLite, getSnapshot } from '@/lib/snapshot';
import { buildCourse, parseCourseQuery } from '@/lib/service';
import { planCourse } from '@/lib/course';
import { getSimForecast } from '@/lib/weather';
import type { CoursePayload } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const dynamicParams = false;

const BASE_URL = 'https://rainy-course.vercel.app';

export function generateStaticParams() {
  return getRegionsLite().map((r) => ({ slug: r.slug }));
}

function regionMeta(slug: string) {
  const region = findRegion(slug);
  const meta = getSnapshot().meta;
  const totalModels = meta.panel.totalModels || 6;
  return { region, meta, totalModels };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { region, meta, totalModels } = regionMeta(slug);
  if (!region) return { title: '지역을 찾을 수 없습니다 — 우천 코스' };
  const title = `${region.shortName} 비 오는 날 실내 3곳 코스 — 우천 코스`;
  const description = `${region.name}에서 비 오는 날 3시간 머물 실내 3곳 코스. GenRank.com ${meta.editionLabel ?? '최신 회차'}·최근 4주 기준 AI ${totalModels}곳 중 4곳 이상이 함께 추천한 카페·식당·스터디카페와 AI 합의 격차 분석, 비 노출 점수를 그대로 보여 줍니다.`;
  const url = `${BASE_URL}/region/${region.slug}`;
  return {
    title,
    description,
    keywords: [
      `${region.shortName} 비 오는 날`,
      `${region.shortName} 실내 데이트`,
      `${region.shortName} 카페`,
      `${region.shortName} 맛집`,
      `${region.name} 우천 코스`,
      '우천 코스',
      'GenRank',
    ],
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      locale: 'ko_KR',
      siteName: '우천 코스',
      title,
      description,
      url,
      images: [{ url: `${url}/opengraph-image`, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${url}/opengraph-image`],
    },
  };
}

export default async function RegionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const region = findRegion(slug);
  if (!region) notFound();

  const now = new Date();
  let course: CoursePayload;
  try {
    course = await buildCourse(
      parseCourseQuery(new URLSearchParams({ region: slug, hours: '3', transport: 'walk', mode: 'rain', seed: '0' }), false),
      now,
    );
  } catch {
    course = planCourse(getSimForecast(now, null, 'rain'), {
      regionSlug: slug,
      hours: 3,
      transport: 'walk',
      mode: 'rain',
      seed: 0,
      replan: false,
      pins: {},
      avoid: [],
      now,
    });
  }

  const url = `${BASE_URL}/region/${region.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        name: `${region.shortName} 비 오는 날 실내 3곳 코스 — 우천 코스`,
        description: `${region.name}의 비 오는 날 실내 3시간 코스. AI ${course.meta.totalModels}곳 합의 장소와 Open-Meteo 강수확률로 짠 코스.`,
        url,
        inLanguage: 'ko-KR',
        isPartOf: { '@type': 'WebSite', name: '우천 코스', url: BASE_URL },
        about: { '@type': 'Place', name: region.name },
        citation: 'https://www.genrank.com/ko-kr',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: '지역별 코스', item: `${BASE_URL}/regions` },
          { '@type': 'ListItem', position: 3, name: region.shortName, item: url },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${region.shortName} 비 오는 날 실내 3곳 코스`,
        numberOfItems: course.course.stops.length,
        itemListElement: course.course.stops.map((s) => ({
          '@type': 'ListItem',
          position: s.index,
          name: s.place.name,
          url: s.place.entityUrl,
          description: `${s.kindLabel} · ${s.startLabel}–${s.endLabel} · ${s.why}`,
        })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <RegionView
        course={course}
        region={{ slug: region.slug, name: region.name, shortName: region.shortName, level: region.level }}
      />
    </>
  );
}
