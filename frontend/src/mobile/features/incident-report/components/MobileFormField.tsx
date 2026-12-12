import type { ReactNode } from 'react';
import { ReportSelect, type ReportSelectOption } from '../../../../features/incident-report/components/ReportSelect';

/** White field box from the mobile Figma report steps (309 x 51, 13px radius, grey border). */
export const MOBILE_INPUT =
  'h-mobile-input w-full rounded-mobile-input border border-field-border bg-white px-5 text-mobile-input text-navy outline-none placeholder:text-placeholder focus-visible:border-primary';

interface MobileFormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  /** Small grey text after the label, e.g. "(Optional)". */
  note?: string;
  className?: string;
  children: ReactNode;
}

/** Bold navy label (red * when required) above a mobile report control. */
export function MobileFormField({ label, htmlFor, required = false, note, className = '', children }: MobileFormFieldProps) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={htmlFor} className="text-mobile-field-label font-bold text-navy">
        {label}
        {note && <span className="ml-1 text-sm font-normal text-placeholder">{note}</span>}
        {required && <span className="ml-1 text-exit">*</span>}
      </label>
      {children}
    </div>
  );
}

interface MobileInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  inputMode?: 'numeric' | 'text' | 'tel';
  autoComplete?: string;
  required?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function MobileInput({
  id,
  value,
  onChange,
  placeholder,
  type = 'text',
  inputMode,
  autoComplete,
  required,
  ariaLabel,
  className = '',
}: MobileInputProps) {
  return (
    <input
      id={id}
      type={type}
      inputMode={inputMode}
      autoComplete={autoComplete}
      required={required}
      aria-label={ariaLabel}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={`${MOBILE_INPUT} ${className}`}
    />
  );
}

interface MobileSelectProps {
  id: string;
  value: string | null;
  options: readonly ReportSelectOption[];
  placeholder: string;
  onChange: (value: string) => void;
  menuHeading?: string;
  disabled?: boolean;
}

/** The desktop report dropdown with the mobile field size and the Figma option list. */
export function MobileSelect(props: MobileSelectProps) {
  return (
    <ReportSelect
      {...props}
      controlClass={`${MOBILE_INPUT} bg-white`}
      optionClass="px-4 py-2.5 text-mobile-field"
      headingClass="px-4 py-2.5 text-mobile-field"
    />
  );
}
