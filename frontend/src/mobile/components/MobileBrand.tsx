import logo from '../../assets/sidebar/logo.png';
import { BARANGAY_NAME } from '../../components/BarangayLabel';

/**
 * SINAG logo and wordmark, shared by the top bar and the menu header (Figma Nav Bar 1713:11127),
 * with "Brgy. 1 Bacacay" stacked under the wordmark in small muted text.
 */
export function MobileBrand() {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <img src={logo} alt="" className="size-mobile-logo max-w-none" />
      <span className="flex min-w-0 flex-col">
        <span className="font-brand text-mobile-brand leading-none text-white">SINAG</span>
        <span className="mt-0.5 truncate font-sans text-[11px] leading-tight font-normal tracking-[0.04em] text-white/70">
          {BARANGAY_NAME}
        </span>
      </span>
    </div>
  );
}
