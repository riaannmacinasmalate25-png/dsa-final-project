import type { ReactNode } from 'react';
import type { ProgressStage } from '../../../../features/incident-report/types';

interface MobileStepCardProps {
  stage: ProgressStage;
  title: string;
  description: string;
  children: ReactNode;
  /** Usually a <MobileStepFooter />, pinned to the bottom of the card. */
  footer: ReactNode;
  /** Step 03 uses the smaller 13px description from Figma. */
  compactDescription?: boolean;
}

/** White form card: "STEP X OF 3", title, description, divider, fields, divider and footer. */
export function MobileStepCard({ stage, title, description, children, footer, compactDescription = false }: MobileStepCardProps) {
  return (
    <section
      aria-labelledby="mobile-report-step-title"
      className="flex min-h-mobile-report-card flex-col rounded-mobile-report bg-card px-4 pt-3.5 pb-8 shadow-raised"
    >
      <p className="font-heading text-mobile-step-eyebrow font-bold text-primary">STEP {stage} OF 3</p>
      <h1 id="mobile-report-step-title" className="mt-1.5 font-heading text-mobile-step-title font-bold text-navy">
        {title}
      </h1>
      <p className={`text-placeholder ${compactDescription ? 'mt-3 text-mobile-priority' : 'mt-4 text-mobile-field'}`}>{description}</p>
      <hr className="mt-3 border-panel-grey" />
      {children}
      <div className="mt-auto pt-5">
        <hr className="mb-4 border-panel-grey" />
        {footer}
      </div>
    </section>
  );
}
