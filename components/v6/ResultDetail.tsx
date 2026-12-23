'use client';

import { useEffect, useState } from 'react';
import type { CoursePayload, CourseLeg } from '@/lib/types';
import {
  ArrowDown,
  ArrowUpRight,
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  CloudRain,
  Copy,
  MapPin,
  Refresh,
  Route,
  Share,
  Shuffle,
  Swap,
  TextLines,
} from '../icons';
import RiskCard from '../RiskCard';

export type V6Copied = 'link' | 'text' | 'ics' | null;

interface Props {
  course: CoursePayload;
  busy: string | null;
  copied: V6Copied;
  savedActive: boolean;
  notice: string | null;
  shareUrl: string;
  sharePreview: string;
  icsSaved: boolean;
  onReplan: () => void;
  onVariant: () => void;
  onSwap: (stopIdx: number) => void;
  onPickAlt: (stopIdx: number, altId: string) => void;
  onCopyLink: () => void;
  onCopyText: () => void;
  onCopyReport: () => void;
  onDownloadIcs: () => void;
  onRecheck: () => void;
  onToggleSave: () => void;
  onLiveMode: () => void;
  onRainMode: () => void;
  savedCompare?: {
    savedAt: string;
    oldScore: number;
    oldTitle: string;
    stops: { name: string; oldCap: number | null; newCap: number | null }[];
  } | null;
}

function dateLabelKst(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  const dow = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${dow}요일`;
}

export default function ResultDetail({
  course,
  busy,
  copied,
  savedActive,
  notice,
  shareUrl,
  sharePreview,
  icsSaved,
  onReplan,
  onVariant,
  onSwap,
  onPickAlt,
  onCopyLink,
  onCopyText,
  onCopyReport,
  onDownloadIcs,
  onRecheck,
  onToggleSave,
  onLiveMode,
  onRainMode,
  savedCompare,
}: Props) {
  const [expandedAlt, setExpandedAlt] = useState<number | null>(null);
  const isBusy = busy !== null;
  const c = course.course;
  const w = course.weather;
  const models = course.matrix.models;

  useEffect(() => {
    setExpandedAlt(null);
  }, [course.generatedAt, course.params.region, course.params.hours, course.params.transport, course.params.mode, course.params.seed]);

  return (
    <div className="v6-detail" id="detail">
      <section className="v6-detail-head" aria-labelledby="detail-title">
        <p className="v6-eyebrow">
          <span className="v6-eyebrow-rule" aria-hidden="true" />
          COURSE · {dateLabelKst(course.generatedAt)} 기준
        </p>
        <h2 id="detail-title" className="v6-section-title">
          {course.params.shortName} {course.params.hours}시간 — {c.startLabel} 출발, {c.endLabel} 종료
        </h2>
        <p className="v6-section-lede">
          {c.stopCount}곳 모두 실내 · {c.transportLabel} 이동 여유 {c.bufferMinutes}분×2 포함 · {course.params.regionName} ·{' '}
          <strong>비 노출 {course.risk.score}/100 ({course.risk.gradeLabel})</strong> ·{' '}
          {w.simulated ? '비 오는 날 시나리오(실제 예보 아님)' : `${w.label} (Open-Meteo)`}
        </p>

        {savedCompare && (
          <p className="v6-saved-compare" role="status">
            <strong>저장한 코스와 비교</strong> — {savedCompare.savedAt} 저장 당시 {savedCompare.oldTitle} ({savedCompare.oldScore}점) → 지금{' '}
            {course.risk.score}점 ({course.risk.score - savedCompare.oldScore === 0 ? '변동 없음' : `${course.risk.score - savedCompare.oldScore > 0 ? '+' : ''}${course.risk.score - savedCompare.oldScore}`})
            {savedCompare.stops.map((s) => (
              <span key={s.name} className="v6-saved-compare-stop">
                {s.name} 합의 {s.oldCap ?? '—'}→{s.newCap ?? '—'}
                {s.oldCap != null && s.newCap != null && s.oldCap !== s.newCap ? ` (${s.newCap - s.oldCap > 0 ? '+' : ''}${s.newCap - s.oldCap})` : ''}
              </span>
            ))}
          </p>
        )}
      </section>

      <section className="v6-card v6-weather-card" aria-label="코스 시간대 날씨">
        <div className="v6-weather-copy">
          <p className="v6-card-eyebrow">{w.simulated ? 'RAIN SCENARIO · 비 오는 날 시나리오 (실제 예보 아님)' : `OPEN-METEO · ${w.label}`}</p>
          <p className="v6-weather-summary">{w.window.summary}</p>
          {w.window.peakStartLabel && w.window.peakPop >= 30 && (
            <p className="v6-weather-peak">
              가장 비가 많이 올 때 <strong>{w.window.peakStartLabel}–{w.window.peakEndLabel}</strong> · <strong>{w.window.peakPop}%</strong>
              {w.window.peakText ? ` · ${w.window.peakText}` : ''}
            </p>
          )}
          {w.note && <p className="v6-weather-note">{w.note}</p>}
          {w.mode === 'live' && w.window.maxPop < 40 && (
            <p className="v6-weather-switch">
              <button type="button" className="v6-text-btn" onClick={onRainMode} disabled={isBusy}>
                비 오는 날 시나리오로 보기 →
              </button>
            </p>
          )}
          {w.mode === 'rain' && (
            <p className="v6-weather-switch">
              <button type="button" className="v6-text-btn" onClick={onLiveMode} disabled={isBusy}>
                오늘 실제 예보로 보기 →
              </button>
            </p>
          )}
        </div>
        <div className="v6-weather-bars" aria-hidden="true">
          {w.hourly.map((h) => (
            <div key={h.hh} className={`v6-wbar${h.inWindow ? '' : ' off'}${h.isPeak ? ' peak' : ''}`}>
              <span className="v6-wbar-pop">{h.pop}</span>
              <span className="v6-wbar-track">
                <span className="v6-wbar-fill" style={{ height: `${Math.max(6, Math.min(100, h.pop))}%` }} />
              </span>
              <span className="v6-wbar-label">{h.label}</span>
            </div>
          ))}
        </div>
      </section>

      <ol className="v6-timeline" aria-label="3곳 방문 순서">
        {c.stops.map((stop, i) => {
          const extra = Math.max(0, stop.place.capModels - stop.place.panelModels);
          const nextAlt = stop.alternatives[0];
          return (
            <li key={`${stop.place.id}-${i}`} className={`v6-stop${stop.weather.isPeak ? ' is-peak' : ''}`}>
              <div className="v6-stop-top">
                <span className="v6-stop-idx">{String(stop.index).padStart(2, '0')}</span>
                <div className="v6-stop-title">
                  <p className="v6-stop-meta">
                    <span className="v6-stop-time">
                      {stop.startLabel}–{stop.endLabel}
                    </span>
                    <span className="v6-dot">·</span>
                    <span>{stop.dwellMin}분</span>
                    <span className="v6-dot">·</span>
                    <span>{stop.kindLabel}</span>
                    <span className="v6-dot">·</span>
                    <span>실내</span>
                    {stop.weather.isPeak && <span className="v6-peak-tag">비 집중 시간대</span>}
                  </p>
                  <h3 className="v6-stop-name">{stop.place.name}</h3>
                </div>
                <div className="v6-stop-consensus" aria-label={`AI ${course.meta.totalModels}곳 중 ${stop.place.capModels}곳 합의`}>
                  <span className="v6-mini-dots" aria-hidden="true">
                    {models.map((m) => (
                      <span key={m.id} className={`v6-mini-dot${stop.place.panelModelIds.includes(m.id) ? ' on' : ''}`} />
                    ))}
                  </span>
                  <span className="v6-mini-count">
                    AI <strong>{stop.place.capModels}</strong>/{course.meta.totalModels}
                    {extra > 0 ? ` (+${extra})` : ''}
                  </span>
                  {stop.weekDelta !== 0 ? (
                    <span className={`v6-wb ${stop.weekDelta > 0 ? 'v6-wb-up' : 'v6-wb-down'}`}>
                      이번 주 {stop.weekDelta > 0 ? '+' : ''}
                      {stop.weekDelta}
                    </span>
                  ) : stop.consensusState === 'rising' ? (
                    <span className="v6-wb v6-wb-new">이번 주 상승</span>
                  ) : (
                    <span className="v6-wb v6-wb-flat">이번 주 변동 없음</span>
                  )}
                </div>
              </div>

              <p className="v6-stop-why">{stop.why}</p>
              <p className={`v6-stop-weather${stop.weather.isPeak ? ' wet' : ''}`}>
                <CloudRain width={15} height={15} />
                <span>
                  {stop.weather.note} <span className="v6-dot">·</span> {stop.weather.tempC}°C
                </span>
              </p>
              <p className="v6-stop-week">
                최근 4주 {stop.place.capModels}곳 합의 → 이번 회차 단일 측정 {stop.place.recentModels}곳
                {stop.place.avgRank != null ? ` · 평균 ${stop.place.avgRank}위` : ''} · {stop.place.mentions}회 언급
              </p>

              <div className="v6-stop-actions">
                <a className="v6-chip-btn is-primary" href={stop.place.naverMapUrl} target="_blank" rel="noreferrer">
                  <MapPin width={15} height={15} /> 네이버지도 길찾기
                </a>
                <a className="v6-chip-btn" href={stop.place.kakaoMapUrl} target="_blank" rel="noreferrer">
                  카카오맵
                </a>
                <a className="v6-chip-btn" href={stop.place.googleMapUrl} target="_blank" rel="noreferrer">
                  구글 지도
                </a>
                <button
                  type="button"
                  className="v6-chip-btn is-swap"
                  onClick={() => onSwap(i)}
                  disabled={isBusy || stop.alternatives.length === 0}
                >
                  <Swap width={15} height={15} />
                  <span>{busy === 'swap' && expandedAlt === null ? '바꾸는 중…' : nextAlt ? `1탭 교체 · ${nextAlt.name}` : '교체 후보 없음'}</span>
                </button>
                <button
                  type="button"
                  className="v6-chip-btn"
                  aria-expanded={expandedAlt === i}
                  onClick={() => setExpandedAlt(expandedAlt === i ? null : i)}
                >
                  대안 {stop.alternatives.length}곳 {expandedAlt === i ? '닫기' : '보기'}
                </button>
              </div>

              {expandedAlt === i && (
                <div className="v6-alt-panel">
                  <p className="v6-alt-head">같은 유형의 다음 후보 · 최근 4주 AI 합의 순 · 한 번 누르면 이 자리로 교체</p>
                  <ul>
                    {stop.alternatives.map((alt) => (
                      <li key={alt.id} className="v6-alt-item">
                        <div className="v6-alt-info">
                          <p className="v6-alt-name">
                            {alt.name} <span className="v6-alt-tag">{alt.label}</span>
                          </p>
                          <p className="v6-alt-meta">
                            AI {course.meta.totalModels}곳 중 {Math.min(alt.models, course.meta.totalModels)}곳 추천 · 4주 {alt.mentions}회 언급
                            {alt.avgRank != null ? ` · 평균 ${alt.avgRank}위` : ''} ·{' '}
                            <a href={alt.genrankUrl} target="_blank" rel="noopener noreferrer">
                              출처: GenRank.com <ArrowUpRight width={11} height={11} />
                            </a>
                          </p>
                        </div>
                        <button type="button" className="v6-btn v6-btn-outline v6-alt-pick" onClick={() => onPickAlt(i, alt.id)} disabled={isBusy}>
                          이곳으로
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="v6-stop-source">
                <a href={stop.place.questionUrl} target="_blank" rel="noopener noreferrer">
                  출처: GenRank.com — {stop.place.questionText} <ArrowUpRight width={12} height={12} />
                </a>
                <span className="v6-dot">·</span>
                <a href={stop.place.entityUrl} target="_blank" rel="noopener noreferrer">
                  장소 페이지 <ArrowUpRight width={12} height={12} />
                </a>
              </p>

              {c.legs[i] && <LegRow leg={c.legs[i]} />}
            </li>
          );
        })}
      </ol>

      <section className="v6-card v6-actions-card" id="actions" aria-labelledby="actions-title">
        <header className="v6-card-head">
          <div>
            <p className="v6-card-eyebrow">NEXT ACTIONS · 결과를 보고 바로 할 일</p>
            <h3 id="actions-title" className="v6-card-title">
              길찾기 · 캘린더 · 공유까지 이 화면에서 끝내요
            </h3>
          </div>
          {notice && (
            <p className="v6-notice" role="status">
              {notice}
            </p>
          )}
        </header>

        <ol className="v6-action-steps">
          <li className="v6-action-step">
            <span className="v6-action-num">1</span>
            <div className="v6-action-body">
              <p className="v6-action-title">1번 → 2번 → 3번 지도 길찾기</p>
              <p className="v6-action-desc">
                현재 위치에서 {c.stops.map((s) => `${s.index}번 ${s.place.name}`).join(' → ')} 순서로 지도를 엽니다. 장소별 지도 링크도 바로 아래에 있어요.
              </p>
              <div className="v6-action-row">
                <a className="v6-btn v6-btn-solid" href={c.routeMapUrl} target="_blank" rel="noreferrer">
                  <Route width={16} height={16} /> 전체 순서 길찾기
                </a>
                {c.stops.map((s) => (
                  <a key={s.place.id} className="v6-chip-btn" href={s.place.naverMapUrl} target="_blank" rel="noreferrer">
                    {s.index}. {s.place.name} <ArrowUpRight width={12} height={12} />
                  </a>
                ))}
              </div>
            </div>
          </li>

          <li className="v6-action-step">
            <span className="v6-action-num">2</span>
            <div className="v6-action-body">
              <p className="v6-action-title">캘린더에 저장 (.ics)</p>
              <p className="v6-action-desc">
                오늘 <strong>{c.startLabel}–{c.endLabel}</strong> 일정으로 캘린더 앱에 들어갑니다. 3곳 시간·이동·출처(GenRank.com)와 출발 30분 전 알림이 함께
                적힙니다.
              </p>
              <div className="v6-action-row">
                <button type="button" className="v6-btn v6-btn-solid" onClick={onDownloadIcs} disabled={isBusy}>
                  {icsSaved || copied === 'ics' ? <Check width={16} height={16} /> : <Calendar width={16} height={16} />}
                  <span>{icsSaved || copied === 'ics' ? '캘린더 파일 저장됨 (.ics)' : '이 코스 캘린더에 저장 (.ics)'}</span>
                </button>
              </div>
            </div>
          </li>

          <li className="v6-action-step">
            <span className="v6-action-num">3</span>
            <div className="v6-action-body">
              <p className="v6-action-title">동행자에게 공유</p>
              <p className="v6-action-desc">조건(지역·시간·이동·날씨 기준)이 그대로 담긴 링크라, 받은 사람도 같은 코스를 같은 순서로 열어요.</p>
              <div className="v6-action-row">
                <button type="button" className="v6-btn v6-btn-solid" onClick={onCopyLink} disabled={isBusy}>
                  {copied === 'link' ? <Check width={16} height={16} /> : <Share width={16} height={16} />}
                  <span>{copied === 'link' ? '링크 복사됨' : '코스 링크 복사'}</span>
                </button>
                <button type="button" className="v6-btn v6-btn-outline" onClick={onCopyText} disabled={isBusy}>
                  {copied === 'text' ? <Check width={16} height={16} /> : <TextLines width={16} height={16} />}
                  <span>{copied === 'text' ? '공유 문구 복사됨' : '공유 문구 복사'}</span>
                </button>
              </div>
              <pre className="v6-share-preview" aria-label="공유 문구 미리보기">
                {sharePreview}
              </pre>
              <p className="v6-share-url">
                <span>공유 링크</span> <code>{shareUrl}</code>
              </p>
            </div>
          </li>
        </ol>

        <div className="v6-actions-secondary" role="group" aria-label="다시 계산 · 저장">
          <button type="button" className="v6-btn v6-btn-outline" onClick={onRecheck} disabled={isBusy}>
            <Refresh width={15} height={15} />
            <span>{busy === 'recheck' ? '예보 다시 확인 중…' : '비 예보 바뀌면 다시 계산'}</span>
          </button>
          <button type="button" className="v6-btn v6-btn-outline" onClick={onReplan} disabled={isBusy}>
            <CloudRain width={15} height={15} />
            <span>{busy === 'replan' ? '다시 짜는 중…' : '비 피해 다시 짜기'}</span>
          </button>
          <button type="button" className="v6-btn v6-btn-outline" onClick={onVariant} disabled={isBusy}>
            <Shuffle width={15} height={15} />
            <span>{busy === 'variant' ? '고르는 중…' : '다른 코스 보기'}</span>
          </button>
          <button type="button" className={`v6-btn v6-btn-outline${savedActive ? ' is-active' : ''}`} onClick={onToggleSave}>
            <Bookmark filled={savedActive} width={15} height={15} />
            <span>{savedActive ? '저장됨 (해제)' : '이 코스 저장'}</span>
          </button>
        </div>
        <p className="v6-actions-note">
          ‘비 예보 바뀌면 다시 계산’은 지금 조건 그대로 최신 예보를 다시 읽어 순서를 비교하고, ‘비 피해 다시 짜기’는 소나기 시간대가 옮겨진 상황을 가정해 순서와 점수를
          다시 계산합니다.
        </p>
      </section>

      <RiskCard
        risk={course.risk}
        shareLine={course.risk.summary}
        editionLabel={course.meta.editionLabel}
        onCopyReport={onCopyReport}
        copied={copied === 'text'}
      />

      <section className="v6-card v6-explain" aria-labelledby="explain-title">
        <p className="v6-card-eyebrow">WHY THIS ORDER</p>
        <h3 id="explain-title" className="v6-card-title">
          왜 이 순서인가요
        </h3>
        <ol className="v6-explain-list">
          {c.explanation.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
        <p className="v6-explain-note">{c.moveNote}</p>
      </section>

      <section className="v6-card v6-source-index" aria-labelledby="source-title">
        <p className="v6-card-eyebrow">SOURCES OF THIS COURSE · 장소별 출처</p>
        <h3 id="source-title" className="v6-card-title">
          이 코스의 모든 장소가 나온 GenRank.com 질문
        </h3>
        <ul>
          {c.stops.map((s) => (
            <li key={`src-${s.place.id}`}>
              <span className="v6-si-name">
                {s.index}. {s.place.name} <span className="v6-alt-tag">{s.kindLabel}</span>
              </span>
              <span className="v6-si-links">
                <a href={s.place.questionUrl} target="_blank" rel="noopener noreferrer">
                  출처: GenRank.com — {s.place.questionText} <ArrowUpRight width={12} height={12} />
                </a>
                <span className="v6-dot">·</span>
                <a href={s.place.entityUrl} target="_blank" rel="noopener noreferrer">
                  장소 페이지 <ArrowUpRight width={12} height={12} />
                </a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <details className="v6-method">
        <summary>
          <span className="v6-card-eyebrow">DATA &amp; METHOD</span>
          <span className="v6-method-title">이 코스는 이렇게 나왔어요</span>
          <ChevronDown width={16} height={16} className="v6-method-chevron" />
        </summary>
        <div className="v6-method-body">
          <ol>
            <li>
              <strong>장소 데이터 — GenRank.com API v2.</strong> GenRank.com이 AI 서비스 {course.meta.totalModels}곳(
              {course.meta.modelNames.join(', ')})에 지역 질문을 던져 받은 답변을 집계한 {course.meta.editionLabel ?? '최신 회차'} · 최근 4주(
              {course.meta.dataWindow.from ?? '—'}~{course.meta.dataWindow.to ?? '—'}) 데이터를 씁니다. 이 화면의 데이터 경로:{' '}
              <strong>{course.meta.dataSourceLabel ?? 'GenRank.com API v2'}</strong>. 카드의 “AI {course.meta.totalModels}곳 중 N곳”은 그 4주 동안 이 장소를
              언급한 AI 서비스 수예요.
            </li>
            <li>
              <strong>순서 — 날씨.</strong>{' '}
              {w.simulated
                ? '‘비 오는 날 시나리오’는 실제 예보가 아니라 시간별 강수확률을 가정한 시뮬레이션입니다.'
                : 'Open-Meteo의 시간별 강수확률·기온을 실시간으로 받아 씁니다.'}{' '}
              여섯 가지 순서를 놓고 ① 강수확률이 높은 시간에 가장 오래 머무는 곳이 오도록, ② 식사는 점심·저녁 시간대에 맞도록, ③ 흐름은 카페 → 식사 → 스터디카페가
              되도록 점수를 매겨 가장 높은 순서를 고릅니다.
            </li>
            <li>
              <strong>이동 — 추정.</strong> 도보 10분·대중교통 15분·자차 10분의 여유(완충) 시간만 잡습니다. 실제 경로·소요 시간은 각 카드의 ‘길찾기’로
              확인하세요.
            </li>
            <li>
              <strong>비 노출 점수 — 우천 리스크 스코어.</strong> {course.risk.formula} = {course.risk.score}점. 이동 구간 강수확률을 이동 시간으로 가중 평균한
              ‘이동 노출’(가중치 0.45), 전체 코스 중 이동 시간 비율인 ‘야외 시간 비율’(0.20), 세 곳의 평균 AI 합의가 부족한 정도(0.35)를 합산하고, 최대 강수
              시간대를 45분 이상 실내 체류가 덮으면 5점을 뺍니다. 낮을수록 안전합니다.
            </li>
            <li>
              <strong>AI 합의 격차 분석.</strong> {course.consensus.methodology}
            </li>
            <li>
              <strong>한계.</strong> AI 추천 집계는 실제 영업시간·휴무·혼잡도를 보장하지 않아요. 방문 전 지도 앱에서 확인하세요. 일부 지역의 식당 질문은
              GenRank 공개 페이지에 아직 발행되지 않은 측정 회차일 수 있어요.
            </li>
            <li>
              <strong>이용 규칙.</strong> 받은 데이터는 캐시해 사용하며, 모든 장소 카드와 하단에 “출처: GenRank.com”과 해당 질문 페이지 링크를 표시합니다.
              순위표·데이터베이스를 그대로 재판매하지 않습니다.
            </li>
          </ol>
          <p className="v6-method-foot">
            스냅샷: {course.meta.regionCount}개 지역 · {course.meta.questionCount}개 질문 · {course.meta.placeCount}곳 · 기준 {course.meta.editionWeekStart ?? '—'}{' '}
            · 방법론 v{course.meta.methodologyVersion ?? '—'} ·{' '}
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
    </div>
  );
}

function LegRow({ leg }: { leg: CourseLeg }) {
  return (
    <div className="v6-leg">
      <span className="v6-leg-time">
        <ArrowDown width={13} height={13} />
        {leg.minutes}분
      </span>
      <p className="v6-leg-body">
        {leg.transportLabel} 이동 여유 {leg.minutes}분 ({leg.startLabel}–{leg.endLabel}) <span className="v6-dot">·</span> 강수확률 {leg.pop}%{' '}
        <span className="v6-dot">·</span> {leg.note}
      </p>
    </div>
  );
}
