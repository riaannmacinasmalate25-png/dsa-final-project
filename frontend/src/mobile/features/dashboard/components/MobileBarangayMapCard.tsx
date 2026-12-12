import { useState } from 'react';
import { Link } from 'react-router';
import { MapContainer, TileLayer } from 'react-leaflet';
import externalIcon from '../../../../assets/dashboard/external-page.svg';
import { Card } from '../../../../components/Card';
import { DEFAULT_MAP_LAYERS, MAP_CENTER, MAP_ZOOM } from '../../../../data/barangayMap';
import { MapLayersControl } from '../../../../features/dashboard/map/MapLayersControl';
import { ZoneLayers } from '../../../../features/dashboard/map/ZoneLayers';
import '../../../../lib/map/leafletPatches';
import { MAP_ATTRIBUTION, MAP_TILE_URL } from '../../../../lib/map/mapConfig';
import { dashboardOverlayPath } from '../../../../routes';
import type { MapLayerKey } from '../../../../types/dashboard';
import { MobileDownloadMapButton } from './MobileDownloadMapButton';

interface MobileBarangayMapCardProps {
  /** Path of the dashboard this card sits on. */
  base: string;
}

/**
 * Barangay Map card (Figma Card / Barangay map 1710:14894): the same live map, zone layers and
 * Map Layers menu as desktop. One-finger drags scroll the page; pinch to zoom the map.
 */
export function MobileBarangayMapCard({ base }: MobileBarangayMapCardProps) {
  const [layersOpen, setLayersOpen] = useState(false);
  const [visible, setVisible] = useState<Record<MapLayerKey, boolean>>({ ...DEFAULT_MAP_LAYERS, evacuation: false });
  const toggleLayer = (key: MapLayerKey) => setVisible((current) => ({ ...current, [key]: !current[key] }));

  return (
    <Card
      title="Barangay map"
      variant="mobile"
      action={
        <Link to={dashboardOverlayPath(base, 'barangay-map')} aria-label="Open barangay map">
          <img src={externalIcon} alt="" className="size-6.75" />
        </Link>
      }
    >
      <div className="relative isolate h-mobile-map">
        <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} zoomControl={false} dragging={false} className="size-full">
        <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILE_URL} />
        <ZoneLayers visible={visible} />
      </MapContainer>
      <MapLayersControl
        size="compact"
        open={layersOpen}
        onToggleOpen={() => setLayersOpen((open) => !open)}
        visible={visible}
        onToggleLayer={toggleLayer}
      />
        <MobileDownloadMapButton />
      </div>
    </Card>
  );
}
