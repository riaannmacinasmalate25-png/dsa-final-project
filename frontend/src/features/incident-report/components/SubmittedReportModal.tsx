import { useState } from 'react';
import { useNavigate } from 'react-router';
import checkIcon from '../../../assets/incident-report/check-circle.svg';
import copyIcon from '../../../assets/incident-report/copy.svg';
import clockIcon from '../../../assets/incident-report/clock-white.svg';
import { Button } from '../../../components/Button';
import { Modal } from '../../../components/Modal';
import { ReferenceNumberBox } from '../../../components/ReferenceNumberBox';
import { SUBMITTED_PLACEHOLDERS } from '../../../data/incidentReport';
import { ROUTES } from '../../../routes';
import { useWithBase } from '../../../lib/routeBase';
import { useOptionalIncidentReportForm } from '../IncidentReportLayout';
import { reportStepPath } from '../steps';
import type { IncidentPriority, IncidentResponseDto } from '../types';
import { PriorityBanner } from './PriorityBanner';

interface SubmittedReportModalProps {
  priority: IncidentPriority;
  report?: IncidentResponseDto | null;
  /** Escape closes the popup and stays on the form. */
  onClose: () => void;
  /** Extra classes on the white panel (mobile shrinks the same popup). */
  className?: string;
}

/** "Incident Report Submitted!" popup over step 03.4 (flow screens 14-17). */
export function SubmittedReportModal({ priority, report, onClose, className = '' }: SubmittedReportModalProps) {
  const navigate = useNavigate();
  const withBase = useWithBase();
  const formCtx = useOptionalIncidentReportForm();
  const [copied, setCopied] = useState(false);

  const queueingNumber = report?.queueingNumber || SUBMITTED_PLACEHOLDERS.queueingNumber;
  const referenceNumber = report?.referenceNumber || SUBMITTED_PLACEHOLDERS.referenceNumber;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referenceNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleTrackStatus = () => {
    formCtx?.resetForm();
    onClose();
    void navigate(withBase(ROUTES.trackStatus));
  };

  const handleDone = () => {
    formCtx?.resetForm();
    onClose();
    void navigate(withBase(reportStepPath('1')));
  };

  return (
    <Modal onClose={onClose} labelledBy="submitted-title">
      <div
        className={`flex min-h-popup-h w-popup flex-col items-center rounded-popup bg-white px-16 pt-7.5 pb-6 shadow-modal backdrop-blur-2xl ${className}`}
      >
        <img src={checkIcon} alt="" className="size-22.5" />
        <h2 id="submitted-title" className="mt-2.5 type-display text-heading">
          Incident Report Submitted!
        </h2>
        <p className="mt-1.5 w-105 text-center type-body text-subtitle-ink">
          Please save your queueing and reference numbers below.
        </p>
        <div className="mt-2.5 w-full">
          <PriorityBanner priority={priority} />
        </div>
        {report?.emergencyGuidance?.requiresEmergencyRedirect && report.emergencyGuidance.advisoryMessage && (
          <p className="mt-2 w-full text-center type-row-title text-exit">
            {report.emergencyGuidance.advisoryMessage}
          </p>
        )}
        <div className="mt-4 grid w-full grid-cols-2 gap-4.75">
          <ReferenceNumberBox label="QUEUEING NUMBER" value={queueingNumber} />
          <ReferenceNumberBox label="REFERENCE NUMBER" value={referenceNumber} />
          <Button variant="muted" size="popup" onClick={() => void handleCopy()} className="type-button">
            <img src={copyIcon} alt="" className="size-6" />
            {copied ? 'Copied!' : 'Copy Reference'}
          </Button>
          <Button size="popup" onClick={handleTrackStatus} className="type-button">
            <img src={clockIcon} alt="" className="size-6" />
            Track Status
          </Button>
        </div>
        <button
          type="button"
          onClick={handleDone}
          className="mt-5 cursor-pointer type-button text-heading underline decoration-1 underline-offset-6 hover:text-primary"
        >
          DONE • Return to Form
        </button>
      </div>
    </Modal>
  );
}
