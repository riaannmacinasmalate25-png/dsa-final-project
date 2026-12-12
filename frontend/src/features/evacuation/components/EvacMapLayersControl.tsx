import { useState } from 'react';
import dropdownIcon from '../../../assets/dashboard/dropdown.png';
import layersIcon from '../../../assets/dashboard/layers.png';
import type { DisasterHazardType } from '../../../types/dashboard';

export type EvacLayerKey = 'perimeters' | 'upland' | 'flood' | 'lahar' | 'storm-surge' | 'other-hazards';

export type EvacLayerVisibility = Record<EvacLayerKey, boolean>;

export const DEFAULT_EVAC_LAYERS: EvacLayerVisibility = {
  perimeters: true,
  upland: true,
  flood: true,
  lahar: true,
  'storm-surge': true,
  'other-hazards': true,
};

const EVAC_LAYER_OPTIONS: readonly { key: EvacLayerKey; label: string; dotClass: string }[] = [
  { key: 'perimeters', label: 'Evacuation center perimeters', dotClass: 'bg-primary' },
  { key: 'upland', label: 'Upland areas', dotClass: 'bg-zone-safe' },
  { key: 'flood', label: 'Flood zones', dotClass: 'bg-sky-600' },
  { key: 'lahar', label: 'Lahar zones', dotClass: 'bg-danger' },
  { key: 'storm-surge', label: 'Storm surge zones', dotClass: 'bg-purple-600' },
  { key: 'other-hazards', label: 'Other hazard zones', dotClass: 'bg-amber-500' },
];

export function isEvacHazardVisible(hazardType: DisasterHazardType, layers: Readonly<EvacLayerVisibility>): boolean {
  if (hazardType === 'flood') return layers.flood;
  if (hazardType === 'lahar') return layers.lahar;
  if (hazardType === 'storm-surge') return layers['storm-surge'];
  return layers['other-hazards'];
}

interface EvacMapLayersControlProps {
  layers: Readonly<EvacLayerVisibility>;
  onToggleLayer: (key: EvacLayerKey) => void;
  compact?: boolean;
}

/** Independent toggles for evacuation perimeters, upland areas, and separated disaster hazard layers. */
export function EvacMapLayersControl({ layers, onToggleLayer, compact = false }: EvacMapLayersControlProps) {
  const [open, setOpen] = useState(false);
  const activeCount = Object.values(layers).filter(Boolean).length;

  return (
    <div className={`relative text-ink ${compact ? 'w-56' : 'w-64'}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex w-full cursor-pointer items-center gap-2 border border-navy/20 bg-card shadow-soft hover:bg-paper ${
          compact ? 'h-8.5 px-2.5 text-[11px] font-bold' : 'h-11 px-3.5 text-xs font-bold'
        } ${open ? 'rounded-t-xl' : 'rounded-xl'}`}
      >
        <img src={layersIcon} alt="" className={compact ? 'size-3.5' : 'size-4'} />
        <span className="flex-1 text-left">
          Map Layers ({activeCount}/{EVAC_LAYER_OPTIONS.length})
        </span>
        <img src={dropdownIcon} alt="" className={`size-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul className="overflow-hidden rounded-b-xl border border-t-0 border-navy/20 bg-card shadow-raised">
          {EVAC_LAYER_OPTIONS.map((layer) => (
            <li key={layer.key} className="border-t border-black/10 first:border-t-0">
              <label
                className={`flex cursor-pointer items-center gap-2 px-3 hover:bg-surface/70 ${
                  compact ? 'py-1.5 text-[11px] font-semibold' : 'py-2 text-xs font-semibold'
                }`}
              >
                <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${layer.dotClass}`} />
                <span className="flex-1">{layer.label}</span>
                <input
                  type="checkbox"
                  checked={layers[layer.key]}
                  onChange={() => onToggleLayer(layer.key)}
                  className="size-3.5 cursor-pointer appearance-none rounded-xs border border-ink bg-card checked:bg-ink checked:shadow-checkbox"
                />
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
