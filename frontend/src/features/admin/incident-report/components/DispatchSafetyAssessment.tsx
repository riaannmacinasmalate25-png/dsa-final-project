import { useState } from 'react';
import { SAFETY_LEVELS, safetyLevelFor, type SafetyLevel } from '../../../../data/admin/dispatchSafety';
import { refreshWeather, useWeather } from '../../../dashboard/weatherStore';

const TONES: Record<SafetyLevel, { badge: string; card: string; ink: string; tag: string }> = {
  green: {
    badge: 'border-safety-green bg-safety-green text-white',
    card: 'border-safety-green bg-safety-green-bg',
    ink: 'text-safety-green-ink',
    tag: 'border-safety-green bg-safety-green-bg text-safety-green-tag',
  },
  orange: {
    badge: 'border-safety-orange bg-safety-orange text-white',
    card: 'border-safety-orange bg-safety-orange-bg',
    ink: 'text-safety-orange-ink',
    tag: 'border-safety-orange bg-safety-orange-bg text-safety-orange-tag',
  },
  red: {
    badge: 'border-safety-red bg-safety-red text-white',
    card: 'border-safety-red bg-safety-red-bg',
    ink: 'text-safety-red-ink',
    tag: 'border-safety-red bg-safety-red-bg text-safety-red-tag',
  },
};

interface DispatchSafetyAssessmentProps {
  compact?: boolean;
}

/**
 * Section 6 of View Report (Figma 2263:14422 / 2263:14423): GREEN, ORANGE or RED from the live
 * rainfall and wind, with live OpenWeather refresh and matching advice for responders.
 */
export function DispatchSafetyAssessment({ compact = false }: DispatchSafetyAssessmentProps) {
  const { conditions, source, refreshError } = useWeather();
  const [refreshing, setRefreshing] = useState(false);

  const level = safetyLevelFor(conditions.rainfallMm, conditions.windKph);
  const meta = SAFETY_LEVELS[level];
  const tone = TONES[level];

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshWeather();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className={compact ? 'mt-3 flex flex-col gap-2.5' : 'flex flex-col gap-3.5'}>
      <div className="flex flex-wrap items-center gap-3">
        <span className={compact ? 'font-medium text-review-heading m-type-label' : 'text-label font-semibold text-review-heading'}>
          Weather Condition:
        </span>
        <span
          className={`flex items-center rounded-pill border font-heading font-bold ${
            compact ? 'h-7.5 px-6 font-black m-type-body' : 'h-10 px-5.5 text-subtitle'
          } ${tone.badge}`}
        >
          {meta.badge}
        </span>
        <span className="text-caption text-review-caption">
          {source === 'live'
            ? `Live: ${conditions.condition} (${conditions.temperatureC}°C) • Updated ${conditions.updatedAt}`
            : source === 'loading'
              ? 'Loading live weather…'
              : 'Sample data (live weather unavailable)'}
        </span>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className="ml-auto cursor-pointer rounded-pill border border-outline bg-white px-3 py-1 text-caption font-bold text-navy hover:bg-surface disabled:opacity-60"
        >
          {refreshing ? 'Refreshing…' : 'Refresh Weather'}
        </button>
      </div>
      {refreshError && (
        <p role="status" className="text-caption font-semibold text-exit">
          {refreshError}
        </p>
      )}
      <div
        className={`flex flex-col border ${
          compact ? 'gap-2.5 rounded-pill px-4 py-4' : 'gap-3 rounded-pill px-8 py-5'
        } ${tone.card}`}
      >
        <p className={`font-heading ${compact ? 'font-black m-type-body' : 'text-card-title'} ${tone.ink}`}>{meta.title}</p>
        <p className={compact ? 'font-light text-black m-type-subtitle' : 'text-card-title font-normal text-black'}>{meta.advice}</p>
        <p className={`font-bold tabular-nums ${compact ? 'm-type-subtitle' : 'text-body'} ${tone.ink}`}>
          Rainfall: {conditions.rainfallMm.toFixed(1)} mm/hr • Wind: {conditions.windKph} km/h
        </p>
        <span
          className={`mt-1 flex w-fit items-center rounded-pill border font-heading font-bold ${
            compact ? 'h-8 px-2.5 font-black m-type-label' : 'h-10 px-5.5 text-subtitle'
          } ${tone.tag}`}
        >
          {meta.verdict}
        </span>
      </div>
    </div>
  );
}
