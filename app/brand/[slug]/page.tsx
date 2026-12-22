import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  CATEGORIES,
  getBrandData,
  getBrandList,
  getQuestionById,
} from '@/lib/insights';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { ArrowRight, ArrowUpRight } from '@/components/icons';

export const dynamic = 'force-static';
export const dynamicParams = false;

const BASE_URL = 'https://rainy-course.vercel.app';

export function generateStaticParams() {
  return getBrandList().map((p) => ({ slug: p.slug }));
}

function catSlugOf(kind: string): string {
  return kind === 'cafe' ? 'cafe' : kind === 'study' ? 'study' : 'dining';
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = getBrandData(slug);
  if (!b) return { title: '장소를 찾을 수 없습니다 — 우천 코스' };
  const p = b.place;
  const title = `${p.name} (${p.regionShort} ${p.categoryLabel}) — AI 6곳 중 ${p.capModels}곳 합의 | 우천 코스`;
  const description = `${p.regionName} ${p.categoryLabel} — GenRank.com 최근 4주 AI 6곳 중 ${p.capModels}곳(패널 ${p.panelModels}곳) 함께 언급, 4주 ${p.mentions}회 언급, 평균 ${p.avgRank ?? '—'}위. 질문 "${p.questionText}" 합의 순위와 GenRank.com 질문·장소 페이지 링크.`;
  const url = `${BASE_URL}/brand/${encodeURIComponent(p.slug)}`;
  const og = new URLSearchParams({
    eyebrow: `PLACE · ${p.regionShort} · ${p.categoryLabel}`,
    title: p.name,
    sub: `AI 6곳 중 ${p.capModels}곳 합의${p.unanimous ? ' · 패널 6/6 만장일치' : ''} · 4주 ${p.mentions}회 · 평균 ${p.avgRank ?? '—'}위`,
    foot: `rainy-course.vercel.app/brand/${p.slug}`,
  });
  const image = `${BASE_URL}/og?${og.toString()}`;
  return {
    title,
    description,
    keywords: [p.name, `${p.regionShort} ${p.categoryLabel}`, `${p.regionShort} 비 오는 날`, 'AI 합의 장소', 'GenRank', '우천 코스'],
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

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = getBrandData(slug);
  if (!b) notFound();
  const p = b.place;
  const catSlug = catSlugOf(p.kind);
  const cat = CATEGORIES.find((c) => c.slug === catSlug);
  const brandSlugs = new Set(getBrandList().map((x) => x.slug));
  const q = getQuestionById(p.questionSlug);
  const questionRank = q ? q.places.findIndex((x) => x.id === p.id) + 1 : 0;
  const url = `${BASE_URL}/brand/${encodeURIComponent(p.slug)}`;
  const courseUrl = `/?region=${p.regionSlug}&hours=3&transport=walk&mode=rain&seed=0`;
  const totalModels = q?.totalModels ?? 6;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        name: `${p.name} — AI 6곳 중 ${p.capModels}곳 합의 장소`,
        description: `${p.regionName} ${p.categoryLabel} ${p.name}의 GenRank.com 최근 4주 AI 합의 결과`,
        url,
        inLanguage: 'ko-KR',
        isPartOf: { '@type': 'WebSite', name: '우천 코스', url: BASE_URL },
        isBasedOn: p.questionUrl,
      },
      {
        '@type': 'Place',
        name: p.name,
        address: { '@type': 'PostalAddress', addressRegion: p.regionName, addressCountry: 'KR' },
        containedInPlace: { '@type': 'Place', name: p.regionName },
        sameAs: p.entityUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: cat?.title ?? p.categoryLabel, item: `${BASE_URL}/category/${catSlug}` },
          { '@type': 'ListItem', position: 3, name: p.name, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="app dir-app">
        <SiteHeader active="brand" />
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span className="meta-dot">/</span>
          <Link href={`/category/${catSlug}`}>{cat?.title ?? p.categoryLabel}</Link>
          <span className="meta-dot">/</span>
          <span aria-current="page">{p.name}</span>
        </nav>

        <section className="hero dir-hero">
          <p className="eyebrow">
            PLACE · /brand/{p.slug} <span className="meta-dot">·</span> {p.regionShort} · {p.categoryLabel}
          </p>
          <h1 className="hero-title dir-title">
            {p.name}
            {p.unanimous && <span className="brand-unanimous-badge">패널 6/6 만장일치</span>}
          </h1>
          <p className="dir-lede">
            {p.regionName}의 {p.categoryLabel} — GenRank.com 최근 4주 결과에서 <strong>AI {totalModels}곳 중 {p.capModels}곳</strong>(패널 6곳 중{' '}
            {p.panelModels}곳)이 함께 언급했습니다. 4주 언급 <strong>{p.mentions}회</strong>
            {p.avgRank != null ? <> · 평균 <strong>{p.avgRank}위</strong></> : null} · 이번 회차 <strong>{p.recentModels}곳</strong> 언급 · 전체 합의
            상위 30곳 중 <strong>{b.rank}위</strong>
            {questionRank > 0 && q ? (
              <>
                {' '}
                · 질문 “{q.text}” {q.places.length}곳 중 <strong>{questionRank}위</strong>
              </>
            ) : null}
            .
          </p>
          <p className="dir-source">
            <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
              출처: GenRank.com — “{p.questionText}” 질문 <ArrowUpRight width={11} height={11} />
            </a>{' '}
            <span className="meta-dot">·</span>{' '}
            <a href={p.entityUrl} target="_blank" rel="noopener noreferrer">
              GenRank.com 장소 페이지 <ArrowUpRight width={11} height={11} />
            </a>{' '}
            <span className="meta-dot">·</span>{' '}
            <a href={p.categoryUrl} target="_blank" rel="noopener noreferrer">
              {cat?.title ?? p.categoryLabel} 카테고리 <ArrowUpRight width={11} height={11} />
            </a>
          </p>
        </section>

        <main className="dir-main">
          <section aria-labelledby="brand-stats-title">
            <p className="eyebrow">SIGNALS</p>
            <h2 id="brand-stats-title" className="section-title">
              합의 숫자로 보기
            </h2>
            <div className="consensus-stats">
              <div className="cstat cstat-strong">
                <p className="cstat-label">AI 합의 (상한 6)</p>
                <p className="cstat-value">
                  {p.capModels}
                  <small>/{totalModels}곳</small>
                </p>
                <p className="cstat-sub">패널 6곳 중 {p.panelModels}곳 · 원자료 {p.models}곳</p>
              </div>
              <div className="cstat">
                <p className="cstat-label">최근 4주 언급</p>
                <p className="cstat-value">
                  {p.mentions}
                  <small>회</small>
                </p>
                <p className="cstat-sub">평균 순위 {p.avgRank ?? '—'}위</p>
              </div>
              <div className="cstat">
                <p className="cstat-label">이번 회차 언급</p>
                <p className="cstat-value">
                  {p.recentModels}
                  <small>곳</small>
                </p>
                <p className="cstat-sub">평균 순위 {p.recentRank ?? '—'}위</p>
              </div>
              <div className="cstat">
                <p className="cstat-label">질문 내 합의 순위</p>
                <p className="cstat-value">
                  {questionRank > 0 ? questionRank : '—'}
                  <small>위</small>
                </p>
                <p className="cstat-sub">{q ? `질문 ${q.places.length}곳 중` : '질문별 페이지 참고'}</p>
              </div>
            </div>
            <div className="q-cta-row">
              <Link className="btn-primary" href={courseUrl}>
                <span>{p.regionShort}에서 이 장소로 비 오는 날 코스 짜기</span>
                <ArrowRight />
              </Link>
              <Link className="btn-outline" href={`/question/${p.questionSlug}`}>
                “{p.questionText}” 질문 페이지
              </Link>
              {q ? (
                <Link className="btn-outline" href={`/region/${q.regionSlug}`}>
                  {p.regionShort} 지역 페이지
                </Link>
              ) : null}
            </div>
          </section>

          <section aria-labelledby="brand-question-title">
            <p className="eyebrow">IN ITS QUESTION · 같은 질문의 합의 장소</p>
            <h2 id="brand-question-title" className="section-title">
              “{p.questionText}” — AI {totalModels}곳 합의 순
            </h2>
            <ol className="place-rank-list place-rank-compact">
              {q?.places.slice(0, 10).map((x, i) => (
                <li key={x.id} className={`place-rank-item${x.id === p.id ? ' is-current' : ''}`}>
                  <span className="pr-rank">{String(i + 1).padStart(2, '0')}</span>
                  <div className="pr-body">
                    <p className="pr-name">
                      {brandSlugs.has(x.slug) ? (
                        <Link href={`/brand/${encodeURIComponent(x.slug)}`}>{x.name}</Link>
                      ) : (
                        <span>{x.name}</span>
                      )}
                      {x.id === p.id && <span className="tag tag-current">이 장소</span>}
                      {x.unanimous && <span className="tag tag-unanimous">패널 6/6</span>}
                    </p>
                    <p className="pr-meta">
                      AI {x.capModels}/{totalModels}곳 · 4주 {x.mentions}회 · 평균 {x.avgRank ?? '—'}위 · 이번 회차 {x.recentModels}곳
                    </p>
                    <p className="pr-links">
                      <a href={x.questionUrl} target="_blank" rel="noopener noreferrer">
                        출처: GenRank.com — {x.questionText} <ArrowUpRight width={11} height={11} />
                      </a>
                      <span className="meta-dot">·</span>
                      <a href={x.entityUrl} target="_blank" rel="noopener noreferrer">
                        장소 페이지 <ArrowUpRight width={10} height={10} />
                      </a>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {p.appearances.length > 1 && (
              <p className="table-note">
                이 장소는 같은 지역의 {p.appearances.length}개 질문에 등장합니다:{' '}
                {p.appearances.map((a, i) => (
                  <span key={a.questionKey}>
                    {i > 0 ? ' · ' : ''}
                    <Link href={`/question/${a.questionSlug}`}>{a.questionText}</Link>{' '}
                    <a href={a.questionUrl} target="_blank" rel="noopener noreferrer">
                      GenRank <ArrowUpRight width={9} height={9} />
                    </a>
                  </span>
                ))}
              </p>
            )}
          </section>

          {b.sameCategoryTop.length > 0 && (
            <section aria-labelledby="brand-others-title">
              <p className="eyebrow">SAME CATEGORY · 다른 지역</p>
              <h2 id="brand-others-title" className="section-title">
                {cat?.title ?? p.categoryLabel} — 다른 지역 합의 장소
              </h2>
              <ul className="dir-brand-grid">
                {b.sameCategoryTop.map((x) => (
                  <li key={x.id}>
                    <Link href={`/brand/${encodeURIComponent(x.slug)}`}>
                      <span className="db-rank">{x.regionShort}</span>
                      <span className="db-name">{x.name}</span>
                      <span className="db-meta">
                        AI {x.capModels}/{totalModels}곳 · 4주 {x.mentions}회 · 평균 {x.avgRank ?? '—'}위
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="brand-same-region-title">
            <p className="eyebrow">SAME REGION · {p.regionShort}</p>
            <h2 id="brand-same-region-title" className="section-title">
              {p.regionShort}의 다른 합의 장소
            </h2>
            <ul className="dir-question-list">
              {b.sameRegion.map((x) => (
                <li key={x.id}>
                  {brandSlugs.has(x.slug) ? (
                    <Link href={`/brand/${encodeURIComponent(x.slug)}`}>
                      <strong>{x.name}</strong>
                    </Link>
                  ) : (
                    <a href={x.entityUrl} target="_blank" rel="noopener noreferrer">
                      <strong>{x.name}</strong>
                    </a>
                  )}{' '}
                  <span className="cell-sub">
                    {x.categoryLabel} · AI {x.capModels}/{totalModels}곳 · 4주 {x.mentions}회
                  </span>{' '}
                  <a href={x.questionUrl} target="_blank" rel="noopener noreferrer">
                    출처: GenRank.com <ArrowUpRight width={10} height={10} />
                  </a>
                </li>
              ))}
            </ul>
            <p className="dir-links">
              <Link href={`/category/${catSlug}`}>← {cat?.title ?? p.categoryLabel} 합의 상위 24곳</Link>
              <span className="meta-dot">·</span>
              <Link href="/insights">전수 인사이트 4가지</Link>
              <span className="meta-dot">·</span>
              <Link href="/">우천 코스 짜기</Link>
            </p>
          </section>
        </main>

        <SiteFooter />
      </div>
    </>
  );
}

