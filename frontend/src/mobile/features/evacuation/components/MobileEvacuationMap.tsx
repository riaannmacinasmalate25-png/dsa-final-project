import { useEffect, useState } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Marker, Polygon, TileLayer, Tooltip, useMap } from 'react-leaflet';
import evacMarkerIcon from '../../../../assets/dashboard/evac-marker.png';
import { HAZARD_RISK_META, HAZARD_TYPE_META, SAFE_ZONES } from '../../../../data/barangayMap';
import { EVACUATION_MAP_CENTER, EVACUATION_MAP_ZOOM } from '../../../../data/evacuation';
import {
  DEFAULT_EVAC_LAYERS,
  EvacMapLayersControl,
  isEvacHazardVisible,
  type EvacLayerKey,
  type EvacLayerVisibility,
} from '../../../../features/evacuation/components/EvacMapLayersControl';
import { FlyToCenter } from '../../../../features/evacuation/components/FlyToCenter';
import { PickLocationOnClick } from '../../../../features/evacuation/components/PickLocationOnClick';
import '../../../../lib/map/leafletPatches';
import { MAP_ATTRIBUTION, MAP_TILE_URL } from '../../../../lib/map/mapConfig';
import type { EvacuationCenter, HazardLandZone, LatLng } from '../../../../types/dashboard';
import type { RoutedCenter } from '../../../../types/evacuation';

/** Same markers, perimeters, upland areas, and separated hazard layers as desktop. */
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

/** Leaflet only re-measures itself on window resizes. This also re-measures when the map's own box changes (sheet opened or closed). */
function InvalidateOnResize() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

interface MobileEvacuationMapProps {
  centers: readonly (EvacuationCenter | RoutedCenter)[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  userLocation?: LatLng;
  focus?: LatLng | null;
  /** Tapping the map moves "your location" there, like clicking the map on desktop. */
  onPickLocation?: (position: LatLng) => void;
  hazardZones?: readonly HazardLandZone[];
  /** The Hazards On/Off button: hazards show only while this is on and their layer is on. */
  showHazards?: boolean;
  layers?: Readonly<EvacLayerVisibility>;
  onToggleLayer?: (key: EvacLayerKey) => void;
  draftPin?: LatLng | null;
  draftPolygon?: readonly LatLng[];
  editingPerimeterId?: string | null;
  draftPerimeter?: readonly LatLng[];
  onMovePerimeterPoint?: (index: number, position: LatLng) => void;
}

/** Evacuation map. It fills the space above the controls and is never covered by them. */
export function MobileEvacuationMap({
  centers,
  selectedId,
  onSelect,
  userLocation,
  focus = null,
  onPickLocation,
  hazardZones = [],
  showHazards = false,
  layers: controlledLayers,
  onToggleLayer,
  draftPin = null,
  draftPolygon = [],
  editingPerimeterId = null,
  draftPerimeter = [],
  onMovePerimeterPoint,
}: MobileEvacuationMapProps) {
  const [localLayers, setLocalLayers] = useState<EvacLayerVisibility>(DEFAULT_EVAC_LAYERS);
  const layers = controlledLayers ?? localLayers;
  const toggleLayer =
    onToggleLayer ?? ((key: EvacLayerKey) => setLocalLayers((curr) => ({ ...curr, [key]: !curr[key] })));

  const visibleHazards = showHazards ? hazardZones.filter((z) => z.active && isEvacHazardVisible(z.hazardType, layers)) : [];

  return (
    <div className="relative size-full">
      <MapContainer
        center={EVACUATION_MAP_CENTER}
        zoom={EVACUATION_MAP_ZOOM}
        zoomControl={false}
        attributionControl={false}
        className="absolute inset-0"
      >
        <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILE_URL} />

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
                <div className="max-w-48 space-y-0.5">
                  <div className="m-type-section-header">
                    {typeMeta.label} · {riskMeta.label}
                  </div>
                  <div className="text-xs font-bold">{zone.name}</div>
                  {zone.description && <div className="m-type-caption">{zone.description}</div>}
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
            />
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
              New center pin
            </Tooltip>
          </CircleMarker>
        )}

        {userLocation && (
          <CircleMarker center={userLocation} radius={7} pathOptions={USER_STYLE}>
            <Tooltip>Your location. Tap the map to move it.</Tooltip>
          </CircleMarker>
        )}

        {centers.map((center) => {
          const selected = center.id === selectedId;
          return (
            <Marker key={center.id} position={center.position} icon={EVAC_ICON} eventHandlers={{ click: () => onSelect(center.id) }}>
              <Tooltip
                key={selected ? 'selected' : 'idle'}
                permanent={selected}
                direction="top"
                offset={[0, -30]}
                className={`evac-label ${selected ? 'evac-label--selected' : ''} ${center.isFull ? 'evac-label--full' : ''}`}
              >
                {center.name}{' '}
                {center.isFull ? `(FULL · ${center.evacuees}/${center.capacity})` : `(${center.evacuees}/${center.capacity})`}
              </Tooltip>
            </Marker>
          );
        })}
        {onPickLocation && <PickLocationOnClick onPick={onPickLocation} />}
        <FlyToCenter position={focus} />
        <InvalidateOnResize />
      </MapContainer>

      <div className="pointer-events-auto absolute top-3 left-3 z-500">
        <EvacMapLayersControl layers={layers} onToggleLayer={toggleLayer} compact />
      </div>
    </div>
  );
}
