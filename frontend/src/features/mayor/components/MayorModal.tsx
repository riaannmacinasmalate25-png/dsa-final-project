import { useId, type ReactNode } from 'react';
import { Modal } from '../../../components/Modal';

interface MayorModalProps {
  title: string;
  subtitle: ReactNode;
  /** Panel width: 960 for the purok details (Kath, 11 Dec); from the Figma frame: 560 for forms and details, 460 for confirmations, 440 for Recall. */
  width: 'xl' | 'wide' | 'narrow' | 'confirm';
  onClose: () => void;
  /** Footer buttons, right-aligned. */
  footer: ReactNode;
  children?: ReactNode;
}

const WIDTH = { xl: 'w-240 max-w-[calc(100vw-48px)]', wide: 'w-140', narrow: 'w-115', confirm: 'w-110' } as const;

/**
 * Pop-up frame shared by the eight Mayor Dashboard pop-ups (Figma 297:3582): 24px padding,
 * 20px gaps, 16px corners, the Modal Header (297:3153) with its round ✕, and a right-aligned footer.
 */
export function MayorModal({ title, subtitle, width, onClose, footer, children }: MayorModalProps) {
  const titleId = useId();
  return (
    <Modal onClose={onClose} labelledBy={titleId} tinted contained closeOnBackdrop>
      {(close) => (
        <div className={`my-6 flex flex-col gap-5 rounded-[16px] bg-white p-6 shadow-mayor-modal ${WIDTH[width]}`}>
          <header className="flex items-start gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 id={titleId} className="font-heading text-[22px] leading-tight font-bold text-navy">
                {title}
              </h2>
              <p className="font-heading text-subtitle font-medium text-muted">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-mayor-close font-heading text-body font-bold text-navy hover:brightness-95"
            >
              ✕
            </button>
          </header>
          {children}
          <footer className="flex justify-end gap-3">{footer}</footer>
        </div>
      )}
    </Modal>
  );
}
