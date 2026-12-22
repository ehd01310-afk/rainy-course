'use client';

import { useEffect, useState } from 'react';
import type { CoursePayload, CourseLeg, CourseStop, NationalConsensus } from '@/lib/types';
import {
  ArrowDown,
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  CloudRain,
  Copy,
  MapPin,
  Refresh,
  Shuffle,
  TextLines,
} from './icons';
import RiskCard from './RiskCard';
import ConsensusPanel from './ConsensusPanel';
import WeeklyNote from './WeeklyNote';

export type CopiedKind = 'link' | 'text' | 'report';

interface Props {
  course: CoursePayload;
  /** 전국 실측 헤드라인 — 합의 격차 섹션 첫 줄에 함께 노출 (홈에서만 전달) */
  national?: NationalConsensus;
  busy: string | null;
  notice: string | null;
  copied: CopiedKind | null;
  savedActive: boolean;
  onReplan: () => void;
  onVariant: () => void;
  onSwap: (stopIdx: number) => void;
  onPickAlt: (stopIdx: number, altId: string) => void;
  onCopyLink: () => void;
  onCopyText: () => void;
  onCopyReport: () => void;
  onToggleSave: () => void;
  onLiveMode: () => void;
  onRainMode: () => void;
  /** ?watch=1 로 열린 링크 — 4주 회차 변경 알림 UI 강조 */
  watchMode?: boolean;
}

function dateLabelKst(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  const dow = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${dow}요일`;
}

export default function ResultPanel({
  course,
  national,
  busy,
  notice,
  copied,
  savedActive,
  onReplan,
  onVariant,
  onSwap,
  onPickAlt,
  onCopyLink,
  onCopyText,
  onCopyReport,
  onToggleSave,
  onLiveMode,
  onRainMode,
  watchMode = false,
}: Props) {
  const [expandedAlt, setExpandedAlt] = useState<number | null>(null);
  const isBusy = busy !== null;
  const w = course.weather;
  const c = course.course;
  const totalModels = course.meta.totalModels;

  useEffect(() => {
    setExpandedAlt(null);
  }, [course.generatedAt]);

  return (
    <article className="result" aria-busy={isBusy}>
      <header className="result-head">
        <div>
          <p className="eyebrow">
            오늘의 코스 <span className="eyebrow-dot">·</span> {dateLabelKst(course.generatedAt)}
          </p>
          <h2 className="result-title">{c.headline}</h2>
          <p className="result-sub">
            {c.startLabel} 출발 → {c.endLabel} 종료 <span className="meta-dot">·</span> {c.stopCount}곳{' '}
            <span className="meta-dot">·</span> {c.transportLabel} 이동 여유 {c.bufferMinutes}분 포함{' '}
            <span className="meta-dot">·</span> {course.params.regionName}
            <span className="meta-dot">·</span> <strong>{`비 노출 ${course.risk.score}/100`}</strong>
          </p>
        </div>
        <div className="result-tags">
          {w.simulated ? (
            <span className="tag tag-sim" title="실제 예보가 아닌 가정 시나리오입니다">
              시뮬레이션
            </span>
          ) : (
            <span className="tag tag-live">실시간 예보</span>
          )}
          <span className="tag">{course.params.hours}시간</span>
          <span className={`tag risk-tag risk-tag-${course.risk.grade}`}>
            {`비 노출 ${course.risk.score} · ${course.risk.gradeLabel}`}
          </span>
        </div>
      </header>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      <section className="weather-strip" aria-label="코스 시간대 날씨">
        <div className="weather-copy">
          <p className="weather-kicker">{w.simulated ? '비 오는 날 시나리오 · 실제 예보 아님' : w.label}</p>
          <p className="weather-summary">{w.window.summary}</p>
          {w.window.peakStartLabel && w.window.peakPop >= 30 && (
            <p className="weather-peak">
              가장 비가 많이 올 때{' '}
              <strong>
                {w.window.peakStartLabel}–{w.window.peakEndLabel}
              </strong>{' '}
              · <strong>{w.window.peakPop}%</strong>
              {w.window.peakText ? ` · ${w.window.peakText}` : ''}
            </p>
          )}
          {w.note && <p className="weather-note">{w.note}</p>}

          {w.mode === 'live' && w.window.maxPop < 40 && (
            <div className="dry-hint">
              <p>지금 실제 예보는 비 가능성이 낮아요(최대 {w.window.maxPop}%).</p>
              <button type="button" className="link-action" onClick={onRainMode} disabled={isBusy}>
                비 오는 날 시나리오로 보기 →
              </button>
            </div>
          )}
          {w.mode === 'rain' && (
            <p className="weather-switch">
              <button type="button" className="link-action" onClick={onLiveMode} disabled={isBusy}>
                오늘 실제 예보로 보기 →
              </button>
            </p>
          )}
        </div>

        <div className="weather-bars" aria-hidden="true">
          {w.hourly.map((h) => (
            <div key={h.hh} className={`wbar${h.inWindow ? '' : ' off'}${h.isPeak ? ' peak' : ''}`}>
              <span className="wbar-pop">{h.pop}</span>
              <span className="wbar-track">
                <span className="wbar-fill" style={{ height: `${Math.max(5, Math.min(100, h.pop))}%` }} />
              </span>
              <span className="wbar-label">{h.label}</span>
            </div>
          ))}
        </div>
      </section>

      <RiskCard
        risk={course.risk}
        shareLine={course.risk.summary}
        editionLabel={course.meta.editionLabel}
        onCopyReport={onCopyReport}
        copied={copied === 'report'}
      />

      <ol className="timeline">
        {c.stops.map((stop, i) => (
          <li key={`${stop.place.id}-${i}`} className="tl-item">
            <div className="stop">
              <div className="stop-time">
                <span className="t-start">{stop.startLabel}</span>
                <span className="t-end">– {stop.endLabel}</span>
                <span className="t-dwell">{stop.dwellMin}분</span>
              </div>
              <div className="stop-body">
                <p className="stop-meta">
                  <span className="stop-num">{String(stop.index).padStart(2, '0')}</span>
                  <span className="stop-kind">{stop.kindLabel}</span>
                  <span className="meta-dot">·</span>
                  <span>실내</span>
                  {stop.weather.isPeak && (
                    <>
                      <span className="meta-dot">·</span>
                      <span className="stop-peak">비 집중 시간대</span>
                    </>
                  )}
                </p>
                <h3 className="stop-name">{stop.place.name}</h3>
                <p className="stop-why">{stop.why}</p>
                <p className="stop-source">
                  <a href={stop.place.questionUrl} target="_blank" rel="noopener noreferrer">
                    출처: GenRank.com — {stop.place.categoryLabel} 질문 <ArrowUpRight width={13} height={13} />
                  </a>
                  <span className="meta-dot">·</span>
                  <a href={stop.place.entityUrl} target="_blank" rel="noopener noreferrer">
                    장소 페이지 <ArrowUpRight width={13} height={13} />
                  </a>
                </p>
                <p className={`stop-weather${stop.weather.isPeak ? ' wet' : ''}`}>
                  <CloudRain width={15} height={15} />
                  <span>
                    {stop.weather.note} <span className="meta-dot">·</span> {stop.weather.tempC}°C
                  </span>
                </p>
                <div className="stop-actions">
                  <a className="btn-line" href={stop.place.naverMapUrl} target="_blank" rel="noreferrer">
                    <MapPin width={15} height={15} /> 네이버지도 길찾기
                  </a>
                  <a className="link-quiet" href={stop.place.kakaoMapUrl} target="_blank" rel="noreferrer">
                    카카오맵
                  </a>
                  <button
                    type="button"
                    className="link-quiet"
                    onClick={() => onSwap(i)}
                    disabled={isBusy || stop.alternatives.length === 0}
                  >
                    {busy === 'swap' && expandedAlt === null ? '바꾸는 중…' : '다른 곳으로'}
                  </button>
                  <button
                    type="button"
                    className="link-quiet"
                    aria-expanded={expandedAlt === i}
                    onClick={() => setExpandedAlt(expandedAlt === i ? null : i)}
                  >
                    {expandedAlt === i ? '대안 닫기' : `대안 ${stop.alternatives.length}곳`}
                  </button>
                </div>

                {expandedAlt === i && (
                  <div className="alt-panel">
                    <p className="alt-head">같은 유형의 다음 후보 · 최근 4주 AI 합의 순</p>
                    <ul>
                      {stop.alternatives.map((alt) => (
                        <li key={alt.id} className="alt-item">
                          <div className="alt-info">
                            <p className="alt-name">
                              {alt.name} <span className="alt-tag">{alt.label}</span>
                            </p>
                            <p className="alt-meta">
                              AI {totalModels}곳 중 {Math.min(alt.models, totalModels)}곳 추천 · 4주 {alt.mentions}회 언급
                              {alt.avgRank != null ? ` · 평균 ${alt.avgRank}위` : ''} ·{' '}
                              <a href={alt.genrankUrl} target="_blank" rel="noopener noreferrer">
                                출처: GenRank.com
                              </a>
                            </p>
                          </div>
                          <button
                            type="button"
                            className="alt-pick"
                            onClick={() => onPickAlt(i, alt.id)}
                            disabled={isBusy}
                          >
                            이곳으로
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
            {c.legs[i] && <LegRow leg={c.legs[i]} />}
          </li>
        ))}
      </ol>

      <div className="result-actions">
        <button type="button" className="btn-dark" onClick={onReplan} disabled={isBusy}>
          <Refresh width={16} height={16} />
          <span>{busy === 'replan' ? '다시 짜는 중…' : '비 피해 다시 짜기'}</span>
        </button>
        <button type="button" className="btn-outline" onClick={onVariant} disabled={isBusy}>
          <Shuffle width={15} height={15} />
          <span>{busy === 'variant' ? '고르는 중…' : '다른 코스 보기'}</span>
        </button>
        <button type="button" className="btn-outline" onClick={onCopyLink} disabled={isBusy}>
          <Copy width={15} height={15} />
          <span>{copied === 'link' ? '링크 복사됨' : '링크 복사'}</span>
        </button>
        <button type="button" className="btn-outline" onClick={onCopyText} disabled={isBusy}>
          <TextLines width={15} height={15} />
          <span>{copied === 'text' ? '텍스트 복사됨' : '텍스트 복사'}</span>
        </button>
        <button type="button" className={`btn-outline${savedActive ? ' active' : ''}`} onClick={onToggleSave}>
          <Bookmark filled={savedActive} width={15} height={15} />
          <span>{savedActive ? '저장됨' : '저장'}</span>
        </button>
      </div>

      <section className="explain">
        <h3 className="eyebrow">왜 이 순서인가요</h3>
        <ol className="explain-list">
          {c.explanation.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
        <p className="move-note">{c.moveNote}</p>
      </section>

      <WeeklyNote
        consensus={course.consensus}
        editionLabel={course.meta.editionLabel}
        editionWeekStart={course.meta.editionWeekStart}
        editionNextWeekStart={course.meta.editionNextWeekStart}
        dataWindow={course.meta.dataWindow}
        watchParams={{
          region: course.params.region,
          regionName: course.params.regionName,
          shortName: course.params.shortName,
          hours: course.params.hours,
          transport: course.params.transport,
          mode: course.params.mode,
          seed: course.params.seed,
        }}
        watchMode={watchMode}
      />

      <ConsensusPanel consensus={course.consensus} national={national} />

      <section className="source-index" aria-labelledby="source-index-title">
        <h3 id="source-index-title" className="eyebrow">
          SOURCES OF THIS COURSE · 장소별 출처
        </h3>
        <ul>
          {c.stops.map((s) => (
            <li key={`src-${s.place.id}`}>
              <span className="si-name">
                {s.index}. {s.place.name} <span className="cp-tag">{s.kindLabel}</span>
              </span>
              <span className="si-links">
                <a href={s.place.questionUrl} target="_blank" rel="noopener noreferrer">
                  출처: GenRank.com — {s.place.questionText} <ArrowUpRight width={12} height={12} />
                </a>
                <span className="meta-dot">·</span>
                <a href={s.place.entityUrl} target="_blank" rel="noopener noreferrer">
                  장소 페이지 <ArrowUpRight width={12} height={12} />
                </a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <details className="method">
        <summary>
          <span className="eyebrow">DATA &amp; METHOD</span>
          <span className="method-summary-title">이 코스는 이렇게 나왔어요</span>
          <ChevronDown width={16} height={16} className="method-chevron" />
        </summary>
        <div className="method-body">
          <ol>
            <li>
              <strong>장소 데이터 — GenRank.com API v2.</strong> GenRank.com이 AI 서비스 {totalModels}곳(
              {course.meta.modelNames.join(', ')})에 지역 질문을 던져 받은 답변을 집계한{' '}
              {course.meta.editionLabel ?? '최신 회차'} · 최근 4주({course.meta.dataWindow.from ?? '—'}~
              {course.meta.dataWindow.to ?? '—'}) 데이터를 씁니다. 카드의 “AI {totalModels}곳 중 N곳”은 그 4주 동안
              이 장소를 언급한 AI 서비스 수예요.
            </li>
            <li>
              <strong>순서 — 날씨.</strong>{' '}
              {w.simulated
                ? '‘비 오는 날 시나리오’는 실제 예보가 아니라 시간별 강수확률을 가정한 시뮬레이션입니다.'
                : 'Open-Meteo의 시간별 강수확률·기온을 실시간으로 받아 씁니다.'}{' '}
              여섯 가지 순서를 놓고 ① 강수확률이 높은 시간에 가장 오래 머무는 곳이 오도록, ② 식사는 점심·저녁
              시간대에 맞도록, ③ 흐름은 카페 → 식사 → 스터디카페가 되도록 점수를 매겨 가장 높은 순서를 고릅니다.
            </li>
            <li>
              <strong>이동 — 추정.</strong> 도보 10분·대중교통 15분·자차 10분의 여유(완충) 시간만 잡습니다. 실제
              경로·소요 시간은 각 카드의 ‘길찾기’로 확인하세요.
            </li>
            <li>
              <strong>비 노출 점수 — 우천 리스크 스코어.</strong> {course.risk.formula} = {course.risk.score}점. 이동 구간 강수확률을 이동
              시간으로 가중 평균한 ‘이동 노출’(가중치 0.45), 전체 코스 중 이동 시간 비율인 ‘야외 시간 비율’(0.20), 세 곳의 평균 AI 합의가
              부족한 정도(0.35)를 합산하고, 최대 강수 시간대를 45분 이상 실내 체류가 덮으면 5점을 뺍니다. 낮을수록 안전합니다.
            </li>
            <li>
              <strong>AI 합의 격차 분석.</strong> {course.consensus.methodology}
            </li>
            <li>
              <strong>한계.</strong> AI 추천 집계는 실제 영업시간·휴무·혼잡도를 보장하지 않아요. 방문 전 지도
              앱에서 확인하세요. 일부 지역의 식당 질문은 GenRank 공개 페이지에 아직 발행되지 않은 측정 회차일 수
              있어요.
            </li>
            <li>
              <strong>이용 규칙.</strong> 받은 데이터는 캐시해 사용하며, 모든 장소 카드와 하단에 “출처:
              GenRank.com”과 해당 질문 페이지 링크를 표시합니다. 순위표·데이터베이스를 그대로 재판매하지 않습니다.
            </li>
          </ol>
          <p className="method-foot">
            스냅샷: {course.meta.regionCount}개 지역 · {course.meta.questionCount}개 질문 · {course.meta.placeCount}곳 ·
            기준 {course.meta.editionWeekStart ?? '—'} · 방법론 v{course.meta.methodologyVersion ?? '—'} ·{' '}
            <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">
              GenRank.com
            </a>{' '}
            ·{' '}
            <a href="https://open-meteo.com" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
          </p>
        </div>
      </details>
    </article>
  );
}

function LegRow({ leg }: { leg: CourseLeg }) {
  return (
    <div className="leg">
      <div className="leg-time">
        <ArrowDown width={14} height={14} />
        <span>{leg.minutes}분</span>
      </div>
      <p className="leg-body">
        <span className="leg-main">
          {leg.transportLabel} 이동 여유 {leg.minutes}분{' '}
          <span className="leg-range">
            ({leg.startLabel}–{leg.endLabel})
          </span>
        </span>
        <span className="meta-dot">·</span>
        <span>강수확률 {leg.pop}%</span>
        <span className="meta-dot">·</span>
        <span>{leg.note}</span>
      </p>
    </div>
  );
}

export type { CourseStop };
