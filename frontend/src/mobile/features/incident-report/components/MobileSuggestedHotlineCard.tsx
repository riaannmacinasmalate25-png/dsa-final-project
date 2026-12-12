import { useState } from 'react';
import copyOnDark from '../../../../assets/incident-report/copy-light.svg';
import copyOnLight from '../../../../assets/incident-report/copy-dark.svg';
import type { SuggestedHotline } from '../../../../data/reportStepThree';

interface MobileSuggestedHotlineCardProps {
  hotline: SuggestedHotline;
  /** The dark card, like the 911 card in Figma. */
  highlighted: boolean;
}

/** One suggested hotline on step 03.1 with clickable copy button and dial link. */
export function MobileSuggestedHotlineCard({ hotline, highlighted }: MobileSuggestedHotlineCardProps) {
  const [copied, setCopied] = useState(false);
  const firstNumber = hotline.numbers.split('/')[0]?.trim() || hotline.numbers;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(firstNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={`relative flex min-h-mobile-hotline flex-col rounded-mobile-hotline px-3 pt-2.5 pb-2 shadow-tile ${
        highlighted ? 'bg-ink-soft' : 'bg-white'
      }`}
    >
      <h3 className={`pr-10 ${highlighted ? 'text-white' : 'text-black'} m-type-row-title font-bold`}>
        {hotline.name}
      </h3>
      <a
        href={`tel:${firstNumber.replace(/[^+\d]/g, '')}`}
        className={`font-extrabold hover:underline ${
          highlighted ? 'text-mobile-hotline-911 text-success' : 'text-mobile-hotline-number text-primary'
        }`}
      >
        {hotline.numbers}
      </a>
      <p
        className={`mt-1 border-t pt-1 text-mobile-hotline-note ${
          highlighted ? 'border-white/40 text-white' : 'border-divider text-placeholder'
        }`}
      >
        {hotline.appliesTo}
      </p>
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={`Copy ${hotline.name} number`}
        className="absolute top-3 right-5 cursor-pointer rounded-pill p-1"
      >
        {copied ? (
          <span className={`text-2xs font-bold ${highlighted ? 'text-success' : 'text-primary'}`}>Copied</span>
        ) : (
          <img src={highlighted ? copyOnDark : copyOnLight} alt="" className="size-5.25" />
        )}
      </button>
    </div>
  );
}
