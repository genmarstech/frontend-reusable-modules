import { useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { Lightbulb, X } from "lucide-react";
import {
    HoursTipArt,
    PlanTipArt,
    ProfileTipArt,
    RulesTipArt,
    ServiceTipArt,
    ShareTipArt,
    TeamTipArt,
    TimeOffTipArt,
} from "./Illustrations";
import type { TipArt, TipSet } from "../lib/formTips";

const ART: Record<TipArt, ComponentType> = {
    profile: ProfileTipArt,
    services: ServiceTipArt,
    team: TeamTipArt,
    hours: HoursTipArt,
    rules: RulesTipArt,
    share: ShareTipArt,
    plan: PlanTipArt,
    timeoff: TimeOffTipArt,
};

const storageKey = (id: string) => `velora.tips.hidden.${id}`;

function readHidden(id: string) {
    try {
        return window.localStorage.getItem(storageKey(id)) === "1";
    } catch {
        return false;
    }
}

function writeHidden(id: string, hidden: boolean) {
    try {
        if (hidden) window.localStorage.setItem(storageKey(id), "1");
        else window.localStorage.removeItem(storageKey(id));
    } catch {
        /* Private mode or blocked storage: the choice just lasts for this visit. */
    }
}

/** The key a focused input answers to: its <Field tip>, id or name. */
function fieldKey(target: EventTarget | null): string {
    if (!(target instanceof HTMLElement)) return "";
    const tagged = target.closest<HTMLElement>("[data-tip]");
    if (tagged?.dataset.tip) return tagged.dataset.tip;
    return target.id || target.getAttribute("name") || "";
}

/**
 * A small "Good practice" card with an illustration, shown beside a form.
 *
 * It follows the form: when an input that a tip names gets focus, that tip
 * lights up (on phones and in `compact` cards it is the one tip shown).
 * Owners can hide a set; it then folds down to a "Show tips" link and stays
 * folded on this device.
 */
export function FormTips({ set, compact = false, className = "" }: { set: TipSet; compact?: boolean; className?: string }) {
    const ref = useRef<HTMLElement>(null);
    const [hidden, setHidden] = useState(() => readHidden(set.id));
    const [active, setActive] = useState(-1);
    const [open, setOpen] = useState(false);

    // Watch focus in the surrounding form (the card's parent, or a [data-tips-scope] ancestor).
    useEffect(() => {
        const scope = ref.current?.closest<HTMLElement>("[data-tips-scope]") ?? ref.current?.parentElement;
        if (!scope) return;
        const onFocus = (e: FocusEvent) => {
            const key = fieldKey(e.target);
            if (!key) return;
            const index = set.tips.findIndex((t) => t.fields?.includes(key));
            if (index >= 0) setActive(index);
        };
        scope.addEventListener("focusin", onFocus);
        return () => scope.removeEventListener("focusin", onFocus);
    }, [set, hidden]);

    const toggle = (value: boolean) => {
        setHidden(value);
        writeHidden(set.id, value);
    };

    if (hidden) {
        return (
            <aside ref={ref} className={`v-tips is-hidden ${className}`} aria-label="Tips">
                <button type="button" className="v-tips-show" onClick={() => toggle(false)}>
                    <Lightbulb size={14} aria-hidden="true" /> Show tips
                </button>
            </aside>
        );
    }

    const Art = ART[set.art];
    const shown = active >= 0 ? active : 0;

    return (
        <aside
            ref={ref}
            className={`v-tips ${compact ? "is-compact" : ""} ${open ? "is-open" : ""} ${className}`}
            aria-label={`Tips: ${set.heading}`}
        >
            <div className="v-tips-inner">
                <div className="v-tips-art">
                    <Art />
                </div>
                <div className="v-tips-head">
                    <span className="v-tips-eyebrow">Good practice</span>
                    <h3>{set.heading}</h3>
                </div>
                <button type="button" className="v-tips-hide" onClick={() => toggle(true)} aria-label="Hide tips" title="Hide tips">
                    <X size={15} aria-hidden="true" />
                </button>
                <ol className="v-tips-list" data-count={set.tips.length}>
                    {set.tips.map((tip, i) => (
                        <li
                            key={tip.title}
                            className={`${i === active ? "is-active" : ""} ${i === shown ? "is-shown" : ""}`}
                        >
                            <svg className="v-tips-leaf" viewBox="0 0 16 16" aria-hidden="true">
                                <path d="M3 13C3 7 7 3 13 3c0 6-4 10-10 10Z" />
                                <path d="M3 13 9 7" />
                            </svg>
                            <div>
                                <strong>{tip.title}</strong>
                                <span>{tip.text}</span>
                            </div>
                        </li>
                    ))}
                </ol>
                {set.tips.length > 1 && (
                    <button type="button" className="v-tips-more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                        {open ? "Fewer tips" : `${set.tips.length - 1} more ${set.tips.length === 2 ? "tip" : "tips"}`}
                    </button>
                )}
            </div>
        </aside>
    );
}
