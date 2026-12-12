/** The barangay SINAG serves, shown with the wordmark in every nav bar. */
export const BARANGAY_NAME = 'Brgy. 1 Bacacay';

/**
 * Desktop: thin divider then "Brgy. 1 Bacacay" in muted white, placed right after the SINAG wordmark.
 * Kept small and faded so it reads as part of the brand, not as another nav link.
 * (Mobile stacks the label under the wordmark instead, in MobileBrand.)
 */
export function BarangayLabel() {
  return (
    <span className="flex h-5.5 shrink-0 items-center">
      <span aria-hidden className="mx-3 h-full w-px bg-white/30" />
      <span className="font-sans text-[13px] font-normal tracking-[0.01em] whitespace-nowrap text-white/70">
        {BARANGAY_NAME}
      </span>
    </span>
  );
}
