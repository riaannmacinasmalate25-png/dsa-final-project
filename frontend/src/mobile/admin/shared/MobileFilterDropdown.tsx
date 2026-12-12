import { useRef, useState } from 'react';
import chevronIcon from '../../../assets/admin/queue/chevron-down.svg';
import { useDismiss } from './useDismiss';

export interface FilterDropdownOption {
  value: string;
  label: string;
}

interface MobileFilterDropdownProps {
  /** Accessible name, e.g. "Batch". */
  label: string;
  options: readonly FilterDropdownOption[];
  value: string;
  onChange: (value: string) => void;
}

/**
 * "All Batches" filter dropdown (Figma 2537:12812 button, 2537:27692 list): a filter icon, the chosen label and a
 * chevron; the list opens below with the chosen row highlighted. Rows are 44px tall for touch.
 */
export function MobileFilterDropdown({ label, options, value, onChange }: MobileFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, ref, () => setOpen(false));
  const current = options.find((option) => option.value === value) ?? options[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className={`m-btn-compact w-full cursor-pointer justify-between border bg-white font-bold text-ink ${
          open ? 'border-primary' : 'border-ink'
        }`}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
        </svg>
        <span className="m-btn-label flex-1 text-left">{current?.label}</span>
        <img src={chevronIcon} alt="" className={`size-4 shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul role="listbox" aria-label={label} className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-catalog-border bg-white shadow-raised">
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <li key={option.value} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-11 w-full cursor-pointer items-center justify-center px-4 text-center m-type-button ${
                    selected ? 'bg-primary text-white' : 'text-ink hover:bg-card'
                  }`}
                >
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
