/** Shown on the relief distribution pages to a signed-in resident who is not their household's family head. */
export function FamilyHeadNotice() {
  return (
    <div role="status" className="rounded-card border border-black/10 bg-card p-6 shadow-card">
      <h2 className="font-heading text-subtitle font-bold text-navy">Relief distribution is handled by your family head</h2>
      <p className="mt-2 text-body text-black/70">
        Only the head of each household takes part in relief goods distribution. Please talk to your family head about
        your household's reference number, schedule and queue number.
      </p>
    </div>
  );
}
