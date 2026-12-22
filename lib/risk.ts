import type { CourseLeg, CourseStop, RiskComponent, RiskReport } from './types';

export const RISK_STRONG_THRESHOLD = 4;

export interface RiskInput {
  shortName: string;
  hours: 2 | 3 | 4;
  totalMinutes: number;
  totalModels: number;
  stops: CourseStop[];
  legs: CourseLeg[];
  /** 코스 시간대 최대 강수확률 */
  maxPop: number;
  /** 최대 강수확률 시간대를 덮는 자리(0-based). 없으면 -1 */
  peakSlotIndex: number;
}

const WEIGHT_EXPOSURE = 0.45;
const WEIGHT_OUTDOOR = 0.2;
const WEIGHT_CONSENSUS = 0.35;
const PEAK_RELIEF = 5;

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function riskGrade(score: number): { grade: RiskReport['grade']; label: string } {
  if (score >= 70) return { grade: 'severe', label: '매우 높음' };
  if (score >= 50) return { grade: 'high', label: '높음' };
  if (score >= 30) return { grade: 'caution', label: '주의' };
  return { grade: 'safe', label: '안전' };
}

/**
 * 우천 리스크 스코어(비 노출 점수, 0~100 · 낮을수록 안전)
 *
 *   점수 = 0.45 × 이동 노출       (이동 구간 강수확률의 시간 가중 평균, 0~100)
 *        + 0.20 × 야외 시간 비율   (전체 코스 중 이동(실외) 시간 비율, 0~100)
 *        + 0.35 × 합의 부족        (1 − 세 곳 평균 AI 합의 수/6, 0~100)
 *        − 대피 보정               (최대 강수 시간대를 45분 이상 실내 체류가 덮으면 5점 감점)
 */
export function computeRisk(input: RiskInput): RiskReport {
  const { stops, legs, totalMinutes, totalModels, shortName, hours } = input;
  const legMinutes = legs.reduce((a, l) => a + l.minutes, 0);
  const legPopWeighted = legs.reduce((a, l) => a + l.pop * l.minutes, 0);
  const exposure = legMinutes > 0 ? Math.round(legPopWeighted / legMinutes) : 0;

  const outdoorPct = totalMinutes > 0 ? round1((legMinutes / totalMinutes) * 100) : 0;
  const indoorCoverPct = round1(100 - outdoorPct);
  const outdoorScore = Math.round(outdoorPct);

  const ratios = stops.map((s) => Math.min(s.place.models, totalModels) / totalModels);
  const meanRatio = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 0;
  const meanAgreementPct = Math.round(meanRatio * 100);
  const consensusLack = Math.round((1 - meanRatio) * 100);
  const avgModels = round1(stops.length ? stops.reduce((a, s) => a + Math.min(s.place.models, totalModels), 0) / stops.length : 0);

  const strongStops = stops.filter((s) => Math.min(s.place.models, totalModels) >= RISK_STRONG_THRESHOLD).length;
  const peakTarget = input.peakSlotIndex >= 0 ? stops[input.peakSlotIndex] : undefined;
  const peakCovered = input.maxPop >= 40 && !!peakTarget && peakTarget.dwellMin >= 45;
  const peakRelief = peakCovered ? PEAK_RELIEF : 0;

  const raw =
    WEIGHT_EXPOSURE * exposure + WEIGHT_OUTDOOR * outdoorScore + WEIGHT_CONSENSUS * consensusLack - peakRelief;
  const score = clamp(Math.round(raw), 0, 100);
  const { grade, label: gradeLabel } = riskGrade(score);

  const components: RiskComponent[] = [
    {
      key: 'exposure',
      label: '이동 노출',
      value: exposure,
      weight: WEIGHT_EXPOSURE,
      weighted: round1(WEIGHT_EXPOSURE * exposure),
      detail: legs.length
        ? `이동 ${legs.length}구간 ${legMinutes}분의 시간 가중 평균 강수확률 ${exposure}%`
        : '이동 구간 없음',
    },
    {
      key: 'outdoor',
      label: '야외 시간 비율',
      value: outdoorScore,
      weight: WEIGHT_OUTDOOR,
      weighted: round1(WEIGHT_OUTDOOR * outdoorScore),
      detail: `전체 ${totalMinutes}분 중 이동 ${legMinutes}분 — 실내 체류 커버율 ${indoorCoverPct}%`,
    },
    {
      key: 'consensus',
      label: '합의 부족',
      value: consensusLack,
      weight: WEIGHT_CONSENSUS,
      weighted: round1(WEIGHT_CONSENSUS * consensusLack),
      detail: `세 곳 평균 AI 합의 ${avgModels}/${totalModels}곳 (합의 신뢰도 ${meanAgreementPct}%)`,
    },
  ];

  const parts: string[] = [
    `0.45×${exposure}`,
    `0.20×${outdoorScore}`,
    `0.35×${consensusLack}`,
  ];
  if (peakRelief) parts.push(`−${peakRelief}`);
  const formula = `${parts.join(' + ').replace(' + −', ' − ')} = ${clamp(Math.round(raw), 0, 100)}`;

  return {
    score,
    grade,
    gradeLabel,
    summary: `${shortName} ${hours}시간 · 비 노출 ${score}/100 · AI ${totalModels}곳 중 ${RISK_STRONG_THRESHOLD}곳 이상 합의 장소 ${strongStops}곳`,
    components,
    strongStops,
    stopCount: stops.length,
    totalModels,
    strongThreshold: RISK_STRONG_THRESHOLD,
    legMinutes,
    outdoorPct,
    indoorCoverPct,
    meanAgreementPct,
    peakCovered,
    peakRelief,
    peakPop: input.maxPop,
    formula,
    formulaNote: peakRelief
      ? `최대 강수확률 ${input.maxPop}% 시간대를 45분 이상 실내 체류가 덮어 대피 보정 −${peakRelief}점을 적용했습니다.`
      : '점수가 낮을수록 비를 덜 맞습니다. 0~29 안전 · 30~49 주의 · 50~69 높음 · 70~100 매우 높음.',
  };
}
