import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  CATEGORIES,
  getAllQuestionIndex,
  getBrandList,
  getQuestionById,
  genrankQuestionUrl,
} from '@/lib/insights';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { ArrowRight, ArrowUpRight } from '@/components/icons';

export const dynamic = 'force-static';
export const dynamicParams = false;

const BASE_URL = 'https://rainy-course.vercel.app';

export function generateStaticParams() {
  return getAllQuestionIndex().map((q) => ({ id: q.slug }));
}

function catSlugOf(kind: string): string {
  return kind === 'cafe' ? 'cafe' : kind === 'study' ? 'study' : 'dining';
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const q = getQuestionById(id);
  if (!q) return { title: '질문을 찾을 수 없습니다 — 우천 코스' };
  const title = `${q.text} — AI ${q.totalModels}곳 합의 장소 ${q.places.length}곳 | 우천 코스`;
  const description = `${q.regionName} ${q.label} 질문 "${q.text}"에 대한 GenRank.com ${q.editionLabel} 최근 4주 결과. AI ${q.totalModels}곳 중 ${q.strongThreshold}곳 이상 공통 추천 ${q.strongCount}곳, 단독 추천 ${q.soloCount}곳, 평균 합의 ${q.avgModels}/${q.totalModels}, 패널 6/6 만장일치 ${q.unanimousCount}곳. 장소마다 GenRank.com 질문·장소 링크 포함.`;
  const url = `${BASE_URL}/question/${q.slug}`;
  const og = new URLSearchParams({
    eyebrow: `QUESTION · ${q.regionShort} · ${q.label}`,
    title: q.text,
    sub: `AI ${q.totalModels}곳 중 ${q.strongThreshold}곳+ 공통 ${q.strongCount}곳 · 단독 ${q.soloCount}곳 · 평균 합의 ${q.avgModels}/${q.totalModels}`,
    foot: `rainy-course.vercel.app/question/${q.slug}`,
  });
  const image = `${BASE_URL}/og?${og.toString()}`;
  return {
    title,
    description,
    keywords: [q.text, `${q.regionShort} ${q.label}`, `${q.regionShort} 비 오는 날`, 'GenRank', 'AI 합의', '우천 코스'],
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      locale: 'ko_KR',
      siteName: '우천 코스',
      title,
      description,
      url,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

function num(n: number): string {
  return n.toLocaleString('ko-KR');
}

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = getQuestionById(id);
  if (!q) notFound();
  const brandSlugs = new Set(getBrandList().map((p) => p.slug));
  const catSlug = catSlugOf(q.kind);
  const cat = CATEGORIES.find((c) => c.slug === catSlug);
  const url = `${BASE_URL}/question/${q.slug}`;
  const courseUrl = `/?region=${q.regionSlug}&hours=3&transport=walk&mode=rain&seed=0`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        name: `${q.text} — AI ${q.totalModels}곳 합의 장소`,
        description: `${q.regionName} ${q.label} 질문에 대한 GenRank.com ${q.editionLabel} 최근 4주 AI ${q.totalModels}곳 합의 결과`,
        url,
        inLanguage: 'ko-KR',
        isPartOf: { '@type': 'WebSite', name: '우천 코스', url: BASE_URL },
        isBasedOn: q.questionUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: cat?.title ?? q.label, item: `${BASE_URL}/category/${catSlug}` },
          { '@type': 'ListItem', position: 3, name: q.text, item: url },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${q.text} — AI 합의 장소 ${q.places.length}곳`,
        numberOfItems: q.places.length,
        itemListElement: q.places.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.name,
          url: brandSlugs.has(p.slug) ? `${BASE_URL}/brand/${encodeURIComponent(p.slug)}` : p.entityUrl,
        })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="app dir-app">
        <SiteHeader active="question" />
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span className="meta-dot">/</span>
          <Link href={`/category/${catSlug}`}>{cat?.title ?? q.label}</Link>
          <span className="meta-dot">/</span>
          <span aria-current="page">{q.text}</span>
        </nav>

        <section className="hero dir-hero">
          <p className="eyebrow">
            QUESTION · /question/{q.slug} <span className="meta-dot">·</span> {q.regionShort} · {q.label}
          </p>
          <h1 className="hero-title dir-title">
            “{q.text}”<br />
            <span className="hero-em">AI {q.totalModels}곳</span>의 합의 결과
          </h1>
          <p className="dir-lede">
            {q.regionName} {q.label} 질문에 대한 GenRank.com {q.editionLabel} · 최근 4주 결과입니다. 분석 항목 {q.places.length}곳 중{' '}
            <strong>
              AI {q.totalModels}곳 중 {q.strongThreshold}곳 이상 공통 추천 {q.strongCount}곳
            </strong>
            , 단독 추천 <strong>{q.soloCount}곳</strong>, 패널 6곳 만장일치 <strong>{q.unanimousCount}곳</strong>, 평균 합의{' '}
            <strong>
              {q.avgModels}/{q.totalModels}
            </strong>
            , 상위 5곳 언급 점유율 <strong>{q.top5MentionSharePct}%</strong>. GenRank.com 원문 질문의 전체 응답 항목 수는{' '}
            {q.entityCount}곳입니다.
          </p>
          <p className="dir-source">
            <a href={q.questionUrl} target="_blank" rel="noopener noreferrer">
              출처: GenRank.com — “{q.text}” 질문 페이지 <ArrowUpRight width={11} height={11} />
            </a>{' '}
            <span className="meta-dot">·</span>{' '}
            <a href={q.genrankRegionCategoryUrl} target="_blank" rel="noopener noreferrer">
              {q.regionShort} {q.label} 지역 결과 <ArrowUpRight width={11} height={11} />
            </a>{' '}
            <span className="meta-dot">·</span> <Link href={`/region/${q.regionSlug}`}>{q.regionShort} 우천 코스</Link>
          </p>
        </section>

        <main className="dir-main">
          <section aria-labelledby="q-actions-title">
            <div className="q-cta-row">
              <Link className="btn-primary" href={courseUrl}>
                <span>{q.regionShort}에서 이 질문 장소로 코스 짜기</span>
                <ArrowRight />
              </Link>
              <Link className="btn-outline" href={`/region/${q.regionSlug}`}>
                {q.regionShort} 지역 페이지
              </Link>
              <Link className="btn-outline" href={`/category/${catSlug}`}>
                {cat?.title ?? q.label} 전체 보기
              </Link>
            </div>
          </section>

          <section aria-labelledby="q-places-title">
            <p className="eyebrow">PLACES · AI 합의 순 {q.places.length}곳</p>
            <h2 id="q-places-title" className="section-title">
              “{q.text}” — AI {q.totalModels}곳 합의 장소
            </h2>
            <div className="table-wrap">
              <table className="insight-table">
                <caption>
                  {q.regionName} {q.label} — 최근 4주 AI 합의 순 (GenRank.com {q.editionLabel})
                </caption>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">장소</th>
                    <th scope="col">AI 합의</th>
                    <th scope="col">4주 언급</th>
                    <th scope="col">평균 순위</th>
                    <th scope="col">이번 회차</th>
                    <th scope="col">출처 (GenRank.com)</th>
                  </tr>
                </thead>
                <tbody>
                  {q.places.map((p, i) => (
                    <tr key={p.id}>
                      <td>{i + 1}</td>
                      <th scope="row">
                        {brandSlugs.has(p.slug) ? (
                          <Link href={`/brand/${encodeURIComponent(p.slug)}`}>{p.name}</Link>
                        ) : (
                          <span>{p.name}</span>
                        )}
                        {p.unanimous && <span className="tag tag-unanimous">6/6</span>}
                      </th>
                      <td>
                        <span className="cell-bar" aria-hidden="true">
                          <span style={{ width: `${Math.round((p.capModels / q.totalModels) * 100)}%` }} />
                        </span>
                        <strong>
                          {p.capModels}/{q.totalModels}곳
                        </strong>{' '}
                        <span className="cell-sub">(패널 {p.panelModels}곳)</span>
                      </td>
                      <td>{p.mentions}회</td>
                      <td>{p.avgRank != null ? `${p.avgRank}위` : '—'}</td>
                      <td>{p.recentModels}곳</td>
                      <td className="cell-place">
                        <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                          질문 <ArrowUpRight width={10} height={10} />
                        </a>{' '}
                        <span className="meta-dot">·</span>{' '}
                        <a href={p.entityUrl} target="_blank" rel="noopener noreferrer">
                          장소 페이지 <ArrowUpRight width={10} height={10} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="table-note">
              ※ ‘AI 합의 N/6곳’은 앱과 동일하게 원자료 <code>models</code>를 패널 6곳 기준으로 상한 처리한 값이고, ‘패널 N곳’은 패널 6곳 ID와{' '}
              <code>modelIds</code>의 교집합입니다. <code>models</code>에는 패널 외 검색 AI(구글 AI 모드·Bing Copilot) 언급이 포함될 수 있습니다.
              GenRank.com 질문 페이지:{' '}
              <a href={q.questionUrl} target="_blank" rel="noopener noreferrer">
                {genrankQuestionUrl(q.slug)} <ArrowUpRight width={10} height={10} />
              </a>
            </p>
          </section>

          <section aria-labelledby="q-related-title">
            <p className="eyebrow">SAME REGION &amp; CATEGORY</p>
            <h2 id="q-related-title" className="section-title">
              같은 지역의 다른 질문
            </h2>
            <ul className="dir-question-list">
              {getAllQuestionIndex()
                .filter((x) => x.regionSlug === q.regionSlug && x.slug !== q.slug)
                .map((x) => (
                  <li key={x.slug}>
                    <Link href={`/question/${x.slug}`}>
                      <strong>{x.text}</strong>
                    </Link>{' '}
                    <span className="cell-sub">
                      {x.label} · 평균 합의 {x.avgModels}/{q.totalModels} · 4곳+ {x.strongCount}곳
                    </span>
                  </li>
                ))}
            </ul>
            <p className="dir-links">
              <Link href={`/category/${catSlug}`}>← {cat?.title ?? q.label} 합의 장소 전체</Link>
              <span className="meta-dot">·</span>
              <Link href="/insights">전수 인사이트 4가지</Link>
              <span className="meta-dot">·</span>
              <Link href={`/region/${q.regionSlug}`}>{q.regionShort} 비 오는 날 코스</Link>
            </p>
          </section>
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
