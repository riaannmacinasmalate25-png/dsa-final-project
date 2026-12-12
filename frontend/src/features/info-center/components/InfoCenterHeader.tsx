import { PageHeader } from '../../../components/PageHeader';

/**
 * Information Center page header (Figma header 2251:7144): title and subtitle. Overview and the
 * Disaster Guidelines pages are reached from the "Information Center ⌄" menu in the top nav.
 */
export function InfoCenterHeader() {
  return (
    <div className="sticky top-0 z-20 shadow-header">
      <PageHeader
        title="INFORMATION CENTER"
        subtitle="Barangay 1, Bacacay City Disaster Risk Reduction & Management"
      />
    </div>
  );
}
