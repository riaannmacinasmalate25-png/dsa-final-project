import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AUTO_INSERT_TAGS } from '../../../../data/incidentTriage';
import { useIncidentReportForm } from '../../../../features/incident-report/IncidentReportLayout';
import { appendToDescription } from '../../../../features/incident-report/reportFormat';
import { reportStepPath } from '../../../../features/incident-report/steps';
import { MobileLocationDetailsCard } from '../components/MobileLocationDetailsCard';

const BOX =
  'w-full rounded-search border border-mobile-notes-border bg-card px-3.5 text-mobile-field text-navy outline-none placeholder:text-placeholder focus-visible:border-primary';

function RequiredMark() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-3.5 text-exit">
      *
    </span>
  );
}

/** Step 03.3: Incident Details & Hazards (mobile, Figma 2637:18087 with the <CATEGORY> - Auto-insert tags). */
export function MobileDetailsStep() {
  const navigate = useNavigate();
  const { form, updateForm } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);
  const category = form.category ?? 'other';
  const tags = AUTO_INSERT_TAGS[category];

  const insertTag = (tag: string) => {
    setError(null);
    updateForm({
      description: appendToDescription(form.description, tag),
      hazardTags: form.hazardTags.includes(tag) ? form.hazardTags : [...form.hazardTags, tag],
    });
  };

  const handleContinue = () => {
    if (!form.description.trim()) {
      setError('Please describe what happened before continuing.');
      return;
    }
    const people = Number.parseInt(form.estimatedAffectedPeople, 10);
    if (!Number.isFinite(people) || people < 0) {
      setError('Please enter the estimated number of people affected.');
      return;
    }
    setError(null);
    void navigate(reportStepPath('3-4'));
  };

  return (
    <MobileLocationDetailsCard onBack={() => void navigate(reportStepPath('3-2'))} onContinue={handleContinue}>
      <div className="mt-2 px-1">
        <h2 className="text-mobile-field-label font-bold text-navy">Incident Details &amp; Hazards</h2>
        <p className="text-xs text-placeholder">(Tap tags to auto-insert into description)</p>
        <p className="text-right text-xs font-extrabold text-primary">Matched to: {category.toUpperCase()}</p>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-1.5 gap-y-2 px-1">
        {tags.map((tag) => {
          const selected = form.hazardTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={selected}
              onClick={() => insertTag(tag)}
              className={`flex h-7.5 cursor-pointer items-center gap-1.5 rounded-pill border px-2.5 text-xs transition ${
                selected
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-field-border bg-white text-black hover:border-primary/60'
              }`}
            >
              <span aria-hidden="true">{selected ? '✓' : '+'}</span>
              {tag}
            </button>
          );
        })}
      </div>
      <div className="relative mt-3.5">
        <textarea
          required
          aria-label="Describe what happened, visible hazards, and estimated number of people affected (required)"
          value={form.description}
          onChange={(event) => {
            setError(null);
            updateForm({ description: event.target.value });
          }}
          placeholder="Describe what happened, visible hazards, and estimated number of people affected."
          className={`${BOX} h-mobile-notes resize-none py-3 pr-7`}
        />
        <RequiredMark />
      </div>
      <input
        type="text"
        aria-label="Visible hazards (optional)"
        value={form.visibleHazards}
        onChange={(event) => updateForm({ visibleHazards: event.target.value })}
        placeholder="Visible hazards (Optional)"
        className={`${BOX} mt-2.5 h-12.5`}
      />
      <div className="relative mt-2.5">
        <input
          type="number"
          min={0}
          inputMode="numeric"
          required
          aria-label="People affected (required)"
          value={form.estimatedAffectedPeople}
          onChange={(event) => {
            setError(null);
            updateForm({ estimatedAffectedPeople: event.target.value });
          }}
          placeholder="People Affected"
          className={`${BOX} h-12.5 pr-7`}
        />
        <RequiredMark />
      </div>
      {error && (
        <p role="alert" className="mt-2.5 px-1 text-xs font-semibold text-exit">
          {error}
        </p>
      )}
    </MobileLocationDetailsCard>
  );
}
