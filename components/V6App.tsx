'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CoursePayload,
  LiveSummary,
  NationalDiscovery,
  RecentCourse,
  RegionLite,
  SavedCourse,
  Transport,
  WeatherMode,
} from '@/lib/types';
import type { HomeInsights } from '@/lib/insights';
import type { StormSim } from '@/lib/storm';
import { buildEvacReportText } from '@/lib/report';
import PlannerHero from './v6/PlannerHero';
import DiscoveryBoard from './v6/DiscoveryBoard';
import ResultDetail, { type V6Copied } from './v6/ResultDetail';
import WeeklyShift from './v6/WeeklyShift';
import SavedPlans from './v6/SavedPlans';
import EvidenceSection from './v6/EvidenceSection';
import { V6EmptyState, V6ErrorState, V6FallbackBanner, V6LoadingState } from './v6/V6States';
import { buildCourseIcs, buildSharePreview, courseShareUrl, downloadIcs } from './v6/courseActions';
import type { Draft, Preset } from './v6/types';
import { LogoMark } from './icons';

const STORAGE_KEY = 'rainy-course.saved.v1';
const RECENT_KEY = 'rainy-course.recent.v1';
const SLOW_MS = 1200;

type BusyKind = 'plan' | 'replan' | 'variant' | 'swap' | 'alt' | 'recheck' | 'load' | 'recover';

interface Props {
  regions: RegionLite[];
  initial: CoursePayload | null;
  initialLive: LiveSummary | null;
  national: NationalDiscovery;
  insights: HomeInsights;
  storm: StormSim | null;
  initialFlags: { replay: boolean; watch: boolean };
}

interface CourseRequest {
  region: string;
  hours: 2 | 3 | 4;
  transport: Transport;
  mode: WeatherMode;
  seed: number;
  replan?: boolean;
  fresh?: boolean;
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
  if (q.fresh) usp.set('fresh', '1');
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
  return recentSignature({ params: p.params, routeLine: p.course.stops.map((s) => s.place.name).join('>') });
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
  const line = next.course.stops.map((s) => `${s.startLabel} ${s.kindLabel} ${s.place.name}`).join(' → ');
  if (sameOrder) {
    return next.weather.simulated
      ? '비 피해 다시 짰어요. 바뀐 소나기 시간대에도 지금 순서가 가장 좋아요.'
      : '최신 예보를 다시 확인했어요. 예보가 크게 달라지지 않아 지금 순서를 그대로 뒀어요.';
  }
  if (sameSet) return `비 피해 다시 짰어요. 비 집중 시간대가 바뀌어 순서를 바꿨어요 — ${line}`;
  return `비 피해 다시 짰어요. 바뀐 예보에 맞춰 장소와 순서를 새로 골랐어요 — ${line}`;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback */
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

function stormKeyOf(p: CoursePayload): string {
  return [p.params.region, p.params.hours, p.params.transport, p.params.seed, p.course.stops.map((s) => s.place.id).join(',')].join('|');
}

function dateKo(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

export default function V6App({ regions, initial, initialLive, national, insights, storm, initialFlags }: Props) {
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
  const [copied, setCopied] = useState<V6Copied>(null);
  const [icsSaved, setIcsSaved] = useState(false);
  const [saved, setSaved] = useState<SavedCourse[]>([]);
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [recent, setRecent] = useState<RecentCourse[]>([]);
  const [live, setLive] = useState<LiveSummary | null>(initialLive);
  const [replayMode, setReplayMode] = useState(initialFlags.replay);
  const [watchMode] = useState(initialFlags.watch);
  const [stormSim, setStormSim] = useState<StormSim | null>(storm);
  const [stormPick, setStormPick] = useState<string>('now');
  const [stormBusy, setStormBusy] = useState(false);
  const [savedCompare, setSavedCompare] = useState<ResultSavedCompare | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqSeq = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) setSaved(arr as SavedCourse[]);
      }
      const rawRecent = window.localStorage.getItem(RECENT_KEY);
      if (rawRecent) {
        const arr = JSON.parse(rawRecent);
        if (Array.isArray(arr)) setRecent(arr as RecentCourse[]);
      }
    } catch {
      /* localStorage 사용 불가 무시 */
    }
    setSavedLoaded(true);
  }, []);

  useEffect(() => {
    if (!busy) {
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [busy]);

  // 최근 본 코스 기록 (브라우저 localStorage에만 보관)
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

  // 순서 역전 시뮬레이터 — 코스가 바뀌면 같은 3곳을 고정한 채 폭우 시점별 순서를 서버에서 다시 계산
  useEffect(() => {
    if (!course) return;
    const key = stormKeyOf(course);
    if (stormSim?.courseKey === key) return;
    let cancelled = false;
    setStormBusy(true);
    const usp = new URLSearchParams({
      region: course.params.region,
      hours: String(course.params.hours),
      transport: course.params.transport,
      mode: course.params.mode,
      seed: String(course.params.seed),
    });
    if (course.params.replan) usp.set('replan', '1');
    usp.set('start', String(course.course.stops[0]?.startMin ?? 0));
    usp.set('lock', course.course.stops.map((s) => s.place.id).join(','));
    fetch(`/api/storm?${usp.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (d?.ok && d.sim) {
          setStormSim(d.sim as StormSim);
          setStormPick('now');
        }
      })
      .catch(() => {
        /* 실패 시 기존 값 유지 */
      })
      .finally(() => {
        if (!cancelled) setStormBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [course, stormSim]);

  const persistSaved = useCallback((next: SavedCourse[]) => {
    setSaved(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* 무시 */
    }
  }, []);

  const flashCopied = useCallback((kind: V6Copied) => {
    setCopied(kind);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), 2400);
  }, []);

  const syncUrl = useCallback(
    (p: CoursePayload, opts: { replay?: boolean } = {}) => {
      try {
        const usp = new URLSearchParams({
          region: p.params.region,
          hours: String(p.params.hours),
          transport: p.params.transport,
          mode: p.params.mode,
          seed: String(p.params.seed),
        });
        if (p.params.replan) usp.set('replan', '1');
        if (opts.replay ?? replayMode) usp.set('replay', '1');
        if (watchMode) usp.set('watch', '1');
        window.history.replaceState(null, '', `${window.location.pathname}?${usp.toString()}`);
      } catch {
        /* 무시 */
      }
    },
    [replayMode, watchMode],
  );

  const fetchCourse = useCallback(async (q: CourseRequest): Promise<CoursePayload> => {
    let res: Response;
    const usp = buildParams(q);
    try {
      const mock = new URLSearchParams(window.location.search).get('mock');
      if (mock === 'empty' || mock === 'error') usp.set('mock', mock);
    } catch {
      /* 무시 */
    }
    try {
      res = await fetch(`/api/course?${usp.toString()}`, { cache: 'no-store' });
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
      setCourse(null);
      setNotice(null);
    }
  }, []);

  const scrollToResult = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(max-width: 900px)').matches) {
      document.getElementById('live-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const runPlan = useCallback(
    async (nextDraft: Draft, opts: { kind?: BusyKind; fresh?: boolean; scroll?: boolean } = {}) => {
      const seq = ++reqSeq.current;
      setBusy(opts.kind ?? 'plan');
      setFail(null);
      setNotice(null);
      setSavedCompare(null);
      try {
        const next = await fetchCourse({ ...nextDraft, seed: 0, fresh: opts.fresh });
        if (seq !== reqSeq.current) return;
        setCourse(next);
        setDraft({
          region: next.params.region,
          hours: next.params.hours,
          transport: next.params.transport,
          mode: next.params.mode,
        });
        setReplayMode(false);
        setIcsSaved(false);
        syncUrl(next, { replay: false });
        if (opts.scroll) scrollToResult();
      } catch (e) {
        if (seq !== reqSeq.current) return;
        registerFailure(e, '코스를 만들지 못했어요.');
      } finally {
        if (seq === reqSeq.current) setBusy(null);
      }
    },
    [fetchCourse, registerFailure, scrollToResult, syncUrl],
  );

  const handleCheck = useCallback(() => {
    void runPlan(draft, { kind: 'plan', scroll: true });
  }, [draft, runPlan]);

  const handleDraftChange = useCallback(
    (next: Draft) => {
      setDraft(next);
      void runPlan(next, { kind: 'plan' });
    },
    [runPlan],
  );

  const handlePreset = useCallback(
    (preset: Preset) => {
      const next = { ...draft, ...preset.patch };
      setDraft(next);
      void runPlan(next, { kind: 'plan', scroll: true });
    },
    [draft, runPlan],
  );

  const handleRecover = useCallback(
    async (hours: 2 | 3 | 4 = 3) => {
      const nextDraft: Draft = { region: draft.region || 'ulsan', hours, transport: draft.transport || 'walk', mode: 'rain' };
      setDraft(nextDraft);
      await runPlan(nextDraft, { kind: 'recover', scroll: true });
    },
    [draft.region, draft.transport, runPlan],
  );

  const handleModeSwitch = useCallback(
    async (mode: WeatherMode) => {
      if (!course) {
        const next = { ...draft, mode };
        setDraft(next);
        void runPlan(next, { kind: 'plan' });
        return;
      }
      const seq = ++reqSeq.current;
      setBusy('plan');
      setFail(null);
      setNotice(null);
      try {
        const p = course.params;
        const next = await fetchCourse({ region: p.region, hours: p.hours, transport: p.transport, mode, seed: p.seed, replan: p.replan });
        if (seq !== reqSeq.current) return;
        setCourse(next);
        setDraft({ region: next.params.region, hours: next.params.hours, transport: next.params.transport, mode });
        syncUrl(next);
      } catch (e) {
        if (seq !== reqSeq.current) return;
        registerFailure(e, '코스를 만들지 못했어요.');
      } finally {
        if (seq === reqSeq.current) setBusy(null);
      }
    },
    [course, draft, fetchCourse, registerFailure, runPlan, syncUrl],
  );

  const handleRecheck = useCallback(async () => {
    if (!course) {
      void runPlan(draft, { kind: 'recheck', fresh: true });
      return;
    }
    const prev = course;
    const seq = ++reqSeq.current;
    setBusy('recheck');
    setFail(null);
    setNotice(null);
    try {
      const p = prev.params;
      const next = await fetchCourse({
        region: p.region,
        hours: p.hours,
        transport: p.transport,
        mode: p.mode,
        seed: p.seed,
        replan: p.replan,
        fresh: true,
      });
      if (seq !== reqSeq.current) return;
      const sameOrder = prev.course.stops.map((s) => s.place.id).join('|') === next.course.stops.map((s) => s.place.id).join('|');
      setCourse(next);
      if (sameOrder) {
        setNotice(`최신 예보를 다시 읽었어요. 순서는 그대로 — ${next.course.routeLine} · 비 노출 ${next.risk.score}점.`);
      } else {
        setNotice(
          `예보가 바뀌어 순서를 다시 계산했어요 — ${next.course.routeLine} · 비 노출 ${prev.risk.score}점 → ${next.risk.score}점 (${
            next.risk.score - prev.risk.score > 0 ? '+' : ''
          }${next.risk.score - prev.risk.score})`,
        );
      }
      syncUrl(next);
    } catch (e) {
      if (seq !== reqSeq.current) return;
      registerFailure(e, '예보를 다시 확인하지 못했어요.');
    } finally {
      if (seq === reqSeq.current) setBusy(null);
    }
  }, [course, draft, fetchCourse, registerFailure, runPlan, syncUrl]);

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
      setIcsSaved(false);
      setNotice(`다음 순번의 후보로 새로 골랐어요 — ${next.course.routeLine}`);
      syncUrl(next);
    } catch (e) {
      registerFailure(e, '코스를 만들지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [course, fetchCourse, registerFailure, syncUrl]);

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
        seed: p.mode === 'rain' ? p.seed + 1 : p.seed,
        replan: true,
      });
      setCourse(next);
      setIcsSaved(false);
      setNotice(buildReplanNotice(prev, next));
      syncUrl(next);
    } catch (e) {
      registerFailure(e, '코스를 다시 짜지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [course, fetchCourse, registerFailure, syncUrl]);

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
          replan: p.replan,
          pins: pinsExcept(course, stopIdx),
          avoid: [stop.place.id],
        });
        const newStop = next.course.stops[stopIdx];
        if (newStop && newStop.place.id !== stop.place.id) {
          setCourse(next);
          setIcsSaved(false);
          setNotice(`1탭 교체 — ‘${stop.place.name}’ 대신 ‘${newStop.place.name}’${josaRo(newStop.place.name)} 바꿨어요. 비 노출 ${next.risk.score}점.`);
          syncUrl(next);
        } else {
          setNotice('바꿀 수 있는 다른 후보가 없어요. ‘대안’ 목록이나 ‘다른 코스 보기’를 눌러 보세요.');
        }
      } catch (e) {
        registerFailure(e, '장소를 바꾸지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, pinsExcept, registerFailure, syncUrl],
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
        setIcsSaved(false);
        if (newStop) setNotice(`‘${stop.place.name}’ 대신 ‘${newStop.place.name}’${josaRo(newStop.place.name)} 바꿨어요. 비 노출 ${next.risk.score}점.`);
        syncUrl(next);
      } catch (e) {
        registerFailure(e, '장소를 바꾸지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, pinsExcept, registerFailure, syncUrl],
  );

  const handleCopyLink = useCallback(async () => {
    if (!course) return;
    const url = courseShareUrl(course, window.location.origin);
    const ok = await copyText(url);
    setNotice(ok ? '코스 링크를 복사했어요. 받은 사람도 같은 조건으로 같은 순서를 열어요.' : '링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.');
    if (ok) flashCopied('link');
  }, [course, flashCopied]);

  const handleCopyText = useCallback(async () => {
    if (!course) return;
    const url = courseShareUrl(course, window.location.origin);
    const ok = await copyText(buildSharePreview(course, url));
    setNotice(ok ? '공유 문구를 복사했어요. 메신저에 붙여 넣어 보세요. (출처 표기 포함)' : '공유 문구를 복사하지 못했어요.');
    if (ok) flashCopied('text');
  }, [course, flashCopied]);

  const handleCopyReport = useCallback(async () => {
    if (!course) return;
    const url = courseShareUrl(course, window.location.origin);
    const ok = await copyText(buildEvacReportText(course, url));
    setNotice(ok ? '대피 리포트를 복사했어요. “비 노출 NN/100 · AI 6곳 합의 장소 3곳” 요약과 코스 링크가 함께 들어 있어요.' : '대피 리포트를 복사하지 못했어요.');
    if (ok) flashCopied('text');
  }, [course, flashCopied]);

  const handleDownloadIcs = useCallback(() => {
    if (!course) return;
    try {
      const url = courseShareUrl(course, window.location.origin);
      const ics = buildCourseIcs(course, url);
      downloadIcs(`rainy-course-${course.params.region}-${course.params.hours}h.ics`, ics);
      setIcsSaved(true);
      setNotice(
        `캘린더 파일(.ics)을 내려받았어요 — 오늘 ${course.course.startLabel}–${course.course.endLabel}, 3곳 시간·이동·출처(GenRank.com)와 출발 30분 전 알림이 들어 있어요.`,
      );
      flashCopied('ics');
    } catch {
      setNotice('캘린더 파일을 만들지 못했어요. 코스 링크를 복사해 캘린더 앱에 붙여 넣어 보세요.');
    }
  }, [course, flashCopied]);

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
      stops: course.course.stops.map((s) => ({
        time: s.startLabel,
        kindLabel: s.kindLabel,
        name: s.place.name,
        id: s.place.id,
        capModels: s.place.capModels,
        recentModels: s.place.recentModels,
        avgRank: s.place.avgRank,
      })),
      maxPop: course.weather.window.maxPop,
      simulated: course.weather.simulated,
      riskScore: course.risk.score,
      riskGradeLabel: course.risk.gradeLabel,
      riskSummary: course.risk.summary,
      editionLabel: course.meta.editionLabel,
      editionWeekStart: course.meta.editionWeekStart,
    };
    persistSaved([item, ...saved].slice(0, 10));
    setNotice('이 브라우저에 저장했어요. 아래 ‘저장한 비 오는 날 계획’에서 다시 계산하거나 리플레이로 비교할 수 있어요.');
  }, [course, persistSaved, saved]);

  const handleLoadSaved = useCallback(
    async (item: SavedCourse) => {
      setBusy('load');
      setFail(null);
      setNotice(null);
      setSavedCompare(null);
      setDraft({
        region: item.params.region,
        hours: item.params.hours,
        transport: item.params.transport,
        mode: item.params.mode,
      });
      try {
        // 저장 당시 3곳을 그대로 재현한다 — 장소 id가 있으면 pin으로 고정해 교체한 장소까지 같은 코스로 다시 계산
        const pins: Record<number, string> = {};
        item.stops.forEach((s, i) => {
          if (s.id) pins[i] = s.id;
        });
        const next = await fetchCourse({
          region: item.params.region,
          hours: item.params.hours,
          transport: item.params.transport,
          mode: item.params.mode,
          seed: item.params.seed,
          replan: item.params.replan,
          pins: Object.keys(pins).length ? pins : undefined,
        });
        setCourse(next);
        setIcsSaved(false);
        setSavedCompare({
          savedAt: dateKo(item.savedAt),
          oldScore: item.riskScore ?? next.risk.score,
          oldTitle: item.title,
          stops: item.stops.map((s) => ({
            name: s.name,
            oldCap: s.capModels ?? null,
            newCap: next.course.stops.find((x) => x.place.name === s.name)?.place.capModels ?? null,
          })),
        });
        setReplayMode(false);
        syncUrl(next, { replay: false });
        setNotice('저장한 코스를 지금 시각·예보·합의 기준으로 다시 계산했어요. 저장 당시와 차이를 결과 위에 표시했어요.');
        scrollToResult();
      } catch (e) {
        registerFailure(e, '저장한 코스를 불러오지 못했어요.');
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

  const showEmpty = fail?.code === 'NO_DATA' && !course;
  const showLoading = !!busy && slow;
  const showFallbackBanner = !!fail && fail.code !== 'NO_DATA' && !!course;
  const showErrorState = !!fail && fail.code !== 'NO_DATA' && !course;

  const replaySaved = useMemo(() => {
    if (!replayMode || !course) return null;
    const p = course.params;
    return (
      saved.find(
        (s) =>
          s.params.region === p.region && s.params.hours === p.hours && s.params.transport === p.transport && s.params.mode === p.mode && s.params.seed === p.seed,
      ) ?? null
    );
  }, [replayMode, course, saved]);
  const replayChangedStops = useMemo(() => {
    if (!course || !replaySaved) return 0;
    const savedNames = new Set(replaySaved.stops.map((s) => s.name));
    return course.course.stops.filter((s) => !savedNames.has(s.place.name)).length;
  }, [course, replaySaved]);

  const shareUrl = course ? courseShareUrl(course, 'https://rainy-course.vercel.app') : '';
  const sharePreview = course ? buildSharePreview(course, shareUrl) : '';

  return (
    <div className="v6-app">
      <header className="v6-masthead">
        <div className="v6-masthead-inner">
          <Link className="v6-brand" href="/" aria-label="우천 코스 홈">
            <LogoMark width={26} height={26} />
            <span className="v6-brand-name">우천 코스</span>
            <span className="v6-brand-en">RAINY COURSE</span>
          </Link>
          <nav className="v6-nav" aria-label="주요 메뉴">
            <Link href="/insights">우천 실측표</Link>
            <Link href="/regions">지역별</Link>
            <a href="#saved" className="v6-nav-saved">
              저장
              {saved.length > 0 && <span className="v6-nav-count">{saved.length}</span>}
            </a>
          </nav>
        </div>
      </header>

      <main className="v6-main">
        <PlannerHero
          regions={regions}
          national={national}
          draft={draft}
          busy={busy}
          course={course}
          storm={stormSim}
          stormPick={stormPick}
          onStormPick={setStormPick}
          onDraftChange={handleDraftChange}
          onPreset={handlePreset}
          onCheck={handleCheck}
          onCopyLink={handleCopyLink}
          onDownloadIcs={handleDownloadIcs}
          onRecheck={handleRecheck}
          copied={copied}
          live={live}
          notice={notice}
          icsSaved={icsSaved}
        />

        {showFallbackBanner && fail && (
          <div className="v6-shell">
            <V6FallbackBanner editionLabel={course?.meta.editionLabel ?? null} message={fail.message} busy={busy} onRetry={handleCheck} />
          </div>
        )}

        {showLoading && (
          <div className="v6-shell">
            <V6LoadingState />
          </div>
        )}
        {showEmpty && (
          <div className="v6-shell">
            <V6EmptyState busy={busy} onRecover={handleRecover} onReset={() => void runPlan({ region: 'ulsan', hours: 3, transport: 'walk', mode: 'rain' }, { kind: 'recover', scroll: true })} />
          </div>
        )}
        {showErrorState && fail && (
          <div className="v6-shell">
            <V6ErrorState message={fail.message} busy={busy} onRetry={handleCheck} />
          </div>
        )}

        {replayMode && course && savedLoaded && (
          <div className="v6-shell">
            <section className="v6-replay" role="status" aria-labelledby="replay-title">
              <p className="v6-card-eyebrow" id="replay-title">
                REPLAY · 저장 코스 리플레이
              </p>
              {replaySaved ? (
                <p className="v6-replay-line">
                  {dateKo(replaySaved.savedAt)}에 저장한 <strong>{replaySaved.title}</strong> — 저장 당시 <strong>{replaySaved.riskScore}/100</strong> → 오늘 다시 짠
                  코스는 <strong>{course.risk.score}/100</strong> ({course.risk.score === (replaySaved.riskScore ?? course.risk.score) ? '변동 없음' : `${course.risk.score - (replaySaved.riskScore ?? course.risk.score) > 0 ? '+' : ''}${course.risk.score - (replaySaved.riskScore ?? course.risk.score)}점`}) · 장소{' '}
                  <strong>{replayChangedStops}곳 바뀜</strong>
                  <br />
                  저장 당시: {replaySaved.routeLine}
                  <br />
                  오늘 코스: {course.course.routeLine}
                </p>
              ) : (
                <p className="v6-replay-line">
                  리플레이 링크로 열었어요 — 이 브라우저에 같은 조건의 저장 기록이 없어 오늘 기준으로 다시 계산했습니다. 저장해 두면 다음에는 저장 당시 비 노출 점수와 경로를
                  나란히 비교합니다.
                </p>
              )}
              <button
                type="button"
                className="v6-text-btn"
                onClick={() => {
                  setReplayMode(false);
                  if (course) syncUrl(course, { replay: false });
                }}
              >
                리플레이 닫기
              </button>
            </section>
          </div>
        )}

        {course && (
          <>
            <DiscoveryBoard national={national} course={course} storm={stormSim} stormPick={stormPick} onStormPick={setStormPick} />
            <ResultDetail
              course={course}
              busy={busy}
              copied={copied}
              savedActive={savedActive}
              notice={notice}
              shareUrl={shareUrl}
              sharePreview={sharePreview}
              icsSaved={icsSaved}
              onReplan={handleReplan}
              onVariant={handleVariant}
              onSwap={handleSwap}
              onPickAlt={handlePickAlt}
              onCopyLink={handleCopyLink}
              onCopyText={handleCopyText}
              onCopyReport={handleCopyReport}
              onDownloadIcs={handleDownloadIcs}
              onRecheck={handleRecheck}
              onToggleSave={handleToggleSave}
              onLiveMode={() => void handleModeSwitch('live')}
              onRainMode={() => void handleModeSwitch('rain')}
              savedCompare={savedCompare}
            />
            <WeeklyShift course={course} weekly={national.weekly} watchMode={watchMode} savedCount={saved.length} />
          </>
        )}

        <SavedPlans saved={saved} onLoad={handleLoadSaved} onDelete={handleDeleteSaved} busy={busy} />

        <EvidenceSection insights={insights} />
      </main>

      <footer className="v6-footer">
        <div className="v6-footer-grid">
          <div>
            <p className="v6-footer-brand">
              <LogoMark width={22} height={22} /> 우천 코스
            </p>
            <p>
              AI 6곳이 추천한 장소의 합의 갈림(GenRank.com)과 시간별 비 노출(Open-Meteo)로 비 오는 날 실내 3곳의 순서를 계산하는 웹앱. 폭우 시각이 옮겨지면 같은 3곳의
              순서가 뒤집힙니다. GenRank 개발·영상 공모전 2027 개발 트랙 출품작이며 GenRank.com과 별개로 제작했습니다.
            </p>
            <p className="v6-footer-links">
              <Link href="/insights">우천 실측표 4장</Link>
              <span className="v6-dot">·</span>
              <Link href="/regions">지역별 코스 12곳</Link>
              <span className="v6-dot">·</span>
              <Link href="/category/cafe">카페</Link>
              <span className="v6-dot">·</span>
              <Link href="/category/dining">식당</Link>
              <span className="v6-dot">·</span>
              <Link href="/category/study">스터디카페</Link>
              <span className="v6-dot">·</span>
              <a href="/sitemap.xml">sitemap.xml</a>
            </p>
          </div>
          <div>
            <p className="v6-footer-h">데이터 출처</p>
            <p>
              장소·추천 근거:{' '}
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                출처: GenRank.com
              </a>{' '}
              API v2{initial?.meta.editionLabel ? ` (${initial.meta.editionLabel})` : ''} — AI 6곳의 지역 질문 답변 집계 · 매주 월요일 새 회차 업데이트
              {national.nextWeekStart ? ` (다음 갱신 ${national.nextWeekStart})` : ''}
              <br />
              날씨:{' '}
              <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">
                Open-Meteo
              </a>{' '}
              — 시간별 강수확률·기온
              <br />
              스냅샷: {national.regionCount}개 지역 · {national.questionCount}개 질문 · {national.uniquePlaces.toLocaleString('ko-KR')}곳 · 기준{' '}
              {national.editionWeekStart ?? '—'} · 라이브 API 응답을 주간 캐시로 읽고, 응답 장애 시에만 스냅샷으로 대체합니다.
            </p>
          </div>
        </div>
        {initial?.meta.disclaimer && <p className="v6-footer-note">{initial.meta.disclaimer}</p>}
        <p className="v6-footer-copy">© 2026 우천 코스 · 비상업 공모 출품작 · v6.0</p>
      </footer>
    </div>
  );
}

interface ResultSavedCompare {
  savedAt: string;
  oldScore: number;
  oldTitle: string;
  stops: { name: string; oldCap: number | null; newCap: number | null }[];
}
