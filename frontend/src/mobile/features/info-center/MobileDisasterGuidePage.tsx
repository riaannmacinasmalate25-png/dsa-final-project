import { useState } from 'react';
import { Navigate, useParams } from 'react-router';
import downloadIcon from '../../../assets/info-center/download.svg';
import { DISASTER_GUIDES } from '../../../data/guides';
import { downloadGuidePdf } from '../../../features/info-center/guidePdf';
import { useWithBase } from '../../../lib/routeBase';
import { ROUTES } from '../../../routes';
import type { DisasterGuide, GuidePhase } from '../../../types/infoCenter';
import { MOBILE_GUIDE_SWAPPED_IMAGES } from '../../data/infoCenter';

const PHASES: readonly { key: GuidePhase; label: string }[] = [
  { key: 'before', label: 'BEFORE' },
  { key: 'during', label: 'DURING' },
  { key: 'after', label: 'AFTER' },
];

/** /information-center/:topic on mobile: the same six guides, text and pictures as desktop, sized for a phone. */
export function MobileDisasterGuideRoute() {
  const { topic } = useParams();
  const withBase = useWithBase();
  const guide = DISASTER_GUIDES.find((item) => item.topic === topic);
  if (!guide) return <Navigate to={withBase(ROUTES.infoCenter)} replace />;
  // key resets the phase to BEFORE when switching guides.
  return <MobileDisasterGuidePage key={guide.topic} guide={guide} />;
}

/**
 * Guide card (Figma 2554:10906 typhoon, 10978-11282 every guide and phase): title, BEFORE / DURING /
 * AFTER switch, then the two pictures and the text in a scrolling area, with Download PDF pinned
 * to the bottom of the card.
 */
function MobileDisasterGuidePage({ guide }: { guide: DisasterGuide }) {
  const [phase, setPhase] = useState<GuidePhase>('before');
  const [downloading, setDownloading] = useState(false);
  const content = guide.phases[phase];
  const [first, second] = MOBILE_GUIDE_SWAPPED_IMAGES.has(`${guide.topic}-${phase}`)
    ? [guide.images[phase][1], guide.images[phase][0]]
    : guide.images[phase];

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadGuidePdf(guide);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col px-2.75 pt-3 pb-6">
      <article className="flex h-mobile-guide-card flex-col overflow-hidden rounded-info bg-white shadow-raised">
        <header className="flex h-11.5 shrink-0 items-center border-b border-ink px-6.25">
          <h2 className="font-body text-xl leading-4.25 font-extrabold tracking-mobile-info text-navy uppercase">{guide.title}</h2>
        </header>

        <div
          role="tablist"
          aria-label="Guide phase"
          className="mx-2.25 mt-3 grid h-11.25 shrink-0 grid-cols-3 items-center gap-2 rounded-mobile-info-pill bg-surface px-2.5 shadow-raised"
        >
          {PHASES.map((item) => {
            const active = item.key === phase;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                id={`mobile-guide-tab-${item.key}`}
                aria-selected={active}
                aria-controls="mobile-guide-panel"
                onClick={() => setPhase(item.key)}
                className={`h-7.5 cursor-pointer rounded-mobile-info-pill font-heading text-xs font-extrabold transition-colors ${
                  active ? 'bg-primary text-white shadow-raised' : 'text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          id="mobile-guide-panel"
          role="tabpanel"
          aria-labelledby={`mobile-guide-tab-${phase}`}
          tabIndex={0}
          className="mt-2.5 min-h-0 flex-1 overflow-y-auto px-7.5 pb-4"
        >
          <div className="flex flex-col gap-1">
            <img src={first} alt="" className="h-auto w-full rounded-mobile-guide-image" />
            <img
              src={second}
              alt=""
              className="h-mobile-guide-image-bottom w-full rounded-mobile-guide-image object-cover object-top shadow-mobile-info-inset"
            />
          </div>
          <div className="mt-3 flex flex-col gap-6 font-body text-mobile-info-guide tracking-[-0.01em] text-black">
            {content.intro && <p className="font-bold italic">{content.intro}</p>}
            {content.sections.map((section) => (
              <section key={section.title}>
                <h2 className="font-bold">{section.title}</h2>
                <ul className="list-disc pl-6">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <div className="shrink-0 border-t border-mobile-tab-border px-2.5 py-2">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownload()}
            aria-label={`Download ${guide.title} as PDF`}
            className="m-btn-compact w-full cursor-pointer rounded-info bg-primary font-heading text-xs font-bold text-white shadow-raised hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <img src={downloadIcon} alt="" className="size-4.25" />
            {downloading ? 'Preparing PDF...' : 'Download PDF'}
          </button>
        </div>
      </article>
    </div>
  );
}
