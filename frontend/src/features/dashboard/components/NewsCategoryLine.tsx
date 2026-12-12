import type { NewsSlide } from '../../../types/dashboard';

interface NewsCategoryLineProps {
  slide: NewsSlide;
  /** Text size and weight of the category, which differ between desktop and mobile. */
  className: string;
}

/** A news slide's category with its source to the right, e.g. "Volcanic activity · GMA News"; the source opens the report. */
export function NewsCategoryLine({ slide, className }: NewsCategoryLineProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className={`w-fit border-b border-white/50 pb-0.5 font-display ${className}`}>{slide.category}</span>
      {slide.source && (
        <span className="inline-flex items-baseline gap-2 text-base font-medium text-white/85">
          <span aria-hidden="true">·</span>
          {slide.url ? (
            <a
              href={slide.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline decoration-white/50 underline-offset-2 hover:text-white hover:decoration-white"
            >
              Source: {slide.source}
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M6 3H3v10h10v-3M9 3h4v4M13 3 7 9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          ) : (
            <span>Source: {slide.source}</span>
          )}
        </span>
      )}
    </div>
  );
}
