import { Modal } from '../../../../components/Modal';
import type { UploadedDocument } from '../../../../data/admin/queue';
import { DocumentCard } from '../../../../features/admin/queue/components/DocumentCard';

/** "View All Documents (Full Size)" popup (Figma 1925:22378): every uploaded ID, larger, over the Household Details sheet. */
export function MobileDocumentsPopup({ documents, onClose }: { documents: readonly UploadedDocument[]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-1001 bg-black/40">
      <Modal onClose={onClose} labelledBy="mobile-documents-title" blurBackdrop={false} contained closeOnBackdrop>
        {(close) => (
          <section className="flex max-h-[calc(100dvh-48px)] w-83.5 flex-col items-center overflow-y-auto rounded-[20px] bg-white pt-9 pb-5 shadow-raised">
            <h2 id="mobile-documents-title" className="sr-only">
              Uploaded documents
            </h2>
            <div className="flex flex-col gap-4.5">
              {documents.map((document) => (
                <DocumentCard key={document.name} document={document} size="large" />
              ))}
            </div>
            <div className="mt-5 flex w-full justify-end pr-5">
              <button
                type="button"
                onClick={close}
                className="m-btn cursor-pointer border border-aq-close-border bg-aq-close text-aq-close-ink transition hover:bg-aq-menu-hover"
              >
                Close
              </button>
            </div>
          </section>
        )}
      </Modal>
    </div>
  );
}
