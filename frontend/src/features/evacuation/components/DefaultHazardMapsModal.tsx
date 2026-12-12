import { useId, useState } from 'react';
import { ExitTab } from '../../../components/ExitTab';
import { Modal } from '../../../components/Modal';
import { OFFICIAL_HAZARD_MAPS, type OfficialHazardMapMeta } from '../../../data/barangayMap';
import { useIsMobile } from '../../../mobile/useIsMobile';

interface DefaultHazardMapsModalProps {
  onExit: () => void;
  initialMapId?: OfficialHazardMapMeta['id'];
}

/**
 * Displays the 3 official Municipality of Bacacay (Barangay 1) default hazard maps:
 * Flood Susceptibility, Lahar Susceptibility, and Storm Surge.
 * Mobile view: the panel is centred on screen with its contents centred, and closes with the X in its top-right corner.
 */
export function DefaultHazardMapsModal({ onExit, initialMapId = 'flood' }: DefaultHazardMapsModalProps) {
  const titleId = useId();
  const [activeId, setActiveId] = useState<OfficialHazardMapMeta['id']>(initialMapId);
  const activeMap = OFFICIAL_HAZARD_MAPS.find((m) => m.id === activeId) ?? OFFICIAL_HAZARD_MAPS[0];
  const isMobile = useIsMobile();

  return (
    <Modal onClose={onExit} labelledBy={titleId} blurBackdrop={false}>
      <div className={`relative my-6 ${isMobile ? 'mx-3' : 'mr-exit-tab ml-3 sm:ml-0'}`}>
        <section
          className={`flex h-modal-h max-h-[calc(100dvh-8rem)] w-modal flex-col overflow-hidden rounded-2xl sm:rounded-modal bg-paper shadow-modal ${
            isMobile ? 'max-w-[calc(100vw-1.5rem)]' : 'max-w-[calc(100vw-var(--spacing-exit-tab)-1.5rem)]'
          }`}
        >
          <header
            className={`flex shrink-0 border-b border-navy ${
              isMobile
                ? 'flex-col items-center gap-3 px-4 pt-4 pb-3 text-center'
                : 'flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-10 sm:py-4'
            }`}
          >
            <div>
              {/* px-10 on mobile keeps the centred title clear of the X in the corner. */}
              <h2
                id={titleId}
                className={`font-display text-lg font-extrabold sm:text-2xl tracking-heading text-navy uppercase ${isMobile ? 'px-10' : ''}`}
              >
                {activeMap.title}
              </h2>
              <p className="text-xs font-medium text-muted">
                {activeMap.subtitle} · Published {activeMap.date} · Source: {activeMap.source}
              </p>
            </div>
            <div role="tablist" aria-label="Default hazard maps" className="flex items-center gap-1.5 rounded-xl bg-surface p-1">
              {OFFICIAL_HAZARD_MAPS.map((map) => {
                const selected = map.id === activeId;
                const shortLabel =
                  map.id === 'flood' ? 'Flood Map' : map.id === 'lahar' ? 'Lahar Map' : 'Storm Surge Map';
                return (
                  <button
                    key={map.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveId(map.id)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3.5 ${
                      selected ? 'bg-navy text-white shadow-sm' : 'text-ink-soft hover:bg-white/70'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-6">
            <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-black/10 bg-white p-2">
              <img
                src={activeMap.image}
                alt={activeMap.title}
                className="size-full object-contain"
              />
            </div>
            <div
              className={`flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-2.5 shadow-soft ${
                isMobile ? 'flex-col text-center' : 'justify-between'
              }`}
            >
              <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${isMobile ? 'flex-col' : ''}`}>
                <span className="text-xs font-bold tracking-wide text-navy uppercase">Legend:</span>
                {activeMap.legend.map((entry) => (
                  <span key={entry.label} className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                    <span aria-hidden className={`size-3 rounded-xs border border-black/15 ${entry.swatchClass}`} />
                    {entry.label}
                  </span>
                ))}
              </div>
              <span className="text-xs text-muted">{activeMap.publishedBy}</span>
            </div>
          </div>
        </section>
        <ExitTab onExit={onExit} className="absolute top-6 left-full sm:top-18.25" />
      </div>
    </Modal>
  );
}
