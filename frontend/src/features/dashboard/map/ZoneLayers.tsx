import L from 'leaflet';
import { Marker, Polygon, Tooltip } from 'react-leaflet';
import evacMarkerIcon from '../../../assets/dashboard/evac-marker.png';
import { HAZARD_RISK_META, HAZARD_TYPE_META, SAFE_ZONES } from '../../../data/barangayMap';
import { useEvacuationCenters } from '../../../lib/evacuationCenters';
import { useHazardZones } from '../../../lib/hazardZones';
import type { DisasterHazardType, MapLayerKey } from '../../../types/dashboard';

const EVAC_ICON = L.icon({ iconUrl: evacMarkerIcon, iconSize: [45, 40], iconAnchor: [22, 36] });

// Colors come from the .map-zone--* classes in index.css. Pass className to the shape so Leaflet applies it when created.
const UPLAND_CLASS = 'map-zone map-zone--safe';

export function isHazardVisible(hazardType: DisasterHazardType, visible: Readonly<Record<MapLayerKey, boolean>>): boolean {
  if (hazardType === 'flood') return visible.flood;
  if (hazardType === 'lahar') return visible.lahar;
  if (hazardType === 'storm-surge') return visible['storm-surge'];
  return visible['other-hazards'];
}

interface ZoneLayersProps {
  visible: Readonly<Record<MapLayerKey, boolean>>;
}

/** Planning area overlays (upland areas, separated disaster hazard layers, and live evacuation centers + perimeters). */
export function ZoneLayers({ visible }: ZoneLayersProps) {
  const hazardZones = useHazardZones();
  const evacuationCenters = useEvacuationCenters();

  return (
    <>
      {visible.upland &&
        SAFE_ZONES.map((zone) => (
          <Polygon key={zone.id} positions={[...zone.polygon]} className={UPLAND_CLASS}>
            <Tooltip>
              <span className="font-semibold">{zone.name}</span>
              {zone.description && <span className="block text-xs">{zone.description}</span>}
            </Tooltip>
          </Polygon>
        ))}

      {hazardZones
        .filter((zone) => zone.active && isHazardVisible(zone.hazardType, visible))
        .map((zone) => {
          const typeMeta = HAZARD_TYPE_META[zone.hazardType];
          const riskMeta = HAZARD_RISK_META[zone.riskLevel];
          return (
            <Polygon key={zone.id} positions={[...zone.polygon]} className={riskMeta.zoneClass}>
              <Tooltip sticky>
                <div className="max-w-56 space-y-0.5">
                  <span className="block text-[11px] font-extrabold uppercase">
                    {typeMeta.label} · {riskMeta.label}
                  </span>
                  <span className="block font-semibold">{zone.name}</span>
                  {zone.description && <span className="block text-xs">{zone.description}</span>}
                </div>
              </Tooltip>
            </Polygon>
          );
        })}

      {visible.evacuation &&
        evacuationCenters.map((center) => (
          <Polygon
            key={`perim-${center.id}`}
            positions={[...center.coveragePolygon]}
            className={center.isFull ? 'map-perimeter--full' : 'map-perimeter'}
          >
            <Tooltip sticky>
              <span className="font-semibold">{center.name} Perimeter</span>
              <span className="block text-xs">Coverage: {center.coverageArea}</span>
              <span className="block text-xs">
                {center.isFull ? 'FULL' : 'Available'} · {center.evacuees}/{center.capacity} evacuees
              </span>
            </Tooltip>
          </Polygon>
        ))}

      {visible.evacuation &&
        evacuationCenters.map((center) => (
          <Marker key={center.id} position={center.position} icon={EVAC_ICON}>
            <Tooltip>
              <span className="font-semibold">{center.name}</span>
              <span className="block text-xs">
                {center.isFull ? 'FULL' : 'Available'} · {center.evacuees}/{center.capacity} evacuees
              </span>
            </Tooltip>
          </Marker>
        ))}
    </>
  );
}
