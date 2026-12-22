import type { ConsensusGap, Transport, WeatherMode } from '@/lib/types';
import { ArrowUpRight } from './icons';
import EditionWatch from './EditionWatch';

interface WatchParams {
  region: string;
  regionName: string;
  shortName: string;
  hours: 2 | 3 | 4;
  transport: Transport;
  mode: WeatherMode;
  seed: number;
}

interface Props {
  consensus: ConsensusGap;
  editionLabel: string | null;
  editionWeekStart: string | null;
  editionNextWeekStart: string | null;
  dataWindow: { from: string | null; to: string | null; weeks: number };
  compact?: boolean;
  /** 4주 회차 변경 알림(ICS·URL ?watch=1)에 실을 현재 코스 조건 */
  watchParams?: WatchParams;
  watchMode?: boolean;
}

export default function WeeklyNote({
  consensus: c,
  editionLabel,
  editionWeekStart,
  editionNextWeekStart,
  dataWindow,
  compact = false,
  watchParams,
  watchMode = false,
}: Props) {
  const windowText = dataWindow.from && dataWindow.to ? `${dataWindow.from}~${dataWindow.to}` : null;
  const weakest = c.weakest;

  return (
    <section className={`weekly${compact ? ' weekly-compact' : ''}`} id="weekly" aria-labelledby="weekly-title">
      <div className="weekly-head">
        <div>
          <p className="eyebrow">WEEKLY EDITION · 매주 월요일 새 회차 업데이트</p>
          <h3 id="weekly-title" className="section-title">
            {`${editionLabel ?? '최신 회차'} 기준 · 다음 갱신 ${editionNextWeekStart ?? '다음 주 일요일'}`}
          </h3>
        </div>
        <dl className="weekly-dates">
          <div>
            <dt>현재 회차</dt>
            <dd>{editionWeekStart ?? '—'}</dd>
          </div>
          <div>
            <dt>최근 {dataWindow.weeks}주 창</dt>
            <dd>{windowText ?? '—'}</dd>
          </div>
          <div>
            <dt>다음 갱신 예정</dt>
            <dd>{editionNextWeekStart ?? '—'}</dd>
          </div>
        </dl>
      </div>

      <p className="weekly-note">
        GenRank.com 한국 지수는 <strong>매주 일요일 00:00 KST</strong>에 새 측정 회차로 바뀌고, 「우천 코스」는{' '}
        <strong>매주 월요일 아침</strong> 새 회차 스냅샷으로 업데이트됩니다. 회차가 바뀌면 같은 지역·조건으로 다시 열어 어제와 달라진 합의를
        비교해 보세요.
      </p>

      <div className="weekly-delta">
        <p className="weekly-delta-line">
          <strong>주간 AI 합의 변동 비교</strong> — 최근 {dataWindow.weeks}주 합의와 이번 회차({c.editionWeekStart ?? '최신'}) 단일 측정을 비교하면{' '}
          <span className="wd-up">▲ 상승 후보 {c.risingTotal}곳</span> · <span className="wd-down">▼ 하락 후보 {c.coolingTotal}곳</span>입니다.
          상승 후보는 이번 회차에 3곳 이상 언급됐지만 4주 합의는 3곳 이하인 곳, 하락 후보는 4주 합의 4곳 이상이었는데 이번 회차 언급이 1곳
          이하로 빠진 곳입니다.
        </p>
      </div>

      <div className="weekly-grid">
        <div className="weekly-card">
          <p className="weekly-card-title">
            이번 회차 새로 주목받은 장소 <span className="h4-count">{c.risingTotal}곳</span>
          </p>
          <p className="weekly-card-sub">
            이번 회차({c.editionWeekStart ?? '최신'}) 단일 측정에서 AI 3곳 이상이 언급했지만, 최근 4주 합의는 3곳 이하인 곳 — 다음 회차에 4주
            합의로 올라설 수 있는 변동 후보입니다.
          </p>
          {c.rising.length ? (
            <ul className="weekly-list">
              {c.rising.map((p) => (
                <li key={`${p.id}-${p.categoryKey}`}>
                  <span className="wl-name">
                    {p.name} <span className="cp-tag">{p.categoryLabel}</span>
                  </span>
                  <span className="wl-meta">
                    이번 회차 {p.recentModels}곳 · 4주 {p.capModels}곳 · {p.mentions}회 ·{' '}
                    <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                      출처: GenRank.com <ArrowUpRight width={11} height={11} />
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="consensus-empty">이 지역은 이번 회차에 새로 주목받은 장소가 없습니다. 다른 지역 페이지에서 확인해 보세요.</p>
          )}
        </div>

        <div className="weekly-card">
          <p className="weekly-card-title">
            이번 회차 힘이 빠진 장소 <span className="h4-count">{c.coolingTotal}곳</span>
          </p>
          <p className="weekly-card-sub">
            최근 4주 합의 4곳 이상이었는데 이번 회차(단일 측정) 언급이 1곳 이하로 빠진 곳 — 다음 회차 4주 합의에서 밀려날 수 있는 하락 후보입니다.
          </p>
          {c.cooling.length ? (
            <ul className="weekly-list">
              {c.cooling.map((p) => (
                <li key={`cool-${p.id}-${p.categoryKey}`}>
                  <span className="wl-name">
                    {p.name} <span className="cp-tag">{p.categoryLabel}</span>
                  </span>
                  <span className="wl-meta">
                    이번 회차 {p.recentModels}곳 · 4주 {p.capModels}곳 · {p.mentions}회 ·{' '}
                    <a href={p.questionUrl} target="_blank" rel="noopener noreferrer">
                      출처: GenRank.com <ArrowUpRight width={11} height={11} />
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="consensus-empty">이 지역은 이번 회차에 힘이 빠진 장소가 없습니다.</p>
          )}
          <p className="weekly-card-foot">
            가장 갈리는 카테고리: <strong>{weakest.label}</strong> (단독 추천 {weakest.soloPct}%).{' '}
            {weakest.kind === 'dining'
              ? '식당 질문은 요리별로 나뉘어 있어 합의가 분산되는 편입니다.'
              : '카페·스터디카페보다 AI 답변 편차가 큰 편입니다.'}
          </p>
        </div>
      </div>

      {watchParams && (
        <EditionWatch
          params={watchParams}
          editionLabel={editionLabel}
          editionWeekStart={editionWeekStart}
          risingTotal={c.risingTotal}
          coolingTotal={c.coolingTotal}
          watchMode={watchMode}
        />
      )}
    </section>
  );
}
