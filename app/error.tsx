'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/icons';

/** 3-state UI (3/3) — 라우트 오류 경계 (app/error.tsx) */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[route error]', error.digest ?? error.message);
  }, [error]);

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
        <div className="state-card state-error" role="alert">
          <p className="eyebrow">ERROR · API 오류</p>
          <p className="state-title">화면을 불러오지 못했어요</p>
          <p className="state-sub">
            외부 API 응답이 지연되거나 일시적인 오류가 생겼어요. ‘다시 시도’를 누르면 저장된 스냅샷(GenRank.com API v2 · 2026-12-20 회차)으로 다시
            계산합니다. 문제가 계속되면 홈에서 다른 조건으로 코스를 짜 보세요.
          </p>
          <div className="state-actions">
            <button type="button" className="btn-dark" onClick={() => reset()}>
              다시 시도
            </button>
            <Link className="btn-outline" href="/">
              홈으로
            </Link>
            <Link className="link-action" href="/insights">
              우천 실측표 보기 →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
