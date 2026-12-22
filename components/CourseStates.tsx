'use client';

import Link from 'next/link';

/**
 * 3-state UI 컴포넌트 — 코스 생성·필터 요청의 실제 상태 화면
 *  1) CourseLoadingState   — 요청이 1.2초(SLOW_MS) 이상 걸릴 때: 안내 + 펄스 스켈레톤
 *  2) CourseEmptyState     — NO_DATA(장소 0곳): 원클릭 복구(3시간·4시간 다시 찾기)
 *  3) CourseErrorState     — 네트워크·5xx 오류: 다시 시도
 *  4) CourseFallbackBanner — 기존 코스가 있을 때 API 오류: 스냅샷 대체 배너 + 다시 시도
 */

export function CourseLoadingState() {
  return (
    <div className="state-card state-loading" role="status" aria-live="polite">
      <p className="eyebrow">LOADING · 계산 중</p>
      <p className="state-title">AI 합의 데이터와 예보를 확인하고 있어요…</p>
      <p className="state-sub">
        GenRank.com 최근 4주 합의와 Open-Meteo 강수확률을 다시 읽어 실내 3곳의 순서를 계산하고 있습니다. 잠시만 기다려 주세요.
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
  );
}

export function CourseEmptyState({
  busy,
  onRecover,
}: {
  busy: string | null;
  onRecover: (hours: 2 | 3 | 4) => void;
}) {
  return (
    <div className="state-card state-empty" role="status">
      <p className="eyebrow">NO PLACES · 빈 결과</p>
      <p className="state-title">이 조건에 맞는 실내 장소가 부족해요</p>
      <p className="state-sub">
        지역이나 시간을 넓혀 다시 찾아 보세요. 현재 스냅샷에는 12개 지역의 카페·식당·스터디카페가 들어 있어요.
      </p>
      <div className="state-actions">
        <button type="button" className="btn-dark" onClick={() => onRecover(3)} disabled={busy !== null}>
          {busy === 'recover' ? '다시 찾는 중…' : '이 지역 3시간으로 다시 찾기'}
        </button>
        <button type="button" className="btn-outline" onClick={() => onRecover(4)} disabled={busy !== null}>
          4시간으로 넓혀 찾기
        </button>
        <Link className="link-action" href="/regions">
          지역별 페이지 보기 →
        </Link>
      </div>
    </div>
  );
}

export function CourseErrorState({
  message,
  busy,
  onRetry,
}: {
  message: string;
  busy: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="state-card state-error" role="alert">
      <p className="eyebrow">CONNECTION ERROR · API 오류</p>
      <p className="state-title">코스를 불러오지 못했어요</p>
      <p className="state-sub">{message}</p>
      <p className="state-sub">
        외부 API 응답이 지연될 때는 저장된 스냅샷(2026-12-20 회차)으로 다시 시도해 볼 수 있어요.
      </p>
      <div className="state-actions">
        <button type="button" className="btn-dark" onClick={onRetry} disabled={busy !== null}>
          다시 시도
        </button>
        <Link className="link-action" href="/insights">
          데이터 인사이트 보기 →
        </Link>
      </div>
    </div>
  );
}

export function CourseFallbackBanner({
  editionLabel,
  message,
  busy,
  onRetry,
}: {
  editionLabel: string | null;
  message: string;
  busy: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="alert alert-fallback" role="alert">
      <span>
        외부 API 응답이 지연되어 저장된 스냅샷({editionLabel ?? '2026-12-20 회차'})으로 대신 보여 드려요.
        {message ? ` (${message})` : ''}
      </span>
      <button type="button" className="link-action" onClick={onRetry} disabled={busy !== null}>
        다시 시도
      </button>
    </div>
  );
}
