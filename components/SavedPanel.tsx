'use client';

import type { SavedCourse } from '@/lib/types';
import { ArrowRight, Close } from './icons';

interface Props {
  saved: SavedCourse[];
  onLoad: (item: SavedCourse) => void;
  onDelete: (id: string) => void;
}

export default function SavedPanel({ saved, onLoad, onDelete }: Props) {
  return (
    <section id="saved" className="saved-section" aria-labelledby="saved-title">
      <div className="section-head">
        <p className="eyebrow">SAVED</p>
        <h2 id="saved-title" className="section-title">
          저장한 코스
        </h2>
        <p className="section-lede">이 브라우저에만 보관돼요. 불러오면 지금 시각과 날씨 기준으로 다시 짜고, 저장 당시의 비 노출 점수와 비교해 보여 드립니다.</p>
      </div>

      {saved.length === 0 ? (
        <p className="saved-empty">아직 저장한 코스가 없어요. 코스 결과 아래 ‘저장’을 누르면 여기에 쌓입니다.</p>
      ) : (
        <ul className="saved-list">
          {saved.map((item) => (
            <li key={item.id} className="saved-item">
              <div className="saved-info">
                <p className="saved-meta">
                  {item.params.mode === 'rain' ? '시뮬레이션' : '실제 예보'} <span className="meta-dot">·</span>{' '}
                  {item.params.hours}시간 <span className="meta-dot">·</span> {new Date(item.savedAt).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })} 저장
                  {typeof item.riskScore === 'number' && (
                    <>
                      {' '}
                      <span className="meta-dot">·</span> 비 노출 <strong>{item.riskScore}/100</strong>
                      {item.riskGradeLabel ? ` (${item.riskGradeLabel})` : ''}
                    </>
                  )}
                </p>
                <p className="saved-title">{item.title}</p>
                <p className="saved-route">
                  {item.stops.map((s) => `${s.time} ${s.name}`).join(' → ')}
                </p>
              </div>
              <div className="saved-actions">
                <button type="button" className="btn-outline small" onClick={() => onLoad(item)}>
                  <span>불러오기</span>
                  <ArrowRight width={14} height={14} />
                </button>
                <button type="button" className="icon-btn" aria-label="저장한 코스 삭제" onClick={() => onDelete(item.id)}>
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
