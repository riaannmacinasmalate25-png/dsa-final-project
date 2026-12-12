import { HeadlineText } from '../../../../features/info-center/components/HeadlineText';
import { useWeatherUpdates } from '../../../../features/info-center/useWeatherUpdates';
import { MobileSwipeCarousel } from './MobileSwipeCarousel';

/** Weather update carousel (Figma news/mobile 2554:10420): the same scraped updates and photos as desktop. */
export function MobileNewsCarousel() {
  const slides = useWeatherUpdates().map((slide) => ({
    key: slide.id,
    content: (
      <>
        <img src={slide.image} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-r from-mobile-news-from from-12% to-mobile-news-to opacity-60" />
        <div className="relative flex flex-col px-8.75 pt-9">
          <p className="font-heading text-sm leading-4.5 font-light text-white">{slide.label}</p>
          <p className="mt-2 line-clamp-2 font-body text-sm leading-7.5 font-bold text-slide-ink underline">
            <HeadlineText slide={slide} />
          </p>
        </div>
      </>
    ),
  }));

  return <MobileSwipeCarousel label="Weather updates" className="h-mobile-news" slides={slides} />;
}
