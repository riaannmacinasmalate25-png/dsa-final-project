import { useNavigate } from 'react-router';
import checkIcon from '../../../../assets/incident-report/check-circle.svg';
import { useIncidentReportForm } from '../../../../features/incident-report/IncidentReportLayout';
import { reportStepPath } from '../../../../features/incident-report/steps';
import { MobileAuthoritiesPrompt } from '../components/MobileAuthoritiesPrompt';
import { MobileLocationDetailsCard } from '../components/MobileLocationDetailsCard';
import { MobileSuggestedHotlines } from '../components/MobileSuggestedHotlines';

/** Step 03.1: Authorities / Hotline Prompt (mobile). */
export function MobileAuthoritiesStep() {
  const navigate = useNavigate();
  const { form, updateForm } = useIncidentReportForm();

  return (
    <MobileLocationDetailsCard
      onBack={() => void navigate(reportStepPath('2'))}
      onContinue={() => void navigate(reportStepPath('3-2'))}
    >
      <div className="mt-3">
        <MobileAuthoritiesPrompt
          notified={form.authoritiesNotified}
          onChange={(authoritiesNotified) => updateForm({ authoritiesNotified })}
        />
      </div>
      {form.authoritiesNotified ? (
        <div className="mt-2 space-y-2.5 px-1">
          <p className="flex min-h-12 items-center gap-2 rounded-card bg-notified px-3 py-2 text-xs font-bold text-navy shadow-inset-sm">
            <img src={checkIcon} alt="" className="size-4.5 shrink-0" />
            Authority notified — proceeding with Incident Details and Hazards
          </p>
          <p className="text-xs text-placeholder">
            Continuing will also notify Barangay DRRM rescuers so teams can coordinate without duplicate dispatch.
          </p>
        </div>
      ) : (
        <MobileSuggestedHotlines />
      )}
    </MobileLocationDetailsCard>
  );
}
