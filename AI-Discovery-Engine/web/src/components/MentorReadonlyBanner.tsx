import { isProductionMentorReadonly } from "@/lib/mentor-guard";

/** Shown on write workspaces when production has no researcher passcode. */
export function MentorReadonlyBanner() {
  if (!isProductionMentorReadonly()) return null;

  return (
    <div role="status" className="callout callout--caution mb-6">
      Production mentor mode is <strong>read-only</strong>. Import, coding, and
      review APIs are locked so visitors cannot mutate the demo store. Browse
      the Groq-1000 corpus, themes, Evidence Log, and brief instead.
    </div>
  );
}
