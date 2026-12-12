import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Outlet } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { formatDate } from '../../lib/dates';
import { getIncidentSummary, subscribeToIncidentChanges } from '../../services/api';
import { getReporterAccountPrefill } from '../auth/accountSession';
import type { IncidentFormState } from './types';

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

function createInitialFormState(): IncidentFormState {
  const prefill = getReporterAccountPrefill();
  return {
    firstName: prefill?.firstName ?? '',
    middleName: prefill?.middleName ?? '',
    lastName: prefill?.lastName ?? '',
    suffix: 'None',
    reporterName: prefill?.reporterName ?? '',
    reporterAffiliation: '',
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
  // No-op when using in-memory layout state
}

/** Shared provider for desktop and mobile Incident Report flows. */
export function IncidentReportProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<IncidentFormState>(createInitialFormState);
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'pinned' | 'unavailable'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);

  const updateForm = useCallback((patch: Partial<IncidentFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetForm = useCallback(() => {
    setForm((prev) => ({
      ...createInitialFormState(),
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
