import { useEffect, useState, type FormEvent } from 'react';
import { formatNumberInput, thingName } from '../../../../lib/fieldRules';
import { describeApiError } from '../../../../services/api';
import {
  fetchDemographicRecords,
  updateDemographicRecord,
  type DemographicInput,
  type DemographicRecord,
} from '../../../../services/demographics';
import { refreshDemographics } from '../../demographicsStore';
import { DisabilityBreakdown } from './DisabilityBreakdown';

type CountField = Exclude<keyof DemographicInput, 'purokName'>;

const COUNT_FIELDS: readonly { key: CountField; label: string }[] = [
  { key: 'totalPopulation', label: 'Total population' },
  { key: 'seniorCitizens', label: 'Senior citizens' },
  { key: 'pwdCount', label: 'Persons with disability' },
  { key: 'pregnantWomen', label: 'Pregnant women' },
  { key: 'infantsToddlers', label: 'Infants and minors' },
];

/** Form values are strings so a field can be empty while typing. */
type FormValues = Record<keyof DemographicInput, string>;

const toForm = (record: DemographicRecord): FormValues => ({
  purokName: record.purokName,
  totalPopulation: String(record.totalPopulation),
  seniorCitizens: String(record.seniorCitizens),
  pwdCount: String(record.pwdCount),
  pregnantWomen: String(record.pregnantWomen),
  infantsToddlers: String(record.infantsToddlers),
});

/** Checks the form in the browser first, so most mistakes don't need a round trip. */
function parseForm(values: FormValues): { input?: DemographicInput; error?: string } {
  const purokName = values.purokName.trim();
  if (!purokName) return { error: 'Purok name is required.' };
  const counts = {} as Record<CountField, number>;
  for (const { key, label } of COUNT_FIELDS) {
    const raw = values[key].trim();
    if (!/^\d+$/.test(raw)) return { error: `${label} must be a whole number of 0 or more.` };
    counts[key] = Number(raw);
  }
  for (const { key, label } of COUNT_FIELDS) {
    if (key !== 'totalPopulation' && counts[key] > counts.totalPopulation) {
      return { error: `${label} cannot be more than the total population.` };
    }
  }
  return { input: { purokName, ...counts } };
}

const format = (value: number) => value.toLocaleString('en-US');

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-cell-x py-cell-y text-caption text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none';

/**
 * "Edit records" tab of the Demographics panel: the per-purok records with an Edit button on each. Records can't be added or deleted here.
 * Every save refreshes the shared totals, so the cards and chart update right away.
 */
export function DemographicRecordsManager() {
  const [records, setRecords] = useState<DemographicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<FormValues | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    try {
      setRecords(await fetchDemographicRecords());
      setLoadError(null);
    } catch (error) {
      setLoadError(describeApiError(error));
    }
  };

  useEffect(() => {
    let active = true;
    fetchDemographicRecords()
      .then((list) => active && setRecords(list))
      .catch((error: unknown) => active && setLoadError(describeApiError(error)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const openEdit = (record: DemographicRecord) => {
    setEditing(record.id);
    setForm(toForm(record));
    setFormError(null);
    setNotice(null);
  };

  const closeForm = () => {
    setEditing(null);
    setForm(null);
    setFormError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (editing === null || !form) return;
    const { input, error } = parseForm(form);
    if (!input) {
      setFormError(error ?? 'Please check the form.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await updateDemographicRecord(editing, input);
      setNotice(`Saved changes to ${input.purokName}.`);
      closeForm();
      await Promise.all([load(), refreshDemographics()]);
    } catch (err) {
      // A 401 signs the admin out (apiFetch), which swaps this editor for the sign-in form.
      setFormError(describeApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const totals = COUNT_FIELDS.map(({ key }) => records.reduce((sum, record) => sum + record[key], 0));

  return (
    <div role="tabpanel" className="flex min-h-0 flex-1 flex-col gap-3 px-6 pt-2.5 pb-4 text-slate-800">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-subtitle font-bold">Purok population records</h3>
          <p className="text-caption text-slate-500">The dashboard totals are the sum of these records.</p>
        </div>
      </div>

      {notice && <p className="rounded-lg bg-emerald-50 px-cell-x py-cell-y text-caption text-emerald-700">{notice}</p>}
      {loadError && <p className="rounded-lg bg-rose-50 px-cell-x py-cell-y text-caption text-rose-700">{loadError}</p>}

      {editing !== null && form && (
        <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-slate-50 p-4" noValidate>
          <p className="mb-3 text-caption font-bold">Edit purok</p>
          <div className="grid grid-cols-6 gap-3">
            <label className="block text-caption font-medium text-slate-700">
              Purok name
              <input
                className={`${inputClass} mt-1`}
                value={form.purokName}
                onChange={(e) => setForm({ ...form, purokName: thingName().format(e.target.value).slice(0, 60) })}
                autoFocus
              />
            </label>
            {COUNT_FIELDS.map(({ key, label }) => (
              <label key={key} className="block text-caption font-medium text-slate-700">
                {label}
                <input
                  className={`${inputClass} mt-1`}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: formatNumberInput(e.target.value).slice(0, 7) })}
                />
              </label>
            ))}
          </div>
          {formError && <p className="mt-3 text-caption font-medium text-rose-600">{formError}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-caption font-medium hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-caption font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      )}

      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-caption">
          <thead className="sticky top-0 bg-slate-100 text-slate-600">
            <tr>
              <th className="px-cell-x py-cell-y font-semibold">Purok</th>
              {COUNT_FIELDS.map(({ key, label }) => (
                <th key={key} className="px-cell-x py-cell-y text-right font-semibold">
                  {label}
                </th>
              ))}
              <th className="px-cell-x py-cell-y text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && records.length === 0 ? (
              <tr>
                <td colSpan={COUNT_FIELDS.length + 2} className="px-cell-x py-6 text-center text-slate-500">
                  Loading records…
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={COUNT_FIELDS.length + 2} className="px-cell-x py-6 text-center text-slate-500">
                  {loadError ? 'Records could not be loaded.' : 'There are no records to edit yet.'}
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className={`border-t border-slate-100 ${editing === record.id ? 'bg-blue-50' : ''}`}>
                  <td className="px-cell-x py-cell-y font-medium">{record.purokName}</td>
                  {COUNT_FIELDS.map(({ key }) => (
                    <td key={key} className="px-cell-x py-cell-y text-right tabular-nums">
                      {format(record[key])}
                    </td>
                  ))}
                  <td className="px-cell-x py-cell-y text-right">
                    <button type="button" onClick={() => openEdit(record)} className="font-semibold text-blue-600 hover:underline">
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {records.length > 1 && (
            <tfoot className="sticky bottom-0 bg-slate-100 font-bold">
              <tr>
                <td className="px-cell-x py-cell-y">Barangay total</td>
                {totals.map((total, index) => (
                  <td key={COUNT_FIELDS[index].key} className="px-cell-x py-cell-y text-right tabular-nums">
                    {format(total)}
                  </td>
                ))}
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <DisabilityBreakdown breakdown={sumBreakdowns(records)} className="mt-3" />
    </div>
  );
}

/** Persons with disability by type across every record. */
function sumBreakdowns(records: readonly DemographicRecord[]): Record<string, number> {
  const total: Record<string, number> = {};
  for (const record of records) {
    for (const [type, count] of Object.entries(record.disabilityBreakdown ?? {})) total[type] = (total[type] ?? 0) + count;
  }
  return total;
}
