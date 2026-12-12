import { useSyncExternalStore } from 'react';
import {
  addFamilyMember,
  changePassword as changePasswordApi,
  deleteFamilyMember,
  fetchCurrentUser,
  fetchProfile,
  loginAccount,
  registerAccount,
  splitAddress,
  updateFamilyMember,
  updateProfile,
  type FamilyMemberDto,
  type FamilyMemberInput,
  type UserProfileDto,
  type UserRole,
  type VulnerabilityCategory,
} from '../../services/auth';
import { ApiError, getAuthToken, setAuthToken } from '../../services/api';
import type { VulnerableSector } from './components/AuthFields';
import type { HouseholdMember } from './household';

/**
 * The one place that knows whether someone is logged in.
 * Backed by /api/auth/* and /api/profile/* (JWT in storage), with localStorage caching
 * for UI-only fields (multi-sector checkboxes, member sex/contact/ID filename).
 */

export type SavedMember = Omit<HouseholdMember, 'idFile' | 'key'> & { id?: string; idFileName?: string };

export interface Profile {
  urn?: string;
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  birthday: string;
  /** 'female' or 'male', as on the household member cards; '' until chosen on Edit Profile. */
  sex: string;
  contact: string;
  address: string;
  sectors: VulnerableSector[];
  /** Type of disability when PWD is ticked (one of DISABILITY_TYPES); kept on this device, not sent to /api/profile. */
  disabilityType?: string;
  /** Household members besides the account holder. */
  household: SavedMember[];
}

export interface Session {
  user: Profile;
  role?: UserRole;
}

const SESSION_KEY = 'sinag.session';
const PROFILES_KEY = 'sinag.profiles';

export const emptyProfile = (email = ''): Profile => ({
  urn: '',
  firstName: '',
  middleName: '',
  lastName: '',
  email,
  birthday: '',
  sex: '',
  contact: '',
  address: '',
  sectors: [],
  household: [],
});

const withDefaults = (profile: Profile): Profile => ({ ...emptyProfile(profile.email), ...profile });

export function toSavedMember({ idFile, key: _key, ...member }: HouseholdMember, previous?: SavedMember): SavedMember {
  const idFileName = idFile?.name ?? previous?.idFileName;
  const saved: SavedMember = { ...member };
  if (previous?.id) saved.id = previous.id;
  if (idFileName) saved.idFileName = idFileName;
  return saved;
}

function toVulnerabilityCategory(sectors: readonly VulnerableSector[]): VulnerabilityCategory {
  if (sectors.includes('pwd')) return 'PWD';
  if (sectors.includes('senior')) return 'SENIOR';
  if (sectors.includes('pregnant')) return 'PREGNANT';
  if (sectors.includes('child')) return 'CHILDREN';
  return 'REGULAR';
}

const SECTOR_CATEGORY: Record<VulnerableSector, VulnerabilityCategory> = {
  pwd: 'PWD',
  senior: 'SENIOR',
  pregnant: 'PREGNANT',
  child: 'CHILDREN',
};

const toCategories = (sectors: readonly VulnerableSector[]) => sectors.map((sector) => SECTOR_CATEGORY[sector]);

/** The server's list when it has one; accounts saved before it kept only a single category. */
const sectorsFrom = (categories: readonly VulnerabilityCategory[] | undefined, single: VulnerabilityCategory) =>
  categories?.length ? categories.flatMap(fromVulnerabilityCategory) : fromVulnerabilityCategory(single);

function fromVulnerabilityCategory(category: VulnerabilityCategory): VulnerableSector[] {
  switch (category) {
    case 'PWD':
      return ['pwd'];
    case 'SENIOR':
      return ['senior'];
    case 'PREGNANT':
      return ['pregnant'];
    case 'CHILDREN':
      return ['child'];
    default:
      return [];
  }
}

function toFamilyMemberInput(member: SavedMember): FamilyMemberInput {
  return {
    firstName: member.firstName.trim(),
    middleName: member.middleName.trim() || undefined,
    lastName: member.lastName.trim(),
    relationship: member.relationship,
    birthday: member.birthday || null,
    category: toVulnerabilityCategory(member.sectors),
    categories: toCategories(member.sectors),
  };
}

function dtoMemberToSaved(dto: FamilyMemberDto, prev?: SavedMember): SavedMember {
  const sectors = dto.categories?.length || !prev?.sectors.length ? sectorsFrom(dto.categories, dto.category) : prev.sectors;
  const member: SavedMember = {
    id: dto.id,
    firstName: dto.firstName ?? dto.fullName.split(/\s+/)[0] ?? '',
    middleName: dto.middleName ?? prev?.middleName ?? '',
    lastName: dto.lastName ?? dto.fullName.split(/\s+/).slice(1).join(' ') ?? '',
    relationship: dto.relationship,
    birthday: dto.birthday ?? '',
    sex: prev?.sex ?? '',
    contact: prev?.contact ?? '',
    sectors,
    disabilityType: prev?.disabilityType ?? '',
  };
  if (prev?.idFileName) member.idFileName = prev.idFileName;
  return member;
}

function dtoToProfile(dto: UserProfileDto, cached?: Profile): Profile {
  const cachedMembers = cached?.household ?? [];
  return {
    urn: dto.urn ?? cached?.urn ?? '',
    firstName: dto.firstName ?? '',
    middleName: dto.middleName ?? '',
    lastName: dto.lastName ?? '',
    email: dto.email,
    birthday: dto.birthday ?? '',
    sex: cached?.sex ?? '',
    contact: dto.contactNumber ?? '',
    address: dto.address ?? '',
    sectors: dto.categories?.length || !cached?.sectors.length ? sectorsFrom(dto.categories, dto.primaryCategory) : cached.sectors,
    disabilityType: cached?.disabilityType ?? '',
    household: dto.familyMembers.map((member, index) => {
      const prev = cachedMembers.find((m) => m.id && m.id === member.id) ?? cachedMembers[index];
      return dtoMemberToSaved(member, prev);
    }),
  };
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeSession(value: Session | null, persist = true) {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (value !== null) {
      (persist ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(value));
    }
  } catch {
    // Private mode or full quota: session still lives for this tab.
  }
}

function writeProfiles(value: Record<string, Profile>) {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const readSession = (): Session | null => {
  if (!getAuthToken()) return null;
  const stored = read<Session | null>(SESSION_KEY, null);
  return stored?.user ? { ...stored, user: withDefaults(stored.user) } : null;
};

let session: Session | null = readSession();
let persistSession = typeof window !== 'undefined' && Boolean(localStorage.getItem(SESSION_KEY));
const listeners = new Set<() => void>();

function setSession(next: Session | null, persist = persistSession) {
  session = next;
  persistSession = persist;
  writeSession(next, persist);
  listeners.forEach((listener) => listener());
}

// Re-sync current session from /api/auth/me on startup when a JWT is present.
if (typeof window !== 'undefined' && getAuthToken()) {
  void fetchCurrentUser()
    .then((dto) => {
      const cached = storedProfile(dto.email) ?? session?.user;
      const profile = dtoToProfile(dto, cached);
      storeProfile(profile);
      setSession({ user: profile, role: dto.role }, persistSession);
    })
    .catch((err) => {
      if (err instanceof ApiError && err.status === 401) {
        signOut();
      }
    });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SESSION_KEY) return;
    session = readSession();
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, () => session);
}

const profileKey = (email: string) => email.trim().toLowerCase();

function storedProfile(email: string): Profile | undefined {
  const profile = read<Record<string, Profile>>(PROFILES_KEY, {})[profileKey(email)];
  return profile ? withDefaults(profile) : undefined;
}

function storeProfile(profile: Profile) {
  const all = read<Record<string, Profile>>(PROFILES_KEY, {});
  writeProfiles({ ...all, [profileKey(profile.email)]: profile });
}

export function rememberProfile(profile: Profile) {
  storeProfile(profile);
}

/** Registers a citizen account and household in the backend database. */
export async function registerUser(profile: Profile, password: string): Promise<void> {
  const res = await registerAccount({
    email: profile.email.trim(),
    password,
    firstName: profile.firstName.trim(),
    middleName: profile.middleName.trim() || undefined,
    lastName: profile.lastName.trim(),
    birthday: profile.birthday || null,
    address: profile.address.trim(),
    purok: splitAddress(profile.address).purok || undefined,
    contactNumber: profile.contact.trim(),
    primaryCategory: toVulnerabilityCategory(profile.sectors),
    categories: toCategories(profile.sectors),
    familyMembers: profile.household.map(toFamilyMemberInput),
  });
  const synced = dtoToProfile(res.user, profile);
  storeProfile(synced);
}

/** Authenticates against /api/auth/login, persists the JWT, and loads the user's profile. */
export async function signIn(email: string, password: string, remember = true): Promise<Session> {
  const res = await loginAccount({ email: email.trim(), password });
  loggedOutOnPurpose = false;
  setAuthToken(res.token, remember);
  const profile = dtoToProfile(res.user, storedProfile(res.user.email));
  storeProfile(profile);
  const next: Session = { user: profile, role: res.user.role };
  setSession(next, remember);
  return next;
}

let loggedOutOnPurpose = false;

export function signOut() {
  loggedOutOnPurpose = true;
  setAuthToken(null);
  setSession(null, false);
}

export const signedOutDestination = () => (loggedOutOnPurpose ? 'home' : 'sign-in');

export function clearSignOutDestination() {
  loggedOutOnPurpose = false;
}

/** Persists profile and household edits to /api/profile and /api/profile/family. */
export async function saveProfile(profile: Profile): Promise<void> {
  if (!session) throw new Error('You are signed out. Sign in again to save your profile.');
  const previousEmail = session.user.email;
  const previousMembers = session.user.household;

  await updateProfile({
    email: profile.email.trim(),
    firstName: profile.firstName.trim(),
    middleName: profile.middleName.trim() || undefined,
    lastName: profile.lastName.trim(),
    birthday: profile.birthday || null,
    address: profile.address.trim(),
    purok: splitAddress(profile.address).purok || undefined,
    contactNumber: profile.contact.trim(),
    primaryCategory: toVulnerabilityCategory(profile.sectors),
    categories: toCategories(profile.sectors),
  });

  const nextIds = new Set(profile.household.map((m) => m.id).filter((id): id is string => Boolean(id)));
  for (const prev of previousMembers) {
    if (prev.id && !nextIds.has(prev.id)) {
      await deleteFamilyMember(prev.id);
    }
  }
  for (const member of profile.household) {
    const input = toFamilyMemberInput(member);
    if (member.id) {
      await updateFamilyMember(member.id, input);
    } else {
      await addFamilyMember(input);
    }
  }

  const latestDto = await fetchProfile();
  const synced = dtoToProfile(latestDto, profile);
  storeProfile(synced);
  if (profileKey(previousEmail) !== profileKey(synced.email)) {
    const all = read<Record<string, Profile>>(PROFILES_KEY, {});
    delete all[profileKey(previousEmail)];
    writeProfiles(all);
  }
  setSession({ ...session, user: synced, role: latestDto.role }, persistSession);
}

/** Persists password changes via PUT /api/profile/password. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  if (!session) throw new Error('You are signed out. Sign in again to change your password.');
  if (!currentPassword || !newPassword) throw new Error('Fill in every password field.');
  await changePasswordApi({ currentPassword, newPassword });
}

export function displayName(user: Profile): string {
  const name = [user.firstName, user.lastName].map((part) => part.trim()).filter(Boolean).join(' ');
  return name || user.email;
}

export function initials(user: Profile): string {
  const letters = [user.firstName, user.lastName].map((part) => part.trim()[0]).filter(Boolean);
  return (letters.length ? letters.join('') : user.email.trim()[0] ?? '?').toUpperCase();
}
