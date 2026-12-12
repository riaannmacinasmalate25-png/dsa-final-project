import { useState } from 'react';
import { addressText } from '../../../lib/fieldRules';
import { useNavigate } from 'react-router';
import { PUROK_OPTIONS } from '../../../data/incidentTriage';
import { useWithBase } from '../../../lib/routeBase';
import { useIncidentReportForm } from '../IncidentReportLayout';
import { LocationDetailsCard } from '../components/LocationDetailsCard';
import { ReportField } from '../components/ReportField';
import { ReportInput } from '../components/ReportInput';
import { ReportSelect } from '../components/ReportSelect';
import { buildLocationText, toDateInputValue, toTimeInputValue } from '../reportFormat';
import { reportStepPath } from '../steps';

/** Step 03.2: Purok, landmark, date and time (Figma: Incident Report - 03.2, 1:13 and 2259:14161). */
export function LocationStep() {
  const navigate = useNavigate();
  const withBase = useWithBase();
  const { form, updateForm, gpsStatus, gpsError, repinGps } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);

  const gpsSummary =
    form.latitude !== null && form.longitude !== null
      ? `GPS: ${form.latitude.toFixed(5)}, ${form.longitude.toFixed(5)}${form.gpsAccuracyMeters !== null ? ` (±${form.gpsAccuracyMeters}m)` : ''}`
      : gpsStatus === 'locating'
        ? 'Acquiring GPS coordinates...'
        : gpsError || 'GPS not pinned';

  const updateLocation = (patch: { purok?: string; street?: string }) => {
    setError(null);
    const purok = patch.purok ?? form.purok;
    const street = patch.street ?? form.street;
    updateForm({ ...patch, locationText: buildLocationText(purok, street) });
  };

  const handleContinue = () => {
    if (!form.purok) {
      setError('Please choose the Purok / Zone.');
      return;
    }
    const streetProblem = addressText('Street / landmark').error(form.street, { required: true });
    if (streetProblem) {
      setError(streetProblem);
      return;
    }
    if (!toDateInputValue(form.dateObserved) || !toTimeInputValue(form.timeObserved)) {
      setError('Please enter the date and time observed.');
      return;
    }
    setError(null);
    void navigate(withBase(reportStepPath('3-3')));
  };

  return (
    <LocationDetailsCard onBack={() => void navigate(withBase(reportStepPath('3-1')))} onContinue={handleContinue}>
      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-placeholder">{gpsSummary}</span>
        <button
          type="button"
          onClick={repinGps}
          className="cursor-pointer rounded-pill border border-primary/40 bg-white px-3 py-0.5 text-xs font-bold text-primary hover:bg-primary/5"
        >
          {gpsStatus === 'locating' ? 'Pinning...' : 'Re-pin GPS'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-x-form-col gap-y-form-row">
        <ReportField label="Purok / Zone" htmlFor="report-purok" required>
          <ReportSelect
            id="report-purok"
            value={form.purok || null}
            options={PUROK_OPTIONS.map((value) => ({ value, label: value }))}
            placeholder="Choose your Purok"
            onChange={(purok) => updateLocation({ purok })}
          />
        </ReportField>
        <ReportField label="Street / Nearest Landmark" htmlFor="report-street" required>
          <ReportInput
            id="report-street"
            placeholder="ex. Rizal Street, near the barangay gate"
            value={form.street}
            onChange={(street) => updateLocation({ street: addressText().format(street) })}
          />
        </ReportField>
        <ReportField label="Date Observed" htmlFor="report-date" required>
          <ReportInput
            id="report-date"
            type="date"
            value={toDateInputValue(form.dateObserved)}
            onChange={(dateObserved) => {
              setError(null);
              updateForm({ dateObserved });
            }}
          />
        </ReportField>
        <ReportField label="Time Observed" htmlFor="report-time" required>
          <ReportInput
            id="report-time"
            type="time"
            value={toTimeInputValue(form.timeObserved)}
            onChange={(timeObserved) => {
              setError(null);
              updateForm({ timeObserved });
            }}
          />
        </ReportField>
      </div>
      {error && (
        <p role="alert" className="type-row-title text-exit">
          {error}
        </p>
      )}
    </LocationDetailsCard>
  );
}
