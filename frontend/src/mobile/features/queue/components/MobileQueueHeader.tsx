import { useState, type FormEvent } from 'react';
import searchIcon from '../../../../assets/hotlines/search.png';
import boxIcon from '../../../../assets/queue/relief-box.svg';
import { isSearchableName } from '../../../../services/reliefRequests';

interface MobileQueueHeaderProps {
  /** Called with the typed name when the user submits the search. */
  onSearch: (name: string) => void;
}

/** Navy "Relief Goods Distribution" banner with the name search (Figma 1114:192, Search 1272:5095). */
export function MobileQueueHeader({ onSearch }: MobileQueueHeaderProps) {
  const [value, setValue] = useState('');
  const [tooShort, setTooShort] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.trim()) return;
    if (!isSearchableName(value)) {
      setTooShort(true);
      return;
    }
    setTooShort(false);
    onSearch(value.trim().replace(/\s+/g, ' '));
  };

  return (
    <header className="flex h-mobile-queue-banner flex-col rounded-[19px] bg-navy px-6.25 pt-6 font-sans text-white">
      <div className="-mr-4 flex items-center gap-3.5 pl-0.25">
        <img src={boxIcon} alt="" className="size-11 shrink-0" />
        <div>
          <h1 className="m-type-page-title">Relief Goods Distribution</h1>
          <p className="text-mobile-small leading-[normal]">Prioritization and Scheduling</p>
        </div>
      </div>
      <form role="search" onSubmit={handleSubmit} className="relative mt-auto mb-6">
        <label className="group flex h-10.25 cursor-text items-center gap-2.5 rounded-full bg-mobile-search px-5 shadow-raised">
          <img src={searchIcon} alt="" className="size-4.5 shrink-0 group-focus-within:hidden" />
          <input
            type="search"
            enterKeyHint="search"
            aria-label="Search for a name"
            aria-invalid={tooShort}
            placeholder="Search for Name"
            maxLength={80}
            autoComplete="off"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (tooShort) setTooShort(false);
            }}
            className="min-w-0 flex-1 bg-transparent text-mobile-body text-ink outline-none placeholder:text-mobile-search-ink focus:placeholder:text-transparent"
          />
        </label>
        {tooShort && (
          <p role="alert" className="absolute top-full left-4 mt-1 text-mobile-caption text-white">
            Type at least 2 letters of the name
          </p>
        )}
      </form>
    </header>
  );
}
