import closeIcon from '../assets/weather/close.svg';
import { CloseIcon } from '../mobile/components/CloseIcon';
import { useIsMobile } from '../mobile/useIsMobile';

interface ExitTabProps {
  onExit: () => void;
  className?: string;
}

/**
 * Close control for pop-up panels.
 * Desktop view: the red "Exit" tab that sticks out of the panel's right edge (Figma: btn/exit-tab); `className` places it.
 * Mobile view (under 768px): one round X in the panel's top-right corner instead, the same X as the other mobile pop-ups.
 * Both are positioned against the nearest `relative` parent, so put this inside the panel (or a wrapper the panel's size).
 */
export function ExitTab({ onExit, className = '' }: ExitTabProps) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <button
        type="button"
        onClick={onExit}
        aria-label="Close"
        className="absolute top-3 right-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/24 bg-ink/9"
      >
        <CloseIcon tone="dark" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onExit}
      className={`flex h-24 w-exit-tab cursor-pointer flex-col items-center justify-center gap-1.5 rounded-r-tab bg-exit px-2 py-3 text-subtitle leading-none font-semibold text-white hover:brightness-110 ${className}`}
    >
      <img src={closeIcon} alt="" className="size-3" />
      <span className="vertical-text">Exit</span>
    </button>
  );
}
