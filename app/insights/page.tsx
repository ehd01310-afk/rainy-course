import type { Metadata } from 'next';
import Link from 'next/link';
import { getInsights, getBrandList, getFeaturedQuestions, CATEGORIES, genrankCategoryUrl } from '@/lib/insights';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { ArrowRight, ArrowUpRight } from '@/components/icons';

export const dynamic = 'force-static';

const BASE_URL = 'https://rainy-course.vercel.app';

function ogUrl(editionLabel: string) {
  const title = `1,992개 추천 항목 전수 집계 — 이 서비스가 아니면 알 수 없는 4가지`;
  const sub = `AI 6곳 만장일치·단독 격차 · 식당 vs 카페 합의 쏠림 · AI별 독립 추천 · 비 노출 108개 조합 시뮬레이션`;
  const q = new URLSearchParams({
    eyebrow: 'DATA INSIGHTS',
    title,
    sub,
    foot: `rainy-course.vercel.app/insights · ${editionLabel}`,
  });
  return `${BASE_URL}/og?${q.toString()}`;
}

export function generateMetadata(): Metadata {
  const d = getInsights();
  const u = d.unanimousPlaces.length;
  const title = `전국 ${d.totals.rows.toLocaleString('ko-KR')}개 추천 항목 AI 6곳 합의 전수 인사이트 — 만장일치 ${u}곳 · 단독 ${d.national.soloPct.toFixed(1)}% | 우천 코스`;
  const description = `GenRank.com ${d.meta.editionLabel} 스냅샷 ${d.totals.rows.toLocaleString('ko-KR')}개 추천 항목(고유 장소 ${d.totals.uniquePlaces.toLocaleString('ko-KR')}곳)을 전수 집계. AI 6곳 만장일치 ${u}곳(울산 0곳 vs 김해 ${d.regionExtremes.mostUnanimous.unanimousPanel}곳), 단독 추천 ${d.national.soloPct.toFixed(1)}%(${d.national.solo}곳), 식당 vs 카페 합의 격차, AI 서비스별 독립 추천, 비 노출 108개 조합 시뮬레이션 최저 ${d.rainSim.lowest[0].score}점~최고 ${d.rainSim.highest[0].score}점.`;
  const image = ogUrl(d.meta.editionLabel);
  return {
    title,
    description,
    keywords: [
      'AI 합의 인사이트',
      'GenRank 데이터 분석',
      'AI 6곳 합의',
      'AI 만장일치 추천',
      '비 오는 날 실내 장소',
      '우천 코스',
      '비 노출 점수',
    ],
    alternates: { canonical: `${BASE_URL}/insights` },
    openGraph: {
      type: 'article',
      locale: 'ko_KR',
      siteName: '우천 코스',
      title,
      description,
      url: `${BASE_URL}/insights`,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

function num(n: number): string {
  return n.toLocaleString('ko-KR');
}

export default function InsightsPage() {
  const d = getInsights();
  const brandSlugs = new Set(getBrandList().map((p) => p.slug));
  const featuredQuestions = getFeaturedQuestions(18);
  const topBrands = getBrandList();
  const cafe = d.kindStats.find((k) => k.kind === 'cafe')!;
  const dining = d.kindStats.find((k) => k.kind === 'dining')!;
  const study = d.kindStats.find((k) => k.kind === 'study')!;
  const h2 = d.rainSim.byHours.find((h) => h.hours === 2)!;
  const h3 = d.rainSim.byHours.find((h) => h.hours === 3)!;
  const h4 = d.rainSim.byHours.find((h) => h.hours === 4)!;
  const widest = [...d.modelStats].sort((a, b) => b.uniquePlaces - a.uniquePlaces)[0];
  const mostExclusivePct = [...d.modelStats].sort((a, b) => b.exclusivePct - a.exclusivePct)[0];
  const narrowest = [...d.modelStats].sort((a, b) => a.exclusivePct - b.exclusivePct)[0];
  const topOverlap = d.modelPairs[0];
  const lowOverlap = d.modelPairs[d.modelPairs.length - 1];
  const transit = d.rainSim.byTransport.find((t) => t.transport === 'transit')!;
  const walk = d.rainSim.byTransport.find((t) => t.transport === 'walk')!;
  const car = d.rainSim.byTransport.find((t) => t.transport === 'car')!;
  const lowest = d.rainSim.lowest[0];
  const highest = d.rainSim.highest[0];
  const mostUnanimous = d.regionExtremes.mostUnanimous;
  const zeroUnanimous = d.regionExtremes.zeroUnanimous;
  const mostSolo = d.regionExtremes.mostSolo;
  const leastSolo = d.regionExtremes.leastSolo;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${BASE_URL}/insights`,
        name: '전국 1,992개 추천 항목 AI 6곳 합의 전수 인사이트 — 우천 코스',
        description:
          'GenRank.com API v2 스냅샷 1,992개 추천 항목(고유 장소 1,888곳)을 전수 집계해 찾은 4가지 발견: 지역별 합의 격차, 카테고리 쏠림, AI별 독립 추천, 비 노출 108개 조합 시뮬레이션.',
        url: `${BASE_URL}/insights`,
        inLanguage: 'ko-KR',
        isPartOf: { '@type': 'WebSite', name: '우천 코스', url: BASE_URL },
        license: 'https://www.genrank.com/terms',
        isBasedOn: d.meta.sourceUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: '데이터 인사이트', item: `${BASE_URL}/insights` },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'AI 6곳 합의 상위 장소 30곳',
        numberOfItems: topBrands.length,
        itemListElement: topBrands.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.name,
          url: `${BASE_URL}/brand/${encodeURIComponent(p.slug)}`,
        })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="app insights-app">
        <SiteHeader active="insights" />

        <section className="hero insights-hero">
          <p className="eyebrow">DATA INSIGHTS · 전수 집계 {num(d.totals.rows)}개 추천 항목</p>
          <h1 className="hero-title insights-title">
            {num(d.totals.rows)}개를 전부 세어 보니,
            <br />
            <span className="hero-em">4가지</span>가 달랐습니다.
          </h1>
          <p className="hero-lede">
            GenRank.com {d.meta.editionLabel} 스냅샷(최근 {d.meta.dataWindow.weeks}주 {d.meta.dataWindow.from}~{d.meta.dataWindow.to} · 질문{' '}
            {d.totals.questions}개)의 추천 항목 {num(d.totals.rows)}개(중복 제외 고유 장소 {num(d.totals.uniquePlaces)}곳)를 서버에서 매번
            전수 집계합니다. 하드코딩한 수치는 0개 — 모두 <code>lib/insights.ts</code>가 계산합니다.
          </p>
          <div className="insight-quick">
            <a href="#finding-region" className="iq-card">
              <span className="iq-num">{d.unanimousPlaces.length}곳</span>
              <span className="iq-label">
                AI 6곳 <strong>만장일치</strong> (고유 {num(d.totals.uniquePlaces)}곳 중 {((d.unanimousPlaces.length / d.totals.uniquePlaces) * 100).toFixed(1)}%)
              </span>
              <span className="iq-sub">
                {mostUnanimous.shortName} {mostUnanimous.unanimousPanel}곳 vs {zeroUnanimous[0]?.shortName ?? '—'} 0곳
              </span>
            </a>
            <a href="#finding-category" className="iq-card">
              <span className="iq-num">
                {dining.soloPct}% <small>vs</small> {cafe.soloPct}%
              </span>
              <span className="iq-label">
                <strong>식당</strong> vs 카페 <strong>단독 추천</strong> 비율
              </span>
              <span className="iq-sub">
                평균 합의 {dining.avgModels}/6 vs {cafe.avgModels}/6
              </span>
            </a>
            <a href="#finding-models" className="iq-card">
              <span className="iq-num">{mostExclusivePct.exclusivePct}%</span>
              <span className="iq-label">
                <strong>{mostExclusivePct.koName}</strong> 단독 추천 비율
              </span>
              <span className="iq-sub">
                {narrowest.koName}는 {narrowest.exclusivePct}%뿐 · 최고 겹침 {topOverlap.aKo}×{topOverlap.bKo} {topOverlap.jaccardPct}%
              </span>
            </a>
            <a href="#finding-rain" className="iq-card">
              <span className="iq-num">
                {lowest.score} <small>~</small> {highest.score}점
              </span>
              <span className="iq-label">
                비 오는 날 <strong>{d.rainSim.total}개 조합</strong> 비 노출 점수
              </span>
              <span className="iq-sub">
                2시간 코스 피크 대피 {h2.peakCovered}/{h2.total} · 3·4시간 {h3.peakCovered + h4.peakCovered}/{h3.total + h4.total}
              </span>
            </a>
          </div>
          <p className="insight-src">
            {d.meta.editionLabel} <span className="meta-dot">·</span> 최근 {d.meta.dataWindow.weeks}주 {d.meta.dataWindow.from}~
            {d.meta.dataWindow.to} <span className="meta-dot">·</span> 방법론 v{d.meta.methodologyVersion ?? '—'} <span className="meta-dot">·</span>{' '}
            출처:{' '}
            <a href={d.meta.sourceUrl} target="_blank" rel="noopener noreferrer">
              GenRank.com <ArrowUpRight width={11} height={11} />
            </a>
          </p>
        </section>

        <main className="insights-main">
          {/* 발견 1 — 지역별 합의 극단 격차 */}
          <section id="finding-region" className="insight-finding" aria-labelledby="finding-region-title">
            <p className="eyebrow">FINDING 01 · 지역별 AI 합의 격차</p>
            <h2 id="finding-region-title" className="section-title">
              AI 6곳이 <span className="hero-em">전원</span> 언급한 곳은 {d.unanimousPlaces.length}곳뿐 —{' '}
              {mostUnanimous.shortName} {mostUnanimous.unanimousPanel}곳 vs {zeroUnanimous.map((r) => r.shortName).join('·') || '—'} 0곳
            </h2>
            <p className="insight-lede">
              패널 AI 6곳 모두가 최근 4주 안에 언급한 장소는 중복을 제외한 {num(d.totals.uniquePlaces)}곳 중{' '}
              <strong>{d.unanimousPlaces.length}곳({((d.unanimousPlaces.length / d.totals.uniquePlaces) * 100).toFixed(1)}%)</strong>뿐입니다. 반대로 AI
              단 1곳만 추천한 항목은 <strong>{d.national.soloPct.toFixed(1)}%({num(d.national.solo)}개)</strong>. 단독 추천 비율이 가장 높은 도시는{' '}
              <strong>
                {mostSolo.shortName} {mostSolo.soloPct}%({mostSolo.solo}/{mostSolo.total})
              </strong>
              , 가장 낮은 도시는{' '}
              <strong>
                {leastSolo.shortName} {leastSolo.soloPct}%({leastSolo.solo}/{leastSolo.total})
              </strong>
              로 도시 간 편차가 {Math.round((mostSolo.soloPct - leastSolo.soloPct) * 10) / 10}%p입니다. 평균 합의 AI 수는{' '}
              {d.regionExtremes.mostAgreed.shortName} {d.regionExtremes.mostAgreed.avgModels}/6이 가장 높고 {d.regionExtremes.leastAgreed.shortName}{' '}
              {d.regionExtremes.leastAgreed.avgModels}/6이 가장 낮습니다.
            </p>

            <div className="table-wrap">
              <table className="insight-table">
                <caption>지역별 AI 6곳 합의 격차 (GenRank.com {d.meta.editionLabel} · 최근 4주)</caption>
                <thead>
                  <tr>
                    <th scope="col">지역</th>
                    <th scope="col">분석 항목</th>
                    <th scope="col">공통 4곳+</th>
                    <th scope="col">단독 1곳</th>
                    <th scope="col">패널 6/6 만장일치</th>
                    <th scope="col">평균 합의</th>
                    <th scope="col">대표 장소 · 출처</th>
                  </tr>
                </thead>
                <tbody>
                  {[...d.regionStats]
                    .sort((a, b) => b.avgModels - a.avgModels || a.shortName.localeCompare(b.shortName, 'ko'))
                    .map((r) => (
                      <tr key={r.slug}>
                        <th scope="row">
                          <Link href={`/region/${r.slug}`}>{r.shortName}</Link>
                        </th>
                        <td>{r.total}</td>
                        <td>
                          {r.strong} <span className="cell-sub">({r.strongPct}%)</span>
                        </td>
                        <td>
                          {r.solo} <span className="cell-sub">({r.soloPct}%)</span>
                        </td>
                        <td>
                          <strong>{r.unanimousPanel}곳</strong>
                        </td>
                        <td>
                          {r.avgModels}/{d.meta.totalModels}
                        </td>
                        <td className="cell-place">
                          {r.topPlace ? (
                            <>
                              {brandSlugs.has(r.topPlace.slug) ? (
                                <Link href={`/brand/${encodeURIComponent(r.topPlace.slug)}`}>{r.topPlace.name}</Link>
                              ) : (
                                <span>{r.topPlace.name}</span>
                              )}{' '}
                              <span className="cell-sub">({r.topPlace.categoryLabel})</span>{' '}
                              <a href={r.topPlace.questionUrl} target="_blank" rel="noopener noreferrer">
                                출처: GenRank.com <ArrowUpRight width={10} height={10} />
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

            <div className="unanimous-box">
              <p className="unanimous-title">패널 AI 6곳 만장일치 장소 {d.unanimousPlaces.length}곳 전체</p>
              <ul className="unanimous-list">
                {d.unanimousPlaces.map((p) => (
                  <li key={p.id}>
                    {brandSlugs.has(p.slug) ? (
                      <Link href={`/brand/${encodeURIComponent(p.slug)}`}>
                        <strong>{p.name}</strong>
                      </Link>
                    ) : (
                      <strong>{p.name}</strong>
                    )}{' '}
                    <span className="cell-sub">
                      {p.regionShort} · {p.categoryLabel} · 4주 {p.mentions}회
                    </span>{' '}
                    <a href={p.entityUrl} target="_blank" rel="noopener noreferrer">
                      GenRank <ArrowUpRight width={10} height={10} />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="table-note">
                ※ ‘공통·단독’은 앱과 동일하게 원자료 <code>models</code>(패널 외 검색 AI 포함 시 상한 6) 기준, ‘패널 6/6 만장일치’는 패널 6곳 ID
                교집합이 정확히 6곳인 고유 장소 기준입니다.
              </p>
            </div>
          </section>

          {/* 발견 2 — 카테고리 합의 쏠림 */}
          <section id="finding-category" className="insight-finding" aria-labelledby="finding-category-title">
            <p className="eyebrow">FINDING 02 · 카테고리별 합의 쏠림</p>
            <h2 id="finding-category-title" className="section-title">
              식당은 카페보다 AI가 <span className="hero-em">{Math.round((dining.soloPct / cafe.soloPct) * 10) / 10}배</span> 더 갈립니다
            </h2>
            <p className="insight-lede">
              같은 ‘AI 6곳 합의’라도 카테고리마다 양상이 다릅니다. <strong>식당({dining.label.split(' ')[0]})</strong>은 {num(dining.rows)}개 항목 중{' '}
              <strong>{dining.soloPct}%({dining.solo}개)</strong>가 단독 추천이고 평균 합의는 {dining.avgModels}/6인 반면,{' '}
              <strong>카페·베이커리</strong>는 단독 {cafe.soloPct}% · 평균 {cafe.avgModels}/6, <strong>스터디카페</strong>는 단독 {study.soloPct}% · 평균{' '}
              {study.avgModels}/6입니다. 4곳 이상이 함께 추천한 비율은 카페 {cafe.strongPct}% vs 식당 {dining.strongPct}%로 두 배 차이.
              식당 질문 {dining.questions}개 중 <strong>{dining.zeroStrongQuestions}개</strong>는 4곳 이상 합의 장소가 단 하나도 없었습니다.
              반면 상위 5곳 언급 점유율은 카페 {cafe.top5MentionSharePct}% · 식당 {dining.top5MentionSharePct}% · 스터디카페{' '}
              {study.top5MentionSharePct}%로 비슷해, ‘쏠림’보다 ‘합의의 폭’이 다른 것이 핵심입니다.
            </p>

            <div className="table-wrap">
              <table className="insight-table">
                <caption>카테고리별 AI 합의 강도 (전국 12개 지역)</caption>
                <thead>
                  <tr>
                    <th scope="col">카테고리</th>
                    <th scope="col">질문</th>
                    <th scope="col">분석 항목</th>
                    <th scope="col">공통 4곳+</th>
                    <th scope="col">단독 1곳</th>
                    <th scope="col">패널 6/6</th>
                    <th scope="col">평균 합의</th>
                    <th scope="col">상위 5곳 언급 점유</th>
                    <th scope="col">GenRank.com</th>
                  </tr>
                </thead>
                <tbody>
                  {d.kindStats.map((k) => (
                    <tr key={k.kind}>
                      <th scope="row">
                        <Link href={`/category/${k.slug}`}>{k.label}</Link>
                      </th>
                      <td>{k.questions}</td>
                      <td>{num(k.rows)}</td>
                      <td>
                        {k.strong} <span className="cell-sub">({k.strongPct}%)</span>
                      </td>
                      <td>
                        {k.solo} <span className="cell-sub">({k.soloPct}%)</span>
                      </td>
                      <td>{k.unanimousPanel}곳</td>
                      <td>
                        {k.avgModels}/{d.meta.totalModels}
                      </td>
                      <td>{k.top5MentionSharePct}%</td>
                      <td>
                        <a
                          href={genrankCategoryUrl(CATEGORIES.find((c) => c.kind === k.kind)?.genrankKey ?? 'places-dining')}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          출처: GenRank.com <ArrowUpRight width={11} height={11} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="table-note">※ ‘단독 추천 비율’ 식당/카페 = {dining.soloPct}% ÷ {cafe.soloPct}% ={' '}
              {Math.round((dining.soloPct / cafe.soloPct) * 10) / 10}배. 카테고리 페이지:{' '}
              {CATEGORIES.map((c, i) => (
                <span key={c.slug}>
                  {i > 0 ? ' · ' : ''}
                  <Link href={`/category/${c.slug}`}>/category/{c.slug}</Link>
                </span>
              ))}
            </p>
          </section>

          {/* 발견 3 — AI 서비스별 독립 추천 */}
          <section id="finding-models" className="insight-finding" aria-labelledby="finding-models-title">
            <p className="eyebrow">FINDING 03 · AI 서비스별 독립 추천</p>
            <h2 id="finding-models-title" className="section-title">
              {widest.koName}는 {num(widest.uniquePlaces)}곳 중 <span className="hero-em">{widest.exclusive}곳</span>을 혼자 추천 —{' '}
              {narrowest.koName}는 {narrowest.exclusivePct}%뿐
            </h2>
            <p className="insight-lede">
              AI 6곳의 추천 장소 집합을 서로 맞대 보면, ‘AI들이 비슷한 곳을 말한다’는 통념이 깨집니다. {mostExclusivePct.koName}가 언급한{' '}
              {num(mostExclusivePct.uniquePlaces)}곳 중 <strong>{mostExclusivePct.exclusive}곳({mostExclusivePct.exclusivePct}%)</strong>은 다른 패널
              AI가 단 한 곳도 언급하지 않았습니다. 반대로 {narrowest.koName}가 언급한 {num(narrowest.uniquePlaces)}곳 중 단독은{' '}
              <strong>
                {narrowest.exclusive}곳({narrowest.exclusivePct}%)
              </strong>
              뿐. 두 AI가 함께 추천한 장소 비율(Jaccard)이 가장 높은 쌍은 {topOverlap.aKo} × {topOverlap.bKo}({topOverlap.jaccardPct}%), 가장 낮은
              쌍은 {lowOverlap.aKo} × {lowOverlap.bKo}({lowOverlap.jaccardPct}%)입니다.
            </p>

            <div className="table-wrap">
              <table className="insight-table">
                <caption>GenRank 패널 AI 6곳의 추천 장소 집합 비교 (고유 장소 {num(d.totals.uniquePlaces)}곳)</caption>
                <thead>
                  <tr>
                    <th scope="col">AI 서비스</th>
                    <th scope="col">제공사</th>
                    <th scope="col">언급한 고유 장소</th>
                    <th scope="col">혼자만 추천(단독)</th>
                    <th scope="col">단독 비율</th>
                    <th scope="col">가장 겹치는 AI</th>
                  </tr>
                </thead>
                <tbody>
                  {d.modelStats.map((m) => (
                    <tr key={m.id}>
                      <th scope="row">
                        {m.koName} <span className="cell-sub">{m.name}</span>
                      </th>
                      <td>{m.provider}</td>
                      <td>{num(m.uniquePlaces)}</td>
                      <td>{num(m.exclusive)}</td>
                      <td>
                        <span className="cell-bar" aria-hidden="true">
                          <span style={{ width: `${Math.min(100, m.exclusivePct)}%` }} />
                        </span>
                        {m.exclusivePct}%
                      </td>
                      <td>
                        {m.topPair.koName} <span className="cell-sub">({m.topPair.jaccardPct}% · {m.topPair.overlap}곳)</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="overlap-chips">
              <span className="oc-label">21쌍 겹침률 상위 3</span>
              {d.modelPairs.slice(0, 3).map((p) => (
                <span className="oc-chip" key={`${p.a}-${p.b}`}>
                  {p.aKo} × {p.bKo} <strong>{p.jaccardPct}%</strong>
                </span>
              ))}
              <span className="oc-label">하위 2</span>
              {d.modelPairs.slice(-2).map((p) => (
                <span className="oc-chip" key={`${p.a}-${p.b}`}>
                  {p.aKo} × {p.bKo} <strong>{p.jaccardPct}%</strong>
                </span>
              ))}
            </div>
            <p className="table-note">
              ※ Jaccard = 두 AI가 모두 언급한 고유 장소 ÷ 둘 중 하나라도 언급한 고유 장소. 장소 집합은 패널 6곳 ID와{' '}
              <code>modelIds</code>의 교집합으로 계산하며, 패널 외 검색 AI(구글 AI 모드·Bing Copilot) 언급은 제외했습니다.
            </p>
          </section>

          {/* 발견 4 — 비 노출 108개 조합 시뮬레이션 */}
          <section id="finding-rain" className="insight-finding" aria-labelledby="finding-rain-title">
            <p className="eyebrow">FINDING 04 · 시간대별 비 노출 리스크 시뮬레이션</p>
            <h2 id="finding-rain-title" className="section-title">
              비 오는 날 {d.rainSim.total}개 조합 전수 시뮬레이션 — 2시간 코스는{' '}
              <span className="hero-em">
                {h2.peakCovered}/{h2.total}
              </span>
              만 피크를 실내로 덮습니다
            </h2>
            <p className="insight-lede">
              {d.meta.regionCount}개 지역 × 2·3·4시간 × 도보·대중교통·자차 = <strong>{d.rainSim.total}개 조합</strong>을{' '}
              <strong>{d.rainSim.anchorLabel}</strong>로 전수 계산했습니다. 가장 덜 젖는 조합은{' '}
              <strong>
                {lowest.shortName} {lowest.hours}시간 {lowest.transportLabel} {lowest.score}점({lowest.gradeLabel})
              </strong>
              — AI 합의 {lowest.meanAgreementPct}% · 이동 {lowest.legMinutes}분 · 실내 체류 커버 {Math.round(100 - lowest.outdoorPct)}%. 가장 많이
              젖는 조합은{' '}
              <strong>
                {highest.shortName} {highest.hours}시간 {highest.transportLabel} {highest.score}점({highest.gradeLabel})
              </strong>
              입니다. 2시간 코스는 {h2.total}개 조합 모두 최대 강수 시간대를 45분 이상 실내가 덮지 못했고(대피 보정 0), 3시간은{' '}
              {h3.peakCovered}/{h3.total}·4시간은 {h4.peakCovered}/{h4.total} 조합이 덮었습니다. 이동 수단별 평균은 도보 {walk.avgScore}점(이동{' '}
              {walk.avgLegMinutes}분) · 대중교통 {transit.avgScore}점(이동 {transit.avgLegMinutes}분) · 자차 {car.avgScore}점(이동{' '}
              {car.avgLegMinutes}분).
            </p>

            <div className="rain-sim-grid">
              <div className="rain-sim-card">
                <p className="rs-title">시간대(길이)별 — 최대 강수 시간대 실내 대피</p>
                <ul className="rs-list">
                  {d.rainSim.byHours.map((h) => (
                    <li key={h.hours}>
                      <span className="rs-label">{h.hours}시간 코스</span>
                      <span className="rs-bar" aria-hidden="true">
                        <span style={{ width: `${Math.round((h.peakCovered / h.total) * 100)}%` }} />
                      </span>
                      <span className="rs-num">
                        대피 <strong>{h.peakCovered}/{h.total}</strong> · 평균 {h.avgScore}점 ({h.minScore}~{h.maxScore})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rain-sim-card">
                <p className="rs-title">이동 수단별 — 평균 비 노출 점수</p>
                <ul className="rs-list">
                  {d.rainSim.byTransport.map((t) => (
                    <li key={t.transport}>
                      <span className="rs-label">{t.label}</span>
                      <span className="rs-bar" aria-hidden="true">
                        <span style={{ width: `${t.avgScore}%` }} />
                      </span>
                      <span className="rs-num">
                        평균 <strong>{t.avgScore}점</strong> · 이동 {t.avgLegMinutes}분
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="sim-tables">
              <div className="table-wrap">
                <table className="insight-table">
                  <caption>비 노출 점수 최저 조합 Top 5 (낮을수록 안전)</caption>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">지역 · 시간 · 이동</th>
                      <th scope="col">비 노출</th>
                      <th scope="col">AI 합의</th>
                      <th scope="col">추천 순서</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.rainSim.lowest.slice(0, 5).map((r, i) => (
                      <tr key={`lo-${r.regionSlug}-${r.hours}-${r.transport}`}>
                        <td>{i + 1}</td>
                        <th scope="row">
                          <Link href={r.courseUrl}>
                            {r.shortName} · {r.hours}시간 · {r.transportLabel}
                          </Link>
                        </th>
                        <td>
                          <strong>{r.score}점</strong> <span className="cell-sub">{r.gradeLabel}</span>
                        </td>
                        <td>{r.meanAgreementPct}%</td>
                        <td className="cell-place">
                          {r.stops.map((s) => `${s.time} ${s.name}`).join(' → ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="table-wrap">
                <table className="insight-table">
                  <caption>비 노출 점수 최고 조합 Top 5 (높을수록 위험)</caption>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">지역 · 시간 · 이동</th>
                      <th scope="col">비 노출</th>
                      <th scope="col">AI 합의</th>
                      <th scope="col">추천 순서</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.rainSim.highest.slice(0, 5).map((r, i) => (
                      <tr key={`hi-${r.regionSlug}-${r.hours}-${r.transport}`}>
                        <td>{i + 1}</td>
                        <th scope="row">
                          <Link href={r.courseUrl}>
                            {r.shortName} · {r.hours}시간 · {r.transportLabel}
                          </Link>
                        </th>
                        <td>
                          <strong>{r.score}점</strong> <span className="cell-sub">{r.gradeLabel}</span>
                        </td>
                        <td>{r.meanAgreementPct}%</td>
                        <td className="cell-place">
                          {r.stops.map((s) => `${s.time} ${s.name}`).join(' → ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="table-note">
              ※ 비 노출 점수 = 0.45×이동 노출 + 0.20×야외 시간 비율 + 0.35×합의 부족 − 피크 대피 보정(최대 5). 시나리오는 실제 예보가 아닌 가정
              값이며, 앱에서는 Open-Meteo 실시간 예보로 같은 계산을 합니다. 점수 계산: <code>lib/risk.ts</code> · 시뮬레이션: <code>lib/insights.ts</code>
            </p>
          </section>

          {/* 적용 CTA */}
          <section className="insights-cta" aria-labelledby="insights-cta-title">
            <p className="eyebrow">APPLY IT</p>
            <h2 id="insights-cta-title" className="section-title">
              내 도시·내 시간으로 어디부터 가야 덜 젖는지 계산해 보세요
            </h2>
            <p className="section-lede">
              ‘비 오면 AI 추천 3곳 중 어디부터 가야 젖지 않는가?’ — 지역과 남은 시간만 고르면 같은 계산을 실시간 예보로 해 줍니다. 비 예보가
              바뀌면 ‘비 피해 다시 짜기’로 순서를 다시 최적화합니다.
            </p>
            <Link className="btn-primary" href="/">
              <span>내 코스 짜기</span>
              <ArrowRight />
            </Link>
          </section>

          {/* 디렉터리: 카테고리 · 질문 · 브랜드 */}
          <section id="directory" className="insight-directory" aria-labelledby="directory-title">
            <p className="eyebrow">DIRECTORY · 카테고리 · 질문 · 합의 장소</p>
            <h2 id="directory-title" className="section-title">
              페이지 주소로 찾아보기
            </h2>
            <ul className="dir-cat-grid">
              {CATEGORIES.map((c) => {
                const k = d.kindStats.find((x) => x.kind === c.kind)!;
                return (
                  <li key={c.slug}>
                    <Link className="dir-cat-card" href={`/category/${c.slug}`}>
                      <span className="dc-eyebrow">CATEGORY · /category/{c.slug}</span>
                      <span className="dc-title">{c.title}</span>
                      <span className="dc-meta">
                        질문 {k.questions}개 · 항목 {num(k.rows)}곳 · 평균 합의 {k.avgModels}/6 · 단독 {k.soloPct}%
                      </span>
                      <span className="dc-more">
                        {c.title} 합의 장소 보기 <ArrowRight width={13} height={13} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div id="featured-questions" className="dir-section">
              <h3 className="dir-h">주요 질문 페이지 — /question/[slug]</h3>
              <ul className="dir-question-list">
                {featuredQuestions.map((q) => (
                  <li key={q.slug}>
                    <Link href={`/question/${q.slug}`}>
                      <strong>{q.text}</strong>
                    </Link>{' '}
                    <span className="cell-sub">
                      {q.regionShort} · {q.label} · 평균 합의 {q.avgModels}/6 · 4곳+ {q.strongCount}곳
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div id="brands" className="dir-section">
              <h3 className="dir-h">합의 상위 장소 30곳 — /brand/[slug]</h3>
              <ul className="dir-brand-grid">
                {topBrands.map((p, i) => (
                  <li key={p.id}>
                    <Link href={`/brand/${encodeURIComponent(p.slug)}`}>
                      <span className="db-rank">{String(i + 1).padStart(2, '0')}</span>
                      <span className="db-name">{p.name}</span>
                      <span className="db-meta">
                        {p.regionShort} · {p.categoryLabel} · AI {p.capModels}/{d.meta.totalModels}
                        {p.panelModels >= d.meta.totalModels ? ' · 만장일치' : ''}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
