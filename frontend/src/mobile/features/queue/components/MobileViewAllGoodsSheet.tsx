import donationBoxIcon from '../../../../assets/queue/donation-box.png';
import { allSponsorsTotal, sponsorTotal, type Sponsor, type SponsorId } from '../../../../data/queue';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileViewAllGoodsSheetProps {
  onClose: () => void;
  onOpenSponsor: (id: SponsorId) => void;
  sponsors: readonly Sponsor[];
}

/**
 * "Sponsor Donations & Relief Inventory" sheet (Figma View All Goods 1375:7361). Each sponsor's
 * items scroll inside its box, as in Figma. Tapping a sponsor name opens its Donated Relief Items popup.
 */
export function MobileViewAllGoodsSheet({ onClose, onOpenSponsor, sponsors }: MobileViewAllGoodsSheetProps) {
  return (
    <MobileBottomSheet labelledBy="mobile-goods-title" onClose={onClose} className="h-mobile-goods-sheet">
      {(close) => (
        <>
          <header className="mx-5.25 flex shrink-0 items-start gap-2.5 border-b border-panel-grey pt-9.5 pb-3.5">
            <span className="flex h-9 w-9.5 shrink-0 items-center justify-center rounded-[11px] bg-navy">
              <img src={donationBoxIcon} alt="" className="size-5" />
            </span>
            <div className="min-w-0 font-sans">
              <h2 id="mobile-goods-title" className="text-black m-type-card-title">
                Sponsor Donations &amp; Relief Inventory
              </h2>
              <p className="text-mobile-caption leading-[normal] text-donation-muted">
                Complete breakdown of donated relief goods by partner sponsors
              </p>
            </div>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-3.75 overflow-y-auto px-5.5 pt-4.25 pb-4 font-sans">
            {sponsors.map((sponsor) => (
              <section
                key={sponsor.id}
                aria-label={sponsor.name}
                className="relative flex h-42.25 shrink-0 flex-col rounded-2xl border border-sponsor-border bg-sponsor-section px-4.5"
              >
                <div className="mx-px border-b border-sponsor-border pt-2.5 pb-1.5">
                  <button type="button" onClick={() => onOpenSponsor(sponsor.id)} className="cursor-pointer text-left hover:underline">
                    <h3 className="text-black m-type-row-title font-bold">{sponsor.name}</h3>
                  </button>
                  <p className="truncate text-mobile-small leading-[normal] text-donation-muted">{sponsor.description}</p>
                </div>
                <span className="absolute top-3 right-4.25 flex h-5 items-center rounded-2xl bg-primary px-2 text-mobile-badge font-bold text-white">
                  {sponsorTotal(sponsor)} Units Donated
                </span>
                <ul className="mt-3.5 mb-5 flex min-h-0 flex-1 snap-y snap-mandatory flex-col gap-1.25 overflow-y-auto">
                  {sponsor.items.map((item) => (
                    <li
                      key={item.name}
                      className="relative h-19.5 shrink-0 snap-start rounded-[14px] border border-mobile-item-border bg-white px-3.5 pt-3"
                    >
                      <p className="text-xs leading-[normal] text-black">{item.name}</p>
                      <span className="absolute bottom-3.5 left-3.5 inline-flex h-4.25 items-center rounded-md bg-category-tag px-2 text-mobile-tag font-bold tracking-[0.77px] text-category-tag-ink">
                        {item.category}
                      </span>
                      <span className="absolute right-5 bottom-3 flex flex-col items-end text-mobile-tag leading-[normal]">
                        <span className="font-bold tracking-[0.77px] text-black">{item.quantity}</span>
                        <span className="text-donation-unit uppercase">{item.unit}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <footer className="mx-5.75 flex h-16.75 shrink-0 items-center justify-between border-t border-panel-grey pr-0 pl-2.75 font-sans">
            <p className="text-mobile-footnote font-bold text-donation-total">
              Total Sponsor Relief Supplies: {allSponsorsTotal(sponsors).toLocaleString('en-US')} Units
            </p>
            <button
              type="button"
              onClick={close}
              className="m-btn-compact cursor-pointer bg-primary text-white transition hover:bg-navy"
            >
              Close
            </button>
          </footer>
        </>
      )}
    </MobileBottomSheet>
  );
}
