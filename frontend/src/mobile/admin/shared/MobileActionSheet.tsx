import { useId } from 'react';
import { MobileBottomSheet } from '../../features/queue/components/MobileBottomSheet';

export interface SheetAction {
  label: string;
  onSelect: () => void;
  /** danger shows the row in red. */
  tone?: 'default' | 'danger';
  disabled?: boolean;
}

interface MobileActionSheetProps {
  title: string;
  subtitle?: string;
  actions: readonly SheetAction[];
  onClose: () => void;
}

/** Bottom sheet with a list of choices, e.g. Update status: Pending, Ready, Dispatched. Each row is 44px tall. */
export function MobileActionSheet({ title, subtitle, actions, onClose }: MobileActionSheetProps) {
  const titleId = useId();

  return (
    <MobileBottomSheet labelledBy={titleId} onClose={onClose}>
      {(close) => (
        <div className="flex flex-col pt-10 pb-4">
          <div className="m-page-x pb-3">
            <h2 id={titleId} className="text-ink m-type-card-title">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-muted m-type-subtitle">{subtitle}</p>}
          </div>
          <ul className="flex flex-col">
            {actions.map((action) => (
              <li key={action.label} className="border-t border-catalog-border">
                <button
                  type="button"
                  disabled={action.disabled}
                  onClick={() => {
                    action.onSelect();
                    close();
                  }}
                  className={`m-page-x flex min-h-11 w-full cursor-pointer items-center text-left m-type-button hover:bg-card disabled:cursor-not-allowed disabled:opacity-50 ${
                    action.tone === 'danger' ? 'text-ticket-rejected-ink' : 'text-ink'
                  }`}
                >
                  {action.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="m-page-x pt-3">
            <button type="button" onClick={close} className="m-btn w-full cursor-pointer border border-ink bg-white text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
    </MobileBottomSheet>
  );
}
