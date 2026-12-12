import { useState } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Marker, Polygon, TileLayer, Tooltip } from 'react-leaflet';
import evacMarkerIcon from '../../../assets/dashboard/evac-marker.png';
import { HAZARD_RISK_META, HAZARD_TYPE_META } from '../../../data/barangayMap';
import { EVACUATION_MAP_CENTER, EVACUATION_MAP_ZOOM } from '../../../data/evacuation';
import { ZoneLayers } from '../../dashboard/map/ZoneLayers';
import '../../../lib/map/leafletPatches';
import { MAP_ATTRIBUTION, MAP_MAX_NATIVE_ZOOM, MAP_MAX_ZOOM, MAP_TILE_URL } from '../../../lib/map/mapConfig';
import type { EvacuationCenter, HazardLandZone, LatLng } from '../../../types/dashboard';
import type { RoutedCenter } from '../../../types/evacuation';
import { FlyToCenter } from './FlyToCenter';
import { MapZoomButtons } from './MapZoomButtons';
import { PickLocationOnClick } from './PickLocationOnClick';
import { PlanningZonesLegend } from './PlanningZonesLegend';

const EVAC_ICON = L.icon({ iconUrl: evacMarkerIcon, iconSize: [36, 32], iconAnchor: [18, 28] });
const USER_STYLE = { className: 'map-user' };
const DRAFT_PIN_STYLE = { color: '#1f5fa8', fillColor: '#1f5fa8', fillOpacity: 0.9, weight: 2 };
const DRAFT_VERTEX_STYLE = { color: '#1f5fa8', fillColor: '#ffffff', fillOpacity: 1, weight: 2 };
const ZONES_VISIBLE = { safe: true, danger: false, evacuation: false } as const;

interface EvacuationMapProps {
  centers: readonly (EvacuationCenter | RoutedCenter)[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  userLocation?: LatLng;
  /** Where the map should fly to. */
  focus?: LatLng | null;
  onPickLocation?: (position: LatLng) => void;
  onLocate?: () => void;
  /** Active hazard land zones to overlay on the map. */
  hazardZones?: readonly HazardLandZone[];
  showHazards?: boolean;
  onToggleHazards?: () => void;
  onOpenOfficialMaps?: () => void;
  /** Admin pin placement preview when adding a new evacuation center. */
  draftPin?: LatLng | null;
  /** Admin polygon preview when marking a new hazard land zone. */
  draftPolygon?: readonly LatLng[];
  /** Optional instruction pill shown on the map while admin is picking a pin or drawing a zone. */
  interactionHint?: string | null;
}

/**
 * Map of evacuation centers, editable planning overlays, and hazard zones.
 * `isolate` keeps the map's controls (z-500) inside this section, so the Official Barangay 1 Maps panel opens over them.
 */
export function EvacuationMap({
  centers,
  selectedId,
  onSelect,
  userLocation,
  focus = null,
  onPickLocation,
  onLocate,
  hazardZones = [],
  showHazards = false,
  onToggleHazards,
  onOpenOfficialMaps,
  draftPin = null,
  draftPolygon = [],
  interactionHint = null,
}: EvacuationMapProps) {
  const [map, setMap] = useState<L.Map | null>(null);
  const activeHazards = showHazards ? hazardZones.filter((z) => z.active) : [];

  return (
    <section aria-label="Evacuation map" className="relative isolate h-evac-h min-w-0 flex-1 overflow-hidden rounded-panel bg-white">
      <MapContainer
        ref={setMap}
        center={EVACUATION_MAP_CENTER}
        zoom={EVACUATION_MAP_ZOOM}
        maxZoom={MAP_MAX_ZOOM}
        zoomControl={false}
        className="size-full"
      >
        <TileLayer
          attribution={MAP_ATTRIBUTION}
          url={MAP_TILE_URL}
          maxZoom={MAP_MAX_ZOOM}
          maxNativeZoom={MAP_MAX_NATIVE_ZOOM}
        />
        <ZoneLayers visible={ZONES_VISIBLE} />

        {activeHazards.map((zone) => {
          const typeMeta = HAZARD_TYPE_META[zone.hazardType];
          const riskMeta = HAZARD_RISK_META[zone.riskLevel];
          return (
            <Polygon key={zone.id} positions={[...zone.polygon]} className={riskMeta.zoneClass}>
              <Tooltip sticky>
                <div className="max-w-60 space-y-0.5">
                  <div className="text-xs font-extrabold uppercase">
                    {typeMeta.label} · {riskMeta.label} Risk
                  </div>
                  <div className="text-xs font-bold">{zone.name}</div>
                  {zone.description && <div className="text-[11px] leading-snug">{zone.description}</div>}
                </div>
              </Tooltip>
            </Polygon>
          );
        })}

        {draftPolygon.length >= 3 && (
          <Polygon positions={[...draftPolygon]} className="map-zone--draft" />
        )}
        {draftPolygon.map((pt, idx) => (
          <CircleMarker key={`${pt[0]}-${pt[1]}-${idx}`} center={pt} radius={5} pathOptions={DRAFT_VERTEX_STYLE} />
        ))}

        {draftPin && (
          <CircleMarker center={draftPin} radius={8} pathOptions={DRAFT_PIN_STYLE}>
            <Tooltip permanent direction="top" offset={[0, -8]}>
              New evacuation center pin
            </Tooltip>
          </CircleMarker>
        )}

        {userLocation && (
          <CircleMarker center={userLocation} radius={7} pathOptions={USER_STYLE}>
            <Tooltip>Your location. Click the map to move it.</Tooltip>
          </CircleMarker>
        )}

        {centers.map((center) => (
          <Marker
            key={center.id}
            position={center.position}
            icon={EVAC_ICON}
            eventHandlers={{ click: () => onSelect(center.id) }}
          >
            <Tooltip
              permanent
              direction="right"
              offset={[14, -10]}
              className={`evac-label ${center.id === selectedId ? 'evac-label--selected' : ''} ${
                center.isFull ? 'evac-label--full' : ''
              }`}
            >
              {center.name} {center.isFull ? `(FULL · ${center.evacuees}/${center.capacity})` : `(${center.evacuees}/${center.capacity})`}
            </Tooltip>
          </Marker>
        ))}

        {onPickLocation && <PickLocationOnClick onPick={onPickLocation} />}
        <FlyToCenter position={focus} />
      </MapContainer>

      <div className="pointer-events-none absolute top-5 right-5 left-5 z-500 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {onLocate && (
            <button
              type="button"
              onClick={onLocate}
              className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-ink-soft bg-card px-4 text-label font-bold text-ink-soft shadow-soft hover:brightness-95"
            >
              <span aria-hidden className="size-3 rounded-full bg-you" />
              Your location
            </button>
          )}
          {onToggleHazards && (
            <button
              type="button"
              onClick={onToggleHazards}
              aria-pressed={showHazards}
              className={`flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-xs font-bold shadow-soft transition-colors ${
                showHazards
                  ? 'border-danger bg-danger text-white'
                  : 'border-ink-soft/40 bg-card text-ink-soft hover:brightness-95'
              }`}
            >
              <span aria-hidden className={`size-2.5 rounded-full ${showHazards ? 'bg-white' : 'bg-danger'}`} />
              Hazard Zones {showHazards ? 'On' : 'Off'}
            </button>
          )}
          {onOpenOfficialMaps && (
            <button
              type="button"
              onClick={onOpenOfficialMaps}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-navy/25 bg-card px-4 text-xs font-bold text-navy shadow-soft hover:bg-paper"
            >
              Official Barangay 1 Maps
            </button>
          )}
        </div>
      </div>

      {interactionHint && (
        <div
          role="status"
          className="pointer-events-none absolute bottom-5 left-5 z-500 rounded-xl border border-primary bg-navy px-4 py-2.5 text-xs font-bold text-white shadow-soft"
        >
          {interactionHint}
        </div>
      )}
      <PlanningZonesLegend />
      <MapZoomButtons map={map} />
    </section>
  );
}
