import { useState } from 'react';
import schoolBagIcon from '../../../../assets/info-center/school-bag.svg';
import { Checkbox } from '../../../../components/Checkbox';
import { goBagReadiness } from '../../../../data/informationCenter';
import { MOBILE_GO_BAG_COLUMNS } from '../../../data/infoCenter';

const TOTAL_ITEMS = MOBILE_GO_BAG_COLUMNS.flat().length;
const MOBILE_RING_CENTER = 54.5;
const MOBILE_RING_RADIUS = 46.25;
const MOBILE_RING_STROKE = 16.5;

/** Emergency Go-Bag checklist (Figma gobag/mobile 2554:10928). Checkboxes are local state only, like desktop; the ring shows how many are ticked. */
export function MobileGoBagCard() {
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const progress = TOTAL_ITEMS === 0 ? 0 : (checked.size / TOTAL_ITEMS) * 100;

  const toggle = (id: string, isChecked: boolean) =>
    setChecked((current) => {
      const nextChecked = new Set(current);
      if (isChecked) nextChecked.add(id);
      else nextChecked.delete(id);
      return nextChecked;
    });

  return (
    <section aria-labelledby="mobile-go-bag-title" className="shrink-0 overflow-hidden rounded-info bg-white shadow-raised">
      <header className="flex h-10.25 items-center gap-2.5 bg-navy pl-3.25">
        <img src={schoolBagIcon} alt="" className="size-5.5" />
        <h2 id="mobile-go-bag-title" className="text-white font-body text-mobile-info-header font-extrabold tracking-mobile-info uppercase">
          Emergency Go-Bag Checklist
        </h2>
      </header>
      <div
        className="relative mx-auto mt-2.75 flex size-mobile-gobag-ring items-center justify-center rounded-full bg-panel-grey shadow-inset"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Emergency Go-Bag readiness"
      >
        <svg
          viewBox="0 0 109 109"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full -rotate-90"
        >
          <circle
            cx={MOBILE_RING_CENTER}
            cy={MOBILE_RING_CENTER}
            r={MOBILE_RING_RADIUS}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth={MOBILE_RING_STROKE}
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - progress}
            className="transition-[stroke-dashoffset,opacity] duration-300 ease-out"
            style={{ opacity: progress > 0 ? 1 : 0 }}
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 rounded-full shadow-inset" aria-hidden="true" />
        <div className="relative flex size-mobile-gobag-ring-inner flex-col items-center justify-center rounded-full bg-white text-black">
          <span className="font-body text-2xl leading-4.5 font-extrabold tabular-nums">{goBagReadiness(checked.size, TOTAL_ITEMS)}</span>
          <span className="mt-1.5 font-body text-xs leading-4.5 font-medium">Ready</span>
        </div>
      </div>
      <div className="mt-1 grid grid-cols-2 pr-2 pb-2.5 pl-7.5">
        {MOBILE_GO_BAG_COLUMNS.map((column) => (
          <ul key={column[0].id} className="flex flex-col">
            {column.map((item) => (
              <li key={item.id} className="flex h-6.5 items-center">
                <Checkbox
                  id={`mobile-go-bag-${item.id}`}
                  size="sm"
                  checked={checked.has(item.id)}
                  onChange={(isChecked) => toggle(item.id, isChecked)}
                >
                  {item.label}
                </Checkbox>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
