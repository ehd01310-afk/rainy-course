import type { MetadataRoute } from 'next';
import { getRegionsLite, getSnapshot } from '@/lib/snapshot';
import { CATEGORIES, getAllQuestionIndex, getBrandList } from '@/lib/insights';

const BASE_URL = 'https://rainy-course.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const snapshot = getSnapshot();
  const lastModified = snapshot.meta.generatedAt ? new Date(snapshot.meta.generatedAt) : new Date();
  const regions = getRegionsLite();
  const questions = getAllQuestionIndex();
  const brands = getBrandList();

  const weekly = (changeFrequency: 'weekly' | 'monthly', priority: number) => ({
    lastModified,
    changeFrequency,
    priority,
  });

  return [
    { url: `${BASE_URL}/`, ...weekly('weekly', 1) },
    { url: `${BASE_URL}/insights`, ...weekly('weekly', 0.95) },
    { url: `${BASE_URL}/regions`, ...weekly('weekly', 0.9) },
    ...CATEGORIES.map((c) => ({ url: `${BASE_URL}/category/${c.slug}`, ...weekly('weekly', 0.9) })),
    ...regions.map((r) => ({ url: `${BASE_URL}/region/${r.slug}`, ...weekly('weekly', 0.8) })),
    ...questions.map((q) => ({ url: `${BASE_URL}/question/${q.slug}`, ...weekly('weekly', 0.7) })),
    ...brands.map((b) => ({ url: `${BASE_URL}/brand/${encodeURIComponent(b.slug)}`, ...weekly('weekly', 0.7) })),
  ];
}
