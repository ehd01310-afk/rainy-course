import Link from 'next/link';
import type { CoursePayload } from '@/lib/types';
import { getRegionSummaries } from '@/lib/consensus';
import { ArrowDown, ArrowRight, ArrowUpRight, CloudRain, LogoMark, MapPin } from './icons';
import RiskCard from './RiskCard';
import WeeklyNote from './WeeklyNote';
import ConsensusPanel from './ConsensusPanel';

interface Props {
  course: CoursePayload;
  region: { slug: string; name: string; shortName: string; level: string };
}

export default function RegionView({ course, region }: Props) {
  const c = course.course;
  const w = course.weather;
  const meta = course.meta;
  const summaries = getRegionSummaries();
  const totalModels = meta.totalModels;
  const cParams = (hours: 2 | 3 | 4) => `/?region=${region.slug}&hours=${hours}&transport=walk&mode=rain&seed=0`;

  return (
    <div className="app region-app">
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
              우천 실측표
            </Link>
            <Link className="masthead-link" href="/regions">
              지역 전체
            </Link>
            <Link className="masthead-link" href="/">
              코스 짜기
            </Link>
          </div>
        </div>
      </header>

      <nav className="breadcrumb" aria-label="위치">
        <Link href="/">홈</Link>
        <span className="meta-dot">/</span>
        <Link href="/regions">지역별 코스</Link>
        <span className="meta-dot">/</span>
        <span aria-current="page">{region.shortName}</span>
      </nav>

      <section className="region-hero">
        <p className="eyebrow">
          REGION GUIDE <span className="meta-dot">·</span> {region.slug.toUpperCase()}
        </p>
        <h1 className="region-title">
          {region.shortName} <span className="hero-em">비 오는 날</span> 실내 3곳 코스
        </h1>
        <p className="region-lede">
          <strong>이럴 때 씁니다 —</strong> 토요일 오후 2시, 갑자기 비가 온다는 예보를 본 20~30대 직장인·커플이 {region.shortName}에서 앞으로 3시간
          동안 광고 없는 실내 세 곳을 급히 찾을 때. {region.name}의 <strong>{`AI ${totalModels}곳 합의 장소`}</strong>와 Open-Meteo 시간별
          강수확률로 짜 둔 기본 코스와 합의 격차 분석을 이 페이지에 그대로 담았습니다.
        </p>
        <dl className="region-meta">
          <div>
            <dt>현재 회차</dt>
            <dd>{meta.editionLabel ?? '—'}</dd>
          </div>
          <div>
            <dt>새 회차 업데이트</dt>
            <dd>매주 월요일 아침</dd>
          </div>
          <div>
            <dt>다음 갱신 예정</dt>
            <dd>{meta.editionNextWeekStart ?? '—'}</dd>
          </div>
          <div>
            <dt>데이터</dt>
            <dd>
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                출처: GenRank.com
              </a>{' '}
              · 최근 {meta.dataWindow.weeks}주
            </dd>
          </div>
        </dl>
      </section>

      <main className="region-main">
        <section className="region-course" id="course" aria-labelledby="region-course-title">
          <header className="region-section-head">
            <p className="eyebrow">DEFAULT COURSE · 기본 3곳 코스</p>
            <h2 id="region-course-title" className="section-title">
              {c.headline}
            </h2>
            <p className="result-sub">
              {c.startLabel} 출발 → {c.endLabel} 종료 <span className="meta-dot">·</span> {c.stopCount}곳{' '}
              <span className="meta-dot">·</span> {c.transportLabel} 이동 여유 {c.bufferMinutes}분 포함 <span className="meta-dot">·</span>{' '}
              {region.name} <span className="meta-dot">·</span> <strong>{`비 노출 ${course.risk.score}/100`}</strong>
            </p>
            <div className="result-tags">
              <span className="tag tag-sim">비 오는 날 시나리오</span>
              <span className="tag">3시간</span>
              <span className={`tag risk-tag risk-tag-${course.risk.grade}`}>
                {`비 노출 ${course.risk.score} · ${course.risk.gradeLabel}`}
              </span>
            </div>
          </header>

          <section className="weather-strip" aria-label="코스 시간대 날씨">
            <div className="weather-copy">
              <p className="weather-kicker">{w.simulated ? '비 오는 날 시나리오 · 실제 예보 아님' : w.label}</p>
              <p className="weather-summary">{w.window.summary}</p>
              {w.window.peakStartLabel && w.window.peakPop >= 30 && (
                <p className="weather-peak">
                  가장 비가 많이 올 때{' '}
                  <strong>
                    {w.window.peakStartLabel}–{w.window.peakEndLabel}
                  </strong>{' '}
                  · <strong>{w.window.peakPop}%</strong>
                  {w.window.peakText ? ` · ${w.window.peakText}` : ''}
                </p>
              )}
              <p className="weather-note">
                이 페이지의 코스는 기본 조건(3시간 · 도보 · 비 오는 날 시나리오)으로 매 요청마다 새로 계산한 예시입니다.{' '}
                <Link className="link-action" href={cParams(3)}>
                  같은 조건으로 직접 열기 →
                </Link>
              </p>
            </div>
            <div className="weather-bars" aria-hidden="true">
              {w.hourly.map((h) => (
                <div key={h.hh} className={`wbar${h.inWindow ? '' : ' off'}${h.isPeak ? ' peak' : ''}`}>
                  <span className="wbar-pop">{h.pop}</span>
                  <span className="wbar-track">
                    <span className="wbar-fill" style={{ height: `${Math.max(5, Math.min(100, h.pop))}%` }} />
                  </span>
                  <span className="wbar-label">{h.label}</span>
                </div>
              ))}
            </div>
          </section>

          <ol className="timeline">
            {c.stops.map((stop, i) => (
              <li key={`${stop.place.id}-${i}`} className="tl-item">
                <div className="stop">
                  <div className="stop-time">
                    <span className="t-start">{stop.startLabel}</span>
                    <span className="t-end">– {stop.endLabel}</span>
                    <span className="t-dwell">{stop.dwellMin}분</span>
                  </div>
                  <div className="stop-body">
                    <p className="stop-meta">
                      <span className="stop-num">{String(stop.index).padStart(2, '0')}</span>
                      <span className="stop-kind">{stop.kindLabel}</span>
                      <span className="meta-dot">·</span>
                      <span>실내</span>
                      {stop.weather.isPeak && (
                        <>
                          <span className="meta-dot">·</span>
                          <span className="stop-peak">비 집중 시간대</span>
                        </>
                      )}
                    </p>
                    <h3 className="stop-name">{stop.place.name}</h3>
                    <p className="stop-why">{stop.why}</p>
                    <p className="stop-source">
                      <a href={stop.place.questionUrl} target="_blank" rel="noopener noreferrer">
                        출처: GenRank.com — {stop.place.categoryLabel} 질문 <ArrowUpRight width={13} height={13} />
                      </a>
                      <span className="meta-dot">·</span>
                      <a href={stop.place.entityUrl} target="_blank" rel="noopener noreferrer">
                        장소 페이지 <ArrowUpRight width={13} height={13} />
                      </a>
                    </p>
                    <p className={`stop-weather${stop.weather.isPeak ? ' wet' : ''}`}>
                      <CloudRain width={15} height={15} />
                      <span>
                        {stop.weather.note} <span className="meta-dot">·</span> {stop.weather.tempC}°C
                      </span>
                    </p>
                    <div className="stop-actions">
                      <a className="btn-line" href={stop.place.naverMapUrl} target="_blank" rel="noopener noreferrer">
                        <MapPin width={15} height={15} /> 네이버지도 길찾기
                      </a>
                      <a className="link-quiet" href={stop.place.kakaoMapUrl} target="_blank" rel="noopener noreferrer">
                        카카오맵
                      </a>
                      <Link className="link-quiet" href={`/region/${region.slug}`} aria-current="page">
                        {region.shortName} 지역 페이지
                      </Link>
                    </div>
                  </div>
                </div>
                {c.legs[i] && (
                  <div className="leg">
                    <div className="leg-time">
                      <ArrowDown width={14} height={14} />
                      <span>{c.legs[i].minutes}분</span>
                    </div>
                    <p className="leg-body">
                      <span className="leg-main">
                        {c.legs[i].transportLabel} 이동 여유 {c.legs[i].minutes}분{' '}
                        <span className="leg-range">
                          ({c.legs[i].startLabel}–{c.legs[i].endLabel})
                        </span>
                      </span>
                      <span className="meta-dot">·</span>
                      <span>강수확률 {c.legs[i].pop}%</span>
                      <span className="meta-dot">·</span>
                      <span>{c.legs[i].note}</span>
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ol>

          <div className="region-cta">
            <Link className="btn-primary region-cta-main" href={cParams(3)}>
              <span>{region.shortName}에서 내 조건으로 코스 짜기</span>
              <ArrowRight />
            </Link>
            <div className="region-cta-alt">
              <Link href={cParams(2)}>2시간 코스</Link>
              <span className="meta-dot">·</span>
              <Link href={cParams(4)}>4시간 코스</Link>
              <span className="meta-dot">·</span>
              <Link href={`/?region=${region.slug}&hours=3&transport=walk&mode=live&seed=0`}>오늘 실제 예보로 보기</Link>
            </div>
          </div>

          <section className="explain">
            <h3 className="eyebrow">왜 이 순서인가요</h3>
            <ol className="explain-list">
              {c.explanation.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
            <p className="move-note">{c.moveNote}</p>
          </section>
        </section>

        <RiskCard risk={course.risk} shareLine={course.risk.summary} editionLabel={meta.editionLabel} />

        <WeeklyNote
          consensus={course.consensus}
          editionLabel={meta.editionLabel}
          editionWeekStart={meta.editionWeekStart}
          editionNextWeekStart={meta.editionNextWeekStart}
          dataWindow={meta.dataWindow}
          watchParams={{
            region: region.slug,
            regionName: region.name,
            shortName: region.shortName,
            hours: 3,
            transport: 'walk',
            mode: 'rain',
            seed: 0,
          }}
        />

        <ConsensusPanel consensus={course.consensus} />

        <section className="region-others" aria-labelledby="region-others-title">
          <p className="eyebrow">ALL REGIONS · 12개 지역</p>
          <h2 id="region-others-title" className="section-title">
            다른 지역 비 오는 날 코스
          </h2>
          <p className="section-lede">지역마다 AI 합의 강도와 편향이 다릅니다. 지역 이름을 누르면 그 지역의 기본 코스와 합의 격차 분석으로 이동합니다.</p>
          <ul className="region-grid">
            {summaries.map((s) => (
              <li key={s.slug}>
                <Link href={`/region/${s.slug}`} className={s.slug === region.slug ? 'is-current' : ''} aria-current={s.slug === region.slug ? 'page' : undefined}>
                  <span className="rg-name">{s.shortName}</span>
                  <span className="rg-full">{s.name}</span>
                  <span className="rg-meta">
                    4곳+ 합의 {s.strong}곳({s.strongPct}%) · 단독 {s.soloPct}% · 평균 {s.avgModels}/{totalModels}곳
                  </span>
                  <span className="rg-more">
                    지역 페이지 <ArrowRight width={13} height={13} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-grid">
          <div>
            <p className="footer-brand">
              <LogoMark width={22} height={22} /> 우천 코스
            </p>
            <p>
              AI 여러 곳이 함께 추천한 실내 장소로 비 오는 날의 짧은 코스를 짜는 웹앱. GenRank 개발·영상 공모전 2027 개발 트랙 출품작이며
              GenRank.com과 별개로 제작했습니다.
            </p>
            <p className="footer-links">
              <Link href="/">코스 짜기</Link>
              <span className="meta-dot">·</span>
              <Link href="/insights">빗길 AI 실측표 4장</Link>
              <span className="meta-dot">·</span>
              <Link href="/regions">지역별 코스 12곳</Link>
              <span className="meta-dot">·</span>
              <Link href="/category/cafe">카페</Link>
              <span className="meta-dot">·</span>
              <Link href="/category/dining">식당</Link>
              <span className="meta-dot">·</span>
              <Link href="/category/study">스터디카페</Link>
              <span className="meta-dot">·</span>
              <a href="/sitemap.xml">sitemap.xml</a>
            </p>
          </div>
          <div>
            <p className="footer-h">데이터 출처</p>
            <p>
              장소·추천 근거:{' '}
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                출처: GenRank.com
              </a>{' '}
              API v2{meta.editionLabel ? ` (${meta.editionLabel})` : ''} — AI {totalModels}곳의 지역 질문 답변 집계 · 매주 월요일 새 회차 업데이트
              <br />
              날씨:{' '}
              <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">
                Open-Meteo
              </a>{' '}
              — 시간별 강수확률·기온
              <br />
              스냅샷: {meta.regionCount}개 지역 · {meta.questionCount}개 질문 · {meta.placeCount}곳 · 기준 {meta.editionWeekStart ?? '—'} · 방법론 v
              {meta.methodologyVersion ?? '—'}
            </p>
          </div>
        </div>
        {meta.disclaimer && <p className="footer-note">{meta.disclaimer}</p>}
        <p className="footer-copy">© 2026 우천 코스 · 비상업 공모 출품작</p>
      </footer>
    </div>
  );
}
