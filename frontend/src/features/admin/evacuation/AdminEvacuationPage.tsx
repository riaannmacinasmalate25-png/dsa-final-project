import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '../../../components/PageHeader';
import { resetDefaultHazardZones, useHazardZones } from '../../../lib/hazardZones';
import { useWithBase } from '../../../lib/routeBase';
import { hotlinesPath } from '../../../routes';
import type { DisasterHazardType, LatLng } from '../../../types/dashboard';
import { DefaultHazardMapsModal } from '../../evacuation/components/DefaultHazardMapsModal';
import { EvacuationMap } from '../../evacuation/components/EvacuationMap';
import { useEvacuationRouting } from '../../evacuation/useEvacuationRouting';
import { AddEvacuationCenterForm } from './components/AddEvacuationCenterForm';
import { AddHazardZoneForm } from './components/AddHazardZoneForm';
import { AdminEvacuationCenterCard } from './components/AdminEvacuationCenterCard';
import { HazardZoneCard } from './components/HazardZoneCard';

type AdminTab = 'centers' | 'hazards';
type HazardFilter = 'all' | 'lahar' | 'flood' | 'storm-surge' | 'other';

const MAIN_HAZARDS: readonly DisasterHazardType[] = ['lahar', 'flood', 'storm-surge'];

/**
 * Admin Evacuation & Hazard Zone Management:
 * - Manage evacuation center capacity, evacuees, Full/Available toggles, and add new centers.
 * - Mark land zones as disaster hazards (Lahar, Flood, Storm Surge, etc.) and view official default maps.
 */
export function AdminEvacuationPage() {
  const { centers, selectedId, select, userLocation, locate, focus } = useEvacuationRouting();
  const hazardZones = useHazardZones();
  const withBase = useWithBase();

  const [tab, setTab] = useState<AdminTab>('centers');
  const [showHazards, setShowHazards] = useState(true);
  const [officialMapsOpen, setOfficialMapsOpen] = useState(false);

  // Add evacuation center state
  const [addingCenter, setAddingCenter] = useState(false);
  const [pickingCenterPin, setPickingCenterPin] = useState(false);
  const [draftCenterPin, setDraftCenterPin] = useState<LatLng | null>(null);

  // Add hazard zone state
  const [addingHazard, setAddingHazard] = useState(false);
  const [drawingHazard, setDrawingHazard] = useState(false);
  const [draftPolygon, setDraftPolygon] = useState<LatLng[]>([]);
  const [hazardFilter, setHazardFilter] = useState<HazardFilter>('all');
  const [mapFocus, setMapFocus] = useState<LatLng | null>(null);
  const fullCount = centers.filter((c) => c.isFull).length;
  const availableCount = centers.length - fullCount;
  const activeHazardCount = hazardZones.filter((z) => z.active).length;

  const filteredHazards = useMemo(() => {
    if (hazardFilter === 'all') return hazardZones;
    if (hazardFilter === 'other') return hazardZones.filter((z) => !MAIN_HAZARDS.includes(z.hazardType));
    return hazardZones.filter((z) => z.hazardType === hazardFilter);
  }, [hazardFilter, hazardZones]);

  const handleMapClick = (pos: LatLng) => {
    if (tab === 'centers' && addingCenter && pickingCenterPin) {
      setDraftCenterPin(pos);
      setPickingCenterPin(false);
      return;
    }
    if (tab === 'hazards' && addingHazard && drawingHazard) {
      setDraftPolygon((prev) => [...prev, pos]);
    }
  };

  const interactionHint =
    tab === 'centers' && addingCenter && pickingCenterPin
      ? 'Click anywhere on the map to place the new evacuation center pin.'
      : tab === 'hazards' && addingHazard && drawingHazard
        ? `Click on the map to mark the hazard zone boundary (${draftPolygon.length} points placed).`
        : null;

  const openCentersTab = () => {
    setTab('centers');
    setDrawingHazard(false);
  };

  const openHazardsTab = () => {
    setTab('hazards');
    setPickingCenterPin(false);
    setShowHazards(true);
  };

  return (
    <>
      <PageHeader
        title="EVACUATION PLANS"
        subtitle="Update evacuees, capacity and Full status. Residents see the changes right away."
      />
      <div className="flex gap-section page-gutter pt-canvas-top pb-canvas-bottom">
        <EvacuationMap
          centers={centers}
          selectedId={selectedId}
          onSelect={(id) => {
            select(id);
            setMapFocus(null);
          }}
          userLocation={userLocation}
          focus={mapFocus ?? focus}
          onPickLocation={handleMapClick}
          onLocate={locate}
          hazardZones={hazardZones}
          showHazards={showHazards}
          onToggleHazards={() => setShowHazards((v) => !v)}
          onOpenOfficialMaps={() => setOfficialMapsOpen(true)}
          draftPin={addingCenter ? draftCenterPin : null}
          draftPolygon={addingHazard ? draftPolygon : []}
          interactionHint={interactionHint}
        />

        <div className="flex h-evac-h w-evac-side shrink-0 flex-col gap-4">
          <section className="flex min-h-0 flex-1 flex-col rounded-panel bg-white pt-4 pr-3 pb-4 pl-5 shadow-soft">
            {/* Segmented Tab Switcher */}
            <div role="tablist" aria-label="Admin evacuation and hazard management" className="mr-2 grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'centers'}
                onClick={openCentersTab}
                className={`cursor-pointer rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                  tab === 'centers' ? 'bg-navy text-white shadow-sm' : 'text-ink-soft hover:text-ink'
                }`}
              >
                Evacuation Centers ({centers.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'hazards'}
                onClick={openHazardsTab}
                className={`cursor-pointer rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                  tab === 'hazards' ? 'bg-navy text-white shadow-sm' : 'text-ink-soft hover:text-ink'
                }`}
              >
                Hazard Zones ({activeHazardCount})
              </button>
            </div>

            {tab === 'centers' ? (
              <>
                <div className="mt-4 flex items-center justify-between gap-2 pr-2">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="type-card-title">Evacuation Centers</h2>
                    <p className="type-caption font-medium">
                      <span className="text-zone-safe">{availableCount} Available</span>
                      {' · '}
                      <span className="text-danger">{fullCount} Full</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCenter((v) => !v);
                      setPickingCenterPin(true);
                    }}
                    className="cursor-pointer rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white hover:brightness-110"
                  >
                    {addingCenter ? 'Close Form' : '+ Add Center'}
                  </button>
                </div>

                <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2">
                  {addingCenter && (
                    <AddEvacuationCenterForm
                      pin={draftCenterPin}
                      pickingOnMap={pickingCenterPin}
                      onTogglePickOnMap={() => setPickingCenterPin((v) => !v)}
                      onCancel={() => {
                        setAddingCenter(false);
                        setPickingCenterPin(false);
                        setDraftCenterPin(null);
                      }}
                      onCreated={(id) => {
                        setAddingCenter(false);
                        setPickingCenterPin(false);
                        setDraftCenterPin(null);
                        select(id);
                      }}
                    />
                  )}
                  <ul className="flex flex-col gap-3">
                    {centers.map((center) => (
                      <li key={center.id}>
                        <AdminEvacuationCenterCard
                          center={center}
                          selected={center.id === selectedId}
                          onSelect={() => {
                            select(center.id);
                            setMapFocus(null);
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <>
                <div className="mt-4 flex items-center justify-between gap-2 pr-2">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="type-card-title">Hazard Land Zones</h2>
                    <p className="type-caption text-muted">Mark areas susceptible to disasters</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingHazard((v) => !v);
                      setDrawingHazard(true);
                      setShowHazards(true);
                    }}
                    className="cursor-pointer rounded-lg bg-danger px-3 py-1.5 text-xs font-bold text-white hover:brightness-110"
                  >
                    {addingHazard ? 'Close Form' : '+ Mark Hazard'}
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pr-2">
                  {(
                    [
                      ['all', 'All'],
                      ['lahar', 'Lahar'],
                      ['flood', 'Flood'],
                      ['storm-surge', 'Storm Surge'],
                      ['other', 'Other'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHazardFilter(key)}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                        hazardFilter === key
                          ? 'bg-navy text-white'
                          : 'bg-surface text-ink-soft hover:bg-black/10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => resetDefaultHazardZones()}
                    className="ml-auto cursor-pointer text-[11px] font-semibold text-primary hover:underline"
                  >
                    Reset defaults
                  </button>
                </div>

                <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2">
                  {addingHazard && (
                    <AddHazardZoneForm
                      points={draftPolygon}
                      drawingOnMap={drawingHazard}
                      onToggleDrawing={() => setDrawingHazard((v) => !v)}
                      onUndoPoint={() => setDraftPolygon((prev) => prev.slice(0, -1))}
                      onClearPoints={() => setDraftPolygon([])}
                      onUseSamplePolygon={(poly) => {
                        setDraftPolygon([...poly]);
                        setDrawingHazard(false);
                      }}
                      onCancel={() => {
                        setAddingHazard(false);
                        setDrawingHazard(false);
                        setDraftPolygon([]);
                      }}
                      onCreated={() => {
                        setAddingHazard(false);
                        setDrawingHazard(false);
                        setDraftPolygon([]);
                        setShowHazards(true);
                      }}
                    />
                  )}
                  <ul className="flex flex-col gap-3">
                    {filteredHazards.map((zone) => (
                      <li key={zone.id}>
                        <HazardZoneCard
                          zone={zone}
                          onFocus={() => {
                            if (zone.polygon.length > 0) {
                              setMapFocus(zone.polygon[0]);
                              setShowHazards(true);
                            }
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </section>
          <Link
            to={withBase(hotlinesPath('police'))}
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
