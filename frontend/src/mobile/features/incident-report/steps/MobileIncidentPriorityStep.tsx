import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  CATEGORY_BUTTONS,
  CUSTOM_SUB_CATEGORY,
  SUB_CATEGORIES,
  findSubCategory,
  subCategoryOptionLabel,
} from '../../../../data/incidentTriage';
import { useIncidentReportForm } from '../../../../features/incident-report/IncidentReportLayout';
import { reportStepPath } from '../../../../features/incident-report/steps';
import type { IncidentCategory } from '../../../../features/incident-report/types';
import { MobileAutoPriorityCard } from '../components/MobileAutoPriorityCard';
import { MobileCategoryOption } from '../components/MobileCategoryOption';
import { MobileFormField, MobileSelect } from '../components/MobileFormField';
import { MobilePriorityCriteria } from '../components/MobilePriorityCriteria';
import { MobileStepCard } from '../components/MobileStepCard';
import { MobileStepFooter } from '../components/MobileStepFooter';

/**
 * Step 02: Incident & Priority (mobile, Figma 2626:12056 with the Sub Category dropdowns and
 * AUTO-ASSIGNED PRIORITY LEVEL cards). The sub-category sets the priority and SLA, like desktop.
 */
export function MobileIncidentPriorityStep() {
  const navigate = useNavigate();
  const { form, updateForm } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);

  const selectedSub = findSubCategory(form.category, form.subCategory);
  const isCustom = selectedSub?.id === CUSTOM_SUB_CATEGORY;

  const handleSelectCategory = (category: IncidentCategory) => {
    setError(null);
    if (category === form.category) return;
    // Each category has its own sub-categories, so the earlier pick and its priority no longer apply.
    updateForm({ category, subCategory: null, customIssue: '', priority: null, hazardTags: [] });
  };

  const handleSelectSub = (id: string) => {
    const item = findSubCategory(form.category, id);
    if (!item) return;
    setError(null);
    updateForm({ subCategory: item.id, priority: item.priority });
  };

  const handleContinue = () => {
    if (!form.category) {
      setError('Please select an incident category.');
      return;
    }
    if (!selectedSub) {
      setError('Please select the specific incident (sub-category).');
      return;
    }
    if (isCustom && !form.customIssue.trim()) {
      setError('Please type the specific incident or hazard.');
      return;
    }
    setError(null);
    void navigate(reportStepPath('3-1'));
  };

  return (
    <MobileStepCard
      stage={2}
      title="Incident & Priority"
      description="Select the main category and specific sub-category. Priority level and dispatch SLA are calculated automatically."
      footer={
        <MobileStepFooter onBack={() => void navigate(reportStepPath('1'))} onContinue={handleContinue} />
      }
    >
      <div className="flex flex-col gap-5 pt-5">
        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-2.5 px-1 text-mobile-field-label font-bold text-navy">
            Select Incident Category <span className="text-exit">*</span>
          </legend>
          <div className="grid grid-cols-3 gap-1.5">
            {CATEGORY_BUTTONS.map((choice) => (
              <MobileCategoryOption
                key={choice.value}
                value={choice.value}
                label={choice.label}
                icon={choice.icon}
                selected={form.category === choice.value}
                onSelect={handleSelectCategory}
              />
            ))}
          </div>
        </fieldset>
        <MobileFormField label="Select Specific Incident (Sub-Category)" htmlFor="mobile-report-sub-category" required>
          <MobileSelect
            id="mobile-report-sub-category"
            value={form.subCategory}
            disabled={!form.category}
            options={(form.category ? SUB_CATEGORIES[form.category] : []).map((item) => ({
              value: item.id,
              label: subCategoryOptionLabel(item),
            }))}
            placeholder={form.category ? 'Select or Type Specific Incident' : 'Choose a category first'}
            menuHeading="Select or Type Specific Incident"
            onChange={handleSelectSub}
          />
        </MobileFormField>
        {isCustom && (
          <MobileFormField label="Specify Custom Issue" htmlFor="mobile-report-custom-issue" required>
            <textarea
              id="mobile-report-custom-issue"
              value={form.customIssue}
              placeholder="Type the specific incident or hazard here ..."
              onChange={(event) => {
                setError(null);
                updateForm({ customIssue: event.target.value });
              }}
              className="h-mobile-custom-issue w-full resize-none rounded-search border border-field-border bg-white px-5 py-3 text-mobile-field text-navy outline-none placeholder:text-placeholder focus-visible:border-primary"
            />
          </MobileFormField>
        )}
        {selectedSub && <MobileAutoPriorityCard item={selectedSub} />}
        <MobilePriorityCriteria />
      </div>
      {error && (
        <p role="alert" className="mt-3 px-1 text-xs font-semibold text-exit">
          {error}
        </p>
      )}
    </MobileStepCard>
  );
}
