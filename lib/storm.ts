/**
 * 「우천 코스」 순서 역전 시뮬레이터 — 같은 3곳, 폭우 시점만 한 시간씩 옮겨 순서를 다시 계산한다
 * ------------------------------------------------------------------------------
 * 다른 날씨 추천 앱은 ‘갈 곳’을 고르지만, 우천 코스는 같은 AI 합의 3곳도 ‘어디부터 갈지’를 뒤집는다.
 * - 현재 코스의 장소 3곳을 그대로 잠그고(locked), 코스 안의 각 정시(17시·18시·19시 …)에 폭우가
 *   쏟아진다고 가정한 가상 예보(lib/weather.ts getStormForecast)로 lib/course.ts planCourse를 다시 돌린다.
 * - 장소는 하나도 바꾸지 않고 순서(1→2→3)와 비 노출 점수만 다시 계산하며, 모든 값은 요청 시점에 계산한다.
 */
import type { CoursePayload, RegionData, RiskReport, Transport, WeatherMode } from './types';
import { planCourse } from './course';
import { getStormForecast } from './weather';
import { findRegion } from './snapshot';
import { KST_OFFSET_MS, fmtHHMM, kstParts } from './time';

export interface StormStopView {
  index: number;
  placeId: string;
  kindLabel: string;
  name: string;
  startLabel: string;
  endLabel: string;
  pop: number;
  isPeak: boolean;
}

export interface StormVariant {
  key: string;
  /** 화면 칩 라벨 — '지금 예보' · '17시 폭우' */
  label: string;
  kind: 'now' | 'storm';
  /** 폭우 피크 시각 라벨 — '17시' (지금 예보는 null) */
  peakLabel: string | null;
  score: number;
  grade: RiskReport['grade'];
  gradeLabel: string;
  peakCovered: boolean;
  order: StormStopView[];
  routeLine: string;
  /** 지금 예보 점수 대비 차이 (음수 = 더 안전) */
  deltaFromNow: number;
  sameOrderAsNow: boolean;
  samePlaces: boolean;
}

export interface StormSim {
  courseKey: string;
  startLabel: string;
  endLabel: string;
  regionShort: string;
  hours: number;
  transportLabel: string;
  windNote: string;
  variants: StormVariant[];
  hasReversal: boolean;
  /** 폭우 시점을 옮겼을 때 순서가 뒤집힌 가장 큰 변화 한 줄 */
  summary: string;
}

function stopView(p: CoursePayload): StormStopView[] {
  return p.course.stops.map((s, i) => ({
    index: i + 1,
    placeId: s.place.id,
    kindLabel: s.kindLabel,
    name: s.place.name,
    startLabel: s.startLabel,
    endLabel: s.endLabel,
    pop: s.weather.pop,
    isPeak: s.weather.isPeak,
  }));
}

export function stormCourseKey(p: CoursePayload): string {
  return [
    p.params.region,
    p.params.hours,
    p.params.transport,
    p.params.seed,
    p.course.stops.map((s) => s.place.id).join(','),
  ].join('|');
}

function anchorFromStart(generatedAt: string, startMin: number): Date {
  const parts = kstParts(new Date(generatedAt));
  const utcMidnight = Date.UTC(parts.y, parts.mo - 1, parts.d) - KST_OFFSET_MS;
  return new Date(utcMidnight + startMin * 60000);
}

export interface BuildStormOptions {
  /** 라이브 API로 해석한 지역 데이터 (없으면 스냅샷) */
  region?: RegionData;
  /** 폭우 피크 시각을 직접 지정할 때 (KST 분). 기본은 코스 안의 정시 3개 */
  peakMinutes?: number[];
}

/**
 * 현재 코스(같은 3곳)를 고정한 채, 코스 안 정시마다 폭우가 온다고 가정하고
 * 순서와 비 노출 점수를 다시 계산한다.
 */
export function buildStormSim(payload: CoursePayload, opts: BuildStormOptions = {}): StormSim {
  const placeIds = payload.course.stops.map((s) => s.place.id);
  const nowOrder = placeIds.join('>');
  const nowScore = payload.risk.score;
  const startMin = payload.course.stops[0]?.startMin ?? 0;
  const hours = payload.params.hours;
  const transport: Transport = payload.params.transport;
  const mode: WeatherMode = payload.params.mode;
  const windowEnd = startMin + hours * 60;
  const startHour = Math.floor(startMin / 60) * 60;
  const baseTempC = payload.weather.now?.tempC ?? null;
  const anchor = anchorFromStart(payload.generatedAt, startMin);
  const region = opts.region ?? findRegion(payload.params.region);

  const nowVariant: StormVariant = {
    key: 'now',
    label: '지금 예보',
    kind: 'now',
    peakLabel: null,
    score: nowScore,
    grade: payload.risk.grade,
    gradeLabel: payload.risk.gradeLabel,
    peakCovered: payload.risk.peakCovered,
    order: stopView(payload),
    routeLine: payload.course.routeLine,
    deltaFromNow: 0,
    sameOrderAsNow: true,
    samePlaces: true,
  };

  // 코스 안의 정시 후보 (시작 다음 정시부터) — 시간 안에 들어오는 정시 최대 3개
  const allPeaks: number[] = [];
  for (let h = startHour + 60; h < windowEnd && allPeaks.length < 4; h += 60) allPeaks.push(h);
  const peaks = opts.peakMinutes
    ? opts.peakMinutes.filter((m) => m < windowEnd).slice(0, 4)
    : allPeaks.slice(0, 3);

  const storms: StormVariant[] = peaks.map((peakMin) => {
    const forecast = getStormForecast(anchor, peakMin, baseTempC);
    const planned = planCourse(forecast, {
      regionSlug: payload.params.region,
      region,
      hours,
      transport,
      mode,
      seed: payload.params.seed,
      replan: false,
      pins: {},
      avoid: [],
      locked: placeIds,
      now: anchor,
    });
    const order = planned.course.stops.map((s) => s.place.id);
    const samePlaces = order.slice().sort().join('>') === placeIds.slice().sort().join('>');
    const hourLabel = `${Math.floor((((peakMin % 1440) + 1440) % 1440) / 60)}시`;
    return {
      key: `storm-${fmtHHMM(peakMin).replace(':', '')}`,
      label: `${hourLabel} 폭우`,
      kind: 'storm' as const,
      peakLabel: hourLabel,
      score: planned.risk.score,
      grade: planned.risk.grade,
      gradeLabel: planned.risk.gradeLabel,
      peakCovered: planned.risk.peakCovered,
      order: stopView(planned),
      routeLine: planned.course.routeLine,
      deltaFromNow: planned.risk.score - nowScore,
      sameOrderAsNow: order.join('>') === nowOrder,
      samePlaces,
    };
  });

  const variants = [nowVariant, ...storms];
  const reversed = storms.filter((v) => v.samePlaces && !v.sameOrderAsNow);
  const hasReversal = reversed.length > 0;
  const strongest = [...reversed].sort((a, b) => Math.abs(b.deltaFromNow) - Math.abs(a.deltaFromNow))[0];
  const deltaWord = (d: number) => (d === 0 ? '변동 없음' : d > 0 ? `+${d}점` : `${d}점`);
  const summary = strongest
    ? `${strongest.label}에는 같은 3곳의 순서가 ‘${strongest.routeLine}’로 뒤집혀요 — 비 노출 ${nowScore}점 → ${strongest.score}점(${deltaWord(strongest.deltaFromNow)}).`
    : `${placeIds.length}곳 모두 순서가 그대로예요 — 폭우가 어느 정시에 와도 지금 순서가 가장 덜 젖어요.`;

  return {
    courseKey: stormCourseKey(payload),
    startLabel: payload.course.startLabel,
    endLabel: payload.course.endLabel,
    regionShort: payload.params.shortName,
    hours,
    transportLabel: payload.course.transportLabel,
    windNote: `실제 예보가 아니라 ${payload.params.shortName} ${payload.params.hours}시간 ${payload.course.transportLabel} 코스의 같은 3곳을 두고 정시마다 폭우 시점을 옮겨 본 가상 시나리오예요. 장소는 그대로, 순서와 비 노출 점수만 다시 계산합니다.`,
    variants,
    hasReversal,
    summary,
  };
}
