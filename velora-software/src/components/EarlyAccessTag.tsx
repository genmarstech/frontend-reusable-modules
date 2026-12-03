import { useBilling } from "../context/billing-context";
import { earlyAccessEnds } from "../lib/earlyAccess";

/**
 * The "Early access" label in the workspace, for owners the Velora team let in for
 * free (friends, family, early testers). Nothing shows for everyone else.
 */
export function EarlyAccessTag({ className = "" }: { className?: string }) {
    const { billing } = useBilling();
    if (billing?.state !== "early_access") return null;
    const ends = earlyAccessEnds(billing);
    return (
        <span className={`v-early-access ${className}`} title={ends}>
            Early access
            <span className="v-sr-only"> ({ends})</span>
        </span>
    );
}
