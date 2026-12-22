'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CoursePayload,
  LiveSummary,
  NationalConsensus,
  RecentCourse,
  RegionLite,
  SavedCourse,
  Transport,
  WeatherMode,
} from '@/lib/types';
import { buildEvacReportText } from '@/lib/report';
import CourseForm, { type Draft } from './CourseForm';
import ResultPanel, { type CopiedKind } from './ResultPanel';
import SavedPanel from './SavedPanel';
import { ArrowRight, CloudRain, LogoMark } from './icons';

const STORAGE_KEY = 'rainy-course.saved.v1';
const RECENT_KEY = 'rainy-course.recent.v1';
const SLOW_MS = 1200;

interface Props {
  regions: RegionLite[];
  initial: CoursePayload | null;
  initialLive: LiveSummary | null;
  /** 전국 12개 지역 실측 합의 격차 — app/page.tsx(SSR)에서 계산해 넘긴다 */
  national: NationalConsensus;
}

type BusyKind = 'plan' | 'replan' | 'variant' | 'swap' | 'alt' | 'live' | 'rain' | 'load' | 'recover';

interface CourseRequest {
  region: string;
  hours: 2 | 3 | 4;
  transport: Transport;
  mode: WeatherMode;
  seed: number;
  replan?: boolean;
  pins?: Record<number, string>;
  avoid?: string[];
}

interface Failure {
  code: string;
  message: string;
}

class CourseFetchError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function buildParams(q: CourseRequest): URLSearchParams {
  const usp = new URLSearchParams({
    region: q.region,
    hours: String(q.hours),
    transport: q.transport,
    mode: q.mode,
    seed: String(q.seed),
  });
  if (q.replan) usp.set('replan', '1');
  if (q.pins && Object.keys(q.pins).length) {
    usp.set(
      'pin',
      Object.entries(q.pins)
        .map(([i, id]) => `${i}:${id}`)
        .join('|'),
    );
  }
  if (q.avoid && q.avoid.length) usp.set('avoid', q.avoid.join(','));
  return usp;
}

function savedSignature(item: {
  params: { region: string; hours: number; transport: string; mode: string; seed: number };
  stops: { name?: string; place?: { name: string } }[];
}): string {
  const names = item.stops.map((s) => s.name ?? s.place?.name ?? '').join('>');
  return `${item.params.region}|${item.params.hours}|${item.params.transport}|${item.params.mode}|${item.params.seed}|${names}`;
}

function recentSignature(item: {
  params: { region: string; hours: number; transport: string; mode: string; seed: number; replan?: boolean };
  routeLine: string;
}): string {
  return `${item.params.region}|${item.params.hours}|${item.params.transport}|${item.params.mode}|${item.params.seed}|${item.params.replan ? 1 : 0}|${item.routeLine}`;
}

function courseSignature(p: CoursePayload): string {
  return recentSignature({
    params: p.params,
    routeLine: p.course.stops.map((s) => s.place.name).join('>'),
  });
}

function buildShareText(course: CoursePayload): string {
  const c = course.course;
  const w = course.weather;
  const lines: string[] = [];
  lines.push(`[우천 코스] ${c.headline}`);
  lines.push(
    `${c.startLabel}–${c.endLabel} · ${c.transportLabel} 이동 여유 ${c.bufferMinutes}분 포함 · ${course.params.regionName}`,
  );
  lines.push(`날씨: ${w.label} · ${w.window.summary}`);
  lines.push(`비 노출 점수: ${course.risk.score}/100 (${course.risk.gradeLabel})`);
  lines.push('');
  c.stops.forEach((s, i) => {
    lines.push(`${s.index}. ${s.startLabel}–${s.endLabel} ${s.kindLabel} — ${s.place.name}`);
    lines.push(`   ${s.why}`);
    if (c.legs[i]) {
      lines.push(`   ↓ ${c.legs[i].transportLabel} 이동 여유 ${c.legs[i].minutes}분 · 강수확률 ${c.legs[i].pop}% · ${c.legs[i].note}`);
    }
  });
  lines.push('');
  lines.push(`장소 데이터 출처: GenRank.com (${course.meta.editionLabel ?? '최신 회차'}) · 날씨: Open-Meteo`);
  return lines.join('\n');
}

function josaRo(word: string): string {
  const ch = word.trim().slice(-1);
  if (!ch) return '로';
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return '로';
  return (code - 0xac00) % 28 > 0 ? '으로' : '로';
}

function buildReplanNotice(prev: CoursePayload, next: CoursePayload): string {
  const a = prev.course.stops.map((s) => s.place.id);
  const b = next.course.stops.map((s) => s.place.id);
  const sameOrder = a.join('|') === b.join('|');
  const sameSet = [...a].sort().join('|') === [...b].sort().join('|');
  const sameKinds = prev.course.stops.map((s) => s.kind).join('>') === next.course.stops.map((s) => s.kind).join('>');
  const line = next.course.stops.map((s) => `${s.startLabel} ${s.kindLabel} ${s.place.name}`).join(' → ');
  if (sameOrder) {
    return next.weather.simulated
      ? '다시 짰어요. 바뀐 소나기 시간대에도 지금 순서가 가장 좋아요.'
      : '최신 예보를 다시 확인했어요. 예보가 크게 달라지지 않아 지금 순서를 그대로 뒀어요.';
  }
  if (sameSet) return `다시 짰어요. 비 집중 시간대가 바뀌어 순서를 바꿨어요 — ${line}`;
  if (sameKinds) return `다시 짰어요. 바뀐 예보에 맞춰 장소를 새로 골랐어요 — ${line}`;
  return `다시 짰어요. 바뀐 예보에 맞춰 장소와 순서를 새로 골랐어요 — ${line}`;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 아래 fallback 시도 */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function dateKo(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function deltaText(delta: number): string {
  if (delta === 0) return '변동 없음';
  return delta > 0 ? `${delta}점 높아짐` : `${-delta}점 낮아짐`;
}

function deltaWord(delta: number): string {
  if (delta === 0) return '변동 없음';
  return delta > 0 ? `${delta}점 높음` : `${-delta}점 낮음`;
}

export default function CourseExplorer({ regions, initial, initialLive, national }: Props) {
  const [draft, setDraft] = useState<Draft>(() => ({
    region: initial?.params.region ?? 'ulsan',
    hours: initial?.params.hours ?? 3,
    transport: initial?.params.transport ?? 'walk',
    mode: initial?.params.mode ?? 'rain',
  }));
  const [course, setCourse] = useState<CoursePayload | null>(initial);
  const [busy, setBusy] = useState<BusyKind | null>(null);
  const [slow, setSlow] = useState(false);
  const [fail, setFail] = useState<Failure | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<CopiedKind | null>(null);
  const [saved, setSaved] = useState<SavedCourse[]>([]);
  const [recent, setRecent] = useState<RecentCourse[]>([]);
  const [live, setLive] = useState<LiveSummary | null>(initialLive);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) setSaved(arr as SavedCourse[]);
      }
    } catch {
      /* localStorage 사용 불가 환경 무시 */
    }
    try {
      const rawRecent = window.localStorage.getItem(RECENT_KEY);
      if (rawRecent) {
        const arr = JSON.parse(rawRecent);
        if (Array.isArray(arr)) setRecent(arr as RecentCourse[]);
      }
    } catch {
      /* 무시 */
    }
  }, []);

  // 1.2초 이상 걸리면 로딩 안내 + 스켈레톤 표시
  useEffect(() => {
    if (!busy) {
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [busy]);

  // 최근 본 코스 기록 (프라이버시: 브라우저 localStorage에만 보관)
  useEffect(() => {
    if (!course) return;
    const item: RecentCourse = {
      id: `${Date.now()}`,
      viewedAt: new Date().toISOString(),
      params: {
        region: course.params.region,
        regionName: course.params.regionName,
        hours: course.params.hours,
        transport: course.params.transport,
        mode: course.params.mode,
        seed: course.params.seed,
        replan: course.params.replan,
      },
      title: course.course.headline,
      routeLine: course.course.routeLine,
      riskScore: course.risk.score,
      riskGradeLabel: course.risk.gradeLabel,
      strongStops: course.risk.strongStops,
      stopCount: course.risk.stopCount,
    };
    setRecent((prev) => {
      const sig = recentSignature(item);
      if (prev[0] && recentSignature(prev[0]) === sig) return prev;
      return [item, ...prev.filter((x) => recentSignature(x) !== sig)].slice(0, 5);
    });
  }, [course]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {
      /* 무시 */
    }
  }, [recent]);

  // 지역이 바뀌면 실시간 날씨 칩 갱신
  useEffect(() => {
    if (live && live.region === draft.region) return;
    let cancelled = false;
    fetch(`/api/weather?region=${encodeURIComponent(draft.region)}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (d && d.ok && d.current && d.region) {
          setLive({
            region: d.region.slug,
            shortName: d.region.shortName,
            tempC: d.current.tempC ?? null,
            pop: d.current.pop ?? null,
            text: d.current.text ?? '',
            fetchedAt: d.fetchedAt,
          });
        } else {
          setLive(null);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [draft.region, live]);

  const persistSaved = useCallback((next: SavedCourse[]) => {
    setSaved(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* 저장 실패 무시 */
    }
  }, []);

  const fetchCourse = useCallback(async (q: CourseRequest): Promise<CoursePayload> => {
    let res: Response;
    try {
      res = await fetch(`/api/course?${buildParams(q).toString()}`, { cache: 'no-store' });
    } catch {
      throw new CourseFetchError('NETWORK', '네트워크에 연결하지 못했어요.');
    }
    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      /* 본문 없음 */
    }
    const obj = data as Partial<CoursePayload> & { error?: string; code?: string };
    if (!res.ok || !obj?.ok) {
      const code = obj?.code || `HTTP_${res.status}`;
      if (code === 'NO_DATA' || code === 'EMPTY_RESULT') {
        throw new CourseFetchError('NO_DATA', '이 조건에 맞는 실내 장소가 부족해요.');
      }
      throw new CourseFetchError(code, obj?.error || '코스를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    }
    const ok = data as CoursePayload;
    if (!ok.course || !ok.course.stops || ok.course.stops.length === 0) {
      throw new CourseFetchError('NO_DATA', '이 조건에 맞는 실내 장소가 부족해요.');
    }
    return ok;
  }, []);

  const registerFailure = useCallback((e: unknown, fallback: string) => {
    const code = e instanceof CourseFetchError ? e.code : 'UNKNOWN';
    const message = e instanceof Error ? e.message : fallback;
    setFail({ code, message });
    if (code === 'NO_DATA') {
      // 빈 결과: 기존 코스를 지우고 전용 빈 상태 UI를 보여 준다
      setCourse(null);
      setNotice(null);
    }
    // 그 외 오류: 이미 스냅샷으로 만든 코스가 있으면 그대로 두고 상단 배너로 알린다
  }, []);

  const syncUrl = useCallback((p: CoursePayload) => {
    try {
      const usp = new URLSearchParams({
        region: p.params.region,
        hours: String(p.params.hours),
        transport: p.params.transport,
        mode: p.params.mode,
        seed: String(p.params.seed),
      });
      if (p.params.replan) usp.set('replan', '1');
      window.history.replaceState(null, '', `${window.location.pathname}?${usp.toString()}`);
    } catch {
      /* 무시 */
    }
  }, []);

  const scrollToResult = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(max-width: 900px)').matches) {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const flashCopied = useCallback((kind: CopiedKind) => {
    setCopied(kind);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), 2200);
  }, []);

  const handlePlan = useCallback(async () => {
    setBusy('plan');
    setFail(null);
    setNotice(null);
    try {
      const next = await fetchCourse({ ...draft, seed: 0 });
      setCourse(next);
      setDraft({
        region: next.params.region,
        hours: next.params.hours,
        transport: next.params.transport,
        mode: next.params.mode,
      });
      syncUrl(next);
      scrollToResult();
    } catch (e) {
      registerFailure(e, '코스를 만들지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [draft, fetchCourse, registerFailure, scrollToResult, syncUrl]);

  const handleRecover = useCallback(
    async (hours: 2 | 3 | 4 = 3) => {
      setBusy('recover');
      setFail(null);
      setNotice(null);
      const nextDraft: Draft = {
        region: draft.region || 'ulsan',
        hours,
        transport: draft.transport || 'walk',
        mode: 'rain',
      };
      try {
        const next = await fetchCourse({ ...nextDraft, seed: 0 });
        setDraft({
          region: next.params.region,
          hours: next.params.hours,
          transport: next.params.transport,
          mode: next.params.mode,
        });
        setCourse(next);
        syncUrl(next);
        scrollToResult();
      } catch (e) {
        registerFailure(e, '코스를 만들지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [draft.region, draft.transport, fetchCourse, registerFailure, scrollToResult, syncUrl],
  );

  const handleModeSwitch = useCallback(
    async (mode: WeatherMode) => {
      if (!course) {
        setDraft((d) => ({ ...d, mode }));
        return;
      }
      setBusy(mode === 'live' ? 'live' : 'rain');
      setFail(null);
      setNotice(null);
      try {
        const p = course.params;
        const next = await fetchCourse({
          region: p.region,
          hours: p.hours,
          transport: p.transport,
          mode,
          seed: p.seed,
          replan: p.replan,
        });
        setCourse(next);
        setDraft({ region: next.params.region, hours: next.params.hours, transport: next.params.transport, mode });
        syncUrl(next);
      } catch (e) {
        registerFailure(e, '코스를 만들지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, registerFailure, syncUrl],
  );

  const handleVariant = useCallback(async () => {
    if (!course) return;
    setBusy('variant');
    setFail(null);
    try {
      const p = course.params;
      const next = await fetchCourse({
        region: p.region,
        hours: p.hours,
        transport: p.transport,
        mode: p.mode,
        seed: p.seed + 1,
        replan: p.replan,
      });
      setCourse(next);
      setNotice(`다음 순번의 후보로 새로 골랐어요 — ${next.course.routeLine}`);
      syncUrl(next);
      scrollToResult();
    } catch (e) {
      registerFailure(e, '코스를 만들지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [course, fetchCourse, registerFailure, scrollToResult, syncUrl]);

  const handleReplan = useCallback(async () => {
    if (!course) return;
    const prev = course;
    setBusy('replan');
    setFail(null);
    try {
      const p = course.params;
      const next = await fetchCourse({
        region: p.region,
        hours: p.hours,
        transport: p.transport,
        mode: p.mode,
        // 시나리오 재계획은 소나기 시간대가 옮겨진 상황 + 후보를 한 칸씩 옮겨 같은 곳만 반복하지 않는다
        seed: p.mode === 'rain' ? p.seed + 1 : p.seed,
        replan: true,
      });
      setCourse(next);
      setNotice(buildReplanNotice(prev, next));
      syncUrl(next);
      scrollToResult();
    } catch (e) {
      registerFailure(e, '코스를 다시 짜지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [course, fetchCourse, registerFailure, scrollToResult, syncUrl]);

  const pinsExcept = useCallback((current: CoursePayload, except: number): Record<number, string> => {
    const pins: Record<number, string> = {};
    current.course.stops.forEach((s, i) => {
      if (i !== except) pins[i] = s.place.id;
    });
    return pins;
  }, []);

  const handleSwap = useCallback(
    async (stopIdx: number) => {
      if (!course) return;
      const stop = course.course.stops[stopIdx];
      if (!stop) return;
      setBusy('swap');
      setFail(null);
      try {
        const p = course.params;
        const next = await fetchCourse({
          region: p.region,
          hours: p.hours,
          transport: p.transport,
          mode: p.mode,
          seed: p.seed,
          // ‘비 피해 다시 짜기’(replan) 이후에도 소나기 시나리오와 나머지 두 곳의 순서를 그대로 유지한다
          replan: p.replan,
          pins: pinsExcept(course, stopIdx),
          avoid: [stop.place.id],
        });
        const newStop = next.course.stops[stopIdx];
        if (newStop && newStop.place.id !== stop.place.id) {
          setCourse(next);
          setNotice(`‘${stop.place.name}’ 대신 ‘${newStop.place.name}’${josaRo(newStop.place.name)} 바꿨어요.`);
        } else {
          setNotice('바꿀 수 있는 다른 후보가 없어요. ‘대안’ 목록이나 ‘다른 코스 보기’를 눌러 보세요.');
        }
      } catch (e) {
        registerFailure(e, '장소를 바꾸지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, pinsExcept, registerFailure],
  );

  const handlePickAlt = useCallback(
    async (stopIdx: number, altId: string) => {
      if (!course) return;
      const stop = course.course.stops[stopIdx];
      if (!stop) return;
      setBusy('alt');
      setFail(null);
      try {
        const p = course.params;
        const pins = pinsExcept(course, stopIdx);
        pins[stopIdx] = altId;
        const next = await fetchCourse({
          region: p.region,
          hours: p.hours,
          transport: p.transport,
          mode: p.mode,
          seed: p.seed,
          replan: p.replan,
          pins,
        });
        const newStop = next.course.stops[stopIdx];
        setCourse(next);
        if (newStop) setNotice(`‘${stop.place.name}’ 대신 ‘${newStop.place.name}’${josaRo(newStop.place.name)} 바꿨어요.`);
      } catch (e) {
        registerFailure(e, '장소를 바꾸지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, pinsExcept, registerFailure],
  );

  const courseUrl = useCallback((p: CoursePayload['params']): string => {
    const usp = new URLSearchParams({
      region: p.region,
      hours: String(p.hours),
      transport: p.transport,
      mode: p.mode,
      seed: String(p.seed),
    });
    if (p.replan) usp.set('replan', '1');
    return `${window.location.origin}${window.location.pathname}?${usp.toString()}`;
  }, []);

  const handleCopyLink = useCallback(async () => {
    if (!course) return;
    const ok = await copyText(courseUrl(course.params));
    setNotice(ok ? '링크를 복사했어요. 열면 지금과 같은 조건으로 코스를 다시 짭니다.' : '링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.');
    if (ok) flashCopied('link');
  }, [course, courseUrl, flashCopied]);

  const handleCopyText = useCallback(async () => {
    if (!course) return;
    const ok = await copyText(buildShareText(course));
    setNotice(ok ? '코스 텍스트를 복사했어요. 메신저에 붙여 넣어 보세요. (출처 표기 포함)' : '텍스트를 복사하지 못했어요.');
    if (ok) flashCopied('text');
  }, [course, flashCopied]);

  const handleCopyReport = useCallback(async () => {
    if (!course) return;
    const ok = await copyText(buildEvacReportText(course, courseUrl(course.params)));
    setNotice(
      ok
        ? '대피 리포트를 복사했어요. “울산 3시간 · 비 노출 NN/100 · AI 6곳 중 N곳 합의 장소 3곳” 요약과 코스 링크가 함께 들어 있어요.'
        : '대피 리포트를 복사하지 못했어요.',
    );
    if (ok) flashCopied('report');
  }, [course, courseUrl, flashCopied]);

  // 현재 코스가 저장되어 있는지
  const currentSig = useMemo(() => {
    if (!course) return null;
    return savedSignature({
      params: course.params,
      stops: course.course.stops.map((s) => ({ place: { name: s.place.name } })),
    });
  }, [course]);
  const savedActive = useMemo(() => (currentSig ? saved.some((s) => savedSignature(s) === currentSig) : false), [saved, currentSig]);

  const handleToggleSave = useCallback(() => {
    if (!course) return;
    const sig = savedSignature({
      params: course.params,
      stops: course.course.stops.map((s) => ({ place: { name: s.place.name } })),
    });
    const existing = saved.find((s) => savedSignature(s) === sig);
    if (existing) {
      persistSaved(saved.filter((s) => s.id !== existing.id));
      setNotice('저장을 해제했어요.');
      return;
    }
    const item: SavedCourse = {
      id: `${Date.now()}`,
      savedAt: new Date().toISOString(),
      params: {
        region: course.params.region,
        regionName: course.params.regionName,
        hours: course.params.hours,
        transport: course.params.transport,
        mode: course.params.mode,
        seed: course.params.seed,
        replan: course.params.replan,
      },
      title: course.course.headline,
      routeLine: course.course.routeLine,
      stops: course.course.stops.map((s) => ({ time: s.startLabel, kindLabel: s.kindLabel, name: s.place.name })),
      maxPop: course.weather.window.maxPop,
      simulated: course.weather.simulated,
      riskScore: course.risk.score,
      riskGradeLabel: course.risk.gradeLabel,
      riskSummary: course.risk.summary,
    };
    persistSaved([item, ...saved].slice(0, 10));
    setNotice('이 브라우저에 저장했어요. 아래 ‘저장한 코스’에서 다시 불러올 수 있어요.');
  }, [course, persistSaved, saved]);

  const handleLoadSaved = useCallback(
    async (item: SavedCourse) => {
      setBusy('load');
      setFail(null);
      setNotice(null);
      setDraft({
        region: item.params.region,
        hours: item.params.hours,
        transport: item.params.transport,
        mode: item.params.mode,
      });
      try {
        const next = await fetchCourse({
          region: item.params.region,
          hours: item.params.hours,
          transport: item.params.transport,
          mode: item.params.mode,
          seed: item.params.seed,
          replan: item.params.replan,
        });
        setCourse(next);
        syncUrl(next);
        setNotice('저장한 코스를 불러왔어요. 지금 시각과 날씨 기준으로 다시 짰어요.');
        scrollToResult();
      } catch (e) {
        registerFailure(e, '저장한 코스를 불러오지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [fetchCourse, registerFailure, scrollToResult, syncUrl],
  );

  const handleOpenRecent = useCallback(
    async (item: RecentCourse) => {
      setBusy('load');
      setFail(null);
      setNotice(null);
      setDraft({
        region: item.params.region,
        hours: item.params.hours,
        transport: item.params.transport,
        mode: item.params.mode,
      });
      try {
        const next = await fetchCourse({
          region: item.params.region,
          hours: item.params.hours,
          transport: item.params.transport,
          mode: item.params.mode,
          seed: item.params.seed,
          replan: item.params.replan,
        });
        setCourse(next);
        syncUrl(next);
        setNotice('지난번에 본 코스를 지금 시각·날씨 기준으로 다시 열었어요.');
        scrollToResult();
      } catch (e) {
        registerFailure(e, '지난번 코스를 불러오지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [fetchCourse, registerFailure, scrollToResult, syncUrl],
  );

  const handleDeleteSaved = useCallback(
    (id: string) => {
      persistSaved(saved.filter((s) => s.id !== id));
    },
    [persistSaved, saved],
  );

  const meta = course?.meta;
  const liveMatches = live && live.region === draft.region ? live : null;
  // 전국 실측 헤드라인 수치 (하드코딩 없이 스냅샷에서 매 요청 계산)
  const nationalCafe = national.categories.find((c) => c.kind === 'cafe');
  const nationalDining = national.categories.find((c) => c.kind === 'dining');

  // 재방문 비교: 지금과 다른 최근 본 코스 1건 + 저장한 코스 1건
  const curSig = useMemo(() => (course ? courseSignature(course) : null), [course]);
  const prevRecent = useMemo(() => (curSig ? recent.find((r) => recentSignature(r) !== curSig) ?? null : null), [recent, curSig]);
  const compareSaved = useMemo(() => {
    if (!course) return null;
    return saved.find((s) => s.riskScore != null && savedSignature(s) !== currentSig) ?? null;
  }, [course, currentSig, saved]);

  const showEmpty = fail?.code === 'NO_DATA' && !course;
  const showLoading = !!busy && slow;
  const showFallbackBanner = !!fail && fail.code !== 'NO_DATA' && !!course;
  const showErrorState = !!fail && fail.code !== 'NO_DATA' && !course;

  return (
    <div className="app">
      <header className="masthead">
        <div className="masthead-inner">
          <Link className="brand" href="/" aria-label="우천 코스 홈">
            <LogoMark />
            <span className="brand-name">우천 코스</span>
            <span className="brand-en">RAINY COURSE</span>
          </Link>
          <div className="masthead-right">
            <span className="masthead-meta">GenRank.com API v2 × Open-Meteo</span>
            <Link className="masthead-link" href="/regions">
              지역별 코스
            </Link>
            <a className="masthead-link" href="#saved">
              저장한 코스
              {saved.length > 0 && <span className="count">{saved.length}</span>}
            </a>
          </div>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">AI 6곳이 함께 추천한 실내 장소 · 비 오는 날 플래너</p>
        <h1 className="hero-title">
          비 오는 날,
          <br />
          <span className="hero-em">세 곳</span>이면
          <br />
          충분합니다.
        </h1>
        <p className="hero-lede">
          출발 지역과 남은 시간만 고르세요. AI 여러 곳이 함께 추천한 카페·식당·스터디카페 가운데, 강수확률이 가장 높은
          시간에 가장 오래 머물도록 세 곳을 고르고 순서까지 맞춰 드립니다.
        </p>
        <p className="hero-moment">
          <strong>이럴 때 씁니다 —</strong> 토요일 오후 2시, 갑자기 비가 온다는 예보를 본 20~30대 직장인·커플이 앞으로 3시간 동안
          광고 없는 실내 세 곳을 급히 찾을 때. 지역과 남은 시간만 고르면 끝납니다.
        </p>
        <section className="hero-finding" id="data-finding" aria-labelledby="data-finding-title">
          <p className="eyebrow">
            DATA FINDING <span className="meta-dot">·</span> 전국 {national.regionCount}개 지역 실측
          </p>
          <p className="hero-finding-line" id="data-finding-title">
            {`전국 ${national.regionCount}개 지역 ${national.all.total.toLocaleString('ko-KR')}곳 중 AI ${national.totalModels}곳 중 ${national.strongThreshold}곳 이상이 공통 추천한 곳은 단 `}
            <strong>{`${national.all.strongPct.toFixed(1)}%(${national.all.strong}곳)`}</strong>
            {`뿐 — 3곳 중 1곳(`}
            <strong>{`${national.all.soloPct.toFixed(1)}%(${national.all.solo}곳)`}</strong>
            {`)은 AI 단 1곳만 단독 추천했습니다.`}
            {nationalDining && nationalCafe
              ? ` 특히 식당(평균 ${nationalDining.avgModels.toFixed(1)}곳)은 카페(평균 ${nationalCafe.avgModels.toFixed(1)}곳)보다 AI 편차가 훨씬 큽니다.`
              : ''}
          </p>
          <p className="hero-finding-src">
            {national.editionLabel} <span className="meta-dot">·</span> 최근 {national.dataWindow.weeks}주 {national.dataWindow.from}~
            {national.dataWindow.to} <span className="meta-dot">·</span> 질문 {national.questionCount}개 <span className="meta-dot">·</span>{' '}
            출처:{' '}
            <a href={national.sourceUrl} target="_blank" rel="noopener noreferrer">
              GenRank.com
            </a>{' '}
            API v2 <span className="meta-dot">·</span>{' '}
            <a href="#consensus">합의 격차 분석</a>
          </p>
        </section>
        <div className="hero-weather" aria-live="polite">
          <CloudRain width={16} height={16} />
          {liveMatches ? (
            <>
              <span className="hw-strong">
                {liveMatches.shortName} 지금 {liveMatches.tempC != null ? `${liveMatches.tempC}°C` : '—'}
              </span>
              <span className="meta-dot">·</span>
              <span>
                {liveMatches.text}
                {liveMatches.pop != null ? ` · 강수확률 ${liveMatches.pop}%` : ''}
              </span>
              <span className="hw-src">Open-Meteo</span>
            </>
          ) : (
            <span className="hw-src">실시간 날씨를 불러오는 중…</span>
          )}
        </div>
        <p className="hero-region-link">
          <Link href="/regions">
            지역별 비 오는 날 코스 12개 지역 보기 <ArrowRight width={14} height={14} />
          </Link>
        </p>
      </section>

      <div className="shell">
        <aside className="composer-col">
          <CourseForm
            regions={regions}
            draft={draft}
            onChange={setDraft}
            onSubmit={handlePlan}
            busy={busy}
            editionLabel={meta?.editionLabel ?? null}
          />
          <div className="composer-note">
            <span className="step-index">02</span>
            <p>
              마음에 들면 <strong>저장</strong>하거나 <strong>링크 복사</strong>로 친구에게 보내세요. 비 예보가 바뀌면{' '}
              <strong>비 피해 다시 짜기</strong>로 강수 시간대에 맞춰 순서를 다시 맞춥니다. 결과 아래에는{' '}
              <strong>AI 6곳 합의 격차 분석</strong>과 <strong>비 노출 점수</strong>, <strong>매주 월요일 새 회차</strong> 안내가 이어집니다.
            </p>
          </div>
        </aside>

        <main className="result-col" ref={resultRef}>
          {showFallbackBanner && fail && (
            <div className="alert alert-fallback" role="alert">
              <span>
                외부 API 응답이 지연되어 저장된 스냅샷({meta?.editionLabel ?? '2026-12-20 회차'})으로 대신 보여 드려요.
                {fail.message ? ` (${fail.message})` : ''}
              </span>
              <button type="button" className="link-action" onClick={handlePlan} disabled={busy !== null}>
                다시 시도
              </button>
            </div>
          )}

          {course && (prevRecent || (compareSaved && compareSaved.riskScore != null)) && (
            <section className="revisit" aria-labelledby="revisit-title">
              <p className="eyebrow" id="revisit-title">
                WELCOME BACK · 다시 오셨네요
              </p>
              {prevRecent && (
                <div className="revisit-row">
                  <p>
                    지난번에 본 <strong>{prevRecent.title}</strong>({dateKo(prevRecent.viewedAt)})의 비 노출 점수는{' '}
                    <strong>{prevRecent.riskScore}/100</strong> — 지금 조건은 <strong>{course.risk.score}/100</strong> (
                    {deltaWord(course.risk.score - prevRecent.riskScore)}).
                  </p>
                  <button type="button" className="link-action" onClick={() => handleOpenRecent(prevRecent)} disabled={busy !== null}>
                    지난 코스 다시 열기
                  </button>
                </div>
              )}
              {compareSaved && compareSaved.riskScore != null && (
                <div className="revisit-row">
                  <p>
                    저장한 코스 <strong>{compareSaved.title}</strong>는 <strong>{compareSaved.riskScore}/100</strong> — 지금 코스는{' '}
                    <strong>{course.risk.score}/100</strong> ({deltaWord(course.risk.score - compareSaved.riskScore)}).
                  </p>
                </div>
              )}
            </section>
          )}

          {showLoading ? (
            <div className="state-card state-loading" role="status" aria-live="polite">
              <p className="eyebrow">LOADING · 계산 중</p>
              <p className="state-title">AI 합의 데이터와 예보를 확인하고 있어요…</p>
              <p className="state-sub">
                GenRank.com 최근 4주 합의와 Open-Meteo 강수확률을 다시 읽어 실내 3곳의 순서를 계산하고 있습니다. 잠시만 기다려 주세요.
              </p>
              <div className="skeleton" aria-hidden="true">
                <span className="sk sk-title" />
                <span className="sk sk-line" />
                <span className="sk sk-line short" />
                <div className="sk-row">
                  <span className="sk sk-block" />
                  <span className="sk sk-block" />
                  <span className="sk sk-block" />
                </div>
                <span className="sk sk-line" />
                <span className="sk sk-line short" />
              </div>
            </div>
          ) : showEmpty ? (
            <div className="state-card state-empty" role="status">
              <p className="eyebrow">NO PLACES · 빈 결과</p>
              <p className="state-title">이 조건에 맞는 실내 장소가 부족해요</p>
              <p className="state-sub">
                지역이나 시간을 넓혀 다시 찾아 보세요. 현재 스냅샷에는 12개 지역의 카페·식당·스터디카페가 들어 있어요.
              </p>
              <div className="state-actions">
                <button type="button" className="btn-dark" onClick={() => handleRecover(3)} disabled={busy !== null}>
                  {busy === 'recover' ? '다시 찾는 중…' : '이 지역 3시간으로 다시 찾기'}
                </button>
                <button type="button" className="btn-outline" onClick={() => handleRecover(4)} disabled={busy !== null}>
                  4시간으로 넓혀 찾기
                </button>
                <Link className="link-action" href="/regions">
                  지역별 페이지 보기 →
                </Link>
              </div>
            </div>
          ) : showErrorState && fail ? (
            <div className="state-card state-error" role="alert">
              <p className="eyebrow">CONNECTION ERROR · 오류</p>
              <p className="state-title">코스를 불러오지 못했어요</p>
              <p className="state-sub">{fail.message}</p>
              <p className="state-sub">
                외부 API 응답이 지연될 때는 저장된 스냅샷(2026-12-20 회차)으로 다시 시도해 볼 수 있어요.
              </p>
              <div className="state-actions">
                <button type="button" className="btn-dark" onClick={handlePlan} disabled={busy !== null}>
                  다시 시도
                </button>
              </div>
            </div>
          ) : course ? (
            <ResultPanel
              course={course}
              national={national}
              busy={busy}
              notice={notice}
              copied={copied}
              savedActive={savedActive}
              onReplan={handleReplan}
              onVariant={handleVariant}
              onSwap={handleSwap}
              onPickAlt={handlePickAlt}
              onCopyLink={handleCopyLink}
              onCopyText={handleCopyText}
              onCopyReport={handleCopyReport}
              onToggleSave={handleToggleSave}
              onLiveMode={() => handleModeSwitch('live')}
              onRainMode={() => handleModeSwitch('rain')}
            />
          ) : !fail ? (
            <div className="alert">
              <span>코스를 불러오지 못했어요. 조건을 고르고 ‘코스 짜기’를 눌러 주세요.</span>
            </div>
          ) : null}
        </main>
      </div>

      <SavedPanel saved={saved} onLoad={handleLoadSaved} onDelete={handleDeleteSaved} />

      <footer className="footer">
        <div className="footer-grid">
          <div>
            <p className="footer-brand">
              <LogoMark width={22} height={22} /> 우천 코스
            </p>
            <p>
              AI 여러 곳이 함께 추천한 실내 장소로 비 오는 날의 짧은 코스를 짜는 웹앱. GenRank 개발·영상 공모전 2027
              개발 트랙 출품작이며 GenRank.com과 별개로 제작했습니다.
            </p>
            <p className="footer-links">
              <Link href="/regions">지역별 코스 12곳</Link>
              <span className="meta-dot">·</span>
              <Link href="/#consensus">AI 합의 격차 분석</Link>
              <span className="meta-dot">·</span>
              <a href="/sitemap.xml">sitemap.xml</a>
            </p>
          </div>
          <div>
            <p className="footer-h">데이터 출처</p>
            <p>
              장소·추천 근거:{' '}
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                출처: GenRank.com
              </a>{' '}
              API v2{meta?.editionLabel ? ` (${meta.editionLabel})` : ''} — AI 6곳의 지역 질문 답변 집계 · 매주 월요일 새 회차 업데이트
              {meta?.editionNextWeekStart ? ` (다음 갱신 ${meta.editionNextWeekStart})` : ''}
              <br />
              날씨:{' '}
              <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">
                Open-Meteo
              </a>{' '}
              — 시간별 강수확률·기온
              {meta && (
                <>
                  <br />
                  스냅샷: {meta.regionCount}개 지역 · {meta.questionCount}개 질문 · {meta.placeCount}곳 · 기준{' '}
                  {meta.editionWeekStart ?? '—'} · 방법론 v{meta.methodologyVersion ?? '—'}
                </>
              )}
            </p>
          </div>
        </div>
        {meta?.disclaimer && <p className="footer-note">{meta.disclaimer}</p>}
        <p className="footer-copy">© 2026 우천 코스 · 비상업 공모 출품작</p>
      </footer>
    </div>
  );
}
