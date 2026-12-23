import V6App from '@/components/V6App';
import { findRegion, getRegionsLite } from '@/lib/snapshot';
import { buildCourse, parseCourseQuery } from '@/lib/service';
import { getLiveForecast } from '@/lib/weather';
import { getHomeInsights } from '@/lib/insights';
import { getNationalDiscovery } from '@/lib/discovery';
import { buildStormSim } from '@/lib/storm';
import type { CoursePayload, LiveSummary } from '@/lib/types';

export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = (await searchParams) ?? {};
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === 'string') usp.set(k, v);
  }

  let initial: CoursePayload | null = null;
  const q = parseCourseQuery(usp, false);
  try {
    initial = await buildCourse(q);
  } catch {
    try {
      initial = await buildCourse(parseCourseQuery(new URLSearchParams(), false));
    } catch {
      initial = null;
    }
  }

  const region = findRegion(initial?.params.region ?? q.region) ?? findRegion('ulsan');
  let initialLive: LiveSummary | null = null;
  if (region) {
    try {
      const live = await getLiveForecast(region, {});
      if (live.source === 'open-meteo' && live.current) {
        initialLive = {
          region: region.slug,
          shortName: region.shortName,
          tempC: live.current.tempC,
          pop: live.current.pop,
          text: live.current.text,
          fetchedAt: live.fetchedAt,
        };
      }
    } catch {
      initialLive = null;
    }
  }

  // v6.0 — 요청 시점마다 스냅샷 1,992개 항목에서 다시 세는 전국 발견(합의율·갈림·쏠림·폭우 순서 역전·주간 변동)
  const national = getNationalDiscovery();
  const insights = getHomeInsights();
  // 순서 역전 시뮬레이터 — 같은 3곳을 고정한 채 코스 안 정시마다 폭우 시점을 옮긴 4가지 순서/점수도 SSR HTML에 포함
  const storm = initial ? buildStormSim(initial) : null;

  return (
    <V6App
      regions={getRegionsLite()}
      initial={initial}
      initialLive={initialLive}
      national={national}
      insights={insights}
      storm={storm}
      initialFlags={{ replay: q.replay, watch: q.watch }}
    />
  );
}
