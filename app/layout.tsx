import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://rainy-course.vercel.app'),
  title: '우천 코스 — 비 오면 AI 추천 3곳, 어디부터 가야 젖지 않는가 | AI 6곳 합의 × 비 노출 시뮬레이션',
  description:
    '비 오면 AI 6곳이 함께 추천한 실내 3곳 중 어디부터 가야 젖지 않는지 — GenRank.com 1,992곳 합의 검증 × 시간대별 강수확률·이동 노출 최소화 시뮬레이션 × 비 피해 다시 짜기(강수 시간대가 바뀌면 순서를 즉시 다시 계산). 같은 3곳도 폭우 시점을 한 시간씩 옮기면 순서가 뒤집힙니다. Open-Meteo 강수확률로 2·3·4시간 코스를 3초 만에 짭니다.',
  keywords: [
    '우천 코스',
    '비 오는 날 코스',
    '실내 코스',
    '실내 데이트',
    '비 노출 리스크',
    'AI 6곳 합의',
    'GenRank',
    'GenRank 공모전',
    'AI 추천',
    'Open-Meteo',
  ],
  authors: [{ name: '우천 코스' }],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '우천 코스',
    title: '우천 코스 — 비 오면 AI 추천 3곳, 어디부터 가야 덜 젖을까?',
    description: 'AI 6곳 합의 검증 × 시간대별 비 노출 최소화 시뮬레이션 × 비 피해 다시 짜기 — 비 오는 날 실내 3곳 코스',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: '우천 코스 — 비 오면 AI 추천 3곳, 어디부터 가야 덜 젖을까?' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '우천 코스 — 비 오면 AI 추천 3곳, 어디부터 가야 덜 젖을까?',
    description: 'AI 6곳 합의 검증 × 시간대별 비 노출 최소화 시뮬레이션 × 비 피해 다시 짜기',
    images: ['/og.png'],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
};

export const viewport: Viewport = {
  themeColor: '#F6F1E7',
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
