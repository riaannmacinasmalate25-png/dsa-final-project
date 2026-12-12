import { useNavigate } from 'react-router';
import { ROUTES } from '../../../../routes';

/** Floating "Submit an Incident Report" button (Figma Extended FAB 1710:14924) */
export function SubmitIncidentFab() {
  const navigate = useNavigate();
  // Opens the same report form as the menu's Incident Report item.
  const handleClick = () => navigate(ROUTES.incidentReport);

  return (
    <button
      type="button"
      onClick={handleClick}
      className="fixed right-4 bottom-4 z-30 flex h-mobile-fab cursor-pointer items-center rounded-mobile-fab bg-navy px-5 text-sm font-bold text-white shadow-mobile-fab hover:brightness-125"
    >
      Submit an Incident Report
    </button>
  );
}
