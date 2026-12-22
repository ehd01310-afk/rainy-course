import snapshotJson from '@/data/regions-sample.json';
import type { RegionData, RegionLite, Snapshot, QuestionData } from './types';

let cached: Snapshot | null = null;

/** data/regions-sample.json — GenRank.com API v2 실제 응답을 가공한 공개 스냅샷 (키 없음) */
export function getSnapshot(): Snapshot {
  if (!cached) cached = snapshotJson as unknown as Snapshot;
  return cached;
}

export function getRegionsLite(): RegionLite[] {
  return getSnapshot().regions.map((r) => ({
    slug: r.slug,
    name: r.name,
    shortName: r.shortName,
    lat: r.lat,
    lng: r.lng,
  }));
}

export function findRegion(slug: string): RegionData | undefined {
  return getSnapshot().regions.find((r) => r.slug === slug);
}

export function getQuestion(region: RegionData, key: string): QuestionData | undefined {
  return region.questions[key];
}

export function getMeta() {
  return getSnapshot().meta;
}
