import { useState } from 'react';
import { useNavigate } from 'react-router';
import { PUROK_OPTIONS } from '../../../../data/incidentTriage';
import { useIncidentReportForm } from '../../../../features/incident-report/IncidentReportLayout';
import { buildLocationText, toDateInputValue, toTimeInputValue } from '../../../../features/incident-report/reportFormat';
import { reportStepPath } from '../../../../features/incident-report/steps';
import { MobileAuthoritiesPrompt } from '../components/MobileAuthoritiesPrompt';
import { MobileFormField, MobileInput, MobileSelect } from '../components/MobileFormField';
import { MobileLocationDetailsCard } from '../components/MobileLocationDetailsCard';

/** Step 03.2: Purok, street / landmark, date and time (mobile, Figma 1399:7217 / 2637:12613), like desktop. */
export function MobileLocationStep() {
  const navigate = useNavigate();
  const { form, updateForm, gpsStatus, gpsError, repinGps } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);

  const gpsSummary =
    form.latitude !== null && form.longitude !== null
      ? `GPS: ${form.latitude.toFixed(4)}, ${form.longitude.toFixed(4)}`
      : gpsStatus === 'locating'
        ? 'Pinning GPS...'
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
    if (!form.street.trim()) {
      setError('Please enter the street or nearest landmark.');
      return;
    }
    if (!toDateInputValue(form.dateObserved) || !toTimeInputValue(form.timeObserved)) {
      setError('Please enter the date and time observed.');
      return;
    }
    setError(null);
    void navigate(reportStepPath('3-3'));
  };

  return (
    <MobileLocationDetailsCard onBack={() => void navigate(reportStepPath('3-1'))} onContinue={handleContinue}>
      <div className="mt-3">
        <MobileAuthoritiesPrompt
          notified={form.authoritiesNotified}
          onChange={(authoritiesNotified) => updateForm({ authoritiesNotified })}
        />
      </div>
      <div className="mt-4 flex flex-col gap-4 px-1.5">
        <MobileFormField label="Purok / Zone" htmlFor="mobile-report-purok" required>
          <MobileSelect
            id="mobile-report-purok"
            value={form.purok || null}
            options={PUROK_OPTIONS.map((value) => ({ value, label: value }))}
            placeholder="Choose your Purok"
            onChange={(purok) => updateLocation({ purok })}
          />
        </MobileFormField>
        <MobileFormField label="Street / Nearest Landmark" htmlFor="mobile-report-street" required>
          <MobileInput
            id="mobile-report-street"
            placeholder="ex. Rizal Street, near the barangay gate"
            value={form.street}
            onChange={(street) => updateLocation({ street })}
          />
        </MobileFormField>
        <MobileFormField label="Date Observed" htmlFor="mobile-report-date" required>
          <MobileInput
            id="mobile-report-date"
            type="date"
            value={toDateInputValue(form.dateObserved)}
            onChange={(dateObserved) => {
              setError(null);
              updateForm({ dateObserved });
            }}
          />
        </MobileFormField>
        <MobileFormField label="Time Observed" htmlFor="mobile-report-time" required>
          <MobileInput
            id="mobile-report-time"
            type="time"
            value={toTimeInputValue(form.timeObserved)}
            onChange={(timeObserved) => {
              setError(null);
              updateForm({ timeObserved });
            }}
          />
        </MobileFormField>
        <div className="flex items-center justify-between gap-2">
          <span className="text-2xs font-semibold text-placeholder">{gpsSummary}</span>
          <button
            type="button"
            onClick={repinGps}
            className="cursor-pointer rounded-pill border border-primary/40 bg-white px-2.5 py-0.5 text-2xs font-bold text-primary"
          >
            {gpsStatus === 'locating' ? 'Pinning...' : 'Re-pin GPS'}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 px-1.5 text-xs font-semibold text-exit">
          {error}
        </p>
      )}
    </MobileLocationDetailsCard>
  );
}
