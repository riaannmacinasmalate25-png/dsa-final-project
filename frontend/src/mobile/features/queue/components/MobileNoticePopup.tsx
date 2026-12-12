import { Modal } from '../../../../components/Modal';

interface MobileNoticePopupProps {
  /** closed: the admin closed registration. full: the batch reached its capacity. */
  reason: 'closed' | 'full';
  batchNumber?: number;
  onClose: () => void;
}

/** Shown instead of the request sheet when registration is closed or the batch is full (same as desktop). */
export function MobileNoticePopup({ reason, batchNumber, onClose }: MobileNoticePopupProps) {
  const batch = batchNumber != null ? `Batch ${String(batchNumber).padStart(2, '0')}` : 'This batch';
  const title = reason === 'full' ? `${batch} is full` : 'Registration is closed';
  const body =
    reason === 'full'
      ? 'All relief goods for this batch have been reserved. Please wait for the next release / batch.'
      : 'Relief goods registration is not open right now. Please wait for the next release / batch.';

  return (
    <div className="fixed inset-0 z-1000 bg-linear-to-b from-mobile-scrim-from to-mobile-scrim-to">
      <Modal onClose={onClose} labelledBy="mobile-notice-title" blurBackdrop={false} contained closeOnBackdrop>
        {(close) => (
          <div className="flex w-mobile-submitted-w flex-col items-center rounded-[22px] bg-white px-5 pt-6.5 pb-5 text-center font-display shadow-raised">
            <span aria-hidden className="flex size-14 items-center justify-center rounded-full bg-warning/30 text-3xl font-bold text-navy">
              !
            </span>
            <h2 id="mobile-notice-title" className="mt-4 text-black m-type-page-title">
              {title}
            </h2>
            <p className="mt-2.5 text-xs leading-snug text-popup-muted">{body}</p>
            <button
              type="button"
              onClick={close}
              className="m-btn mt-5 w-full cursor-pointer bg-primary text-white transition hover:bg-navy"
            >
              OK
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
