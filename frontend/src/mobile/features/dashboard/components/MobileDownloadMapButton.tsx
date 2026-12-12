import { useRef, useState } from 'react';
import downloadIcon from '../../../../assets/dashboard/download.png';
import { exportMap, type MapFormat } from '../../../../features/dashboard/map/exportMap';

interface MobileDownloadMapButtonProps {
  /** card = small button in the dashboard card; wide = full-width button on the map screen. */
  variant?: 'card' | 'wide';
}

const VARIANT = {
  card: { wrap: 'right-3.25 bottom-4', button: 'm-btn-compact' },
  wide: { wrap: 'inset-x-9.25 bottom-5.75', button: 'm-btn w-full' },
} as const;

/**
 * Download Map button (Figma Button / Download Map). Opens a PNG / PDF choice and saves the map next to it,
 * using the same export as desktop. It must sit in the same container as the map.
 */
export function MobileDownloadMapButton({ variant = 'card' }: MobileDownloadMapButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const look = VARIANT[variant];

  const download = async (format: MapFormat) => {
    const mapElement = wrapRef.current?.parentElement?.querySelector<HTMLElement>('.leaflet-container');
    setMenuOpen(false);
    if (!mapElement) return;
    setDownloading(true);
    try {
      await exportMap(mapElement, format);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'The map could not be downloaded');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div ref={wrapRef} className={`absolute z-500 ${look.wrap}`}>
      {menuOpen && (
        <div
          role="menu"
          aria-label="Download map format"
          className="absolute right-0 bottom-full mb-1.5 min-w-34 overflow-hidden rounded-card bg-card py-1 text-left text-xs font-semibold text-ink shadow-raised"
        >
          {(['png', 'pdf'] as const).map((format) => (
            <button
              key={format}
              type="button"
              role="menuitem"
              onClick={() => void download(format)}
              className="block h-9 w-full cursor-pointer px-3.5 text-left hover:bg-surface"
            >
              Download as {format.toUpperCase()}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        disabled={downloading}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        className={`cursor-pointer bg-primary text-white shadow-raised hover:brightness-110 disabled:cursor-wait disabled:opacity-70 ${look.button}`}
      >
        <img src={downloadIcon} alt="" className="h-3.75 w-4 object-contain" />
        {downloading ? 'Preparing…' : 'Download Map'}
      </button>
    </div>
  );
}
