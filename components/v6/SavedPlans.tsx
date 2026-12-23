'use client';

import Link from 'next/link';
import type { SavedCourse } from '@/lib/types';
import { ArrowRight, Close, Refresh } from '../icons';

interface Props {
  saved: SavedCourse[];
  onLoad: (item: SavedCourse) => void;
  onDelete: (id: string) => void;
  busy: string | null;
}

function replayHref(item: SavedCourse): string {
  const p = item.params;
  const usp = new URLSearchParams({
    region: p.region,
    hours: String(p.hours),
    transport: p.transport,
    mode: p.mode,
    seed: String(p.seed),
    replay: '1',
  });
  if (p.replan) usp.set('replan', '1');
  const pins = item.stops.map((s, i) => (s.id ? `${i}:${s.id}` : null)).filter(Boolean);
  if (pins.length) usp.set('pin', pins.join('|'));
  return `/?${usp.toString()}`;
}

function savedDate(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

export default function SavedPlans({ saved, onLoad, onDelete, busy }: Props) {
  return (
    <section className="v6-saved" id="saved" aria-labelledby="saved-title">
      <header className="v6-section-head">
        <p className="v6-eyebrow">
          <span className="v6-eyebrow-rule" aria-hidden="true" />
          SAVED · 이 브라우저에만 보관
        </p>
        <h2 id="saved-title" className="v6-section-title">
          저장한 비 오는 날 계획
        </h2>
        <p className="v6-section-lede">
          저장한 계획에는 <strong>저장 당시 합의(4주 AI 수)와 이번 회차 변동</strong>이 함께 남습니다. <strong>지금 다시 계산</strong>을 누르면 같은 조건으로 오늘
          예보·합의 기준으로 순서를 다시 짜고 저장 당시와 차이를 보여 줍니다.
        </p>
      </header>

      {saved.length === 0 ? (
        <p className="v6-saved-empty">
          아직 저장한 코스가 없어요. 위 결과의 <strong>이 코스 저장</strong>을 누르면 여기에 쌓이고, 다시 열 때 합의 변동 배지와 비 노출 점수 차이를 비교할 수
          있어요.
        </p>
      ) : (
        <ul className="v6-saved-list">
          {saved.map((item) => (
            <li key={item.id} className="v6-card v6-saved-item">
              <div className="v6-saved-info">
                <p className="v6-saved-meta">
                  {savedDate(item.savedAt)} 저장
                  <span className="v6-dot">·</span>
                  {item.params.mode === 'rain' ? '비 시나리오' : '실제 예보'}
                  <span className="v6-dot">·</span>
                  {item.params.hours}시간
                  <span className="v6-dot">·</span>
                  {item.params.regionName}
                  {item.editionLabel && (
                    <>
                      <span className="v6-dot">·</span>
                      {item.editionLabel} 기준
                    </>
                  )}
                  {typeof item.riskScore === 'number' && (
                    <>
                      <span className="v6-dot">·</span>
                      비 노출 <strong>{item.riskScore}/100</strong>
                      {item.riskGradeLabel ? ` (${item.riskGradeLabel})` : ''}
                    </>
                  )}
                </p>
                <p className="v6-saved-title">{item.title}</p>
                <ul className="v6-saved-stops">
                  {item.stops.map((s, i) => {
                    const delta = s.capModels != null && s.recentModels != null ? s.recentModels - s.capModels : null;
                    const isNew = s.capModels != null && s.capModels <= 1 && (s.recentModels ?? 0) >= 3;
                    return (
                      <li key={`${item.id}-${i}`}>
                        <span className="v6-saved-stop-time">{s.time}</span>
                        <span className="v6-saved-stop-name">{s.name}</span>
                        {s.capModels != null && (
                          <span className="v6-saved-stop-cons">AI {s.capModels}/6</span>
                        )}
                        {delta != null && (
                          <span className={`v6-wb ${isNew ? 'v6-wb-new' : delta > 0 ? 'v6-wb-up' : delta < 0 ? 'v6-wb-down' : 'v6-wb-flat'}`}>
                            {isNew ? '신규' : delta > 0 ? `이번 주 ▲ ${delta}` : delta < 0 ? `이번 주 ▼ ${-delta}` : '변동 없음'}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="v6-saved-actions">
                <button type="button" className="v6-btn v6-btn-solid" onClick={() => onLoad(item)} disabled={busy !== null}>
                  <Refresh width={14} height={14} />
                  <span>{busy === 'load' ? '다시 계산 중…' : '지금 다시 계산'}</span>
                </button>
                <Link className="v6-btn v6-btn-outline" href={replayHref(item)}>
                  <span>리플레이로 비교</span>
                  <ArrowRight width={14} height={14} />
                </Link>
                <button type="button" className="v6-icon-btn" aria-label="저장한 코스 삭제" onClick={() => onDelete(item.id)}>
                  <Close width={15} height={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
