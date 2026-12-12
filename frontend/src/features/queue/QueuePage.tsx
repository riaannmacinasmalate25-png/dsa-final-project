import { useState } from 'react';
import { FamilyHeadNotice } from '../../components/FamilyHeadNotice';
import { useSession } from '../auth/session';
import searchIcon from '../../assets/queue/public/search.svg';
import { PageHeader } from '../../components/PageHeader';
import type { SponsorId } from '../../data/queue';
import { DonatedItemsModal } from './components/donations/DonatedItemsModal';
import { ViewAllGoodsModal } from './components/donations/ViewAllGoodsModal';
import { PublicNowServingCard } from './components/public/PublicNowServingCard';
import { PublicQueueList } from './components/public/PublicQueueList';
import { SponsorsCard } from './components/SponsorsCard';
import { useQueue } from './useQueue';
import { useSponsors } from './useSponsors';

/** Which popup is open over the Queue. A sponsor's Donated Relief Items popup has its own state below. */
type QueuePopup = 'goods' | null;

/**
 * Public Relief Goods Distribution (/queue), Figma 2117:10924.
 * Left: households in line by reference number and priority; a row opens to show schedule, site and queue number.
 * Right: Now Serving / Up Next and the sponsors carousel. The header search filters the list by reference number.
 */
export function QueuePage() {
  const [popup, setPopup] = useState<QueuePopup>(null);
  const [sponsorId, setSponsorId] = useState<SponsorId | null>(null);
  const [query, setQuery] = useState('');
  const sponsors = useSponsors();
  const queue = useQueue();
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

  if (session?.user.familyHead === false) {
    return (
      <div className="flex min-h-full flex-col bg-surface">
        <PageHeader title="RELIEF GOODS DISTRIBUTION" subtitle="Prioritization and Scheduling" />
        <div className="page-canvas">
          <FamilyHeadNotice />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col bg-surface">
      <PageHeader
        title="RELIEF GOODS DISTRIBUTION"
        subtitle="Prioritization and Scheduling"
        aside={
          // Figma 1219:11078: the placeholder clears on focus, leaving only the caret (1219:11058).
          <label className="flex h-control w-queue-search max-w-full items-center gap-3 rounded-full border border-page-rule bg-pq-search px-5 focus-within:border-primary">
            <img src={searchIcon} alt="" width={18} height={18} />
            <span className="sr-only">Search for reference number</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for Reference No."
              className="min-w-0 flex-1 bg-transparent text-input text-black outline-none placeholder:text-input-placeholder focus:placeholder:text-transparent"
            />
          </label>
        }
      />

      <div className="flex gap-section page-canvas">
        <PublicQueueList entries={queue.entries} state={queue.state} onRetry={queue.reload} query={query} />
        <div className="flex w-queue-serving shrink-0 flex-col gap-card-gap">
          <PublicNowServingCard serving={queue.entries[0]} next={queue.entries[1]} loading={queue.state === 'loading'} />
          <SponsorsCard sponsors={sponsors} onViewAll={() => setPopup('goods')} onOpenSponsor={openSponsorPopup} />
        </div>
      </div>

      {popup === 'goods' && <ViewAllGoodsModal sponsors={sponsors} onClose={closePopup} onOpenSponsor={openSponsorPopup} />}
      {openSponsor && <DonatedItemsModal sponsor={openSponsor} onClose={closePopup} />}
    </div>
  );
}
