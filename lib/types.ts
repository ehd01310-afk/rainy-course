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
    replan?: boolean;
  };
  title: string;
  routeLine: string;
  stops: {
    time: string;
    kindLabel: string;
    name: string;
    /** 저장 당시 합의 (주간 변동 배지·재계산 비교용 — v6.0 추가) */
    id?: string;
    capModels?: number;
    recentModels?: number;
    avgRank?: number | null;
  }[];
  maxPop: number;
  simulated: boolean;
  riskScore?: number;
  riskGradeLabel?: string;
  riskSummary?: string;
  /** 저장 당시 측정 회차 (v6.0) */
  editionLabel?: string | null;
  editionWeekStart?: string | null;
}

/** 최근 본 코스(재방문 비교용) — 브라우저 localStorage에만 보관 */
export interface RecentCourse {
  id: string;
  viewedAt: string;
  params: {
    region: string;
    regionName: string;
    hours: 2 | 3 | 4;
    transport: Transport;
    mode: WeatherMode;
    seed: number;
    replan?: boolean;
  };
  title: string;
  routeLine: string;
  riskScore: number;
  riskGradeLabel: string;
  strongStops: number;
  stopCount: number;
}

/** ───────────── v6.0 AI 6곳 추천 갈림 · 비 노출 역전 발견 레이어 ───────────── */

export interface PanelModelLite {
  id: string;
  koName: string;
  provider: string;
  /** 좁은 매트릭스 열 헤더용 2줄 라벨 (예: ['네이버', '브리핑']) */
  label: [string, string];
}

export type ConsensusWeekState = 'rising' | 'cooling' | 'steady';

export interface MatrixRow {
  id: string;
  slug: string;
  name: string;
  kind: Kind;
  kindLabel: string;
  categoryKey: string;
  categoryLabel: string;
  questionText: string;
  questionUrl: string;
  entityUrl: string;
  /** 원자료 최근 4주 언급 AI 수 */
  rawModels: number;
  /** 패널 6곳 기준 상한 처리 합의 수 (0~6) */
  capModels: number;
  /** 패널 modelIds ∩ 이 장소의 4주 언급 모델 (매트릭스 점 개수) */
  panelModels: number;
  /** 패널 순서로 정렬된, 이 장소를 언급한 AI id 목록 */
  modelIds: string[];
  mentions: number;
  avgRank: number | null;
  recentModels: number;
  /** 이번 회차 단일 측정 − 최근 4주 합의 (recentModels − capModels) */
  weekDelta: number;
  state: ConsensusWeekState;
  unanimous: boolean;
  solo: boolean;
  role: 'top' | 'solo';
}

export interface RegionMatrix {
  regionSlug: string;
  regionName: string;
  shortName: string;
  totalModels: number;
  strongThreshold: number;
  models: PanelModelLite[];
  rows: MatrixRow[];
  /** 이 지역에서 AI별로 언급한 합의 장소 수 (쏠림 파악) */
  modelCounts: { id: string; koName: string; count: number }[];
  summary: ConsensusBucket;
  strongest: { label: string; avgModels: number; soloPct: number };
  weakest: { label: string; avgModels: number; soloPct: number };
  gapPp: number;
  risingTotal: number;
  coolingTotal: number;
  questionLinks: { label: string; text: string; url: string }[];
  sourceUrl: string;
  editionLabel: string;
  dataWindow: { from: string | null; to: string | null; weeks: number };
  methodology: string;
}

export interface FlipSummary {
  anchorLabel: string;
  /** 시뮬레이션한 지역×시간×이동수단 조합 수 (12×3×3 = 108) */
  combos: number;
  /** 조합별 가상 폭우 시점 개수 합계 */
  variants: number;
  /** 그중 같은 3곳의 순서가 뒤집힌 횟수 */
  flips: number;
  /** 순서가 한 번이라도 뒤집힌 조합 수 */
  flipCombos: number;
  flipPct: number;
  topPeakLabel: string | null;
  sample: {
    shortName: string;
    nowScore: number;
    flipLabel: string;
    flipScore: number;
    delta: number;
    routeLine: string;
    nowRouteLine: string;
  } | null;
  sourceUrl: string;
  editionLabel: string;
}

export interface WeeklyShiftItem {
  id: string;
  name: string;
  regionSlug: string;
  regionShort: string;
  kindLabel: string;
  categoryLabel: string;
  capModels: number;
  recentModels: number;
  delta: number;
  isNew: boolean;
  mentions: number;
  avgRank: number | null;
  questionUrl: string;
  entityUrl: string;
}

export interface WeeklyShifts {
  risingTotal: number;
  coolingTotal: number;
  rising: WeeklyShiftItem[];
  cooling: WeeklyShiftItem[];
  editionLabel: string;
  editionWeekStart: string | null;
  nextWeekStart: string | null;
  dataWindow: { from: string | null; to: string | null; weeks: number };
}

export interface NationalDiscovery {
  editionLabel: string;
  editionWeekStart: string | null;
  nextWeekStart: string | null;
  dataWindow: { from: string | null; to: string | null; weeks: number };
  source: string;
  sourceUrl: string;
  totalModels: number;
  strongThreshold: number;
  totalRows: number;
  uniquePlaces: number;
  regionCount: number;
  questionCount: number;
  consensus: {
    strong: number;
    strongPct: number;
    solo: number;
    soloPct: number;
    avgModels: number;
    agreementPct: number;
    unanimous: number;
    unanimousPct: number;
    unanimousMostRegion: { shortName: string; count: number };
    unanimousZeroRegions: string[];
  };
  categoryGap: {
    strongestLabel: string;
    strongestAvg: number;
    weakestLabel: string;
    weakestAvg: number;
    gapPp: number;
    soloRatio: number;
    kindStats: { kind: Kind; label: string; avgModels: number; strongPct: number; soloPct: number; rows: number; solo: number }[];
  };
  modelSkew: { id: string; koName: string; uniquePlaces: number; exclusive: number; exclusivePct: number }[];
  flip: FlipSummary;
  weekly: WeeklyShifts;
}

/** ───────────── AI 합의 격차 분석 (GenRank.com 스냅샷에서 직접 계산) ───────────── */

export interface ConsensusPlaceRef {
  id: string;
  name: string;
  slug: string;
  /** 최근 4주 언급 AI 수 (원자료) */
  models: number;
  /** AI 패널(totalModels) 기준 상한 처리한 합의 AI 수 */
  capModels: number;
  mentions: number;
  avgRank: number | null;
  recentModels: number;
  kind: Kind;
  categoryKey: string;
  categoryLabel: string;
  questionText: string;
  questionUrl: string;
  entityUrl: string;
}

export interface ConsensusBucket {
  total: number;
  strong: number;
  partial: number;
  solo: number;
  strongPct: number;
  partialPct: number;
  soloPct: number;
  avgModels: number;
  agreementPct: number;
  totalMentions: number;
}

export interface ConsensusCategoryRow extends ConsensusBucket {
  kind: Kind;
  label: string;
  questions: number;
}

export interface ConsensusQuestionLink {
  key: string;
  label: string;
  text: string;
  url: string;
  published: boolean | null;
  entityCount: number;
  modelsAgreeing: number;
}

export interface ConsensusGap {
  regionSlug: string;
  regionName: string;
  shortName: string;
  totalModels: number;
  strongThreshold: number;
  questions: number;
  places: number;
  all: ConsensusBucket;
  categories: ConsensusCategoryRow[];
  strongest: ConsensusCategoryRow;
  weakest: ConsensusCategoryRow;
  /** 가장 합의가 강한 카테고리와 약한 카테고리의 합의도(%p) 차이 */
  gapPp: number;
  topConsensus: ConsensusPlaceRef[];
  soloExamples: ConsensusPlaceRef[];
  /** 이번 회차(단일 측정)에서 3곳 이상 AI가 언급했지만 4주 합의는 3곳 이하인 장소 */
  rising: ConsensusPlaceRef[];
  risingTotal: number;
  /** 최근 4주 합의 4곳 이상이었는데 이번 회차(단일 측정) 언급이 1곳 이하로 빠진 하락 후보 */
  cooling: ConsensusPlaceRef[];
  coolingTotal: number;
  volatile: ConsensusCategoryRow[];
  questionLinks: ConsensusQuestionLink[];
  editionLabel: string;
  editionWeekStart: string | null;
  dataWindow: { from: string | null; to: string | null; weeks: number };
  source: string;
  sourceUrl: string;
  methodology: string;
}

export interface NationalConsensus {
  totalModels: number;
  strongThreshold: number;
  regionCount: number;
  questionCount: number;
  all: ConsensusBucket;
  categories: ConsensusCategoryRow[];
  strongest: ConsensusCategoryRow;
  weakest: ConsensusCategoryRow;
  gapPp: number;
  risingTotal: number;
  rising: ConsensusPlaceRef[];
  coolingTotal: number;
  cooling: ConsensusPlaceRef[];
  editionLabel: string;
  editionWeekStart: string | null;
  dataWindow: { from: string | null; to: string | null; weeks: number };
  source: string;
  sourceUrl: string;
  methodology: string;
}

export interface RegionSummary {
  slug: string;
  name: string;
  shortName: string;
  level: 'sido' | 'sigungu' | 'district';
  total: number;
  strong: number;
  strongPct: number;
  soloPct: number;
  avgModels: number;
  agreementPct: number;
  strongest: ConsensusCategoryRow;
  weakest: ConsensusCategoryRow;
  topPlace: ConsensusPlaceRef | null;
  risingTotal: number;
  questionCount: number;
}

/** ───────────── 우천 리스크 스코어(비 노출 점수 0~100, 낮을수록 안전) ───────────── */

export interface RiskComponent {
  key: 'exposure' | 'outdoor' | 'consensus';
  label: string;
  value: number;
  weight: number;
  weighted: number;
  detail: string;
}

export interface RiskReport {
  score: number;
  grade: 'safe' | 'caution' | 'high' | 'severe';
  gradeLabel: string;
  summary: string;
  components: RiskComponent[];
  strongStops: number;
  stopCount: number;
  totalModels: number;
  strongThreshold: number;
  legMinutes: number;
  outdoorPct: number;
  indoorCoverPct: number;
  meanAgreementPct: number;
  peakCovered: boolean;
  peakRelief: number;
  peakPop: number;
  formula: string;
  formulaNote: string;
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
    googleMapUrl: string;
    /** 패널 6곳 중 이 장소를 4주간 언급한 AI id (매트릭스 점 표시용) */
    panelModelIds: string[];
    /** 패널 기준 합의 AI 수 (panelModelIds.length) */
    panelModels: number;
    /** 패널 6곳 기준 상한 처리 합의 수 (0~6) */
    capModels: number;
  };
  /** 이번 회차 단일 측정 − 최근 4주 합의 (recentModels − capModels) — 주간 합의 변동 배지 */
  weekDelta: number;
  /** 이번 회차 합의 상태 */
  consensusState: ConsensusWeekState;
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
    /** 1번 → 2번 → 3번 전체 순서를 여는 외부 지도 길찾기 URL (Google Maps directions) */
    routeMapUrl: string;
  };
  /** 이 지역 AI 6곳 합의 매트릭스 — 라이브 API로 해석된 지역 데이터 기준으로 매 요청 계산 */
  matrix: RegionMatrix;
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
    editionNextWeekStart: string | null;
    /** 장소 데이터 출처 — 'live': GenRank API v2 라이브 응답 우선, 'snapshot': 스냅샷 폴백 */
    dataSource?: 'live' | 'snapshot';
    /** 화면·로그용 출처 설명 (키 값은 포함하지 않음) */
    dataSourceLabel?: string;
    /** 라이브 응답으로 채운 질문 수 */
    liveQuestionCount?: number;
  };
  /** 우천 리스크 스코어(비 노출 점수 0~100, 낮을수록 안전) */
  risk: RiskReport;
  /** AI 6곳 합의 격차 분석 — GenRank.com 스냅샷에서 직접 계산한 실측값 */
  consensus: ConsensusGap;
}
