'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Transport, WeatherMode } from '@/lib/types';

interface Props {
  params: {
    region: string;
    regionName: string;
    shortName: string;
    hours: 2 | 3 | 4;
    transport: Transport;
    mode: WeatherMode;
    seed: number;
  };
  editionLabel: string | null;
  editionWeekStart: string | null;
  risingTotal: number;
  coolingTotal: number;
  /** ?watch=1 로 열린 링크인지 */
  watchMode: boolean;
}

const WATCH_KEY = 'rainy-course.watch.v1';
const TRANSPORT_KO: Record<Transport, string> = { walk: '도보', transit: '대중교통', car: '자차' };

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function ymdCompact(ymd: string): string {
  return ymd.replace(/-/g, '');
}

function nextEditionDates(editionWeekStart: string | null): string[] {
  if (!editionWeekStart) return [];
  return [7, 14, 21, 28].map((d) => addDaysYmd(editionWeekStart, d));
}

function buildIcs(opts: {
  dates: string[];
  title: string;
  description: string;
  url: string;
}): string {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rainy Course//4-Week Edition Watch//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:rainy-course-watch-${stamp}-${opts.dates[0]}@rainy-course.vercel.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Seoul:${ymdCompact(opts.dates[0])}T090000`,
    `DTEND;TZID=Asia/Seoul:${ymdCompact(opts.dates[0])}T091500`,
    `RRULE:FREQ=WEEKLY;COUNT=${opts.dates.length}`,
    `SUMMARY:${opts.title}`,
    `DESCRIPTION:${opts.description}`,
    `URL:${opts.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export default function EditionWatch({
  params,
  editionLabel,
  editionWeekStart,
  risingTotal,
  coolingTotal,
  watchMode,
}: Props) {
  const dates = useMemo(() => nextEditionDates(editionWeekStart), [editionWeekStart]);
  const [status, setStatus] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const watchPath = useMemo(() => {
    const usp = new URLSearchParams({
      region: params.region,
      hours: String(params.hours),
      transport: params.transport,
      mode: params.mode,
      seed: String(params.seed),
      watch: '1',
    });
    return `/?${usp.toString()}`;
  }, [params]);

  // ?watch=1 로 열면 이 브라우저에 알림 예약을 기록 (localStorage 전용 — 서버 전송 없음)
  useEffect(() => {
    if (!watchMode) return;
    try {
      const raw = window.localStorage.getItem(WATCH_KEY);
      const arr: unknown[] = raw ? JSON.parse(raw) : [];
      const entry = {
        region: params.region,
        regionName: params.regionName,
        hours: params.hours,
        transport: params.transport,
        mode: params.mode,
        seed: params.seed,
        editionLabel,
        nextDate: dates[0] ?? null,
        createdAt: new Date().toISOString(),
      };
      const key = `${entry.region}|${entry.hours}|${entry.transport}|${entry.mode}|${entry.seed}`;
      const next = [entry, ...(Array.isArray(arr) ? arr : []).filter((x) => {
        const y = x as typeof entry;
        return `${y.region}|${y.hours}|${y.transport}|${y.mode}|${y.seed}` !== key;
      })].slice(0, 5);
      window.localStorage.setItem(WATCH_KEY, JSON.stringify(next));
      setSaved(true);
    } catch {
      /* localStorage 사용 불가 무시 */
    }
  }, [watchMode, params, editionLabel, dates]);

  const handleCopyWatch = useCallback(async () => {
    const url = `${window.location.origin}${watchPath}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        setStatus(`알림 링크를 복사했어요. 매주 월요일 아침 이 링크로 다시 열면 AI 합의 변동을 비교합니다. (${url})`);
        setSaved(true);
        return;
      }
    } catch {
      /* fallthrough */
    }
    setStatus(`이 링크를 저장해 두세요: ${url}`);
    setSaved(true);
  }, [watchPath]);

  const handleDownloadIcs = useCallback(() => {
    if (!dates.length) {
      setStatus('회차 날짜를 확인할 수 없어 캘린더 파일을 만들지 못했어요.');
      return;
    }
    const url = `${window.location.origin}${watchPath}`;
    const title = `[우천 코스] 새 회차 AI 합의 변동 확인 — ${params.shortName} ${params.hours}시간 ${TRANSPORT_KO[params.transport]}`;
    const desc = `${editionLabel ?? '최신 회차'} 대비 새 회차의 AI 6곳 합의 변동과 비 노출 점수를 비교하세요. 코스 링크: ${url}`;
    const ics = buildIcs({ dates, title, description: desc, url });
    try {
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `rainy-course-watch-${params.region}.ics`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      setStatus(`4주 회차 알림을 캘린더 파일(.ics)로 내려받았어요 — ${dates.join(', ')} (매주 월요일 09:00 KST).`);
      setSaved(true);
    } catch {
      setStatus('캘린더 파일을 만들지 못했어요. 대신 알림 링크를 복사해 두세요.');
    }
  }, [dates, watchPath, params, editionLabel]);

  return (
    <div className="edition-watch" id="edition-watch">
      <div className="ew-head">
        <div>
          <p className="eyebrow">4-WEEK EDITION WATCH · 4주 회차 변경 알림</p>
          <p className="ew-title">매주 새 회차 — 다음 4번의 AI 합의 변동을 비교하세요</p>
        </div>
        <span className="ew-badge">현재 {editionLabel ?? '최신 회차'}</span>
      </div>

      {watchMode && (
        <p className="ew-watch-on" role="status">
          <strong>알림 링크로 열었어요.</strong> {editionLabel ?? '현재 회차'} 기준입니다. 다음 회차는 {dates[0] ?? '다음 주 일요일'} — 이 링크를
          저장해 두고 매주 월요일 아침 다시 열면 같은 조건으로 바뀐 AI 합의와 비 노출 점수를 바로 비교할 수 있어요.
          {saved ? ' 이 브라우저에 알림 예약을 기록했어요.' : ''}
        </p>
      )}

      <ol className="ew-dates">
        {dates.map((d, i) => (
          <li key={d}>
            <span className="ew-date">{d}</span>
            <span className="ew-date-sub">{i === 0 ? '다음 회차' : `+${i + 1}주`}</span>
          </li>
        ))}
      </ol>

      <p className="ew-note">
        AI 6곳 합의는 매주 일요일 00:00 KST에 갱신됩니다. 오늘({editionLabel ?? '최신 회차'}) 기준 이번 회차{' '}
        <strong>상승 후보 {risingTotal}곳</strong> · <strong>하락 후보 {coolingTotal}곳</strong>. 캘린더 알림을 저장하거나 알림 링크를 복사해
        두면 다음 4주 동안 <strong>{params.shortName} {params.hours}시간 {TRANSPORT_KO[params.transport]}</strong> 코스의 합의 변동을 같은 주소로
        비교할 수 있어요.
      </p>

      <div className="ew-actions">
        <button type="button" className="btn-outline small" onClick={handleDownloadIcs}>
          <span>4주 회차 알림 캘린더 저장 (.ics)</span>
        </button>
        <button type="button" className="btn-outline small" onClick={handleCopyWatch}>
          <span>알림 링크 복사 (?watch=1)</span>
        </button>
        {saved && <span className="ew-saved">이 브라우저에 예약됨</span>}
      </div>
      {status && (
        <p className="ew-status" role="status">
          {status}
        </p>
      )}
    </div>
  );
}
