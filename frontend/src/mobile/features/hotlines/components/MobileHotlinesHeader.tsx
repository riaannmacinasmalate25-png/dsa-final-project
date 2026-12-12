import phoneIcon from '../../../../assets/hotlines/phone-banner.svg';
import searchIcon from '../../../../assets/hotlines/search.png';

interface MobileHotlinesHeaderProps {
  query: string;
  onQueryChange: (query: string) => void;
}

/** Navy banner with the title and the hotline search box. It grows with its content, so nothing is squeezed. */
export function MobileHotlinesHeader({ query, onQueryChange }: MobileHotlinesHeaderProps) {
  return (
    <header className="flex flex-col gap-3.5 rounded-aid bg-navy px-3 pt-4.75 pb-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-mobile-hotlines-phone shrink-0 items-center justify-center rounded-full bg-white">
          <img src={phoneIcon} alt="" className="h-14.25 w-14" />
        </span>
        <div className="flex flex-col">
          <h1 className="text-white m-type-page-title">
            Emergency Hotlines
          </h1>
          <p className="text-mobile-field text-mobile-mist">Tap Copy to copy a number.</p>
        </div>
      </div>
      <label className="flex h-11 items-center gap-2.5 rounded-panel bg-white px-4">
        <img src={searchIcon} alt="" className="size-5 shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          aria-label="Search hotlines"
          placeholder="Search hotline…"
          className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-placeholder"
        />
      </label>
    </header>
  );
}
