import { useState, type FormEvent } from 'react';
import { addressText, personName, titleCaseName } from '../../lib/fieldRules';
import { AuthHeading } from '../auth/components/AuthChrome';
import { AutoCategoryNote, DateInput, DisabilityFields, Field, FormSection, NumberInput, PhoneInput, PrimaryButton, SelectInput, TextInput, VulnerableSectors } from '../auth/components/AuthFields';
import { SEX_OPTIONS } from '../auth/disability';
import { composeAddress, PUROK_OPTIONS, splitAddress } from '../../services/auth';
import { HouseholdMemberCard } from '../auth/components/HouseholdMemberCard';
import { emptyMember, memberErrors, savedDisabilityType, type HouseholdMember, type MemberErrors } from '../auth/household';
import { disabilityErrors } from '../auth/disability';
import { saveProfile, toSavedMember, useSession, type Profile, type SavedMember } from '../auth/session';
import { emailError, formatPhMobile, phoneError } from '../auth/validation';
import { AccountShell, Notice, SecondaryButton } from './AccountShell';

type ProfileErrors = Partial<Record<keyof Profile | 'streetAddress' | 'purok', string>>;

/** Members besides the account holder, the same limit as the Registration form. */
const MAX_MEMBERS = 20;

/** Saved members back into form members: a fresh React key, no picked file yet, the phone as +63 xxx-xxx-xxxx. */
const toFormMembers = (saved: readonly SavedMember[]): HouseholdMember[] =>
  saved.map((member) => ({ ...emptyMember(), ...member, contact: formatPhMobile(member.contact ?? ''), idFile: null }));

/** Same rules as the Registration form's personal information. */
function profileErrors(profile: Profile, streetAddress: string, purok: string): ProfileErrors {
  const errors: ProfileErrors = {};
  const found = {
    firstName: personName('First name').error(profile.firstName, { required: true }),
    middleName: personName('Middle name').error(profile.middleName),
    lastName: personName('Last name').error(profile.lastName, { required: true }),
    streetAddress: addressText('Street address').error(streetAddress, { required: true }),
  };
  for (const [key, message] of Object.entries(found)) if (message) errors[key as keyof typeof found] = message;
  const email = emailError(profile.email);
  if (email) errors.email = email;
  if (!profile.birthday) errors.birthday = 'Enter your birthday.';
  if (!profile.sex) errors.sex = 'Choose your sex.';
  const contact = phoneError(profile.contact);
  if (contact) errors.contact = contact;
  if (!streetAddress.trim()) errors.streetAddress = 'Enter your street address.';
  if (!purok) errors.purok = 'Select your purok.';
  Object.assign(errors, disabilityErrors(profile.sectors.includes('pwd'), profile.disabilityType, profile.disabilityOther));
  return errors;
}

const trimmed = (profile: Profile): Profile => ({
  ...profile,
  sectors: profile.sectors,
  disabilityType: savedDisabilityType(profile.sectors, profile.disabilityType),
  firstName: titleCaseName(profile.firstName).trim(),
  middleName: titleCaseName(profile.middleName).trim(),
  lastName: titleCaseName(profile.lastName).trim(),
  email: profile.email.trim(),
  contact: formatPhMobile(profile.contact),
  address: profile.address.trim(),
});

/** What Save stores: trimmed details plus the household, keeping ID names already on file. */
const toSaved = (profile: Profile, members: readonly HouseholdMember[], onFile: readonly SavedMember[]): Profile => ({
  ...trimmed(profile),
  household: members.map((member, index) =>
    toSavedMember(
      {
        ...member,
        firstName: member.firstName.trim(),
        middleName: member.middleName.trim(),
        lastName: member.lastName.trim(),
        sectors: member.sectors,
        disabilityType: savedDisabilityType(member.sectors, member.disabilityType),
      },
      onFile[index],
    ),
  ),
});

/** The saved profile as the form shows it (phone as +63 xxx-xxx-xxxx), so an untouched form isn't "changed". */
const toFormProfile = (saved: Profile): Profile => ({ ...saved, contact: formatPhMobile(saved.contact) });

type Status = { tone: 'success' | 'error'; text: string } | null;

/** Edit Profile, from the profile menu: the Registration form's personal fields and household, prefilled and saved to the session. */
export function EditProfilePage() {
  const session = useSession();
  if (!session) return null;
  return <EditProfileForm saved={session.user} />;
}

interface EditProfileFormProps {
  saved: Profile;
  /** Stores the edited profile. Defaults to saving the signed-in user's own profile. */
  onSave?: (next: Profile, previous: Profile) => Promise<void>;
  /** Called after a successful save, so the caller can load the stored profile again. */
  onSaved?: () => void;
  /** Without the account tabs and sign-in card: the Account Editor shows someone else's profile. */
  standalone?: boolean;
}

/** The Edit Profile form, for the signed-in user or (with onSave) for any account in the Account Editor. */
export function EditProfileForm({ saved, onSave = (next) => saveProfile(next), onSaved, standalone = false }: EditProfileFormProps) {
  const initialAddr = splitAddress(saved.address);
  const [profile, setProfile] = useState<Profile>(() => toFormProfile(saved));
  const [streetAddress, setStreetAddress] = useState(initialAddr.streetAddress);
  const [purok, setPurok] = useState(initialAddr.purok);
  const [members, setMembers] = useState<HouseholdMember[]>(() => toFormMembers(saved.household));
  // As on Registration: email and contact numbers are checked when left, everything on Save,
  // and after that the messages update while typing.
  const [submitted, setSubmitted] = useState(false);
  const [left, setLeft] = useState<ReadonlySet<string>>(() => new Set());
  const leave = (field: string) => () => setLeft((prev) => new Set(prev).add(field));
  const allErrors = profileErrors(profile, streetAddress, purok);
  const errors: ProfileErrors = submitted
    ? allErrors
    : Object.fromEntries(Object.entries(allErrors).filter(([field]) => left.has(field)));
  const allMemberErrors = members.map((member, index) => memberErrors(member, saved.household[index]?.idFileName));
  const membersErrors: MemberErrors[] = members.map((member, index) => {
    const all = allMemberErrors[index];
    if (submitted) return all;
    return left.has(`${member.key}.contact`) && all.contact ? { contact: all.contact } : {};
  });
  const [status, setStatus] = useState<Status>(null);
  const [saving, setSaving] = useState(false);

  const next: Profile = { ...toSaved(profile, members, saved.household), address: composeAddress(streetAddress, purok) };
  const baseline: Profile = {
    ...toSaved(toFormProfile(saved), toFormMembers(saved.household), saved.household),
    address: composeAddress(initialAddr.streetAddress, initialAddr.purok),
  };
  const dirty = JSON.stringify(next) !== JSON.stringify(baseline);

  const resize = (count: number) => {
    setMembers((prev) =>
      count <= prev.length ? prev.slice(0, count) : [...prev, ...Array.from({ length: count - prev.length }, emptyMember)],
    );
    setStatus(null);
  };

  const updateMember = (index: number, member: HouseholdMember) => {
    setMembers((prev) => prev.map((current, i) => (i === index ? member : current)));
    setStatus(null);
  };

  const set = <K extends keyof Profile>(key: K) => (value: Profile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setStatus(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmitted(true);
    if (Object.keys(allErrors).length > 0 || allMemberErrors.some((e) => Object.keys(e).length > 0)) {
      setStatus({ tone: 'error', text: 'Some details need fixing. Check the fields marked in red.' });
      // Bring the first problem into view, as on the Registration form.
      requestAnimationFrame(() => {
        form.querySelector<HTMLElement>('[aria-invalid="true"], .text-danger')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
      return;
    }
    if (!dirty) {
      setStatus({ tone: 'success', text: 'Nothing to save. Your profile is already up to date.' });
      return;
    }
    setSaving(true);
    try {
      await onSave(next, saved);
      setProfile(next);
      onSaved?.();
      // Picked files are now on file by name; clear them so the form matches what was saved.
      setMembers((prev) => prev.map((member) => ({ ...member, idFile: null })));
      setStatus({ tone: 'success', text: 'Profile saved. Your changes are now on your account.' });
    } catch (error) {
      setStatus({ tone: 'error', text: error instanceof Error ? error.message : 'Your profile could not be saved. Try again.' });
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    const resetAddr = splitAddress(saved.address);
    setProfile(toFormProfile(saved));
    setStreetAddress(resetAddr.streetAddress);
    setPurok(resetAddr.purok);
    setMembers(toFormMembers(saved.household));
    setSubmitted(false);
    setLeft(new Set());
    setStatus(null);
  };

  const body = (
    <>
      <form noValidate onSubmit={(event) => void submit(event)} className="flex w-full flex-col gap-form-row">
        <AuthHeading title="Edit your profile" subtitle="Update the details responders and the DRRMO see on your account" />
        {status && <Notice tone={status.tone}>{status.text}</Notice>}

        <h2 className="type-card-title">Personal information</h2>
        <div className="flex flex-col gap-1">
          <Field label="Unique Reference Number (URN)">
            {(id) => (
              <div className="flex h-control w-full items-center rounded-lg border border-auth-line bg-auth-tabs px-control-x">
                <input
                  id={id}
                  type="text"
                  readOnly
                  aria-readonly="true"
                  value={saved.urn || 'Not assigned'}
                  className="min-w-0 flex-1 bg-transparent font-mono type-input text-ink outline-none select-all"
                />
              </div>
            )}
          </Field>
          <p className="type-caption text-auth-muted">Permanently bound to your account upon creation.</p>
        </div>
        <div className="flex gap-form-col">
          <TextInput label="First name" placeholder="Juan" autoComplete="given-name" value={profile.firstName} onChange={(v) => set('firstName')(personName().format(v))} error={errors.firstName} className="flex-1" />
          <TextInput label="Middle name" placeholder="Santos" autoComplete="additional-name" value={profile.middleName} onChange={(v) => set('middleName')(personName().format(v))} className="flex-1" />
          <TextInput label="Last name" placeholder="Dela Cruz" autoComplete="family-name" value={profile.lastName} onChange={(v) => set('lastName')(personName().format(v))} error={errors.lastName} className="flex-1" />
        </div>
        <div className="flex flex-col gap-1">
          <TextInput label="Email" type="email" autoComplete="email" placeholder="j.delacruz@tabaco.gov.ph" value={profile.email} onChange={set('email')} onBlur={leave('email')} error={errors.email} />
          <p className="type-caption text-auth-muted">You sign in with this email.</p>
        </div>
        <SelectInput label="Sex" placeholder="Select" options={SEX_OPTIONS} value={profile.sex} onChange={set('sex')} error={errors.sex} />
        <div className="flex flex-col gap-1">
          <div className="flex gap-form-col">
            <DateInput label="Birthday" value={profile.birthday} onChange={set('birthday')} error={errors.birthday} className="flex-1" />
            <PhoneInput label="Contact number" value={profile.contact} onChange={set('contact')} error={errors.contact} className="flex-1" />
          </div>
          <AutoCategoryNote birthday={profile.birthday} />
        </div>
        <PhoneInput label="Contact number" value={profile.contact} onChange={set('contact')} onBlur={leave('contact')} error={errors.contact} />
        <div className="flex gap-form-col">
          <TextInput
            label="Street address"
            autoComplete="street-address"
            placeholder="House no., street / sitio"
            value={streetAddress}
            onChange={(value) => {
              setStreetAddress(value);
              setStatus(null);
            }}
            error={errors.streetAddress}
            className="flex-2"
          />
          <SelectInput
            label="Purok"
            placeholder="Select purok"
            options={PUROK_OPTIONS.map((p) => ({ value: p, label: p }))}
            value={purok}
            onChange={(value) => {
              setPurok(value);
              setStatus(null);
            }}
            error={errors.purok}
            className="flex-1"
          />
        </div>
        <VulnerableSectors
          value={profile.sectors}
          onChange={(sectors) => {
            setProfile((prev) => ({ ...prev, sectors, ...(sectors.includes('pwd') ? {} : { disabilityType: '', disabilityOther: '' }) }));
            setStatus(null);
          }}
        />
        {profile.sectors.includes('pwd') && (
          <DisabilityFields
            type={profile.disabilityType}
            other={profile.disabilityOther}
            onType={set('disabilityType')}
            onOther={set('disabilityOther')}
            errors={errors}
          />
        )}

        {saved.familyHead === false ? (
          <>
            <FormSection title="Household" note="Only a family head can add or change household members. Please talk to your family head." />
          </>
        ) : (
          <>
        <FormSection title="Household" note="Tell us who lives with you so responders can plan for everyone during an evacuation." />
        <NumberInput
          label="Number of household members"
          min={0}
          max={MAX_MEMBERS}
          value={members.length}
          onChange={resize}
        />
        <p className="type-caption text-auth-muted">
          Lowering the number removes members from the end of the list. Nothing changes until you save.
        </p>
        {members.map((member, index) => (
          <HouseholdMemberCard
            key={member.key}
            number={index + 1}
            member={member}
            errors={membersErrors[index]}
            onChange={(updated) => updateMember(index, updated)}
            savedIdName={saved.household[index]?.idFileName}
            forProfile
            onBlurContact={leave(`${member.key}.contact`)}
          />
        ))}
          </>
        )}

        <div className="flex gap-form-col">
          <div className="flex-1">
            <SecondaryButton onClick={discard} disabled={!dirty || saving}>
              Discard Changes
            </SecondaryButton>
          </div>
          <div className="flex-1">
            <PrimaryButton>{saving ? 'Saving…' : 'Save Changes'}</PrimaryButton>
          </div>
        </div>
      </form>
    </>
  );

  return standalone ? (
    body
  ) : (
    <AccountShell user={saved} title="EDIT PROFILE" subtitle="Update your name, contact details and household.">
      {body}
    </AccountShell>
  );
}
