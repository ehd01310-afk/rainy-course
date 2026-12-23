import Link from 'next/link';
import type { CoursePayload, WeeklyShiftItem, WeeklyShifts } from '@/lib/types';
import { ArrowUpRight, Calendar, Refresh } from '../icons';
import EditionWatch from '../EditionWatch';

interface Props {
  course: CoursePayload;
  weekly: WeeklyShifts;
  watchMode: boolean;
  savedCount: number;
}

function badge(item: WeeklyShiftItem, direction: 'rising' | 'cooling') {
  if (item.isNew) return <span className="v6-wb v6-wb-new">신규</span>;
  if (item.delta > 0) return <span className="v6-wb v6-wb-up">▲ {item.delta}</span>;
  if (item.delta < 0) return <span className="v6-wb v6-wb-down">▼ {-item.delta}</span>;
  if (direction === 'rising') return <span className="v6-wb v6-wb-up">이번 주 {item.recentModels}곳</span>;
  return <span className="v6-wb v6-wb-flat">변동 없음</span>;
}

export default function WeeklyShift({ course, weekly, watchMode, savedCount }: Props) {
  const c = course.consensus;
  const regionRising: WeeklyShiftItem[] = c.rising.map((p) => ({
    id: p.id,
    name: p.name,
    regionSlug: c.regionSlug,
    regionShort: c.shortName,
    kindLabel: p.categoryLabel,
    categoryLabel: p.categoryLabel,
    capModels: p.capModels,
    recentModels: p.recentModels,
    delta: p.recentModels - p.capModels,
    isNew: p.recentModels >= 3 && p.capModels <= 1,
    mentions: p.mentions,
    avgRank: p.avgRank,
    questionUrl: p.questionUrl,
    entityUrl: p.entityUrl,
  }));
  const regionCooling: WeeklyShiftItem[] = c.cooling.map((p) => ({
    id: p.id,
    name: p.name,
    regionSlug: c.regionSlug,
    regionShort: c.shortName,
    kindLabel: p.categoryLabel,
    categoryLabel: p.categoryLabel,
    capModels: p.capModels,
    recentModels: p.recentModels,
    delta: p.recentModels - p.capModels,
    isNew: false,
    mentions: p.mentions,
    avgRank: p.avgRank,
    questionUrl: p.questionUrl,
    entityUrl: p.entityUrl,
  }));

  return (
    <section className="v6-weekly" id="weekly" aria-labelledby="weekly-title">
      <header className="v6-section-head">
        <p className="v6-eyebrow">
          <span className="v6-eyebrow-rule" aria-hidden="true" />
          WEEKLY SHIFT · 이번 주 AI 추천이 새로 갈린 곳
        </p>
        <h2 id="weekly-title" className="v6-section-title">
          AI 추천은 매주 바뀝니다 — 이번 회차 새로 갈린 <span className="v6-mark">{weekly.risingTotal + weekly.coolingTotal}곳</span>
        </h2>
        <p className="v6-section-lede">
          GenRank.com 한국 지수는 매주 일요일 00:00 KST에 새 회차로 바뀝니다. 지금은 <strong>{c.editionLabel}</strong> · 최근 {c.dataWindow.weeks}주(
          {c.dataWindow.from}~{c.dataWindow.to}) 기준이고 다음 갱신은 <strong>{weekly.nextWeekStart ?? '다음 주'}</strong>예요. 최근 4주 합의와 이번 회차 단일
          측정을 비교해 <strong>새로 주목받은 곳 {weekly.risingTotal}곳</strong>과 <strong>힘이 빠진 곳 {weekly.coolingTotal}곳</strong>을 골랐습니다.
        </p>
      </header>

      <div className="v6-weekly-grid">
        <article className="v6-card v6-week-card">
          <header className="v6-week-head">
            <p className="v6-card-eyebrow">▲ RISING · 이번 회차 새로 주목</p>
            <p className="v6-week-count">
              <strong>{weekly.risingTotal}</strong>곳 전국
            </p>
          </header>
          <p className="v6-week-desc">이번 회차 단일 측정에서 AI 3곳 이상이 언급했지만 최근 4주 합의는 3곳 이하 — 다음 회차에 공통 추천으로 올라설 수 있는 곳.</p>
          <h4 className="v6-week-sub">
            {c.shortName} {regionRising.length}곳
          </h4>
          {regionRising.length ? (
            <ul className="v6-week-list">
              {regionRising.map((p) => (
                <li key={`r-${p.id}`}>
                  <span className="v6-week-name">
                    {p.name} <span className="v6-alt-tag">{p.kindLabel}</span>
                  </span>
                  <span className="v6-week-meta">
                    이번 회차 {p.recentModels}곳 · 4주 {p.capModels}곳 {badge(p, 'rising')} ·{' '}
                    <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                      출처: GenRank.com <ArrowUpRight width={11} height={11} />
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="v6-week-empty">{c.shortName}에는 이번 회차 새로 주목받은 곳이 없어요. 아래 전국 목록을 보세요.</p>
          )}
          <h4 className="v6-week-sub">전국 상위 {weekly.rising.length}곳</h4>
          <ul className="v6-week-list">
            {weekly.rising.map((p) => (
              <li key={`nr-${p.id}`}>
                <span className="v6-week-name">
                  <span className="v6-week-region">{p.regionShort}</span> {p.name} <span className="v6-alt-tag">{p.kindLabel}</span>
                </span>
                <span className="v6-week-meta">
                  이번 회차 {p.recentModels}곳 · 4주 {p.capModels}곳 {badge(p, 'rising')} ·{' '}
                  <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                    출처: GenRank.com <ArrowUpRight width={11} height={11} />
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </article>

        <article className="v6-card v6-week-card">
          <header className="v6-week-head">
            <p className="v6-card-eyebrow">▼ COOLING · 이번 회차 힘이 빠진 곳</p>
            <p className="v6-week-count">
              <strong>{weekly.coolingTotal}</strong>곳 전국
            </p>
          </header>
          <p className="v6-week-desc">최근 4주 합의 4곳 이상이었는데 이번 회차 단일 측정에서 언급이 1곳 이하로 빠진 곳 — 다음 회차에 밀려날 수 있는 곳.</p>
          <h4 className="v6-week-sub">
            {c.shortName} {regionCooling.length}곳
          </h4>
          {regionCooling.length ? (
            <ul className="v6-week-list">
              {regionCooling.map((p) => (
                <li key={`c-${p.id}`}>
                  <span className="v6-week-name">
                    {p.name} <span className="v6-alt-tag">{p.kindLabel}</span>
                  </span>
                  <span className="v6-week-meta">
                    이번 회차 {p.recentModels}곳 · 4주 {p.capModels}곳 {badge(p, 'cooling')} ·{' '}
                    <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                      출처: GenRank.com <ArrowUpRight width={11} height={11} />
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="v6-week-empty">{c.shortName}에는 이번 회차 힘이 빠진 곳이 없어요. 아래 전국 목록을 보세요.</p>
          )}
          <h4 className="v6-week-sub">전국 상위 {weekly.cooling.length}곳</h4>
          <ul className="v6-week-list">
            {weekly.cooling.map((p) => (
              <li key={`nc-${p.id}`}>
                <span className="v6-week-name">
                  <span className="v6-week-region">{p.regionShort}</span> {p.name} <span className="v6-alt-tag">{p.kindLabel}</span>
                </span>
                <span className="v6-week-meta">
                  이번 회차 {p.recentModels}곳 · 4주 {p.capModels}곳 {badge(p, 'cooling')} ·{' '}
                  <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                    출처: GenRank.com <ArrowUpRight width={11} height={11} />
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <div className="v6-revisit-row">
        <div className="v6-revisit-card">
          <p className="v6-card-eyebrow">
            <Refresh width={13} height={13} /> REVISIT · 다시 열면 달라지는 것
          </p>
          <p className="v6-revisit-title">저장한 코스와 다음 회차, 같은 주소로 바로 비교</p>
          <ul className="v6-revisit-list">
            <li>
              <strong>이번 주 합의 변동 배지</strong> — 저장한 코스의 장소마다 “4주 4곳 → 이번 회차 2곳 ▼2”처럼 이번 회차 변동을 붙여 보여 줍니다(slice{' '}
              <code>consensusState</code> · <code>weekDelta</code>).
            </li>
            <li>
              <strong>저장한 코스 다시 계산</strong> — 저장 버튼으로 남긴 계획을 다시 불러오면 지금 예보·합의 기준으로 순서를 다시 짜고, 저장 당시 비 노출 점수·장소별
              합의 수와 나란히 비교합니다(브라우저 localStorage · {savedCount}개 저장됨).
            </li>
            <li>
              <strong>비 예보가 바뀌면 다시 계산</strong> — 결과 카드의 같은 조건으로 최신 예보를 다시 읽어 “순서가 바뀌었는지/그대로인지”를 한 줄로 알려 줍니다.
            </li>
            <li>
              <strong>4주 회차 알림</strong> — 아래 캘린더 파일(.ics)을 저장하면 다음 4번의 갱신일에 같은 조건 링크(
              <code>?watch=1</code>)로 돌아와 AI 합의 변화를 비교합니다.
            </li>
          </ul>
          <p className="v6-revisit-links">
            <Link href="#saved">저장한 코스 보기 ↓</Link>
            <span className="v6-dot">·</span>
            <a href="#actions">
              <Calendar width={13} height={13} /> 지금 코스 캘린더 저장
            </a>
          </p>
        </div>
      </div>

      <div className="v6-watch-wrap">
        <EditionWatch
          params={{
            region: course.params.region,
            regionName: course.params.regionName,
            shortName: course.params.shortName,
            hours: course.params.hours,
            transport: course.params.transport,
            mode: course.params.mode,
            seed: course.params.seed,
          }}
          editionLabel={course.meta.editionLabel}
          editionWeekStart={course.meta.editionWeekStart}
          risingTotal={c.risingTotal}
          coolingTotal={c.coolingTotal}
          watchMode={watchMode}
        />
      </div>
    </section>
  );
}
