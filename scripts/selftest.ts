/**
 * 키 없이 도는 플래너 자체 점검 — 12개 지역 × 2·3·4시간 × 3이동수단 × 시나리오
 *   npm run selftest
 */
import { getSnapshot } from '../lib/snapshot';
import { planCourse } from '../lib/course';
import { getSimForecast } from '../lib/weather';
import { buildStormSim } from '../lib/storm';
import { getNationalDiscovery } from '../lib/discovery';
import type { Transport } from '../lib/types';

const snapshot = getSnapshot();
const transports: Transport[] = ['walk', 'transit', 'car'];
const hoursList: (2 | 3 | 4)[] = [2, 3, 4];
let checked = 0;
const failures: string[] = [];

function assert(cond: boolean, msg: string) {
  if (!cond) failures.push(msg);
}

const now = new Date();
for (const region of snapshot.regions) {
  for (const hours of hoursList) {
    for (const transport of transports) {
      const forecast = getSimForecast(now, 8, 'rain');
      const c = planCourse(forecast, {
        regionSlug: region.slug,
        hours,
        transport,
        mode: 'rain',
        seed: 0,
        replan: false,
        pins: {},
        avoid: [],
        now,
      });
      checked++;
      const tag = `${region.slug}/${hours}h/${transport}`;
      const stops = c.course.stops;
      assert(stops.length === 3, `${tag}: 3곳이 아님`);
      assert(new Set(stops.map((s) => s.place.id)).size === 3, `${tag}: 장소 중복`);
      const budget = stops.reduce((a, s) => a + s.dwellMin, 0) + c.course.legs.reduce((a, l) => a + l.minutes, 0);
      assert(budget === hours * 60, `${tag}: 시간 합계 ${budget} != ${hours * 60}`);
      assert(stops.every((s) => s.place.models >= 1), `${tag}: 합의 AI 수 0`);
      assert(stops.every((s) => s.place.questionUrl.startsWith('https://www.genrank.com/ko-kr/q/')), `${tag}: 출처 링크`);
      assert(stops.every((s) => s.alternatives.length >= 3), `${tag}: 대안 부족`);
      assert(c.course.explanation.length >= 2, `${tag}: 설명 부족`);
      assert(c.risk.score >= 0 && c.risk.score <= 100, `${tag}: 비 노출 점수 범위 ${c.risk.score}`);
      assert(c.risk.components.length === 3, `${tag}: 리스크 구성요소 3개가 아님`);
      assert(
        c.consensus.all.total === c.consensus.places &&
          c.consensus.all.strong + c.consensus.all.partial + c.consensus.all.solo === c.consensus.all.total,
        `${tag}: 합의 집계 불일치`,
      );
      assert(c.consensus.topConsensus.every((p) => p.questionUrl.startsWith('https://www.genrank.com/ko-kr/q/')), `${tag}: 합의 장소 출처 링크`);
      // v6.0 — 6-AI 합의 매트릭스 · 1→2→3 지도 길찾기 · 합의 점 표시
      assert(c.matrix.rows.length >= 5, `${tag}: 합의 매트릭스 행 부족`);
      assert(c.matrix.models.length === c.meta.totalModels, `${tag}: 매트릭스 AI 열 수`);
      assert(
        c.matrix.rows.every((r) => r.panelModels === r.modelIds.length && r.modelIds.every((id) => c.matrix.models.some((m) => m.id === id))),
        `${tag}: 매트릭스 점·합의 수 불일치`,
      );
      assert(
        c.matrix.questionLinks.length >= 1 && c.matrix.questionLinks.every((q) => q.url.startsWith('https://www.genrank.com/ko-kr/q/')),
        `${tag}: 매트릭스 GenRank 출처 링크`,
      );
      assert(c.course.routeMapUrl.startsWith('https://www.google.com/maps/dir/?api=1&travelmode='), `${tag}: 전체 순서 길찾기 URL`);
      assert(
        stops.every((s) => s.place.panelModelIds.every((id) => c.matrix.models.some((m) => m.id === id)) && s.place.panelModels === s.place.panelModelIds.length),
        `${tag}: 장소별 패널 AI 점`,
      );
      assert(stops.every((s) => s.place.naverMapUrl.startsWith('https://map.naver.com/') && s.place.googleMapUrl.startsWith('https://www.google.com/maps/')), `${tag}: 장소별 지도 링크`);
    }
  }
}

// 결정성 · 핀 · 교체 · 재계획
const baseOpts = { regionSlug: 'ulsan', hours: 3 as const, transport: 'walk' as const, mode: 'rain' as const, seed: 0, replan: false, pins: {}, avoid: [] as string[], now };
const a = planCourse(getSimForecast(now, 8, 'rain'), baseOpts);
const b = planCourse(getSimForecast(now, 8, 'rain'), baseOpts);
assert(a.course.routeLine === b.course.routeLine, '결정성: 같은 입력인데 결과가 다름');
const pinned = planCourse(getSimForecast(now, 8, 'rain'), { ...baseOpts, seed: 1, pins: { 0: a.course.stops[0].place.id } });
assert(pinned.course.stops[0].place.id === a.course.stops[0].place.id, 'pin: 지정한 장소가 유지되지 않음');
const avoided = planCourse(getSimForecast(now, 8, 'rain'), { ...baseOpts, avoid: [a.course.stops[0].place.id] });
assert(avoided.course.stops[0].place.id !== a.course.stops[0].place.id, 'avoid: 다른 장소로 바뀌지 않음');
const replan = planCourse(getSimForecast(now, 8, 'squall'), { ...baseOpts, seed: 1, replan: true });
assert(replan.course.routeLine !== a.course.routeLine, 'replan: 결과가 그대로');

// 순서 역전 시뮬레이터 — 같은 3곳 고정, 폭우 시점을 한 시간씩 옮겨 순서·비 노출 점수 재계산
const sim = buildStormSim(a);
assert(sim.variants.length >= 2, 'storm: 변형이 2개 미만');
assert(sim.variants[0].key === 'now' && sim.variants[0].score === a.risk.score, 'storm: 지금 예보 점수 불일치');
assert(sim.variants.every((v) => v.samePlaces && v.order.length === 3), 'storm: 같은 3곳이 유지되지 않음');
assert(sim.variants.every((v) => v.score >= 0 && v.score <= 100), 'storm: 비 노출 점수 범위');
console.log(
  `순서 역전 시뮬레이터: 폭우 시점 ${sim.variants.length - 1}개 · 같은 3곳 유지 · 순서 뒤집힘 ${sim.hasReversal ? '예' : '아니오'} — ${sim.summary}`,
);

// v6.0 전국 발견 — 요청 시점 계산값 (스냅샷 1,992개 항목 · 108개 조합)
const disc = getNationalDiscovery();
assert(disc.totalRows === 1992 && disc.regionCount === 12 && disc.uniquePlaces > 1800, 'discovery: 전국 합계');
assert(disc.consensus.strong + disc.consensus.solo > 0 && disc.consensus.strongPct > 0 && disc.consensus.soloPct > 0, 'discovery: 합의율');
assert(disc.modelSkew.length === disc.totalModels && disc.modelSkew.every((m) => m.exclusivePct >= 0), 'discovery: AI별 쏠림');
assert(disc.flip.combos === 108 && disc.flip.variants > 100 && disc.flip.flips >= 0, 'discovery: 폭우 순서 역전 전수 계산');
assert(disc.flip.flipCombos === disc.flip.flips || disc.flip.flips >= disc.flip.flipCombos, 'discovery: 역전 조합 수');
assert(disc.weekly.risingTotal > 0 && disc.weekly.coolingTotal > 0, 'discovery: 주간 합의 변동');
console.log(
  `전국 발견: 공통 추천 ${disc.consensus.strongPct}%(${disc.consensus.strong}/${disc.totalRows}) · 단독 ${disc.consensus.soloPct}% · 폭우 순서 역전 ${disc.flip.flipCombos}/${disc.flip.combos}조합 (${disc.flip.flips}/${disc.flip.variants}시점) · 주간 상승 ${disc.weekly.risingTotal}·하락 ${disc.weekly.coolingTotal}곳`,
);

console.log(`우천 코스 플래너 자체 점검: 조합 ${checked}개 · 검사 ${checked * 17 + 14}개`);
if (failures.length) {
  console.error('실패:');
  for (const f of failures.slice(0, 20)) console.error(' -', f);
  process.exit(1);
}
console.log('모두 통과 ✓');
