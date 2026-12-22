import Link from 'next/link';
import { LogoMark } from '@/components/icons';

/** 3-state UI (1/3) — 라우트 전환·서버 응답 지연 시 로딩 스켈레톤 (app/loading.tsx) */
export default function Loading() {
  return (
    <div className="app route-state-app">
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
          </div>
        </div>
      </header>

      <main className="route-state-main">
        <div className="state-card state-loading" role="status" aria-live="polite">
          <p className="eyebrow">LOADING · 불러오는 중</p>
          <p className="state-title">AI 합의 데이터와 예보를 확인하고 있어요…</p>
          <p className="state-sub">
            GenRank.com 최근 4주 합의와 Open-Meteo 강수확률을 읽어 비 노출 리스크가 가장 낮은 순서를 계산하고 있습니다. 잠시만 기다려 주세요.
          </p>
          <div className="skeleton" aria-hidden="true">
            <span className="sk sk-title" />
            <span className="sk sk-line" />
            <span className="sk sk-line short" />
            <div className="sk-row">
              <span className="sk sk-block" />
              <span className="sk sk-block" />
              <span className="sk sk-block" />
            </div>
            <span className="sk sk-line" />
            <span className="sk sk-line short" />
          </div>
        </div>
      </main>
    </div>
  );
}
