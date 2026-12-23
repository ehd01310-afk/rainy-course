import type { Transport, WeatherMode } from '@/lib/types';

export interface Draft {
  region: string;
  hours: 2 | 3 | 4;
  transport: Transport;
  mode: WeatherMode;
}

export interface Preset {
  key: string;
  label: string;
  patch: Partial<Draft>;
}

export const PRESETS: Preset[] = [
  { key: 'now', label: '지금 · 3시간', patch: { hours: 3, transport: 'walk', mode: 'rain' } },
  { key: 'live', label: '오늘 실제 예보', patch: { mode: 'live' } },
  { key: 'long', label: '4시간 여유', patch: { hours: 4, mode: 'rain' } },
  { key: 'seomyeon', label: '부산 서면', patch: { region: 'busan-seomyeon' } },
  { key: 'jinju', label: '진주', patch: { region: 'jinju' } },
];

export const TRANSPORT_KO: Record<Transport, string> = { walk: '도보', transit: '대중교통', car: '자차' };

export function weekDeltaLabel(delta: number, isNew = false): string {
  if (isNew) return '신규';
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `${delta}`;
  return '0';
}
