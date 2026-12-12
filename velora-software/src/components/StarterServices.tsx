import { useState } from "react";
import { Check, Pencil, Plus } from "lucide-react";

import type { BusinessType, StarterService } from "../lib/businessTypes";
import "../styles/business-types.css";

/**
 * Suggested services for the owner's trade. "Add" saves one as it is; "Edit first"
 * puts it in the service form so they can change the price or time before saving.
 * Suggestions they already have (same name) show as added.
 */
export function StarterServices({
    type,
    label,
    existing,
    onAdd,
    onEdit,
}: {
    type: BusinessType;
    /** What they do, in words, for the heading ("Tattoo & piercing", or their own words). */
    label: string;
    existing: string[];
    onAdd: (service: StarterService) => Promise<void>;
    onEdit?: (service: StarterService) => void;
}) {
    const [busy, setBusy] = useState<string>("");
    const have = new Set(existing.map((n) => n.trim().toLowerCase()));
    const left = type.services.filter((s) => !have.has(s.name.toLowerCase()));

    const add = async (service: StarterService) => {
        setBusy(service.name);
        try {
            await onAdd(service);
        } finally {
            setBusy("");
        }
    };

    const addAll = async () => {
        for (const service of left) {
            setBusy(service.name);
            try {
                await onAdd(service);
            } catch {
                break;
            }
        }
        setBusy("");
    };

    return (
        <section className="starter" aria-label="Starter services">
            <div className="starter-head">
                <div>
                    <h3>Starter services for {label.toLowerCase() === "other" ? "your business" : label}</h3>
                    <p>
                        {type.id === "other"
                            ? "General starters to rename. Edit the name, time and price to match what you do."
                            : "Common services, times and Nairobi prices. Add them as they are, or edit first."}
                    </p>
                </div>
                {left.length > 1 && type.id !== "other" && (
                    <button type="button" className="starter-all" onClick={addAll} disabled={!!busy}>
                        Add all {left.length}
                    </button>
                )}
            </div>
            <ul className="starter-list">
                {type.services.map((s) => {
                    const added = have.has(s.name.toLowerCase());
                    return (
                        <li key={s.name} className={`starter-item${added ? " is-added" : ""}`}>
                            <div className="starter-info">
                                <strong>{s.name}</strong>
                                <small>
                                    {s.minutes} min · {s.price ? `KES ${s.price.toLocaleString()}` : "Free"}
                                </small>
                            </div>
                            {added ? (
                                <span className="starter-added">
                                    <Check size={15} /> Added
                                </span>
                            ) : (
                                <div className="starter-actions">
                                    {onEdit && (
                                        <button type="button" className="starter-edit" onClick={() => onEdit(s)} disabled={!!busy}>
                                            <Pencil size={14} /> Edit first
                                        </button>
                                    )}
                                    {type.id !== "other" && (
                                        <button type="button" className="starter-add" onClick={() => add(s)} disabled={!!busy}>
                                            <Plus size={15} /> {busy === s.name ? "Adding..." : "Add"}
                                        </button>
                                    )}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
