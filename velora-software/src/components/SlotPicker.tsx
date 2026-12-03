import { Moon, Sun, Sunrise, Sunset } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DAY_PERIODS, dayPeriod, formatTime } from "../lib/format";
import type { ClockFormat, DayPeriod } from "../lib/format";
import type { Slot } from "../types/bookings";

const PERIOD_ICONS: Record<DayPeriod, LucideIcon> = {
    morning: Sunrise,
    afternoon: Sun,
    evening: Sunset,
    night: Moon,
};

/** A small "12h | 24h" switch. */
export function ClockToggle({ clock, onChange }: { clock: ClockFormat; onChange: (clock: ClockFormat) => void }) {
    return (
        <span className="v-clock-toggle" role="group" aria-label="Clock format">
            {(["12h", "24h"] as ClockFormat[]).map((c) => (
                <button key={c} type="button" className={clock === c ? "active" : ""} aria-pressed={clock === c} onClick={() => onChange(c)}>
                    {c === "12h" ? "12-hour" : "24-hour"}
                </button>
            ))}
        </span>
    );
}

interface SlotPickerProps {
    slots: Slot[];
    selected?: string | null;
    onPick: (slot: Slot) => void;
    timeZone?: string;
    clock: ClockFormat;
}

/**
 * Open times grouped into Morning, Afternoon, Evening and Night, each with an
 * icon, on the business's clock, so a customer never mixes up 7:00 and 19:00.
 */
export default function SlotPicker({ slots, selected, onPick, timeZone, clock }: SlotPickerProps) {
    const groups = DAY_PERIODS.map((p) => ({
        ...p,
        slots: slots.filter((s) => ((s.period as DayPeriod | undefined) || dayPeriod(s.start, timeZone)) === p.key),
    })).filter((g) => g.slots.length > 0);
    // Night slots after midnight come before morning ones; keep them first so the day reads in order.
    groups.sort((a, b) => a.slots[0].start.localeCompare(b.slots[0].start));

    return (
        <div className="v-slot-groups">
            {groups.map((g) => {
                const Icon = PERIOD_ICONS[g.key];
                return (
                    <section key={g.key} className={`v-slot-group is-${g.key}`} aria-label={`${g.label} times`}>
                        <h4 className="v-slot-group-title">
                            <Icon size={16} aria-hidden="true" /> {g.label}
                            <small>{g.slots.length} open</small>
                        </h4>
                        <div className="v-slots">
                            {g.slots.map((s) => (
                                <button
                                    key={s.start}
                                    type="button"
                                    className={`v-slot ${selected === s.start ? "active" : ""}`}
                                    onClick={() => onPick(s)}
                                >
                                    {formatTime(s.start, timeZone, clock)}
                                </button>
                            ))}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
