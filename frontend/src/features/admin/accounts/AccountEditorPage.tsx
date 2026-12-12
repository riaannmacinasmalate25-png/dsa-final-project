import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { personName, titleCaseName } from '../../../lib/fieldRules';
import { PageHeader } from '../../../components/PageHeader';
import { formatDate } from '../../../lib/dates';
import { describeApiError } from '../../../services/api';
import {
  createAccount,
  fetchAccounts,
  resetAccountPassword,
  setAccountActive,
  setAccountFamilyHead,
  setAccountRole,
} from '../../../services/adminAccounts';
import { composeAddress, PUROK_OPTIONS, type UserProfileDto, type UserRole } from '../../../services/auth';
import { EditProfileForm } from '../../account/EditProfilePage';
import {
  AutoCategoryNote,
  DateInput,
  DisabilityFields,
  PasswordInput,
  PhoneInput,
  SelectInput,
  TextInput,
  VulnerableSectors,
  type VulnerableSector,
} from '../../auth/components/AuthFields';
import { disabilityErrors, SEX_OPTIONS } from '../../auth/disability';
import { demographicFields, toCategories, toVulnerabilityCategory, type Profile } from '../../auth/session';
import { emailError, phoneError } from '../../auth/validation';
import { loadAccountProfile, saveAccountAsAdmin } from './accountApi';

const ROLES: readonly { value: UserRole; label: string }[] = [
  { value: 'CITIZEN', label: 'Resident' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'MAYOR', label: 'Mayor' },
];

const roleLabel = (role: UserRole) => ROLES.find((r) => r.value === role)?.label ?? role;
const button = 'rounded-lg border border-slate-300 px-3 py-1.5 text-caption font-medium hover:bg-slate-100 disabled:opacity-40';
const input = 'h-control-compact rounded-lg border border-slate-300 bg-white px-3 text-caption';

/**
 * Account Editor: every account in the system with its household and status. Admins can make a new
 * account, edit any profile and its household with the same form residents use, change a role, reset a
 * password, and deactivate or reactivate an account. Each change is written to the Action Log.
 */
export function AccountEditorPage() {
  const [accounts, setAccounts] = useState<UserProfileDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [mode, setMode] = useState<{ kind: 'list' } | { kind: 'create' } | { kind: 'edit'; id: string }>({ kind: 'list' });
  const [passwordFor, setPasswordFor] = useState<UserProfileDto | null>(null);

  const reload = useCallback(async () => {
    try {
      setAccounts(await fetchAccounts());
      setError(null);
    } catch (e) {
      setError(describeApiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const shown = useMemo(() => {
    const text = q.trim().toLowerCase();
    return accounts.filter((a) => {
      if (roleFilter && a.role !== roleFilter) return false;
      if (statusFilter && (a.active === false ? 'inactive' : 'active') !== statusFilter) return false;
      return !text || [a.fullName, a.email, a.urn ?? '', a.contactNumber].some((v) => v.toLowerCase().includes(text));
    });
  }, [accounts, q, roleFilter, statusFilter]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setNotice(null);
    try {
      await work();
      setNotice(done);
      await reload();
    } catch (e) {
      setError(describeApiError(e));
    }
  };

  if (mode.kind === 'create') {
    return (
      <Frame>
        <CreateAccount
          onCancel={() => setMode({ kind: 'list' })}
          onCreated={(account) => {
            setNotice(`Account created for ${account.fullName}. Open Edit to add their household.`);
            void reload();
            setMode({ kind: 'edit', id: account.id });
          }}
        />
      </Frame>
    );
  }

  if (mode.kind === 'edit') {
    return (
      <Frame>
        <EditAccount
          key={mode.id}
          id={mode.id}
          onBack={() => {
            void reload();
            setMode({ kind: 'list' });
          }}
        />
      </Frame>
    );
  }

  return (
    <Frame>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-60 flex-1 flex-col gap-1 text-caption font-medium">
          Search accounts
          <input className={input} placeholder="Name, email, URN or mobile number" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-caption font-medium">
          Role
          <select className={input} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All</option>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-caption font-medium">
          Status
          <select className={input} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </label>
        <button type="button" onClick={() => setMode({ kind: 'create' })} className="h-control-compact rounded-lg bg-navy px-4 text-caption font-semibold text-white hover:opacity-90">
          New account
        </button>
      </div>

      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-caption text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-caption text-rose-700">{error}</p>}

      <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-caption">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              {['Name', 'URN', 'Role', 'Family head', 'Household', 'Registered', 'Status', 'Actions'].map((h) => (
                <th key={h} className="px-cell-x py-cell-y font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-cell-x py-8 text-center text-slate-500">
                  {loading ? 'Loading accounts…' : 'No accounts match.'}
                </td>
              </tr>
            ) : (
              shown.map((a) => {
                const inactive = a.active === false;
                return (
                  <tr key={a.id} className="border-t border-slate-100 align-top">
                    <td className="px-cell-x py-cell-y">
                      <p className="font-medium">{a.fullName}</p>
                      <p className="text-slate-500">{a.email}</p>
                    </td>
                    <td className="px-cell-x py-cell-y font-mono">{a.urn ?? '—'}</td>
                    <td className="px-cell-x py-cell-y">
                      <select
                        aria-label={`Role of ${a.fullName}`}
                        className="rounded-md border border-slate-300 bg-white px-1.5 py-1"
                        value={a.role}
                        onChange={(e) => void run(() => setAccountRole(a.id, e.target.value as UserRole), `Changed the role of ${a.fullName} to ${roleLabel(e.target.value as UserRole)}.`)}
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-cell-x py-cell-y">
                      <input
                        type="checkbox"
                        aria-label={`${a.fullName} is the family head`}
                        checked={a.familyHead !== false}
                        onChange={(e) =>
                          void run(() => setAccountFamilyHead(a.id, e.target.checked), `${a.fullName} is ${e.target.checked ? 'now' : 'no longer'} the family head.`)
                        }
                      />
                    </td>
                    <td className="px-cell-x py-cell-y tabular-nums">{a.householdSummary?.totalFamilySize ?? 1}</td>
                    <td className="px-cell-x py-cell-y tabular-nums">{formatDate(a.createdAt)}</td>
                    <td className="px-cell-x py-cell-y">
                      <span className={`rounded-full px-2.5 py-0.5 font-semibold ${inactive ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800'}`}>
                        {inactive ? 'Deactivated' : 'Active'}
                      </span>
                    </td>
                    <td className="px-cell-x py-cell-y">
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" className={button} onClick={() => setMode({ kind: 'edit', id: a.id })}>
                          Edit
                        </button>
                        <button type="button" className={button} onClick={() => setPasswordFor(a)}>
                          Reset password
                        </button>
                        <button
                          type="button"
                          className={button}
                          onClick={() =>
                            void run(() => setAccountActive(a.id, inactive), `${inactive ? 'Reactivated' : 'Deactivated'} the account of ${a.fullName}.`)
                          }
                        >
                          {inactive ? 'Reactivate' : 'Deactivate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="text-caption text-slate-500">{shown.length.toLocaleString('en-US')} of {accounts.length.toLocaleString('en-US')} accounts</p>

      {passwordFor && (
        <ResetPassword
          account={passwordFor}
          onClose={() => setPasswordFor(null)}
          onDone={() => {
            setNotice(`Password reset for ${passwordFor.fullName}.`);
            setPasswordFor(null);
          }}
        />
      )}
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader title="ACCOUNT EDITOR" subtitle="Make, monitor and edit the accounts in the system." />
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-6">{children}</div>
    </>
  );
}

function EditAccount({ id, onBack }: { id: string; onBack: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    loadAccountProfile(id)
      .then((loaded) => live && setProfile(loaded))
      .catch((e: unknown) => live && setError(describeApiError(e)));
    return () => {
      live = false;
    };
  }, [id, version]);

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className={`${button} self-start`}>
        ← Back to accounts
      </button>
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-caption text-rose-700">{error}</p>}
      {!profile && !error && <p className="text-caption text-slate-500">Loading the account…</p>}
      {profile && (
        <div className="rounded-2xl bg-white p-6 shadow-raised">
          <EditProfileForm
            key={version}
            saved={profile}
            standalone
            onSave={(next, previous) => saveAccountAsAdmin(id, next, previous)}
            onSaved={() => setVersion((v) => v + 1)}
          />
        </div>
      )}
    </div>
  );
}

interface NewAccount {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
  sex: string;
  birthday: string;
  contact: string;
  streetAddress: string;
  purok: string;
  sectors: VulnerableSector[];
  disabilityType: string;
  disabilityOther: string;
}

const EMPTY: NewAccount = {
  firstName: '',
  middleName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'CITIZEN',
  sex: '',
  birthday: '',
  contact: '',
  streetAddress: '',
  purok: '',
  sectors: [],
  disabilityType: '',
  disabilityOther: '',
};

function CreateAccount({ onCancel, onCreated }: { onCancel: () => void; onCreated: (account: UserProfileDto) => void }) {
  const [form, setForm] = useState<NewAccount>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof NewAccount>(key: K) => (value: NewAccount[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    for (const [key, label, required] of [['firstName', 'First name', true], ['middleName', 'Middle name', false], ['lastName', 'Last name', true]] as const) {
      const problem = personName(label).error(form[key], { required });
      if (problem) next[key] = problem;
    }
    const email = emailError(form.email);
    if (email) next.email = email;
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (!form.sex) next.sex = 'Select the sex.';
    if (!form.birthday) next.birthday = 'Enter the birthday.';
    const contact = phoneError(form.contact);
    if (contact) next.contact = contact;
    if (!form.streetAddress.trim()) next.streetAddress = 'Enter the street address.';
    if (!form.purok) next.purok = 'Select the purok.';
    Object.assign(next, disabilityErrors(form.sectors.includes('pwd'), form.disabilityType, form.disabilityOther));
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    setSubmitError(null);
    try {
      const profile = { sectors: form.sectors, sex: form.sex, disabilityType: form.disabilityType, disabilityOther: form.disabilityOther } as Profile;
      const created = await createAccount(
        {
          email: form.email.trim(),
          password: form.password,
          firstName: titleCaseName(form.firstName).trim(),
          middleName: titleCaseName(form.middleName).trim() || undefined,
          lastName: titleCaseName(form.lastName).trim(),
          birthday: form.birthday,
          address: composeAddress(form.streetAddress, form.purok),
          purok: form.purok,
          contactNumber: form.contact.trim(),
          primaryCategory: toVulnerabilityCategory(form.sectors),
          categories: toCategories(form.sectors),
          ...demographicFields(profile),
        },
        form.role,
      );
      onCreated(created);
    } catch (e) {
      setSubmitError(describeApiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-form-row rounded-2xl bg-white p-6 shadow-raised">
      <h2 className="type-card-title">New account</h2>
      {submitError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-caption text-rose-700">{submitError}</p>}
      <div className="flex gap-form-col">
        <TextInput label="First name" value={form.firstName} onChange={(v) => set('firstName')(personName().format(v))} error={errors.firstName} className="flex-1" />
        <TextInput label="Middle name" value={form.middleName} onChange={(v) => set('middleName')(personName().format(v))} className="flex-1" />
        <TextInput label="Last name" value={form.lastName} onChange={(v) => set('lastName')(personName().format(v))} error={errors.lastName} className="flex-1" />
      </div>
      <div className="flex gap-form-col">
        <TextInput label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} className="flex-1" />
        <SelectInput label="Role" options={ROLES} value={form.role} onChange={(v) => set('role')(v as UserRole)} className="flex-1" />
      </div>
      <PasswordInput label="Temporary password" placeholder="At least 8 characters" value={form.password} onChange={set('password')} error={errors.password} />
      <SelectInput label="Sex" placeholder="Select" options={SEX_OPTIONS} value={form.sex} onChange={set('sex')} error={errors.sex} />
      <div className="flex flex-col gap-1">
        <div className="flex gap-form-col">
          <DateInput label="Birthday" value={form.birthday} onChange={set('birthday')} error={errors.birthday} className="flex-1" />
          <PhoneInput label="Contact number" value={form.contact} onChange={set('contact')} error={errors.contact} className="flex-1" />
        </div>
        <AutoCategoryNote birthday={form.birthday} />
      </div>
      <div className="flex gap-form-col">
        <TextInput label="Street address" value={form.streetAddress} onChange={set('streetAddress')} error={errors.streetAddress} className="flex-2" />
        <SelectInput label="Purok" placeholder="Select purok" options={PUROK_OPTIONS.map((p) => ({ value: p, label: p }))} value={form.purok} onChange={set('purok')} error={errors.purok} className="flex-1" />
      </div>
      <VulnerableSectors
        value={form.sectors}
        onChange={(sectors) => setForm((prev) => ({ ...prev, sectors, ...(sectors.includes('pwd') ? {} : { disabilityType: '', disabilityOther: '' }) }))}
      />
      {form.sectors.includes('pwd') && (
        <DisabilityFields type={form.disabilityType} other={form.disabilityOther} onType={set('disabilityType')} onOther={set('disabilityOther')} errors={errors} />
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={button}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className="rounded-lg bg-navy px-4 py-1.5 text-caption font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {saving ? 'Creating…' : 'Create account'}
        </button>
      </div>
    </form>
  );
}

function ResetPassword({ account, onClose, onDone }: { account: UserProfileDto; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      await resetAccountPassword(account.id, password);
      onDone();
    } catch (e) {
      setError(describeApiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={`Reset password for ${account.fullName}`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form noValidate onSubmit={(e) => void submit(e)} className="flex w-full max-w-md flex-col gap-form-row rounded-2xl bg-white p-6 shadow-raised">
        <h2 className="type-card-title">Reset password</h2>
        <p className="type-subtitle">Set a new password for {account.fullName}. Tell them in person; they can change it in Account Settings.</p>
        <PasswordInput label="New password" placeholder="At least 8 characters" value={password} onChange={setPassword} error={error ?? undefined} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={button}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-lg bg-navy px-4 py-1.5 text-caption font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {saving ? 'Saving…' : 'Reset password'}
          </button>
        </div>
      </form>
    </div>
  );
}
