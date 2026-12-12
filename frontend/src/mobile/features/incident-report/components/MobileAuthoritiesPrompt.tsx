import { MobileYesNoToggle } from './MobileYesNoToggle';

interface MobileAuthoritiesPromptProps {
  notified: boolean;
  onChange?: (notified: boolean) => void;
}

/** "Authorities Notified (Police / 911 / BFP)" box with the YES / NO switch (Figma 1197:6360 and 1399:7217). */
export function MobileAuthoritiesPrompt({ notified, onChange }: MobileAuthoritiesPromptProps) {
  return (
    <div className="flex flex-col gap-1 rounded-mobile-prompt border border-mobile-prompt-border bg-white px-4 py-2.5">
      <h2 className="text-mobile-field font-bold text-navy">Authorities Notified (Police / 911 / BFP)</h2>
      <div className="flex items-center gap-3">
        <p className="flex-1 text-mobile-fine leading-tight text-placeholder">
          Have you already contacted an emergency authority or rescue team?
        </p>
        <MobileYesNoToggle value={notified} onChange={onChange} />
      </div>
    </div>
  );
}
