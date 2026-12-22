import type { RiskReport } from '@/lib/types';
import { Copy, TextLines } from './icons';

interface Props {
  risk: RiskReport;
  /** 공유용 한 장 대피 리포트 문구 (없으면 카드 미리보기만 표시) */
  shareLine?: string;
  editionLabel?: string | null;
  onCopyReport?: () => void;
  copied?: boolean;
}

export default function RiskCard({ risk: r, shareLine, editionLabel, onCopyReport, copied = false }: Props) {
  return (
    <section className={`risk risk-${r.grade}`} id="risk" aria-labelledby="risk-title">
      <header className="risk-head">
        <div>
          <p className="eyebrow">
            RAIN EXPOSURE SCORE <span className="meta-dot">·</span> 우천 리스크 스코어
          </p>
          <h3 id="risk-title" className="section-title">
            {`비 노출 ${r.score}/100`}{' '}
            <span className={`risk-grade risk-grade-${r.grade}`}>{r.gradeLabel}</span>
          </h3>
          <p className="risk-lede">
            이 코스에서 비를 맞을 위험을 <strong>0~100점</strong>으로 계산했습니다. <strong>낮을수록 안전</strong>해요. 이동 구간 강수확률 ·
            실내 체류 커버율 · AI 합의 신뢰도를 투명한 수식으로 합산합니다.
          </p>
        </div>
        <div className="risk-dial" aria-hidden="true">
          <span className="risk-dial-num">{r.score}</span>
          <span className="risk-dial-unit">/100</span>
        </div>
      </header>

      <div
        className="risk-scale"
        role="img"
        aria-label={`비 노출 점수 ${r.score}점, 100점 만점에 ${r.gradeLabel}`}
      >
        <div className="risk-scale-track">
          <span className="rs-seg rs-safe" />
          <span className="rs-seg rs-caution" />
          <span className="rs-seg rs-high" />
          <span className="rs-seg rs-severe" />
          <span className="risk-marker" style={{ left: `${Math.max(0, Math.min(100, r.score))}%` }} />
        </div>
        <div className="risk-scale-labels">
          <span>0 안전</span>
          <span>30 주의</span>
          <span>50 높음</span>
          <span>70 매우 높음</span>
          <span>100</span>
        </div>
      </div>

      <ul className="risk-parts">
        {r.components.map((comp) => (
          <li key={comp.key}>
            <div className="risk-part-head">
              <span className="risk-part-label">
                {comp.label} <small>× {comp.weight.toFixed(2)}</small>
              </span>
              <span className="risk-part-num">
                {comp.value} <span className="meta-dot">→</span> {comp.weighted}점
              </span>
            </div>
            <div className="risk-part-bar" aria-hidden="true">
              <span style={{ width: `${Math.max(2, Math.min(100, comp.value))}%` }} />
            </div>
            <p className="risk-part-detail">{comp.detail}</p>
          </li>
        ))}
      </ul>

      <div className="risk-formula">
        <p>
          <span className="risk-formula-tag">계산식</span> {r.formula}
        </p>
        <p className="risk-formula-note">{r.formulaNote}</p>
      </div>

      {shareLine && (
        <div className="evac-card" id="evac-report">
          <p className="eyebrow">SHARE CARD · 한 장 대피 리포트</p>
          <p className="evac-line">{shareLine}</p>
          <p className="evac-sub">
            이동 {r.legMinutes}분 · 실내 체류 커버율 {r.indoorCoverPct}% · 평균 AI 합의 {r.meanAgreementPct}%
            {editionLabel ? ` · ${editionLabel} GenRank.com` : ''}
          </p>
          {onCopyReport && (
            <div className="evac-actions">
              <button type="button" className="btn-outline" onClick={onCopyReport}>
                {copied ? <TextLines width={15} height={15} /> : <Copy width={15} height={15} />}
                <span>{copied ? '대피 리포트 복사됨' : '대피 리포트 복사 (텍스트 + 링크)'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
