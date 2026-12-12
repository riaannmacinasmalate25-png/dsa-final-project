import heroRainIcon from '../../../../assets/weather/hero-rain.svg';
import mayonPhoto from '../../../../assets/weather/mayon-photo.jpg';
import { setTemperatureUnit, useTemperatureUnit } from '../../../../lib/temperatureUnit';
import type { CurrentConditions } from '../../../../types/dashboard';
import { BackButton } from '../../../components/BackButton';
import { MobileConditionStat } from './MobileConditionStat';
import { MobileUnderlineTab } from './MobileUnderlineTab';

interface MobileTodayBandProps {
  conditions: CurrentConditions;
  onBack: () => void;
  /** False while the design's sample numbers are shown because live weather is unavailable. */
  live?: boolean;
}

/** Navy photo band with today's conditions (Figma Today band 1510:7584). Same photo and icon as desktop. */
export function MobileTodayBand({ conditions: c, onBack, live = true }: MobileTodayBandProps) {
  const { unit, deg } = useTemperatureUnit();

  return (
    <section className="relative flex flex-col overflow-hidden bg-navy leading-[normal] px-5 pt-5 pb-3.5 text-card">
      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7">
        <img src={mayonPhoto} alt="" className="size-full object-cover" />
      </div>
      <div className="absolute inset-x-0 top-0 bottom-7 bg-linear-to-b from-navy/55 via-navy/50 via-45% to-navy/90" />

      <div className="relative flex items-center gap-2.75">
        <BackButton onClick={onBack} tone="glass" />
        <div>
          <h1 className="m-type-card-title">TODAY</h1>
          <p className="mt-0.5 text-mobile-note text-surface/78">in Barangay 1 (Poblacion), Bacacay, Albay</p>
        </div>
      </div>

      <div className="relative mt-2.5 flex items-center justify-between">
        <span className="text-mobile-eyebrow font-medium tracking-mobile-eyebrow text-surface/68">CURRENT CONDITIONS</span>
        <div role="tablist" aria-label="Temperature unit" className="flex gap-3.5">
          <MobileUnderlineTab label="°C" active={unit === 'C'} tone="light" onClick={() => setTemperatureUnit('C')} />
          <MobileUnderlineTab label="°F" active={unit === 'F'} tone="light" onClick={() => setTemperatureUnit('F')} />
        </div>
      </div>
      <p className="relative mt-1 text-layer text-surface/78">{c.dateLabel}</p>

      <div className="relative flex items-center justify-between">
        <span className="font-display text-mobile-hero-temp font-light tracking-mobile-hero">{deg(c.temperatureC)}°</span>
        <div className="flex flex-col items-end gap-0.5">
          <img src={heroRainIcon} alt="" className="size-13" />
          <span className="font-display text-mobile-condition italic">{c.condition}</span>
        </div>
      </div>
      <p className="relative text-layer whitespace-pre text-surface/82">
        {`Feels like ${deg(c.feelsLikeC)}°  ·  High ${deg(c.highC)}°  ·  Low ${deg(c.lowC)}°`}
      </p>

      <div className="relative mt-2.5 border-t border-card/22 pt-1.5">
        <div className="flex">
          <MobileConditionStat label="Wind" value={String(c.windKph)} unit="km/h" />
          <MobileConditionStat label="Humidity" value={String(c.humidityPct)} unit="%" divided />
          <MobileConditionStat label="Rain" value={String(c.rainChancePct)} unit="%" divided />
          <MobileConditionStat label="UV index" value={String(c.uvIndex ?? '—')} unit="max" divided />
        </div>
      </div>

      <p className="relative mt-2 flex items-center gap-1.5 text-mobile-fine text-surface/88">
        <span aria-hidden className={`size-1.5 rounded-full ${live ? 'bg-success' : 'bg-warning'}`} />
        {live ? `Latest forecast · conditions as of ${c.updatedAt}` : 'Sample data · live weather unavailable'}
      </p>
      <p className="relative mt-0.5 text-mobile-eyebrow text-surface/55">Forecasts can change. It’s important to stay updated.</p>
    </section>
  );
}
