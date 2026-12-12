import checkIcon from '../../../../assets/incident-report/check-circle.svg';
import copyIcon from '../../../../assets/incident-report/copy.svg';
import { Modal } from '../../../../components/Modal';
import type { SubmitResult } from '../../../../services/reliefRequests';
import { useCopyFeedback } from '../../../../lib/useCopyFeedback';

interface MobileSubmittedPopupProps {
  /** What the backend saved: reference number, queue number and priority. */
  result: SubmitResult;
  onDone: () => void;
}

const PRIORITY_BANNER: Record<string, { label: string; className: string }> = {
  HIGH: { label: 'High Priority', className: 'border-priority-high-border bg-priority-high' },
  MEDIUM: { label: 'Medium Priority', className: 'border-warning bg-warning/35' },
  LOW: { label: 'Regular Priority', className: 'border-panel-grey bg-card' },
};

function NumberBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex h-21.25 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-panel-grey bg-card/72">
      <span className="text-mobile-caption text-navy">{label}</span>
      <span className="text-base text-primary">{value}</span>
    </div>
  );
}

/** "Request Submitted!" popup (Figma 1110:5305) with the Done hover state (1110:6076). Same icons as desktop. Copy Reference turns green and says copied after each press. */
export function MobileSubmittedPopup({ result, onDone }: MobileSubmittedPopupProps) {
  const { copied, copy } = useCopyFeedback(result.referenceNumber);
  const banner = PRIORITY_BANNER[result.priorityLevel?.toUpperCase()] ?? PRIORITY_BANNER.LOW;

  return (
    <div className="fixed inset-0 z-1000 bg-linear-to-b from-mobile-scrim-from to-mobile-scrim-to">
      <Modal onClose={onDone} labelledBy="mobile-submitted-title" blurBackdrop={false} contained>
        {(close) => (
          <div className="flex w-mobile-submitted-w flex-col items-center rounded-[22px] bg-white px-4.75 pt-6.5 pb-5 font-display shadow-raised">
            <img src={checkIcon} alt="" className="size-14" />
            <h2 id="mobile-submitted-title" className="mt-4 text-black m-type-page-title">
              Request Submitted!
            </h2>
            <p className="mt-2.5 w-56 text-center text-xs leading-tight text-popup-muted">
              Please save your queueing and reference numbers below.
            </p>
            <p className={`mt-4.5 flex h-7.5 w-66 items-center justify-center rounded-lg border text-xs font-bold text-navy ${banner.className}`}>
              {banner.label}
            </p>
            <div className="mt-5.5 grid w-full grid-cols-2 gap-x-3.25 gap-y-7.5">
              <NumberBox label="QUEUEING NUMBER" value={result.queueNumber == null ? '—' : String(result.queueNumber)} />
              <NumberBox label="REFERENCE NUMBER" value={result.referenceNumber} />
              <p className="col-span-2 -mt-4 text-center text-mobile-caption leading-snug text-popup-muted">
                Your number is your current place in line and may move back if a higher-priority household joins. Search
                your name on this page to check it. Keep your reference number for the barangay staff.
              </p>
              <button
                type="button"
                onClick={copy}
                aria-live="polite"
                className={`m-btn cursor-pointer transition ${ copied ? 'bg-success/15 text-success-deep' : 'bg-panel-grey/72 text-navy hover:bg-panel-grey' }`}
              >
                <img src={copied ? checkIcon : copyIcon} alt="" className="size-3.5" />
                {copied ? 'Reference Copied!' : 'Copy Reference'}
              </button>
              <button
                type="button"
                onClick={close}
                className="m-btn cursor-pointer bg-primary text-white transition hover:bg-navy"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
