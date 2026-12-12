import calendarIcon from '../../../../assets/records/calendar.svg';
import hazardIcon from '../../../../assets/records/hazard.svg';
import locationIcon from '../../../../assets/records/location.svg';
import locationWhiteIcon from '../../../../assets/records/location-white.svg';
import { Modal } from '../../../../components/Modal';
import { DISASTER_TYPE_LABELS } from '../../../../data/records';
import type { TyphoonRecord } from '../../../../types/dashboard';
import { CloseIcon } from '../../../components/CloseIcon';
import { MobileImpactBadge } from './MobileImpactBadge';

interface MobileTyphoonDetailPopupProps {
  record: TyphoonRecord;
  onClose: () => void;
}

function Meta({ icon, iconClass, children }: { icon: string; iconClass: string; children: string }) {
  return (
    <span className="flex items-center gap-1">
      <img src={icon} alt="" className={`shrink-0 ${iconClass}`} />
      <span className="font-display text-mobile-ticket-detail font-medium text-ink">{children}</span>
    </span>
  );
}

/** Typhoon details popup: the desktop detail panel's content, with larger text for phones. */
export function MobileTyphoonDetailPopup({ record, onClose }: MobileTyphoonDetailPopupProps) {
  const handleViewAreas = () => {
    const query = encodeURIComponent(record.affectedAreas);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-1000">
      <Modal onClose={onClose} labelledBy="mobile-typhoon-title" contained closeOnBackdrop>
        {(close) => (
          <section className="relative mx-3.5 flex max-h-mobile-record-popup w-[calc(100vw-28px)] flex-col items-center overflow-y-auto rounded-sheet bg-card pt-8 pb-10 shadow-raised">
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="m-btn-icon absolute top-4 right-4 cursor-pointer border border-white/24 bg-ink/9"
            >
              <CloseIcon tone="dark" />
            </button>
            <h2 id="mobile-typhoon-title" className="px-14 text-center text-navy m-type-page-title">
              {record.name}
            </h2>
            <p className="mt-1 text-mobile-ticket-detail font-semibold text-primary">{DISASTER_TYPE_LABELS[record.disasterType]}</p>
            {record.impact && (
              <div className="mt-3">
                <MobileImpactBadge impact={record.impact} size="lg" />
              </div>
            )}
            <div className="mt-4 flex w-full flex-wrap justify-center gap-x-4 gap-y-1 px-4">
              <Meta icon={calendarIcon} iconClass="h-5 w-5.5">
                {record.date}
              </Meta>
              <Meta icon={locationIcon} iconClass="size-5">
                {record.affectedAreas}
              </Meta>
              {record.hazards && (
                <Meta icon={hazardIcon} iconClass="size-5">
                  {record.hazards}
                </Meta>
              )}
            </div>
            <hr className="mt-3 w-full border-divider" />
            <img
              src={record.image}
              alt={`Satellite image of ${record.name}`}
              className="mt-10 size-mobile-record-hero shrink-0 rounded-feature object-cover"
            />
            {record.description && (
              <p className="mt-8 px-8 text-center text-mobile-record-body text-navy">{record.description}</p>
            )}
            <a href={record.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 text-mobile-ticket-detail font-semibold text-primary underline">
              {record.sourceLabel}
            </a>
            <button
              type="button"
              onClick={handleViewAreas}
              className="m-btn mt-10 shrink-0 cursor-pointer bg-primary text-white shadow-raised hover:brightness-110"
            >
              <img src={locationWhiteIcon} alt="" className="h-6 w-6.25" />
              View affected areas
            </button>
          </section>
        )}
      </Modal>
    </div>
  );
}
