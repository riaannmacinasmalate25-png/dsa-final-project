import { Button } from '../../../../components/Button';

interface MobileStepFooterProps {
  /** Omit on the first step, which has no Back button. */
  onBack?: () => void;
  onContinue: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
}

const SIZE =
  'm-btn min-w-28 rounded-(--m-btn-radius)! border border-navy/40 shadow-raised';

/** Back + Continue row at the bottom of each step card. */
export function MobileStepFooter({
  onBack,
  onContinue,
  continueLabel = 'Continue',
  continueDisabled = false,
}: MobileStepFooterProps) {
  return (
    <div className="flex items-center px-0.5">
      {onBack && (
        <Button variant="outline" size="bare" className={`${SIZE} text-black!`} onClick={onBack}>
          Back
        </Button>
      )}
      <Button
        size="bare"
        disabled={continueDisabled}
        className={`ml-auto ${SIZE} ${continueDisabled ? 'cursor-not-allowed opacity-60' : ''}`}
        onClick={onContinue}
      >
        {continueLabel}
      </Button>
    </div>
  );
}
