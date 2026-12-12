const BASE =
  'flex h-8 cursor-pointer items-center rounded-nav border border-black/4 text-sm font-semibold whitespace-nowrap shadow-inset';

/**
 * Filter chip classes (Figma Mobile / Filter chip 1710:14694), for chip buttons and the More link.
 * fill: the chips share the row's full width equally instead of sitting at their own width.
 */
export const chipClass = (selected: boolean, fill = false) =>
  `${BASE} ${fill ? 'min-w-0 flex-1 basis-0 justify-center px-1' : 'shrink-0 px-4'} ${selected ? 'bg-primary text-white' : 'bg-surface text-ink'}`;
