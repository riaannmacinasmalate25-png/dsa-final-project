import { useMemo, useSyncExternalStore } from 'react';
import { CENTER_PLANS, EVACUATION_CENTERS } from '../data/evacuation';
import type { Amenity, EvacuationCenter, LatLng } from '../types/dashboard';
import type { CenterPlan, EvacuationSite } from '../types/evacuation';
import { sharedStore } from './sharedStore';

export type ManagedCenter = EvacuationCenter;

/**
 * Shared evacuation center records (capacity, evacuees, coverage area, and full/available status),
 * plus admin-added evacuation centers. Saved on the server (localStorage keeps an offline copy) so
 * changes reach admin, public, dashboard, and mobile views.
 */
const OVERRIDES_KEY = 'evacuation-centers-records-v1';
const ADDED_KEY = 'evacuation-centers-added-v1';
const CHANGE = 'evacuation-centers-change';
const sharedOverrides = sharedStore(OVERRIDES_KEY, CHANGE);
const sharedAdded = sharedStore(ADDED_KEY, CHANGE);

interface CenterOverride {
  name?: string;
  address?: string;
  coverageArea?: string;
  coveragePolygon?: readonly LatLng[];
  capacity?: number;
  evacuees?: number;
  isFull?: boolean;
}

type OverridesMap = Record<string, CenterOverride>;

let cachedKey: string | undefined;
let cachedSnapshot: readonly EvacuationSite[] = EVACUATION_CENTERS;

/** Great-circle distance in km (used for distance fallback and admin-added centers). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function readOverrides(): { raw: string | null; map: OverridesMap } {
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    if (!raw) return { raw: null, map: {} };
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { raw, map: parsed as OverridesMap };
    }
  } catch {
    // Ignore malformed storage or private mode restrictions.
  }
  return { raw: null, map: {} };
}

function readAdded(): { raw: string | null; list: EvacuationSite[] } {
  try {
    const raw = localStorage.getItem(ADDED_KEY);
    if (!raw) return { raw: null, list: [] };
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return { raw, list: parsed as EvacuationSite[] };
    }
  } catch {
    // Ignore malformed storage or private mode restrictions.
  }
  return { raw: null, list: [] };
}

function getSnapshot(): readonly EvacuationSite[] {
  const { raw: rawOverrides, map } = readOverrides();
  const { raw: rawAdded, list: added } = readAdded();
  const key = `${rawOverrides ?? ''}|${rawAdded ?? ''}`;
  if (key === cachedKey) {
    return cachedSnapshot;
  }
  cachedKey = key;
  const combined = [...EVACUATION_CENTERS, ...added];
  cachedSnapshot = combined.map((center) => {
    const override = map[center.id];
    if (!override) return center;
    return {
      ...center,
      name: override.name ?? center.name,
      address: override.address ?? center.address,
      coverageArea: override.coverageArea ?? center.coverageArea,
      coveragePolygon: override.coveragePolygon ?? center.coveragePolygon,
      capacity: override.capacity ?? center.capacity,
      evacuees: override.evacuees ?? center.evacuees,
      isFull: override.isFull ?? center.isFull,
    };
  });
  return cachedSnapshot;
}

function notifyChange() {
  cachedKey = undefined;
  window.dispatchEvent(new Event(CHANGE));
}

function writeOverrides(map: OverridesMap) {
  try {
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Storage can be unavailable.
  }
  sharedOverrides.push(map);
  notifyChange();
}

function writeAdded(list: EvacuationSite[]) {
  try {
    localStorage.setItem(ADDED_KEY, JSON.stringify(list));
  } catch {
    // Storage can be unavailable.
  }
  sharedAdded.push(list);
  notifyChange();
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === OVERRIDES_KEY || event.key === ADDED_KEY) {
      cachedKey = undefined;
      onChange();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CHANGE, onChange);
  const unwatch = [sharedOverrides.watch(), sharedAdded.watch()];
  return () => {
    unwatch.forEach((stop) => stop());
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(CHANGE, onChange);
  };
}

/** Whether a center counts as Full: marked by an admin, or at capacity. */
export function isPlanFull(plan: CenterPlan): boolean {
  return plan.isFull ?? plan.evacuees >= plan.capacity;
}

/** Toggle a center between Full and Available (admin-only action). */
export function toggleEvacuationCenterFull(id: string) {
  const { map } = readOverrides();
  const current = getSnapshot().find((c) => c.id === id);
  if (!current) return;
  writeOverrides({
    ...map,
    [id]: {
      ...map[id],
      isFull: !current.isFull,
    },
  });
}

/** Update name, address, coverage area, perimeter polygon, evacuees, capacity, or full status for a center. */
export function updateEvacuationCenter(
  id: string,
  patch: {
    name?: string;
    address?: string;
    coverageArea?: string;
    coveragePolygon?: readonly LatLng[];
    capacity?: number;
    evacuees?: number;
    isFull?: boolean;
  },
) {
  const { map } = readOverrides();
  const current = getSnapshot().find((c) => c.id === id);
  if (!current) return;

  const nextCapacity = patch.capacity !== undefined ? Math.max(1, Math.floor(patch.capacity)) : current.capacity;
  const nextEvacuees = patch.evacuees !== undefined ? Math.max(0, Math.floor(patch.evacuees)) : current.evacuees;
  const nextFull =
    patch.isFull !== undefined
      ? patch.isFull
      : patch.evacuees !== undefined || patch.capacity !== undefined
        ? nextEvacuees >= nextCapacity
        : current.isFull;

  writeOverrides({
    ...map,
    [id]: {
      ...map[id],
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.address !== undefined ? { address: patch.address } : {}),
      ...(patch.coverageArea !== undefined ? { coverageArea: patch.coverageArea } : {}),
      ...(patch.coveragePolygon !== undefined && patch.coveragePolygon.length >= 3
        ? { coveragePolygon: patch.coveragePolygon }
        : {}),
      capacity: nextCapacity,
      evacuees: nextEvacuees,
      isFull: nextFull,
    },
  });
}

/** Restore a center's perimeter polygon to its default boundary. */
export function resetEvacuationCenterPerimeter(id: string) {
  const { map } = readOverrides();
  const existing = map[id];
  if (!existing?.coveragePolygon) return;
  const { coveragePolygon: _, ...rest } = existing;
  writeOverrides({
    ...map,
    [id]: rest,
  });
}

export interface NewEvacuationCenterInput {
  name: string;
  address: string;
  coverageArea: string;
  capacity: number;
  evacuees: number;
  isFull?: boolean;
  position: LatLng;
  amenities: readonly Amenity[];
}

/** Add a new evacuation center created by the admin. */
export function addEvacuationCenter(input: NewEvacuationCenterInput): EvacuationSite {
  const { list } = readAdded();
  const capacity = Math.max(1, Math.floor(input.capacity));
  const evacuees = Math.max(0, Math.floor(input.evacuees));
  const isFull = input.isFull ?? evacuees >= capacity;
  const [lat, lng] = input.position;
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);

  const created: EvacuationSite = {
    id: `custom-${slug || 'center'}-${Date.now().toString(36)}`,
    name: input.name.trim(),
    address: input.address.trim() || 'Barangay 1 (Poblacion), Bacacay',
    coverageArea: input.coverageArea.trim() || 'Barangay 1',
    coveragePolygon: [
      [lat + 0.0006, lng - 0.0007],
      [lat + 0.0006, lng + 0.0007],
      [lat - 0.0006, lng + 0.0007],
      [lat - 0.0006, lng - 0.0007],
    ],
    distanceKm: 0.2,
    position: [lat, lng],
    capacity,
    evacuees,
    isFull,
    amenities: input.amenities.length > 0 ? input.amenities : ['water', 'restroom'],
    isCustom: true,
    roadNode: '',
    via: input.address.trim() || 'Barangay Road',
  };

  writeAdded([...list, created]);
  return created;
}

/** Remove an admin-added evacuation center. */
export function deleteEvacuationCenter(id: string) {
  const { list } = readAdded();
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) return;
  const { map } = readOverrides();
  if (map[id]) {
    const { [id]: _, ...rest } = map;
    writeOverrides(rest);
  }
  writeAdded(next);
}

export function useEvacuationCenters(): readonly EvacuationCenter[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EVACUATION_CENTERS);
}

export function useEvacuationSites(): readonly EvacuationSite[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EVACUATION_CENTERS);
}

/** Live planning details per center id, combining static CENTER_PLANS metadata with admin updates & custom centers. */
export function useCenterPlans(): Readonly<Record<string, CenterPlan>> {
  const sites = useEvacuationSites();
  return useMemo(() => {
    const plans: Record<string, CenterPlan> = {};
    for (const site of sites) {
      const base = CENTER_PLANS[site.id];
      plans[site.id] = {
        kind: base?.kind ?? 'hall',
        evacuees: site.evacuees,
        capacity: site.capacity,
        families: base?.families ?? Math.max(0, Math.round(site.evacuees / 4)),
        coverage: site.coverageArea,
        planningArea: base?.planningArea ?? site.address,
        isFull: site.isFull,
      };
    }
    return plans;
  }, [sites]);
}

export function withPlans<T extends EvacuationCenter>(centers: readonly T[]): readonly T[] {
  return centers;
}
