import layersIcon from '../../../assets/dashboard/layers.png';
import dropdownIcon from '../../../assets/dashboard/dropdown.png';
import { MAP_LAYERS } from '../../../data/barangayMap';
import type { MapLayerKey, MapSize } from '../../../types/dashboard';
import { MAP_SIZES } from './mapSizes';

interface MapLayersControlProps {
  open: boolean;
  onToggleOpen: () => void;
  visible: Readonly<Record<MapLayerKey, boolean>>;
  onToggleLayer: (key: MapLayerKey) => void;
  size: MapSize;
}

/** Map Layers dropdown (Figma: Component 15, Default / Variant2). Open state and checkboxes are local state. */
export function MapLayersControl({ open, onToggleOpen, visible, onToggleLayer, size }: MapLayersControlProps) {
  const classes = MAP_SIZES[size];
  return (
    <div className={`absolute z-500 w-64 text-ink ${classes.layers}`}>
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        className={`flex w-full cursor-pointer items-center gap-1.5 bg-card text-caption font-semibold shadow-raised ${classes.buttonBox} ${
          open ? classes.layersRadiusOpen : classes.layersRadius
        }`}
      >
        <img src={layersIcon} alt="" className="size-4.25" />
        <span className="flex-1 text-left">Map Layers</span>
        <img src={dropdownIcon} alt="" className={`size-3.75 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="overflow-hidden rounded-b-control bg-card shadow-inset">
          {MAP_LAYERS.map((layer) => (
            <li key={layer.key} className="border-t border-ink/56 first:border-t-0">
              <label className="flex h-5.75 cursor-pointer items-center gap-1 pr-2 pl-2.5 text-caption font-semibold">
                <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${layer.dotClass}`} />
                <span className="flex-1 whitespace-nowrap">{layer.label}</span>
                <input
                  type="checkbox"
                  checked={visible[layer.key]}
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
