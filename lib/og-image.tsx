import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

let cachedFont: ArrayBuffer | null = null;

async function loadKoreanFont(): Promise<ArrayBuffer | null> {
  if (cachedFont) return cachedFont;
  try {
    const buf = await readFile(path.join(process.cwd(), 'public', 'fonts', 'Pretendard-Bold.otf'));
    cachedFont = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
    return cachedFont;
  } catch {
    return null;
  }
}

export interface OgSpec {
  eyebrow: string;
  title: string;
  subtitle?: string;
  footer?: string;
  accent?: string;
}

/** 모든 동적 페이지(카테고리·질문·브랜드·인사이트)의 고유 OG 이미지 (1200×630) */
export async function renderOg(spec: OgSpec): Promise<ImageResponse> {
  const font = await loadKoreanFont();
  const accent = spec.accent ?? '#1D4ED8';
  const titleLen = spec.title.length;
  const titleSize = titleLen > 28 ? 54 : titleLen > 18 ? 64 : 78;

  const fonts = font
    ? [{ name: 'Pretendard', data: font, weight: 700 as const, style: 'normal' as const }]
    : undefined;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: '#F4F1EA',
          color: '#12161D',
          fontFamily: font ? 'Pretendard, sans-serif' : 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 18, height: 18, background: accent }} />
          <div style={{ fontSize: 25, letterSpacing: 4, fontWeight: 700 }}>RAINY COURSE</div>
          <div style={{ fontSize: 22, color: '#6C6A62', letterSpacing: 1 }}>{`· ${spec.eyebrow}`}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: titleSize, fontWeight: 700, letterSpacing: -2.5, lineHeight: 1.14 }}>{spec.title}</div>
          {spec.subtitle && (
            <div style={{ fontSize: 28, fontWeight: 700, color: '#333A45', marginTop: 20, lineHeight: 1.4 }}>{spec.subtitle}</div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '2px solid #12161D',
            paddingTop: 22,
          }}
        >
          <div style={{ fontSize: 23, color: '#333A45' }}>{spec.footer ?? 'rainy-course.vercel.app'}</div>
          <div style={{ fontSize: 23, color: accent, fontWeight: 700 }}>Data: GenRank.com × Open-Meteo</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, ...(fonts ? { fonts } : {}) },
  );
}
