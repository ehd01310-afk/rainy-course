'use client';

import Link from 'next/link';
import { Refresh } from '../icons';

export function V6LoadingState() {
  return (
    <div className="v6-card v6-state v6-state-loading" role="status" aria-live="polite">
      <p className="v6-card-eyebrow">LOADING · 계산 중</p>
      <p className="v6-state-title">AI 6곳 합의와 시간별 예보를 다시 읽고 있어요…</p>
      <p className="v6-state-sub">GenRank.com 최근 4주 합의와 Open-Meteo 강수확률로 실내 3곳의 순서를 계산합니다.</p>
      <div className="v6-skeleton" aria-hidden="true">
        <span className="v6-sk v6-sk-title" />
        <span className="v6-sk v6-sk-line" />
        <span className="v6-sk v6-sk-line short" />
        <div className="v6-sk-row">
          <span className="v6-sk v6-sk-block" />
          <span className="v6-sk v6-sk-block" />
          <span className="v6-sk v6-sk-block" />
        </div>
      </div>
    </div>
  );
}

export function V6EmptyState({
  busy,
  onRecover,
  onReset,
}: {
  busy: string | null;
  onRecover: (hours: 2 | 3 | 4) => void;
  onReset: () => void;
}) {
  return (
    <div className="v6-card v6-state v6-state-empty" role="status">
      <p className="v6-card-eyebrow">NO PLACES · 빈 결과</p>
      <p className="v6-state-title">이 조건에 맞는 실내 장소가 부족해요</p>
      <p className="v6-state-sub">
        지역이나 남는 시간을 바꿔 다시 찾아 보세요. 지금 스냅샷에는 12개 지역의 카페·식당·스터디카페가 들어 있어요.
      </p>
      <div className="v6-state-actions">
        <button type="button" className="v6-btn v6-btn-solid" onClick={() => onRecover(3)} disabled={busy !== null}>
          {busy === 'recover' ? '다시 찾는 중…' : '이 지역 3시간으로 다시 찾기'}
        </button>
        <button type="button" className="v6-btn v6-btn-outline" onClick={() => onRecover(4)} disabled={busy !== null}>
          4시간으로 넓혀 찾기
        </button>
        <button type="button" className="v6-btn v6-btn-ghost" onClick={onReset} disabled={busy !== null}>
          <Refresh width={14} height={14} /> 기본 조건(울산·3시간)으로 초기화
        </button>
        <Link className="v6-text-btn" href="/regions">
          지역별 페이지 보기 →
        </Link>
      </div>
    </div>
  );
}

export function V6ErrorState({
  message,
  busy,
  onRetry,
}: {
  message: string;
  busy: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="v6-card v6-state v6-state-error" role="alert">
      <p className="v6-card-eyebrow">CONNECTION ERROR · API 오류</p>
      <p className="v6-state-title">코스를 불러오지 못했어요</p>
      <p className="v6-state-sub">{message}</p>
      <p className="v6-state-sub">
        응답이 지연되거나 호출 한도를 넘었을 때는 <strong>저장된 GenRank.com 스냅샷(2026-12-20 회차)</strong>으로 다시 시도할 수 있어요. 날씨는 Open-Meteo 응답이
        없으면 ‘비 오는 날 시나리오’로 대신 계산합니다.
      </p>
      <div className="v6-state-actions">
        <button type="button" className="v6-btn v6-btn-solid" onClick={onRetry} disabled={busy !== null}>
          <Refresh width={15} height={15} />
          <span>{busy ? '다시 시도 중…' : '다시 시도 (스냅샷 대체)'}</span>
        </button>
        <Link className="v6-text-btn" href="/insights">
          우천 실측표 보기 →
        </Link>
      </div>
    </div>
  );
}

export function V6FallbackBanner({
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
    <div className="v6-alert" role="alert">
      <span>
        외부 API 응답이 지연되어 저장된 GenRank.com 스냅샷({editionLabel ?? '2026-12-20 회차'})으로 대신 보여 드려요. 지금 보고 있는 코스는 유지됩니다.
        {message ? ` (${message})` : ''}
      </span>
      <button type="button" className="v6-text-btn" onClick={onRetry} disabled={busy !== null}>
        다시 시도
      </button>
    </div>
  );
}
