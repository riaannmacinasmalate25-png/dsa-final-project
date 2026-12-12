import { BackArrowIcon } from './BackArrowIcon';

interface BackButtonProps {
  onClick: () => void;
  /** glass = on a photo, light = on the map, dark = on a light page (Figma btn/back). */
  tone: 'glass' | 'light' | 'dark';
}

const TONE = {
  glass: 'bg-white/16 text-white',
  light: 'bg-white text-navy shadow-control',
  dark: 'bg-navy text-white',
} as const;

/** Round 36px back button used at the top of mobile detail screens. */
export function BackButton({ onClick, tone }: BackButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Back"
      className={`m-btn-icon cursor-pointer ${TONE[tone]}`}
    >
      <BackArrowIcon />
    </button>
  );
}
