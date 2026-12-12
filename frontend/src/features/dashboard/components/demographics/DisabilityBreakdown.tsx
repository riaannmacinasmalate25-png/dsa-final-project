import { DISABILITY_TYPES } from '../../../auth/disability';

/** Persons with disability by type, counted automatically from registrations. Shows nothing until someone is counted. */
export function DisabilityBreakdown({ breakdown, className = '' }: { breakdown: Readonly<Record<string, number>>; className?: string }) {
  const total = DISABILITY_TYPES.reduce((sum, type) => sum + (breakdown[type.value] ?? 0), 0);
  if (total === 0) return null;
  return (
    <div className={className}>
      <p className="text-caption font-semibold">Persons with disability by type</p>
      <ul className="mt-1 grid grid-cols-2 gap-x-6 gap-y-0.5 text-caption sm:grid-cols-3">
        {DISABILITY_TYPES.map((type) => (
          <li key={type.value} className="flex justify-between gap-2">
            <span>{type.label}</span>
            <span className="font-semibold tabular-nums">{(breakdown[type.value] ?? 0).toLocaleString('en-US')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
