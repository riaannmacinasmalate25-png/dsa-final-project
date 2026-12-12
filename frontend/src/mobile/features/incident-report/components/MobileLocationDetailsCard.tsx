import type { ReactNode } from 'react';
import { MobileStepCard } from './MobileStepCard';
import { MobileStepFooter } from './MobileStepFooter';

interface MobileLocationDetailsCardProps {
  onBack: () => void;
  onContinue: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  children: ReactNode;
}

/** The step card shared by 03.1 to 03.4 ("Location, Details, & Evidence"), same text as desktop. */
export function MobileLocationDetailsCard({
  onBack,
  onContinue,
  continueLabel,
  continueDisabled,
  children,
}: MobileLocationDetailsCardProps) {
  return (
    <MobileStepCard
      stage={3}
      title="Location, Details, & Evidence"
      description="Specify the Purok, nearest landmark, category-matched hazard tags, and optional photo or video evidence."
      compactDescription
      footer={
        <MobileStepFooter
          onBack={onBack}
          onContinue={onContinue}
          continueLabel={continueLabel}
          continueDisabled={continueDisabled}
        />
      }
    >
      {children}
    </MobileStepCard>
  );
}
