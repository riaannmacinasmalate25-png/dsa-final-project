import { useState, type FormEvent } from 'react';
import { freeText, settle, thingName } from '../../../../lib/fieldRules';
import { HAZARD_RISK_META, HAZARD_TYPE_META, MAP_CENTER } from '../../../../data/barangayMap';
import { addHazardZone } from '../../../../lib/hazardZones';
import type { DisasterHazardType, HazardRiskLevel, LatLng } from '../../../../types/dashboard';

const HAZARD_TYPES = Object.keys(HAZARD_TYPE_META) as DisasterHazardType[];
const RISK_LEVELS: readonly HazardRiskLevel[] = ['very-high', 'high', 'moderate', 'low'];

interface AddHazardZoneFormProps {
  points: readonly LatLng[];
  drawingOnMap: boolean;
  onToggleDrawing: () => void;
  onUndoPoint: () => void;
  onClearPoints: () => void;
  onUseSamplePolygon: (polygon: readonly LatLng[]) => void;
  onCancel: () => void;
  onCreated: () => void;
}

/** Inline admin form to mark a land polygon as susceptible to a disaster hazard. */
export function AddHazardZoneForm({
  points,
  drawingOnMap,
  onToggleDrawing,
  onUndoPoint,
  onClearPoints,
  onUseSamplePolygon,
  onCancel,
  onCreated,
}: AddHazardZoneFormProps) {
  const [hazardType, setHazardType] = useState<DisasterHazardType>('lahar');
  const [riskLevel, setRiskLevel] = useState<HazardRiskLevel>('high');
  const [name, setName] = useState('');
  const [description, setDescription] = useState(HAZARD_TYPE_META.lahar.defaultDescription);
  const [editedDescription, setEditedDescription] = useState(false);
  const [error, setError] = useState('');

  const handleHazardChange = (next: DisasterHazardType) => {
    setHazardType(next);
    if (!editedDescription) {
      setDescription(HAZARD_TYPE_META[next].defaultDescription);
    }
  };

  const handleSampleArea = () => {
    const [lat, lng] = MAP_CENTER;
    onUseSamplePolygon([
      [lat + 0.001, lng - 0.0012],
      [lat + 0.001, lng + 0.0012],
      [lat - 0.0008, lng + 0.0012],
      [lat - 0.0008, lng - 0.0012],
    ]);
    if (error) setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const problem = thingName('Zone name').error(name, { required: true }) ?? freeText('Advisory').error(description, { max: 500 });
    if (problem) {
      setError(problem);
      return;
    }
    if (points.length < 3) {
      setError('Mark at least 3 points on the map to outline the land area.');
      return;
    }
    addHazardZone({
      name: settle(name),
      hazardType,
      riskLevel,
      description: settle(description) || HAZARD_TYPE_META[hazardType].defaultDescription,
      polygon: points,
    });
    onCreated();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 rounded-xl border border-danger/35 bg-paper p-3 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold tracking-wide text-navy uppercase">Mark Hazard Land Zone</h3>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer text-xs font-semibold text-muted hover:text-ink"
        >
          Cancel
        </button>
      </div>

      <div className="flex flex-col gap-1.5 rounded-lg border border-black/10 bg-white p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-ink">
            Boundary Points: <span className="text-primary">{points.length}</span>
            {points.length < 3 && <span className="font-normal text-muted"> (min 3)</span>}
          </span>
          <button
            type="button"
            onClick={onToggleDrawing}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
              drawingOnMap ? 'bg-danger text-white' : 'bg-navy text-white hover:brightness-110'
            }`}
          >
            {drawingOnMap ? 'Clicking Map…' : 'Draw on Map'}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={onUndoPoint}
            disabled={points.length === 0}
            className="cursor-pointer rounded-md bg-surface px-2 py-0.5 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            Undo Point
          </button>
          <button
            type="button"
            onClick={onClearPoints}
            disabled={points.length === 0}
            className="cursor-pointer rounded-md bg-surface px-2 py-0.5 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleSampleArea}
            className="ml-auto cursor-pointer font-semibold text-primary hover:underline"
          >
            Use sample area
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Disaster Type</span>
          <select
            value={hazardType}
            onChange={(e) => handleHazardChange(e.target.value as DisasterHazardType)}
            className="rounded-lg border border-black/15 bg-white px-2 py-1.5 text-xs font-semibold text-ink focus:border-primary focus:outline-none"
          >
            {HAZARD_TYPES.map((t) => (
              <option key={t} value={t}>
                {HAZARD_TYPE_META[t].label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Susceptibility Level</span>
          <select
            value={riskLevel}
            onChange={(e) => setRiskLevel(e.target.value as HazardRiskLevel)}
            className="rounded-lg border border-black/15 bg-white px-2 py-1.5 text-xs font-semibold text-ink focus:border-primary focus:outline-none"
          >
            {RISK_LEVELS.map((r) => (
              <option key={r} value={r}>
                {HAZARD_RISK_META[r].label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
        <span>Zone Name / Land Area *</span>
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(thingName().format(e.target.value));
            if (error) setError('');
          }}
          placeholder="e.g. Purok 1 Lahar Susceptible Zone"
          className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
        />
      </label>

      <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
        <span>Hazard Description / Advisory</span>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => {
            setDescription(freeText().format(e.target.value));
            setEditedDescription(true);
          }}
          placeholder="e.g. This zone is susceptible to lahar..."
          className="rounded-lg border border-black/15 bg-white p-2 text-xs text-ink focus:border-primary focus:outline-none"
        />
      </label>

      {error && <p className="text-xs font-semibold text-danger">{error}</p>}

      <button
        type="submit"
        className="w-full cursor-pointer rounded-lg bg-danger py-2 text-xs font-bold text-white hover:brightness-110"
      >
        Save Hazard Zone
      </button>
    </form>
  );
}
