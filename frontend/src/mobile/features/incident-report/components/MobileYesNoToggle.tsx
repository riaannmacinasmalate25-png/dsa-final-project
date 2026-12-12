const OPTIONS = [
  { value: true, text: 'YES', selected: 'bg-success text-white' },
  { value: false, text: 'NO', selected: 'bg-ink-soft text-white' },
] as const;

interface MobileYesNoToggleProps {
  value: boolean;
  onChange?: (value: boolean) => void;
}

/** Interactive YES / NO switch. */
export function MobileYesNoToggle({ value, onChange }: MobileYesNoToggleProps) {
  return (
    <div role="radiogroup" className="flex h-mobile-toggle-h w-mobile-toggle shrink-0 gap-0.5 rounded-pill bg-surface p-0.75 shadow-raised">
      {OPTIONS.map((option) => (
        <button
          key={option.text}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange?.(option.value)}
          className={`flex flex-1 cursor-pointer items-center justify-center rounded-pill text-xs leading-none font-extrabold transition ${
            option.value === value ? `${option.selected} shadow-raised` : 'text-black hover:bg-white/60'
          }`}
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}
