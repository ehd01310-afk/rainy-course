import type { Kind, Transport } from './types';

/** GenRank 참여 AI 6곳 — 공개 페이지 표기와 맞춘 한국어 라벨 */
export const MODEL_KO: Record<string, string> = {
  'anthropic/claude-haiku-5.5': 'Claude',
  'google/gemini-3.5-flash-lite': 'Gemini',
  'openai/gpt-6-luna': 'ChatGPT',
  'serpapi/google-ai-overview': '구글 AI 개요',
  'serpapi/naver-ai-mode': '네이버 AI탭',
  'serpapi/naver-ai-overview': '네이버 AI 브리핑',
};

export const modelKo = (id: string): string => MODEL_KO[id] ?? id;

export const KIND_LABEL: Record<Kind, string> = {
  cafe: '카페',
  dining: '식사',
  study: '스터디카페',
};

export const TRANSPORT_LABEL: Record<Transport, string> = {
  walk: '도보',
  transit: '대중교통',
  car: '자차',
};

/** 유형별 이동 여유(분) — 실제 경로 계산이 아닌 권장 완충 시간(추정) */
export const TRANSPORT_BUFFER: Record<Transport, number> = {
  walk: 10,
  transit: 15,
  car: 10,
};

export const MEAL_LABEL: Record<string, string> = {
  'places-dining-korean': '한식',
  'places-dining-japanese': '일식',
  'places-dining-western': '양식',
  'places-dining-chinese': '중식',
  'places-dining': '맛집',
};

export const DINING_KEYS = ['places-dining-korean', 'places-dining-japanese', 'places-dining-western', 'places-dining-chinese'] as const;
