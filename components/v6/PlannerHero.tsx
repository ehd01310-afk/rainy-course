'use client';

import type { CoursePayload, LiveSummary, NationalDiscovery, RegionLite } from '@/lib/types';
import type { StormSim } from '@/lib/storm';
import { PRESETS, type Draft, type Preset } from './types';
import { ArrowRight, Calendar, ChevronDown, CloudRain, Refresh, Route, Share } from '../icons';

interface Props {
  regions: RegionLite[];
  national: NationalDiscovery;
  draft: Draft;
  busy: string | null;
  course: CoursePayload | null;
  storm: StormSim | null;
  stormPick: string;
  onStormPick: (key: string) => void;
  onDraftChange: (next: Draft) => void;
  onPreset: (preset: Preset) => void;
  onCheck: () => void;
  onCopyLink: () => void;
  onDownloadIcs: () => void;
  onRecheck: () => void;
  copied: 'link' | 'text' | 'ics' | null;
  live: LiveSummary | null;
  notice: string | null;
  icsSaved: boolean;
}

const HOURS: (2 | 3 | 4)[] = [2, 3, 4];
const TRANSPORTS: { value: Draft['transport']; label: string }[] = [
  { value: 'walk', label: '도보' },
  { value: 'transit', label: '대중교통' },
  { value: 'car', label: '자차' },
];

export default function PlannerHero({
  regions,
  national,
  draft,
  busy,
  course,
  storm,
  stormPick,
  onStormPick,
  onDraftChange,
  onPreset,
  onCheck,
  onCopyLink,
  onDownloadIcs,
  onRecheck,
  copied,
  live,
  notice,
  icsSaved,
}: Props) {
  const isBusy = busy !== null;
  const activeStorm =
    storm && stormPick !== 'now' ? storm.variants.find((v) => v.key === stormPick && v.kind === 'storm') ?? null : null;
  const flipVariant = storm
    ? (storm.variants
        .filter((v) => v.kind === 'storm' && v.samePlaces && !v.sameOrderAsNow)
        .sort((a, b) => Math.abs(b.deltaFromNow) - Math.abs(a.deltaFromNow))[0] ?? null)
    : null;

  const models = course?.matrix.models ?? [];
  const stopModelIds = (placeId: string): string[] => {
    const stop = course?.course.stops.find((s) => s.place.id === placeId);
    if (stop) return stop.place.panelModelIds;
    const row = course?.matrix.rows.find((r) => r.id === placeId);
    return row?.modelIds ?? [];
  };

  const score = activeStorm ? activeStorm.score : course?.risk.score ?? 0;
  const gradeLabel = activeStorm ? activeStorm.gradeLabel : course?.risk.gradeLabel ?? '';
  const grade = activeStorm ? activeStorm.grade : course?.risk.grade ?? 'caution';
  const win = course?.weather.window;
  const sourceLive = course?.meta.dataSource === 'live';

  return (
    <section className="v6-hero" aria-labelledby="v6-title">
      <div className="v6-hero-copy">
        <p className="v6-eyebrow">
          <span className="v6-eyebrow-rule" aria-hidden="true" />
          AI 6곳 추천 갈림 · 비 노출 역전 계산기
        </p>
        <h1 id="v6-title" className="v6-title">
          AI 6곳 추천이 갈린 3곳,
          <br />
          <span className="v6-title-em">비 피해 순서</span>를 뒤집다
        </h1>
        <p className="v6-lede">
          지역과 남는 시간만 고르면 AI 6곳 합의(GenRank.com)와 시간별 강수확률(Open-Meteo)로 비 오는 날 실내 3곳의 순서를
          계산합니다. 폭우 시각이 옮겨지면 같은 3곳도 순서가 뒤집혀요.
        </p>

        <form
          className="v6-controls"
          onSubmit={(e) => {
            e.preventDefault();
            onCheck();
          }}
          aria-label="코스 조건 — 바꾸면 바로 다시 계산"
        >
          <div className="v6-control-row v6-control-region">
            <label className="v6-field">
              <span className="v6-field-label">지역</span>
              <span className="v6-select-wrap">
                <select
                  name="region"
                  value={draft.region}
                  onChange={(e) => onDraftChange({ ...draft, region: e.target.value })}
                  aria-label="지역 선택"
                >
                  {regions.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="v6-select-chevron" width={16} height={16} />
              </span>
            </label>
            <button type="submit" className="v6-btn v6-btn-primary v6-submit" disabled={isBusy}>
              <span>{busy === 'plan' ? '계산 중…' : '코스 짜기'}</span>
              <ArrowRight width={16} height={16} />
            </button>
          </div>

          <div className="v6-control-row">
            <fieldset className="v6-seg-field">
              <legend className="v6-field-label">남는 시간</legend>
              <div className="v6-seg" role="radiogroup" aria-label="남는 시간">
                {HOURS.map((h) => (
                  <label key={h} className={`v6-seg-item${draft.hours === h ? ' is-on' : ''}`}>
                    <input
                      type="radio"
                      name="hours"
                      value={h}
                      checked={draft.hours === h}
                      onChange={() => onDraftChange({ ...draft, hours: h })}
                    />
                    <span>{h}시간</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="v6-seg-field">
              <legend className="v6-field-label">이동</legend>
              <div className="v6-seg" role="radiogroup" aria-label="이동 수단">
                {TRANSPORTS.map((t) => (
                  <label key={t.value} className={`v6-seg-item${draft.transport === t.value ? ' is-on' : ''}`}>
                    <input
                      type="radio"
                      name="transport"
                      value={t.value}
                      checked={draft.transport === t.value}
                      onChange={() => onDraftChange({ ...draft, transport: t.value })}
                    />
                    <span>{t.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="v6-control-row">
            <fieldset className="v6-seg-field v6-seg-wide">
              <legend className="v6-field-label">날씨 기준</legend>
              <div className="v6-seg v6-seg-2" role="radiogroup" aria-label="날씨 기준">
                <label className={`v6-seg-item${draft.mode === 'rain' ? ' is-on' : ''}`}>
                  <input
                    type="radio"
                    name="mode"
                    value="rain"
                    checked={draft.mode === 'rain'}
                    onChange={() => onDraftChange({ ...draft, mode: 'rain' })}
                  />
                  <span>비 오는 날 시나리오</span>
                </label>
                <label className={`v6-seg-item${draft.mode === 'live' ? ' is-on' : ''}`}>
                  <input
                    type="radio"
                    name="mode"
                    value="live"
                    checked={draft.mode === 'live'}
                    onChange={() => onDraftChange({ ...draft, mode: 'live' })}
                  />
                  <span>오늘 실제 예보</span>
                </label>
              </div>
            </fieldset>
          </div>

          <div className="v6-presets" role="group" aria-label="빠른 시작">
            <span className="v6-presets-label">빠른 시작</span>
            {PRESETS.map((p) => {
              const isOn = Object.entries(p.patch).every(([k, v]) => (draft as unknown as Record<string, unknown>)[k] === v);
              return (
                <button
                  key={p.key}
                  type="button"
                  className={`v6-preset${isOn ? ' is-on' : ''}`}
                  aria-pressed={isOn}
                  disabled={isBusy}
                  onClick={() => onPreset(p)}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </form>

      </div>

      <div className="v6-hero-result" id="live-result">
        {course ? (
          <article className={`v6-card v6-order-card${activeStorm ? ' is-storm' : ''}`} aria-live="polite">
            <header className="v6-order-head">
              <div>
                <p className="v6-card-eyebrow">
                  {activeStorm ? `STORM ORDER · ${activeStorm.label}` : 'INSTANT RESULT · 지금 계산한 순서'}
                  {isBusy && <span className="v6-busy"> 계산 중…</span>}
                </p>
                <p className="v6-order-sub">
                  {course.params.regionName} <span className="v6-dot">·</span> {course.params.hours}시간{' '}
                  <span className="v6-dot">·</span> {course.course.transportLabel}{' '}
                  <span className="v6-dot">·</span> {course.course.startLabel}–{course.course.endLabel}
                </p>
              </div>
              <div className="v6-data-badge-row">
                <span className={`v6-data-badge${sourceLive ? ' is-live' : ' is-snap'}`} title={course.meta.dataSourceLabel ?? ''}>
                  {sourceLive ? 'LIVE · API v2' : '스냅샷 대체'}
                </span>
                <span className="v6-edition">{course.meta.editionLabel ?? '최신 회차'}</span>
              </div>
            </header>

            <div className="v6-score-row">
              <p className={`v6-score v6-score-${grade}`}>
                <span className="v6-score-label">비 노출</span>
                <strong className="v6-score-num">{score}</strong>
                <span className="v6-score-max">/100</span>
                <span className={`v6-grade v6-grade-${grade}`}>{gradeLabel}</span>
              </p>
              {win && (
                <p className="v6-peak-line">
                  {activeStorm
                    ? `${activeStorm.label} 가정 · 장소는 그대로, 순서만 다시 계산`
                    : win.peakStartLabel && win.peakPop >= 30
                      ? `${win.peakStartLabel} 피크 ${win.peakPop}% — 실내 ${activeStorm ? '체류' : '3곳이 덮음'}`
                      : `최대 강수확률 ${win.maxPop}%`}
                </p>
              )}
            </div>

            <ol className="v6-track">
              {(activeStorm
                ? activeStorm.order.map((s) => ({
                    key: `${s.placeId}-${s.index}`,
                    index: s.index,
                    start: s.startLabel,
                    end: s.endLabel,
                    kind: s.kindLabel,
                    name: s.name,
                    placeId: s.placeId,
                    pop: s.pop,
                  }))
                : course.course.stops.map((s) => ({
                    key: `${s.place.id}-${s.index}`,
                    index: s.index,
                    start: s.startLabel,
                    end: s.endLabel,
                    kind: s.kindLabel,
                    name: s.place.name,
                    placeId: s.place.id,
                    pop: s.weather.pop,
                  }))
              ).map((s, i, arr) => {
                const ids = stopModelIds(s.placeId);
                const stopHit = course.course.stops.find((x) => x.place.id === s.placeId);
                const rowHit = course.matrix.rows.find((r) => r.id === s.placeId);
                const cap = stopHit?.place.capModels ?? rowHit?.capModels ?? ids.length;
                const extra = Math.max(0, cap - ids.length);
                return (
                  <li key={s.key} className="v6-track-item">
                    <div className="v6-track-stop">
                      <span className="v6-track-idx" aria-hidden="true">
                        {s.index}
                      </span>
                      <div className="v6-track-main">
                        <p className="v6-track-meta">
                          <span className="v6-track-time">
                            {s.start}–{s.end}
                          </span>
                          <span className="v6-dot">·</span>
                          <span>{s.kind}</span>
                        </p>
                        <p className="v6-track-name">{s.name}</p>
                      </div>
                      <div className="v6-track-consensus" aria-label={`AI 6곳 중 ${cap}곳 합의`}>
                        <span className="v6-mini-dots" aria-hidden="true">
                          {models.map((m) => (
                            <span key={m.id} className={`v6-mini-dot${ids.includes(m.id) ? ' on' : ''}`} />
                          ))}
                        </span>
                        <span className="v6-mini-count">
                          AI <strong>{cap}</strong>/{course.meta.totalModels}
                          {extra > 0 ? ` (+${extra})` : ''}
                        </span>
                      </div>
                    </div>
                    {!activeStorm && course.course.legs[i] && (
                      <p className="v6-track-leg">
                        <span className="v6-leg-arrow" aria-hidden="true">
                          ↓
                        </span>
                        {course.course.legs[i].transportLabel} {course.course.legs[i].minutes}분 · 강수확률{' '}
                        {course.course.legs[i].pop}%
                      </p>
                    )}
                    {activeStorm && i < arr.length - 1 && (
                      <p className="v6-track-leg">
                        <span className="v6-leg-arrow" aria-hidden="true">
                          ↓
                        </span>
                        {s.kind}에서 {arr[i + 1].kind}로
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>

            {storm && (
              <div className={`v6-flip-banner${flipVariant ? ' has-flip' : ''}`}>
                {activeStorm ? (
                  <>
                    <p className="v6-flip-text">
                      <strong>{activeStorm.label}</strong>에는{' '}
                      {activeStorm.sameOrderAsNow
                        ? '순서가 그대로예요'
                        : `순서가 뒤집혀요 — ${activeStorm.routeLine}`}{' '}
                      ({storm.variants[0].score}점 → {activeStorm.score}점{' '}
                      {activeStorm.deltaFromNow !== 0 ? `(${activeStorm.deltaFromNow > 0 ? '+' : ''}${activeStorm.deltaFromNow})` : ''})
                    </p>
                    <button type="button" className="v6-text-btn" onClick={() => onStormPick('now')}>
                      지금 예보로
                    </button>
                  </>
                ) : flipVariant ? (
                  <>
                    <p className="v6-flip-text">
                      <span className="v6-flip-tag">순서 역전</span> {flipVariant.label}이면{' '}
                      <strong>{flipVariant.routeLine}</strong>로 뒤집혀요 — {course.risk.score}점 → {flipVariant.score}점 (
                      {flipVariant.deltaFromNow > 0 ? '+' : ''}
                      {flipVariant.deltaFromNow})
                    </p>
                    <a className="v6-text-btn" href="#flip">
                      폭우 시각 옮겨보기 ↓
                    </a>
                  </>
                ) : (
                  <>
                    <p className="v6-flip-text">
                      이 코스는 폭우 시각이 옮겨져도 순서가 그대로예요. 전국 {national.flip.combos}개 조합 중{' '}
                      <strong>{national.flip.flipCombos}개({national.flip.flipPct}%)</strong>는 1시간만 옮겨도 순서가 뒤집혀요
                      {national.flip.sample
                        ? ` — 예: ${national.flip.sample.shortName} ${national.flip.sample.flipLabel} ${national.flip.sample.nowScore}→${national.flip.sample.flipScore}점`
                        : ''}
                      .
                    </p>
                    <a className="v6-text-btn" href="#flip">
                      역전 계산 보기 ↓
                    </a>
                  </>
                )}
              </div>
            )}

            <div className="v6-next-actions" role="group" aria-label="결과를 보고 바로 할 일">
              <a
                className="v6-btn v6-btn-solid v6-action-main"
                href={course.course.routeMapUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Route width={16} height={16} />
                <span>1→2→3 길찾기</span>
              </a>
              <button type="button" className="v6-btn v6-btn-outline" onClick={onDownloadIcs} disabled={isBusy}>
                <Calendar width={16} height={16} />
                <span>{copied === 'ics' || icsSaved ? '캘린더됨' : '캘린더 저장'}</span>
              </button>
              <button type="button" className="v6-btn v6-btn-outline" onClick={onCopyLink} disabled={isBusy}>
                <Share width={16} height={16} />
                <span>{copied === 'link' ? '링크 복사됨' : '공유'}</span>
              </button>
              <button type="button" className="v6-btn v6-btn-ghost" onClick={onRecheck} disabled={isBusy}>
                <Refresh width={15} height={15} />
                <span>{busy === 'recheck' ? '다시 확인 중…' : '다시 계산'}</span>
              </button>
            </div>

            {notice && (
              <p className="v6-notice" role="status">
                {notice}
              </p>
            )}

            <div className="v6-order-foot">
              <p className="v6-source-line">
                장소·합의:{' '}
                <a href={course.meta.sourceUrl} target="_blank" rel="noopener noreferrer">
                  출처: GenRank.com
                </a>{' '}
                {course.meta.editionLabel ?? '최신 회차'} · 최근 {course.meta.dataWindow.weeks}주 (
                {course.meta.dataWindow.from}~{course.meta.dataWindow.to})
                <span className="v6-dot">·</span>{' '}
                <a href="#discovery">6-AI 합의 자세히 ↓</a>
              </p>
            </div>
          </article>
        ) : (
          <div className="v6-card v6-order-card v6-order-placeholder">
            <p className="v6-card-eyebrow">INSTANT RESULT</p>
            <p className="v6-placeholder-title">조건을 고르면 바로 3곳 순서를 계산해요</p>
            <p className="v6-placeholder-sub">지역 · 시간 · 이동 수단을 바꾸면 이 카드가 즉시 다시 계산됩니다.</p>
          </div>
        )}

        {course && (
          <p className="v6-sr-only" aria-live="polite">
            {course.params.regionName} {course.params.hours}시간 코스, 비 노출 {course.risk.score}점. {course.course.routeLine}
          </p>
        )}
      </div>

      <div className="v6-hero-meta">
        <span className="v6-live-chip" aria-live="polite">
          <CloudRain width={15} height={15} />
          {live ? (
            <>
              <strong>
                {live.shortName} {live.tempC != null ? `${live.tempC}°C` : '—'}
              </strong>
              <span className="v6-dot">·</span>
              <span>
                {live.text}
                {live.pop != null ? ` · 강수확률 ${live.pop}%` : ''}
              </span>
            </>
          ) : (
            <span>현재 날씨 불러오는 중…</span>
          )}
        </span>
        <span className="v6-live-src">날씨 Open-Meteo · 장소 GenRank.com API v2</span>
      </div>
    </section>
  );
}
