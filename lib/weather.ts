import type { ForecastView, WeatherHourView } from './types';
import { addDaysYmd, kstParts, pad2 } from './time';

const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';

/** Open-Meteo WMO weather code → 한국어 */
const WMO_KO: Record<number, string> = {
  0: '맑음',
  1: '대체로 맑음',
  2: '구름 조금',
  3: '흐림',
  45: '안개',
  48: '서리 안개',
  51: '약한 이슬비',
  53: '이슬비',
  55: '짙은 이슬비',
  56: '어는 이슬비',
  57: '어는 이슬비',
  61: '약한 비',
  63: '비',
  65: '강한 비',
  66: '어는 비',
  67: '어는 비',
  71: '약한 눈',
  73: '눈',
  75: '강한 눈',
  77: '눈 알갱이',
  80: '약한 소나기',
  81: '소나기',
  82: '강한 소나기',
  85: '소낙눈',
  86: '강한 소낙눈',
  95: '뇌우',
  96: '뇌우·우박',
  99: '강한 뇌우·우박',
};

export function weatherKo(code: number): string {
  return WMO_KO[code] ?? '흐림';
}

/** 비·눈·진눈깨비 계열 코드 */
export function isWetCode(code: number): boolean {
  return code >= 51;
}

export function minutesToHH(startMin: number): string {
  const h = Math.floor((((startMin % 1440) + 1440) % 1440) / 60);
  return `${pad2(h)}:00`;
}

/** Open-Meteo 응답을 오늘 KST 00:00 기준 분 단위 타임라인으로 변환 */
function parseOpenMeteo(data: any, now: Date): ForecastView {
  const p = kstParts(now);
  const today = p.ymd;
  const tomorrow = addDaysYmd(today, 1);
  const nowHourStart = Math.floor((p.h * 60 + p.mi) / 60) * 60;

  const hourly = data?.hourly ?? {};
  const times: string[] = hourly.time ?? [];
  const pops: (number | null)[] = hourly.precipitation_probability ?? [];
  const temps: (number | null)[] = hourly.temperature_2m ?? [];
  const codes: (number | null)[] = hourly.weather_code ?? [];
  const precs: (number | null)[] = hourly.precipitation ?? [];

  const hours: WeatherHourView[] = [];
  let currentPop: number | null = null;
  for (let i = 0; i < times.length; i++) {
    const [datePart, timePart] = String(times[i]).split('T');
    const hh = Number(String(timePart ?? '0').slice(0, 2));
    let dayOffset: number;
    if (datePart === today) dayOffset = 0;
    else if (datePart === tomorrow) dayOffset = 1;
    else if (datePart < today) dayOffset = -1;
    else dayOffset = 2;
    const startMin = dayOffset * 1440 + hh * 60;
    if (dayOffset === 0 && hh === p.h) currentPop = pops[i] ?? null;
    if (startMin < nowHourStart || startMin >= nowHourStart + 18 * 60) continue;
    const code = codes[i] ?? 0;
    hours.push({
      startMin,
      hh: minutesToHH(startMin),
      pop: pops[i] ?? 0,
      tempC: temps[i] ?? 0,
      code,
      text: weatherKo(code),
      precipMm: precs[i] ?? null,
    });
  }
  hours.sort((a, b) => a.startMin - b.startMin);

  const cur = data?.current;
  const curCode = cur?.weather_code ?? hours[0]?.code ?? 0;
  const curTemp = cur?.temperature_2m ?? hours[0]?.tempC ?? null;
  const curPrecip = cur?.precipitation ?? null;

  if (!hours.length && !cur) throw new Error('Open-Meteo 응답에 예보 시간이 없습니다');

  return {
    mode: 'live',
    simulated: false,
    source: 'open-meteo',
    label: 'Open-Meteo 실시간 예보',
    fetchedAt: now.toISOString(),
    current: {
      tempC: typeof curTemp === 'number' ? Math.round(curTemp * 10) / 10 : null,
      pop: currentPop,
      code: curCode,
      text: weatherKo(curCode),
      precipMm: typeof curPrecip === 'number' ? curPrecip : null,
    },
    hours,
  };
}

/** Open-Meteo 무료 API (키 없음). 10분 캐시, fresh=true면 즉시 새로 조회 */
export async function getLiveForecast(
  region: { lat: number; lng: number },
  opts: { fresh?: boolean; now?: Date } = {},
): Promise<ForecastView> {
  const now = opts.now ?? new Date();
  const url = new URL(OPEN_METEO);
  url.searchParams.set('latitude', String(region.lat));
  url.searchParams.set('longitude', String(region.lng));
  url.searchParams.set('hourly', 'precipitation_probability,temperature_2m,weather_code,precipitation');
  url.searchParams.set('current', 'temperature_2m,precipitation,weather_code');
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_probability_max');
  url.searchParams.set('timezone', 'Asia/Seoul');
  url.searchParams.set('forecast_days', '2');
  try {
    const res = await fetch(url.toString(), opts.fresh ? { cache: 'no-store' } : { next: { revalidate: 600 } });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();
    return parseOpenMeteo(data, now);
  } catch (err) {
    return {
      mode: 'live',
      simulated: false,
      source: 'unavailable',
      label: '실시간 예보 연결 실패',
      fetchedAt: now.toISOString(),
      current: null,
      hours: [],
      note: 'Open-Meteo 예보를 불러오지 못했어요.',
    };
  }
}

export type SimProfile = 'rain' | 'squall';

const SIM_PROFILES: Record<SimProfile, { pops: number[]; codes: number[]; mm: number[]; tempShift: number }> = {
  // 지금부터 1시간 안에 비가 가장 쏟아지는 기본 시나리오
  rain: {
    pops: [85, 95, 80, 55, 35, 25, 15, 10, 10, 5, 5, 0, 0, 0],
    codes: [63, 65, 61, 61, 51, 3, 3, 2, 2, 1, 1, 0, 0, 0],
    mm: [2.1, 3.4, 1.6, 0.6, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    tempShift: -0.4,
  },
  // 재계획용: 소나기가 2~3시간 뒤로 밀린 상황
  squall: {
    pops: [30, 45, 70, 95, 90, 70, 45, 30, 20, 15, 10, 10, 5, 5],
    codes: [3, 51, 61, 65, 63, 61, 51, 3, 3, 2, 2, 1, 1, 0],
    mm: [0, 0.1, 0.7, 3.6, 2.8, 0.8, 0.2, 0, 0, 0, 0, 0, 0, 0],
    tempShift: -0.8,
  },
};

/**
 * 가상 폭우 시점 이동 시뮬레이션 — 코스 안의 특정 시각(peakHourStartMin)에 폭우가 쏟아진다고 가정한
 * 시간별 강수확률 타임라인. 실제 예보가 아니며 화면에 '가상 폭우'로 표시한다.
 */
export function getStormForecast(
  now: Date = new Date(),
  peakHourStartMin: number,
  baseTempC: number | null = null,
): ForecastView {
  const p = kstParts(now);
  const baseHour = Math.floor((p.h * 60 + p.mi) / 60) * 60;
  const peakHour = Math.floor(peakHourStartMin / 60) * 60;
  const peakIdx = Math.round((peakHour - baseHour) / 60);
  const base = typeof baseTempC === 'number' ? baseTempC : 9.0;
  // 피크 전에는 서서히 오르고, 피크가 지나면 빠르게 잦아든다
  const BEFORE = [95, 78, 50, 26, 10, 0, 0, 0, 0, 0];
  const AFTER = [95, 66, 36, 14, 0, 0, 0, 0, 0, 0];
  const CODE_BY_DIST = [65, 63, 61, 51];
  const MM_BY_DIST = [3.8, 2.4, 1.1, 0.4];
  const hours: WeatherHourView[] = Array.from({ length: 14 }, (_, i) => {
    const d = i - peakIdx;
    const dist = Math.abs(d);
    const pop = d <= 0 ? BEFORE[Math.min(-d, BEFORE.length - 1)] : AFTER[Math.min(d, AFTER.length - 1)];
    const code = dist < CODE_BY_DIST.length ? CODE_BY_DIST[dist] : 3;
    const startMin = baseHour + i * 60;
    return {
      startMin,
      hh: minutesToHH(startMin),
      pop,
      tempC: Math.round((base - 0.6 - i * 0.15) * 10) / 10,
      code,
      text: weatherKo(code),
      precipMm: dist < MM_BY_DIST.length ? MM_BY_DIST[dist] : 0,
    };
  });
  const first = hours[0];
  const peakLabel = minutesToHH(peakHour);
  return {
    mode: 'rain',
    simulated: true,
    source: 'simulated',
    label: `가상 폭우 시뮬레이션 (${Number(peakLabel.slice(0, 2))}시 피크 95%)`,
    fetchedAt: now.toISOString(),
    current: {
      tempC: first.tempC,
      pop: first.pop,
      code: first.code,
      text: first.text,
      precipMm: first.precipMm,
    },
    hours,
    note: `실제 예보가 아니라 ${Number(peakLabel.slice(0, 2))}시에 폭우가 쏟아진다고 가정하고 같은 3곳의 순서를 다시 계산한 가상 시나리오예요.`,
  };
}

/** 비 오는 날 시나리오(시뮬레이션) — 화면에 반드시 '시뮬레이션'으로 표시한다 */
export function getSimForecast(
  now: Date = new Date(),
  baseTempC: number | null = null,
  profile: SimProfile = 'rain',
): ForecastView {
  const p = kstParts(now);
  const nowHourStart = Math.floor((p.h * 60 + p.mi) / 60) * 60;
  const prof = SIM_PROFILES[profile];
  const base = typeof baseTempC === 'number' ? baseTempC : 9.0;
  const hours: WeatherHourView[] = prof.pops.map((pop, i) => {
    const startMin = nowHourStart + i * 60;
    const code = prof.codes[i] ?? 3;
    return {
      startMin,
      hh: minutesToHH(startMin),
      pop,
      tempC: Math.round((base + prof.tempShift - i * 0.15) * 10) / 10,
      code,
      text: weatherKo(code),
      precipMm: prof.mm[i] ?? 0,
    };
  });
  const first = hours[0];
  return {
    mode: 'rain',
    simulated: true,
    source: 'simulated',
    label: '비 오는 날 시나리오 (시뮬레이션)',
    fetchedAt: now.toISOString(),
    current: {
      tempC: first.tempC,
      pop: first.pop,
      code: first.code,
      text: first.text,
      precipMm: first.precipMm,
    },
    hours,
    note:
      profile === 'squall'
        ? '재계획용 시나리오: 소나기가 2~3시간 뒤에 집중되는 상황을 가정했어요.'
        : '실제 예보가 아니라 “비 오는 날”을 가정한 시뮬레이션 값이에요.',
  };
}
