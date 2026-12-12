import { useCallback, useState } from 'react';
import awarenessMap from '../../../../assets/info-center/awareness-map.jpg';
import ideaIcon from '../../../../assets/info-center/idea.svg';
import { AWARENESS_TITLE } from '../../../../data/informationCenter';
import { MOBILE_FACT_SLIDES, type MobileFactSlide as FactSlide, type MobileFacts } from '../../../data/infoCenter';
import { MobileFactsPopup } from './MobileFactsPopup';
import { MobileSwipeCarousel } from './MobileSwipeCarousel';

/** A "Facts about …" slide. It opens its popup when the slide has one. */
function MobileFactSlide({ fact, onOpen }: { fact: FactSlide; onOpen: (facts: MobileFacts) => void }) {
  const face = (
    <>
      <img src={fact.image} alt="" className="absolute inset-0 size-full object-cover" />
      <span className="absolute inset-0 bg-linear-to-b from-mobile-facts-from to-mobile-facts-to" />
      <span className="relative px-8 pb-2 text-center font-heading text-base leading-8.75 font-bold text-white">{fact.title}</span>
    </>
  );
  const { facts } = fact;
  if (!facts) return <div className="relative flex size-full items-center justify-center">{face}</div>;
  return (
    <button
      type="button"
      onClick={() => onOpen(facts)}
      aria-haspopup="dialog"
      className="relative flex size-full cursor-pointer items-center justify-center"
    >
      {face}
    </button>
  );
}

/**
 * Disaster Awareness carousel (Figma educFacts/mobile 2554:10439): the title slide, then one
 * "Facts about …" slide per disaster. Tapping a fact slide opens its facts popup.
 */
export function MobileFactsCarousel() {
  const [openFacts, setOpenFacts] = useState<MobileFacts | null>(null);
  const closeFacts = useCallback(() => setOpenFacts(null), []);

  const slides = [
    {
      key: 'title',
      content: (
        <>
          <img src={awarenessMap} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-r from-awareness-from from-23% to-awareness-to opacity-75" />
          <div className="relative flex flex-col items-center pt-3.75">
            <img src={ideaIcon} alt="" className="size-23.5" />
            <h2 className="-mt-0.5 px-2 text-center font-body text-base leading-8.75 font-bold text-slide-ink">
              {AWARENESS_TITLE}
            </h2>
          </div>
        </>
      ),
    },
    ...MOBILE_FACT_SLIDES.map((fact) => ({
      key: fact.topic,
      content: <MobileFactSlide fact={fact} onOpen={setOpenFacts} />,
    })),
  ];

  return (
    <>
      <MobileSwipeCarousel label="Disaster awareness facts" className="h-mobile-facts" slides={slides} />
      {openFacts && <MobileFactsPopup facts={openFacts} onClose={closeFacts} />}
    </>
  );
}
