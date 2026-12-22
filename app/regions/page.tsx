import type { Metadata } from 'next';
import Link from 'next/link';
import { getRegionSummaries, computeNationalConsensus } from '@/lib/consensus';
import { getSnapshot } from '@/lib/snapshot';
import { ArrowRight, ArrowUpRight, LogoMark } from '@/components/icons';

const BASE_URL = 'https://rainy-course.vercel.app';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: '지역별 비 오는 날 실내 3곳 코스 — 12개 지역 | 우천 코스',
  description:
    '울산·부산 서면·부산 해운대·창원·진주·김해·서울 강남·서울 종로·대구·대전·인천 송도·제주. 12개 지역마다 AI 6곳 중 4곳 이상이 함께 추천한 비 오는 날 실내 3곳 코스와 AI 합의 격차 분석을 지역별 주소로 정리했습니다.',
  keywords: ['지역별 우천 코스', '비 오는 날 실내 코스', '울산 비 오는 날', '부산 비 오는 날', '진주 실내 데이트', 'GenRank'],
  alternates: { canonical: `${BASE_URL}/regions` },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '우천 코스',
    title: '지역별 비 오는 날 실내 3곳 코스 — 12개 지역 | 우천 코스',
    description: '12개 지역의 AI 6곳 합의 장소 기반 비 오는 날 실내 3곳 코스와 합의 격차 분석.',
    url: `${BASE_URL}/regions`,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: '우천 코스 — 비 오는 날, 세 곳이면 충분합니다' }],
  },
};

function pctWidth(v: number): string {
  return `${Math.max(0, Math.min(100, v))}%`;
}

export default function RegionsPage() {
  const meta = getSnapshot().meta;
  const summaries = getRegionSummaries();
  const national = computeNationalConsensus();
  const nextUpdate = meta.editionWeekStart
    ? (() => {
        const [y, m, d] = meta.editionWeekStart.split('-').map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d + 7));
        return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
      })()
    : null;

  return (
    <div className="app regions-app">
      <header className="masthead">
        <div className="masthead-inner">
          <Link className="brand" href="/" aria-label="우천 코스 홈">
            <LogoMark />
            <span className="brand-name">우천 코스</span>
            <span className="brand-en">RAINY COURSE</span>
          </Link>
          <div className="masthead-right">
            <span className="masthead-meta">AI 6곳 합의 × 비 노출 시뮬레이션</span>
            <Link className="masthead-link" href="/insights">
              우천 실측표
            </Link>
            <Link className="masthead-link" href="/">
              코스 짜기
            </Link>
          </div>
        </div>
      </header>

      <section className="hero regions-hero">
        <p className="eyebrow">ALL REGIONS · 지역별 비 오는 날 코스</p>
        <h1 className="hero-title">
          지역마다 다르게,
          <br />
          <span className="hero-em">12곳</span>의 비 오는 날.
        </h1>
        <p className="hero-lede">
          <strong>이럴 때 씁니다 —</strong> 토요일 오후 2시, 갑자기 비가 온다는 예보를 본 20~30대 직장인·커플이 지금 있는 동네(울산·진주·부산·창원·김해·서울·대구·대전·인천·제주)에서 앞으로 3시간 동안 광고 없는 실내 세 곳을 급히 찾을 때. 지역 하나만 고르면 그 지역의 기본
          코스·비 노출 점수·AI 합의 격차 분석이 한 페이지로 열립니다.
        </p>
        <dl className="region-meta">
          <div>
            <dt>현재 회차</dt>
            <dd>{meta.editionLabel ?? '—'}</dd>
          </div>
          <div>
            <dt>새 회차 업데이트</dt>
            <dd>매주 월요일 아침 (지수는 일요일 00:00 KST 갱신)</dd>
          </div>
          <div>
            <dt>다음 갱신 예정</dt>
            <dd>{nextUpdate ?? '—'}</dd>
          </div>
          <div>
            <dt>데이터</dt>
            <dd>
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                출처: GenRank.com
              </a>{' '}
              · 최근 {meta.dataWindow.weeks}주 ({meta.dataWindow.from}~{meta.dataWindow.to})
            </dd>
          </div>
        </dl>
      </section>

      <main className="regions-main">
        <section aria-labelledby="regions-national-title">
          <p className="eyebrow">AI CONSENSUS GAP · 12개 지역 전체</p>
          <h2 id="regions-national-title" className="section-title">
            12개 지역 {national.all.total}곳, AI 6곳 합의는 얼마나 갈릴까
          </h2>
          <p className="consensus-lede">
            GenRank.com {national.editionLabel} · 최근 {national.dataWindow.weeks}주 스냅샷의 질문 {national.questionCount}개에서 각 질문 상위 24곳(총{' '}
            {national.all.total}곳)을 AI {national.totalModels}곳 중 몇 곳이 함께 언급했는지로 나눴습니다. 4곳 이상 = <strong>공통 추천</strong>,
            1곳만 = <strong>단독 추천</strong>.
          </p>

          <div className="consensus-stats consensus-stats-national">
            <div className="cstat cstat-strong">
              <p className="cstat-label">
                공통 추천 <span>AI {national.strongThreshold}~{national.totalModels}곳</span>
              </p>
              <p className="cstat-value">
                {national.all.strong}
                <small>곳</small>
              </p>
              <p className="cstat-sub">전체의 {national.all.strongPct}%</p>
            </div>
            <div className="cstat">
              <p className="cstat-label">부분 합의</p>
              <p className="cstat-value">
                {national.all.partial}
                <small>곳</small>
              </p>
              <p className="cstat-sub">전체의 {national.all.partialPct}%</p>
            </div>
            <div className="cstat">
              <p className="cstat-label">단독 추천</p>
              <p className="cstat-value">
                {national.all.solo}
                <small>곳</small>
              </p>
              <p className="cstat-sub">전체의 {national.all.soloPct}%</p>
            </div>
            <div className="cstat">
              <p className="cstat-label">평균 합의 AI 수</p>
              <p className="cstat-value">
                {national.all.avgModels}
                <small>/{national.totalModels}곳</small>
              </p>
              <p className="cstat-sub">합의도 {national.all.agreementPct}%</p>
            </div>
          </div>

          <div className="consensus-stack" role="img" aria-label={`전국 공통 추천 ${national.all.strongPct}%, 부분 합의 ${national.all.partialPct}%, 단독 추천 ${national.all.soloPct}%`}>
            <span className="cs-strong" style={{ width: pctWidth(national.all.strongPct) }} />
            <span className="cs-partial" style={{ width: pctWidth(national.all.partialPct) }} />
            <span className="cs-solo" style={{ width: pctWidth(national.all.soloPct) }} />
          </div>
          <p className="consensus-gap">
            <strong>전국 격차:</strong> {national.strongest.label}가 평균 <strong>{national.strongest.avgModels}곳</strong>으로 가장 강하고,{' '}
            {national.weakest.label}는 평균 <strong>{national.weakest.avgModels}곳</strong>(단독 추천 {national.weakest.soloPct}%)으로 가장 갈립니다 —
            카테고리 간 평균 합의 격차 <strong>{national.gapPp}곳</strong>. 이번 회차 새로 주목받은 장소(이번 회차 3곳 이상 · 4주 합의 3곳 이하)는 전국{' '}
            <strong>{national.risingTotal}곳</strong>입니다.
          </p>

          <div className="consensus-table-wrap">
            <table className="consensus-table">
              <caption className="sr-only">카테고리별 AI 합의 강도 (12개 지역 전체)</caption>
              <thead>
                <tr>
                  <th scope="col">카테고리</th>
                  <th scope="col" className="col-q">질문</th>
                  <th scope="col">분석 장소</th>
                  <th scope="col">{national.strongThreshold}곳+ 합의</th>
                  <th scope="col">단독 1곳</th>
                  <th scope="col">평균 합의 AI</th>
                </tr>
              </thead>
              <tbody>
                {national.categories.map((row) => (
                  <tr key={row.kind}>
                    <th scope="row">{row.label}</th>
                    <td className="col-q">{row.questions}</td>
                    <td>{row.total}</td>
                    <td>
                      {row.strong}곳 <span className="cell-sub">({row.strongPct}%)</span>
                    </td>
                    <td>
                      {row.solo}곳 <span className="cell-sub">({row.soloPct}%)</span>
                    </td>
                    <td>
                      <span className="cell-bar" aria-hidden="true">
                        <span style={{ width: pctWidth((row.avgModels / national.totalModels) * 100) }} />
                      </span>
                      {row.avgModels}/{national.totalModels}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="regions-list-title" className="regions-list-section">
          <p className="eyebrow">REGION PAGES · 12개 지역 바로가기</p>
          <h2 id="regions-list-title" className="section-title">
            지역을 고르면 그 지역의 코스·합의 분석이 열립니다
          </h2>
          <ul className="region-grid region-grid-hub">
            {summaries.map((s) => (
              <li key={s.slug}>
                <div className="region-card">
                  <Link className="rg-card-link" href={`/region/${s.slug}`}>
                    <span className="rg-name">{s.shortName}</span>
                    <span className="rg-full">{s.name}</span>
                    <span className="rg-meta">
                      4곳+ 합의 {s.strong}곳({s.strongPct}%) · 단독 {s.soloPct}% · 평균 {s.avgModels}/{national.totalModels}곳
                    </span>
                    <span className="rg-more">
                      {s.shortName} 비 오는 날 코스 <ArrowRight width={13} height={13} />
                    </span>
                  </Link>
                  {s.topPlace && (
                    <p className="rg-top">
                      대표 합의 장소:{' '}
                      <a href={s.topPlace.questionUrl} target="_blank" rel="noopener noreferrer">
                        <strong>{s.topPlace.name}</strong> ({s.topPlace.categoryLabel}) · 출처: GenRank.com{' '}
                        <ArrowUpRight width={11} height={11} />
                      </a>{' '}
                      · AI {s.topPlace.capModels}곳
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="regions-cta" aria-labelledby="regions-cta-title">
          <p className="eyebrow">PLAN YOUR OWN</p>
          <h2 id="regions-cta-title" className="section-title">
            지역과 남은 시간을 직접 골라 코스 짜기
          </h2>
          <p className="section-lede">2·3·4시간, 도보·대중교통·자차, 비 오는 날 시나리오·실제 예보를 고르면 강수 시간대에 맞춘 실내 3곳 코스를 바로 짜 줍니다.</p>
          <Link className="btn-primary regions-cta-btn" href="/">
            <span>우천 코스 짜기</span>
            <ArrowRight />
          </Link>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-grid">
          <div>
            <p className="footer-brand">
              <LogoMark width={22} height={22} /> 우천 코스
            </p>
            <p>
              AI 여러 곳이 함께 추천한 실내 장소로 비 오는 날의 짧은 코스를 짜는 웹앱. GenRank 개발·영상 공모전 2027 개발 트랙 출품작이며
              GenRank.com과 별개로 제작했습니다.
            </p>
            <p className="footer-links">
              <Link href="/">코스 짜기</Link>
              <span className="meta-dot">·</span>
              <Link href="/insights">빗길 AI 실측표 4장</Link>
              <span className="meta-dot">·</span>
              <Link href="/category/cafe">카페</Link>
              <span className="meta-dot">·</span>
              <Link href="/category/dining">식당</Link>
              <span className="meta-dot">·</span>
              <Link href="/category/study">스터디카페</Link>
              <span className="meta-dot">·</span>
              <a href="/sitemap.xml">sitemap.xml</a>
            </p>
          </div>
          <div>
            <p className="footer-h">데이터 출처</p>
            <p>
              장소·추천 근거:{' '}
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                출처: GenRank.com
              </a>{' '}
              API v2 ({meta.editionLabel}) · 날씨: Open-Meteo · 스냅샷 {meta.regionCount}개 지역 · {meta.questionCount}개 질문 · {meta.placeCount}곳 ·
              방법론 v{meta.methodologyVersion ?? '—'}
            </p>
          </div>
        </div>
        {meta.disclaimer && <p className="footer-note">{meta.disclaimer}</p>}
        <p className="footer-copy">© 2026 우천 코스 · 비상업 공모 출품작</p>
      </footer>
    </div>
  );
}
