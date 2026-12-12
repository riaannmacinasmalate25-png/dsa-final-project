import { useState } from 'react';
import { freeText, personName } from '../../../../lib/fieldRules';
import {
  DECISION_OPTIONS,
  RESPONSE_UNITS,
  REVIEW_STATUS_LABELS,
  type ReviewStatus,
} from '../../../../data/admin/incidentReports';
import { formatMobileNumber } from '../../../incident-report/reportFormat';
import { FooterSelect } from './FooterSelect';

export interface ReviewDecisionValues {
  decision: ReviewStatus;
  responseUnit: string;
  responderName: string;
  responderContact: string;
  officerInCharge?: string;
  remarks: string;
}

interface ReviewDecisionFooterProps {
  decision: ReviewStatus;
  responseUnit: string;
  responderName: string;
  responderContact: string;
  officerInCharge?: string;
  responseUnitOptions?: readonly string[];
  remarks: string;
  saving?: boolean;
  error?: string | null;
  onFinish: (values: ReviewDecisionValues) => Promise<void> | void;
  onClose: () => void;
}

const DECISION_MENU = DECISION_OPTIONS.map((value) => ({ value, label: REVIEW_STATUS_LABELS[value] }));

const INPUT =
  'h-14.25 w-full rounded-request border border-field-border bg-white px-5 text-body text-ticket-reporter outline-none placeholder:text-input-placeholder focus:border-primary disabled:opacity-60';

function FieldLabel({ htmlFor, children, optional = false }: { htmlFor: string; children: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="flex items-baseline gap-1 text-body font-bold text-finish">
      {children}
      {optional && <span className="text-subtitle font-medium text-placeholder">(Optional)</span>}
    </label>
  );
}

/**
 * Admin decision, response unit, responder, remarks and Cancel / Finish at the bottom of
 * View Report (Figma 2263:14422).
 */
export function ReviewDecisionFooter({
  decision,
  responseUnit,
  responderName,
  responderContact,
  officerInCharge = '',
  responseUnitOptions = RESPONSE_UNITS,
  remarks,
  saving = false,
  error = null,
  onFinish,
  onClose,
}: ReviewDecisionFooterProps) {
  const [status, setStatus] = useState<ReviewStatus>(decision);
  const [unit, setUnit] = useState(responseUnit);
  const [name, setName] = useState(responderName || officerInCharge);
  const [contact, setContact] = useState(() => (responderContact ? formatMobileNumber(responderContact) : ''));
  const [remarksText, setRemarksText] = useState(remarks);
  const [validationError, setValidationError] = useState<string | null>(null);

  // A unit saved before the list existed stays selectable.
  const unitMenu = [...(unit && !responseUnitOptions.includes(unit) ? [unit] : []), ...responseUnitOptions].map((value) => ({
    value,
    label: value,
  }));

  const handleFinish = () => {
    if (saving) return;
    const trimmedContact = contact.trim();
    if (trimmedContact && !/^09\d{2}-\d{3}-\d{4}$/.test(trimmedContact)) {
      setValidationError('Responder contact must be an 11-digit PH mobile number (e.g. 0918-442-8810).');
      return;
    }
    setValidationError(null);
    void onFinish({
      decision: status,
      responseUnit: unit,
      responderName: name,
      responderContact: trimmedContact,
      officerInCharge: name || officerInCharge,
      remarks: remarksText,
    });
  };

  return (
    <div className="flex flex-col gap-5 border-t border-black/25 bg-white px-14.75 pt-7.75 pb-5">
      <div className="grid grid-cols-[582fr_612fr] gap-3.5">
        <FooterSelect
          label="Admin Decision / Status"
          options={DECISION_MENU}
          value={status}
          fallbackLabel={REVIEW_STATUS_LABELS[status]}
          disabled={saving}
          onChange={setStatus}
        />
        <FooterSelect
          label="Assigned Response Unit"
          options={unitMenu}
          value={unit}
          placeholder="Select a response unit"
          disabled={saving}
          onChange={setUnit}
        />
      </div>
      <div className="grid grid-cols-3 gap-7">
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="review-responder" optional>
            Dispatched Responder
          </FieldLabel>
          <input
            id="review-responder"
            type="text"
            value={name}
            onChange={(event) => setName(personName().format(event.target.value))}
            disabled={saving}
            placeholder="e.g. Rico N. Mendoza"
            className={INPUT}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="review-responder-contact" optional>
            Responder Contact Info
          </FieldLabel>
          <input
            id="review-responder-contact"
            type="tel"
            inputMode="numeric"
            maxLength={13}
            value={contact}
            onChange={(event) => setContact(formatMobileNumber(event.target.value))}
            disabled={saving}
            placeholder="e.g. 0918-442-8810"
            className={INPUT}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="review-admin-remarks">Dispatch / Admin Remarks</FieldLabel>
          <input
            id="review-admin-remarks"
            type="text"
            value={remarksText}
            onChange={(event) => setRemarksText(freeText().format(event.target.value).slice(0, 1000))}
            disabled={saving}
            placeholder="e.g. 4 mins away"
            className={INPUT}
          />
        </div>
      </div>
      {(validationError || error) && (
        <p role="alert" className="text-subtitle font-semibold text-exit">
          {validationError ?? error}
        </p>
      )}
      <div className="mt-1.5 grid grid-cols-[590fr_612fr] gap-1.5">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="h-17 cursor-pointer rounded-search border border-cancel-border bg-white text-card-title font-bold text-finish hover:bg-notes disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleFinish}
          disabled={saving}
          className="h-17 cursor-pointer rounded-search bg-finish text-card-title font-bold text-white hover:brightness-125 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Finish'}
        </button>
      </div>
    </div>
  );
}
