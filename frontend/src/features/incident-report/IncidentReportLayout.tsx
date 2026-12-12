import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { formatDate } from '../../lib/dates';
import { getIncidentSummary, subscribeToIncidentChanges } from '../../services/api';
import { getReporterAccountPrefill } from '../auth/accountSession';
import type { IncidentFormState } from './types';

const DRAFT_STORAGE_KEY = 'sinag.incidentDraft';
const RETURN_TO_STORAGE_KEY = 'sinag.incidentReturnTo';
let cachedEvidenceFiles: File[] = [];

type SerializableDraft = Omit<IncidentFormState, 'evidenceFiles'>;

function readSavedDraft(): Partial<SerializableDraft> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<SerializableDraft>) : null;
  } catch {
    return null;
  }
}

function writeSavedDraft(form: IncidentFormState): void {
  const { evidenceFiles, ...rest } = form;
  cachedEvidenceFiles = evidenceFiles;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(rest));
  } catch {
    // Ignore storage errors
  }
}

export function saveIncidentReturnTo(path: string): void {
  if (typeof window === 'undefined' || !path) return;
  try {
    window.sessionStorage.setItem(RETURN_TO_STORAGE_KEY, path);
  } catch {
    // Ignore storage errors
  }
}

export function getIncidentReturnTo(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.sessionStorage.getItem(RETURN_TO_STORAGE_KEY);
    return value || null;
  } catch {
    return null;
  }
}

function currentDateString(): string {
  return formatDate(new Date());
}

function currentTimeString(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function createFreshFormState(): IncidentFormState {
  const prefill = getReporterAccountPrefill();
  return {
    firstName: prefill?.firstName ?? '',
    middleName: prefill?.middleName ?? '',
    lastName: prefill?.lastName ?? '',
    suffix: 'None',
    reporterName: prefill?.reporterName ?? '',
    reporterAffiliation: prefill?.reporterAffiliation ?? '',
    reporterContact: prefill?.reporterContact ?? '',
    keepConfidential: false,
    category: null,
    subCategory: null,
    customIssue: '',
    priority: null,
    authoritiesNotified: false,
    purok: '',
    street: '',
    locationText: '',
    dateObserved: currentDateString(),
    timeObserved: currentTimeString(),
    latitude: null,
    longitude: null,
    gpsAccuracyMeters: null,
    hazardTags: [],
    description: '',
    visibleHazards: '',
    estimatedAffectedPeople: '',
    evidenceFiles: [],
  };
}

function createInitialFormState(): IncidentFormState {
  const fresh = createFreshFormState();
  const saved = readSavedDraft();
  if (!saved) {
    return fresh;
  }
  return {
    ...fresh,
    ...saved,
    firstName: saved.firstName || fresh.firstName,
    middleName: saved.middleName || fresh.middleName,
    lastName: saved.lastName || fresh.lastName,
    reporterName: saved.reporterName || fresh.reporterName,
    reporterAffiliation: fresh.reporterAffiliation || saved.reporterAffiliation || '',
    reporterContact: saved.reporterContact || fresh.reporterContact,
    hazardTags: Array.isArray(saved.hazardTags) ? saved.hazardTags : fresh.hazardTags,
    evidenceFiles: cachedEvidenceFiles,
  };
}

interface IncidentReportContextValue {
  form: IncidentFormState;
  updateForm: (patch: Partial<IncidentFormState>) => void;
  resetForm: () => void;
  activeCount: number | null;
  refreshSummary: () => Promise<void>;
  gpsStatus: 'idle' | 'locating' | 'pinned' | 'unavailable';
  gpsError: string | null;
  repinGps: () => void;
}

const IncidentReportContext = createContext<IncidentReportContextValue | null>(null);

export function useOptionalIncidentReportForm(): IncidentReportContextValue | null {
  return useContext(IncidentReportContext);
}

export function useIncidentReportForm(): IncidentReportContextValue {
  const ctx = useContext(IncidentReportContext);
  if (!ctx) {
    throw new Error('useIncidentReportForm must be used within IncidentReportLayout');
  }
  return ctx;
}

/** Clears saved draft state on submit or reset (shared with mobile flow). */
export function clearIncidentDraft(): void {
  cachedEvidenceFiles = [];
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    window.sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/** Shared provider for desktop and mobile Incident Report flows. */
export function IncidentReportProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [form, setForm] = useState<IncidentFormState>(createInitialFormState);
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'pinned' | 'unavailable'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    if (!location.pathname.endsWith('/track-status')) {
      saveIncidentReturnTo(location.pathname);
    }
  }, [location.pathname]);

  const updateForm = useCallback((patch: Partial<IncidentFormState>) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      writeSavedDraft(next);
      return next;
    });
  }, []);

  const resetForm = useCallback(() => {
    clearIncidentDraft();
    setForm((prev) => ({
      ...createFreshFormState(),
      latitude: prev.latitude,
      longitude: prev.longitude,
      gpsAccuracyMeters: prev.gpsAccuracyMeters,
    }));
  }, []);

  const refreshSummary = useCallback(async () => {
    try {
      const summary = await getIncidentSummary();
      setActiveCount(summary.activeReports);
    } catch {
      // Keep prior count if backend is unreachable
    }
  }, []);

  const repinGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unavailable');
      setGpsError('Geolocation is not supported by this browser.');
      return;
    }
    setGpsStatus('locating');
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          gpsAccuracyMeters: Math.round(position.coords.accuracy),
        }));
        setGpsStatus('pinned');
      },
      (err) => {
        setGpsStatus('unavailable');
        setGpsError(err.message || 'Unable to acquire GPS coordinates.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const summary = await getIncidentSummary();
        if (active) setActiveCount(summary.activeReports);
      } catch {
        // Keep prior count if backend is unreachable
      }
    })();
    const unsubscribe = subscribeToIncidentChanges(() => {
      void refreshSummary();
    });
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!active) return;
          setForm((prev) => ({
            ...prev,
            latitude: Number(position.coords.latitude.toFixed(6)),
            longitude: Number(position.coords.longitude.toFixed(6)),
            gpsAccuracyMeters: Math.round(position.coords.accuracy),
          }));
          setGpsStatus('pinned');
        },
        (err) => {
          if (!active) return;
          setGpsStatus('unavailable');
          setGpsError(err.message || 'Unable to acquire GPS coordinates.');
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
      );
    }
    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshSummary]);

  return (
    <IncidentReportContext.Provider
      value={{
        form,
        updateForm,
        resetForm,
        activeCount,
        refreshSummary,
        gpsStatus,
        gpsError,
        repinGps,
      }}
    >
      {children}
    </IncidentReportContext.Provider>
  );
}

/** Shared frame for the report form and Track Status: page header and shared form state. */
export function IncidentReportLayout() {
  return (
    <IncidentReportProvider>
      <PageHeader
        title="INCIDENT REPORT"
        subtitle="Official community reporting portal for hazards, emergencies, and rapid barangay response — Barangay 1, Bacacay BDRRMC."
      />
      <Outlet />
    </IncidentReportProvider>
  );
}
