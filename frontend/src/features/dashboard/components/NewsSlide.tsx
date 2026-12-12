import type { NewsSlide as NewsSlideData } from '../../../types/dashboard';
import { NewsCategoryLine } from './NewsCategoryLine';

interface NewsSlideProps {
  slide: NewsSlideData;
}

export function NewsSlide({ slide }: NewsSlideProps) {
  const headline = (
    <span className="block font-display text-news font-bold tracking-[-0.02em]">{slide.headline}</span>
  );

  return (
    <div className="flex w-full flex-col justify-center pr-36 pl-25.5 text-card">
      <NewsCategoryLine slide={slide} className="text-display leading-none font-medium tracking-[-0.01em]" />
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
