import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://rainy-course.vercel.app'),
  title: '우천 코스 — AI 6곳이 함께 추천한 비 오는 날 실내 3곳 코스',
  description:
    '지역과 남은 시간만 고르면 GenRank.com의 AI 합의 장소(카페·식당·스터디카페)와 Open-Meteo 강수확률을 엮어 비 오는 날 2·3·4시간 실내 코스를 3초 만에 짜 줍니다.',
  keywords: ['우천 코스', '비 오는 날 코스', '실내 코스', '실내 데이트', 'GenRank', 'GenRank 공모전', 'AI 추천', 'Open-Meteo'],
  authors: [{ name: '우천 코스' }],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '우천 코스',
    title: '우천 코스 — 비 오는 날, 세 곳이면 충분합니다',
    description: 'AI 6곳이 함께 추천한 실내 장소 × 실시간 강수확률로 짜는 비 오는 날 2·3·4시간 코스',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: '우천 코스 — 비 오는 날, 세 곳이면 충분합니다' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '우천 코스 — 비 오는 날, 세 곳이면 충분합니다',
    description: 'AI 6곳이 함께 추천한 실내 장소 × 실시간 강수확률로 짜는 비 오는 날 코스',
    images: ['/og.png'],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
};

export const viewport: Viewport = {
  themeColor: '#F4F1EA',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
