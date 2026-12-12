import { Link } from 'react-router';
import { ROUTES } from '../../../../routes';

/** "Relief Distribution is Now Ready / Register Now" card (Figma Card/After Typhoon 1907:22314). See more opens Queue. */
export function MobileRegisterCard({ queueTo = ROUTES.queue }: { queueTo?: string }) {
  return (
    <section
      aria-label="Relief distribution registration"
      className="flex h-mobile-banner flex-col rounded-card bg-white px-5 pt-7 pb-6.5 font-display shadow-card"
    >
      <h2 className="text-center text-black m-type-card-title">
        Relief Distribution
        <br />
        is Now Ready
      </h2>
      <span aria-hidden className="mt-5.5 h-0.5 w-full shrink-0 bg-navy" />
      <p className="mt-3.25 text-center text-mobile-register leading-[normal] text-queue-muted">Register Now</p>
      <Link
        to={queueTo}
        className="m-btn w-full mt-auto bg-navy text-white hover:brightness-125"
      >
        See more
      </Link>
    </section>
  );
}
