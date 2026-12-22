import Link from 'next/link';
import { getSnapshot } from '@/lib/snapshot';
import { CATEGORIES, GENRANK_WEB } from '@/lib/insights';
import { ArrowUpRight, LogoMark } from './icons';

type Active = 'insights' | 'regions' | 'category' | 'question' | 'brand' | 'home';

/** 디렉터리 페이지(/insights · /category · /question · /brand) 공용 헤더 + SEO 내부 링크 바 */
export function SiteHeader({ active }: { active?: Active }) {
  return (
    <>
      <header className="masthead">
        <div className="masthead-inner">
          <Link className="brand" href="/" aria-label="우천 코스 홈">
            <LogoMark />
            <span className="brand-name">우천 코스</span>
            <span className="brand-en">RAINY COURSE</span>
          </Link>
          <nav className="masthead-right" aria-label="주요 메뉴">
            <span className="masthead-meta">AI 6곳 합의 × 비 노출 시뮬레이션</span>
            <Link className={`masthead-link${active === 'insights' ? ' is-active' : ''}`} href="/insights">
              우천 실측표
            </Link>
            <Link className={`masthead-link${active === 'regions' ? ' is-active' : ''}`} href="/regions">
              지역별 코스
            </Link>
            <Link className="masthead-link" href="/">
              코스 짜기
            </Link>
          </nav>
        </div>
      </header>
      <nav className="directory-nav" aria-label="디렉터리">
        <div className="directory-nav-inner">
          <Link className={`dn-chip${active === 'insights' ? ' is-current' : ''}`} href="/insights">
            우천 실측표
          </Link>
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              className={`dn-chip${active === 'category' ? '' : ''}`}
              href={`/category/${c.slug}`}
            >
              {c.shortLabel}
            </Link>
          ))}
          <Link className="dn-chip" href="/regions">
            지역 12곳
          </Link>
          <Link className="dn-chip" href="/#featured-questions">
            질문별 페이지
          </Link>
          <Link className="dn-chip" href="/#brands">
            합의 장소 30곳
          </Link>
        </div>
      </nav>
    </>
  );
}

export function SiteFooter() {
  const meta = getSnapshot().meta;
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <p className="footer-brand">
            <LogoMark width={22} height={22} /> 우천 코스
          </p>
          <p>
            AI 6곳 합의 검증 × 시간대별 비 노출 리스크 최소화 시뮬레이션 × 비 피해 다시 짜기(강수 시간대가 바뀌면 순서 즉시 다시 계산). GenRank 개발·영상
            공모전 2027 개발 트랙 출품작이며 GenRank.com과 별개로 제작했습니다.
          </p>
          <p className="footer-links">
            <Link href="/">코스 짜기</Link>
            <span className="meta-dot">·</span>
            <Link href="/insights">우천 실측표</Link>
            <span className="meta-dot">·</span>
            <Link href="/regions">지역별 코스 12곳</Link>
            <span className="meta-dot">·</span>
            <a href="/sitemap.xml">sitemap.xml</a>
          </p>
        </div>
        <div>
          <p className="footer-h">데이터 출처</p>
          <p>
            장소·추천 근거:{' '}
            <a href={GENRANK_WEB} target="_blank" rel="noopener noreferrer">
              출처: GenRank.com <ArrowUpRight width={11} height={11} />
            </a>{' '}
            API v2{meta.editionLabel ? ` (${meta.editionLabel})` : ''} — AI {meta.panel.totalModels}곳의 지역 질문 답변 집계 · 매주 월요일 새 회차
            업데이트
            <br />
            날씨:{' '}
            <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">
              Open-Meteo
            </a>{' '}
            — 시간별 강수확률·기온
            <br />
            스냅샷: {meta.regionCount}개 지역 · {meta.questionCount}개 질문 · {meta.placeCount}곳 · 기준 {meta.editionWeekStart ?? '—'} · 방법론 v
            {meta.methodologyVersion ?? '—'}
          </p>
        </div>
      </div>
      {meta.disclaimer && <p className="footer-note">{meta.disclaimer}</p>}
      <p className="footer-copy">© 2026 우천 코스 · 비상업 공모 출품작</p>
    </footer>
  );
}
