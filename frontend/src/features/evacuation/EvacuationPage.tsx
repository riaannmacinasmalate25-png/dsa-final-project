import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { getIncidentReturnTo } from '../incident-report/IncidentReportLayout';
import { useHazardZones } from '../../lib/hazardZones';
import { useWithBase } from '../../lib/routeBase';
import { hotlinesPath } from '../../routes';
import { DefaultHazardMapsModal } from './components/DefaultHazardMapsModal';
import { EvacuationCenterList } from './components/EvacuationCenterList';
import { EvacuationMap } from './components/EvacuationMap';
import { DEFAULT_EVAC_LAYERS, type EvacLayerKey, type EvacLayerVisibility } from './components/EvacMapLayersControl';
import { useEvacuationRouting } from './useEvacuationRouting';

/**
 * Evacuation Plans (flow screen 5). Selecting a center highlights it and pans the map.
 * Centers are ranked by road distance (Dijkstra in the backend) from your location or a point you click on the map.
 */
export function EvacuationPage() {
  const withBase = useWithBase();
  // Set when opened from the Incident Report's "Open Disaster Safeway" button; the draft is saved, so going back restores it.
  const returnTo = (useLocation().state as { returnTo?: string } | null)?.returnTo ?? getIncidentReturnTo();
  const { centers, selectedId, select, userLocation, setUserLocation, locate, focus } = useEvacuationRouting();
  const hazardZones = useHazardZones();
  const [layers, setLayers] = useState<EvacLayerVisibility>(DEFAULT_EVAC_LAYERS);
  const [officialMapsOpen, setOfficialMapsOpen] = useState(false);

  const toggleLayer = (key: EvacLayerKey) => setLayers((curr) => ({ ...curr, [key]: !curr[key] }));

  return (
    <>
      <PageHeader
        title="EVACUATION PLANS"
        subtitle="Evacuation centers, perimeters, capacity, and hazard layers for Barangay 1, Bacacay."
      />
      <div className={`relative flex gap-section page-gutter pb-canvas-bottom ${returnTo ? 'pt-17' : 'pt-canvas-top'}`}>
        {returnTo && (
          <Link
            to={returnTo}
            className="absolute top-canvas-top left-page-x flex h-control-compact items-center gap-2 rounded-xl bg-primary px-compact-x type-button text-card shadow-raised hover:brightness-110"
          >
            <span aria-hidden="true">←</span> Back to Incident Report
          </Link>
        )}
        <EvacuationMap
          centers={centers}
          selectedId={selectedId}
          onSelect={select}
          userLocation={userLocation}
          focus={focus}
          onPickLocation={setUserLocation}
          onLocate={locate}
          hazardZones={hazardZones}
          layers={layers}
          onToggleLayer={toggleLayer}
          onOpenOfficialMaps={() => setOfficialMapsOpen(true)}
        />
        <div className="flex h-evac-h w-evac-side shrink-0 flex-col gap-5">
          <EvacuationCenterList centers={centers} selectedId={selectedId} onSelect={select} />
          <Link
            to={withBase(hotlinesPath('police'))}
            state={returnTo ? { returnTo } : undefined}
            className="flex h-15 shrink-0 items-center justify-center rounded-xl bg-primary text-body font-bold text-card hover:brightness-110"
          >
            Emergency Hotlines
          </Link>
        </div>
      </div>
      {officialMapsOpen && <DefaultHazardMapsModal onExit={() => setOfficialMapsOpen(false)} />}
    </>
  );
}
