import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../../../components/Modal';
import { ApiError } from '../../../../services/api';
import {
  fetchReliefBundleOptions,
  saveBatchConfig,
  type DistributionDto,
  type ReliefBundleOptionDto,
} from '../../../../services/adminQueue';
import { PopupCloseButton } from './CloseButton';
import { addressText } from '../../../../lib/fieldRules';

const TITLE_ID = 'admin-queue-config-title';

type Field = 'date' | 'time' | 'location' | 'capacity' | 'bundleId';

interface DistributionConfigModalProps {
  distribution: DistributionDto;
  onSaved: () => void;
  onClose: () => void;
  /** Phone layout: full-screen dimmed backdrop, narrower form, one column. */
  mobile?: boolean;
}

const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/**
 * Edit Distribution Configuration: pickup date and time, site, relief bundle and capacity of the current batch.
 * The bundle comes from Inventory > Bundles: each claimed request takes one ready bundle,
 * so capacity can't be more than the bundles that are ready.
 * Date, time and site are what households see as Schedule and Site in the public queue.
 * Checked here and again on the server.
 */
export function DistributionConfigModal({ distribution, onSaved, onClose, mobile = false }: DistributionConfigModalProps) {
  const registered = distribution.registered ?? 0;
  const batchNumber = distribution.batchNumber ?? 1;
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
        setBundleId((current) => {
          if (current || list.length === 0) return current;
          return String(list.reduce((best, b) => (b.ready > best.ready ? b : best)).id);
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setBundlesFailed(true);
      });
    return () => controller.abort();
  }, []);

  const chosenBundle = bundles?.find((b) => String(b.id) === bundleId) ?? null;
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const found: Partial<Record<Field, string>> = {};
    if (!date) found.date = 'Distribution date is required.';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) found.date = 'Enter a valid date.';
    if (time && !/^\d{2}:\d{2}$/.test(time)) found.time = 'Enter a valid time.';
    const siteProblem = addressText('Location').error(location, { required: true, max: 120 });
    if (siteProblem) found.location = siteProblem;
    const value = Number(capacity);
    if (!capacity.trim()) found.capacity = 'Capacity is required.';
    else if (!/^\d+$/.test(capacity.trim()) || value < 1 || value > 100_000) found.capacity = 'Capacity must be a whole number from 1 to 100,000.';
    else if (value < registered)
      found.capacity = `${registered} households are already registered in this batch, so capacity can't be lower.`;
    if (!bundleId) found.bundleId = 'Choose which relief bundle this batch gives out.';
    return found;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    try {
      await saveBatchConfig({ date, time, location: location.trim(), capacity: Number(capacity), bundleId: Number(bundleId) });
      onSaved();
      onClose();
    } catch (error) {
      const body = (error instanceof ApiError ? error.body : null) as { message?: string; errors?: Partial<Record<Field, string>> } | null;
      setErrors(body?.errors ?? {});
      setFormError(body?.message ?? "Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const input = (field: Field) =>
    `mt-1.5 h-11 w-full rounded-md border bg-dropzone px-3 text-body text-black outline-none focus:border-primary ${
      errors[field] ? 'border-aq-high-title' : 'border-aq-field-border'
    }`;
  const message = (field: Field) =>
    errors[field] && (
      <span role="alert" className="mt-1 text-subtitle text-aq-high-title">
        {errors[field]}
      </span>
    );

  const content = (
    <Modal onClose={onClose} labelledBy={TITLE_ID} contained closeOnBackdrop tinted>
      {(close) => (
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
          className={`rounded-[18px] bg-white font-sans shadow-raised ${mobile ? 'w-[calc(100vw-2rem)] max-w-150' : 'w-150'}`}
        >
          <header className={`border-b border-aq-rule pt-6 pb-4 ${mobile ? 'px-5' : 'px-8'}`}>
            <h2 id={TITLE_ID} className="text-black font-heading text-display">
              Distribution Configuration
            </h2>
            <p className="text-body text-black/70">
              Batch {String(batchNumber).padStart(2, '0')} · {registered} registered so far. Date,
              time and site appear as the Schedule and Site in the public queue.
            </p>
          </header>

          <div className={`grid gap-x-5 gap-y-4 pt-5 ${mobile ? 'grid-cols-1 px-5' : 'grid-cols-2 px-8'}`}>
            <label className="flex flex-col text-body text-black">
              Distribution Date
              <input type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} className={input('date')} />
              {message('date')}
            </label>
            <label className="flex flex-col text-body text-black">
              <span>
                Time <span className="text-black/50">(optional)</span>
              </span>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={input('time')} />
              {message('time')}
            </label>
            <label className={`flex flex-col text-body text-black ${mobile ? '' : 'col-span-2'}`}>
              Location / Site
              <input
                type="text"
                maxLength={120}
                placeholder="e.g. Brgy. 8 - Barangay Hall"
                value={location}
                onChange={(e) => setLocation(addressText().format(e.target.value))}
                className={input('location')}
              />
              {message('location')}
            </label>
            <label className={`flex flex-col text-body text-black ${mobile ? '' : 'col-span-2'}`}>
              Relief bundle given out
              <select
                value={bundleId}
                onChange={(e) => setBundleId(e.target.value)}
                disabled={bundles === null}
                className={`${input('bundleId')} cursor-pointer disabled:cursor-wait`}
              >
                {bundles === null && <option value="">{bundlesFailed ? "Couldn't load bundles" : 'Loading bundles…'}</option>}
                {bundles !== null && <option value="">{bundles.length === 0 ? 'No bundles in Inventory yet' : 'Choose a bundle'}</option>}
                {bundles?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · {b.ready.toLocaleString('en-US')} ready
                  </option>
                ))}
              </select>
              {message('bundleId') ?? (
                <span className="mt-1 text-subtitle text-black/60">
                  Each request marked as claimed takes one ready bundle from Inventory &gt; Bundles.
                </span>
              )}
            </label>
            <label className="flex flex-col text-body text-black">
              Capacity (households / relief packs)
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value.replace(/\D/g, ''))}
                className={input('capacity')}
              />
              {message('capacity') ??
                (chosenBundle && (
                  <span className="mt-1 text-sm text-black/60">
                    {chosenBundle.ready.toLocaleString('en-US')} ready bundles available.
                  </span>
                ))}
            </label>
          </div>

          {formError && (
            <p role="alert" className="mx-8 mt-4 rounded-md border border-aq-high-border bg-aq-high/40 px-3 py-2 text-body text-black">
              {formError}
            </p>
          )}

          <footer className="mt-6 flex h-17.75 items-center justify-between border-t border-aq-rule px-8">
            <PopupCloseButton onClick={close} />
            <button
              type="submit"
              disabled={saving}
              className="flex h-9.75 w-32 cursor-pointer items-center justify-center rounded-lg bg-primary text-body font-bold text-white transition hover:bg-navy disabled:cursor-wait disabled:opacity-70"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );

  // On phones the popup covers the whole screen, like the other mobile popups.
  return mobile ? <div className="fixed inset-0 z-1000">{content}</div> : content;
}
