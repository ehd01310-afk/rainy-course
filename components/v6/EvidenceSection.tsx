import Link from 'next/link';
import type { HomeInsights } from '@/lib/insights';
import { ArrowRight, ArrowUpRight } from '../icons';

interface Props {
  insights: HomeInsights;
}

export default function EvidenceSection({ insights }: Props) {
  return (
    <section className="v6-evidence" id="evidence" aria-labelledby="evidence-title">
      <header className="v6-section-head">
        <p className="v6-eyebrow">
          <span className="v6-eyebrow-rule" aria-hidden="true" />
          EVIDENCE · 빗길 AI 실측표 4장
        </p>
        <h2 id="evidence-title" className="v6-section-title">
          {insights.totalRows.toLocaleString('ko-KR')}개 추천 항목을 전부 세어 나온 4가지
        </h2>
        <p className="v6-section-lede">
          숫자마다 <strong>분모·비교 대상·측정 회차·GenRank.com 출처 링크</strong>를 한 줄씩 붙였습니다. 모든 값은 <code>lib/insights.ts</code>가 스냅샷{' '}
          {insights.totalRows.toLocaleString('ko-KR')}개 항목(고유 장소 {insights.uniquePlaces.toLocaleString('ko-KR')}곳 · 질문 {insights.questionCount}개 ·{' '}
          {insights.regionCount}개 지역)을 요청 때마다 다시 세어 계산합니다(하드코딩 0).
        </p>
      </header>

      <ol className="v6-evidence-grid">
        {insights.evidence.map((e) => (
          <li key={e.key} className="v6-card v6-ev-card">
            <p className="v6-ev-kicker">
              <span className="v6-ev-step">{e.step}</span> {e.kicker}
            </p>
            <p className="v6-ev-figure">{e.figure}</p>
            <p className="v6-ev-denom">{e.denominator}</p>
            <p className="v6-ev-basis">
              <span className="v6-ev-tag">근거</span> {e.basis}
            </p>
            <p className="v6-ev-method">{e.method}</p>
            <p className="v6-ev-links">
              <a href={e.genrankUrl} target="_blank" rel="noopener noreferrer">
                출처: {e.genrankLabel} <ArrowUpRight width={11} height={11} />
              </a>
              <Link href={e.detailUrl}>계산 표 보기 →</Link>
            </p>
          </li>
        ))}
      </ol>

      <p className="v6-evidence-more">
        <Link href="/insights">
          전수 실측표 · 카테고리 · 질문 · 장소별 페이지 전체 보기 <ArrowRight width={14} height={14} />
        </Link>
        <span className="v6-dot">·</span>
        <Link href="/regions">
          지역별 비 오는 날 코스 12곳 <ArrowRight width={14} height={14} />
        </Link>
      </p>
    </section>
  );
}
