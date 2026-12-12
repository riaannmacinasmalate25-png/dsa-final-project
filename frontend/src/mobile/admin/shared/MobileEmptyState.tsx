interface MobileEmptyStateProps {
  title: string;
  message?: string;
  /** Optional recovery action, e.g. "Clear filters" or "Try again". */
  action?: { label: string; onClick: () => void };
}

/** Centered note for an empty or failed list. */
export function MobileEmptyState({ title, message, action }: MobileEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-catalog-border bg-white px-6 py-8 text-center">
      <p className="text-ink m-type-card-title">{title}</p>
      {message && <p className="text-muted m-type-body">{message}</p>}
      {action && (
        <button type="button" onClick={action.onClick} className="m-btn-compact mt-3 cursor-pointer border border-ink bg-white text-ink">
          {action.label}
        </button>
      )}
    </div>
  );
}
