import { formatMobileNumber, fullReporterName } from '../incident-report/reportFormat';

export interface AccountProfile {
  email: string;
  firstName: string;
  middleName: string;
  lastName: string;
  affiliation?: string;
  contact: string;
}

const REGISTERED_ACCOUNTS_KEY = 'sinag.registeredAccounts';
const LAST_REGISTERED_KEY = 'sinag.lastRegisteredAccount';
const ACTIVE_SESSION_KEY = 'sinag.activeAccount';

function safeStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string): T | null {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function titleWord(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/** Extracts name parts from multi-word personal emails like juan.santos.cruz@domain.com. */
function inferNameFromEmail(email: string): Pick<AccountProfile, 'firstName' | 'middleName' | 'lastName'> {
  const local = normalizeEmail(email).split('@')[0] ?? '';
  const tokens = local
    .split(/[._-]+/)
    .map((part) => part.replace(/\d+/g, '').trim())
    .filter((part) => part.length >= 2);
  if (tokens.length < 2) {
    return { firstName: '', middleName: '', lastName: '' };
  }
  const [first, ...rest] = tokens;
  const last = rest[rest.length - 1];
  const middle = rest.slice(0, -1).map(titleWord).join(' ');
  return {
    firstName: titleWord(first),
    middleName: middle,
    lastName: titleWord(last),
  };
}

function normalizeProfile(profile: AccountProfile): AccountProfile {
  return {
    email: normalizeEmail(profile.email),
    firstName: profile.firstName.trim(),
    middleName: profile.middleName.trim(),
    lastName: profile.lastName.trim(),
    affiliation: profile.affiliation?.trim() ?? '',
    contact: profile.contact ? formatMobileNumber(profile.contact) : '',
  };
}

/** Saves a newly registered resident profile so both Sign In and Incident Report can pre-fill it. */
export function saveRegisteredAccount(profile: AccountProfile): void {
  const clean = normalizeProfile(profile);
  if (!clean.email) return;
  const directory = readJson<Record<string, AccountProfile>>(REGISTERED_ACCOUNTS_KEY) ?? {};
  directory[clean.email] = clean;
  writeJson(REGISTERED_ACCOUNTS_KEY, directory);
  writeJson(LAST_REGISTERED_KEY, clean);
  safeStorage()?.removeItem(ACTIVE_SESSION_KEY);
}

/** Records the active logged-in session, pulling details from a matching registered account if present. */
export function signInWithAccount(email: string): AccountProfile {
  const key = normalizeEmail(email);
  const directory = readJson<Record<string, AccountProfile>>(REGISTERED_ACCOUNTS_KEY) ?? {};
  const existing = directory[key];
  const session: AccountProfile = existing
    ? normalizeProfile(existing)
    : {
        email: key,
        ...inferNameFromEmail(key),
        affiliation: '',
        contact: '',
      };
  writeJson(ACTIVE_SESSION_KEY, session);
  return session;
}

/** Returns the active logged-in profile, checking persistent session first. */
export function getActiveOrRegisteredAccount(): AccountProfile | null {
  if (typeof window !== 'undefined') {
    try {
      const rawSession = window.localStorage.getItem('sinag.session') ?? window.sessionStorage.getItem('sinag.session');
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as { user?: Partial<AccountProfile> } | null;
        if (parsed?.user && (parsed.user.firstName || parsed.user.lastName || parsed.user.contact)) {
          return normalizeProfile({
            email: parsed.user.email ?? '',
            firstName: parsed.user.firstName ?? '',
            middleName: parsed.user.middleName ?? '',
            lastName: parsed.user.lastName ?? '',
            contact: parsed.user.contact ?? '',
          });
        }
      }
    } catch {
      // Ignore storage/parse errors
    }
  }
  const active = readJson<AccountProfile>(ACTIVE_SESSION_KEY);
  if (active && (active.firstName || active.lastName || active.affiliation || active.contact)) {
    return normalizeProfile(active);
  }
  const registered = readJson<AccountProfile>(LAST_REGISTERED_KEY);
  if (registered) {
    return normalizeProfile(registered);
  }
  return active ? normalizeProfile(active) : null;
}

/** Prefill shape for Incident Report Step 01 (desktop & mobile). */
export function getReporterAccountPrefill(): {
  firstName: string;
  middleName: string;
  lastName: string;
  reporterName: string;
  reporterAffiliation: string;
  reporterContact: string;
} | null {
  const profile = getActiveOrRegisteredAccount();
  if (!profile) return null;
  const reporterName = fullReporterName({
    firstName: profile.firstName,
    middleName: profile.middleName,
    lastName: profile.lastName,
    suffix: 'None',
  });
  const reporterAffiliation = profile.affiliation ?? '';
  if (!reporterName && !reporterAffiliation && !profile.contact) return null;
  return {
    firstName: profile.firstName,
    middleName: profile.middleName,
    lastName: profile.lastName,
    reporterName,
    reporterAffiliation,
    reporterContact: profile.contact,
  };
}
