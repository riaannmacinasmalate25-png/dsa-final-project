import { useRef, useState } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import { DEFAULT_MAP_LAYERS, MAP_CENTER, MAP_ZOOM } from '../../../data/barangayMap';
import '../../../lib/map/leafletPatches';
import { MAP_ATTRIBUTION, MAP_TILE_URL } from '../../../lib/map/mapConfig';
import type { MapLayerKey, MapSize } from '../../../types/dashboard';
import { DefaultHazardMapsModal } from '../../evacuation/components/DefaultHazardMapsModal';
import { DownloadMapButton } from './DownloadMapButton';
import { MapLayersControl } from './MapLayersControl';
import { MapZoomControls } from './MapZoomControls';
import { ZoneLayers } from './ZoneLayers';

interface BarangayMapViewProps {
  size: MapSize;
}

/** The interactive map with its controls. Map Layers open state and zone checkboxes are local state. */
export function BarangayMapView({ size }: BarangayMapViewProps) {
  const mapViewRef = useRef<HTMLDivElement>(null);
  const [layersOpen, setLayersOpen] = useState(false);
  const [officialMapsOpen, setOfficialMapsOpen] = useState(false);
  const [visible, setVisible] = useState<Record<MapLayerKey, boolean>>({ ...DEFAULT_MAP_LAYERS });

  const toggleLayer = (key: MapLayerKey) => setVisible((current) => ({ ...current, [key]: !current[key] }));

  return (
    <>
      <div ref={mapViewRef} className="relative size-full">
        <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} zoomControl={false} className="size-full">
          <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILE_URL} crossOrigin="anonymous" />
          <ZoneLayers visible={visible} />
          <MapZoomControls size={size} />
        </MapContainer>
        <MapLayersControl
          size={size}
          open={layersOpen}
          onToggleOpen={() => setLayersOpen((open) => !open)}
          visible={visible}
          onToggleLayer={toggleLayer}
        />
        {size === 'expanded' && (
          <button
            type="button"
            onClick={() => setOfficialMapsOpen(true)}
            className="absolute top-6.5 right-6 z-500 cursor-pointer rounded-control border border-navy/25 bg-card px-3.5 py-2 text-xs font-bold text-navy shadow-raised hover:bg-paper"
          >
            Official Hazard Maps
          </button>
        )}
        <DownloadMapButton size={size} mapViewRef={mapViewRef} />
      </div>
      {officialMapsOpen && <DefaultHazardMapsModal onExit={() => setOfficialMapsOpen(false)} />}
    </>
  );
}
