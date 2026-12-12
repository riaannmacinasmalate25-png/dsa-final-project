import { Card } from '../../../components/Card';
import { useEvacuationCenters } from '../../../lib/evacuationCenters';
import { NearestEvacuationRow } from './NearestEvacuationRow';

export function NearestEvacuation() {
  const centers = useEvacuationCenters();

  return (
    <Card title="Nearest evacuation" className="min-h-evac-panel" bodyClassName="px-5 pt-3.5 pb-3.5">
      <ul className="grid grid-cols-2 gap-2.5">
        {centers.map((center) => (
          <NearestEvacuationRow key={center.id} center={center} className="shadow-inset-sm" />
        ))}
      </ul>
    </Card>
  );
}
