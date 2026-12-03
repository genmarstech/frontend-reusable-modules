/** Formatting helpers. Times are shown in the business's own time zone. */

export function formatMoney(value: string | number | null | undefined): string {
    const n = Number(value || 0);
    return `KES ${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/** How a business writes times: "2:30 PM" or "14:30". Velora defaults to 12-hour. */
export type ClockFormat = "12h" | "24h";

let defaultClock: ClockFormat = "12h";

/** The dashboard sets this from the business's setting so every time on screen follows it. */
export function setDefaultClock(clock: ClockFormat | string | null | undefined): void {
    defaultClock = clock === "24h" ? "24h" : "12h";
}

export function getDefaultClock(): ClockFormat {
    return defaultClock;
}

export function formatTime(iso: string, timeZone?: string, clock: ClockFormat = defaultClock): string {
    if (clock === "24h") {
        return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso));
    }
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(new Date(iso));
}

export function formatDate(iso: string, timeZone?: string): string {
    return new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone,
    }).format(new Date(iso));
}

export function formatDateTime(iso: string, timeZone?: string, clock: ClockFormat = defaultClock): string {
    return `${formatDate(iso, timeZone)}, ${formatTime(iso, timeZone, clock)}`;
}

/** An hour mark such as "9 AM" / "09:00", following the default clock. */
export function hourLabel(hour: number, clock: ClockFormat = defaultClock): string {
    const h = ((hour % 24) + 24) % 24;
    if (clock === "24h") return `${String(h).padStart(2, "0")}:00`;
    return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
}

/** Part of the day, so 7:00 in the morning is never mixed up with 7:00 at night. */
export type DayPeriod = "morning" | "afternoon" | "evening" | "night";

export const DAY_PERIODS: { key: DayPeriod; label: string; hint: string }[] = [
    { key: "morning", label: "Morning", hint: "5 AM to noon" },
    { key: "afternoon", label: "Afternoon", hint: "Noon to 5 PM" },
    { key: "evening", label: "Evening", hint: "5 PM to 9 PM" },
    { key: "night", label: "Night", hint: "9 PM to 5 AM" },
];

export function periodOfHour(hour: number): DayPeriod {
    if (hour >= 21 || hour < 5) return "night";
    if (hour >= 17) return "evening";
    if (hour >= 12) return "afternoon";
    return "morning";
}

/** The part of the day an instant falls in, on the business's clock. */
export function dayPeriod(iso: string, timeZone?: string): DayPeriod {
    return periodOfHour(Math.floor(minutesIn(iso, timeZone) / 60));
}

/** "Mon 7 Dec, 2:30 PM · afternoon": the full time a customer reads on links and confirmations. */
export function formatWhen(iso: string, timeZone?: string, clock: ClockFormat = defaultClock): string {
    return `${formatDateTime(iso, timeZone, clock)} · ${dayPeriod(iso, timeZone)}`;
}

/** "Africa/Nairobi" -> "Nairobi time". */
export function zoneLabel(timeZone?: string): string {
    const city = (timeZone || "Africa/Nairobi").split("/").pop() || "";
    return `${city.replace(/_/g, " ")} time`;
}

export function formatDayLabel(isoDate: string): string {
    // isoDate is a plain YYYY-MM-DD date; format it without shifting days.
    const [y, m, d] = isoDate.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "UTC",
    }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Today's date (YYYY-MM-DD) in a time zone. */
export function todayIn(timeZone?: string): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
    return parts;
}

/** The calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dateIn(iso: string, timeZone?: string): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date(iso));
}

/** "just now", "5 min ago", "3 h ago", "2 days ago". */
export function timeAgo(iso: string, now = Date.now()): string {
    const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    return days === 1 ? "yesterday" : `${days} days ago`;
}

export function addDays(isoDate: string, days: number): string {
    const [y, m, d] = isoDate.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + days));
    return date.toISOString().slice(0, 10);
}

/** Minutes since local midnight of an instant in a time zone. */
export function minutesIn(iso: string, timeZone?: string): number {
    const parts = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone,
    }).formatToParts(new Date(iso));
    const hour = Number(parts.find((p) => p.type === "hour")?.value || 0);
    const minute = Number(parts.find((p) => p.type === "minute")?.value || 0);
    return hour * 60 + minute;
}

/**
 * Turn a local date + "HH:MM" in a time zone into an ISO instant.
 * Used for time-off entry, where the owner types wall-clock times.
 */
export function zonedToIso(isoDate: string, hhmm: string, timeZone: string): string {
    const [y, m, d] = isoDate.split("-").map(Number);
    const [hh, mm] = hhmm.split(":").map(Number);
    const guess = Date.UTC(y, m - 1, d, hh, mm);
    const offset = (instant: number) => {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone,
            hourCycle: "h23",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        }).formatToParts(new Date(instant));
        const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
        const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
        return asUtc - instant;
    };
    const first = guess - offset(guess);
    const result = guess - offset(first);
    return new Date(result).toISOString();
}

export const STATUS_LABELS: Record<string, string> = {
    pending: "Pending",
    held: "Held",
    confirmed: "Confirmed",
    rescheduled: "Rescheduled",
    cancelled: "Cancelled",
    completed: "Completed",
    no_show: "No-show",
    queued: "Scheduled",
    retrying: "Retrying",
    sent: "Sent",
    delivered: "Delivered",
    failed: "Failed",
    skipped: "Skipped",
    waiting: "Waiting",
    notified: "Notified",
    booked: "Booked",
    removed: "Removed",
};

/** A queued message that already failed once is waiting to retry, not scheduled. */
export function messageStatus(n: { status: string; attempts: number }): string {
    return n.status === "queued" && n.attempts > 0 ? "retrying" : n.status;
}

export const RECIPIENT_LABELS: Record<string, string> = {
    customer: "Customer",
    business: "Business",
    staff: "Staff",
};

export const CHANNEL_LABELS: Record<string, string> = {
    email: "Email",
    sms: "SMS",
    whatsapp: "WhatsApp",
    telegram: "Telegram",
    push: "Push",
};

/** Where a booking came from (Booking.channel on the API). */
export const BOOKING_CHANNEL_LABELS: Record<string, string> = {
    online: "Online booking page",
    walk_in: "Walk-in",
    phone: "Phone",
    staff: "Added by staff",
    whatsapp: "WhatsApp bot",
    telegram: "Telegram bot",
    unknown: "Not recorded",
    "": "Not recorded",
};

/** Turns an API value such as "bank_transfer" into "Bank transfer". */
export function humanize(value: string | null | undefined): string {
    if (!value) return "Not recorded";
    const text = value.replace(/[_-]+/g, " ").trim();
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "2026-11-27" -> "27 Nov". */
export function shortDate(isoDate: string): string {
    const [y, m, d] = isoDate.split("-").map(Number);
    if (!y || !m || !d) return isoDate;
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function shortTime(value: string | null | undefined): string {
    return value ? value.slice(0, 5) : "";
}
