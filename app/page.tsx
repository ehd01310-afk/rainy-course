import CourseExplorer from '@/components/CourseExplorer';
import { findRegion, getRegionsLite } from '@/lib/snapshot';
import { buildCourse, parseCourseQuery } from '@/lib/service';
import { getLiveForecast } from '@/lib/weather';
import { computeNationalConsensus } from '@/lib/consensus';
import { getHomeInsights } from '@/lib/insights';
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

  // 전국 12개 지역 1,992곳 실측 헤드라인 + 빗길 AI 실측표 4장 — 서버에서 계산해 첫 SSR HTML 상단에 그대로 노출
  const national = computeNationalConsensus();
  const insights = getHomeInsights();
  // 순서 역전 시뮬레이터 — 같은 3곳을 고정한 채 코스 안 정시마다 폭우 시점을 옮긴 4가지 순서/점수도 SSR HTML에 포함
  const storm = initial ? buildStormSim(initial) : null;

  return (
    <CourseExplorer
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
