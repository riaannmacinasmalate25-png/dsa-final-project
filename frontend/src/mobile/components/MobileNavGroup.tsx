import { useId } from 'react';
import type { MobileNavEntry, MobileNavSubItem } from '../data/mobileNavigation';
import { MobileNavRowContent } from './MobileNavRowContent';
import { MobileNavSubLink } from './MobileNavSubLink';
import { NAV_ROW, rowState } from './navRowStyles';

interface MobileNavGroupProps {
  entry: MobileNavEntry & { children: readonly MobileNavSubItem[] };
  /** The current page is inside this group. */
  active: boolean;
  activeItem: MobileNavSubItem | undefined;
  expanded: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}

/** Accordion row with its sub items (Figma Nav Item, Type=Dropdown): Incident Report, Information Center. */
export function MobileNavGroup({ entry, active, activeItem, expanded, onToggle, onNavigate }: MobileNavGroupProps) {
  const listId = useId();

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={listId}
        className={`${NAV_ROW} ${rowState(active)}`}
      >
        <MobileNavRowContent
          label={entry.label}
          active={active}
          expanded={expanded}
        />
      </button>
      {expanded && (
        <ul id={listId} className="flex flex-col gap-0.5">
          {entry.children.map((item) => (
            <li key={item.to}>
              <MobileNavSubLink item={item} active={item === activeItem} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
