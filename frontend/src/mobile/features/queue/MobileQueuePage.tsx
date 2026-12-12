import { useState } from 'react';
import { FamilyHeadNotice } from '../../../components/FamilyHeadNotice';
import { useSession } from '../../../features/auth/session';
import plusIcon from '../../../assets/queue/plus.svg';
import type { SponsorId } from '../../../data/queue';
import { toQueueStatus, useQueue } from '../../../features/queue/useQueue';
import { useSponsors } from '../../../features/queue/useSponsors';
import { refreshReliefStatus, useReliefStatus } from '../../../lib/reliefBanner';
import { fetchRegistrationStatus, unavailableReason, type SubmitResult } from '../../../services/reliefRequests';
import { MobileDonatedItemsPopup } from './components/MobileDonatedItemsPopup';
import { MobileNameSearchSheet } from './components/MobileNameSearchSheet';
import { MobileNoticePopup } from './components/MobileNoticePopup';
import { MobileNowServingCard } from './components/MobileNowServingCard';
import { MobileQueueHeader } from './components/MobileQueueHeader';
import { MobileQueueList } from './components/MobileQueueList';
import { MobileRequestSheet } from './components/MobileRequestSheet';
import { MobileSponsorsCard } from './components/MobileSponsorsCard';
import { MobileSubmittedPopup } from './components/MobileSubmittedPopup';
import { MobileViewAllGoodsSheet } from './components/MobileViewAllGoodsSheet';

/** Which popup is open. A sponsor's Donated Relief Items popup has its own state below. */
type QueuePopup = 'request' | 'submitted' | 'goods' | null;

/**
 * Relief Goods Distribution on mobile (Figma Android - Relief Goods Distribution 1114:182).
 * Same live data and flow as desktop: the queue and Now Serving show names, the search looks up names,
 * the request sheet saves to the backend, and a closed or full batch shows "please wait".
 */
export function MobileQueuePage() {
  const [popup, setPopup] = useState<QueuePopup>(null);
  const [submitted, setSubmitted] = useState<SubmitResult | null>(null);
  const [sponsorId, setSponsorId] = useState<SponsorId | null>(null);
  const [searchedName, setSearchedName] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState<'closed' | 'full' | null>(null);
  const [checking, setChecking] = useState(false);
  const sponsors = useSponsors();
  const queue = useQueue();
  const reliefStatus = useReliefStatus();
  const session = useSession();

  const closePopup = () => {
    setPopup(null);
    setSponsorId(null);
  };
  /** Opening a sponsor closes View All Goods, as before. */
  const openSponsorPopup = (id: SponsorId) => {
    setPopup(null);
    setSponsorId(id);
  };
  const openSponsor = sponsors.find((sponsor) => sponsor.id === sponsorId);

  /** Request Relief Goods: check the batch first, then open the sheet or the "please wait" popup. */
  const openRequestSheet = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const reason = unavailableReason(await fetchRegistrationStatus());
      if (reason) setUnavailable(reason);
      else setPopup('request');
    } catch {
      // Can't check right now: open the sheet anyway; the server checks again on submit.
      setPopup('request');
    } finally {
      setChecking(false);
      void refreshReliefStatus();
    }
  };

  return (
    session?.user.familyHead === false ? (
      <div className="flex flex-1 flex-col bg-white px-3.5 pt-4 pb-4">
        <FamilyHeadNotice />
      </div>
    ) : (
    <div className="flex flex-1 flex-col bg-white px-3.5 pt-2.5 pb-4">
      <MobileQueueHeader onSearch={setSearchedName} />
      <div className="mt-2.5">
        <MobileNowServingCard status={toQueueStatus(queue.entries)} loading={queue.state === 'loading'} />
      </div>
      <div className="mt-4.75 -mx-1">
        <MobileQueueList entries={queue.entries} state={queue.state} onRetry={queue.reload} />
      </div>
      <button
        type="button"
        onClick={() => void openRequestSheet()}
        aria-busy={checking}
        className="m-btn mt-6.5 mr-0.5 ml-2.5 cursor-pointer bg-success text-white transition hover:bg-success-deep"
      >
        <img src={plusIcon} alt="" className="size-6.75" />
        Request Relief Goods
      </button>
      <div className="mt-6.5 -mx-0.75">
        <MobileSponsorsCard sponsors={sponsors} onViewAll={() => setPopup('goods')} onOpenSponsor={openSponsorPopup} />
      </div>

      {popup === 'request' && (
        <MobileRequestSheet
          onCancel={closePopup}
          onUnavailable={(reason) => {
            setPopup(null);
            setUnavailable(reason);
            void refreshReliefStatus();
          }}
          onSubmit={(result) => {
            setSubmitted(result);
            setPopup('submitted');
            queue.reload(); // show the new request in the list right away
          }}
        />
      )}
      {popup === 'submitted' && submitted && <MobileSubmittedPopup result={submitted} onDone={closePopup} />}
      {popup === 'goods' && <MobileViewAllGoodsSheet sponsors={sponsors} onClose={closePopup} onOpenSponsor={openSponsorPopup} />}
      {openSponsor && <MobileDonatedItemsPopup sponsor={openSponsor} onClose={closePopup} />}
      {unavailable && (
        <MobileNoticePopup reason={unavailable} batchNumber={reliefStatus?.batchNumber} onClose={() => setUnavailable(null)} />
      )}
      {searchedName && <MobileNameSearchSheet name={searchedName} onClose={() => setSearchedName(null)} />}
    </div>
    )
  );
}
