import { PROGRESS_STAGES } from '../../../../data/incidentReport';
import type { ProgressStage } from '../../../../features/incident-report/types';

type StageState = 'done' | 'current' | 'upcoming';

const CIRCLE: Record<StageState, string> = {
  done: 'bg-success text-white',
  current: 'bg-primary text-white',
  upcoming: 'bg-surface text-black',
};

const TITLE: Record<StageState, string> = {
  done: 'font-bold text-navy',
  current: 'font-bold text-primary',
  upcoming: 'text-step-muted',
};

/** Three-part progress card above the form (same stages as the desktop progress bar). */
export function MobileStepProgress({ current }: { current: ProgressStage }) {
  return (
    <ol
      aria-label="Report progress"
      className="grid min-h-mobile-report-progress grid-cols-3 items-center gap-1 rounded-mobile-report bg-card px-1 py-2"
    >
      {PROGRESS_STAGES.map(({ stage, title, subtitle }) => {
        const state: StageState = stage < current ? 'done' : stage === current ? 'current' : 'upcoming';
        return (
          <li
            key={stage}
            aria-current={state === 'current' ? 'step' : undefined}
            className="flex min-w-0 flex-col items-center text-center"
          >
            <span
              className={`flex size-mobile-step-dot items-center justify-center rounded-full text-lg leading-none font-bold ${CIRCLE[state]}`}
            >
              {stage}
            </span>
            <span className={`mt-1.5 text-mobile-stage text-balance ${TITLE[state]}`}>{title}</span>
            <span className="text-mobile-stage text-balance text-step-muted">{subtitle.replace(/\s+/g, ' ')}</span>
          </li>
        );
      })}
    </ol>
  );
}
