import { useState } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Marker, Polygon, TileLayer, Tooltip } from 'react-leaflet';
import evacMarkerIcon from '../../../assets/dashboard/evac-marker.png';
import { HAZARD_RISK_META, HAZARD_TYPE_META, SAFE_ZONES } from '../../../data/barangayMap';
import { EVACUATION_MAP_CENTER, EVACUATION_MAP_ZOOM } from '../../../data/evacuation';
import '../../../lib/map/leafletPatches';
import { MAP_ATTRIBUTION, MAP_MAX_NATIVE_ZOOM, MAP_MAX_ZOOM, MAP_TILE_URL } from '../../../lib/map/mapConfig';
import type { EvacuationCenter, HazardLandZone, LatLng } from '../../../types/dashboard';
import type { RoutedCenter } from '../../../types/evacuation';
import {
  DEFAULT_EVAC_LAYERS,
  EvacMapLayersControl,
  isEvacHazardVisible,
  type EvacLayerKey,
  type EvacLayerVisibility,
} from './EvacMapLayersControl';
import { FlyToCenter } from './FlyToCenter';
import { MapZoomButtons } from './MapZoomButtons';
import { PickLocationOnClick } from './PickLocationOnClick';

const EVAC_ICON = L.icon({ iconUrl: evacMarkerIcon, iconSize: [36, 32], iconAnchor: [18, 28] });
const PERIMETER_HANDLE_ICON = L.divIcon({
  className: '',
  html: '<span style="display:block;width:14px;height:14px;border-radius:9999px;background:#ffffff;border:3px solid #1f5fa8;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});
const USER_STYLE = { className: 'map-user' };
const UPLAND_CLASS = 'map-zone map-zone--safe';
const DRAFT_PIN_STYLE = { color: '#1f5fa8', fillColor: '#1f5fa8', fillOpacity: 0.9, weight: 2 };
const DRAFT_VERTEX_STYLE = { color: '#1f5fa8', fillColor: '#ffffff', fillOpacity: 1, weight: 2 };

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
  /** Controlled layer visibility (optional; defaults to all layers visible). */
  layers?: Readonly<EvacLayerVisibility>;
  onToggleLayer?: (key: EvacLayerKey) => void;
  onOpenOfficialMaps?: () => void;
  /** Admin pin placement preview when adding a new evacuation center. */
  draftPin?: LatLng | null;
  /** Admin polygon preview when marking a new hazard land zone. */
  draftPolygon?: readonly LatLng[];
  /** Center ID whose perimeter is currently being edited by admin. */
  editingPerimeterId?: string | null;
  /** Live perimeter vertices while admin edits an evacuation center's perimeter. */
  draftPerimeter?: readonly LatLng[];
  onMovePerimeterPoint?: (index: number, position: LatLng) => void;
  /** Optional instruction pill shown on the map while admin is picking a pin, drawing a zone, or editing a perimeter. */
  interactionHint?: string | null;
}

/**
 * Map of evacuation centers, editable planning overlays, upland areas, and separated disaster hazard layers.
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
  layers: controlledLayers,
  onToggleLayer,
  onOpenOfficialMaps,
  draftPin = null,
  draftPolygon = [],
  editingPerimeterId = null,
  draftPerimeter = [],
  onMovePerimeterPoint,
  interactionHint = null,
}: EvacuationMapProps) {
  const [map, setMap] = useState<L.Map | null>(null);
  const [localLayers, setLocalLayers] = useState<EvacLayerVisibility>(DEFAULT_EVAC_LAYERS);

  const layers = controlledLayers ?? localLayers;
  const toggleLayer =
    onToggleLayer ?? ((key: EvacLayerKey) => setLocalLayers((curr) => ({ ...curr, [key]: !curr[key] })));

  const visibleHazards = hazardZones.filter((z) => z.active && isEvacHazardVisible(z.hazardType, layers));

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

        {layers.upland &&
          SAFE_ZONES.map((zone) => (
            <Polygon key={zone.id} positions={[...zone.polygon]} className={UPLAND_CLASS}>
              <Tooltip>
                <span className="font-semibold">{zone.name}</span>
                {zone.description && <span className="block text-xs">{zone.description}</span>}
              </Tooltip>
            </Polygon>
          ))}

        {visibleHazards.map((zone) => {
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

        {layers.perimeters &&
          centers
            .filter((center) => center.id !== editingPerimeterId && center.coveragePolygon.length >= 3)
            .map((center) => {
              const selected = center.id === selectedId;
              const perimeterClass = selected
                ? 'map-perimeter--selected'
                : center.isFull
                  ? 'map-perimeter--full'
                  : 'map-perimeter';
              return (
                <Polygon
                  key={`perim-${center.id}`}
                  positions={[...center.coveragePolygon]}
                  className={perimeterClass}
                  eventHandlers={{ click: () => onSelect(center.id) }}
                >
                  <Tooltip sticky>
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold">{center.name} Perimeter</div>
                      <div className="text-[11px]">Coverage: {center.coverageArea}</div>
                      <div className="text-[11px]">
                        {center.isFull ? 'FULL' : 'Available'} · {center.evacuees}/{center.capacity} evacuees
                      </div>
                    </div>
                  </Tooltip>
                </Polygon>
              );
            })}

        {editingPerimeterId && draftPerimeter.length >= 3 && (
          <Polygon positions={[...draftPerimeter]} className="map-perimeter--draft" />
        )}
        {editingPerimeterId &&
          draftPerimeter.map((pt, idx) => (
            <Marker
              key={`perim-vertex-${idx}`}
              position={pt}
              icon={PERIMETER_HANDLE_ICON}
              draggable={Boolean(onMovePerimeterPoint)}
              eventHandlers={{
                dragend: (e) => {
                  const latlng = (e.target as L.Marker).getLatLng();
                  onMovePerimeterPoint?.(idx, [latlng.lat, latlng.lng]);
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -6]}>
                Corner {idx + 1} (drag to move)
              </Tooltip>
            </Marker>
          ))}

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
              {center.name}{' '}
              {center.isFull ? `(FULL · ${center.evacuees}/${center.capacity})` : `(${center.evacuees}/${center.capacity})`}
            </Tooltip>
          </Marker>
        ))}

        {onPickLocation && <PickLocationOnClick onPick={onPickLocation} />}
        <FlyToCenter position={focus} />
      </MapContainer>

      <div className="pointer-events-none absolute top-5 right-5 left-5 z-500 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-start gap-2">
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
          <EvacMapLayersControl layers={layers} onToggleLayer={toggleLayer} />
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

      <MapZoomButtons map={map} />
    </section>
  );
}
