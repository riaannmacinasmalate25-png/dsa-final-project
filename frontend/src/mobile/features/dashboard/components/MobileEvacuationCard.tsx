import { Card } from '../../../../components/Card';
import { NearestEvacuationRow } from '../../../../features/dashboard/components/NearestEvacuationRow';
import { useEvacuationCenters } from '../../../../lib/evacuationCenters';

/** Nearest Evacuation card (Figma Card / Nearest evacuation 1710:14883). Entries have no detail screen. */
export function MobileEvacuationCard() {
  const centers = useEvacuationCenters();

  return (
    <Card title="Nearest evacuation" variant="mobile" bodyClassName="p-4">
      <ul className="flex flex-col gap-2.5">
        {centers.map((center) => (
          <NearestEvacuationRow key={center.id} center={center} className="shadow-inset" />
        ))}
      </ul>
    </Card>
  );
}
