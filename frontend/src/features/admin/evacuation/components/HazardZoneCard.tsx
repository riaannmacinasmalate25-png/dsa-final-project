import { useState } from 'react';
import { freeText } from '../../../../lib/fieldRules';
import { HAZARD_RISK_META, HAZARD_TYPE_META } from '../../../../data/barangayMap';
import { deleteHazardZone, toggleHazardZoneActive, updateHazardZone } from '../../../../lib/hazardZones';
import type { HazardLandZone } from '../../../../types/dashboard';

interface HazardZoneCardProps {
  zone: HazardLandZone;
  onFocus: () => void;
}

/** Admin card for inspecting, editing, toggling, or deleting a disaster hazard land zone. */
export function HazardZoneCard({ zone, onFocus }: HazardZoneCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftDescription, setDraftDescription] = useState(zone.description);

  const typeMeta = HAZARD_TYPE_META[zone.hazardType];
  const riskMeta = HAZARD_RISK_META[zone.riskLevel];

  const saveDescription = () => {
    updateHazardZone(zone.id, { description: draftDescription });
    setEditing(false);
  };

  return (
    <article
      className={`flex flex-col gap-2 rounded-xl border p-3 transition-colors ${
        zone.active ? 'border-black/10 bg-surface/60' : 'border-black/6 bg-surface/25 opacity-70'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={onFocus} className="min-w-0 flex-1 cursor-pointer text-left">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${typeMeta.badgeClass}`}>
              {typeMeta.label}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${riskMeta.pillClass}`}>
              {riskMeta.label}
            </span>
          </div>
          <h3 className="mt-1 text-sm leading-snug font-bold text-ink">{zone.name}</h3>
        </button>

        <button
          type="button"
          onClick={() => deleteHazardZone(zone.id)}
          aria-label={`Delete ${zone.name}`}
          className="shrink-0 cursor-pointer rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-danger hover:bg-danger/10"
        >
          Delete
        </button>
      </div>

      {editing ? (
        <div className="flex flex-col gap-1.5">
          <textarea
            rows={2}
            value={draftDescription}
            onChange={(e) => setDraftDescription(freeText().format(e.target.value).slice(0, 500))}
            className="w-full rounded-lg border border-black/15 bg-white p-2 text-xs text-ink focus:border-primary focus:outline-none"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDraftDescription(zone.description);
                setEditing(false);
              }}
              className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveDescription}
              className="cursor-pointer rounded-md bg-primary px-2.5 py-1 text-[11px] font-bold text-white"
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs leading-relaxed text-ink-soft">{zone.description}</p>
          <button
            type="button"
            onClick={() => {
              setDraftDescription(zone.description);
              setEditing(true);
            }}
            className="shrink-0 cursor-pointer text-[11px] font-semibold text-primary hover:underline"
          >
            Edit
          </button>
        </div>
      )}

      <button
        type="button"
        role="switch"
        aria-checked={zone.active}
        onClick={() => toggleHazardZoneActive(zone.id)}
        className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
          zone.active ? 'bg-navy text-white hover:brightness-110' : 'bg-surface text-ink-soft hover:bg-black/10'
        }`}
      >
        <span>{zone.active ? 'Visible on Barangay Map' : 'Hidden from Map'}</span>
        <span
          aria-hidden
          className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
            zone.active ? 'justify-end bg-white/30' : 'justify-start bg-black/20'
          }`}
        >
          <span className="size-3 rounded-full bg-white" />
        </span>
      </button>
    </article>
  );
}
