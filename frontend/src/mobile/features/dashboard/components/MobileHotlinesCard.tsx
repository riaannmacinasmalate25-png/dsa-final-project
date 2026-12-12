import { Card } from '../../../../components/Card';
import { useHotlineRows } from '../../../../features/hotlines/useHotlines';
import { MobileDisasterHotlines } from './MobileDisasterHotlines';
import { MobileHotlineItem } from './MobileHotlineItem';

/** Emergency Hotlines card (Figma Card / Emergency Hotlines 1710:14865). */
export function MobileHotlinesCard() {
  const barangayHotlines = useHotlineRows('barangay');
  return (
    <Card title="Emergency Hotlines" variant="mobile" bodyClassName="flex flex-col p-4">
      <h3 className="text-ink m-type-section-header">Barangay Hotlines</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {barangayHotlines.map((hotline) => (
          <li key={hotline.id}>
            <MobileHotlineItem hotline={hotline} tone="dark" />
          </li>
        ))}
      </ul>
      <h3 className="mt-6 text-ink m-type-section-header">Disaster Hotlines</h3>
      <MobileDisasterHotlines />
    </Card>
  );
}
