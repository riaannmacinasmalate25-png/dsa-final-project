import copyIcon from '../../../../assets/dashboard/copy-dark.png';
import type { HotlineEntry } from '../../../../types/dashboard';
import { useCopyFeedback } from '../../../../lib/useCopyFeedback';

interface MobileHotlineCardProps {
  hotline: HotlineEntry;
  /** Shown under the name, e.g. "Police". */
  category: string;
}

/** Hotline card: logo, name, category, number and Copy (same logo and copy icon as desktop). Copy gets the dashboard copy-icon tint for a moment after each press. */
export function MobileHotlineCard({ hotline, category }: MobileHotlineCardProps) {
  const { copied, copy } = useCopyFeedback(hotline.number);

  return (
    <article className="flex min-h-mobile-hotline-card items-center gap-2 rounded-aid border-2 border-surface bg-white py-3 pr-3 pl-1">
      <span className="flex h-mobile-hotline-logo-h w-mobile-hotline-logo-w shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-ink/20 bg-white shadow-inset">
        {hotline.logo && <img src={hotline.logo} alt="" className="size-14 object-contain" />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="text-black m-type-row-title font-bold">{hotline.name}</h3>
        <p className="text-mobile-ticket-detail text-muted">{category}</p>
        {/* Number on the left, Copy on the right. On a very narrow phone Copy drops to the next line instead of running off the card. */}
        <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1.5">
          <p className="text-[length:clamp(15px,4.5vw,20px)] leading-6 font-bold whitespace-nowrap text-black">
            {hotline.number}
          </p>
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? `${hotline.name} number copied` : `Copy ${hotline.name} number`}
            aria-live="polite"
className={`m-btn-compact ml-auto shrink-0 cursor-pointer shadow-mobile-copy transition ${ copied ? 'bg-success/15 text-success-deep' : 'bg-white text-ink active:bg-navy/15' }`}
          >
            Copy
            <img src={copyIcon} alt="" className="size-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}