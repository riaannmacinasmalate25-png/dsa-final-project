import { useState } from 'react';
import { useNavigate } from 'react-router';
import { clearIncidentDraft, useIncidentReportForm } from '../../../../features/incident-report/IncidentReportLayout';
import { SubmittedReportModal } from '../../../../features/incident-report/components/SubmittedReportModal';
import { reportStepPath } from '../../../../features/incident-report/steps';
import { toDateInputValue, toTimeInputValue } from '../../../../features/incident-report/reportFormat';
import { CUSTOM_SUB_CATEGORY, findSubCategory } from '../../../../data/incidentTriage';
import type { IncidentPriority, IncidentResponseDto } from '../../../../features/incident-report/types';
import { createIncident } from '../../../../services/api';
import { MobileEvidenceDropzone } from '../components/MobileEvidenceDropzone';
import { MobileLocationDetailsCard } from '../components/MobileLocationDetailsCard';

function buildObservedIso(dateText: string, timeText: string): string | undefined {
  const date = toDateInputValue(dateText);
  const time = toTimeInputValue(timeText);
  if (!date) return undefined;
  const parsed = new Date(`${date}T${time || '00:00'}`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

/** Step 03.4: Photo / Video Evidence (mobile, Figma 2637:18440). Submits the same report as desktop to /api/incidents. */
export function MobileEvidenceStep() {
  const navigate = useNavigate();
  const { form, updateForm, refreshSummary } = useIncidentReportForm();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedReport, setSubmittedReport] = useState<IncidentResponseDto | null>(null);

  const handleSubmit = async () => {
    if (submitting) return;
    if (!form.reporterName.trim() || !form.reporterContact.trim()) {
      setError('Reporter details from Step 1 are required before submitting.');
      return;
    }
    const subCategory = findSubCategory(form.category, form.subCategory);
    if (!form.category || !form.priority || !subCategory) {
      setError('Incident category and specific incident from Step 2 are required before submitting.');
      return;
    }
    if (!form.purok || !form.street.trim()) {
      setError('Purok and street / landmark from Step 3.2 are required before submitting.');
      return;
    }
    if (!form.description.trim()) {
      setError('Incident description from Step 3.3 is required before submitting.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const affectedCount = form.estimatedAffectedPeople.trim()
        ? Number.parseInt(form.estimatedAffectedPeople.trim(), 10)
        : undefined;

      const created = await createIncident(
        {
          category: form.category.toUpperCase(),
          subCategory: subCategory.id === CUSTOM_SUB_CATEGORY ? form.customIssue.trim() || 'Other' : subCategory.label,
          customIssue: subCategory.id === CUSTOM_SUB_CATEGORY ? form.customIssue.trim() || undefined : undefined,
          priority: form.priority.toUpperCase(),
          description: form.description.trim(),
          visibleHazards: form.visibleHazards.trim() || undefined,
          estimatedAffectedPeople: Number.isFinite(affectedCount) ? affectedCount : undefined,
          reporterName: form.reporterName.trim(),
          reporterFirstName: form.firstName.trim() || undefined,
          reporterMiddleName: form.middleName.trim() || undefined,
          reporterLastName: form.lastName.trim() || undefined,
          reporterSuffix: form.suffix && form.suffix !== 'None' ? form.suffix : undefined,
          reporterAffiliation: form.reporterAffiliation.trim() || undefined,
          reporterContact: form.reporterContact.trim(),
          keepConfidential: form.keepConfidential,
          latitude: form.latitude ?? undefined,
          longitude: form.longitude ?? undefined,
          gpsAccuracyMeters: form.gpsAccuracyMeters ?? undefined,
          purok: form.purok.trim() || undefined,
          streetLandmark: form.street.trim() || undefined,
          locationText: form.locationText.trim(),
          observedAt: buildObservedIso(form.dateObserved, form.timeObserved),
          authoritiesNotified: form.authoritiesNotified,
          hazardTags: form.hazardTags,
          linkWeather: true,
        },
        form.evidenceFiles,
      );

      clearIncidentDraft();
      setSubmittedReport(created);
      await refreshSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit incident report.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalPriority = (submittedReport?.priority.toLowerCase() ?? form.priority ?? 'critical') as IncidentPriority;

  return (
    <>
      <MobileLocationDetailsCard
        onBack={() => void navigate(reportStepPath('3-3'))}
        onContinue={() => void handleSubmit()}
        continueLabel={submitting ? 'Submitting...' : 'Continue'}
        continueDisabled={submitting}
      >
        <h2 className="mt-3 flex items-baseline gap-1.5 px-1 text-mobile-field-label font-bold text-navy">
          Photo / Video Evidence <span className="text-mobile-priority font-normal text-placeholder">(Optional)</span>
        </h2>
        <div className="mt-3">
          <MobileEvidenceDropzone
            files={form.evidenceFiles}
            onAddFiles={(incoming) => updateForm({ evidenceFiles: [...form.evidenceFiles, ...incoming] })}
            onRemoveFile={(index) =>
              updateForm({ evidenceFiles: form.evidenceFiles.filter((_, idx) => idx !== index) })
            }
          />
        </div>
        {error && (
          <div role="alert" className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-exit">
            <span>{error}</span>
            {error.includes('Step ') && (
              <button
                type="button"
                onClick={() => void navigate(reportStepPath('1'))}
                className="cursor-pointer underline hover:text-primary"
              >
                Go to Step 1
              </button>
            )}
          </div>
        )}
      </MobileLocationDetailsCard>
      {submittedReport && (
        <div className="fixed inset-0 z-1000">
          <SubmittedReportModal
            priority={modalPriority}
            report={submittedReport}
            onClose={() => setSubmittedReport(null)}
            className="zoom-mobile-popup"
          />
        </div>
      )}
    </>
  );
}
