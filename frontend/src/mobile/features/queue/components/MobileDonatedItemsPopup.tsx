import { Modal } from '../../../../components/Modal';
import { sponsorTotal, type Sponsor } from '../../../../data/queue';
import { mobileSponsorLogo } from '../../../data/queue';

interface MobileDonatedItemsPopupProps {
  sponsor: Sponsor;
  onClose: () => void;
}

/** "DONATED RELIEF ITEMS" popup for one sponsor (Figma 1340:7227 Red Cross, 1340:7347 DSWD, 1340:7382 SM Foundation). */
export function MobileDonatedItemsPopup({ sponsor, onClose }: MobileDonatedItemsPopupProps) {
  return (
    <div className="fixed inset-0 z-1000 bg-linear-to-b from-mobile-scrim-from to-mobile-scrim-to">
      <Modal onClose={onClose} labelledBy="mobile-donated-title" blurBackdrop={false} contained closeOnBackdrop>
        {(close) => (
          <div className="flex w-mobile-donated-w flex-col items-center rounded-[30px] bg-white pb-7.75 font-display shadow-raised">
            <div className="flex h-32.5 shrink-0 justify-center">
              <img src={sponsor.logo} alt={sponsor.logoAlt} className={`object-contain ${mobileSponsorLogo(sponsor.id).popup}`} />
            </div>
            <section className="w-88 overflow-hidden rounded-[26px] border border-donated-border bg-donated-panel pb-6.5">
              <div className="flex h-19.5 items-center justify-between border-b border-donated-border pr-4.25 pl-5.25">
                <h2 id="mobile-donated-title" className="text-black m-type-card-title">
                  DONATED RELIEF ITEMS
                </h2>
                <span className="flex h-6.5 w-27.5 items-center justify-center rounded-full border border-donated-badge-border bg-white text-mobile-small font-bold text-donated-badge-ink">
                  {sponsorTotal(sponsor)} total units
                </span>
              </div>
              <ul className="flex flex-col gap-3.25 px-3.5 pt-3.75">
                {sponsor.items.map((item) => (
                  <li key={item.name} className="flex h-17.5 items-center rounded-xl border border-primary bg-white pr-2.5 pl-5">
                    <span aria-hidden className="h-2.5 w-2 shrink-0 rounded-full bg-primary" />
                    <span className="ml-2.5 min-w-0 flex-1 text-xs leading-tight text-black">{item.name}</span>
                    <span className="ml-1 flex h-5.75 shrink-0 items-center rounded-full border border-donated-chip-border bg-donated-panel px-1.75 text-mobile-caption font-bold text-donated-chip-ink">
                      {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            <button
              type="button"
              onClick={close}
              className="m-btn mt-5 mr-3.75 cursor-pointer self-end bg-primary text-white transition hover:bg-navy"
            >
              Close
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
