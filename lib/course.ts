import type {
  CourseLeg,
  CoursePayload,
  CourseStop,
  ForecastView,
  Kind,
  Place,
  QuestionData,
  RegionData,
  StopAlternative,
  Transport,
  WeatherHourStrip,
  WeatherHourView,
  WeatherMode,
  WeatherWindowSummary,
} from './types';
import { getSnapshot, findRegion } from './snapshot';
import { DINING_KEYS, KIND_LABEL, MEAL_LABEL, TRANSPORT_BUFFER, TRANSPORT_LABEL, modelKo } from './labels';
import { addDaysYmd, fmtHHMM, fmtHourKR, kstParts } from './time';
import { weatherKo } from './weather';
import { computeRisk } from './risk';
import { computeRegionConsensus } from './consensus';
import { buildRegionMatrix, weekStateOf } from './matrix';

export class CourseInputError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export interface PlanOptions {
  regionSlug: string;
  /** lib/service.ts 가 라이브 API 우선으로 해석한 지역 데이터 (없으면 스냅샷) */
  region?: RegionData;
  hours: 2 | 3 | 4;
  transport: Transport;
  mode: WeatherMode;
  seed: number;
  replan: boolean;
  /** 위치(0..2) → 강제할 장소 id */
  pins: Record<number, string>;
  /** 고르지 않을 장소 id (한 곳 바꾸기) */
  avoid: string[];
  /**
   * 이 장소 id들은 반드시 쓴다 — 가상 폭우 시뮬레이터가 ‘같은 3곳, 순서만 다시 계산’할 때 사용.
   * 유형(카페·식당·스터디카페)별로 먼저 나온 id부터 자리에 배정하고, 순서(6가지 순열)는 날씨로 다시 고른다.
   */
  locked?: string[];
  now: Date;
}

interface Candidate {
  place: Place;
  question: QuestionData;
  kind: Kind;
  label: string;
}

interface TimelineSlot {
  baseIdx: number;
  kind: Kind;
  start: number;
  end: number;
  dwell: number;
}

interface TimelineLeg {
  start: number;
  end: number;
  minutes: number;
}

interface IntervalStats {
  pop: number;
  peakPop: number;
  tempC: number;
  code: number;
  text: string;
}

// 장소 유형별 체류 비중 — 스터디카페(오래 머묾) > 식사 > 카페
const WEIGHT_3H: Record<Kind, number> = { cafe: 0.8, dining: 1.05, study: 1.3 };
const WEIGHT_2H: Record<Kind, number> = { cafe: 0.9, dining: 1.1, study: 1.0 };

function intervalStats(hours: WeatherHourView[], a: number, b: number): IntervalStats {
  let wSum = 0;
  let popSum = 0;
  let tempSum = 0;
  let peakPop = 0;
  let code = 3;
  let maxOverlap = 0;
  for (const h of hours) {
    const s = h.startMin;
    const e = h.startMin + 60;
    const ov = Math.min(b, e) - Math.max(a, s);
    if (ov <= 0) continue;
    wSum += ov;
    popSum += h.pop * ov;
    tempSum += h.tempC * ov;
    if (h.pop > peakPop) peakPop = h.pop;
    if (ov > maxOverlap) {
      maxOverlap = ov;
      code = h.code;
    }
  }
  if (!wSum) return { pop: 0, peakPop: 0, tempC: 10, code: 3, text: weatherKo(3) };
  return {
    pop: Math.round(popSum / wSum),
    peakPop,
    tempC: Math.round((tempSum / wSum) * 10) / 10,
    code,
    text: weatherKo(code),
  };
}

function allocateDwell(weights: number[], total: number): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / sum);
  const rounded = raw.map((x) => Math.max(15, Math.round(x / 5) * 5));
  let diff = total - rounded.reduce((a, b) => a + b, 0);
  // 5분 단위로 맞춰 합계를 정확히 total 로 만든다
  let guard = 0;
  while (diff > 0 && guard < 100) {
    let best = 0;
    for (let i = 1; i < rounded.length; i++) if (raw[i] - rounded[i] > raw[best] - rounded[best]) best = i;
    rounded[best] += 5;
    diff -= 5;
    guard++;
  }
  while (diff < 0 && guard < 200) {
    let best = -1;
    for (let i = 0; i < rounded.length; i++) {
      if (rounded[i] <= 15) continue;
      if (best < 0 || rounded[i] - raw[i] > rounded[best] - raw[best]) best = i;
    }
    if (best < 0) break;
    rounded[best] -= 5;
    diff += 5;
    guard++;
  }
  return rounded;
}

function pickMealTarget(windowStart: number, windowEnd: number): { type: '점심' | '저녁'; minute: number } | null {
  const lunch = { s: 11 * 60 + 30, e: 13 * 60 + 30, target: 12 * 60 + 30 };
  const dinner = { s: 17 * 60 + 30, e: 19 * 60 + 30, target: 18 * 60 + 30 };
  for (const [type, w] of [
    ['점심', lunch],
    ['저녁', dinner],
  ] as const) {
    const overlap = Math.min(windowEnd, w.e) - Math.max(windowStart, w.s);
    if (overlap >= 20) {
      const lo = windowStart + 25;
      const hi = Math.max(lo, windowEnd - 25);
      return { type, minute: Math.min(hi, Math.max(lo, w.target)) };
    }
  }
  return null;
}

function candidatesFromQuestion(q: QuestionData, kind: Kind, label: string): Candidate[] {
  return (q.places ?? []).map((place) => ({ place, question: q, kind, label }));
}

function getAllDiningQuestions(region: RegionData): QuestionData[] {
  const list: QuestionData[] = [];
  for (const k of DINING_KEYS) if (region.questions[k]) list.push(region.questions[k]);
  if (region.questions['places-dining']) list.push(region.questions['places-dining']);
  return list;
}

function toAlternative(c: Candidate): StopAlternative {
  return {
    id: c.place.id,
    name: c.place.name,
    models: c.place.models,
    mentions: c.place.mentions,
    avgRank: c.place.avgRank,
    label: c.label,
    questionSlug: c.question.slug,
    questionText: c.question.text,
    genrankUrl: c.question.url,
  };
}

export function planCourse(forecast: ForecastView, opts: PlanOptions): CoursePayload {
  const snapshot = getSnapshot();
  // 장소 데이터: lib/service.ts 가 넘긴 라이브 우선 지역(스냅샷 폴백 포함). 없으면 스냅샷 직접 조회.
  const region = opts.region ?? findRegion(opts.regionSlug);
  if (!region) throw new CourseInputError('UNKNOWN_REGION', `알 수 없는 지역입니다: ${opts.regionSlug}`);

  const cafeQ = region.questions['places-cafes'];
  const studyQ = region.questions['places-study-cafes'];
  const diningList = DINING_KEYS.map((k) => region.questions[k]).filter(Boolean) as QuestionData[];
  if (!cafeQ || !studyQ || !diningList.length) {
    throw new CourseInputError('NO_DATA', '이 지역의 장소 데이터가 부족합니다.');
  }
  const cuisineIdx = opts.seed % diningList.length;
  const diningQ = diningList[cuisineIdx];
  const indexShift = Math.floor(opts.seed / diningList.length);

  const cafePool = candidatesFromQuestion(cafeQ, 'cafe', '카페');
  const studyPool = candidatesFromQuestion(studyQ, 'study', '스터디카페');
  const diningPool = candidatesFromQuestion(diningQ, 'dining', diningQ.label);

  const nowParts = kstParts(opts.now);
  const nowMin = nowParts.h * 60 + nowParts.mi;
  const startMin = Math.ceil(nowMin / 5) * 5;
  const buffer = TRANSPORT_BUFFER[opts.transport];
  const totalMinutes = opts.hours * 60;
  const dwellTotal = totalMinutes - 2 * buffer;

  const baseKinds: Kind[] = opts.hours === 2 ? ['cafe', 'dining', 'cafe'] : ['cafe', 'dining', 'study'];
  const baseWeights = baseKinds.map((k) => (opts.hours === 2 ? WEIGHT_2H[k] : WEIGHT_3H[k]));
  const dwellByBase = allocateDwell(baseWeights, dwellTotal);
  const baseSeq = baseKinds.join('>');

  const buildTimeline = (order: number[]) => {
    let cur = startMin;
    const slots: TimelineSlot[] = [];
    const legs: TimelineLeg[] = [];
    order.forEach((bi, pos) => {
      const dwell = dwellByBase[bi];
      slots.push({ baseIdx: bi, kind: baseKinds[bi], start: cur, end: cur + dwell, dwell });
      cur += dwell;
      if (pos < order.length - 1) {
        legs.push({ start: cur, end: cur + buffer, minutes: buffer });
        cur += buffer;
      }
    });
    return { slots, legs };
  };

  const windowStart = startMin;
  const windowEnd = startMin + totalMinutes;
  const mealTarget = pickMealTarget(windowStart, windowEnd);

  // 코스 시간대에서 강수확률이 가장 높은 시간 (순서 점수에 사용)
  const windowHours = forecast.hours.filter((h) => h.startMin < windowEnd && h.startMin + 60 > windowStart);
  let peakHour: WeatherHourView | null = null;
  for (const h of windowHours) {
    if (!peakHour || h.pop > peakHour.pop) peakHour = h;
  }

  // 6가지 순서를 날씨(강수확률)·식사 시간·자연스러운 흐름으로 점수화
  const rawPerms: number[][] = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const seen = new Set<string>();
  const perms: number[][] = [];
  for (const p of rawPerms) {
    const key = p.map((i) => baseKinds[i]).join('>');
    if (seen.has(key)) continue;
    seen.add(key);
    perms.push(p);
  }

  const scoreOrder = (order: number[]): number => {
    const { slots, legs } = buildTimeline(order);
    let score = 0;
    for (const s of slots) {
      const st = intervalStats(forecast.hours, s.start, s.end);
      score += s.dwell * Math.pow(st.pop / 100, 2) * 0.6;
    }
    // 비가 가장 집중되는 1시간을 가장 오래 머무는 곳이 덮도록
    if (peakHour) {
      const ps = peakHour.startMin;
      let coverIdx = -1;
      let coverOv = 0;
      slots.forEach((s, i) => {
        const ov = Math.min(s.end, ps + 60) - Math.max(s.start, ps);
        if (ov > coverOv) {
          coverOv = ov;
          coverIdx = i;
        }
      });
      if (coverIdx >= 0) score += slots[coverIdx].dwell * 1.6 * (peakHour.pop / 100);
    }
    // 이동 구간(유일하게 밖에 있는 시간)은 비가 덜 오는 쪽으로
    for (const l of legs) {
      const st = intervalStats(forecast.hours, l.start, l.end);
      score -= (st.pop / 100) * l.minutes * 2.0;
    }
    if (mealTarget) {
      const pos = slots.findIndex((s) => s.kind === 'dining');
      const mid = (slots[pos].start + slots[pos].end) / 2;
      score -= Math.abs(mid - mealTarget.minute) * 1.5;
    }
    const seq = slots.map((s) => s.kind).join('>');
    if (seq === baseSeq) score += 8;
    if (slots[slots.length - 1].kind !== 'dining') score += 2;
    if (slots[0].kind === 'dining' && !(mealTarget && mealTarget.type === '점심')) score -= 3;
    return score;
  };

  let bestOrder = perms[0];
  let bestScore = -Infinity;
  for (const p of perms) {
    const sc = scoreOrder(p);
    if (sc > bestScore + 1e-9) {
      bestScore = sc;
      bestOrder = p;
    }
  }
  const timeline = buildTimeline(bestOrder);

  // 순서가 정해지면 자리마다 장소 고르기
  const usedIds = new Set<string>();
  const avoidSet = new Set(opts.avoid);
  const chosen: { candidate: Candidate; pool: Candidate[]; startIdx: number }[] = [];

  // 같은 3곳 고정(가상 폭우 시뮬레이터) — 유형별로 잠근 장소 id를 모아 둔다
  const lockedByKind: Record<Kind, string[]> = { cafe: [], dining: [], study: [] };
  if (opts.locked && opts.locked.length) {
    for (const id of opts.locked) {
      if (cafePool.some((c) => c.place.id === id)) lockedByKind.cafe.push(id);
      else if (studyPool.some((c) => c.place.id === id)) lockedByKind.study.push(id);
      else if (getAllDiningQuestions(region).some((q) => (q.places ?? []).some((pl) => pl.id === id))) lockedByKind.dining.push(id);
    }
  }

  const findPinned = (kind: Kind, id: string): Candidate | undefined => {
    if (kind === 'cafe') return cafePool.find((c) => c.place.id === id);
    if (kind === 'study') return studyPool.find((c) => c.place.id === id);
    for (const q of getAllDiningQuestions(region)) {
      const p = (q.places ?? []).find((pl) => pl.id === id);
      if (p) return { place: p, question: q, kind: 'dining', label: MEAL_LABEL[q.key] ?? q.label };
    }
    return undefined;
  };

  timeline.slots.forEach((slot, pos) => {
    const kind = slot.kind;
    let pool: Candidate[];
    let startIdx: number;
    if (kind === 'cafe') {
      const cafeOrdinal = timeline.slots.slice(0, pos).filter((s) => s.kind === 'cafe').length;
      pool = cafePool;
      startIdx = opts.hours === 2 ? indexShift + cafeOrdinal : indexShift;
    } else if (kind === 'study') {
      pool = studyPool;
      startIdx = indexShift;
    } else {
      pool = diningPool;
      startIdx = indexShift;
    }

    const lockedId = lockedByKind[kind].find((id) => !usedIds.has(id));
    if (lockedId) {
      const lock = findPinned(kind, lockedId);
      if (lock) {
        chosen.push({ candidate: lock, pool, startIdx });
        usedIds.add(lock.place.id);
        return;
      }
    }

    const pinnedId = opts.pins[pos];
    if (pinnedId) {
      const pin = findPinned(kind, pinnedId);
      if (pin) {
        chosen.push({ candidate: pin, pool, startIdx });
        usedIds.add(pin.place.id);
        return;
      }
    }

    let idx = ((startIdx % pool.length) + pool.length) % pool.length;
    let picked: Candidate | null = null;
    for (let t = 0; t < pool.length; t++) {
      const c = pool[idx];
      if (!avoidSet.has(c.place.id) && !usedIds.has(c.place.id)) {
        picked = c;
        break;
      }
      idx = (idx + 1) % pool.length;
    }
    if (!picked) {
      // avoid까지 무시하고 겹치지 않는 곳이라도 고른다
      for (let t = 0; t < pool.length; t++) {
        const c = pool[(startIdx + t) % pool.length];
        if (!usedIds.has(c.place.id)) {
          picked = c;
          break;
        }
      }
    }
    picked = picked ?? pool[startIdx % pool.length];
    chosen.push({ candidate: picked, pool, startIdx });
    usedIds.add(picked.place.id);
  });

  const totalModels = snapshot.meta.panel.totalModels || 6;
  const panelIdList = snapshot.meta.panel.models.map((m) => m.id);
  const panelIdSet = new Set(panelIdList);
  // 시간대에서 강수확률이 가장 높은 1시간을 덮는 자리(최대 겹침)
  const peakSlotIndex = (() => {
    if (!peakHour) return -1;
    let best = -1;
    let bestOv = 0;
    timeline.slots.forEach((s, i) => {
      const ov = Math.min(s.end, peakHour!.startMin + 60) - Math.max(s.start, peakHour!.startMin);
      if (ov > bestOv) {
        bestOv = ov;
        best = i;
      }
    });
    return best;
  })();
  const maxPop = windowHours.reduce((m, h) => Math.max(m, h.pop), 0);
  const temps = windowHours.map((h) => h.tempC);
  const minTemp = temps.length ? Math.round(Math.min(...temps) * 10) / 10 : null;
  const maxTemp = temps.length ? Math.round(Math.max(...temps) * 10) / 10 : null;
  const peakLabel = peakHour ? `${fmtHourKR(peakHour.startMin)}–${fmtHourKR(peakHour.startMin + 60)}` : null;

  const stops: CourseStop[] = timeline.slots.map((slot, pos) => {
    const { candidate: c, pool, startIdx } = chosen[pos];
    const st = intervalStats(forecast.hours, slot.start, slot.end);
    const isPeak = pos === peakSlotIndex && !!peakHour && peakHour.pop >= 40;
    const kindLabel = c.kind === 'dining' ? MEAL_LABEL[c.question.key] ?? c.question.label ?? '식사' : c.kind === 'study' ? '스터디카페' : '카페';
    const query = `${region.shortName} ${c.place.name}`;
    const avgText = c.place.avgRank != null ? ` · 평균 ${c.place.avgRank}위` : '';
    const note = isPeak
      ? `강수확률 ${st.pop}% — 비가 집중되는 시간도 이곳에서 보내요`
      : st.pop >= 55
        ? `강수확률 ${st.pop}% — 실내에서 비를 피해요`
        : st.pop >= 30
          ? `강수확률 ${st.pop}% — 가벼운 비 가능성, 실내 체류`
          : `강수확률 ${st.pop}% — 이동하기 좋은 시간대`;
    // 대안: 고른 곳 다음 순번부터 5곳
    const alternatives: StopAlternative[] = [];
    const n = pool.length;
    let curIdx = pool.findIndex((x) => x.place.id === c.place.id);
    if (curIdx < 0) curIdx = ((startIdx % n) + n) % n;
    for (let k = 1; k <= n && alternatives.length < 5; k++) {
      const alt = pool[(curIdx + k) % n];
      if (alt.place.id === c.place.id || usedIds.has(alt.place.id)) continue;
      alternatives.push(toAlternative(alt));
    }
    return {
      index: pos + 1,
      kind: slot.kind,
      kindLabel,
      place: {
        id: c.place.id,
        slug: c.place.slug,
        name: c.place.name,
        models: c.place.models,
        totalModels,
        mentions: c.place.mentions,
        avgRank: c.place.avgRank,
        bestRank: c.place.bestRank,
        recentModels: c.place.recentModels,
        recentRank: c.place.recentRank,
        modelNames: c.place.modelIds.map(modelKo),
        questionSlug: c.question.slug,
        questionText: c.question.text,
        questionUrl: c.question.url,
        categoryKey: c.question.key,
        categoryLabel: c.question.label,
        entityUrl: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(c.place.slug)}`,
        naverMapUrl: `https://map.naver.com/p/search/${encodeURIComponent(query)}`,
        kakaoMapUrl: `https://map.kakao.com/?q=${encodeURIComponent(query)}`,
        googleMapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
        panelModelIds: panelIdList.filter((id) => new Set(c.place.modelIds).has(id)),
        panelModels: panelIdList.filter((id) => new Set(c.place.modelIds).has(id)).length,
        capModels: Math.min(c.place.models, totalModels),
      },
      weekDelta: weekStateOf(Math.min(c.place.models, totalModels), c.place.recentModels).weekDelta,
      consensusState: weekStateOf(Math.min(c.place.models, totalModels), c.place.recentModels).state,
      startLabel: fmtHHMM(slot.start),
      endLabel: fmtHHMM(slot.end),
      startMin: slot.start,
      endMin: slot.end,
      dwellMin: slot.dwell,
      weather: {
        pop: st.pop,
        peakPop: st.peakPop,
        tempC: st.tempC,
        code: st.code,
        text: st.text,
        note,
        isPeak,
      },
      why: `AI ${totalModels}곳 중 ${Math.min(c.place.models, totalModels)}곳이 최근 4주간 추천 · ${c.place.mentions}회 언급${avgText}`,
      alternatives,
    };
  });

  const legs: CourseLeg[] = timeline.legs.map((l, i) => {
    const st = intervalStats(forecast.hours, l.start, l.end);
    return {
      from: i + 1,
      to: i + 2,
      minutes: l.minutes,
      transportLabel: TRANSPORT_LABEL[opts.transport],
      pop: st.pop,
      note: st.pop >= 60 ? '비가 올 가능성이 높아요 — 우산 챙기세요' : st.pop >= 30 ? '약한 비 가능성 — 작은 우산이면 충분해요' : '비 가능성 낮음',
      startLabel: fmtHHMM(l.start),
      endLabel: fmtHHMM(l.end),
    };
  });

  // 코스 시간대 시간별 강수확률 막대
  const firstHour = Math.floor(startMin / 60) * 60;
  const lastHour = Math.floor((windowEnd - 1) / 60) * 60;
  const hourly: WeatherHourStrip[] = forecast.hours
    .filter((h) => h.startMin >= firstHour && h.startMin <= lastHour)
    .map((h) => ({
      hh: h.hh,
      label: fmtHourKR(h.startMin),
      pop: h.pop,
      tempC: h.tempC,
      text: h.text,
      inWindow: h.startMin + 60 > startMin && h.startMin < windowEnd,
      isPeak: !!peakHour && h.startMin === peakHour.startMin,
    }));

  const windowSummary: WeatherWindowSummary = {
    maxPop,
    peakPop: peakHour?.pop ?? 0,
    minTemp,
    maxTemp,
    peakStartLabel: peakHour ? fmtHourKR(peakHour.startMin) : null,
    peakEndLabel: peakHour ? fmtHourKR(peakHour.startMin + 60) : null,
    peakText: peakHour ? weatherKo(peakHour.code) : null,
    summary:
      temps.length > 0
        ? `코스 시간 동안 최대 강수확률 ${maxPop}% · ${minTemp}~${maxTemp}°C`
        : `최대 강수확률 ${maxPop}%`,
  };

  const peakStop = peakSlotIndex >= 0 ? stops[peakSlotIndex] : undefined;
  const stopsSeq = stops.map((s) => s.kind).join('>');
  const maxDwell = Math.max(...stops.map((s) => s.dwellMin));
  const explanation: string[] = [];
  explanation.push(`세 곳 모두 실내(카페·식당·스터디카페)라 밖에 서 있는 건 ${TRANSPORT_LABEL[opts.transport]} 이동 ${buffer}분×2뿐이에요.`);
  if (peakHour && maxPop >= 40 && peakStop) {
    const longest = peakStop.dwellMin >= maxDwell ? '가장 오래 머무는 ' : '';
    explanation.push(`강수확률이 가장 높은 ${peakLabel}(${peakHour.pop}%)에는 ${longest}${peakStop.place.name}에 머물도록 배치했어요.`);
  } else {
    explanation.push(`이 시간대 최대 강수확률은 ${maxPop}%로 낮아요. 비 예보가 바뀌면 ‘비 피해 다시 짜기’로 순서를 다시 맞춰요.`);
  }
  if (stopsSeq !== baseSeq) {
    explanation.push(`그래서 ${stops.map((s) => s.kindLabel).join(' → ')} 순서로 놓았어요.`);
  }
  const diningStop = stops.find((s) => s.kind === 'dining');
  if (mealTarget && diningStop) {
    explanation.push(`코스 시간이 ${mealTarget.type} 시간대와 겹쳐 ${diningStop.place.name}에서 ${mealTarget.type}을 먹도록 맞췄어요.`);
  }
  if (opts.replan) {
    explanation.push(
      opts.mode === 'rain'
        ? '다시 짠 코스예요 — 소나기 집중 시간대가 옮겨진 시나리오로 배치를 새로 계산했어요.'
        : '다시 짠 코스예요 — 최신 예보로 강수확률을 다시 읽어 배치했어요.',
    );
  }

  const simulated = forecast.simulated;
  const title = `${region.shortName} ${opts.hours}시간 코스`;
  const headline = simulated || maxPop >= 50 ? `${region.shortName} · 비 오는 날 ${opts.hours}시간 코스` : `${region.shortName} · ${opts.hours}시간 실내 코스`;
  const routeLine = stops.map((s) => `${s.kindLabel} ${s.place.name}`).join(' → ');

  const pinsOut: Record<string, string> = {};
  for (const [k, v] of Object.entries(opts.pins)) pinsOut[String(k)] = v;

  // 우천 리스크 스코어(비 노출 0~100) + AI 6곳 합의 격차 분석 — 모두 스냅샷/예보에서 실시간 계산
  const risk = computeRisk({
    shortName: region.shortName,
    hours: opts.hours,
    totalMinutes,
    totalModels,
    stops,
    legs,
    maxPop,
    peakSlotIndex,
  });
  const consensus = computeRegionConsensus(region, totalModels);
  // v6.0 — 이 지역 AI 6곳 합의 매트릭스(라이브 API로 해석된 region 기준) + 1→2→3 전체 순서 지도 길찾기
  const matrix = buildRegionMatrix(region, totalModels);
  const routeMapUrl = (() => {
    const tm = opts.transport === 'walk' ? 'walking' : opts.transport === 'transit' ? 'transit' : 'driving';
    const q = (s: (typeof stops)[number]) => encodeURIComponent(`${region.shortName} ${s.place.name}`);
    const waypoints = stops.slice(0, -1).map(q).join('%7C');
    const destination = q(stops[stops.length - 1]);
    return `https://www.google.com/maps/dir/?api=1&travelmode=${tm}&waypoints=${waypoints}&destination=${destination}`;
  })();
  const editionNextWeekStart = snapshot.meta.editionWeekStart ? addDaysYmd(snapshot.meta.editionWeekStart, 7) : null;

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    params: {
      region: region.slug,
      regionName: region.name,
      shortName: region.shortName,
      hours: opts.hours,
      transport: opts.transport,
      mode: opts.mode,
      seed: opts.seed,
      replan: opts.replan,
      pins: pinsOut,
    },
    weather: {
      mode: opts.mode,
      simulated,
      source: forecast.source,
      label: forecast.label,
      fetchedAt: forecast.fetchedAt,
      now: forecast.current,
      hourly,
      window: windowSummary,
      note: forecast.note,
    },
    course: {
      title,
      headline,
      routeLine,
      totalMinutes,
      startLabel: fmtHHMM(startMin),
      endLabel: fmtHHMM(windowEnd),
      stopCount: stops.length,
      stops,
      legs,
      explanation,
      transportLabel: TRANSPORT_LABEL[opts.transport],
      bufferMinutes: buffer,
      moveNote: `이동 ${buffer}분은 ${TRANSPORT_LABEL[opts.transport]} 기준 여유 시간(추정)이에요. 실제 경로와 소요 시간은 ‘길찾기’로 확인하세요.`,
      routeMapUrl,
    },
    matrix,
    meta: {
      source: snapshot.meta.source,
      sourceUrl: snapshot.meta.sourceUrl,
      editionWeekStart: snapshot.meta.editionWeekStart,
      editionLabel: snapshot.meta.editionLabel,
      dataWindow: snapshot.meta.dataWindow,
      methodologyVersion: snapshot.meta.methodologyVersion,
      generatedAt: snapshot.meta.generatedAt,
      totalModels,
      modelNames: snapshot.meta.panel.models.map((m) => modelKo(m.id)),
      placeCount: snapshot.meta.placeCount,
      questionCount: snapshot.meta.questionCount,
      regionCount: snapshot.meta.regionCount,
      licenseNote: snapshot.meta.licenseNote,
      disclaimer: snapshot.meta.disclaimer,
      editionNextWeekStart,
    },
    risk,
    consensus,
  };
}
