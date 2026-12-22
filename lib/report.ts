import type { CoursePayload } from './types';

/** 공유용 「한 장 대피 리포트」 텍스트 — 강수확률·합의·비 노출 점수를 한 줄 요약으로 */
export function buildEvacReportText(course: CoursePayload, url?: string): string {
  const r = course.risk;
  const c = course.course;
  const w = course.weather;
  const lines: string[] = [];
  lines.push(`[우천 코스 대피 리포트] ${r.summary}`);
  lines.push(
    `${c.headline} · ${c.startLabel}–${c.endLabel} · ${c.transportLabel} 이동 여유 ${c.bufferMinutes}분 포함 · ${course.params.regionName}`,
  );
  lines.push(`날씨: ${w.label} · ${w.window.summary}`);
  lines.push(`비 노출 점수: ${r.score}/100 (${r.gradeLabel}) = ${r.formula}`);
  lines.push(
    `근거: 이동노출 ${r.components[0].value} · 야외시간 ${r.outdoorPct}% · 합의신뢰도 ${r.meanAgreementPct}% · 4곳+ 합의 장소 ${r.strongStops}/${r.stopCount}곳`,
  );
  lines.push('');
  c.stops.forEach((s, i) => {
    lines.push(`${s.index}. ${s.startLabel}–${s.endLabel} ${s.kindLabel} — ${s.place.name}`);
    lines.push(`   ${s.why}`);
    if (c.legs[i]) {
      lines.push(`   ↓ ${c.legs[i].transportLabel} 이동 여유 ${c.legs[i].minutes}분 · 강수확률 ${c.legs[i].pop}% · ${c.legs[i].note}`);
    }
  });
  lines.push('');
  lines.push(
    `장소 데이터: GenRank.com (${course.meta.editionLabel ?? '최신 회차'} · 최근 ${course.meta.dataWindow.weeks}주 ${course.meta.dataWindow.from ?? ''}~${course.meta.dataWindow.to ?? ''}) · 날씨: Open-Meteo`,
  );
  if (url) lines.push(`코스 링크: ${url}`);
  return lines.join('\n');
}
