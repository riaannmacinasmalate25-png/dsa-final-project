import { useEffect, useRef, useState } from 'react';
import { personName } from '../../../lib/fieldRules';
import { useNavigate } from 'react-router';
import { SUFFIX_OPTIONS } from '../../../data/incidentTriage';
import { useWithBase } from '../../../lib/routeBase';
import { getReporterAccountPrefill } from '../../auth/accountSession';
import { useIncidentReportForm } from '../IncidentReportLayout';
import { ReportField } from '../components/ReportField';
import { ReportInput } from '../components/ReportInput';
import { ReportSelect } from '../components/ReportSelect';
import { StepCard } from '../components/StepCard';
import { StepFooter } from '../components/StepFooter';
import { formatMobileNumber, fullReporterName } from '../reportFormat';
import { reportStepPath } from '../steps';
import type { IncidentFormState } from '../types';

const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** Step 01: Reporter Information (Figma: Incident Report - 01, 643:1513). */
export function ReporterInfoStep() {
  const navigate = useNavigate();
  const withBase = useWithBase();
  const { form, updateForm } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);
  const prefilledOnMount = useRef(false);

  const prefill = getReporterAccountPrefill();
  const lockedAffiliation = prefill?.reporterAffiliation ?? '';
  const affiliationLocked = Boolean(lockedAffiliation);

  useEffect(() => {
    if (prefilledOnMount.current) return;
    prefilledOnMount.current = true;
    const initialPrefill = getReporterAccountPrefill();
    if (!initialPrefill) return;
    const nextFirst = form.firstName || initialPrefill.firstName;
    const nextMiddle = form.middleName || initialPrefill.middleName;
    const nextLast = form.lastName || initialPrefill.lastName;
    const nextAffiliation = initialPrefill.reporterAffiliation || form.reporterAffiliation;
    const nextContact = form.reporterContact || initialPrefill.reporterContact;
    if (
      nextFirst === form.firstName &&
      nextMiddle === form.middleName &&
      nextLast === form.lastName &&
      nextAffiliation === form.reporterAffiliation &&
      nextContact === form.reporterContact
    ) {
      return;
    }
    updateForm({
      firstName: nextFirst,
      middleName: nextMiddle,
      lastName: nextLast,
      reporterName: fullReporterName({ firstName: nextFirst, middleName: nextMiddle, lastName: nextLast, suffix: form.suffix }),
      reporterAffiliation: nextAffiliation,
      reporterContact: nextContact,
    });
  }, [
    form.firstName,
    form.lastName,
    form.middleName,
    form.reporterAffiliation,
    form.reporterContact,
    form.suffix,
    updateForm,
  ]);

  const update = (patch: Partial<IncidentFormState>) => {
    setError(null);
    const next = { ...form, ...patch };
    updateForm({ ...patch, reporterName: fullReporterName(next) });
  };

  const handleContinue = () => {
    const nameProblem =
      personName('First name').error(form.firstName, { required: true }) ??
      personName('Middle name').error(form.middleName) ??
      personName('Last name').error(form.lastName, { required: true });
    if (nameProblem) {
      setError(nameProblem);
      return;
    }
    if (!form.reporterAffiliation.trim()) {
      setError('Please enter your affiliation or role.');
      return;
    }
    if (!/^09\d{2}-\d{3}-\d{4}$/.test(form.reporterContact)) {
      setError('Please enter an 11-digit mobile number (099X-XXX-XXXX).');
      return;
    }
    setError(null);
    void navigate(withBase(reportStepPath('2')));
  };

  return (
    <StepCard
      stage={1}
      title="Reporter Information"
      description="Provide your complete name and contact details so barangay dispatchers can verify your report."
      footer={<StepFooter divider onContinue={handleContinue} />}
    >
      <div className="grid grid-cols-[1fr_1fr_1fr_112px] gap-x-form-col gap-y-form-row">
        <ReportField label="First Name" htmlFor="report-first-name" required>
          <ReportInput
            id="report-first-name"
            autoComplete="given-name"
            placeholder="ex. Juan"
            value={form.firstName}
            onChange={(firstName) => update({ firstName: personName().format(firstName) })}
          />
        </ReportField>
        <ReportField label="Middle Name" htmlFor="report-middle-name" note="(Optional)">
          <ReportInput
            id="report-middle-name"
            autoComplete="additional-name"
            placeholder="Dela"
            value={form.middleName}
            onChange={(middleName) => update({ middleName: personName().format(middleName) })}
          />
        </ReportField>
        <ReportField label="Last Name" htmlFor="report-last-name" required>
          <ReportInput
            id="report-last-name"
            autoComplete="family-name"
            placeholder="Cruz"
            value={form.lastName}
            onChange={(lastName) => update({ lastName: personName().format(lastName) })}
          />
        </ReportField>
        <ReportField label="Suffix" htmlFor="report-suffix">
          <ReportSelect
            id="report-suffix"
            value={form.suffix || 'None'}
            options={toOptions(SUFFIX_OPTIONS)}
            placeholder="None"
            onChange={(suffix) => update({ suffix })}
          />
        </ReportField>
      </div>
      <div className="grid grid-cols-2 gap-x-form-col gap-y-form-row">
        <ReportField label="Affiliation / Role" htmlFor="report-affiliation" required>
          <ReportInput
            id="report-affiliation"
            placeholder="ex. Barangay Resident"
            value={lockedAffiliation || form.reporterAffiliation}
            readOnly={affiliationLocked}
            aria-readonly={affiliationLocked}
            className={affiliationLocked ? 'cursor-not-allowed bg-surface text-ink-soft' : ''}
            onChange={(reporterAffiliation) => {
              if (!affiliationLocked) update({ reporterAffiliation });
            }}
          />
        </ReportField>
        <ReportField label="Mobile Number" htmlFor="report-mobile" required>
          <ReportInput
            id="report-mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="099X-XXX-XXXX"
            value={form.reporterContact}
            onChange={(value) => update({ reporterContact: formatMobileNumber(value) })}
          />
        </ReportField>
      </div>
      <label
        htmlFor="report-confidential"
        className="flex min-h-control cursor-pointer items-center gap-3 rounded-field border border-field-border bg-white px-control-x py-control-y"
      >
        <span className="relative flex size-5 shrink-0">
          <input
            id="report-confidential"
            type="checkbox"
            checked={form.keepConfidential}
            onChange={(event) => updateForm({ keepConfidential: event.target.checked })}
            className="peer size-full cursor-pointer appearance-none rounded-[3px] border border-filter-ink bg-white checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0.5 hidden fill-none stroke-white stroke-3 peer-checked:block"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="type-body text-heading">
          Keep my name confidential on public community logs (visible only to dispatchers)
        </span>
      </label>
      {error && (
        <p role="alert" className="type-row-title text-exit">
          {error}
        </p>
      )}
    </StepCard>
  );
}
