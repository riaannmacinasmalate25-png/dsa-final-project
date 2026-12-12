import type { RoutedCenter } from '../../../types/evacuation';
import { EvacuationCenterItem } from './EvacuationCenterItem';

interface EvacuationCenterListProps {
  centers: readonly RoutedCenter[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** White panel listing the evacuation centers, nearest first (Figma 142:103). */
export function EvacuationCenterList({ centers, selectedId, onSelect }: EvacuationCenterListProps) {
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4 rounded-panel bg-white p-card shadow-soft">
      <header className="flex flex-col gap-0.5">
        <h2 className="type-card-title">Evacuation Centers</h2>
        <p className="type-caption text-muted">Nearest first · tap a center to show it on the map</p>
      </header>
      <ul className="-mx-2 flex min-h-0 flex-1 flex-col divide-y divide-black/6 overflow-y-auto">
        {centers.map((center) => (
          <li key={center.id} className="py-1.5 first:pt-0 last:pb-0">
            <EvacuationCenterItem center={center} selected={center.id === selectedId} onSelect={() => onSelect(center.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
