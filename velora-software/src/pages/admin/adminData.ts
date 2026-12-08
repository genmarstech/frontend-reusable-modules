import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { handleApiError } from "../../lib/api/handleErrors";

/** Load something, with reload(). Stale answers (after a newer request) are dropped. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
    const [data, setData] = useState<T | null>(null);
    const [error, setError] = useState("");
    const [tick, setTick] = useState(0);
    const seq = useRef(0);
    useEffect(() => {
        const mine = ++seq.current;
        load()
            .then((d) => {
                if (mine !== seq.current) return;
                setData(d);
                setError("");
            })
            .catch((e) => mine === seq.current && setError(handleApiError(e).message));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, tick]);
    const reload = useCallback(() => setTick((t) => t + 1), []);
    return { data, setData, error, reload };
}

/** Filters live in the address bar, so links from red flags open the right view and Back works. */
export function useFilters<K extends string>(keys: readonly K[]) {
    const [params, setParams] = useSearchParams();
    const values = Object.fromEntries(keys.map((k) => [k, params.get(k) || ""])) as Record<K, string>;
    const set = (key: K, value: string) => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        setParams(next, { replace: true });
    };
    return [values, set] as const;
}

/** A list that pages with "Show more". */
export function usePaged<T>(load: (offset: number) => Promise<{ results: T[]; count: number; next_offset: number | null; counts?: Record<string, number> }>, deps: unknown[]) {
    const [rows, setRows] = useState<T[] | null>(null);
    const [count, setCount] = useState(0);
    const [counts, setCounts] = useState<Record<string, number>>({});
    const [next, setNext] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [tick, setTick] = useState(0);
    const seq = useRef(0);
    useEffect(() => {
        const mine = ++seq.current;
        load(0)
            .then((d) => {
                if (mine !== seq.current) return;
                setError("");
                setRows(d.results);
                setCount(d.count);
                setNext(d.next_offset);
                setCounts(d.counts || {});
            })
            .catch((e) => mine === seq.current && setError(handleApiError(e).message));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, tick]);
    const more = async () => {
        if (next === null) return;
        setBusy(true);
        try {
            const d = await load(next);
            setRows((r) => [...(r || []), ...d.results]);
            setNext(d.next_offset);
        } catch (e) {
            setError(handleApiError(e).message);
        } finally {
            setBusy(false);
        }
    };
    const reload = useCallback(() => setTick((t) => t + 1), []);
    return { rows, setRows, count, counts, next, more, busy, error, reload };
}

export type Tone = "green" | "amber" | "red" | "blue" | "grey" | "ink";

export const SEVERITY_TONE: Record<string, Tone> = { critical: "red", warning: "amber", info: "blue" };
export const LEVEL_TONE: Record<string, Tone> = { critical: "red", warning: "amber", info: "grey", error: "red" };
export const TICKET_TONE: Record<string, Tone> = { open: "blue", in_progress: "amber", waiting: "grey", resolved: "green", closed: "grey" };
export const PRIORITY_TONE: Record<string, Tone> = { low: "grey", normal: "grey", high: "amber", urgent: "red" };
export const PLAN_STATE_TONE: Record<string, Tone> = {
    active: "green",
    early_access: "green",
    trial: "blue",
    grace: "amber",
    expired: "red",
    unpaid: "grey",
    none: "grey",
};
export const PLAN_STATE_LABELS: Record<string, string> = {
    active: "Paid",
    early_access: "Early access",
    trial: "Trial",
    grace: "Grace days",
    expired: "Expired",
    unpaid: "Not paid",
    none: "No plan",
};
export const PAYMENT_TONE: Record<string, Tone> = { paid: "green", pending: "amber", failed: "red", cancelled: "red", expired: "grey" };

export function exact(iso?: string | null) {
    return iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export const kes = (n: number | string | null | undefined) => `KES ${Number(n || 0).toLocaleString("en-KE")}`;
