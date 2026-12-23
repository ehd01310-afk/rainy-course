import type { CoursePayload } from '@/lib/types';

/** 한국 시간(KST) 기준 오늘 날짜 + 분 → 실제 시각 Date */
function kstDateAt(generatedAt: string, minOfDay: number): Date {
  const base = new Date(generatedAt);
  const shifted = new Date(base.getTime() + 9 * 3600 * 1000);
  const y = shifted.getUTCFullYear();
  const mo = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  return new Date(Date.UTC(y, mo, d) - 9 * 3600 * 1000 + minOfDay * 60000);
}

function kstStamp(d: Date): string {
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${k.getUTCFullYear()}${p(k.getUTCMonth() + 1)}${p(k.getUTCDate())}T${p(k.getUTCHours())}${p(k.getUTCMinutes())}00`;
}

function icsEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** RFC 5545 권장 75옥텟 줄바꿈 (한글 바이트 기준) */
function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let curBytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (curBytes + b > (out.length === 0 ? 75 : 74)) {
      out.push(cur);
      cur = ch;
      curBytes = b;
    } else {
      cur += ch;
      curBytes += b;
    }
  }
  if (cur) out.push(cur);
  return out.join('\r\n ');
}

export function courseShareUrl(course: CoursePayload, origin: string): string {
  const p = course.params;
  const usp = new URLSearchParams({
    region: p.region,
    hours: String(p.hours),
    transport: p.transport,
    mode: p.mode,
    seed: String(p.seed),
  });
  if (p.replan) usp.set('replan', '1');
  return `${origin}/?${usp.toString()}`;
}

/** 동행자에게 보낼 짧은 공유 문구 (링크 포함) */
export function buildSharePreview(course: CoursePayload, url: string): string {
  const c = course.course;
  const w = course.weather;
  const lines: string[] = [];
  lines.push(`[우천 코스] ${course.params.shortName} ${course.params.hours}시간 · 비 노출 ${course.risk.score}/100 (${course.risk.gradeLabel})`);
  lines.push(c.stops.map((s) => `${s.startLabel} ${s.place.name}(${s.kindLabel})`).join(' → '));
  const peak =
    w.window.peakStartLabel && w.window.peakPop >= 30
      ? `${w.window.peakStartLabel} 피크 ${w.window.peakPop}%`
      : `최대 강수확률 ${w.window.maxPop}%`;
  lines.push(`${peak} · AI ${course.meta.totalModels}곳 합의 ${course.risk.strongStops}/${c.stopCount}곳 · ${course.meta.editionLabel ?? '최신 회차'} GenRank.com`);
  lines.push(url);
  return lines.join('\n');
}

/** 이 코스를 오늘 날짜·시작 시각 그대로 캘린더에 저장하는 .ics 파일 */
export function buildCourseIcs(course: CoursePayload, url: string): string {
  const c = course.course;
  const first = c.stops[0];
  const last = c.stops[c.stops.length - 1];
  const start = first ? kstDateAt(course.generatedAt, first.startMin) : new Date(course.generatedAt);
  const end = last ? kstDateAt(course.generatedAt, last.endMin) : new Date(start.getTime() + c.totalMinutes * 60000);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const summary = `[우천 코스] ${course.params.shortName} ${course.params.hours}시간 — ${c.stops.map((s) => s.place.name).join(' → ')}`;
  const descLines: string[] = [];
  descLines.push(`비 노출 ${course.risk.score}/100 (${course.risk.gradeLabel}) · ${c.startLabel}–${c.endLabel} · ${course.params.regionName}`);
  descLines.push(`날씨: ${course.weather.label} · ${course.weather.window.summary}`);
  descLines.push('');
  c.stops.forEach((s, i) => {
    descLines.push(`${s.index}. ${s.startLabel}–${s.endLabel} ${s.kindLabel} — ${s.place.name}`);
    descLines.push(`   ${s.why}`);
    descLines.push(`   지도: ${s.place.naverMapUrl}`);
    if (c.legs[i]) descLines.push(`   ↓ ${c.legs[i].transportLabel} ${c.legs[i].minutes}분 · 강수확률 ${c.legs[i].pop}%`);
  });
  descLines.push('');
  descLines.push(`장소 데이터 출처: GenRank.com (${course.meta.editionLabel ?? '최신 회차'} · 최근 ${course.meta.dataWindow.weeks}주 ${course.meta.dataWindow.from ?? ''}~${course.meta.dataWindow.to ?? ''}) · 날씨: Open-Meteo`);
  descLines.push(`코스 링크: ${url}`);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rainy Course//Rainy Day Course//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:rainy-course-${course.params.region}-${start.getTime()}@rainy-course.vercel.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Seoul:${kstStamp(start)}`,
    `DTEND;TZID=Asia/Seoul:${kstStamp(end)}`,
    `SUMMARY:${icsEscape(summary)}`,
    `LOCATION:${icsEscape(`${course.params.regionName} ${first?.place.name ?? ''}`)}`,
    `DESCRIPTION:${icsEscape(descLines.join('\n'))}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape('우천 코스 출발 30분 전 — 지도로 길찾기 확인')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** .ics 다운로드 트리거 (브라우저) */
export function downloadIcs(filename: string, ics: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
