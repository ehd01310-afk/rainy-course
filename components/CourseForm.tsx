'use client';

import type { RegionLite, Transport, WeatherMode } from '@/lib/types';
import { ArrowRight, ChevronDown } from './icons';

export interface Draft {
  region: string;
  hours: 2 | 3 | 4;
  transport: Transport;
  mode: WeatherMode;
}

interface Props {
  regions: RegionLite[];
  draft: Draft;
  onChange: (next: Draft) => void;
  onSubmit: () => void;
  busy: string | null;
  editionLabel: string | null;
}

const HOURS: (2 | 3 | 4)[] = [2, 3, 4];
const TRANSPORTS: { value: Transport; label: string }[] = [
  { value: 'walk', label: '도보' },
  { value: 'transit', label: '대중교통' },
  { value: 'car', label: '자차' },
];

export default function CourseForm({ regions, draft, onChange, onSubmit, busy, editionLabel }: Props) {
  const isBusy = busy !== null;
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="composer-head">
        <span className="step-index">01</span>
        <h2>코스 조건</h2>
        {/* 모바일 첫 화면에서 스크롤 없이 바로 누를 수 있는 보조 제출 버튼 (같은 form submit) */}
        <button type="submit" className="btn-primary composer-head-submit" disabled={isBusy}>
          <span>{busy === 'plan' ? '짜는 중…' : '코스 짜기'}</span>
          <ArrowRight />
        </button>
      </div>

      <label className="field">
        <span className="field-label">지역</span>
        <span className="select-wrap">
          <select
            name="region"
            value={draft.region}
            onChange={(e) => onChange({ ...draft, region: e.target.value })}
            aria-label="지역 선택"
          >
            {regions.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name}
              </option>
            ))}
          </select>
          <ChevronDown className="select-chevron" />
        </span>
      </label>

      <fieldset className="field">
        <legend className="field-label">남는 시간</legend>
        <div className="segment" role="radiogroup" aria-label="남는 시간">
          {HOURS.map((h) => (
            <label key={h} className={`seg${draft.hours === h ? ' on' : ''}`}>
              <input
                type="radio"
                name="hours"
                value={h}
                checked={draft.hours === h}
                onChange={() => onChange({ ...draft, hours: h })}
              />
              <span>{h}시간</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="field-label">이동 수단</legend>
        <div className="segment" role="radiogroup" aria-label="이동 수단">
          {TRANSPORTS.map((t) => (
            <label key={t.value} className={`seg${draft.transport === t.value ? ' on' : ''}`}>
              <input
                type="radio"
                name="transport"
                value={t.value}
                checked={draft.transport === t.value}
                onChange={() => onChange({ ...draft, transport: t.value })}
              />
              <span>{t.label}</span>
            </label>
          ))}
        </div>
        <p className="field-hint">
          {draft.transport === 'walk' && '도보 이동 여유 10분씩을 잡아요.'}
          {draft.transport === 'transit' && '대중교통 이동 여유 15분씩을 잡아요.'}
          {draft.transport === 'car' && '자차 이동·주차 여유 10분씩을 잡아요.'}
        </p>
      </fieldset>

      <fieldset className="field">
        <legend className="field-label">날씨 기준</legend>
        <div className="segment segment-2" role="radiogroup" aria-label="날씨 기준">
          <label className={`seg${draft.mode === 'rain' ? ' on' : ''}`}>
            <input
              type="radio"
              name="mode"
              value="rain"
              checked={draft.mode === 'rain'}
              onChange={() => onChange({ ...draft, mode: 'rain' })}
            />
            <span>비 오는 날 시나리오</span>
          </label>
          <label className={`seg${draft.mode === 'live' ? ' on' : ''}`}>
            <input
              type="radio"
              name="mode"
              value="live"
              checked={draft.mode === 'live'}
              onChange={() => onChange({ ...draft, mode: 'live' })}
            />
            <span>실제 예보</span>
          </label>
        </div>
        <p className="field-hint">
          {draft.mode === 'rain'
            ? '실제 예보와 별개로, 지금부터 비가 쏟아지는 상황을 가정한 시뮬레이션 값으로 순서를 짭니다.'
            : 'Open-Meteo의 시간별 강수확률·기온을 그대로 반영합니다. 비 예보가 아니면 시나리오로 바꿔 보세요.'}
        </p>
      </fieldset>

      <button type="submit" className="btn-primary" disabled={isBusy}>
        <span>{busy === 'plan' ? '코스 짜는 중…' : '코스 짜기'}</span>
        <ArrowRight />
      </button>

      <p className="composer-foot">
        장소 데이터{' '}
        <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
          출처: GenRank.com
        </a>
        {editionLabel ? ` ${editionLabel}` : ''} · 날씨 Open-Meteo
      </p>
    </form>
  );
}
