/** KST(Asia/Seoul, UTC+9 고정) 기준 시간 유틸 — 서버 시간대와 무관하게 동작 */

export const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
export const DAY_MIN = 1440;

export const pad2 = (n: number): string => String(n).padStart(2, '0');

export interface KstParts {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
  dow: number; // 0=일
  ymd: string;
}

export function kstParts(date: Date = new Date()): KstParts {
  const t = new Date(date.getTime() + KST_OFFSET_MS);
  const y = t.getUTCFullYear();
  const mo = t.getUTCMonth() + 1;
  const d = t.getUTCDate();
  const h = t.getUTCHours();
  const mi = t.getUTCMinutes();
  const dow = t.getUTCDay();
  return { y, mo, d, h, mi, dow, ymd: `${y}-${pad2(mo)}-${pad2(d)}` };
}

export function minuteOfDay(p: KstParts): number {
  return p.h * 60 + p.mi;
}

export function fmtHHMM(totalMin: number): string {
  const m = ((Math.round(totalMin) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

export function fmtHourKR(totalMin: number): string {
  const m = ((Math.floor(totalMin) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  return `${Math.floor(m / 60)}시`;
}

const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function fmtDateKo(p: KstParts): string {
  return `${p.mo}월 ${p.d}일 ${DOW_KO[p.dow]}요일`;
}

export function dowKoFromYmd(ymd: string): string {
  const [y, mo, d] = ymd.split('-').map(Number);
  if (!y || !mo || !d) return '';
  const dow = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  return DOW_KO[dow];
}

export function addDaysYmd(ymd: string, delta: number): string {
  const [y, mo, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d + delta));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/** GenRank 한국 지수 주간 회차 시작일 (일요일, KST) */
export function genrankWeekStartKst(date: Date = new Date()): string {
  const p = kstParts(date);
  const utcMidnight = Date.UTC(p.y, p.mo - 1, p.d);
  const s = new Date(utcMidnight - p.dow * 86400000);
  return `${s.getUTCFullYear()}-${pad2(s.getUTCMonth() + 1)}-${pad2(s.getUTCDate())}`;
}

/** 다음 일요일 00:00 KST까지 남은 밀리초 */
export function msUntilNextGenrankWeekKst(date: Date = new Date()): number {
  const p = kstParts(date);
  const daysAhead = p.dow === 0 ? 7 : 7 - p.dow;
  const nextSundayKstMidnightUtc = Date.UTC(p.y, p.mo - 1, p.d) - KST_OFFSET_MS + daysAhead * 86400000;
  return Math.max(0, nextSundayKstMidnightUtc - date.getTime());
}
