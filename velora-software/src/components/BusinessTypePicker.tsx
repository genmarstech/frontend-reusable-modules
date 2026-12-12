import {
    Camera,
    Car,
    Dumbbell,
    Eye,
    Flower2,
    GraduationCap,
    HandHeart,
    Paintbrush,
    Palette,
    PenTool,
    Plus,
    ScanFace,
    Scissors,
    Stethoscope,
    WandSparkles,
    Wind,
    type LucideIcon,
} from "lucide-react";

import { ALL_TYPES, type BusinessTypeId } from "../lib/businessTypes";
import "../styles/business-types.css";

export const TYPE_ICONS: Record<BusinessTypeId, LucideIcon> = {
    barber: Scissors,
    salon: Wind,
    braids: WandSparkles,
    nails: Paintbrush,
    makeup: Palette,
    lashes: Eye,
    spa: Flower2,
    massage: HandHeart,
    skin: ScanFace,
    tattoo: PenTool,
    fitness: Dumbbell,
    photography: Camera,
    tutoring: GraduationCap,
    carwash: Car,
    clinic: Stethoscope,
    other: Plus,
};

/**
 * "What do you do?": a grid of trades plus "Other", where the owner types their own.
 * Used in onboarding (grid) and in Settings (a plain select, `variant="select"`).
 */
export function BusinessTypePicker({
    value,
    other,
    onChange,
    onOtherChange,
    error,
    otherError,
    variant = "grid",
}: {
    value: string;
    other: string;
    onChange: (type: BusinessTypeId) => void;
    onOtherChange: (text: string) => void;
    error?: string;
    otherError?: string;
    variant?: "grid" | "select";
}) {
    const otherBox = value === "other" && (
        <div className="btp-other">
            {/* In Settings the picker already sits inside a <label>, so no second one there. */}
            {variant === "grid" && <label htmlFor="business_type_other">What do you do? *</label>}
            <input
                aria-label={variant === "select" ? "What do you do?" : undefined}
                id="business_type_other"
                name="business_type_other"
                type="text"
                maxLength={60}
                placeholder="e.g. Dog grooming, henna, tailoring"
                value={other}
                onChange={(e) => onOtherChange(e.target.value)}
                autoFocus={variant === "grid"}
                required
            />
            {otherError && <small className="field-error">{otherError}</small>}
        </div>
    );

    if (variant === "select") {
        return (
            <>
                <select
                    id="business_type"
                    name="business_type"
                    value={value}
                    onChange={(e) => onChange(e.target.value as BusinessTypeId)}
                >
                    {!value && <option value="">Pick what you do</option>}
                    {ALL_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                            {t.id === "other" ? "Other (tell us)" : t.label}
                        </option>
                    ))}
                </select>
                {otherBox}
            </>
        );
    }

    return (
        <div className="btp">
            <div className="btp-grid" role="radiogroup" aria-label="What do you do?">
                {ALL_TYPES.map((t) => {
                    const Icon = TYPE_ICONS[t.id];
                    const picked = value === t.id;
                    return (
                        <button
                            key={t.id}
                            type="button"
                            role="radio"
                            aria-checked={picked}
                            className={`btp-option${picked ? " is-picked" : ""}${t.id === "other" ? " is-other" : ""}`}
                            onClick={() => onChange(t.id)}
                        >
                            <span className="btp-icon" aria-hidden="true">
                                <Icon size={20} strokeWidth={1.7} />
                            </span>
                            <span className="btp-text">
                                <strong>{t.label}</strong>
                                <small>{t.hint}</small>
                            </span>
                        </button>
                    );
                })}
            </div>
            {error && <small className="field-error">{error}</small>}
            {otherBox}
        </div>
    );
}
