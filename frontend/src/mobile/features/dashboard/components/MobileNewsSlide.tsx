import { NewsCategoryLine } from '../../../../features/dashboard/components/NewsCategoryLine';
import type { NewsSlide } from '../../../../types/dashboard';

interface MobileNewsSlideProps {
  slide: NewsSlide;
}

/** A news slide of the weather carousel, with the same content as the desktop news slides. */
export function MobileNewsSlide({ slide }: MobileNewsSlideProps) {
  const headline = <span className="block font-display text-lg leading-snug font-bold">{slide.headline}</span>;
  return (
    <div className="flex size-full flex-col justify-center px-7.5 pb-6 text-card">
      <NewsCategoryLine slide={slide} className="text-base font-medium" />
      {slide.url ? (
        <a href={slide.url} target="_blank" rel="noreferrer" className="mt-2 hover:underline">
          {headline}
        </a>
      ) : (
        <div className="mt-2">{headline}</div>
      )}
    </div>
  );
}
