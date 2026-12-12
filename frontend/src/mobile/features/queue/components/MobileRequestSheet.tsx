import closeIcon from '../../../../assets/close.svg';
import fileUploadIcon from '../../../../assets/queue/file-upload.png';
import uploadIcon from '../../../../assets/queue/upload-id.svg';
import { VULNERABILITIES } from '../../../../data/queue';
import { FilePicker } from '../../../../features/queue/components/FilePicker';
import { RequiredMark } from '../../../../features/queue/components/RequiredMark';
import { describeFile } from '../../../../features/queue/requestValidation';
import { useReliefRequestForm } from '../../../../features/queue/useReliefRequestForm';
import type { SubmitResult } from '../../../../services/reliefRequests';
import { MobileBottomSheet } from './MobileBottomSheet';
import { MobileRequestField } from './MobileRequestField';

interface MobileRequestSheetProps {
  onCancel: () => void;
  /** Called with the saved request (reference number, queue number, priority). */
  onSubmit: (result: SubmitResult) => void;
  /** Called when registration closed or the batch filled up while the sheet was open. */
  onUnavailable: (reason: 'closed' | 'full') => void;
}

/**
 * "Request Relief Goods/ Queue Number" sheet (Figma 1110:5231). Same fields, checks, ID uploads,
 * duplicate checks and submission as the desktop popup (useReliefRequestForm).
 */
export function MobileRequestSheet({ onCancel, onSubmit, onUnavailable }: MobileRequestSheetProps) {
  const {
    form,
    errors,
    formError,
    submitting,
    priorityPreview,
    setText,
    blur,
    toggleVulnerability,
    setVulnerabilityFile,
    setValidId,
    handleSubmit,
  } = useReliefRequestForm({ onSubmit, onUnavailable });

  return (
    <MobileBottomSheet labelledBy="mobile-request-title" onClose={onCancel}>
      {(close) => (
        <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-col overflow-y-auto px-5 pt-6 pb-3.75 font-display">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="m-btn-icon absolute top-7 right-5.5 cursor-pointer border border-panel-grey bg-white active:bg-request-placeholder"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
          <span className="mx-auto mt-6.25 flex h-6 w-34 items-center justify-center rounded-md bg-status-dispatched/27 text-mobile-caption font-bold text-request-chip-ink">
            RESIDENT VERIFICATION
          </span>
          <h2 id="mobile-request-title" className="mt-2.5 text-center text-balance text-black m-type-page-title">
            Request Relief Goods/ Queue Number
          </h2>
          <p className="text-center text-mobile-caption text-request-muted">
            Please fill out your details to request relief goods and receive queue number.
          </p>
          <p className="mt-1.5 flex min-h-8.75 items-center rounded-lg bg-request-note py-1 px-3.5 text-mobile-footnote text-request-note-ink">
            <span>
              <strong className="mr-1 font-bold">Note:</strong> Only one (1) representative per household is authorized to
              request relief goods.
            </span>
          </p>

          <div className="mt-4.5 flex flex-col gap-4">
            <div className="grid grid-cols-[1fr_3.75rem] gap-1.5">
              <MobileRequestField
                name="firstName"
                label="First Name"
                required
                placeholder="e.g., Juan"
                autoComplete="given-name"
                maxLength={50}
                value={form.firstName}
                onChange={(value) => setText('firstName', value)}
                onBlur={() => blur('firstName')}
                error={errors.firstName}
              />
              <MobileRequestField
                name="middleInitial"
                label="M.I."
                placeholder="D"
                autoComplete="additional-name"
                maxLength={2}
                value={form.middleInitial}
                onChange={(value) => setText('middleInitial', value.replace(/[^\p{L}.]/gu, '').toUpperCase())}
                onBlur={() => blur('middleInitial')}
                error={errors.middleInitial}
              />
            </div>
            <MobileRequestField
              name="lastName"
              label="Last Name"
              required
              placeholder="e.g., Dela Cruz"
              autoComplete="family-name"
              maxLength={50}
              value={form.lastName}
              onChange={(value) => setText('lastName', value)}
              onBlur={() => blur('lastName')}
              error={errors.lastName}
            />
            {errors.name && (
              <p role="alert" className="-mt-2 ml-3.5 text-mobile-caption leading-tight text-priority-high-border">
                {errors.name}
              </p>
            )}
            <MobileRequestField
              name="contactNumber"
              label="Contact Number"
              placeholder="09XX-XXX-XXXX"
              inputMode="tel"
              autoComplete="tel"
              maxLength={16}
              value={form.contactNumber}
              onChange={(value) => setText('contactNumber', value.replace(/[^\d+\s-]/g, ''))}
              onBlur={() => blur('contactNumber')}
              error={errors.contactNumber}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <MobileRequestField
                name="age"
                label="Age"
                required
                placeholder="e.g., 25"
                inputMode="numeric"
                maxLength={3}
                value={form.age}
                onChange={(value) => setText('age', value.replace(/\D/g, ''))}
                onBlur={() => blur('age')}
                error={errors.age}
              />
              <MobileRequestField
                name="householdSize"
                label="Household Size"
                required
                placeholder="e.g., 4"
                inputMode="numeric"
                maxLength={2}
                value={form.householdSize}
                onChange={(value) => setText('householdSize', value.replace(/\D/g, ''))}
                onBlur={() => blur('householdSize')}
                error={errors.householdSize}
              />
            </div>
          </div>

          <p className="mt-5.5 ml-3.5 flex items-baseline justify-between pr-1 text-xs leading-[13px] text-black">
            <span>
              Household Vulnerabilities <span className="text-request-optional">(Optional)</span>
            </span>
            <span className="text-mobile-caption text-request-muted">
              Priority: <b className="text-black">{priorityPreview}</b>
            </span>
          </p>
          <fieldset className="mt-0.5 grid grid-cols-[minmax(0,159px)_minmax(0,1fr)] gap-x-2 gap-y-6 rounded-lg border border-black/34 px-4.25 pt-4.25 pb-5.75">
            <legend className="sr-only">Household Vulnerabilities</legend>
            {VULNERABILITIES.map((option) => {
              const checked = form.vulnerabilities.has(option.id);
              const file = form.vulnerabilityFiles[option.id];
              const error = errors[`file-${option.id}`];
              return (
                <div key={option.id} className="flex min-w-0 flex-col">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => toggleVulnerability(option.id, event.target.checked)}
                      className="size-5.5 shrink-0 cursor-pointer appearance-none rounded-sm border border-field-border bg-white checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-primary"
                    />
                    <span className="text-sm leading-tight text-black">{option.label}</span>
                  </label>
                  {checked && (
                    <div className="mt-1 ml-8 flex min-w-0 flex-col">
                      <span className="text-mobile-caption text-black">{option.hint}</span>
                      {file ? (
                        <span className="flex min-w-0 items-center gap-1.5 text-mobile-caption text-black">
                          <span className="min-w-0 truncate" title={file.name}>
                            {describeFile(file)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setVulnerabilityFile(option.id, null)}
                            className="shrink-0 cursor-pointer font-bold text-primary"
                          >
                            Remove
                          </button>
                        </span>
                      ) : (
                        <FilePicker label={option.upload} onPick={(picked) => setVulnerabilityFile(option.id, picked)}>
                          {(open) => (
                            <button
                              type="button"
                              onClick={open}
                              className="flex cursor-pointer items-center gap-1 text-mobile-caption font-bold text-black hover:underline"
                            >
                              <img src={fileUploadIcon} alt="" className="size-3.75" />
                              {option.upload}
                            </button>
                          )}
                        </FilePicker>
                      )}
                      {error && (
                        <span role="alert" className="text-mobile-caption leading-tight text-priority-high-border">
                          {error}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </fieldset>

          <div className="mt-5 flex flex-col">
            <span className="ml-3.5 text-xs leading-[13px] text-black">
              Upload proof of Valid ID
              <RequiredMark />
            </span>
            <FilePicker label="Upload proof of Valid ID" onPick={setValidId}>
              {(open) => (
                <button
                  type="button"
                  onClick={open}
                  className={`mt-1 flex h-28 w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-dropzone px-3 ${
                    errors.validId ? 'border-priority-high-border' : 'border-primary/57'
                  }`}
                >
                  <img src={uploadIcon} alt="" className="size-9" />
                  <span className="mt-1.5 max-w-full truncate text-sm font-bold text-black">
                    {form.validId ? describeFile(form.validId) : 'Tap to upload Valid ID'}
                  </span>
                  <span className="text-mobile-caption text-request-hint">
                    {form.validId ? 'Tap to choose a different file' : 'Barangay ID, PhilSys, Voter’s ID… (JPG, PNG, PDF · max 5 MB)'}
                  </span>
                </button>
              )}
            </FilePicker>
            {errors.validId && (
              <span role="alert" className="mt-1 ml-3.5 text-mobile-caption text-priority-high-border">
                {errors.validId}
              </span>
            )}
          </div>

          {formError && (
            <p role="alert" className="mt-4 rounded-lg border border-priority-high-border bg-priority-high/40 px-3 py-2 text-xs text-navy">
              {formError}
            </p>
          )}

          <div className="mt-5.75 flex shrink-0 gap-3 border-t border-panel-grey px-4 pt-4.25">
            <button
              type="button"
              onClick={close}
              className="m-btn min-w-0 flex-1 basis-0 cursor-pointer border border-request-border bg-white text-black shadow-raised transition hover:bg-mobile-cancel-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="m-btn min-w-0 flex-1 basis-0 cursor-pointer bg-primary text-white shadow-raised transition hover:bg-navy disabled:cursor-wait disabled:opacity-70"
            >
              {submitting ? 'Submitting…' : 'Submit Request'}
            </button>
          </div>
        </form>
      )}
    </MobileBottomSheet>
  );
}
