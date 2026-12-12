import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { REPORT_CONTROL } from './ReportField';

export interface ReportSelectOption {
  value: string;
  label: string;
}

interface ReportSelectProps {
  id?: string;
  value: string | null;
  options: readonly ReportSelectOption[];
  placeholder: string;
  onChange: (value: string) => void;
  /** Accessible name when no visible <label> points at the trigger. */
  ariaLabel?: string;
  /** First, non-selectable line of the open list (Figma: "Select or Type Specific Incident"). */
  menuHeading?: string;
  className?: string;
  disabled?: boolean;
  /** Replaces the desktop trigger box (mobile uses its own field size). */
  controlClass?: string;
  /** Replaces the desktop option text style. */
  optionClass?: string;
  /** Replaces the desktop menu heading style. */
  headingClass?: string;
}

/**
 * Dropdown styled like the report inputs, with the white option list from Figma
 * (Suffix, Affiliation / Role, Sub Category and Purok dropdown components).
 */
export function ReportSelect({
  id,
  value,
  options,
  placeholder,
  onChange,
  ariaLabel,
  menuHeading,
  className = '',
  disabled = false,
  controlClass = REPORT_CONTROL,
  optionClass = 'px-control-x py-2.5 type-input',
  headingClass = 'px-control-x py-2 type-caption',
}: ReportSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.find((option) => option.value === value) ?? null;

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  const openList = () => {
    setActive(Math.max(0, options.findIndex((option) => option.value === value)));
    setOpen(true);
  };

  const choose = (option: ReportSelectOption) => {
    onChange(option.value);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((prev) => (prev + step + options.length) % options.length);
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault();
      const option = options[active];
      if (option) choose(option);
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`${controlClass} flex cursor-pointer items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className={`truncate ${selected ? 'text-heading' : 'text-input-placeholder'}`}>{selected?.label ?? placeholder}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M3 5.5 8 10.5 13 5.5" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-90 overflow-y-auto rounded-field border border-field-border bg-white py-1 shadow-modal"
        >
          {menuHeading && (
            <li role="presentation" className={`${headingClass} text-subtitle-ink`}>
              {menuHeading}
            </li>
          )}
          {options.map((option, index) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option)}
              className={`cursor-pointer ${optionClass} ${index === active ? 'bg-surface' : ''} ${
                option.value === value ? 'font-semibold' : ''
              }`}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
