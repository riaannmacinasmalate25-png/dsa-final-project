import { useId, useState } from 'react';
import { Link } from 'react-router';
import arrowDownIcon from '../../../assets/records/arrow-down.svg';
import { AddEvacuationCenterForm } from '../../../features/admin/evacuation/components/AddEvacuationCenterForm';
import { AddHazardZoneForm } from '../../../features/admin/evacuation/components/AddHazardZoneForm';
import { AdminEvacuationCenterCard } from '../../../features/admin/evacuation/components/AdminEvacuationCenterCard';
import { HazardZoneCard } from '../../../features/admin/evacuation/components/HazardZoneCard';
import { DefaultHazardMapsModal } from '../../../features/evacuation/components/DefaultHazardMapsModal';
import {
  DEFAULT_EVAC_LAYERS,
  type EvacLayerKey,
  type EvacLayerVisibility,
} from '../../../features/evacuation/components/EvacMapLayersControl';
import { useEvacuationRouting } from '../../../features/evacuation/useEvacuationRouting';
import { resetEvacuationCenterPerimeter, updateEvacuationCenter } from '../../../lib/evacuationCenters';
import { useHazardZones } from '../../../lib/hazardZones';
import { useWithBase } from '../../../lib/routeBase';
import { hotlinesPath } from '../../../routes';
import type { LatLng } from '../../../types/dashboard';
import { MobileEvacuationMap } from '../../features/evacuation/components/MobileEvacuationMap';

type MobileAdminTab = 'centers' | 'hazards';

/** Mobile Admin Evacuation & Hazard Plans: map with collapsible sheet to manage centers, perimeters, and hazard zones. */
export function MobileAdminEvacuationPage() {
  const { centers, selectedId, select, userLocation, locate, focus } = useEvacuationRouting();
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<MobileAdminTab>('centers');
  const [layers, setLayers] = useState<EvacLayerVisibility>(DEFAULT_EVAC_LAYERS);
  const [showHazards, setShowHazards] = useState(true);

  const [addingCenter, setAddingCenter] = useState(false);
  const [pickingPin, setPickingPin] = useState(false);
  const [draftPin, setDraftPin] = useState<LatLng | null>(null);

  const [editingPerimeterId, setEditingPerimeterId] = useState<string | null>(null);
  const [draftPerimeter, setDraftPerimeter] = useState<LatLng[]>([]);

  const [addingHazard, setAddingHazard] = useState(false);
  const [drawingHazard, setDrawingHazard] = useState(false);
  const [draftPolygon, setDraftPolygon] = useState<LatLng[]>([]);
  const [officialMapsOpen, setOfficialMapsOpen] = useState(false);
  const [mapFocus, setMapFocus] = useState<LatLng | null>(null);

  const listId = useId();
  const hazardZones = useHazardZones();
  const withBase = useWithBase();
  const fullCount = centers.filter((c) => c.isFull).length;

  const toggleLayer = (key: EvacLayerKey) => setLayers((curr) => ({ ...curr, [key]: !curr[key] }));

  const handleMapClick = (pos: LatLng) => {
    if (tab === 'centers' && editingPerimeterId) {
      setDraftPerimeter((prev) => [...prev, pos]);
      return;
    }
    if (tab === 'centers' && addingCenter && pickingPin) {
      setDraftPin(pos);
      setPickingPin(false);
      return;
    }
    if (tab === 'hazards' && addingHazard && drawingHazard) {
      setDraftPolygon((prev) => [...prev, pos]);
    }
  };

  return (
    <>
      <section aria-label="Admin evacuation map" className="relative isolate flex flex-1 flex-col">
        <div className="relative min-h-68 flex-1">
          <MobileEvacuationMap
            centers={centers}
            selectedId={selectedId}
            onSelect={(id) => {
              select(id);
              setMapFocus(null);
            }}
            userLocation={userLocation}
            focus={mapFocus ?? focus}
            onPickLocation={handleMapClick}
            hazardZones={hazardZones}
            showHazards={showHazards}
            layers={layers}
            onToggleLayer={toggleLayer}
            draftPin={addingCenter ? draftPin : null}
            draftPolygon={addingHazard ? draftPolygon : []}
            editingPerimeterId={tab === 'centers' ? editingPerimeterId : null}
            draftPerimeter={tab === 'centers' ? draftPerimeter : []}
            onMovePerimeterPoint={(idx, pos) =>
              setDraftPerimeter((prev) => prev.map((pt, i) => (i === idx ? pos : pt)))
            }
          />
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
              className="m-btn-compact bg-primary text-card shadow-mobile-button hover:brightness-110"
            >
              Emergency Hotlines
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 rounded-t-slide bg-white px-3.5 pt-3 pb-4 shadow-mobile-sheet">

          <section className="rounded-slide bg-white shadow-mobile-sheet">
            <h2>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => setOpen((value) => !value)}
                className="flex w-full cursor-pointer items-center justify-between py-3 pr-3.5 pl-4 text-base font-bold text-navy"
              >
                <span>
                  {tab === 'centers' ? (
                    <>
                      Manage Centers{' '}
                      <span className="ml-1 text-xs font-semibold text-danger">({fullCount} Full)</span>
                    </>
                  ) : (
                    <>
                      Hazard Zones{' '}
                      <span className="ml-1 text-xs font-semibold text-primary">
                        ({hazardZones.filter((z) => z.active).length} Active)
                      </span>
                    </>
                  )}
                </span>
                <img src={arrowDownIcon} alt="" className={`size-6 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
            </h2>
            {open && (
              <div id={listId} className="flex max-h-mobile-evac-list flex-col gap-3 overflow-y-auto px-3 pb-4">
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('centers');
                      setDrawingHazard(false);
                    }}
                    className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold ${
                      tab === 'centers' ? 'bg-navy text-white' : 'text-ink-soft'
                    }`}
                  >
                    Centers ({centers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('hazards');
                      setPickingPin(false);
                      setEditingPerimeterId(null);
                      setDraftPerimeter([]);
                    }}
                    className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold ${
                      tab === 'hazards' ? 'bg-navy text-white' : 'text-ink-soft'
                    }`}
                  >
                    Hazards ({hazardZones.length})
                  </button>
                </div>

                {tab === 'centers' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCenter((v) => !v);
                        setPickingPin(true);
                        setEditingPerimeterId(null);
                        setDraftPerimeter([]);
                      }}
                      className="m-btn w-full cursor-pointer bg-primary text-white"
                    >
                      {addingCenter ? 'Close New Center Form' : '+ Add New Evacuation Center'}
                    </button>
                    {addingCenter && (
                      <AddEvacuationCenterForm
                        pin={draftPin}
                        pickingOnMap={pickingPin}
                        onTogglePickOnMap={() => setPickingPin((v) => !v)}
                        onCancel={() => {
                          setAddingCenter(false);
                          setPickingPin(false);
                          setDraftPin(null);
                        }}
                        onCreated={(id) => {
                          setAddingCenter(false);
                          setPickingPin(false);
                          setDraftPin(null);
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
                            isEditingPerimeter={editingPerimeterId === center.id}
                            draftPerimeterCount={editingPerimeterId === center.id ? draftPerimeter.length : 0}
                            onStartEditPerimeter={() => {
                              setAddingCenter(false);
                              setPickingPin(false);
                              setEditingPerimeterId(center.id);
                              setDraftPerimeter([...center.coveragePolygon]);
                              setLayers((curr) => ({ ...curr, perimeters: true }));
                              select(center.id);
                              setMapFocus(center.position);
                            }}
                            onUndoPerimeterPoint={() => setDraftPerimeter((prev) => prev.slice(0, -1))}
                            onClearPerimeter={() => setDraftPerimeter([])}
                            onResetPerimeter={() => {
                              resetEvacuationCenterPerimeter(center.id);
                              setEditingPerimeterId(null);
                              setDraftPerimeter([]);
                            }}
                            onSavePerimeter={() => {
                              if (draftPerimeter.length >= 3) {
                                updateEvacuationCenter(center.id, { coveragePolygon: draftPerimeter });
                              }
                              setEditingPerimeterId(null);
                              setDraftPerimeter([]);
                            }}
                            onCancelPerimeter={() => {
                              setEditingPerimeterId(null);
                              setDraftPerimeter([]);
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingHazard((v) => !v);
                        setDrawingHazard(true);
                      }}
                      className="m-btn w-full cursor-pointer bg-danger text-white"
                    >
                      {addingHazard ? 'Close Hazard Form' : '+ Mark Hazard Land Zone'}
                    </button>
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
                        }}
                      />
                    )}
                    <ul className="flex flex-col gap-3">
                      {hazardZones.map((zone) => (
                        <li key={zone.id}>
                          <HazardZoneCard
                            zone={zone}
                            onFocus={() => {
                              if (zone.polygon.length > 0) {
                                setMapFocus(zone.polygon[0]);
                              }
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </section>
      {officialMapsOpen && <DefaultHazardMapsModal onExit={() => setOfficialMapsOpen(false)} />}
    </>
  );
}
