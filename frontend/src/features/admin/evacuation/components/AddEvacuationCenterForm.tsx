import { useState, type FormEvent } from 'react';
import { addressText, formatNumberInput, numberError, settle, thingName } from '../../../../lib/fieldRules';
import { EVACUATION_MAP_CENTER } from '../../../../data/evacuation';
import { addEvacuationCenter } from '../../../../lib/evacuationCenters';
import type { Amenity, LatLng } from '../../../../types/dashboard';

const AMENITY_OPTIONS: readonly { key: Amenity; label: string }[] = [
  { key: 'water', label: 'Water' },
  { key: 'medical', label: 'Medical' },
  { key: 'restroom', label: 'Restroom' },
  { key: 'bed', label: 'Sleeping Area' },
];

interface AddEvacuationCenterFormProps {
  pin: LatLng | null;
  pickingOnMap: boolean;
  onTogglePickOnMap: () => void;
  onCancel: () => void;
  onCreated: (id: string) => void;
}

/** Inline admin form to register a new evacuation center and place its pin on the map. */
export function AddEvacuationCenterForm({
  pin,
  pickingOnMap,
  onTogglePickOnMap,
  onCancel,
  onCreated,
}: AddEvacuationCenterFormProps) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [coverageArea, setCoverageArea] = useState('');
  const [capacity, setCapacity] = useState('50');
  const [evacuees, setEvacuees] = useState('0');
  const [isFull, setIsFull] = useState(false);
  const [amenities, setAmenities] = useState<Amenity[]>(['water', 'restroom']);
  const [error, setError] = useState('');

  const effectivePin = pin ?? EVACUATION_MAP_CENTER;
  const parsedCapacity = Math.max(1, Number.parseInt(capacity, 10) || 50);
  const parsedEvacuees = Math.max(0, Number.parseInt(evacuees, 10) || 0);

  const toggleAmenity = (key: Amenity) =>
    setAmenities((curr) => (curr.includes(key) ? curr.filter((a) => a !== key) : [...curr, key]));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const problem =
      thingName('Center name').error(name, { required: true }) ??
      addressText('Address').error(address, { max: 200 }) ??
      addressText('Coverage area').error(coverageArea, { max: 200 }) ??
      numberError('Capacity', capacity, { required: true, min: 1, max: 100_000 }) ??
      numberError('Evacuees', evacuees, { max: 100_000 });
    if (problem) {
      setError(problem);
      return;
    }
    const created = addEvacuationCenter({
      name: settle(name),
      address: settle(address),
      coverageArea: settle(coverageArea),
      capacity: parsedCapacity,
      evacuees: parsedEvacuees,
      isFull: isFull || parsedEvacuees >= parsedCapacity,
      position: effectivePin,
      amenities,
    });
    onCreated(created.id);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 rounded-xl border border-primary/35 bg-paper p-3 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold tracking-wide text-navy uppercase">New Evacuation Center</h3>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer text-xs font-semibold text-muted hover:text-ink"
        >
          Cancel
        </button>
      </div>

      <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
        <span>Center Name *</span>
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(thingName().format(e.target.value));
            if (error) setError('');
          }}
          placeholder="e.g. San Roque Chapel"
          className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Address / Purok</span>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(addressText().format(e.target.value))}
            placeholder="e.g. Purok 3, Brgy. 1"
            className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Coverage Area</span>
          <input
            type="text"
            value={coverageArea}
            onChange={(e) => setCoverageArea(addressText().format(e.target.value))}
            placeholder="e.g. Purok 3 Coastal"
            className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Current Evacuees</span>
          <input
            type="number"
            min={0}
            value={evacuees}
            onChange={(e) => setEvacuees(formatNumberInput(e.target.value))}
            className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs font-bold text-ink tabular-nums focus:border-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
          <span>Max Capacity</span>
          <input
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(formatNumberInput(e.target.value))}
            className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs font-bold text-ink tabular-nums focus:border-primary focus:outline-none"
          />
        </label>
      </div>

      <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-[11px]">
        <span className="font-semibold text-ink-soft">
          Preview: <strong className="text-ink">{parsedEvacuees}/{parsedCapacity} evacuees</strong>
        </span>
        <label className="flex cursor-pointer items-center gap-1.5 font-bold text-ink">
          <input
            type="checkbox"
            checked={isFull}
            onChange={(e) => setIsFull(e.target.checked)}
            className="accent-danger"
          />
          Mark Full
        </label>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-semibold text-ink-soft">Amenities</span>
        <div className="flex flex-wrap gap-1.5">
          {AMENITY_OPTIONS.map((opt) => {
            const active = amenities.includes(opt.key);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleAmenity(opt.key)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-black/15 bg-white text-ink-soft hover:bg-surface'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-lg border border-black/10 bg-white px-2.5 py-1.5">
        <span className="truncate text-[11px] text-ink-soft tabular-nums">
          Pin: {effectivePin[0].toFixed(5)}, {effectivePin[1].toFixed(5)}
        </span>
        <button
          type="button"
          onClick={onTogglePickOnMap}
          className={`shrink-0 cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
            pickingOnMap ? 'bg-primary text-white' : 'bg-surface text-navy hover:bg-primary/15'
          }`}
        >
          {pickingOnMap ? 'Click map now…' : 'Pick on map'}
        </button>
      </div>

      {error && <p className="text-xs font-semibold text-danger">{error}</p>}

      <button
        type="submit"
        className="w-full cursor-pointer rounded-lg bg-primary py-2 text-xs font-bold text-white hover:brightness-110"
      >
        Save Evacuation Center
      </button>
    </form>
  );
}
