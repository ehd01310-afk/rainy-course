import type { CoursePayload, ForecastView, RegionData, Transport, WeatherMode } from './types';
import { findRegion, getRegionsLite } from './snapshot';
import { getLiveForecast, getSimForecast, type SimProfile } from './weather';
import { planCourse, CourseInputError } from './course';
import { GenrankError, isLiveKeyConfigured } from './genrank';
import { fetchLiveRegion } from './live';

export interface CourseQuery {
  region: string;
  hours: 2 | 3 | 4;
  transport: Transport;
  mode: WeatherMode;
  seed: number;
  replan: boolean;
  fresh: boolean;
  pins: Record<number, string>;
  avoid: string[];
  /** URL 공유 파라미터 replay=1 — 저장한 코스를 오늘 기준으로 다시 짜서 비교 (재방문 이유) */
  replay: boolean;
  /** URL 공유 파라미터 watch=1 — 4주 회차 변경 알림이 켜진 링크 (주간 AI 합의 변동 비교) */
  watch: boolean;
}

export const DEFAULT_QUERY: CourseQuery = {
  region: 'ulsan',
  hours: 3,
  transport: 'walk',
  mode: 'rain',
  seed: 0,
  replan: false,
  fresh: false,
  pins: {},
  avoid: [],
  replay: false,
  watch: false,
};

/** URLSearchParams → 검증된 코스 쿼리. invalid=false면 잘못된 값을 조용히 기본값으로 바꾼다(첫 화면용). */
export function parseCourseQuery(params: URLSearchParams, strict = false): CourseQuery {
  const regions = getRegionsLite();
  const bad = (code: string, message: string) => {
    if (strict) throw new CourseInputError(code, message);
  };
  const regionRaw = params.get('region') ?? params.get('r') ?? DEFAULT_QUERY.region;
  const region = regions.some((r) => r.slug === regionRaw) ? regionRaw : (bad('INVALID_REGION', `지원하지 않는 지역입니다: ${regionRaw}`), DEFAULT_QUERY.region);

  const hoursRaw = Number(params.get('hours') ?? params.get('h') ?? DEFAULT_QUERY.hours);
  const hours = hoursRaw === 2 || hoursRaw === 3 || hoursRaw === 4 ? (hoursRaw as 2 | 3 | 4) : (bad('INVALID_HOURS', 'hours는 2, 3, 4 중 하나여야 합니다.'), DEFAULT_QUERY.hours);

  const transportRaw = params.get('transport') ?? params.get('t') ?? DEFAULT_QUERY.transport;
  const transport: Transport =
    transportRaw === 'walk' || transportRaw === 'transit' || transportRaw === 'car'
      ? transportRaw
      : (bad('INVALID_TRANSPORT', 'transport는 walk, transit, car 중 하나여야 합니다.'), DEFAULT_QUERY.transport);

  const modeRaw = params.get('mode') ?? params.get('m') ?? DEFAULT_QUERY.mode;
  const mode: WeatherMode = modeRaw === 'live' || modeRaw === 'rain' ? modeRaw : (bad('INVALID_MODE', 'mode는 rain 또는 live여야 합니다.'), DEFAULT_QUERY.mode);

  const seedRaw = Number(params.get('seed') ?? params.get('s') ?? 0);
  const seed = Number.isFinite(seedRaw) && seedRaw >= 0 && seedRaw <= 9999 ? Math.floor(seedRaw) : 0;

  const replanRaw = params.get('replan') ?? params.get('re');
  const replan = replanRaw === '1' || replanRaw === 'true';
  const freshRaw = params.get('fresh');
  const fresh = freshRaw === '1' || freshRaw === 'true';

  const pins: Record<number, string> = {};
  const pinRaw = params.get('pin');
  if (pinRaw) {
    for (const part of pinRaw.split('|')) {
      const [idxStr, id] = part.split(':');
      const idx = Number(idxStr);
      if (Number.isInteger(idx) && idx >= 0 && idx <= 2 && id && /^[A-Za-z0-9-]{1,64}$/.test(id)) pins[idx] = id;
    }
  }
  const avoidRaw = params.get('avoid') ?? '';
  const avoid = avoidRaw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[A-Za-z0-9-]{1,64}$/.test(s))
    .slice(0, 12);

  // 재방문 이유 URL 공유 파라미터: ?replay=1 (저장 코스 리플레이) · ?watch=1 (4주 회차 변경 알림)
  const replay = params.get('replay') === '1' || params.get('replay') === 'true';
  const watch = params.get('watch') === '1' || params.get('watch') === 'true';

  return { region, hours, transport, mode, seed, replan, fresh, pins, avoid, replay, watch };
}

export interface RegionResolution {
  region: RegionData;
  /** 'live': GenRank API v2 라이브 응답으로 채운 지역 데이터 · 'snapshot': 스냅샷 폴백 */
  source: 'live' | 'snapshot';
  /** 라이브 응답으로 채운 질문 key 목록 */
  liveKeys: string[];
  /** snapshot일 때 이유 */
  fallbackReason: 'NO_API_KEY' | 'LIVE_FETCH_FAILED' | null;
}

/**
 * 지역 데이터 해석 — 라이브 API 우선 → 스냅샷 폴백
 * ------------------------------------------------------------------
 * 1) GENRANK_API_KEY 가 서버에 설정돼 있으면 GenRank.com API v2 를 먼저 호출한다.
 *      GET /api/v2/regions → GET /api/v2/categories/{key}/questions → GET /api/v2/questions/{slug}/results
 *      (lib/live.ts → lib/genrank.ts 의 주간 캐시, 실패 시 1회 재시도 없이 즉시 폴백)
 * 2) 키가 없거나(NO_API_KEY) 호출·형식 오류(LIVE_FETCH_FAILED)면 data/regions-sample.json 스냅샷을 쓴다.
 * 키 값은 응답·로그에 남기지 않는다.
 */
export async function resolveRegion(slug: string, opts: { fresh?: boolean } = {}): Promise<RegionResolution> {
  const base = findRegion(slug);
  if (!base) throw new CourseInputError('INVALID_REGION', `지원하지 않는 지역입니다: ${slug}`);
  if (!isLiveKeyConfigured()) {
    return { region: base, source: 'snapshot', liveKeys: [], fallbackReason: 'NO_API_KEY' };
  }
  try {
    const live = await fetchLiveRegion(slug, base, opts);
    return { region: live.region, source: 'live', liveKeys: live.liveKeys, fallbackReason: null };
  } catch (err) {
    const reason = err instanceof GenrankError ? `${err.code} (HTTP ${err.status})` : err instanceof Error ? err.message : String(err);
    console.warn(`[service] GenRank 라이브 호출 실패 → 스냅샷 폴백 (${slug}): ${reason}`);
    return { region: base, source: 'snapshot', liveKeys: [], fallbackReason: 'LIVE_FETCH_FAILED' };
  }
}

/** 코스 쿼리 → 장소(라이브 API 우선 → 스냅샷 폴백) + 날씨(실시간 또는 시나리오) → 코스 생성 */
export async function buildCourse(
  q: CourseQuery,
  now: Date = new Date(),
  opts: { locked?: string[] } = {},
): Promise<CoursePayload> {
  // 1) 장소 데이터: 키가 있으면 라이브 API 우선, 없거나 실패하면 스냅샷 폴백
  const resolved = await resolveRegion(q.region, { fresh: q.fresh || q.replan });
  const region = resolved.region;

  // 2) 날씨: 'live'는 Open-Meteo 실시간 예보, 'rain'은 시나리오(기온만 실시간 참고)
  let forecast: ForecastView;
  if (q.mode === 'live') {
    forecast = await getLiveForecast(region, { fresh: q.fresh || q.replan, now });
    if (forecast.source === 'unavailable') {
      const sim = getSimForecast(now, null, 'rain');
      forecast = {
        ...sim,
        label: '비 오는 날 시나리오 (실시간 예보 연결 실패로 대체)',
        note: '실시간 예보를 불러오지 못해 비 오는 날 시나리오로 대신 짰어요.',
      };
    }
  } else {
    // 시나리오의 기온은 실시간 현재 기온이 있으면 참고한다 (없어도 동작)
    const live = await getLiveForecast(region, { fresh: false, now });
    const baseTemp = live.source === 'open-meteo' && typeof live.current?.tempC === 'number' ? live.current.tempC : null;
    const profile: SimProfile = q.replan ? 'squall' : 'rain';
    forecast = getSimForecast(now, baseTemp, profile);
  }

  // 3) 코스 생성 — 해석한 지역 데이터(라이브 우선/스냅샷 폴백)를 그대로 넘긴다
  const payload = planCourse(forecast, {
    regionSlug: q.region,
    region,
    hours: q.hours,
    transport: q.transport,
    mode: q.mode,
    seed: q.seed,
    replan: q.replan,
    pins: q.pins,
    avoid: q.avoid,
    locked: opts.locked,
    now,
  });

  return {
    ...payload,
    meta: {
      ...payload.meta,
      dataSource: resolved.source,
      liveQuestionCount: resolved.liveKeys.length,
      dataSourceLabel:
        resolved.source === 'live'
          ? `GenRank.com API v2 라이브 응답 ${resolved.liveKeys.length}개 질문 (주간 캐시)`
          : resolved.fallbackReason === 'NO_API_KEY'
            ? 'GenRank.com API v2 스냅샷 (GENRANK_API_KEY 미설정 → 스냅샷 폴백)'
            : 'GenRank.com API v2 스냅샷 (라이브 호출 실패 → 스냅샷 폴백)',
    },
  };
}
