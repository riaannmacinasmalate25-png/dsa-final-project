import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  DEFAULT_EVAC_LAYERS,
  type EvacLayerKey,
  type EvacLayerVisibility,
} from '../../../features/evacuation/components/EvacMapLayersControl';
import { useEvacuationRouting } from '../../../features/evacuation/useEvacuationRouting';
import { getIncidentReturnTo } from '../../../features/incident-report/IncidentReportLayout';
import { useHazardZones } from '../../../lib/hazardZones';
import { useWithBase } from '../../../lib/routeBase';
import { hotlinesPath } from '../../../routes';
import { DefaultHazardMapsModal } from '../../../features/evacuation/components/DefaultHazardMapsModal';
import { MobileEvacuationCenters } from './components/MobileEvacuationCenters';
import { MobileEvacuationMap } from './components/MobileEvacuationMap';

/**
 * Evacuation Plans on mobile: the map on top, the controls and the collapsible centers list underneath.
 * `isolate` keeps the map's own layers (z-index up to 1000) inside this section, so the full-screen menu and the Official Barangay 1 Maps panel open over everything.
 */
export function MobileEvacuationPage() {
  const withBase = useWithBase();
  const returnTo = (useLocation().state as { returnTo?: string } | null)?.returnTo ?? getIncidentReturnTo();
  const { centers, selectedId, select, userLocation, setUserLocation, locate, focus } = useEvacuationRouting();
  const hazardZones = useHazardZones();
  const [layers, setLayers] = useState<EvacLayerVisibility>(DEFAULT_EVAC_LAYERS);
  const [showHazards, setShowHazards] = useState(true);
  const [officialMapsOpen, setOfficialMapsOpen] = useState(false);

  const toggleLayer = (key: EvacLayerKey) => setLayers((curr) => ({ ...curr, [key]: !curr[key] }));

  return (
    <>
      <section aria-label="Evacuation plans" className="relative isolate flex flex-1 flex-col">
        <div className="relative min-h-72 flex-1">
          <MobileEvacuationMap
            centers={centers}
            selectedId={selectedId}
            onSelect={select}
            userLocation={userLocation}
            focus={focus}
            onPickLocation={setUserLocation}
            hazardZones={hazardZones}
            layers={layers}
            onToggleLayer={toggleLayer}
            showHazards={showHazards}
          />
          {returnTo && (
            <Link
              to={returnTo}
              className="absolute top-3 left-3 z-500 flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-[11px] font-bold text-card shadow-soft hover:brightness-110"
            >
              <span aria-hidden="true">←</span> Back to Incident Report
            </Link>
          )}
          <div className="absolute top-3 right-3 z-500 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOfficialMapsOpen(true)}
              className="m-btn-compact cursor-pointer border border-navy/25 bg-white text-navy shadow-soft"
            >
              Official Barangay 1 Maps
            </button>
            <button
              type="button"
              onClick={() => setShowHazards((v) => !v)}
              className={`m-btn-compact cursor-pointer border shadow-soft ${ showHazards ? 'border-danger bg-danger text-white' : 'border-black/20 bg-white text-ink-soft' }`}
            >
              Hazards {showHazards ? 'On' : 'Off'}
            </button>
          </div>
          {/* Your location and Emergency Hotlines float on the map, apart from the Evacuation Centers sheet below. */}
          <div className="pointer-events-none absolute right-3.5 bottom-3 left-3.5 z-500 flex justify-between *:pointer-events-auto">
            <button
              type="button"
              onClick={locate}
              className="m-btn-compact cursor-pointer border border-ink-soft/50 bg-card text-ink-soft shadow-mobile-button"
            >
              <span aria-hidden className="size-3 rounded-full bg-you" />
              Your location
            </button>
            <Link
              to={withBase(hotlinesPath('police'))}
            state={returnTo ? { returnTo } : undefined}
              className="m-btn-compact cursor-pointer bg-primary text-card shadow-mobile-button hover:brightness-110"
            >
              Emergency Hotlines
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 rounded-t-slide bg-white px-3.5 pt-3 pb-4 shadow-mobile-sheet">
          <MobileEvacuationCenters centers={centers} selectedId={selectedId} onSelect={select} />
        </div>
      </section>
      {officialMapsOpen && <DefaultHazardMapsModal onExit={() => setOfficialMapsOpen(false)} />}
    </>
  );
}
