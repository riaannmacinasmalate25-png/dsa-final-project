import { useState } from 'react';
import { thingName } from '../../../lib/fieldRules';
import { useNavigate } from 'react-router';
import { Button } from '../../../components/Button';
import { Modal } from '../../../components/Modal';
import {
  CATEGORY_BUTTONS,
  CUSTOM_SUB_CATEGORY,
  SUB_CATEGORIES,
  findSubCategory,
  subCategoryOptionLabel,
} from '../../../data/incidentTriage';
import { ROUTES } from '../../../routes';
import { useWithBase } from '../../../lib/routeBase';
import { saveIncidentReturnTo, useIncidentReportForm } from '../IncidentReportLayout';
import { AutoPriorityCard } from '../components/AutoPriorityCard';
import { CategoryOption } from '../components/CategoryOption';
import { PriorityCriteria } from '../components/PriorityCriteria';
import { ReportField } from '../components/ReportField';
import { ReportInput } from '../components/ReportInput';
import { ReportSelect } from '../components/ReportSelect';
import { StepCard } from '../components/StepCard';
import { StepFooter } from '../components/StepFooter';
import { reportStepPath } from '../steps';
import type { IncidentCategory } from '../types';

/**
 * Step 02: Incident & Priority (Figma: Incident Report - 02, 643:1557 with 2138:19406 / 2066:17641).
 * The sub-category sets the priority and SLA; "Other / Specify Issue" asks for a custom issue and defaults to P3.
 */
export function IncidentPriorityStep() {
  const navigate = useNavigate();
  const withBase = useWithBase();
  const { form, updateForm } = useIncidentReportForm();
  const [error, setError] = useState<string | null>(null);
  const [showCriticalAlert, setShowCriticalAlert] = useState(false);

  const selectedSub = findSubCategory(form.category, form.subCategory);
  const isCustom = selectedSub?.id === CUSTOM_SUB_CATEGORY;

  const handleSelectCategory = (category: IncidentCategory) => {
    setError(null);
    if (category === form.category) return;
    // A new category has its own sub-category list, so the earlier pick (and its priority) no longer applies.
    updateForm({ category, subCategory: null, customIssue: '', priority: null, hazardTags: [] });
  };

  const handleSelectSub = (id: string) => {
    const item = findSubCategory(form.category, id);
    if (!item) return;
    setError(null);
    updateForm({ subCategory: item.id, priority: item.priority });
    if (item.priority === 'critical') setShowCriticalAlert(true);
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
    void navigate(withBase(reportStepPath('3-1')));
  };

  const isCallHotlineCategory =
    form.category === 'crime' || form.category === 'medical' || form.category === 'other' || form.category === null;

  return (
    <>
      <StepCard
        stage={2}
        title="Incident & Priority"
        description="Select the main category and specific sub-category. Priority level and dispatch SLA are calculated automatically."
        footer={
          <StepFooter
            divider
            onBack={() => void navigate(withBase(reportStepPath('1')))}
            onContinue={handleContinue}
          />
        }
      >
        <fieldset className="flex flex-col gap-field-label">
          <legend className="flex gap-1 type-label">
            Select Incident Category <span className="text-exit">*</span>
          </legend>
          <div className="grid grid-cols-3 gap-form-col">
            {CATEGORY_BUTTONS.map((choice) => (
              <CategoryOption
                key={choice.value}
                label={choice.label}
                icon={choice.icon}
                selected={form.category === choice.value}
                onSelect={() => handleSelectCategory(choice.value)}
              />
            ))}
          </div>
        </fieldset>
        <ReportField label="Select Specific Incident (Sub-Category)" htmlFor="report-sub-category" required>
          <ReportSelect
            id="report-sub-category"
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
        </ReportField>
        {isCustom && (
          <ReportField label="Specify Custom Issue" htmlFor="report-custom-issue" required>
            <ReportInput
              id="report-custom-issue"
              placeholder="Type the specific incident or hazard here ..."
              value={form.customIssue}
              onChange={(customIssue) => {
                setError(null);
                updateForm({ customIssue: thingName().format(customIssue).slice(0, 120) });
              }}
            />
          </ReportField>
        )}
        {selectedSub && (
          <AutoPriorityCard item={selectedSub} />
        )}
        <PriorityCriteria />
        {error && (
          <p role="alert" className="type-row-title text-exit">
            {error}
          </p>
        )}
      </StepCard>

      {showCriticalAlert && (
        <Modal onClose={() => setShowCriticalAlert(false)} labelledBy="critical-alert-title">
          <div className="flex w-popup flex-col rounded-popup bg-white p-8 shadow-modal">
            <h2 id="critical-alert-title" className="font-heading text-card-title text-exit">
              Critical (Priority 1) Emergency Guidance
            </h2>
            <p className="mt-2 type-body text-navy">
              {isCallHotlineCategory
                ? 'For life-threatening Crime, Medical, or urgent emergencies, call the Primary Hotline immediately. If unanswered, try the fallback emergency lines below.'
                : 'For Critical Fire, Rescue, or Utility emergencies, check Disaster Safeway for immediate evacuation facilities and emergency hotlines.'}
            </p>
            <div className="mt-4 flex flex-col gap-2 rounded-card border border-banner-critical-line/60 bg-banner-critical/30 p-4 text-sm font-bold text-navy">
              <span>Primary Hotline: 911 / 0920-555-0102 (Legazpi City DRRMO)</span>
              <span>Fallback 1 (PNP): (052) 480-2222 / 0998-598-5952</span>
              <span>Fallback 2 (BFP): (052) 480-3333 / 0917-123-4567</span>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  const returnTo = withBase(reportStepPath('2'));
                  saveIncidentReturnTo(returnTo);
                  setShowCriticalAlert(false);
                  void navigate(withBase(isCallHotlineCategory ? ROUTES.hotlines : ROUTES.evacuation), {
                    state: { returnTo },
                  });
                }}
              >
                {isCallHotlineCategory ? 'Open Emergency Hotlines' : 'Open Disaster Safeway'}
              </Button>
              <Button
                className="ml-auto"
                onClick={() => {
                  setShowCriticalAlert(false);
                  if (form.category) {
                    void navigate(withBase(reportStepPath('3-1')));
                  }
                }}
              >
                Continue Submitting GPS &amp; Evidence Details
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
