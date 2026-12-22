import CourseExplorer from '@/components/CourseExplorer';
import { findRegion, getRegionsLite } from '@/lib/snapshot';
import { buildCourse, parseCourseQuery } from '@/lib/service';
import { getLiveForecast } from '@/lib/weather';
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

  return <CourseExplorer regions={getRegionsLite()} initial={initial} initialLive={initialLive} />;
}
