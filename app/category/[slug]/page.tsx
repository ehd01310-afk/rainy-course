import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CATEGORIES, getBrandList, getCategoryData, genrankCategoryUrl } from '@/lib/insights';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { ArrowRight, ArrowUpRight } from '@/components/icons';

export const dynamic = 'force-static';
export const dynamicParams = false;

const BASE_URL = 'https://rainy-course.vercel.app';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = getCategoryData(slug);
  if (!data) return { title: '카테고리를 찾을 수 없습니다 — 우천 코스' };
  const s = data.stat;
  const title = `${data.def.title} AI 6곳 합의 장소 — 전국 12개 지역 · 질문 ${s.questions}개 | 우천 코스`;
  const description = `${data.editionLabel} 최근 4주 GenRank.com ${data.def.title} 질문 ${s.questions}개의 ${s.rows.toLocaleString('ko-KR')}개 추천 항목 전수 집계. AI 6곳 중 4곳 이상 공통 추천 ${s.strong}곳(${s.strongPct}%) vs 단독 추천 ${s.solo}곳(${s.soloPct}%), 평균 합의 ${s.avgModels}/6. 지역별 합의 격차와 ${data.def.title} 합의 상위 장소 24곳, 질문 페이지 링크.`;
  const url = `${BASE_URL}/category/${data.def.slug}`;
  const og = new URLSearchParams({
    eyebrow: `CATEGORY · ${data.def.slug.toUpperCase()}`,
    title: `${data.def.title} — AI 6곳 합의 장소`,
    sub: `전국 12개 지역 · 질문 ${s.questions}개 · 공통 ${s.strongPct}% vs 단독 ${s.soloPct}% · 평균 합의 ${s.avgModels}/6`,
    foot: `rainy-course.vercel.app/category/${data.def.slug}`,
  });
  const image = `${BASE_URL}/og?${og.toString()}`;
  return {
    title,
    description,
    keywords: [
      `${data.def.shortLabel} AI 추천`,
      `${data.def.shortLabel} 합의 장소`,
      `비 오는 날 ${data.def.shortLabel}`,
      `${data.def.title} 추천`,
      'GenRank',
      '우천 코스',
    ],
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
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

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getCategoryData(slug);
  if (!data) notFound();
  const brandSlugs = new Set(getBrandList().map((p) => p.slug));
  const others = CATEGORIES.filter((c) => c.slug !== data.def.slug);
  const s = data.stat;
  const url = `${BASE_URL}/category/${data.def.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': url,
        name: `${data.def.title} AI 6곳 합의 장소 — 전국 12개 지역`,
        description: data.def.description,
        url,
        inLanguage: 'ko-KR',
        isPartOf: { '@type': 'WebSite', name: '우천 코스', url: BASE_URL },
        isBasedOn: data.genrankCategoryUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: '데이터 인사이트', item: `${BASE_URL}/insights` },
          { '@type': 'ListItem', position: 3, name: data.def.title, item: url },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${data.def.title} 합의 상위 장소 24곳`,
        numberOfItems: data.topPlaces.length,
        itemListElement: data.topPlaces.map((p, i) => ({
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
        <SiteHeader active="category" />
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span className="meta-dot">/</span>
          <Link href="/insights">데이터 인사이트</Link>
          <span className="meta-dot">/</span>
          <span aria-current="page">{data.def.title}</span>
        </nav>

        <section className="hero dir-hero">
          <p className="eyebrow">
            CATEGORY · /category/{data.def.slug} <span className="meta-dot">·</span> AI {data.national.totalModels}곳 합의
          </p>
          <h1 className="hero-title dir-title">
            {data.def.title}, <span className="hero-em">AI 6곳</span>이 함께 고른 곳
          </h1>
          <p className="dir-lede">
            {data.editionLabel} · 최근 {data.meta.dataWindow.weeks}주({data.meta.dataWindow.from}~{data.meta.dataWindow.to}) · 질문 {s.questions}개 · 추천
            항목 {num(s.rows)}곳. AI {data.national.totalModels}곳 중 {data.national.strongThreshold}곳 이상 공통 추천{' '}
            <strong>{s.strong}곳({s.strongPct}%)</strong>, 단독 추천 <strong>{s.solo}곳({s.soloPct}%)</strong>, 평균 합의{' '}
            <strong>{s.avgModels}/{data.national.totalModels}</strong>, 패널 6곳 만장일치 <strong>{s.unanimousPanel}곳</strong>.
          </p>
          <p className="dir-source">
            장소·추천 근거:{' '}
            <a href={data.genrankCategoryUrl} target="_blank" rel="noopener noreferrer">
              출처: GenRank.com — {data.def.title} 카테고리 <ArrowUpRight width={11} height={11} />
            </a>{' '}
            <span className="meta-dot">·</span>{' '}
            <Link href="/insights">전국 12개 지역 전수 인사이트 보기 →</Link>
          </p>
        </section>

        <main className="dir-main">
          <section aria-labelledby="cat-stats-title">
            <p className="eyebrow">CONSENSUS SNAPSHOT</p>
            <h2 id="cat-stats-title" className="section-title">
              {data.def.shortLabel} 합의 한눈에
            </h2>
            <div className="consensus-stats">
              <div className="cstat cstat-strong">
                <p className="cstat-label">공통 추천 {data.national.strongThreshold}곳+</p>
                <p className="cstat-value">
                  {s.strong}
                  <small>곳</small>
                </p>
                <p className="cstat-sub">전체의 {s.strongPct}%</p>
              </div>
              <div className="cstat">
                <p className="cstat-label">단독 추천 1곳</p>
                <p className="cstat-value">
                  {s.solo}
                  <small>곳</small>
                </p>
                <p className="cstat-sub">전체의 {s.soloPct}%</p>
              </div>
              <div className="cstat">
                <p className="cstat-label">평균 합의 AI</p>
                <p className="cstat-value">
                  {s.avgModels}
                  <small>/{data.national.totalModels}곳</small>
                </p>
                <p className="cstat-sub">합의도 {s.agreementPct}%</p>
              </div>
              <div className="cstat">
                <p className="cstat-label">패널 6/6 만장일치</p>
                <p className="cstat-value">
                  {s.unanimousPanel}
                  <small>곳</small>
                </p>
                <p className="cstat-sub">질문 {s.questions}개 중 공통 0곳 {s.zeroStrongQuestions}개</p>
              </div>
            </div>
          </section>

          <section aria-labelledby="cat-regions-title">
            <p className="eyebrow">BY REGION · 12개 지역</p>
            <h2 id="cat-regions-title" className="section-title">
              {data.def.shortLabel} 지역별 합의 격차
            </h2>
            <div className="table-wrap">
              <table className="insight-table">
                <caption>
                  {data.def.title} — 지역별 AI 합의 (GenRank.com {data.editionLabel} · 최근 4주)
                </caption>
                <thead>
                  <tr>
                    <th scope="col">지역</th>
                    <th scope="col">추천 항목</th>
                    <th scope="col">공통 4곳+</th>
                    <th scope="col">단독 1곳</th>
                    <th scope="col">패널 6/6</th>
                    <th scope="col">평균 합의</th>
                    <th scope="col">질문 페이지</th>
                    <th scope="col">대표 장소 · 출처</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data.regions]
                    .sort((a, b) => b.avgModels - a.avgModels || a.shortName.localeCompare(b.shortName, 'ko'))
                    .map((r) => (
                      <tr key={r.slug}>
                        <th scope="row">
                          <Link href={`/region/${r.slug}`}>{r.shortName}</Link>
                        </th>
                        <td>{r.rows}</td>
                        <td>
                          {r.strong} <span className="cell-sub">({r.strongPct}%)</span>
                        </td>
                        <td>
                          {r.solo} <span className="cell-sub">({r.soloPct}%)</span>
                        </td>
                        <td>{r.unanimousPanel}곳</td>
                        <td>
                          {r.avgModels}/{data.national.totalModels}
                        </td>
                        <td>
                          {r.questionSlug ? (
                            <>
                              <Link href={`/question/${r.questionSlug}`}>질문 페이지</Link>{' '}
                              <a href={r.questionUrl ?? '#'} target="_blank" rel="noopener noreferrer">
                                출처: GenRank.com <ArrowUpRight width={10} height={10} />
                              </a>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="cell-place">
                          {r.topPlace ? (
                            <>
                              {brandSlugs.has(r.topPlace.slug) ? (
                                <Link href={`/brand/${encodeURIComponent(r.topPlace.slug)}`}>{r.topPlace.name}</Link>
                              ) : (
                                <span>{r.topPlace.name}</span>
                              )}{' '}
                              <span className="cell-sub">
                                AI {r.topPlace.capModels}/{data.national.totalModels} · {r.topPlace.mentions}회
                              </span>{' '}
                              <a href={r.topPlace.entityUrl} target="_blank" rel="noopener noreferrer">
                                장소 <ArrowUpRight width={10} height={10} />
                              </a>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="cat-top-title">
            <p className="eyebrow">TOP CONSENSUS PLACES · 전국</p>
            <h2 id="cat-top-title" className="section-title">
              {data.def.shortLabel} 합의 상위 {data.topPlaces.length}곳
            </h2>
            <p className="section-lede">
              최근 4주 동안 AI 6곳이 함께 언급한 순서입니다. 각 장소는 해당 GenRank.com 질문 페이지와 장소 페이지로 바로 연결됩니다.
            </p>
            <ol className="place-rank-list">
              {data.topPlaces.map((p, i) => (
                <li key={p.id} className="place-rank-item">
                  <span className="pr-rank">{String(i + 1).padStart(2, '0')}</span>
                  <div className="pr-body">
                    <p className="pr-name">
                      {brandSlugs.has(p.slug) ? (
                        <Link href={`/brand/${encodeURIComponent(p.slug)}`}>{p.name}</Link>
                      ) : (
                        <span>{p.name}</span>
                      )}{' '}
                      <span className="cp-tag">{p.categoryLabel}</span>
                      {p.unanimous && <span className="tag tag-unanimous">패널 6/6 만장일치</span>}
                    </p>
                    <p className="pr-meta">
                      {p.regionShort} · AI {p.capModels}/{data.national.totalModels}곳 합의 · 최근 4주 {p.mentions}회 언급
                      {p.avgRank != null ? ` · 평균 ${p.avgRank}위` : ''} · 이번 회차 {p.recentModels}곳
                    </p>
                    <p className="pr-links">
                      <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                        출처: GenRank.com — {p.questionText} <ArrowUpRight width={11} height={11} />
                      </a>
                      <span className="meta-dot">·</span>
                      <a href={p.entityUrl} target="_blank" rel="noopener noreferrer">
                        장소 페이지 <ArrowUpRight width={11} height={11} />
                      </a>
                      <span className="meta-dot">·</span>
                      <Link href={`/question/${p.questionSlug}`}>질문별 페이지</Link>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="cat-questions-title">
            <p className="eyebrow">QUESTIONS · 질문별 페이지 {data.questions.length}개</p>
            <h2 id="cat-questions-title" className="section-title">
              {data.def.shortLabel} 질문별 AI 합의
            </h2>
            <div className="table-wrap">
              <table className="insight-table">
                <caption>
                  {data.def.title} 질문 {data.questions.length}개 — 4곳 이상 공통 추천 순
                </caption>
                <thead>
                  <tr>
                    <th scope="col">질문</th>
                    <th scope="col">지역</th>
                    <th scope="col">추천 항목</th>
                    <th scope="col">4곳+ 합의</th>
                    <th scope="col">단독</th>
                    <th scope="col">평균 합의</th>
                    <th scope="col">GenRank.com</th>
                  </tr>
                </thead>
                <tbody>
                  {data.questions.map((q) => (
                    <tr key={q.slug}>
                      <th scope="row">
                        <Link href={`/question/${q.slug}`}>{q.text}</Link>
                      </th>
                      <td>{q.regionShort}</td>
                      <td>{q.placesCount}</td>
                      <td>{q.strongCount}곳</td>
                      <td>{q.soloCount}곳</td>
                      <td>
                        {q.avgModels}/{data.national.totalModels}
                      </td>
                      <td>
                        <a href={q.questionUrl} target="_blank" rel="noopener noreferrer">
                          출처: GenRank.com <ArrowUpRight width={11} height={11} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dir-other-cats" aria-labelledby="cat-other-title">
            <p className="eyebrow">OTHER CATEGORIES</p>
            <h2 id="cat-other-title" className="section-title">
              다른 카테고리
            </h2>
            <ul className="dir-cat-grid">
              {others.map((c) => (
                <li key={c.slug}>
                  <Link className="dir-cat-card" href={`/category/${c.slug}`}>
                    <span className="dc-eyebrow">/category/{c.slug}</span>
                    <span className="dc-title">{c.title}</span>
                    <span className="dc-meta">{c.description}</span>
                    <span className="dc-more">
                      보기 <ArrowRight width={13} height={13} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="dir-links">
              <Link href="/insights">← 전수 인사이트 4가지</Link>
              <span className="meta-dot">·</span>
              <Link href="/regions">지역별 코스 12곳</Link>
              <span className="meta-dot">·</span>
              <a href={genrankCategoryUrl(data.def.genrankKey)} target="_blank" rel="noopener noreferrer">
                출처: GenRank.com — {data.def.title} 카테고리 <ArrowUpRight width={11} height={11} />
              </a>
            </p>
          </section>
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
