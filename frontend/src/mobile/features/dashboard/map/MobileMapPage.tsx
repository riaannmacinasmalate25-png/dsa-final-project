import { useState } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import { DEFAULT_MAP_LAYERS, MAP_CENTER, MAP_ZOOM } from '../../../../data/barangayMap';
import { MapLayersControl } from '../../../../features/dashboard/map/MapLayersControl';
import { MapZoomControls } from '../../../../features/dashboard/map/MapZoomControls';
import { ZoneLayers } from '../../../../features/dashboard/map/ZoneLayers';
import '../../../../lib/map/leafletPatches';
import { MAP_ATTRIBUTION, MAP_TILE_URL } from '../../../../lib/map/mapConfig';
import type { MapLayerKey } from '../../../../types/dashboard';
import { BackButton } from '../../../components/BackButton';
import { useScrollToTop } from '../../../useScrollToTop';
import { MobileDownloadMapButton } from '../components/MobileDownloadMapButton';

interface MobileMapPageProps {
  onBack: () => void;
}

/**
 * Full-screen Barangay Map (Figma 1710:14927), opened from the map card's expand icon.
 * Reuses the desktop zoom, recenter and Map Layers controls; the wrappers only move them
 * to the Figma positions (zoom under the back button, layers top right).
 */
export function MobileMapPage({ onBack }: MobileMapPageProps) {
  useScrollToTop();
  const [layersOpen, setLayersOpen] = useState(false);
  const [visible, setVisible] = useState<Record<MapLayerKey, boolean>>({ ...DEFAULT_MAP_LAYERS, evacuation: false });
  const toggleLayer = (key: MapLayerKey) => setVisible((current) => ({ ...current, [key]: !current[key] }));

  return (
    <div className="relative isolate flex-1">
      <div className="absolute inset-0">
        <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} zoomControl={false} className="size-full">
          <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILE_URL} />
          <ZoneLayers visible={visible} />
          <div className="absolute top-15.5 left-3 z-500">
            <MapZoomControls size="compact" />
          </div>
        </MapContainer>
      </div>
      <div className="absolute top-5.5 left-6.25 z-500">
        <BackButton onClick={onBack} tone="light" />
      </div>
      <div className="absolute top-1.75 right-2.5 z-500">
        <MapLayersControl
          size="compact"
          open={layersOpen}
          onToggleOpen={() => setLayersOpen((open) => !open)}
          visible={visible}
          onToggleLayer={toggleLayer}
        />
      </div>
      <MobileDownloadMapButton variant="wide" />
    </div>
  );
}
