'use client';

import type { CoursePayload, NationalDiscovery } from '@/lib/types';
import type { StormSim } from '@/lib/storm';
import { ArrowUpRight } from '../icons';

interface Props {
  national: NationalDiscovery;
  course: CoursePayload;
  storm: StormSim | null;
  stormPick: string;
  onStormPick: (key: string) => void;
}

function deltaBadge(delta: number, isNew: boolean) {
  if (isNew) return <span className="v6-wb v6-wb-new">신규</span>;
  if (delta > 0) return <span className="v6-wb v6-wb-up">▲ {delta}</span>;
  if (delta < 0) return <span className="v6-wb v6-wb-down">▼ {-delta}</span>;
  return null;
}

const GENRANK_WEB = 'https://www.genrank.com/ko-kr';

export default function DiscoveryBoard({ national, course, storm, stormPick, onStormPick }: Props) {
  const d = national;
  const m = course.matrix;
  const models = m.models;
  const consensus = d.consensus;
  const gap = d.categoryGap;
  const topSkew = d.modelSkew[0];
  const lowSkew = d.modelSkew[d.modelSkew.length - 1];
  const flip = d.flip;

  // 매트릭스 행: 지금 코스 3곳을 맨 위에 두고, 지역 합의 상위·단독 추천 예시를 이어 붙인다
  const courseIds = new Set(course.course.stops.map((s) => s.place.id));
  const matrixRows = [
    ...course.course.stops.map((s) => ({
      id: s.place.id,
      name: s.place.name,
      kindLabel: s.kindLabel,
      capModels: s.place.capModels,
      panelModels: s.place.panelModels,
      modelIds: s.place.panelModelIds,
      weekDelta: s.weekDelta,
      state: s.consensusState,
      solo: s.place.capModels <= 1,
      questionUrl: s.place.questionUrl,
      questionText: s.place.questionText,
      courseIndex: s.index as number | null,
      regionShort: null as string | null,
    })),
    ...m.rows
      .filter((r) => !courseIds.has(r.id) && r.role === 'top')
      .slice(0, 3)
      .map((r) => ({ ...r, courseIndex: null as number | null, regionShort: null as string | null })),
    ...m.rows
      .filter((r) => !courseIds.has(r.id) && r.role === 'solo')
      .slice(0, 2)
      .map((r) => ({ ...r, courseIndex: null as number | null, regionShort: null as string | null })),
  ];
  const soloSeen = matrixRows.some((r) => r.solo);

  const variants = storm?.variants ?? [];
  const activeVariant = variants.find((v) => v.key === stormPick) ?? variants[0] ?? null;

  return (
    <section className="v6-discovery" id="discovery" aria-labelledby="discovery-title">
      <header className="v6-section-head">
        <p className="v6-eyebrow">
          <span className="v6-eyebrow-rule" aria-hidden="true" />
          DISCOVERY · AI 6곳은 어디서 갈렸나
        </p>
        <h2 id="discovery-title" className="v6-section-title">
          AI 6곳 합의는 <span className="v6-mark">{consensus.strongPct}%</span>뿐,
          <br />
          <span className="v6-mark">{gap.soloRatio}배</span> 갈리는 곳은 <span className="v6-mark">식당</span>이에요
        </h2>
        <p className="v6-section-lede">
          GenRank.com {d.editionLabel} 스냅샷의 <strong>{d.totalRows.toLocaleString('ko-KR')}개 추천 항목</strong>(고유 장소{' '}
          {d.uniquePlaces.toLocaleString('ko-KR')}곳 · {d.questionCount}개 질문 · {d.regionCount}개 지역)을 매 요청 다시 센 값입니다. 모든 숫자에 분모와
          GenRank.com 출처 링크를 붙였습니다.
        </p>
      </header>

      <div className="v6-tiles" role="list" aria-label="전국 AI 6곳 갈림 핵심 수치">
        <article className="v6-tile" role="listitem">
          <p className="v6-tile-label">AI 4곳 이상 공통 추천</p>
          <p className="v6-tile-figure">
            {consensus.strongPct}
            <span className="v6-tile-unit">%</span>
          </p>
          <p className="v6-tile-sub">
            {consensus.strong}곳 / {d.totalRows.toLocaleString('ko-KR')}개 항목 · 단독 추천 {consensus.soloPct}%({consensus.solo}곳) · 평균 합의{' '}
            {consensus.avgModels}/{d.totalModels}곳
          </p>
          <p className="v6-tile-source">
            <a href={`${GENRANK_WEB}/c/places-cafes`} target="_blank" rel="noopener noreferrer">
              출처: GenRank.com 카테고리 <ArrowUpRight width={11} height={11} />
            </a>
            <span className="v6-dot">·</span> {d.editionLabel}
          </p>
        </article>

        <article className="v6-tile" role="listitem">
          <p className="v6-tile-label">식당 vs 카페 단독 추천</p>
          <p className="v6-tile-figure">
            {gap.kindStats.find((k) => k.kind === 'dining')?.soloPct}
            <span className="v6-tile-unit">%</span>
            <span className="v6-tile-vs">vs</span>
            {gap.kindStats.find((k) => k.kind === 'cafe')?.soloPct}
            <span className="v6-tile-unit">%</span>
          </p>
          <p className="v6-tile-sub">
            식당 {gap.kindStats.find((k) => k.kind === 'dining')?.solo}/
            {gap.kindStats.find((k) => k.kind === 'dining')?.rows.toLocaleString('ko-KR')}개 · 카페{' '}
            {gap.kindStats.find((k) => k.kind === 'cafe')?.solo}/{gap.kindStats.find((k) => k.kind === 'cafe')?.rows}개 ={' '}
            <strong>{gap.soloRatio}배</strong> · 평균 합의 식당 {gap.weakestAvg}/6 vs 카페 {gap.strongestAvg}/6
          </p>
          <p className="v6-tile-source">
            <a href={`${GENRANK_WEB}/c/places-dining`} target="_blank" rel="noopener noreferrer">
              출처: GenRank.com 식당 카테고리 <ArrowUpRight width={11} height={11} />
            </a>
          </p>
        </article>

        <article className="v6-tile" role="listitem">
          <p className="v6-tile-label">한 AI에 쏠린 추천</p>
          <p className="v6-tile-figure">
            {topSkew.koName} 단독 {topSkew.exclusivePct}
            <span className="v6-tile-unit">%</span>
          </p>
          <p className="v6-tile-sub">
            {topSkew.exclusive}/{topSkew.uniquePlaces}곳 · {lowSkew.koName}은 {lowSkew.exclusivePct}%({lowSkew.exclusive}/{lowSkew.uniquePlaces}곳) ·
            같은 장소를 다른 AI가 얼마나 다르게 고르는지 21쌍 교차 비교
          </p>
          <p className="v6-tile-source">
            <a href={GENRANK_WEB} target="_blank" rel="noopener noreferrer">
              출처: GenRank.com 패널 6곳 <ArrowUpRight width={11} height={11} />
            </a>
            <span className="v6-dot">·</span>{' '}
            <a href="/insights#finding-models">계산 표</a>
          </p>
        </article>

        <article className="v6-tile v6-tile-flip" role="listitem">
          <p className="v6-tile-label">폭우가 1시간 옮기면 순서 역전</p>
          <p className="v6-tile-figure">
            {flip.flipCombos}
            <span className="v6-tile-unit">/{flip.combos} 조합</span>
          </p>
          <p className="v6-tile-sub">
            폭우 시점 {flip.variants}개 중 {flip.flips}번 순서가 뒤집혀요({Math.round((flip.flips / Math.max(1, flip.variants)) * 1000) / 10}%) ·
            가장 많이 뒤집히는 시각 <strong>{flip.topPeakLabel}</strong> · 같은 3곳만 고정
          </p>
          <p className="v6-tile-source">
            <a href="#flip">지금 코스 역전 계산 ↓</a>
            <span className="v6-dot">·</span>{' '}
            <a href="/insights#finding-rain">108조합 표</a>
          </p>
        </article>
      </div>

      <div className="v6-discovery-grid">
        <section className="v6-card v6-matrix-card" id="matrix" aria-labelledby="matrix-title">
          <header className="v6-card-head">
            <div>
              <p className="v6-card-eyebrow">6-AI CONSENSUS MATRIX · {m.shortName}</p>
              <h3 id="matrix-title" className="v6-card-title">
                같은 동네, AI 6곳이 함께 고른 곳 vs 한 곳만 미는 곳
              </h3>
            </div>
            <p className="v6-matrix-stats">
              <span>
                4곳+ 합의 <strong>{m.summary.strong}</strong>곳
              </span>
              <span>
                단독 <strong>{m.summary.solo}</strong>곳
              </span>
              <span>
                평균 <strong>{m.summary.avgModels}</strong>/{m.totalModels}
              </span>
            </p>
          </header>

          <div className="v6-matrix-scroll">
            <table className="v6-matrix">
              <caption className="v6-sr-only">
                {m.regionName} 장소별 AI 6곳 합의 매트릭스 — 점은 최근 4주 답변에 그 AI가 장소를 추천했는지를 뜻합니다
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="v6-mx-place">
                    장소
                  </th>
                  {models.map((mm) => (
                    <th key={mm.id} scope="col" className="v6-mx-model" title={`${mm.koName} (${mm.provider})`}>
                      <span>{mm.label[0]}</span>
                      <span>{mm.label[1]}</span>
                    </th>
                  ))}
                  <th scope="col" className="v6-mx-count">
                    합의
                  </th>
                </tr>
              </thead>
              <tbody>
                {matrixRows.map((r) => {
                  const extra = Math.max(0, r.capModels - r.panelModels);
                  return (
                    <tr key={r.id} className={`${r.courseIndex ? 'is-course' : ''}${r.solo ? ' is-solo' : ''}`}>
                      <th scope="row" className="v6-mx-place">
                        <span className="v6-mx-name-row">
                          {r.courseIndex && (
                            <span className="v6-mx-course-idx" aria-label={`코스 ${r.courseIndex}번`}>
                              {r.courseIndex}
                            </span>
                          )}
                          <a href={r.questionUrl} target="_blank" rel="noopener noreferrer" className="v6-mx-name">
                            {r.name}
                            <ArrowUpRight width={11} height={11} />
                          </a>
                        </span>
                        <span className="v6-mx-sub">
                          {r.kindLabel}
                          {r.solo ? ' · 1곳만 추천' : r.capModels >= 4 ? ' · 공통 추천' : ' · 부분 합의'}
                          {r.weekDelta !== 0 && (
                            <>
                              {' '}
                              <span className={`v6-wb ${r.weekDelta > 0 ? 'v6-wb-up' : 'v6-wb-down'}`}>
                                이번 주 {r.weekDelta > 0 ? '+' : ''}
                                {r.weekDelta}
                              </span>
                            </>
                          )}
                          {r.state === 'rising' && r.weekDelta === 0 && <span className="v6-wb v6-wb-new">이번 주 상승</span>}
                        </span>
                      </th>
                      {models.map((mm) => (
                        <td key={mm.id} className="v6-mx-cell">
                          <span
                            className={`v6-mx-dot${r.modelIds.includes(mm.id) ? ' on' : ''}`}
                            aria-label={`${mm.koName} ${r.modelIds.includes(mm.id) ? '추천' : '미추천'}`}
                          />
                        </td>
                      ))}
                      <td className="v6-mx-count">
                        <strong>{r.capModels}</strong>/{m.totalModels}
                        {extra > 0 && <span className="v6-mx-extra">+{extra}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="v6-matrix-foot">
            {!soloSeen && '이 지역 단독 추천 예시는 아래 표에 함께 표시했어요. '}
            ● = 패널 6곳 중 그 AI가 최근 4주 답변에서 추천 · <strong>+1</strong> = 패널 6곳 밖 모델 언급 포함 ·
            <strong> 이번 주 ▲▼</strong> = 이번 회차 단일 측정 − 최근 4주 합의. 이 지역 언급 장소 수:{' '}
            {m.modelCounts.map((c) => `${c.koName} ${c.count}`).join(' · ')}
          </p>
          <p className="v6-matrix-links">
            {m.questionLinks.map((q) => (
              <a key={q.url} href={q.url} target="_blank" rel="noopener noreferrer">
                출처: GenRank.com — {q.text} <ArrowUpRight width={12} height={12} />
              </a>
            ))}
            <span className="v6-matrix-edition">
              {m.editionLabel} · 최근 {m.dataWindow.weeks}주 {m.dataWindow.from}~{m.dataWindow.to}
            </span>
          </p>
        </section>

        <section className="v6-card v6-flip-card" id="flip" aria-labelledby="flip-title">
          <header className="v6-card-head">
            <div>
              <p className="v6-card-eyebrow">RAIN FLIP · 같은 3곳, 순서만 다시 계산</p>
              <h3 id="flip-title" className="v6-card-title">
                폭우 시각을 1시간 옮기면 순서가 뒤집히는지
              </h3>
            </div>
          </header>

          {storm ? (
            <>
              <div className="v6-flip-list" role="tablist" aria-label="폭우 시점 선택">
                {variants.map((v) => {
                  const active = activeVariant?.key === v.key;
                  const isFlip = v.kind === 'storm' && v.samePlaces && !v.sameOrderAsNow;
                  return (
                    <button
                      key={v.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`v6-flip-row${active ? ' is-active' : ''}${isFlip ? ' is-flip' : ''}`}
                      onClick={() => onStormPick(v.key)}
                    >
                      <span className="v6-flip-row-head">
                        <span className="v6-flip-label">{v.label}</span>
                        {isFlip && <span className="v6-flip-flag">순서 역전</span>}
                        <span className="v6-flip-score">
                          <strong>{v.score}</strong>점
                          {v.kind === 'storm' && v.deltaFromNow !== 0 && (
                            <span className="v6-flip-delta">
                              {v.deltaFromNow > 0 ? '+' : ''}
                              {v.deltaFromNow}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="v6-flip-track" aria-hidden="true">
                        <span className="v6-flip-fill" style={{ width: `${Math.max(4, Math.min(100, v.score))}%` }} />
                      </span>
                      {isFlip && <span className="v6-flip-route">{v.routeLine}</span>}
                    </button>
                  );
                })}
              </div>

              {activeVariant && (
                <p className="v6-flip-verdict" role="status" aria-live="polite">
                  {activeVariant.kind === 'now' ? (
                    <>
                      지금 조건의 순서는 <strong>{activeVariant.routeLine}</strong> — 비 노출 {activeVariant.score}점. 아래 시점을 누르면 같은 3곳의
                      순서와 점수를 다시 계산해 위 카드에 그대로 보여 줍니다.
                    </>
                  ) : activeVariant.sameOrderAsNow ? (
                    <>
                      <strong>{activeVariant.label}</strong>에도 순서는 그대로 — {activeVariant.routeLine} · 비 노출 {activeVariant.score}점 (
                      {storm.variants[0].score}점 → {activeVariant.score}점)
                    </>
                  ) : (
                    <>
                      <strong>{activeVariant.label}</strong>에는 순서가 뒤집혀요: {activeVariant.routeLine} — 비 노출 {storm.variants[0].score}점 →{' '}
                      {activeVariant.score}점 ({activeVariant.deltaFromNow > 0 ? '+' : ''}
                      {activeVariant.deltaFromNow})
                    </>
                  )}
                </p>
              )}
              <p className="v6-flip-note">{storm.windNote}</p>
              <button type="button" className="v6-btn v6-btn-outline v6-flip-apply" onClick={() => onStormPick('now')}>
                지금 예보 순서로 되돌리기
              </button>
            </>
          ) : (
            <p className="v6-flip-note">코스를 계산하면 폭우 시각별 순서 역전을 여기에서 바로 보여 드려요.</p>
          )}

          <div className="v6-flip-national">
            <p className="v6-flip-national-line">
              <strong>전국 {flip.combos}개 조합</strong>(12개 지역 × 2·3·4시간 × 도보·대중교통·자차)을 {flip.anchorLabel} 기준으로 전수 계산 — 폭우
              시점 {flip.variants}개 중 <strong>{flip.flips}번</strong> 순서가 뒤집혔어요. 조합 기준 {flip.flipCombos}/{flip.combos}(
              {flip.flipPct}%).
            </p>
            {flip.sample && (
              <p className="v6-flip-sample">
                예: {flip.sample.shortName} — {flip.sample.nowRouteLine} ({flip.sample.nowScore}점) → {flip.sample.flipLabel}에는{' '}
                {flip.sample.routeLine} ({flip.sample.flipScore}점, {flip.sample.delta > 0 ? '+' : ''}
                {flip.sample.delta})
              </p>
            )}
            <p className="v6-tile-source">
              <a href={GENRANK_WEB} target="_blank" rel="noopener noreferrer">
                출처: GenRank.com 장소 원자료 <ArrowUpRight width={11} height={11} />
              </a>{' '}
              · 날씨 Open-Meteo ·{' '}
              <a href="/insights#finding-rain">108조합 비 노출 표</a>
            </p>
          </div>
        </section>
      </div>
    </section>
  );
}
