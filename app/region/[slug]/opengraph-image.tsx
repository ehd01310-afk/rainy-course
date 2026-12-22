import { ImageResponse } from 'next/og';
import { getSnapshot } from '@/lib/snapshot';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = '우천 코스 — 지역별 비 오는 날 실내 3곳 코스';

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const totalModels = getSnapshot().meta.panel.totalModels || 6;
  const label = slug.replace(/-/g, ' ').toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: '#F4F1EA',
          color: '#12161D',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 18, height: 18, background: '#1D4ED8' }} />
          <div style={{ fontSize: 26, letterSpacing: 5, fontWeight: 700 }}>RAINY COURSE</div>
          <div style={{ fontSize: 22, color: '#6C6A62', letterSpacing: 3 }}>· REGION GUIDE</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>{label}</div>
          <div style={{ fontSize: 44, fontWeight: 700, marginTop: 22, lineHeight: 1.2 }}>
            3-stop indoor course for rainy days
          </div>
          <div style={{ fontSize: 28, color: '#333A45', marginTop: 18 }}>
            {`AI ${totalModels}-model consensus × Open-Meteo rain probability`}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '2px solid #12161D', paddingTop: 24 }}>
          <div style={{ fontSize: 24, color: '#333A45' }}>{`rainy-course.vercel.app/region/${slug}`}</div>
          <div style={{ fontSize: 24, color: '#1D4ED8', fontWeight: 700 }}>Data: GenRank.com</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
