import type { Metadata, Viewport } from 'next';
import './globals.css';
import './v6.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://rainy-course.vercel.app'),
  title: '우천 코스 — AI 6곳 추천이 갈린 3곳, 비 피해 순서를 뒤집다 | 비 노출 역전 계산기',
  description:
    '지역과 남는 시간만 고르면 AI 6곳 합의(GenRank.com 2026-12-20 회차 · 12개 지역 83개 질문 1,992개 추천 항목)와 Open-Meteo 시간별 강수확률로 비 오는 날 실내 3곳의 방문 순서를 계산합니다. 폭우 시각이 1시간 옮겨지면 같은 3곳도 순서가 뒤집힙니다(108개 조합 중 36개). 6-AI 합의 매트릭스·이번 주 갈린 곳·지도 길찾기·캘린더(.ics)·공유까지 한 화면에서.',
  keywords: [
    '우천 코스',
    '비 오는 날 코스',
    '실내 코스',
    '실내 데이트',
    '비 노출 리스크',
    'AI 6곳 합의',
    'AI 추천 갈림',
    '순서 역전',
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
    title: '우천 코스 — AI 6곳 추천이 갈린 3곳, 비 피해 순서를 뒤집다',
    description: 'AI 6곳 합의 갈림 × 시간대별 비 노출 역전 계산 — 비 오는 날 실내 3곳 코스와 순서 역전 시뮬레이터',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: '우천 코스 — AI 6곳 추천 갈림, 비 노출 역전 계산기' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '우천 코스 — AI 6곳 추천이 갈린 3곳, 비 피해 순서를 뒤집다',
    description: 'AI 6곳 합의 갈림 × 시간대별 비 노출 역전 계산',
    images: ['/og.png'],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
};

export const viewport: Viewport = {
  themeColor: '#F4EFE3',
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
