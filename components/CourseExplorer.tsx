'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CoursePayload,
  LiveSummary,
  RegionLite,
  SavedCourse,
  Transport,
  WeatherMode,
} from '@/lib/types';
import CourseForm, { type Draft } from './CourseForm';
import ResultPanel from './ResultPanel';
import SavedPanel from './SavedPanel';
import { CloudRain, LogoMark } from './icons';

const STORAGE_KEY = 'rainy-course.saved.v1';

interface Props {
  regions: RegionLite[];
  initial: CoursePayload | null;
  initialLive: LiveSummary | null;
}

type BusyKind = 'plan' | 'replan' | 'variant' | 'swap' | 'alt' | 'live' | 'rain' | 'load';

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

function buildShareText(course: CoursePayload): string {
  const c = course.course;
  const w = course.weather;
  const lines: string[] = [];
  lines.push(`[우천 코스] ${c.headline}`);
  lines.push(
    `${c.startLabel}–${c.endLabel} · ${c.transportLabel} 이동 여유 ${c.bufferMinutes}분 포함 · ${course.params.regionName}`,
  );
  lines.push(`날씨: ${w.label} · ${w.window.summary}`);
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

export default function CourseExplorer({ regions, initial, initialLive }: Props) {
  const [draft, setDraft] = useState<Draft>(() => ({
    region: initial?.params.region ?? 'ulsan',
    hours: initial?.params.hours ?? 3,
    transport: initial?.params.transport ?? 'walk',
    mode: initial?.params.mode ?? 'rain',
  }));
  const [course, setCourse] = useState<CoursePayload | null>(initial);
  const [busy, setBusy] = useState<BusyKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<'link' | 'text' | null>(null);
  const [saved, setSaved] = useState<SavedCourse[]>([]);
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
  }, []);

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
    const res = await fetch(`/api/course?${buildParams(q).toString()}`, { cache: 'no-store' });
    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      /* 본문 없음 */
    }
    const obj = data as Partial<CoursePayload> & { error?: string };
    if (!res.ok || !obj?.ok) throw new Error(obj?.error || '코스를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    return data as CoursePayload;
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

  const flashCopied = useCallback((kind: 'link' | 'text') => {
    setCopied(kind);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), 2200);
  }, []);

  const handlePlan = useCallback(async () => {
    setBusy('plan');
    setError(null);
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
      setError(e instanceof Error ? e.message : '코스를 만들지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [draft, fetchCourse, scrollToResult, syncUrl]);

  const handleModeSwitch = useCallback(
    async (mode: WeatherMode) => {
      if (!course) {
        setDraft((d) => ({ ...d, mode }));
        return;
      }
      setBusy(mode === 'live' ? 'live' : 'rain');
      setError(null);
      setNotice(null);
      try {
        const p = course.params;
        const next = await fetchCourse({
          region: p.region,
          hours: p.hours,
          transport: p.transport,
          mode,
          seed: p.seed,
        });
        setCourse(next);
        setDraft({ region: next.params.region, hours: next.params.hours, transport: next.params.transport, mode });
        syncUrl(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : '코스를 만들지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, syncUrl],
  );

  const handleVariant = useCallback(async () => {
    if (!course) return;
    setBusy('variant');
    setError(null);
    try {
      const p = course.params;
      const next = await fetchCourse({
        region: p.region,
        hours: p.hours,
        transport: p.transport,
        mode: p.mode,
        seed: p.seed + 1,
      });
      setCourse(next);
      setNotice(`다음 순번의 후보로 새로 골랐어요 — ${next.course.routeLine}`);
      syncUrl(next);
      scrollToResult();
    } catch (e) {
      setError(e instanceof Error ? e.message : '코스를 만들지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [course, fetchCourse, scrollToResult, syncUrl]);

  const handleReplan = useCallback(async () => {
    if (!course) return;
    const prev = course;
    setBusy('replan');
    setError(null);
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
      setError(e instanceof Error ? e.message : '코스를 다시 짜지 못했어요.');
    } finally {
      setBusy(null);
    }
  }, [course, fetchCourse, scrollToResult, syncUrl]);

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
      setError(null);
      try {
        const p = course.params;
        const next = await fetchCourse({
          region: p.region,
          hours: p.hours,
          transport: p.transport,
          mode: p.mode,
          seed: p.seed,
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
        setError(e instanceof Error ? e.message : '장소를 바꾸지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, pinsExcept],
  );

  const handlePickAlt = useCallback(
    async (stopIdx: number, altId: string) => {
      if (!course) return;
      const stop = course.course.stops[stopIdx];
      if (!stop) return;
      setBusy('alt');
      setError(null);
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
          pins,
        });
        const newStop = next.course.stops[stopIdx];
        setCourse(next);
        if (newStop) setNotice(`‘${stop.place.name}’ 대신 ‘${newStop.place.name}’${josaRo(newStop.place.name)} 바꿨어요.`);
      } catch (e) {
        setError(e instanceof Error ? e.message : '장소를 바꾸지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [course, fetchCourse, pinsExcept],
  );

  const handleCopyLink = useCallback(async () => {
    if (!course) return;
    const p = course.params;
    const usp = new URLSearchParams({
      region: p.region,
      hours: String(p.hours),
      transport: p.transport,
      mode: p.mode,
      seed: String(p.seed),
    });
    const url = `${window.location.origin}${window.location.pathname}?${usp.toString()}`;
    const ok = await copyText(url);
    setNotice(ok ? '링크를 복사했어요. 열면 지금과 같은 조건으로 코스를 다시 짭니다.' : '링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.');
    if (ok) flashCopied('link');
  }, [course, flashCopied]);

  const handleCopyText = useCallback(async () => {
    if (!course) return;
    const ok = await copyText(buildShareText(course));
    setNotice(ok ? '코스 텍스트를 복사했어요. 메신저에 붙여 넣어 보세요. (출처 표기 포함)' : '텍스트를 복사하지 못했어요.');
    if (ok) flashCopied('text');
  }, [course, flashCopied]);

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
      },
      title: course.course.headline,
      routeLine: course.course.routeLine,
      stops: course.course.stops.map((s) => ({ time: s.startLabel, kindLabel: s.kindLabel, name: s.place.name })),
      maxPop: course.weather.window.maxPop,
      simulated: course.weather.simulated,
    };
    persistSaved([item, ...saved].slice(0, 10));
    setNotice('이 브라우저에 저장했어요. 아래 ‘저장한 코스’에서 다시 불러올 수 있어요.');
  }, [course, persistSaved, saved]);

  const handleLoadSaved = useCallback(
    async (item: SavedCourse) => {
      setBusy('load');
      setError(null);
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
        });
        setCourse(next);
        syncUrl(next);
        setNotice('저장한 코스를 불러왔어요. 지금 시각과 날씨 기준으로 다시 짰어요.');
        scrollToResult();
      } catch (e) {
        setError(e instanceof Error ? e.message : '저장한 코스를 불러오지 못했어요.');
      } finally {
        setBusy(null);
      }
    },
    [fetchCourse, scrollToResult, syncUrl],
  );

  const handleDeleteSaved = useCallback(
    (id: string) => {
      persistSaved(saved.filter((s) => s.id !== id));
    },
    [persistSaved, saved],
  );

  const meta = course?.meta;
  const liveMatches = live && live.region === draft.region ? live : null;

  return (
    <div className="app">
      <header className="masthead">
        <div className="masthead-inner">
          <a className="brand" href="/" aria-label="우천 코스 홈">
            <LogoMark />
            <span className="brand-name">우천 코스</span>
            <span className="brand-en">RAINY COURSE</span>
          </a>
          <div className="masthead-right">
            <span className="masthead-meta">GenRank.com API v2 × Open-Meteo</span>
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
              <strong>비 피해 다시 짜기</strong>로 강수 시간대에 맞춰 순서를 다시 맞춥니다.
            </p>
          </div>
        </aside>

        <main className="result-col" ref={resultRef}>
          {error && (
            <div className="alert" role="alert">
              <span>{error}</span>
              <button type="button" className="link-action" onClick={handlePlan} disabled={busy !== null}>
                다시 시도
              </button>
            </div>
          )}

          {course ? (
            <ResultPanel
              course={course}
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
              onToggleSave={handleToggleSave}
              onLiveMode={() => handleModeSwitch('live')}
              onRainMode={() => handleModeSwitch('rain')}
            />
          ) : (
            !error && (
              <div className="alert">
                <span>코스를 불러오지 못했어요. 조건을 고르고 ‘코스 짜기’를 눌러 주세요.</span>
              </div>
            )
          )}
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
          </div>
          <div>
            <p className="footer-h">데이터 출처</p>
            <p>
              장소·추천 근거:{' '}
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">
                출처: GenRank.com
              </a>{' '}
              API v2{meta?.editionLabel ? ` (${meta.editionLabel})` : ''} — AI 6곳의 지역 질문 답변 집계
              <br />
              날씨:{' '}
              <a href="https://open-meteo.com" target="_blank" rel="noreferrer">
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
