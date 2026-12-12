import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { AFFILIATION_OPTIONS, SUFFIX_OPTIONS } from '../../../../data/incidentTriage';
import { getReporterAccountPrefill } from '../../../../features/auth/accountSession';
import { useIncidentReportForm } from '../../../../features/incident-report/IncidentReportLayout';
import { reportStepPath } from '../../../../features/incident-report/steps';
import { formatMobileNumber, fullReporterName } from '../../../../features/incident-report/reportFormat';
import type { IncidentFormState } from '../../../../features/incident-report/types';
import { MobileStepCard } from '../components/MobileStepCard';
import { MobileStepFooter } from '../components/MobileStepFooter';
import { MobileFormField, MobileInput, MobileSelect } from '../components/MobileFormField';

const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** Step 01: Reporter Information (mobile, Figma 2604:17535): name parts, suffix, affiliation and mobile number like desktop. */
export function MobileReporterInfoStep() {
  const navigate = useNavigate();
  const { form, updateForm } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);
  const prefilledOnMount = useRef(false);

  useEffect(() => {
    if (prefilledOnMount.current) return;
    prefilledOnMount.current = true;
    const prefill = getReporterAccountPrefill();
    if (!prefill) return;
    if (form.firstName || form.middleName || form.lastName || form.reporterContact) return;
    updateForm({
      firstName: form.firstName || prefill.firstName,
      middleName: form.middleName || prefill.middleName,
      lastName: form.lastName || prefill.lastName,
      reporterName: form.reporterName || prefill.reporterName,
      reporterAffiliation: form.reporterAffiliation || prefill.reporterAffiliation,
      reporterContact: form.reporterContact || prefill.reporterContact,
    });
  }, [form.firstName, form.middleName, form.lastName, form.reporterContact, updateForm]);

  /** Same fields as desktop step 01; the full name the report sends is built from the name parts. */
  const update = (patch: Partial<IncidentFormState>) => {
    setError(null);
    updateForm({ ...patch, reporterName: fullReporterName({ ...form, ...patch }) });
  };

  const handleContinue = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Please enter your first and last name.');
      return;
    }
    if (!form.reporterAffiliation) {
      setError('Please choose your affiliation or role.');
      return;
    }
    if (!/^09\d{2}-\d{3}-\d{4}$/.test(form.reporterContact)) {
      setError('Please enter an 11-digit mobile number (099X-XXX-XXXX).');
      return;
    }
    setError(null);
    void navigate(reportStepPath('2'));
  };

  return (
    <MobileStepCard
      stage={1}
      title="Reporter Information"
      description="Provide your details first so barangay dispatchers can verify your report."
      footer={<MobileStepFooter onContinue={handleContinue} />}
    >
      <div className="flex flex-col gap-4 px-1.5 pt-5">
        <MobileFormField label="First Name" htmlFor="mobile-report-first-name" required>
          <MobileInput
            id="mobile-report-first-name"
            autoComplete="given-name"
            placeholder="ex. Juan"
            value={form.firstName}
            onChange={(firstName) => update({ firstName })}
          />
        </MobileFormField>
        <MobileFormField label="Middle Name" htmlFor="mobile-report-middle-name" note="(Optional)">
          <MobileInput
            id="mobile-report-middle-name"
            autoComplete="additional-name"
            placeholder="Dela"
            value={form.middleName}
            onChange={(middleName) => update({ middleName })}
          />
        </MobileFormField>
        <MobileFormField label="Last Name" htmlFor="mobile-report-last-name" required>
          <MobileInput
            id="mobile-report-last-name"
            autoComplete="family-name"
            placeholder="Cruz"
            value={form.lastName}
            onChange={(lastName) => update({ lastName })}
          />
        </MobileFormField>
        <MobileFormField label="Suffix" htmlFor="mobile-report-suffix">
          <MobileSelect
            id="mobile-report-suffix"
            value={form.suffix || 'None'}
            options={toOptions(SUFFIX_OPTIONS)}
            placeholder="None"
            onChange={(suffix) => update({ suffix })}
          />
        </MobileFormField>
        <MobileFormField label="Affiliation / Role" htmlFor="mobile-report-affiliation" required>
          <MobileSelect
            id="mobile-report-affiliation"
            value={form.reporterAffiliation || null}
            options={toOptions(AFFILIATION_OPTIONS)}
            placeholder="Choose your Affiliation"
            onChange={(reporterAffiliation) => update({ reporterAffiliation })}
          />
        </MobileFormField>
        <MobileFormField label="Mobile Number" htmlFor="mobile-report-mobile" required>
          <MobileInput
            id="mobile-report-mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="ex. 099X-XXX-XXXX"
            value={form.reporterContact}
            onChange={(value) => update({ reporterContact: formatMobileNumber(value) })}
          />
        </MobileFormField>
        <label
          htmlFor="mobile-report-confidential"
          className="flex min-h-mobile-input cursor-pointer items-center gap-2.5 rounded-mobile-input border border-field-border bg-white px-4 py-2"
        >
          <input
            id="mobile-report-confidential"
            type="checkbox"
            checked={form.keepConfidential}
            onChange={(event) => updateForm({ keepConfidential: event.target.checked })}
            className="size-4.5 shrink-0 cursor-pointer rounded-[5px] border border-field-border bg-white accent-primary"
          />
          <span className="text-xs text-black">
            Keep my name confidential on public community logs (visible only to dispatchers)
          </span>
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 px-1.5 text-xs font-semibold text-exit">
          {error}
        </p>
      )}
    </MobileStepCard>
  );
}
