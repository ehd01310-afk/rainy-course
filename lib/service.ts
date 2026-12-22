import type { CoursePayload, ForecastView, Transport, WeatherMode } from './types';
import { findRegion, getRegionsLite } from './snapshot';
import { getLiveForecast, getSimForecast, type SimProfile } from './weather';
import { planCourse, CourseInputError } from './course';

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

  return { region, hours, transport, mode, seed, replan, fresh, pins, avoid };
}

/** 코스 쿼리 → 날씨(실시간 또는 시나리오) + GenRank 스냅샷으로 코스 생성 */
export async function buildCourse(q: CourseQuery, now: Date = new Date()): Promise<CoursePayload> {
  const region = findRegion(q.region);
  if (!region) throw new CourseInputError('INVALID_REGION', `지원하지 않는 지역입니다: ${q.region}`);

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

  return planCourse(forecast, {
    regionSlug: q.region,
    hours: q.hours,
    transport: q.transport,
    mode: q.mode,
    seed: q.seed,
    replan: q.replan,
    pins: q.pins,
    avoid: q.avoid,
    now,
  });
}
