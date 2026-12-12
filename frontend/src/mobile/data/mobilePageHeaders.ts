import { matchPath } from 'react-router';

export interface MobilePageHeaderText {
  title: string;
  description: string;
}

type View = 'public' | 'admin' | 'mayor';

interface HeaderEntry extends MobilePageHeaderText {
  /** Paths relative to the view's root (no /admin or /mayor), matched with React Router's matchPath. */
  match: readonly string[];
  /** Views that use this entry; leave out for every view. */
  views?: readonly View[];
}

const TOPIC_LABEL: Record<string, string> = {
  typhoon: 'Typhoon',
  volcanic: 'Volcanic eruption',
  landslide: 'Landslide',
  flood: 'Flood',
  earthquake: 'Earthquake',
  fire: 'Fire',
};

/**
 * Title and description of the sticky mobile page header, per page. Every description names Barangay 1, Bacacay.
 * The first entry that matches wins, so view-specific and more specific paths come first.
 */
const HEADERS: readonly HeaderEntry[] = [
  // Dashboards
  {
    match: ['/dashboard/*', '/dashboard'],
    views: ['admin'],
    title: 'ADMIN DASHBOARD',
    description: 'Demographics, inventory, incidents and stock distribution for Barangay 1, Bacacay.',
  },
  {
    match: ['/dashboard'],
    views: ['mayor'],
    title: "MAYOR'S COMMAND CENTER",
    description: 'Relief inventory, dispatch and distribution for Barangay 1, Bacacay.',
  },
  {
    match: ['/dashboard/*', '/dashboard'],
    title: 'DASHBOARD',
    description: 'Weather, incidents, hotlines and evacuation at a glance for Barangay 1, Bacacay.',
  },

  // Evacuation and records
  {
    match: ['/evacuation-plans'],
    views: ['admin'],
    title: 'EVACUATION PLANS',
    description: 'Update evacuees, capacity and Full status of the centers in Barangay 1, Bacacay.',
  },
  {
    match: ['/evacuation-plans'],
    title: 'EVACUATION PLANS',
    description: 'Evacuation centers, capacity and the nearest safe shelter in Barangay 1, Bacacay.',
  },
  {
    match: ['/historical-records'],
    title: 'HISTORICAL RECORDS',
    description: 'Past typhoons that affected Barangay 1, Bacacay: dates, affected areas and damage.',
  },

  // Incident report
  {
    match: ['/incident-report'],
    views: ['admin'],
    title: 'INCIDENT REPORT',
    description: 'Review, assign and resolve the incident tickets reported in Barangay 1, Bacacay.',
  },
  {
    match: ['/incident-report'],
    views: ['mayor'],
    title: 'INCIDENT REPORT',
    description: 'View-only list of the incident tickets reported in Barangay 1, Bacacay.',
  },
  {
    match: ['/incident-report/track-status'],
    title: 'TRACK STATUS',
    description: 'Follow the status of the reports you sent to Barangay 1, Bacacay BDRRMC.',
  },
  {
    match: ['/incident-report/*', '/incident-report'],
    title: 'INCIDENT REPORT',
    description: 'Report hazards and emergencies for a rapid response from Barangay 1, Bacacay BDRRMC.',
  },

  // Hotlines and Information Center
  {
    match: ['/hotlines/*', '/hotlines'],
    title: 'EMERGENCY HOTLINES',
    description: 'Get help, stay informed and reach the right agency for Barangay 1, Bacacay.',
  },
  {
    match: ['/information-center/first-aid/*', '/information-center'],
    title: 'INFORMATION CENTER',
    description: 'Disaster guides, first aid and go-bag checklists for Barangay 1, Bacacay.',
  },

  // Relief goods
  {
    match: ['/queue'],
    views: ['admin'],
    title: 'RELIEF GOODS DISTRIBUTION',
    description: 'Monitor and manage relief distribution for households in Barangay 1, Bacacay.',
  },
  {
    match: ['/queue'],
    title: 'RELIEF GOODS DISTRIBUTION',
    description: 'Prioritization and scheduling of relief goods for households in Barangay 1, Bacacay.',
  },

  // Inventory (admin and Mayor)
  {
    match: ['/inventory/items'],
    title: 'INVENTORY ITEMS',
    description: 'Every relief item in stock for Barangay 1, Bacacay.',
  },
  {
    match: ['/inventory/bundles'],
    title: 'BUNDLES',
    description: 'Pre-packed relief kits ready for households in Barangay 1, Bacacay.',
  },
  {
    match: ['/inventory/log'],
    title: 'STOCK MOVEMENT',
    description: 'Every item received, released and adjusted in the Barangay 1, Bacacay inventory.',
  },
  {
    match: ['/inventory/*', '/inventory'],
    title: 'INVENTORY OVERVIEW',
    description: 'Status of the relief supplies of Barangay 1, Bacacay.',
  },

  // Profile menu pages
  {
    match: ['/account/profile'],
    title: 'EDIT PROFILE',
    description: 'Update your name, contact details and household in Barangay 1, Bacacay.',
  },
  {
    match: ['/account/settings'],
    title: 'ACCOUNT SETTINGS',
    description: 'Manage how you sign in to SINAG for Barangay 1, Bacacay.',
  },
];

const FALLBACK: MobilePageHeaderText = {
  title: 'SINAG',
  description: 'Disaster risk reduction and management for Barangay 1, Bacacay.',
};

/** Header text for a pathname, given the root of the view it is under ('' for public, '/admin', '/mayor'). */
export function mobilePageHeader(pathname: string, routeBase: string): MobilePageHeaderText {
  const view: View = routeBase === '/admin' ? 'admin' : routeBase === '/mayor' ? 'mayor' : 'public';
  const path = routeBase && pathname.startsWith(routeBase) ? pathname.slice(routeBase.length) || '/' : pathname;

  // A disaster guide names its topic: "Typhoon preparedness guide for Barangay 1, Bacacay."
  const guide = matchPath('/information-center/:topic', path);
  const topic = guide?.params.topic;
  if (topic && TOPIC_LABEL[topic]) {
    return {
      title: 'INFORMATION CENTER',
      description: `${TOPIC_LABEL[topic]} preparedness guide for Barangay 1, Bacacay.`,
    };
  }

  const entry = HEADERS.find(
    (header) => (!header.views || header.views.includes(view)) && header.match.some((pattern) => matchPath(pattern, path)),
  );
  return entry ?? FALLBACK;
}
