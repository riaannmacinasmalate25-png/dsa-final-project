import { useState } from 'react';
import reloadIcon from '../../../../assets/weather/reload.svg';
import { FORECAST_TABS, forecastSections, type ForecastTab } from '../../../../data/forecast';
import { refreshWeather, useWeather } from '../../../../features/dashboard/weatherStore';
import { MobileNextDayRow } from './MobileNextDayRow';
import { MobileFiveDayRow } from './MobileFiveDayRow';
import { MobileUnderlineTab } from './MobileUnderlineTab';

/** Forecast panel under the band (Figma Forecast panel 1510:7644), from the desktop forecast data. */
export function MobileForecastSection() {
  const { days, nextDays, nextDaysCaption, refreshError } = useWeather();
  const [tab, setTab] = useState<ForecastTab>('Today');
  const show = forecastSections(tab);
  const handleReload = () => void refreshWeather();

  return (
    <section className="flex flex-col px-5 leading-[normal] pt-3 pb-2.5 text-forecast-ink">
      <div className="flex items-center justify-between">
        <div role="tablist" aria-label="Forecast range" className="flex items-end gap-5">
          {FORECAST_TABS.map((item) => (
            <MobileUnderlineTab
              key={item}
              label={item}
              active={item === tab}
              tone="dark"
              onClick={() => setTab(item)}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={handleReload}
          aria-label="Refresh forecast"
          className="m-btn-icon cursor-pointer border border-forecast-ink/25"
        >
          <img src={reloadIcon} alt="" className="size-3.5" />
        </button>
      </div>

      <h2 className="mt-2 m-type-card-title">Watch today’s weather</h2>
      <p className="mt-0.75 text-mobile-note text-slate/90">
        Real-time conditions and short-term forecasts to help you plan the day and stay prepared.
      </p>
      {refreshError && (
        <p role="status" className="mt-0.75 text-mobile-note text-danger">
          {refreshError}
        </p>
      )}

      {show.nextDays && (
        <div className="mt-2.5 border-t border-forecast-ink/14 pt-2">
          <h3 className="m-type-card-title">The next 3 days</h3>
          <p className="mt-px text-mobile-note leading-[normal] text-slate/85">{nextDaysCaption} · local time</p>
          <ul className="mt-0.5">
            {nextDays.map((day) => (
              <MobileNextDayRow key={day.id} day={day} />
            ))}
          </ul>
        </div>
      )}

      {show.allDays && (
        <div className="mt-2.5 border-t border-forecast-ink/14 pt-2">
          <div className="flex items-end justify-between">
            <h3 className="m-type-card-title">5-Day Forecast</h3>
            <span className="text-mobile-eyebrow font-medium tracking-mobile-eyebrow text-slate/80">HIGH / LOW</span>
          </div>
          <ul className="mt-0.75">
            {days.map((day, index) => (
              <MobileFiveDayRow key={day.id} day={day} isToday={index === 0} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
