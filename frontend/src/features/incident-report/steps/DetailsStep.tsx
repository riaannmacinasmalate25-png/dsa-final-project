import { useState } from 'react';
import { formatNumberInput, freeText } from '../../../lib/fieldRules';
import { useNavigate } from 'react-router';
import { AUTO_INSERT_TAGS } from '../../../data/incidentTriage';
import { useWithBase } from '../../../lib/routeBase';
import { useIncidentReportForm } from '../IncidentReportLayout';
import { HazardTag } from '../components/HazardTag';
import { LocationDetailsCard } from '../components/LocationDetailsCard';
import { appendToDescription, removeFromDescription } from '../reportFormat';
import { reportStepPath } from '../steps';

const FIELD =
  'w-full rounded-field border border-field-border bg-white type-input outline-none focus-visible:border-primary';

/** Step 03.3: Incident Details & Hazards (Figma: Incident Report - 03.3, 1:17 with the <CATEGORY> - Auto-insert tags). */
export function DetailsStep() {
  const navigate = useNavigate();
  const withBase = useWithBase();
  const { form, updateForm } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);
  const category = form.category ?? 'other';
  const tags = AUTO_INSERT_TAGS[category];

  const toggleTag = (tag: string) => {
    setError(null);
    const exists = form.hazardTags.includes(tag);
    updateForm({
      description: exists ? removeFromDescription(form.description, tag) : appendToDescription(form.description, tag),
      hazardTags: exists ? form.hazardTags.filter((item) => item !== tag) : [...form.hazardTags, tag],
    });
  };

  const handleContinue = () => {
    if (!form.description.trim()) {
      setError('Please describe what happened before continuing.');
      return;
    }
    const textProblem = freeText('Description').error(form.description, { max: 2000 }) ?? freeText('Visible hazards').error(form.visibleHazards, { max: 300 });
    if (textProblem) {
      setError(textProblem);
      return;
    }
    const people = Number.parseInt(form.estimatedAffectedPeople, 10);
    if (!Number.isFinite(people) || people < 0 || people > 100_000) {
      setError('Please enter the estimated number of people affected.');
      return;
    }
    setError(null);
    void navigate(withBase(reportStepPath('3-4')));
  };

  return (
    <LocationDetailsCard onBack={() => void navigate(withBase(reportStepPath('3-2')))} onContinue={handleContinue}>
      <div className="flex flex-col gap-field-label">
      <div className="flex items-baseline gap-1.5">
        <h3 className="type-card-title">Incident Details &amp; Hazards</h3>
        <span className="type-caption text-placeholder">(Tap tags to auto-insert into description)</span>
        <span className="ml-auto type-eyebrow text-primary">
          Matched to: {category.toUpperCase()}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <HazardTag key={tag} label={tag} selected={form.hazardTags.includes(tag)} onClick={() => toggleTag(tag)} />
        ))}
      </div>
      </div>
      <div className="relative">
        <textarea
          aria-label="Describe what happened, visible hazards, and estimated number of people affected (required)"
          required
          value={form.description}
          onChange={(event) => {
            setError(null);
            updateForm({ description: freeText().format(event.target.value).slice(0, 2000) });
          }}
          placeholder="Describe what happened, visible hazards, and estimated number of people affected."
          className={`${FIELD} h-48 resize-none px-control-x py-control-y`}
        />
        <span aria-hidden="true" className="absolute top-3 right-4 text-exit">
          *
        </span>
      </div>
      <div className="grid grid-cols-[1fr_200px] gap-form-col">
        <input
          type="text"
          aria-label="Visible hazards (optional)"
          value={form.visibleHazards}
          onChange={(event) => updateForm({ visibleHazards: freeText().format(event.target.value).slice(0, 300) })}
          placeholder="Visible hazards (Optional)"
          className={`${FIELD} h-control px-control-x py-control-y`}
        />
        <div className="relative">
          <input
            type="number"
            min={0}
            required
            aria-label="People affected (required)"
            value={form.estimatedAffectedPeople}
            onChange={(event) => {
              setError(null);
              updateForm({ estimatedAffectedPeople: formatNumberInput(event.target.value).slice(0, 6) });
            }}
            placeholder="People Affected"
            className={`${FIELD} h-control pr-control-icon pl-control-x`}
          />
          <span aria-hidden="true" className="absolute top-3 right-4 text-exit">
            *
          </span>
        </div>
      </div>
      {error && (
        <p role="alert" className="type-row-title text-exit">
          {error}
        </p>
      )}
    </LocationDetailsCard>
  );
}
