import { AutoCategoryNote, DateInput, DisabilityFields, IdUpload, PhoneInput, SelectInput, TextInput, VulnerableSectors } from './AuthFields';
import { SEX_OPTIONS } from '../disability';
import { requiredMemberId, type HouseholdMember, type MemberErrors } from '../household';

const RELATIONSHIPS = ['Spouse', 'Partner', 'Child', 'Parent', 'Sibling', 'Grandparent', 'Grandchild', 'Other relative', 'Non-relative'].map(
  (label) => ({ value: label, label }),
);

interface HouseholdMemberCardProps {
  number: number;
  member: HouseholdMember;
  errors?: MemberErrors;
  onChange: (member: HouseholdMember) => void;
  /** Edit Profile: name of the ID already on file, shown until a new one is picked. */
  savedIdName?: string;
  /**
   * Edit Profile's version of the card: a Middle name field, the date format in the Birthday
   * label.
   */
  forProfile?: boolean;
  /** Checks the contact number when the field is left. */
  onBlurContact?: () => void;
}

/** Auth/Household member (Figma 261:2400): numbered card with one member's details and ID. */
export function HouseholdMemberCard({ number, member, errors = {}, onChange, savedIdName, onBlurContact }: HouseholdMemberCardProps) {
  const set = <K extends keyof HouseholdMember>(key: K) => (value: HouseholdMember[K]) => onChange({ ...member, [key]: value });
  const idRequired = requiredMemberId(member);
  const onSectors = (sectors: HouseholdMember['sectors']) =>
    onChange({ ...member, sectors, ...(sectors.includes('pwd') ? {} : { disabilityType: '', disabilityOther: '' }) });

  return (
    <section aria-label={`Household member ${number}`} className="flex w-full flex-col gap-form-row rounded-xl border border-auth-line bg-white p-card">
      <div className="flex items-center gap-2.5">
        <span className="flex size-6.5 items-center justify-center rounded-full bg-navy font-heading text-label font-bold text-white">
          {number}
        </span>
        <h3 className="type-card-title">Household member {number}</h3>
      </div>
      <div className="flex gap-form-col">
        <TextInput label="First name" placeholder="Maria" value={member.firstName} onChange={set('firstName')} error={errors.firstName} className="flex-1" />
        <TextInput label="Middle name (optional)" placeholder="Santos" value={member.middleName} onChange={set('middleName')} className="flex-1" />
        <TextInput label="Last name" placeholder="Dela Cruz" value={member.lastName} onChange={set('lastName')} error={errors.lastName} className="flex-1" />
      </div>
      <div className="flex gap-form-col">
        <SelectInput label="Relationship" placeholder="Select" options={RELATIONSHIPS} value={member.relationship} onChange={set('relationship')} error={errors.relationship} className="flex-1" />
        <SelectInput label="Sex" placeholder="Select" options={SEX_OPTIONS} value={member.sex} onChange={set('sex')} error={errors.sex} className="flex-1" />
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex gap-form-col">
          <DateInput label="Birthday" value={member.birthday} onChange={set('birthday')} error={errors.birthday} className="flex-1" />
          <PhoneInput
            label="Contact number (optional)"
            value={member.contact}
            onChange={(contact) => onChange({ ...member, contact })}
            onBlur={() => onBlurContact?.()}
            error={errors.contact}
            className="flex-1"
          />
        </div>
        <AutoCategoryNote birthday={member.birthday} />
      </div>
      <VulnerableSectors value={member.sectors} onChange={onSectors} />
      {member.sectors.includes('pwd') && (
        <DisabilityFields
          type={member.disabilityType}
          other={member.disabilityOther}
          onType={set('disabilityType')}
          onOther={set('disabilityOther')}
          errors={errors}
        />
      )}
      <IdUpload
        title={idRequired ? `Upload ${idRequired}` : 'Upload valid ID or birth certificate'}
        hint={
          savedIdName && !member.idFile
            ? `On file: ${savedIdName}. Upload to replace.`
            : idRequired
              ? `Required. JPG or PNG, up to 5 MB`
              : 'Optional for minors. JPG or PNG, up to 5 MB'
        }
        file={member.idFile}
        onChange={set('idFile')}
        error={errors.idFile}
      />
    </section>
  );
}
