import { useId, useState, type ChangeEvent, type ReactNode } from 'react';
import calendarIcon from '../../../assets/auth/calendar.svg';
import checkboxIcon from '../../../assets/auth/checkbox.svg';
import chevronDownIcon from '../../../assets/auth/chevron-down.svg';
import eyeIcon from '../../../assets/auth/eye.svg';
import { formatPhLocal, formatPhMobile } from '../validation';
import uploadIcon from '../../../assets/auth/upload.svg';
import { autoCategoryLabel } from '../age';
import { DISABILITY_TYPES } from '../disability';

/** Input box of the Auth/Field component (Figma 259:2344): standard 46px control, 14px side padding, 8px radius. */
const BOX =
  'flex h-control w-full items-center gap-2 rounded-lg border bg-white px-control-x type-input transition-colors focus-within:border-navy focus-within:ring-2 focus-within:ring-navy/15';
const CONTROL = 'min-w-0 flex-1 bg-transparent outline-none placeholder:text-input-placeholder';

interface FieldProps {
  label: string;
  error?: string;
  children: (id: string) => ReactNode;
  className?: string;
}

/** Auth/Field: label above a 46px input box, with an error line below when the value is not accepted. */
export function Field({ label, error, children, className = '' }: FieldProps) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-field-label ${className}`}>
      <label htmlFor={id} className="type-label">
        {label}
      </label>
      {children(id)}
      {error && <p className="type-caption text-danger">{error}</p>}
    </div>
  );
}

const boxBorder = (error?: string) => (error ? 'border-danger' : 'border-auth-input');

interface TextInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'tel';
  autoComplete?: string;
  error?: string;
  className?: string;
  /** Checks the field when it is left, so a typo shows before Submit. */
  onBlur?: () => void;
}

export function TextInput({ label, value, onChange, placeholder, type = 'text', autoComplete, error, className, onBlur }: TextInputProps) {
  return (
    <Field label={label} error={error} className={className}>
      {(id) => (
        <div className={`${BOX} ${boxBorder(error)}`}>
          <input
            id={id}
            type={type}
            value={value}
            placeholder={placeholder}
            autoComplete={autoComplete}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
            className={CONTROL}
          />
        </div>
      )}
    </Field>
  );
}

/** Password field with the eye icon, which shows or hides what was typed. */
export function PasswordInput({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
}: Omit<TextInputProps, 'type' | 'className'>) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} error={error}>
      {(id) => (
        <div className={`${BOX} ${boxBorder(error)}`}>
          <input
            id={id}
            type={visible ? 'text' : 'password'}
            value={value}
            placeholder={placeholder}
            autoComplete={autoComplete}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
            className={CONTROL}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className={`relative shrink-0 cursor-pointer rounded-sm transition-opacity hover:opacity-70 ${visible ? 'opacity-100' : ''}`}
          >
            <img src={eyeIcon} alt="" className="size-5" />
            {visible && (
              <span aria-hidden className="absolute top-1/2 left-0 h-[1.5px] w-5 -translate-y-1/2 -rotate-45 bg-auth-muted" />
            )}
          </button>
        </div>
      )}
    </Field>
  );
}

/** PH mobile number: a fixed +63 prefix and the rest typed as xxx-xxx-xxxx, formatted while typing. */
export function PhoneInput({ label, value, onChange, error, className, onBlur }: Omit<TextInputProps, 'type' | 'placeholder' | 'autoComplete'>) {
  return (
    <Field label={label} error={error} className={className}>
      {(id) => (
        <div className={`${BOX} ${boxBorder(error)}`}>
          <span className="shrink-0 border-r border-auth-line pr-2 text-auth-muted">+63</span>
          <input
            id={id}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="912-345-6789"
            value={formatPhLocal(value)}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(formatPhMobile(event.target.value))}
            onBlur={onBlur}
            className={CONTROL}
          />
        </div>
      )}
    </Field>
  );
}

/** Latest date a birthday can be (computed once when the page loads). */
const TODAY = new Date().toISOString().slice(0, 10);

/** Birthday field: a native date picker behind the Figma calendar icon. */
export function DateInput({ label, value, onChange, error, className }: Omit<TextInputProps, 'type' | 'placeholder'>) {
  return (
    <Field label={label} error={error} className={className}>
      {(id) => (
        <div className={`${BOX} ${boxBorder(error)} relative`}>
          <input
            id={id}
            type="date"
            value={value}
            max={TODAY}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
            className={`${CONTROL} ${value ? '' : 'text-input-placeholder'} [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-3.5 [&::-webkit-calendar-picker-indicator]:size-5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0`}
          />
          <img src={calendarIcon} alt="" className="pointer-events-none size-5 shrink-0" />
        </div>
      )}
    </Field>
  );
}

interface SelectInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  error?: string;
  className?: string;
}

/** Dropdown field with the Figma chevron. */
export function SelectInput({ label, value, onChange, options, placeholder, error, className }: SelectInputProps) {
  return (
    <Field label={label} error={error} className={className}>
      {(id) => (
        <div className={`${BOX} ${boxBorder(error)} relative`}>
          <select
            id={id}
            value={value}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
            className={`${CONTROL} h-full cursor-pointer appearance-none pr-7 ${value === '' ? 'text-input-placeholder' : ''}`}
          >
            {placeholder !== undefined && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value} className="text-ink">
                {option.label}
              </option>
            ))}
          </select>
          <img src={chevronDownIcon} alt="" className="pointer-events-none absolute right-3.5 size-5" />
        </div>
      )}
    </Field>
  );
}

interface NumberInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  className?: string;
}

const STEP =
  'flex flex-1 cursor-pointer items-center justify-center text-auth-muted transition-colors hover:bg-auth-line hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

/** Whole-number field with up and down stepper arrows. Typing works too; the value stays within min and max. */
export function NumberInput({ label, value, onChange, min, max, className }: NumberInputProps) {
  // What is typed, so the box can be cleared for a moment while someone types a new number.
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  const type = (text: string) => {
    const digits = text.replace(/\D/g, '');
    setDraft(digits);
    if (digits !== '') onChange(clamp(Number(digits)));
  };

  return (
    <Field label={label} className={className}>
      {(id) => (
        <div className={`${BOX} border-auth-input overflow-hidden pr-0`}>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            role="spinbutton"
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            value={draft ?? String(value)}
            onChange={(event) => type(event.target.value)}
            onBlur={() => setDraft(null)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault();
                setDraft(null);
                onChange(clamp(value + (event.key === 'ArrowUp' ? 1 : -1)));
              }
            }}
            className={CONTROL}
          />
          <div className="flex h-full w-8 shrink-0 flex-col border-l border-auth-input bg-auth-tabs">
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Increase ${label.toLowerCase()}`}
              disabled={value >= max}
              onClick={() => {
                setDraft(null);
                onChange(clamp(value + 1));
              }}
              className={`${STEP} border-b border-auth-input`}
            >
              <svg aria-hidden viewBox="0 0 10 6" className="h-1.5 w-2.5 fill-current">
                <path d="M5 0 10 6H0z" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Decrease ${label.toLowerCase()}`}
              disabled={value <= min}
              onClick={() => {
                setDraft(null);
                onChange(clamp(value - 1));
              }}
              className={STEP}
            >
              <svg aria-hidden viewBox="0 0 10 6" className="h-1.5 w-2.5 fill-current">
                <path d="M0 0h10L5 6z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </Field>
  );
}

interface AuthCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  /** Icon/Checkbox is 20px beside "Remember me" and 18px in the registration form. */
  size?: 'md' | 'sm';
  className?: string;
  textClassName?: string;
}

/** Icon/Checkbox with its label. Unchecked shows the Figma box; checked fills navy with a tick. */
export function AuthCheckbox({ checked, onChange, children, size = 'sm', className = '', textClassName = '' }: AuthCheckboxProps) {
  const box = size === 'md' ? 'size-5' : 'size-4.5';
  return (
    <label className={`flex cursor-pointer gap-2 ${className}`}>
      <span className={`relative shrink-0 ${box}`}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-[5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        />
        <img src={checkboxIcon} alt="" className={`pointer-events-none absolute inset-0 ${box} peer-checked:hidden`} />
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className={`pointer-events-none absolute inset-0 hidden ${box} peer-checked:block`}
        >
          <rect x="1.5" y="1.5" width="17" height="17" rx="4" fill="var(--color-navy)" />
          <path d="M6 10.2 8.7 13 14 7.2" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className={`type-subtitle text-ink ${textClassName}`}>{children}</span>
    </label>
  );
}

interface IdUploadProps {
  title: string;
  hint?: string;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  className?: string;
}

const MAX_ID_BYTES = 5 * 1024 * 1024;

/** Auth/ID upload: dashed drop box that takes one JPG or PNG up to 5 MB. */
export function IdUpload({ title, hint = 'JPG or PNG, up to 5 MB', file, onChange, error, className = '' }: IdUploadProps) {
  const [tooBig, setTooBig] = useState(false);
  const shownError = tooBig ? 'That file is over 5 MB.' : error;

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!chosen) return;
    const over = chosen.size > MAX_ID_BYTES;
    setTooBig(over);
    onChange(over ? null : chosen);
  };

  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label
        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.2px] border-dashed px-3 py-4.5 text-center transition-colors hover:bg-auth-tabs focus-within:ring-2 focus-within:ring-navy/15 ${
          file ? 'border-navy bg-white' : shownError ? 'border-danger bg-field-fill' : 'border-auth-placeholder bg-field-fill'
        }`}
      >
        <input type="file" accept="image/png,image/jpeg" onChange={pick} className="sr-only" />
        <img src={uploadIcon} alt="" className="size-6" />
        <span className="max-w-full truncate type-label">{file ? file.name : title}</span>
        <span className="type-caption text-auth-muted">{file ? 'Click to replace' : hint}</span>
      </label>
      {shownError && <p className="type-caption text-danger">{shownError}</p>}
    </div>
  );
}

/** Only what can't be told from a birthday is ticked. Child and Senior follow from the birthday. */
export type VulnerableSector = 'pwd' | 'pregnant';

/** Sectors ticked by hand. Child and Senior citizen are worked out from the birthday (see AgeGroupBadge). */
const SECTORS: readonly { id: VulnerableSector; label: string }[] = [
  { id: 'pwd', label: 'PWD (Person with disability)' },
  { id: 'pregnant', label: 'Pregnant' },
];

/** Note under a birthday field saying which group the age puts the person in (nothing for ages 18 to 59). */
export function AutoCategoryNote({ birthday }: { birthday: string }) {
  const label = autoCategoryLabel(birthday);
  if (!label) return null;
  return <p className="type-caption text-auth-muted">Automatically categorized as {label}.</p>;
}

/** Disability type dropdown, plus a text box when "Other" is chosen. Shown only to someone who ticked PWD. */
export function DisabilityFields({
  type,
  other,
  onType,
  onOther,
  errors = {},
}: {
  type: string;
  other: string;
  onType: (value: string) => void;
  onOther: (value: string) => void;
  errors?: { disabilityType?: string; disabilityOther?: string };
}) {
  return (
    <div className="flex w-full flex-col gap-form-row">
      <SelectInput
        label="Type of disability"
        placeholder="Select the type of disability"
        options={DISABILITY_TYPES}
        value={type}
        onChange={onType}
        error={errors.disabilityType}
      />
      {type === 'OTHER' && (
        <TextInput label="Describe the disability" placeholder="e.g. Autism spectrum" value={other} onChange={onOther} error={errors.disabilityOther} />
      )}
    </div>
  );
}

/**
 * Auth/Vulnerable sectors: PWD and Pregnant to tick. Child and Senior are not options: they come from the
 * birthday (see AutoCategoryNote). Ticking PWD asks for the type of disability (DisabilityFields).
 */
export function VulnerableSectors({
  value,
  onChange,
}: {
  value: readonly VulnerableSector[];
  onChange: (value: VulnerableSector[]) => void;
}) {
  const labelId = useId();
  const toggle = (id: VulnerableSector, on: boolean) =>
    onChange(on ? [...value, id] : value.filter((sector) => sector !== id));

  return (
    <div role="group" aria-labelledby={labelId} className="flex w-full flex-col gap-2.5">
      <div className="flex flex-col gap-0.5">
        <span id={labelId} className="type-label">
          Vulnerable sector
        </span>
        <span className="type-caption text-auth-muted">Check all that apply</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-2.5">
        {SECTORS.map((sector) => (
          <AuthCheckbox
            key={sector.id}
            checked={value.includes(sector.id)}
            onChange={(on) => toggle(sector.id, on)}
            className="w-45 items-center"
            textClassName="type-label"
          >
            {sector.label}
          </AuthCheckbox>
        ))}
      </div>
    </div>
  );
}

/** Divider, bold section title and grey note ("Valid ID", "Household"). */
export function FormSection({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex w-full flex-col gap-1">
      <div className="mb-divider h-px w-full bg-auth-line" />
      <h3 className="type-card-title">{title}</h3>
      <p className="type-subtitle">{note}</p>
    </div>
  );
}

/** Auth/Primary button: full-width navy, standard 46px control. */
export function PrimaryButton({ children }: { children: ReactNode }) {
  return (
    <button
      type="submit"
      className="flex h-control w-full cursor-pointer items-center justify-center rounded-lg bg-navy type-button text-white max-md:m-btn max-md:h-auto transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
    >
      {children}
    </button>
  );
}
