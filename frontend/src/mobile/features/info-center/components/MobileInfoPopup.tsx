import type { ReactNode } from 'react';
import { CloseButton } from '../../../../components/CloseButton';
import { Modal } from '../../../../components/Modal';

interface MobileInfoPopupProps {
  title: string;
  onClose: () => void;
  /** Body under the title bar. A function gets a close() that plays the closing animation. */
  children: ReactNode;
}

const TITLE_ID = 'mobile-info-popup-title';

/**
 * White 340 × 675 Information Center popup with a title bar and the desktop close X
 * (Figma 2554:10478 first aid and 2554:10520 facts frames).
 */
export function MobileInfoPopup({ title, onClose, children }: MobileInfoPopupProps) {
  return (
    <div className="fixed inset-0 z-1000 bg-linear-to-b from-mobile-scrim-from to-mobile-scrim-to">
      <Modal onClose={onClose} labelledBy={TITLE_ID} blurBackdrop={false} contained closeOnBackdrop>
        {(close) => (
          <article className="flex h-mobile-aid-popup-h w-mobile-aid-popup-w flex-col overflow-hidden rounded-info bg-white shadow-raised">
            <header className="flex h-11.75 shrink-0 items-center justify-between border-b border-ink pr-4.5 pl-5.75">
              <h2 id={TITLE_ID} className="font-body text-mobile-info-header font-extrabold tracking-mobile-info text-ink uppercase">
                {title}
              </h2>
              <CloseButton label={`Close ${title}`} onClick={close} />
            </header>
            {children}
          </article>
        )}
      </Modal>
    </div>
  );
}
