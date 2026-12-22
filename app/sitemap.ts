import type { MetadataRoute } from 'next';
import { getRegionsLite, getSnapshot } from '@/lib/snapshot';

const BASE_URL = 'https://rainy-course.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const snapshot = getSnapshot();
  const lastModified = snapshot.meta.generatedAt ? new Date(snapshot.meta.generatedAt) : new Date();
  const regions = getRegionsLite();

  return [
    {
      url: `${BASE_URL}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${BASE_URL}/regions`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...regions.map((r) => ({
      url: `${BASE_URL}/region/${r.slug}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
