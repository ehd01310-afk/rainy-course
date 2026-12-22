/** 「우천 코스」 공용 타입 */

export type Kind = 'cafe' | 'dining' | 'study';
export type Transport = 'walk' | 'transit' | 'car';
export type WeatherMode = 'rain' | 'live';

export interface Place {
  id: string;
  slug: string;
  name: string;
  /** 최근 4주 동안 이 장소를 언급한 AI 서비스 수 (0~6) */
  models: number;
  /** 최근 4주 동안 언급된 총 횟수 */
  mentions: number;
  avgRank: number | null;
  bestRank: number | null;
  modelIds: string[];
  /** 이번 회차 각 AI 답변에서 언급된 서비스 수 */
  recentModels: number;
  recentRank: number | null;
}

export interface QuestionGate {
  published: boolean;
  entities: number | null;
  modelsAgreeing: number | null;
  weeks: number | null;
}

export interface QuestionData {
  key: string;
  kind: Kind;
  label: string;
  slug: string;
  text: string;
  url: string;
  published: boolean | null;
  gate: QuestionGate | null;
  weekStart: string | null;
  measuredAt: string | null;
  window: { from: string | null; to: string | null };
  modelsAgreeing: number;
  entityCount: number;
  places: Place[];
}

export interface RegionData {
  slug: string;
  name: string;
  shortName: string;
  level: 'sido' | 'sigungu' | 'district';
  lat: number;
  lng: number;
  questions: Record<string, QuestionData>;
}

export interface PanelModel {
  id: string;
  name: string;
  provider: string;
  weight: number | null;
}

export interface SnapshotMeta {
  app: string;
  source: string;
  sourceUrl: string;
  language: string;
  isRealData: boolean;
  editionWeekStart: string | null;
  editionLabel: string | null;
  dataWindow: { from: string | null; to: string | null; weeks: number };
  methodologyVersion: string | null;
  generatedAt: string;
  licenseNote: string;
  refreshNote: string;
  panel: { totalModels: number; models: PanelModel[] };
  disclaimer: string;
  regionCount: number;
  questionCount: number;
  placeCount: number;
}

export interface Snapshot {
  schemaVersion: number;
  meta: SnapshotMeta;
  regions: RegionData[];
}

export interface LiveSummary {
  region: string;
  shortName: string;
  tempC: number | null;
  pop: number | null;
  text: string;
  fetchedAt: string;
}

export interface SavedCourse {
  id: string;
  savedAt: string;
  params: {
    region: string;
    regionName: string;
    hours: 2 | 3 | 4;
    transport: Transport;
    mode: WeatherMode;
    seed: number;
  };
  title: string;
  routeLine: string;
  stops: { time: string; kindLabel: string; name: string }[];
  maxPop: number;
  simulated: boolean;
}

export interface RegionLite {
  slug: string;
  name: string;
  shortName: string;
  lat: number;
  lng: number;
}

export interface WeatherHourView {
  /** 오늘 KST 00:00 기준 분 (다음 날은 1440+) */
  startMin: number;
  /** 'HH:00' */
  hh: string;
  pop: number;
  tempC: number;
  code: number;
  text: string;
  precipMm: number | null;
}

export interface ForecastView {
  mode: WeatherMode;
  simulated: boolean;
  source: 'open-meteo' | 'simulated' | 'unavailable';
  /** 화면에 표시할 짧은 라벨 */
  label: string;
  fetchedAt: string;
  current: {
    tempC: number | null;
    pop: number | null;
    code: number;
    text: string;
    precipMm: number | null;
  } | null;
  hours: WeatherHourView[];
  note?: string;
}

export interface StopAlternative {
  id: string;
  name: string;
  models: number;
  mentions: number;
  avgRank: number | null;
  label: string;
  questionSlug: string;
  questionText: string;
  genrankUrl: string;
}

export interface CourseStop {
  index: number;
  kind: Kind;
  kindLabel: string;
  place: {
    id: string;
    slug: string;
    name: string;
    models: number;
    totalModels: number;
    mentions: number;
    avgRank: number | null;
    bestRank: number | null;
    recentModels: number;
    recentRank: number | null;
    modelNames: string[];
    questionSlug: string;
    questionText: string;
    questionUrl: string;
    categoryKey: string;
    categoryLabel: string;
    entityUrl: string;
    naverMapUrl: string;
    kakaoMapUrl: string;
  };
  startLabel: string;
  endLabel: string;
  startMin: number;
  endMin: number;
  dwellMin: number;
  weather: {
    pop: number;
    peakPop: number;
    tempC: number;
    code: number;
    text: string;
    note: string;
    isPeak: boolean;
  };
  why: string;
  alternatives: StopAlternative[];
}

export interface CourseLeg {
  from: number;
  to: number;
  minutes: number;
  transportLabel: string;
  pop: number;
  note: string;
  startLabel: string;
  endLabel: string;
}

export interface WeatherWindowSummary {
  maxPop: number;
  peakPop: number;
  minTemp: number | null;
  maxTemp: number | null;
  peakStartLabel: string | null;
  peakEndLabel: string | null;
  peakText: string | null;
  summary: string;
}

export interface WeatherHourStrip {
  hh: string;
  label: string;
  pop: number;
  tempC: number;
  text: string;
  inWindow: boolean;
  isPeak: boolean;
}

export interface CoursePayload {
  ok: true;
  generatedAt: string;
  params: {
    region: string;
    regionName: string;
    shortName: string;
    hours: 2 | 3 | 4;
    transport: Transport;
    mode: WeatherMode;
    seed: number;
    replan: boolean;
    pins: Record<string, string>;
  };
  weather: {
    mode: WeatherMode;
    simulated: boolean;
    source: 'open-meteo' | 'simulated' | 'unavailable';
    label: string;
    fetchedAt: string;
    now: ForecastView['current'];
    hourly: WeatherHourStrip[];
    window: WeatherWindowSummary;
    note?: string;
  };
  course: {
    title: string;
    headline: string;
    routeLine: string;
    totalMinutes: number;
    startLabel: string;
    endLabel: string;
    stopCount: number;
    stops: CourseStop[];
    legs: CourseLeg[];
    explanation: string[];
    transportLabel: string;
    bufferMinutes: number;
    moveNote: string;
  };
  meta: {
    source: string;
    sourceUrl: string;
    editionWeekStart: string | null;
    editionLabel: string | null;
    dataWindow: { from: string | null; to: string | null; weeks: number };
    methodologyVersion: string | null;
    generatedAt: string;
    totalModels: number;
    modelNames: string[];
    placeCount: number;
    questionCount: number;
    regionCount: number;
    licenseNote: string;
    disclaimer: string;
  };
}
