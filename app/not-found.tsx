import Link from 'next/link';
import { CATEGORIES } from '@/lib/insights';
import { LogoMark } from '@/components/icons';

/** 3-state UI (2/3) — 빈 결과/없는 주소 (app/not-found.tsx, HTTP 404) */
export default function NotFound() {
  return (
    <div className="app route-state-app">
      <header className="masthead">
        <div className="masthead-inner">
          <Link className="brand" href="/" aria-label="우천 코스 홈">
            <LogoMark />
            <span className="brand-name">우천 코스</span>
            <span className="brand-en">RAINY COURSE</span>
          </Link>
          <div className="masthead-right">
            <span className="masthead-meta">AI 6곳 합의 × 비 노출 시뮬레이션</span>
            <Link className="masthead-link" href="/insights">
              인사이트
            </Link>
          </div>
        </div>
      </header>

      <main className="route-state-main">
        <div className="state-card state-empty" role="status">
          <p className="eyebrow">404 · NOT FOUND · 빈 결과</p>
          <p className="state-title">이 주소에는 코스가 없어요</p>
          <p className="state-sub">
            주소가 바뀌었거나 아직 만들지 않은 지역·질문·장소예요. 아래에서 지역·카테고리·데이터 인사이트로 바로 이동할 수 있어요.
          </p>
          <div className="state-actions">
            <Link className="btn-dark" href="/">
              우천 코스 짜기
            </Link>
            <Link className="btn-outline" href="/regions">
              지역별 코스 12곳
            </Link>
            <Link className="btn-outline" href="/insights">
              데이터 인사이트
            </Link>
          </div>
          <ul className="dir-cat-grid notfound-cats">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link className="dir-cat-card" href={`/category/${c.slug}`}>
                  <span className="dc-eyebrow">/category/{c.slug}</span>
                  <span className="dc-title">{c.title}</span>
                  <span className="dc-meta">{c.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
