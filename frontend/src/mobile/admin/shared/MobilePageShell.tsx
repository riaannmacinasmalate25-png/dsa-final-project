import type { ReactNode } from 'react';

interface MobilePageHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional control on the right of the title, e.g. a compact button. */
  action?: ReactNode;
}

/** Compact page header under the top bar: Inter title, Roboto subtitle, 16px side padding. */
export function MobilePageHeader({ title, subtitle, action }: MobilePageHeaderProps) {
  return (
    <header className="m-page-x flex items-start justify-between gap-3 pt-4 pb-3">
      <div className="min-w-0">
        <h1 className="text-ink m-type-page-title">{title}</h1>
        {subtitle && <p className="mt-0.5 text-muted m-type-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

interface MobilePageShellProps extends MobilePageHeaderProps {
  /** Search and filter controls, shown between the header and the content. */
  toolbar?: ReactNode;
  children: ReactNode;
}

/**
 * Page frame for the mobile admin queue and distribution screens. The top navigation bar already comes from
 * MobileLayout (MobileNavBar), so this adds the gray canvas, the compact header, an optional toolbar and the
 * content column. Every block uses the same 16px side padding.
 */
export function MobilePageShell({ title, subtitle, action, toolbar, children }: MobilePageShellProps) {
  return (
    <div className="flex flex-1 flex-col bg-surface pb-8">
      <MobilePageHeader title={title} subtitle={subtitle} action={action} />
      {toolbar && <div className="m-page-x flex flex-col gap-3 pb-3">{toolbar}</div>}
      <div className="m-page-x flex flex-col gap-3">{children}</div>
    </div>
  );
}
