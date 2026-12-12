import type { CareItem } from '../../../../types/infoCenter';

interface MobileCareAdviceProps {
  title: string;
  /** DO's / DON'Ts icon, shown before the heading. */
  icon: string;
  items: readonly CareItem[];
  /** Bold the lead phrase of each bullet (Figma bolds DO's, not DON'Ts). */
  boldLabels?: boolean;
}

/** Grey inset box in the first-aid popup with the DO's or DON'Ts list (Figma do's / dont). */
export function MobileCareAdvice({ title, icon, items, boldLabels = true }: MobileCareAdviceProps) {
  return (
    <section className="rounded-info bg-surface px-3.75 pt-3.5 pb-5 font-heading text-ink shadow-mobile-info-inset">
      <h3 className="flex items-center gap-2.5 text-mobile-info-care-title font-extrabold">
        <img src={icon} alt="" className="size-8.25" />
        {title}
      </h3>
      <ul className="list-disc pl-5.5 text-mobile-info-care font-medium">
        {items.map((item) => (
          <li key={item.label}>
            {boldLabels ? <strong className="font-bold">{item.label}:</strong> : `${item.label}:`} {item.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

interface MobileCareStepsProps {
  steps: readonly CareItem[];
  /** One illustration per step, shown above it. */
  images: readonly string[];
}

/**
 * Step-by-step box in the first-aid popup (Figma stepbystep): each step is a 150px picture,
 * then the numbered step title and its text, centred.
 */
export function MobileCareSteps({ steps, images }: MobileCareStepsProps) {
  return (
    <ol aria-label="Step-by-step care" className="flex flex-col gap-10 rounded-info bg-surface px-5 pt-8 pb-10 font-heading text-mobile-info-care text-ink shadow-mobile-info-inset">
      {steps.map((step, index) => (
        <li key={step.label} className="flex flex-col items-center text-center">
          {images[index] && (
            <img src={images[index]} alt="" className="size-mobile-aid-step-image object-cover shadow-inset" />
          )}
          <p className="mt-4 font-bold">
            {index + 1}. {step.label}
          </p>
          <p className="font-medium">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
