import type { ReactNode } from 'react';

interface MobileScreenHeadingProps {
  /** Small uppercase line above the title, e.g. "OVERVIEW". */
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Element on the right of the title, such as the Add button. */
  action?: ReactNode;
  titleId?: string;
}

/** Eyebrow, large title and subtitle at the top of a mobile Inventory screen. */
export function MobileScreenHeading({ eyebrow, title, subtitle, action, titleId }: MobileScreenHeadingProps) {
  return (
    <header className="flex items-center gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-1.25">
        {eyebrow && <p className="text-inv-2xs font-bold tracking-[1.05px] text-mobile-tab-text">{eyebrow}</p>}
        <h2 id={titleId} className="text-inv-ink m-type-page-title">
          {title}
        </h2>
        {subtitle && <p className="text-inv-base text-mobile-tab-text">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
