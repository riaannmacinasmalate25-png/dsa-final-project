import homeIcon from '../../../../assets/evacuation/home.svg';
import {
  deleteEvacuationCenter,
  toggleEvacuationCenterFull,
  updateEvacuationCenter,
  type ManagedCenter,
} from '../../../../lib/evacuationCenters';
import { CapacityMeter, EvacuationStatusBadge } from '../../../evacuation/components/EvacuationStatusBadge';

interface AdminEvacuationCenterCardProps {
  center: ManagedCenter;
  selected: boolean;
  onSelect: () => void;
  isEditingPerimeter?: boolean;
  draftPerimeterCount?: number;
  onStartEditPerimeter?: () => void;
  onUndoPerimeterPoint?: () => void;
  onClearPerimeter?: () => void;
  onResetPerimeter?: () => void;
  onSavePerimeter?: () => void;
  onCancelPerimeter?: () => void;
}

/** Admin-only evacuation center card with Full toggle, evacuee/capacity controls, and perimeter editor. */
export function AdminEvacuationCenterCard({
  center,
  selected,
  onSelect,
  isEditingPerimeter = false,
  draftPerimeterCount = 0,
  onStartEditPerimeter,
  onUndoPerimeterPoint,
  onClearPerimeter,
  onResetPerimeter,
  onSavePerimeter,
  onCancelPerimeter,
}: AdminEvacuationCenterCardProps) {
  return (
    <article
      className={`flex flex-col gap-2.5 rounded-xl border p-3 transition-colors ${
        isEditingPerimeter
          ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
          : selected
            ? 'border-primary/45 bg-primary/10'
            : center.isFull
              ? 'border-danger/30 bg-danger/5'
              : 'border-black/8 bg-surface/60'
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
        >
          <img src={homeIcon} alt="" className="mt-0.5 size-7 shrink-0" />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-start justify-between gap-2">
              <span className="font-heading text-body leading-snug font-bold text-ink">{center.name}</span>
              <EvacuationStatusBadge isFull={center.isFull} compact />
            </span>
            <span className="type-caption text-muted tabular-nums">
              {center.address} · {center.distanceKm.toFixed(center.distanceKm < 1 ? 2 : 1)} km
            </span>
            <span className="type-caption font-medium text-ink">
              Coverage: <span className="font-normal text-muted">{center.coverageArea}</span>
            </span>
          </span>
        </button>
        {center.isCustom && (
          <button
            type="button"
            onClick={() => deleteEvacuationCenter(center.id)}
            aria-label={`Remove ${center.name}`}
            className="shrink-0 cursor-pointer rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-danger hover:bg-danger/10"
          >
            Remove
          </button>
        )}
      </div>

      <CapacityMeter evacuees={center.evacuees} capacity={center.capacity} isFull={center.isFull} />

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Evacuees</span>
          <div className="flex items-center overflow-hidden rounded-lg border border-black/12 bg-white">
            <button
              type="button"
              aria-label={`Decrease evacuees at ${center.name}`}
              onClick={() => updateEvacuationCenter(center.id, { evacuees: Math.max(0, center.evacuees - 1) })}
              className="cursor-pointer px-2.5 py-1 text-xs font-bold text-ink hover:bg-surface"
            >
              -
            </button>
            <input
              type="number"
              min={0}
              value={center.evacuees}
              onChange={(e) => {
                const val = Number.parseInt(e.target.value, 10);
                if (!Number.isNaN(val) && val >= 0 && val <= 100_000) updateEvacuationCenter(center.id, { evacuees: val });
              }}
              aria-label={`Evacuees at ${center.name}`}
              className="w-full min-w-0 border-x border-black/10 py-1 text-center text-xs font-bold text-ink tabular-nums focus:outline-none"
            />
            <button
              type="button"
              aria-label={`Increase evacuees at ${center.name}`}
              onClick={() => updateEvacuationCenter(center.id, { evacuees: center.evacuees + 1 })}
              className="cursor-pointer px-2.5 py-1 text-xs font-bold text-ink hover:bg-surface"
            >
              +
            </button>
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Capacity</span>
          <input
            type="number"
            min={1}
            value={center.capacity}
            onChange={(e) => {
              const val = Number.parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val > 0 && val <= 100_000) updateEvacuationCenter(center.id, { capacity: val });
            }}
            aria-label={`Capacity at ${center.name}`}
            className="w-full rounded-lg border border-black/12 bg-white px-2.5 py-1 text-xs font-bold text-ink tabular-nums focus:border-primary focus:outline-none"
          />
        </label>
      </div>

      {isEditingPerimeter ? (
        <div className="flex flex-col gap-2 rounded-lg border border-primary/35 bg-white p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-navy">
              Editing Perimeter ({draftPerimeterCount} corners)
            </span>
            <span className="text-muted">{draftPerimeterCount < 3 ? 'Min 3 points' : 'Ready'}</span>
          </div>
          <p className="text-[11px] leading-snug text-ink-soft">
            Drag corner handles on the map or click the map to add new boundary points.
          </p>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={onUndoPerimeterPoint}
              disabled={draftPerimeterCount === 0}
              className="cursor-pointer rounded-md bg-surface px-2 py-1 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-45"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={onClearPerimeter}
              disabled={draftPerimeterCount === 0}
              className="cursor-pointer rounded-md bg-surface px-2 py-1 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-45"
            >
              Clear &amp; Redraw
            </button>
            {!center.isCustom && onResetPerimeter && (
              <button
                type="button"
                onClick={onResetPerimeter}
                className="ml-auto cursor-pointer font-semibold text-primary hover:underline"
              >
                Reset Default
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onCancelPerimeter}
              className="cursor-pointer rounded-lg border border-black/15 bg-white py-1.5 text-xs font-bold text-ink-soft hover:bg-surface"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={draftPerimeterCount < 3}
              onClick={onSavePerimeter}
              className="cursor-pointer rounded-lg bg-primary py-1.5 text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save Perimeter
            </button>
          </div>
        </div>
      ) : (
        onStartEditPerimeter && (
          <button
            type="button"
            onClick={onStartEditPerimeter}
            className="w-full cursor-pointer rounded-lg border border-primary/30 bg-white px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/10"
          >
            Edit Perimeter ({center.coveragePolygon.length} corners)
          </button>
        )
      )}

      <button
        type="button"
        role="switch"
        aria-checked={center.isFull}
        onClick={() => toggleEvacuationCenterFull(center.id)}
        className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
          center.isFull
            ? 'bg-danger text-white hover:brightness-110'
            : 'bg-ink text-white hover:brightness-110'
        }`}
      >
        <span>{center.isFull ? 'Marked as Full' : 'Mark Center as Full'}</span>
        <span
          aria-hidden
          className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
            center.isFull ? 'justify-end bg-white/30' : 'justify-start bg-white/25'
          }`}
        >
          <span className="size-3 rounded-full bg-white" />
        </span>
      </button>
    </article>
  );
}
