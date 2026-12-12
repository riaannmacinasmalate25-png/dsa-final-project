import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CUSTOM_SUB_CATEGORY, findSubCategory } from '../../../data/incidentTriage';
import { createIncident } from '../../../services/api';
import { useWithBase } from '../../../lib/routeBase';
import { clearIncidentDraft, useIncidentReportForm } from '../IncidentReportLayout';
import { EvidenceDropzone } from '../components/EvidenceDropzone';
import { LocationDetailsCard } from '../components/LocationDetailsCard';
import { SubmittedReportModal } from '../components/SubmittedReportModal';
import { reportStepPath } from '../steps';
import { toDateInputValue, toTimeInputValue } from '../reportFormat';
import type { IncidentPriority, IncidentResponseDto } from '../types';

function buildObservedIso(dateText: string, timeText: string): string | undefined {
  const date = toDateInputValue(dateText);
  const time = toTimeInputValue(timeText);
  if (!date) return undefined;
  const parsed = new Date(`${date}T${time || '00:00'}`);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return undefined;
}

/** Step 03.4: Photo / Video Evidence (Figma: Incident Report - 03.3, 2084:18819). Submits report + files to /api/incidents. */
export function EvidenceStep() {
  const navigate = useNavigate();
  const withBase = useWithBase();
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
      <LocationDetailsCard
        onBack={() => void navigate(withBase(reportStepPath('3-3')))}
        onContinue={() => void handleSubmit()}
        continueLabel={submitting ? 'Submitting...' : 'Continue'}
        continueDisabled={submitting}
        divider
      >
        <div className="flex flex-col gap-field-label">
        <h3 className="flex items-baseline gap-1.5 type-card-title">
          Photo / Video Evidence <span className="type-caption text-placeholder">(Optional)</span>
        </h3>
        <div>
          <EvidenceDropzone
            files={form.evidenceFiles}
            onAddFiles={(incoming) => updateForm({ evidenceFiles: [...form.evidenceFiles, ...incoming] })}
            onRemoveFile={(index) =>
              updateForm({ evidenceFiles: form.evidenceFiles.filter((_, idx) => idx !== index) })
            }
          />
        </div>
        </div>
        {error && (
          <div role="alert" className="flex items-center gap-3 type-row-title text-exit">
            <span>{error}</span>
            {error.includes('Step ') && (
              <button
                type="button"
                onClick={() => void navigate(withBase(reportStepPath('1')))}
                className="cursor-pointer underline hover:text-primary"
              >
                Go to Step 1
              </button>
            )}
          </div>
        )}
      </LocationDetailsCard>
      {submittedReport && (
        <SubmittedReportModal
          priority={modalPriority}
          report={submittedReport}
          onClose={() => setSubmittedReport(null)}
        />
      )}
    </>
  );
}
