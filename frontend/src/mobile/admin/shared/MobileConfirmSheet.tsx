import { useId, useState } from 'react';
import { MobileBottomSheet } from '../../features/queue/components/MobileBottomSheet';

interface MobileConfirmSheetProps {
  title: string;
  /** What will happen, e.g. "Dispatch 24 items to Barangay 1?" */
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** danger turns the confirm button red (reject, cancel dispatch). */
  tone?: 'default' | 'danger';
  /** Runs when confirmed. The sheet closes when it finishes; if it throws, the sheet stays open with the error. */
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

/** Bottom-sheet confirmation for dispatch approvals and status updates: title, one line of detail, Cancel and Confirm. */
export function MobileConfirmSheet({
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  onConfirm,
  onClose,
}: MobileConfirmSheetProps) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async (close: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setBusy(false);
    }
  };

  return (
    <MobileBottomSheet labelledBy={titleId} onClose={onClose}>
      {(close) => (
        <div className="m-page-x flex flex-col pt-10 pb-6">
          <h2 id={titleId} className="text-ink m-type-card-title">
            {title}
          </h2>
          {description && <p className="mt-2 text-muted m-type-body">{description}</p>}
          {error && (
            <p role="alert" className="mt-3 text-ticket-rejected-ink m-type-label">
              {error}
            </p>
          )}
          <div className="m-btn-pair mt-6">
            <button type="button" disabled={busy} onClick={close} className="m-btn cursor-pointer border border-ink bg-white text-ink disabled:opacity-50">
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void confirm(close)}
              className={`m-btn cursor-pointer text-white transition hover:brightness-125 disabled:cursor-wait disabled:opacity-70 ${
                tone === 'danger' ? 'bg-ticket-rejected-ink' : 'bg-navy'
              }`}
            >
              {busy ? 'Working…' : confirmLabel}
            </button>
          </div>
        </div>
      )}
    </MobileBottomSheet>
  );
}
