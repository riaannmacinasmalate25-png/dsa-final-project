import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../../../../components/Modal';
import { ApiError } from '../../../../../services/api';
import {
  fetchReliefBundleOptions,
  saveBatchConfig,
  type DistributionDto,
  type ReliefBundleOptionDto,
} from '../../../../../services/adminQueue';
import chevronIcon from '../../../../../assets/admin/queue/relief/chevron-down.svg';
import { ModalHeader } from './ModalHeader';
import { addressText } from '../../../../../lib/fieldRules';

const TITLE_ID = 'rq-edit-stock-title';

type Field = 'date' | 'time' | 'location' | 'capacity' | 'bundleId';

interface EditStockScheduleModalProps {
  distribution: DistributionDto;
  /** Packs already handed out in this batch; Remaining = Total − claimed. */
  claimed: number;
  onSaved: () => void;
  onClose: () => void;
}

const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/**
 * Edit Stock & Schedule (Figma 2252:17518): distribution date and time, location, and the batch's
 * total relief packs, plus the Inventory bundle the batch gives out (each claimed household takes one
 * ready bundle from Inventory > Bundles, so the total can't be more than the bundles that are ready).
 * Remaining packs follow from the total minus packs claimed, so that box is read-only.
 * Checked here and again on the server; date, time and location are what households see in the public queue.
 */
export function EditStockScheduleModal({ distribution, claimed, onSaved, onClose }: EditStockScheduleModalProps) {
  const registered = distribution.registered ?? 0;
  const [date, setDate] = useState(distribution.date ?? '');
  const [time, setTime] = useState(distribution.time ? distribution.time.slice(0, 5) : '');
  const [location, setLocation] = useState(distribution.location ?? '');
  const [capacity, setCapacity] = useState(distribution.capacity != null ? String(distribution.capacity) : '');
  const [bundleId, setBundleId] = useState(distribution.bundleId != null ? String(distribution.bundleId) : '');
  const [bundles, setBundles] = useState<ReliefBundleOptionDto[] | null>(null);
  const [bundlesFailed, setBundlesFailed] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  useEffect(() => {
    const controller = new AbortController();
    fetchReliefBundleOptions(controller.signal)
      .then((list) => {
        setBundles(list);
        // Nothing chosen yet: suggest the bundle with the most ready kits.
        setBundleId((current) => (current || list.length === 0 ? current : String(list.reduce((a, b) => (b.ready > a.ready ? b : a)).id)));
      })
      .catch(() => {
        if (!controller.signal.aborted) setBundlesFailed(true);
      });
    return () => controller.abort();
  }, []);
  const chosen = bundles?.find((b) => String(b.id) === bundleId) ?? null;
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const total = Number(capacity);
  const remaining = capacity.trim() && Number.isFinite(total) ? Math.max(0, total - claimed) : '';

  const validate = () => {
    const found: Partial<Record<Field, string>> = {};
    if (!date) found.date = 'Distribution date is required.';
    if (time && !/^\d{2}:\d{2}$/.test(time)) found.time = 'Enter a valid time.';
    const siteProblem = addressText('Location').error(location, { required: true, max: 120 });
    if (siteProblem) found.location = siteProblem;
    if (!capacity.trim()) found.capacity = 'Total relief packs is required.';
    else if (!/^\d+$/.test(capacity.trim()) || total < 1 || total > 100_000) found.capacity = 'Enter a whole number from 1 to 100,000.';
    else if (total < registered) found.capacity = `${registered} households are registered in this batch, so the total can't be lower.`;
    else if (chosen && total > chosen.ready + claimed)
      found.capacity = `Only ${chosen.ready} ready "${chosen.name}" bundles are left${claimed ? ` (+${claimed} given out)` : ''}, so the total can be at most ${chosen.ready + claimed}.`;
    if (!bundleId) found.bundleId = 'Choose which relief bundle this batch gives out.';
    return found;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>, close: () => void) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    try {
      await saveBatchConfig({ date, time, location: location.trim(), capacity: total, bundleId: Number(bundleId) });
      onSaved();
      close();
    } catch (error) {
      const body = (error instanceof ApiError ? error.body : null) as { message?: string; errors?: Partial<Record<Field, string>> } | null;
      setErrors(body?.errors ?? {});
      setFormError(body?.message ?? "Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const box = (field?: Field) =>
    `mt-2 h-10.25 w-full rounded-[10px] border-[0.5px] bg-rq-field px-4 font-heading text-button font-medium text-navy outline-none focus:border-primary ${
      field && errors[field] ? 'border-aq-high-title' : 'border-rq-field-border'
    }`;
  const label = 'flex flex-col font-heading text-label font-medium text-navy';
  const message = (field: Field) =>
    errors[field] && (
      <span role="alert" className="mt-1 text-caption text-aq-high-title">
        {errors[field]}
      </span>
    );

  return (
    <Modal onClose={onClose} labelledBy={TITLE_ID} contained closeOnBackdrop tinted>
      {(close) => (
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(event, close)}
          className="w-122.5 rounded-[21px] bg-white shadow-raised"
        >
          <ModalHeader id={TITLE_ID} title="Edit Stock & Schedule" subtitle="Update relief pack, stock, distribution date & location" onClose={close} />
          <div className="grid grid-cols-2 gap-x-3.75 gap-y-4 px-9 pt-7">
            <label className={label}>
              Distribution Date
              <input type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} className={box('date')} />
              {message('date')}
            </label>
            <label className={label}>
              Distribution Time
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={box('time')} />
              {message('time')}
            </label>
            <label className={`col-span-2 ${label}`}>
              Location
              <input
                type="text"
                maxLength={120}
                placeholder="e.g. Brgy. Covered Court"
                value={location}
                onChange={(e) => setLocation(addressText().format(e.target.value))}
                className={box('location')}
              />
              {message('location')}
            </label>
            <label className={`col-span-2 ${label}`}>
              Relief Bundle (from Inventory)
              <span className="relative">
                <select
                  value={bundleId}
                  onChange={(e) => setBundleId(e.target.value)}
                  disabled={bundles === null}
                  className={`${box('bundleId')} cursor-pointer appearance-none pr-9 disabled:cursor-wait`}
                >
                  {bundles === null && <option value="">{bundlesFailed ? "Couldn't load bundles" : 'Loading bundles…'}</option>}
                  {bundles !== null && <option value="">{bundles.length === 0 ? 'No bundles in Inventory yet' : 'Choose a bundle'}</option>}
                  {bundles?.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} · {b.ready.toLocaleString('en-US')} ready
                    </option>
                  ))}
                </select>
                <img src={chevronIcon} alt="" width={10} height={6} className="pointer-events-none absolute top-6 right-4" />
              </span>
              {message('bundleId') ?? (
                <span className="mt-1 text-caption text-rq-cancel-ink">Each household marked as claimed takes one ready bundle from Inventory &gt; Bundles.</span>
              )}
            </label>
            <label className={label}>
              Remaining Relief Packs
              <input type="text" readOnly tabIndex={-1} value={remaining} aria-describedby="rq-remaining-hint" className={`${box()} cursor-default`} />
              <span id="rq-remaining-hint" className="mt-1 text-caption text-rq-cancel-ink">
                Total minus {claimed} claimed
              </span>
            </label>
            <label className={label}>
              Total Relief Packs
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value.replace(/\D/g, ''))}
                className={box('capacity')}
              />
              {message('capacity') ??
                (chosen && (
                  <span className="mt-1 text-caption text-rq-cancel-ink">
                    Max {(chosen.ready + claimed).toLocaleString('en-US')} ({chosen.ready.toLocaleString('en-US')} ready)
                  </span>
                ))}
            </label>
          </div>

          {formError && (
            <p role="alert" className="mx-9 mt-4 rounded-md border border-aq-high-border bg-aq-high/40 px-3 py-2 text-subtitle text-black">
              {formError}
            </p>
          )}

          <footer className="flex justify-end gap-2 px-9 pt-6 pb-7">
            <button
              type="button"
              onClick={close}
              className="h-8.75 cursor-pointer rounded-[10px] border-[0.5px] border-rq-view-border bg-rq-cancel px-3.5 font-body text-button font-normal text-rq-cancel-ink transition-colors hover:bg-rq-skip-hover hover:text-rq-cancel-ink-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-8.75 w-30 cursor-pointer rounded-[10px] bg-navy font-body text-button font-normal text-white transition-colors hover:bg-rq-hover disabled:cursor-wait disabled:opacity-70"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );
}
