import { isProductionMentorReadonly } from "@/lib/mentor-guard";

/** Shown on write workspaces when production has no researcher passcode. */
export function MentorReadonlyBanner() {
  if (!isProductionMentorReadonly()) return null;

  return (
    <div
      role="status"
      className="mb-6 rounded-xl border border-dashed border-amber-700/40 bg-amber-50/80 p-4 text-sm text-amber-950"
    >
      Production mentor mode is <strong>read-only</strong>. Import, coding, and
      review APIs are locked so visitors cannot mutate the demo store. Browse
      the Groq-1000 corpus, themes, Evidence Log, and brief instead.
    </div>
  );
}
