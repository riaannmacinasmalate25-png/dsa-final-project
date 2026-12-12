import bundleIcon from '../../../../assets/admin/inventory/tab-bundles.svg';
import calendarIcon from '../../../../assets/admin/queue/calendar-config.svg';
import dateIcon from '../../../../assets/admin/queue/calendar-filled.svg';
import locationIcon from '../../../../assets/admin/queue/location.svg';
import peopleHigh from '../../../../assets/admin/queue/people-high.svg';
import peopleLow from '../../../../assets/admin/queue/people-low.svg';
import peopleMid from '../../../../assets/admin/queue/people-mid.svg';
import peopleIcon from '../../../../assets/admin/queue/people.svg';
import pencilIcon from '../../../../assets/admin/queue/pencil.svg';
import starHigh from '../../../../assets/admin/queue/star-high.svg';
import starLow from '../../../../assets/admin/queue/star-low.svg';
import starMid from '../../../../assets/admin/queue/star-mid.svg';
import { useState } from 'react';
import type { QueuePriority } from '../../../../data/admin/queue';
import { DistributionConfigModal } from '../../../../features/admin/queue/components/DistributionConfigModal';
import {
  NOT_SET,
  batchLabel,
  queueLabel,
  shortDate,
  timeLabel,
  toQueuePriority,
  type DistributionDto,
  type ServingSlotDto,
} from '../../../../services/adminQueue';
import { PRIORITY_TAG } from './priorityTag';

function ConfigRow({ icon, iconClass, label, value, warn = false }: { icon: string; iconClass: string; label: string; value: string; warn?: boolean }) {
  return (
    <p className={`flex items-center gap-1.5 text-inv-sm ${warn ? 'text-aq-high-title' : 'text-black'}`}>
      <span className="flex w-5 shrink-0 justify-center">
        <img src={icon} alt="" className={iconClass} />
      </span>
      {label}: <strong className="font-bold">{value}</strong>
    </p>
  );
}

/**
 * "Distribution Configuration" card (Figma 1789:16471): the current batch's date and time, site and capacity.
 * The pencil opens the same Edit form as desktop.
 */
export function MobileDistributionConfigCard({ distribution, onSaved }: { distribution: DistributionDto | null; onSaved: () => void }) {
  const [editing, setEditing] = useState(false);
  const registered = distribution?.registered ?? 0;
  const date = distribution ? shortDate(distribution.date) : 'Loading…';
  const time = distribution?.time ? timeLabel(distribution.time) : null;
  const location = distribution?.location?.trim() || NOT_SET;
  const capacity =
    distribution?.capacity != null
      ? `${registered.toLocaleString('en-US')} / ${distribution.capacity.toLocaleString('en-US')} Families`
      : NOT_SET;
  const bundle = !distribution
    ? 'Loading…'
    : distribution.bundleName
      ? `${distribution.bundleName} · ${(distribution.bundleReady ?? 0).toLocaleString('en-US')} ready`
      : 'Not chosen. Tap the pencil.';
  const bundleWarn = !!distribution && (!distribution.bundleName || (distribution.bundleReady ?? 0) === 0);
  const handleEdit = () => {
    if (distribution) setEditing(true);
  };

  return (
    <section className="rounded-[19px] border border-aq-config-border bg-aq-config px-4.5 pt-3.5 pb-4">
      <div className="flex items-center gap-1.5 border-b border-aq-rule pb-2.5">
        <img src={calendarIcon} alt="" className="size-6.25" />
        <h2 className="flex-1 text-black m-type-card-title">Distribution Configuration</h2>
        {distribution && (
          <span
            className={`rounded-full px-2 py-0.5 whitespace-nowrap ${ distribution.active ? (distribution.full ? 'bg-aq-mid text-aq-mid-ink' : 'bg-aq-claimed text-aq-claimed-ink') : 'bg-aq-unclaimed text-black' } m-type-pill`}
          >
            {batchLabel(distribution.batchNumber ?? 1)} · {distribution.active ? (distribution.full ? 'Full' : 'Open') : 'Closed'}
          </span>
        )}
        <button type="button" onClick={handleEdit} aria-label="Edit distribution configuration" className="m-btn-icon cursor-pointer hover:bg-black/5">
          <img src={pencilIcon} alt="" className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-2 pl-2.5">
        <ConfigRow icon={dateIcon} iconClass="size-4" label="Distribution Date" value={time ? `${date} · ${time}` : date} />
        <ConfigRow icon={locationIcon} iconClass="size-4.75" label="Location" value={location} />
        <ConfigRow icon={peopleIcon} iconClass="size-5" label="Capacity" value={capacity} />
        <ConfigRow icon={bundleIcon} iconClass="size-4" label="Bundle" value={bundle} warn={bundleWarn} />
      </div>
      {editing && distribution && (
        <DistributionConfigModal mobile distribution={distribution} onSaved={onSaved} onClose={() => setEditing(false)} />
      )}
    </section>
  );
}

function Slot({ label, slot }: { label: string; slot: ServingSlotDto | null }) {
  if (!slot) {
    return (
      <div className="flex h-27 min-w-0 flex-1 flex-col items-center justify-center rounded-[7px] border border-[#d6d6d6] bg-white">
        <span className="text-inv-sm text-aq-overview-label">{label}</span>
        <span className="mt-0.5 text-inv-name font-bold text-black/30">—</span>
        <span className="mt-0.5 font-display text-sm text-black/50">No one waiting</span>
      </div>
    );
  }
  const tag = PRIORITY_TAG[toQueuePriority(slot.priorityLevel)];
  return (
    <div className="flex h-27 min-w-0 flex-1 flex-col items-center justify-center rounded-[7px] border border-[#d6d6d6] bg-white">
      <span className="text-inv-sm text-aq-overview-label">{label}</span>
      <span className="mt-0.5 text-inv-name font-bold text-black">{queueLabel(slot.queueNumber)}</span>
      <span className="mt-0.5 font-display text-sm text-black">{slot.referenceNumber}</span>
      <span className={`mt-1.5 flex h-5.75 w-24.5 items-center justify-center rounded-[11px] border border-aq-high-border font-display text-inv-sm font-bold ${tag.className}`}>
        {tag.label}
      </span>
    </div>
  );
}

/** "Queue Overview" card (Figma 1789:16498): who is being served now and who is next. */
export function MobileQueueOverviewCard({ serving, next }: { serving: ServingSlotDto | null; next: ServingSlotDto | null }) {
  return (
    <section className="rounded-[15px] border border-aq-overview-border bg-aq-overview px-3.25 pt-2.25 pb-3.5">
      <div className="flex items-center gap-2 pl-1.75">
        <img src={peopleIcon} alt="" className="size-7.5" />
        <h2 className="text-black m-type-card-title">Queue Overview</h2>
      </div>
      <div className="mt-0.5 flex gap-2.5">
        <Slot label="Currently Serving" slot={serving} />
        <Slot label="Next in Line" slot={next} />
      </div>
    </section>
  );
}

const STAT: Record<QueuePriority, { title: string; bg: string; ink: string; star: string; people: string }> = {
  high: { title: 'High Priority', bg: 'bg-aq-high', ink: 'text-aq-high-title', star: starHigh, people: peopleHigh },
  mid: { title: 'Mid Priority', bg: 'bg-aq-mid', ink: 'text-aq-mid-title', star: starMid, people: peopleMid },
  low: { title: 'Low Priority', bg: 'bg-aq-low-card', ink: 'text-aq-low-title', star: starLow, people: peopleLow },
};

/** One of the three coloured totals (Figma 1789:16519 / 16528 / 16536). */
export function MobilePriorityStatCard({ priority, total }: { priority: QueuePriority; total: number }) {
  const card = STAT[priority];
  return (
    <section className={`flex h-19 items-center rounded-[19px] pr-6.5 pl-3.75 ${card.bg}`}>
      <img src={card.star} alt="" className="shrink-0" />
      <div className="ml-4 flex-1">
        <h2 className={`${card.ink} m-type-card-title`}>{card.title}</h2>
        <p className="text-base text-black">
          <strong className="text-inv-heading font-bold">{total.toLocaleString('en-US')}</strong> Total Requests
        </p>
      </div>
      <img src={card.people} alt="" className="size-12.25" />
    </section>
  );
}
