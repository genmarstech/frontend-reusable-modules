import { useCallback, useState } from "react";
import type { ClockFormat } from "./format";

const CLOCK_KEY = "velora.clock";

/**
 * The clock a customer reads times in. Starts on the business's own setting;
 * the customer can flip it, and that choice is remembered on their device.
 */
export function useClock(businessDefault: string | null | undefined): [ClockFormat, (clock: ClockFormat) => void] {
    const fallback: ClockFormat = businessDefault === "24h" ? "24h" : "12h";
    const [chosen, setChosen] = useState<ClockFormat | null>(() => {
        try {
            const saved = window.localStorage.getItem(CLOCK_KEY);
            return saved === "12h" || saved === "24h" ? saved : null;
        } catch {
            return null;
        }
    });
    const set = useCallback((clock: ClockFormat) => {
        setChosen(clock);
        try {
            window.localStorage.setItem(CLOCK_KEY, clock);
        } catch {
            /* private mode: keep it for this visit only */
        }
    }, []);
    return [chosen || fallback, set];
}
