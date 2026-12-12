import {
  addAccountMember,
  deleteAccountMember,
  fetchAccount,
  updateAccount,
  updateAccountMember,
} from '../../../services/adminAccounts';
import { splitAddress } from '../../../services/auth';
import { demographicFields, dtoToProfile, toCategories, toFamilyMemberInput, toVulnerabilityCategory, type Profile } from '../../auth/session';

/** The stored profile of any account, in the shape the Edit Profile form uses. */
export async function loadAccountProfile(id: string): Promise<Profile> {
  return dtoToProfile(await fetchAccount(id));
}

/**
 * Saves an admin's edits to another person's account: the profile first, then the household
 * (members taken off the form are deleted, new ones added, the rest updated). Same shape as saveProfile.
 */
export async function saveAccountAsAdmin(id: string, next: Profile, previous: Profile): Promise<void> {
  await updateAccount(id, {
    email: next.email.trim(),
    firstName: next.firstName.trim(),
    middleName: next.middleName.trim() || undefined,
    lastName: next.lastName.trim(),
    birthday: next.birthday || null,
    address: next.address.trim(),
    purok: splitAddress(next.address).purok || undefined,
    contactNumber: next.contact.trim(),
    primaryCategory: toVulnerabilityCategory(next.sectors),
    categories: toCategories(next.sectors),
    ...demographicFields(next),
  });

  const keptIds = new Set(next.household.map((member) => member.id).filter((memberId): memberId is string => Boolean(memberId)));
  for (const old of previous.household) {
    if (old.id && !keptIds.has(old.id)) await deleteAccountMember(id, old.id);
  }
  for (const member of next.household) {
    const input = toFamilyMemberInput(member);
    if (member.id) await updateAccountMember(id, member.id, input);
    else await addAccountMember(id, input);
  }
}
