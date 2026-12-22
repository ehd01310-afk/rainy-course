import type { ConsensusGap, ConsensusPlaceRef, NationalConsensus } from '@/lib/types';
import { ArrowUpRight } from './icons';

interface Props {
  consensus: ConsensusGap;
  /** 전국 12개 지역 실측 — 홈에서는 합의 격차 섹션 첫 줄에 전국 헤드라인을 함께 보여 준다 */
  national?: NationalConsensus;
}

function rankText(p: ConsensusPlaceRef): string {
  return p.avgRank != null ? ` · 평균 ${p.avgRank}위` : '';
}

function modelsText(p: ConsensusPlaceRef): string {
  return p.capModels !== p.models ? `${p.capModels}곳(원자료 ${p.models})` : `${p.capModels}곳`;
}

export default function ConsensusPanel({ consensus: c, national }: Props) {
  const { all } = c;
  const windowText =
    c.dataWindow.from && c.dataWindow.to ? `${c.dataWindow.from}~${c.dataWindow.to} · 최근 ${c.dataWindow.weeks}주` : `최근 ${c.dataWindow.weeks}주`;
  const nCafe = national?.categories.find((row) => row.kind === 'cafe');
  const nDining = national?.categories.find((row) => row.kind === 'dining');

  return (
    <section className="consensus" id="consensus" aria-labelledby="consensus-title">
      {national && (
        <p className="consensus-national">
          <strong>
            전국 {national.regionCount}개 지역 {national.all.total.toLocaleString('ko-KR')}곳 실측:
          </strong>{' '}
          AI {national.totalModels}곳 중 {national.strongThreshold}곳 이상 공통 추천 <strong>{national.all.strongPct.toFixed(1)}%({national.all.strong}곳)</strong> vs 단독 추천{' '}
          <strong>{national.all.soloPct.toFixed(1)}%({national.all.solo}곳)</strong>
          {nCafe && nDining && (
            <>
              {' '}
              — 식당 평균 {nDining.avgModels.toFixed(1)}곳 · 카페 평균 {nCafe.avgModels.toFixed(1)}곳
            </>
          )}{' '}
          <span className="meta-dot">·</span> {national.editionLabel} <span className="meta-dot">·</span> 출처: GenRank.com
        </p>
      )}
      <header className="consensus-head">
        <p className="eyebrow">
          AI CONSENSUS GAP <span className="meta-dot">·</span> {c.shortName}
        </p>
        <h3 id="consensus-title" className="section-title">
          {`AI ${c.totalModels}곳 합의 격차 분석`}
        </h3>
        <p className="consensus-lede">
          {c.regionName}의 질문 {c.questions}개 · 장소 {c.places}곳(각 질문 상위 24곳)을 <strong>AI {c.totalModels}곳 중 몇 곳이 함께
          언급했는지</strong>로 나눠 본 결과입니다. 4곳 이상이 함께 추천한 곳은 <strong>교차 검증된 공통 추천</strong>, 1곳만 언급한 곳은{' '}
          <strong>편향·단독 추천</strong>으로 봅니다.
        </p>
      </header>

      <div className="consensus-stats">
        <div className="cstat cstat-strong">
          <p className="cstat-label">공통 추천 <span>AI {c.strongThreshold}~{c.totalModels}곳</span></p>
          <p className="cstat-value">
            {all.strong}
            <small>곳</small>
          </p>
          <p className="cstat-sub">전체의 {all.strongPct}%</p>
        </div>
        <div className="cstat">
          <p className="cstat-label">부분 합의 <span>2~3곳</span></p>
          <p className="cstat-value">
            {all.partial}
            <small>곳</small>
          </p>
          <p className="cstat-sub">전체의 {all.partialPct}%</p>
        </div>
        <div className="cstat">
          <p className="cstat-label">단독 추천 <span>1곳만</span></p>
          <p className="cstat-value">
            {all.solo}
            <small>곳</small>
          </p>
          <p className="cstat-sub">전체의 {all.soloPct}%</p>
        </div>
        <div className="cstat">
          <p className="cstat-label">평균 합의 AI 수</p>
          <p className="cstat-value">
            {all.avgModels}
            <small>/{c.totalModels}곳</small>
          </p>
          <p className="cstat-sub">합의도 {all.agreementPct}%</p>
        </div>
      </div>

      <div className="consensus-stack" role="img" aria-label={`공통 추천 ${all.strongPct}%, 부분 합의 ${all.partialPct}%, 단독 추천 ${all.soloPct}%`}>
        <span className="cs-strong" style={{ width: `${Math.max(all.strongPct, 0)}%` }} />
        <span className="cs-partial" style={{ width: `${Math.max(all.partialPct, 0)}%` }} />
        <span className="cs-solo" style={{ width: `${Math.max(all.soloPct, 0)}%` }} />
      </div>
      <p className="consensus-gap">
        <strong>{c.shortName}의 격차:</strong> {c.strongest.label}는 평균 <strong>{c.strongest.avgModels}곳</strong>이 합의해 가장 강하고,{' '}
        {c.weakest.label}는 평균 <strong>{c.weakest.avgModels}곳</strong>(단독 추천 {c.weakest.soloPct}%)으로 가장 갈립니다 — 평균 합의 격차{' '}
        <strong>{c.gapPp}곳</strong>.
      </p>

      <div className="consensus-table-wrap">
        <table className="consensus-table">
          <caption className="sr-only">{c.regionName} 카테고리별 AI 합의 강도</caption>
          <thead>
            <tr>
              <th scope="col">카테고리</th>
              <th scope="col" className="col-q">질문</th>
              <th scope="col">분석 장소</th>
              <th scope="col">{c.strongThreshold}곳+ 합의</th>
              <th scope="col">단독 1곳</th>
              <th scope="col">평균 합의 AI</th>
            </tr>
          </thead>
          <tbody>
            {c.categories.map((row) => (
              <tr key={row.kind} className={row.kind === c.strongest.kind ? 'row-strongest' : row.kind === c.weakest.kind ? 'row-weakest' : ''}>
                <th scope="row">{row.label}</th>
                <td className="col-q">{row.questions}</td>
                <td>{row.total}</td>
                <td>
                  {row.strong}곳 <span className="cell-sub">({row.strongPct}%)</span>
                </td>
                <td>
                  {row.solo}곳 <span className="cell-sub">({row.soloPct}%)</span>
                </td>
                <td>
                  <span className="cell-bar" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (row.avgModels / c.totalModels) * 100)}%` }} />
                  </span>
                  {row.avgModels}/{c.totalModels}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="consensus-lists">
        <div>
          <h4 className="consensus-h4">
            {`${c.strongThreshold}곳 이상이 함께 추천한 장소`} <span className="h4-count">{`${c.topConsensus.length}곳`}</span>
          </h4>
          {c.topConsensus.length ? (
            <ul className="consensus-places">
              {c.topConsensus.map((p) => (
                <li key={`${p.id}-${p.categoryKey}`}>
                  <div className="cp-main">
                    <span className="cp-name">{p.name}</span>
                    <span className="cp-tag">{p.categoryLabel}</span>
                  </div>
                  <p className="cp-meta">
                    AI {c.totalModels}곳 중 {modelsText(p)} · 4주 {p.mentions}회 언급{rankText(p)} ·{' '}
                    <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                      출처: GenRank.com <ArrowUpRight width={12} height={12} />
                    </a>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="consensus-empty">이 지역에서는 4곳 이상이 함께 추천한 장소가 아직 없습니다.</p>
          )}
        </div>

        <div>
          <h4 className="consensus-h4">
            편향·단독 추천 예시 <span className="h4-count">1곳만 언급</span>
          </h4>
          {c.soloExamples.length ? (
            <ul className="consensus-places consensus-solo">
              {c.soloExamples.map((p) => (
                <li key={`${p.id}-${p.categoryKey}`}>
                  <div className="cp-main">
                    <span className="cp-name">{p.name}</span>
                    <span className="cp-tag">{p.categoryLabel}</span>
                  </div>
                  <p className="cp-meta">
                    AI 1곳만 언급 · 4주 {p.mentions}회{rankText(p)} ·{' '}
                    <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                      출처: GenRank.com <ArrowUpRight width={12} height={12} />
                    </a>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="consensus-empty">이 지역에는 단독 추천 장소가 없습니다.</p>
          )}
        </div>
      </div>

      <details className="consensus-method">
        <summary>
          <span className="eyebrow">HOW IT IS CALCULATED</span> 계산식과 원천 질문 {c.questionLinks.length}개 보기
        </summary>
        <div className="consensus-method-body">
          <p>{c.methodology}</p>
          <ol>
            <li>
              공통 추천 비율 = AI {c.strongThreshold}곳 이상 언급 장소 수 ÷ 분석 장소 수 = {all.strong} ÷ {all.total} = {all.strongPct}%
            </li>
            <li>
              단독 추천 비율 = AI 1곳만 언급 장소 수 ÷ 분석 장소 수 = {all.solo} ÷ {all.total} = {all.soloPct}%
            </li>
            <li>
              평균 합의 AI 수 = Σ(장소별 최근 4주 언급 AI 수) ÷ 분석 장소 수 = {all.avgModels}곳 / {c.totalModels}곳 (합의도 {all.agreementPct}%)
            </li>
            <li>카테고리별 격차 = 가장 강한 카테고리 평균 − 가장 약한 카테고리 평균 = {c.strongest.avgModels} − {c.weakest.avgModels} = {c.gapPp}곳</li>
          </ol>
          <ul className="consensus-qlinks">
            {c.questionLinks.map((q) => (
              <li key={q.key}>
                <a href={q.url} target="_blank" rel="noopener noreferrer">
                  {q.text} — 출처: GenRank.com <ArrowUpRight width={12} height={12} />
                </a>{' '}
                <span className="cell-sub">
                  전체 {q.entityCount}곳 집계 · {q.modelsAgreeing}곳 AI 합의
                </span>
              </li>
            ))}
          </ul>
          <p className="consensus-source">
            기준: <strong>{c.editionLabel}</strong> · {windowText} · 출처:{' '}
            <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer">
              {c.source}
            </a>
          </p>
        </div>
      </details>
    </section>
  );
}
