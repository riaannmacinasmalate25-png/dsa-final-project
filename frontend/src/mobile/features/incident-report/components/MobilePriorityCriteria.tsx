import { PRIORITY_CRITERIA } from '../../../../data/incidentTriage';

/** "RULE-BASED PRIORITY CRITERIA" panel on mobile step 02: one rule per row (Figma 2626:12056). */
export function MobilePriorityCriteria() {
  return (
    <section
      aria-labelledby="mobile-priority-criteria-title"
      className="flex flex-col gap-3 rounded-search border border-field-border bg-white px-3.5 pt-4 pb-4"
    >
      <h3 id="mobile-priority-criteria-title" className="text-mobile-field font-black text-navy">
        RULE-BASED PRIORITY CRITERIA (BASIS FOR AUTOMATIC TRIAGE)
      </h3>
      <ul className="flex flex-col gap-3">
        {PRIORITY_CRITERIA.map((rule) => (
          <li key={rule.title} className="flex flex-col gap-1 rounded-card border border-criteria bg-surface px-3.5 py-2.5">
            <p className="text-mobile-priority font-bold text-navy">{rule.title}</p>
            <p className="text-mobile-criteria font-light text-black">{rule.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
