import { SUGGESTED_HOTLINES } from '../../../../data/reportStepThree';
import { MobileSuggestedHotlineCard } from './MobileSuggestedHotlineCard';

/** Step 03.1 suggested hotlines, one per row (911 shown highlighted, as in Figma 1197:6360). */
export function MobileSuggestedHotlines() {
  return (
    <section aria-labelledby="mobile-suggested-hotlines">
      <h2 id="mobile-suggested-hotlines" className="mt-4 px-1 text-mobile-hotline-name font-bold text-navy">
        SUGGESTED EMERGENCY HOTLINES (BACACAY &amp; NATIONAL)
      </h2>
      <p className="mt-1 text-right text-mobile-fine font-semibold text-primary">Tap number to call or copy</p>
      <div className="-mx-1.5 mt-2 flex flex-col gap-3">
        {SUGGESTED_HOTLINES.map((hotline, index) => (
          <MobileSuggestedHotlineCard key={hotline.id} hotline={hotline} highlighted={index === 0} />
        ))}
      </div>
    </section>
  );
}
