import { useRef, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { timeAgo } from "../../lib/format";
import type { Tone } from "./adminData";

export function MoreButton({ next, busy, onMore, shown, total }: { next: number | null; busy: boolean; onMore: () => void; shown: number; total: number }) {
    if (total === 0) return null;
    return (
        <div className="adm-more">
            <span>
                Showing {shown} of {total}
            </span>
            {next !== null && (
                <button type="button" className="v-btn v-btn-ghost v-btn-small" onClick={onMore} disabled={busy}>
                    {busy ? "Loading..." : "Show more"}
                </button>
            )}
        </div>
    );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
    const [text, setText] = useState(value);
    const [shown, setShown] = useState(value);
    const timer = useRef<number | undefined>(undefined);
    // The filter changed from outside (a link, "Show everything"): show it in the box.
    if (shown !== value) {
        setShown(value);
        setText(value);
    }
    return (
        <label className="adm-search">
            <Search size={16} aria-hidden="true" />
            <input
                type="search"
                value={text}
                placeholder={placeholder}
                aria-label={placeholder}
                onChange={(e) => {
                    const v = e.target.value;
                    setText(v);
                    window.clearTimeout(timer.current);
                    timer.current = window.setTimeout(() => onChange(v.trim()), 300);
                }}
            />
        </label>
    );
}

export function Pill({ tone = "grey", children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
    return (
        <span className={`adm-pill adm-pill-${tone}`} title={title}>
            {children}
        </span>
    );
}

/** "3 h ago", with the exact time on hover. */
export function When({ iso, empty = "—" }: { iso?: string | null; empty?: string }) {
    if (!iso) return <span className="adm-muted">{empty}</span>;
    const exact = new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
    return (
        <time dateTime={iso} title={exact}>
            {timeAgo(iso)}
        </time>
    );
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: Tone }) {
    return (
        <div className={`v-kpi adm-stat ${tone ? `adm-stat-${tone}` : ""}`}>
            <p>{label}</p>
            <h3>{value}</h3>
            {note && <small>{note}</small>}
        </div>
    );
}

/** Small "label: value" grid for detail panels. */
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
    return (
        <dl className="adm-facts">
            {rows.map(([k, v]) => (
                <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v ?? "—"}</dd>
                </div>
            ))}
        </dl>
    );
}

export function Eyebrow({ children }: { children: ReactNode }) {
    return <span className="adm-eyebrow">{children}</span>;
}

