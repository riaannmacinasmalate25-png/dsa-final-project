/**
 * Mayor's Command Center (Figma 282:2832) data shapes and placeholder content.
 *
 * Live: inventory items, bundles and stock movements come from the Spring Boot inventory API
 * (see useMayorDashboard). Everything in the PLACEHOLDER blocks below has no backend yet:
 * dispatch tracking, restock requests, evacuee counts and relief received per evacuation center.
 */
import type { ItemGroupKey } from '../admin/inventory';

export type StockLevel = 'in-stock' | 'low-stock' | 'no-stock';
export type DispatchStage = 'packed' | 'loaded' | 'in-transit' | 'delivered';
export type DispatchPriority = 'Urgent' | 'High' | 'Normal';

/** One row of "What's lacking in the inventory": on hand vs. the 3-day need. */
export interface Shortfall {
  /** Inventory item id; null for the sample rows shown while the backend is offline. */
  id: number | null;
  name: string;
  sku: string;
  group: ItemGroupKey;
  groupLabel: string;
  onHand: number;
  unit: string;
  needed: number;
  /** On hand as a share of the need, in percent (may exceed 100). */
  coverage: number;
  level: StockLevel;
  expiration: string | null;
  supplier: string | null;
  createdAt: string | null;
}

export interface MovementLog {
  id: string;
  time: string;
  detail: string;
  /** Signed change, e.g. "-50 boxes". */
  change: string;
  direction: 'in' | 'out';
}

export interface ActivityEntry extends MovementLog {
  item: string;
}

export interface BundleSummary {
  id: string;
  name: string;
  /** Second line: "240 bundles" or "0 more can be made". */
  headline: string;
  description: string;
  level: StockLevel;
  /** Pill text: Ready, Low Stock or No Stock. */
  pill: string;
}

export interface Dispatch {
  code: string;
  createdAt: Date;
  item: string;
  quantity: number;
  unit: string;
  /** Inventory item the stock came from, when the dispatch was made through the API. */
  itemId: number | null;
  centerId: string;
  team: string;
  priority: DispatchPriority;
  stage: DispatchStage;
  eta: string;
  /** Time each stage was reached, for the tracking timeline. */
  stageTimes: Partial<Record<DispatchStage, string>>;
  notes?: string;
  /** Units taken out of inventory when it was created; they go back to stock on a recall. */
  sentFromStock?: number;
}

export interface EvacuationCenterRelief {
  id: string;
  barangay: string;
  site: string;
  registered: number;
  served: number;
  families: number;
  seniors: number;
  pwd: number;
  pregnant: number;
  nextDistribution: string;
  /** Supplies already delivered here (in-transit ones come from the dispatch list). */
  received: { item: string; amount: string }[];
}

export const STAGES: readonly { key: DispatchStage; label: string }[] = [
  { key: 'packed', label: 'Packed' },
  { key: 'loaded', label: 'Loaded' },
  { key: 'in-transit', label: 'In transit' },
  { key: 'delivered', label: 'Delivered' },
];

export const STAGE_DETAIL: Record<DispatchStage, string> = {
  packed: 'Albay Astrodome warehouse',
  loaded: 'Checked by the warehouse officer',
  'in-transit': 'Left the warehouse',
  delivered: 'Received at the center',
};

/** Level from coverage: nothing on hand, below the need, or the need is covered. */
export function levelOf(onHand: number, coverage: number): StockLevel {
  if (onHand <= 0) return 'no-stock';
  return coverage < 100 ? 'low-stock' : 'in-stock';
}

/* ---------------------------------------------------------------- PLACEHOLDER: evacuees */

/** Registered evacuees across all centers. Placeholder until evacuee registration feeds this page. */
export const TOTAL_EVACUEES = 2960;
export const FAMILIES_REACHED = 412;

/** Groups among the people who received relief (Figma 284:3194). Placeholder. */
export const GROUPS_SERVED: readonly { key: string; label: string; value: number; tone: string }[] = [
  { key: 'seniors', label: 'Senior citizens', value: 238, tone: 'bg-success' },
  { key: 'pwd', label: 'PWD', value: 64, tone: 'bg-primary' },
  { key: 'pregnant', label: 'Pregnant women', value: 31, tone: 'bg-danger' },
  { key: 'children', label: 'Children', value: 702, tone: 'bg-navy' },
];

/**
 * Relief received per purok (Figma 284:3208, popup 297:3471). Placeholder.
 * Only Purok 1, 2 and 3 are listed (Kath, 11 Dec); together they keep the design's 1,846 of 2,960.
 */
export const EVACUATION_CENTERS: readonly EvacuationCenterRelief[] = [
  {
    id: 'purok-1',
    barangay: 'Purok 1',
    site: 'Purok 1 Evacuation Center',
    registered: 1180,
    served: 940,
    families: 236,
    seniors: 112,
    pwd: 30,
    pregnant: 14,
    nextDistribution: 'today, 2:00 PM',
    received: [
      { item: 'Family Relief Bundle', amount: '235 bundles' },
      { item: 'Drinking Water', amount: '480 bottles' },
    ],
  },
  {
    id: 'purok-2',
    barangay: 'Purok 2',
    site: 'Purok 2 Evacuation Center',
    registered: 1010,
    served: 604,
    families: 202,
    seniors: 81,
    pwd: 22,
    pregnant: 11,
    nextDistribution: 'today, 3:30 PM',
    received: [{ item: 'Family Relief Bundle', amount: '151 bundles' }],
  },
  {
    id: 'purok-3',
    barangay: 'Purok 3',
    site: 'Purok 3 Evacuation Center',
    registered: 770,
    served: 302,
    families: 154,
    seniors: 45,
    pwd: 12,
    pregnant: 6,
    nextDistribution: 'tomorrow, 9:00 AM',
    received: [{ item: 'Family Relief Bundle', amount: '76 bundles' }],
  },
];

/* ---------------------------------------------------------------- PLACEHOLDER: dispatches */

function todayAt(hours: number, minutes: number): Date {
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

/** Dispatch & Tracking cards (Figma 284:3080). Placeholder: there is no dispatch tracking backend yet. */
export const SAMPLE_DISPATCHES: readonly Dispatch[] = [
  {
    code: 'DSP-0145',
    createdAt: todayAt(10, 32),
    item: 'Emergency Medical Bundle',
    quantity: 12,
    unit: 'bundles',
    itemId: null,
    centerId: 'purok-3',
    team: 'BFP Rescue Van',
    priority: 'High',
    stage: 'packed',
    eta: '11:50 AM',
    stageTimes: { packed: '10:32 AM' },
  },
  {
    code: 'DSP-0144',
    createdAt: todayAt(10, 5),
    item: 'Drinking Water',
    quantity: 300,
    unit: 'bottles',
    itemId: null,
    centerId: 'purok-2',
    team: 'CDRRMO Truck 2',
    priority: 'Urgent',
    stage: 'loaded',
    eta: '11:15 AM',
    stageTimes: { packed: '10:05 AM', loaded: '10:21 AM' },
  },
  {
    code: 'DSP-0142',
    createdAt: todayAt(9, 15),
    item: 'Family Relief Bundle',
    quantity: 50,
    unit: 'bundles',
    itemId: null,
    centerId: 'purok-1',
    team: 'CDRRMO Truck 1',
    priority: 'Urgent',
    stage: 'in-transit',
    eta: '10:55 AM',
    stageTimes: { packed: '9:15 AM', loaded: '9:32 AM', 'in-transit': '9:40 AM' },
  },
  {
    code: 'DSP-0141',
    createdAt: todayAt(7, 40),
    item: 'Evacuation Center Bundle',
    quantity: 20,
    unit: 'bundles',
    itemId: null,
    centerId: 'purok-3',
    team: 'PNP Mobile 3',
    priority: 'Normal',
    stage: 'delivered',
    eta: '9:02 AM',
    stageTimes: { packed: '7:40 AM', loaded: '8:05 AM', 'in-transit': '8:20 AM', delivered: '9:02 AM' },
  },
];

/* ---------------------------------------------------------------- Offline samples (Figma content) */

/** Shortfall rows from the design, shown only while the inventory backend can't be reached. */
export const SAMPLE_SHORTFALLS: readonly Shortfall[] = [
  ['Drinking Water', 'DRW - 8917', 'beverages', 'Beverages', 0, 'bottles', 1480],
  ['Powdered Milk', 'FWI - 2026 - 005', 'food', 'Food', 0, 'pcs', 320],
  ['Family Food Pack', 'FFP - 0971', 'food', 'Food', 1, 'box', 740],
  ['Canned Goods', 'CDG - 2026 - 0918', 'food', 'Food', 35, 'cans', 1184],
  ['Trauma First Aid Kit', 'MED - 2026 - 8123', 'equipment', 'Equipment', 10, 'box', 60],
  ['Instant Noodles', 'FWI - 2026 - 003', 'food', 'Food', 220, 'pcs', 592],
  ['Coffee Pack', 'FWI - 2026 - 004', 'beverages', 'Beverages', 410, 'pcs', 296],
  ['Rescue Rope, 30m', 'RSG - 2026 - 030', 'equipment', 'Equipment', 20, 'pcs', 12],
].map(([name, sku, group, groupLabel, onHand, unit, needed]) => {
  const coverage = Math.round(((onHand as number) / (needed as number)) * 100);
  return {
    id: null,
    name: name as string,
    sku: sku as string,
    group: group as ItemGroupKey,
    groupLabel: groupLabel as string,
    onHand: onHand as number,
    unit: unit as string,
    needed: needed as number,
    coverage,
    level: levelOf(onHand as number, coverage),
    expiration: null,
    supplier: 'Government',
    createdAt: null,
  };
});

export const SAMPLE_ACTIVITY: readonly ActivityEntry[] = [
  { id: 'a1', time: 'Today, 10:40 AM', item: 'Family Food Pack', detail: 'Dispatched to Purok 1', change: '-50 boxes', direction: 'out' },
  {
    id: 'a2',
    time: 'Today, 10:12 AM',
    item: 'Relief goods distributed',
    detail: 'Purok 3 Evacuation Center · 96 families',
    change: '+388 people',
    direction: 'in',
  },
  { id: 'a3', time: 'Today, 9:58 AM', item: 'Trauma First Aid Kits', detail: 'Received from DOH Region V', change: '+12 Kits', direction: 'in' },
];

export const SAMPLE_BUNDLES: readonly BundleSummary[] = [
  { id: 'b1', name: 'Family Relief Bundle', headline: '240 bundles', description: 'Food, water, hygiene supplies', level: 'in-stock', pill: 'Ready' },
  { id: 'b2', name: 'Emergency Medical Bundle', headline: '96 bundles', description: 'First aid and trauma supplies', level: 'in-stock', pill: 'Ready' },
  { id: 'b3', name: 'Evacuation Center Bundle', headline: '44 bundles', description: 'Shelter and sanitation supplies', level: 'low-stock', pill: 'Low Stock' },
  { id: 'b4', name: 'DSWD Relief Goods', headline: '0 more can be made', description: 'Limiting item: Powdered Milk', level: 'no-stock', pill: 'No Stock' },
];

/** One household on a purok's relief list, for the claimed / not claimed table in the purok pop-up. */
export interface PurokClaim {
  reference: string;
  name: string;
  householdSize: number;
  claimed: boolean;
}

/**
 * Placeholder claim lists per purok. The relief queue tracks claims but not the purok a household
 * lives in, so these stand in until requests carry an address or purok.
 */
export const PUROK_CLAIMS: Readonly<Record<string, readonly PurokClaim[]>> = {
  'purok-1': [
    { reference: 'RR-0101', name: 'Maria Santos', householdSize: 5, claimed: true },
    { reference: 'RR-0102', name: 'Jose Dela Cruz', householdSize: 4, claimed: true },
    { reference: 'RR-0103', name: 'Ana Reyes', householdSize: 6, claimed: true },
    { reference: 'RR-0104', name: 'Pedro Bautista', householdSize: 3, claimed: false },
    { reference: 'RR-0105', name: 'Luz Garcia', householdSize: 7, claimed: true },
    { reference: 'RR-0106', name: 'Ramon Villanueva', householdSize: 4, claimed: false },
    { reference: 'RR-0107', name: 'Elena Mendoza', householdSize: 5, claimed: true },
    { reference: 'RR-0108', name: 'Carlos Ramos', householdSize: 2, claimed: true },
    { reference: 'RR-0109', name: 'Josefina Cruz', householdSize: 4, claimed: true },
    { reference: 'RR-0110', name: 'Rodrigo Salazar', householdSize: 6, claimed: false },
    { reference: 'RR-0111', name: 'Marites Lim', householdSize: 3, claimed: true },
    { reference: 'RR-0112', name: 'Benjamin Tan', householdSize: 5, claimed: true },
    { reference: 'RR-0113', name: 'Corazon Medina', householdSize: 2, claimed: false },
    { reference: 'RR-0114', name: 'Arnel Soriano', householdSize: 4, claimed: true },
  ],
  'purok-2': [
    { reference: 'RR-0201', name: 'Teresa Aquino', householdSize: 4, claimed: true },
    { reference: 'RR-0202', name: 'Manuel Castillo', householdSize: 6, claimed: false },
    { reference: 'RR-0203', name: 'Rosa Fernandez', householdSize: 3, claimed: true },
    { reference: 'RR-0204', name: 'Antonio Navarro', householdSize: 5, claimed: false },
    { reference: 'RR-0205', name: 'Carmen Torres', householdSize: 4, claimed: true },
    { reference: 'RR-0206', name: 'Ricardo Flores', householdSize: 6, claimed: false },
    { reference: 'RR-0207', name: 'Gloria Morales', householdSize: 2, claimed: true },
    { reference: 'RR-0208', name: 'Danilo Velasco', householdSize: 5, claimed: true },
    { reference: 'RR-0209', name: 'Remedios Santiago', householdSize: 3, claimed: false },
    { reference: 'RR-0210', name: 'Ernesto Dizon', householdSize: 4, claimed: true },
    { reference: 'RR-0211', name: 'Perla Jimenez', householdSize: 6, claimed: false },
    { reference: 'RR-0212', name: 'Rogelio Manalo', householdSize: 2, claimed: true },
  ],
  'purok-3': [
    { reference: 'RR-0301', name: 'Felipe Rivera', householdSize: 5, claimed: false },
    { reference: 'RR-0302', name: 'Cristina Lopez', householdSize: 4, claimed: true },
    { reference: 'RR-0303', name: 'Eduardo Gonzales', householdSize: 7, claimed: false },
    { reference: 'RR-0304', name: 'Lorna Pascual', householdSize: 3, claimed: false },
    { reference: 'RR-0305', name: 'Andres Mercado', householdSize: 5, claimed: true },
    { reference: 'RR-0306', name: 'Imelda Ocampo', householdSize: 4, claimed: false },
    { reference: 'RR-0307', name: 'Virgilio Domingo', householdSize: 6, claimed: true },
    { reference: 'RR-0308', name: 'Leticia Abad', householdSize: 3, claimed: false },
    { reference: 'RR-0309', name: 'Romeo Galang', householdSize: 5, claimed: false },
    { reference: 'RR-0310', name: 'Nenita Sison', householdSize: 4, claimed: true },
    { reference: 'RR-0311', name: 'Alfredo Bernardo', householdSize: 2, claimed: false },
  ],
};
