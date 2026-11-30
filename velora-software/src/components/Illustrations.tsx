import type { ReactNode } from "react";

/**
 * Velora's spot illustrations. Original artwork, drawn here in SVG so it stays crisp,
 * takes the brand colours, and adds nothing to download.
 *
 * Style rules: a soft sage blob behind, white cards with a deep green outline,
 * sage and sand accents, and a small leaf sprig (the leaves from the logo).
 *
 * They are decorative by default (hidden from screen readers). Pass `title`
 * when the picture carries meaning the text around it does not.
 */

const INK = "#3e5948";
const SAGE = "#a8bea9";
const MIST = "#edf2ec";
const SAND = "#efe6d6";
const PAPER = "#ffffff";

type ArtProps = { title?: string; className?: string };

function Art({ title, className = "", children }: ArtProps & { children: ReactNode }) {
    return (
        <svg
            viewBox="0 0 200 150"
            className={`v-illustration ${className}`}
            role={title ? "img" : undefined}
            aria-hidden={title ? undefined : true}
            focusable="false"
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {title && <title>{title}</title>}
            <path
                d="M38 112c-18-22-10-62 22-78 30-15 52 4 80 2 26-2 44 18 38 46-6 30-36 44-72 44-30 0-56 2-68-14Z"
                fill={MIST}
                stroke="none"
            />
            {children}
        </svg>
    );
}

/** Two small leaves on a stem, placed at (x, y). */
function Sprig({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
    return (
        <g transform={`translate(${x} ${y}) ${flip ? "scale(-1 1)" : ""}`}>
            <path d="M0 0c2-10 2-18 0-26" />
            <path d="M0-10c-9-1-13-7-13-14 8 0 13 6 13 14Z" fill={SAGE} />
            <path d="M0-18c7-2 11-8 10-14-7 1-11 7-10 14Z" fill={PAPER} />
        </g>
    );
}

export function BookingArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="52" y="32" width="88" height="82" rx="12" fill={PAPER} />
            <path d="M52 52h88" />
            <rect x="52" y="32" width="88" height="20" rx="12" fill={SAGE} stroke="none" opacity=".55" />
            <path d="M74 26v12M118 26v12" />
            {[0, 1, 2, 3].map((c) =>
                [0, 1, 2].map((r) => (
                    <rect key={`${c}-${r}`} x={63 + c * 18} y={62 + r * 15} width="10" height="8" rx="2.5" fill={MIST} stroke="none" />
                ))
            )}
            <rect x="99" y="77" width="10" height="8" rx="2.5" fill={INK} stroke="none" />
            <circle cx="140" cy="104" r="17" fill={SAND} />
            <path d="M140 95v9l6 4" />
            <Sprig x={40} y={116} />
        </Art>
    );
}

export function ClientsArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="44" y="40" width="70" height="78" rx="12" fill={PAPER} />
            <circle cx="79" cy="66" r="12" fill={SAND} />
            <path d="M61 102c3-11 10-16 18-16s15 5 18 16" />
            <rect x="96" y="30" width="62" height="70" rx="12" fill={PAPER} />
            <circle cx="127" cy="54" r="10" fill={SAGE} />
            <path d="M111 84c2-9 8-13 16-13s14 4 16 13" />
            <path d="M150 108c-6-4-10-7-10-11a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-4 7-10 11Z" fill={SAGE} />
            <Sprig x={34} y={124} />
        </Art>
    );
}

export function TeamArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="40" y="34" width="120" height="84" rx="12" fill={PAPER} />
            {[0, 1, 2].map((i) => (
                <g key={i}>
                    <circle cx="60" cy={54 + i * 24} r="8" fill={[SAND, SAGE, MIST][i]} />
                    <rect x="76" y={50 + i * 24} width={[70, 44, 58][i]} height="8" rx="4" fill={[SAGE, SAND, SAGE][i]} stroke="none" />
                </g>
            ))}
            <path d="M76 114v-4M98 114v-4M120 114v-4M142 114v-4" opacity=".5" />
            <Sprig x={176} y={122} flip />
        </Art>
    );
}

export function InsightsArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="44" y="30" width="112" height="88" rx="12" fill={PAPER} />
            <rect x="60" y="82" width="14" height="22" rx="3" fill={MIST} />
            <rect x="82" y="70" width="14" height="34" rx="3" fill={SAND} />
            <rect x="104" y="58" width="14" height="46" rx="3" fill={SAGE} />
            <rect x="126" y="46" width="14" height="58" rx="3" fill={INK} stroke="none" />
            <path d="M58 64l24-12 22 6 30-18" strokeDasharray="1 6" />
            <Sprig x={36} y={118} />
        </Art>
    );
}

export function ServicesArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="48" y="30" width="100" height="88" rx="12" fill={PAPER} />
            {[0, 1, 2].map((i) => (
                <g key={i}>
                    <rect x="60" y={44 + i * 22} width="46" height="8" rx="4" fill={i === 0 ? SAGE : MIST} stroke="none" />
                    <rect x="116" y={44 + i * 22} width="20" height="8" rx="4" fill={SAND} stroke="none" />
                </g>
            ))}
            <g transform="translate(166 92) rotate(-20)">
                <circle cx="-8" cy="14" r="6" fill={PAPER} />
                <circle cx="8" cy="14" r="6" fill={PAPER} />
                <path d="M-4 9 6-22M4 9-6-22" />
            </g>
            <Sprig x={42} y={120} />
        </Art>
    );
}

export function MessagesArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="46" y="48" width="78" height="56" rx="10" fill={PAPER} />
            <path d="M48 52l37 28 37-28" />
            <path d="M112 32h40a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-22l-12 10v-10h-6a10 10 0 0 1-10-10V42a10 10 0 0 1 10-10Z" fill={SAGE} />
            <path d="M120 48h26M120 58h16" stroke={PAPER} />
            <Sprig x={150} y={124} flip />
        </Art>
    );
}

export function PhoneBookingArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="72" y="18" width="58" height="112" rx="12" fill={PAPER} />
            <path d="M93 26h16" />
            <rect x="81" y="38" width="40" height="14" rx="4" fill={INK} stroke="none" />
            <rect x="81" y="58" width="40" height="18" rx="4" fill={MIST} stroke="none" />
            <rect x="81" y="80" width="40" height="18" rx="4" fill={SAND} stroke="none" />
            <rect x="81" y="104" width="40" height="12" rx="6" fill={SAGE} stroke="none" />
            <circle cx="142" cy="46" r="13" fill={PAPER} />
            <path d="M136 46l4 4 8-8" />
            <Sprig x={58} y={122} />
        </Art>
    );
}

export function LostArt(props: ArtProps) {
    return (
        <Art {...props}>
            <path d="M100 128V34" />
            <path d="M100 42h46l10 10-10 10h-46Z" fill={PAPER} />
            <path d="M100 70H58l-10 10 10 10h42Z" fill={SAGE} />
            <path d="M112 52h24M62 80h26" opacity=".6" />
            <path d="M70 128h60" />
            <Sprig x={130} y={128} flip />
            <Sprig x={76} y={128} />
        </Art>
    );
}

export function WiltedArt(props: ArtProps) {
    return (
        <Art {...props}>
            <path d="M72 96h56l-6 32H78Z" fill={SAND} />
            <path d="M100 96c0-22 6-34 18-42" />
            <path d="M118 54c10 2 16 10 16 20-10-2-16-9-16-20Z" fill={SAGE} />
            <path d="M104 78c-12-2-20 4-22 14 10 2 18-4 22-14Z" fill={PAPER} />
            <path d="M136 36l4 6M148 44l-6 3M128 30l1 7" opacity=".6" />
        </Art>
    );
}

/** An M-Pesa prompt on a phone, with a receipt slipping out beside it. */
export function MpesaArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="58" y="20" width="56" height="108" rx="12" fill={PAPER} />
            <path d="M78 28h16" />
            <rect x="66" y="46" width="40" height="40" rx="6" fill={MIST} stroke="none" />
            <path d="M74 58h24M74 66h16" />
            <rect x="72" y="74" width="28" height="8" rx="4" fill={INK} stroke="none" />
            <rect x="66" y="96" width="40" height="14" rx="7" fill={SAGE} stroke="none" />
            <path d="M126 44h36v58l-6-4-6 4-6-4-6 4-6-4-6 4V44Z" fill={SAND} />
            <path d="M134 60h20M134 70h14" />
            <circle cx="146" cy="86" r="7" fill={PAPER} />
            <path d="M143 86l2 2 4-4" />
            <Sprig x={44} y={124} />
        </Art>
    );
}

export function SuccessArt(props: ArtProps) {
    return (
        <Art {...props}>
            <circle cx="100" cy="74" r="34" fill={PAPER} />
            <path d="M84 75l11 11 22-24" strokeWidth={4} />
            <Sprig x={62} y={118} />
            <Sprig x={138} y={118} flip />
            <circle cx="148" cy="40" r="4" fill={SAGE} stroke="none" />
            <circle cx="52" cy="48" r="3" fill={SAND} stroke="none" />
        </Art>
    );
}

/* ---------- Tip illustrations (the "Good practice" cards beside forms) ---------- */

/** Business profile: a booking-page card with a logo, a photo and a chat bubble. */
export function ProfileTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <g transform="rotate(-8 56 60)">
                <rect x="30" y="44" width="40" height="34" rx="7" fill={SAND} />
                <path d="M36 72l10-11 7 7 5-4 7 8" />
                <circle cx="59" cy="54" r="3.5" fill={PAPER} />
            </g>
            <rect x="62" y="26" width="84" height="96" rx="13" fill={PAPER} />
            <circle cx="104" cy="52" r="14" fill={MIST} />
            <path d="M104 60c-1-6 0-11 3-15M104 55c-5 0-8-3-8-7 5 0 8 3 8 7Z" />
            <rect x="80" y="74" width="48" height="8" rx="4" fill={INK} stroke="none" />
            <rect x="86" y="88" width="36" height="6" rx="3" fill={SAGE} stroke="none" />
            <rect x="80" y="104" width="48" height="10" rx="5" fill={MIST} stroke="none" />
            <path d="M140 84h22a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-12l-9 7v-7a8 8 0 0 1-9-8V92a8 8 0 0 1 8-8Z" fill={SAGE} />
            <path d="M148 98h14" stroke={PAPER} />
            <Sprig x={50} y={124} />
        </Art>
    );
}

/** Services: a price list, a price tag and a clock. */
export function ServiceTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="40" y="30" width="86" height="90" rx="12" fill={PAPER} />
            {[0, 1, 2].map((i) => (
                <g key={i}>
                    <rect x="52" y={46 + i * 22} width={[38, 30, 34][i]} height="7" rx="3.5" fill={i === 0 ? INK : SAGE} stroke="none" />
                    <path d={`M${96 - (i === 1 ? 4 : 0)} ${52 + i * 22}h4`} opacity=".35" />
                    <rect x="102" y={45 + i * 22} width="14" height="9" rx="3" fill={SAND} stroke="none" />
                </g>
            ))}
            <g transform="rotate(18 150 46)">
                <path d="M134 34h26l10 12-10 12h-26Z" fill={SAGE} />
                <circle cx="160" cy="46" r="3" fill={PAPER} />
                <path d="M140 46h10" stroke={PAPER} />
            </g>
            <circle cx="144" cy="98" r="22" fill={PAPER} />
            <circle cx="144" cy="98" r="15" fill={MIST} stroke="none" />
            <path d="M144 88v10l8 5" />
            <path d="M144 76v-3M166 98h3M122 98h-3" opacity=".5" />
            <Sprig x={32} y={124} />
        </Art>
    );
}

/** Team: two staff cards with the services they do, and a booking alert. */
export function TeamTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="38" y="40" width="62" height="78" rx="12" fill={PAPER} />
            <circle cx="69" cy="62" r="11" fill={SAND} />
            <path d="M53 88c3-8 9-12 16-12s13 4 16 12" />
            <rect x="48" y="98" width="20" height="8" rx="4" fill={SAGE} stroke="none" />
            <rect x="72" y="98" width="16" height="8" rx="4" fill={MIST} stroke="none" />
            <rect x="94" y="28" width="62" height="78" rx="12" fill={PAPER} />
            <circle cx="125" cy="50" r="11" fill={SAGE} />
            <path d="M109 76c3-8 9-12 16-12s13 4 16 12" />
            <rect x="104" y="86" width="24" height="8" rx="4" fill={SAND} stroke="none" />
            <rect x="132" y="86" width="14" height="8" rx="4" fill={SAGE} stroke="none" />
            <circle cx="160" cy="110" r="13" fill={INK} stroke="none" />
            <path d="M154 108l6 4 6-4M154 107h12v9h-12Z" stroke={PAPER} strokeWidth={2} />
            <Sprig x={30} y={124} />
        </Art>
    );
}

/** Opening hours: a week of open days, a clock and a tea break. */
export function HoursTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="34" y="58" width="122" height="62" rx="12" fill={PAPER} />
            {[30, 30, 30, 30, 34, 24, 0].map((h, i) => (
                <g key={i}>
                    {h ? (
                        <rect x={46 + i * 15} y={108 - h} width="9" height={h} rx="4.5" fill={i === 4 ? INK : SAGE} stroke="none" />
                    ) : (
                        <path d={`M${47 + i * 15} 100l7 7M${54 + i * 15} 100l-7 7`} opacity=".45" />
                    )}
                </g>
            ))}
            <circle cx="140" cy="44" r="24" fill={PAPER} />
            <circle cx="140" cy="44" r="17" fill={SAND} stroke="none" />
            <path d="M140 33v11l-8 6" />
            <path d="M52 40h20v8a10 10 0 0 1-20 0Z" fill={MIST} />
            <path d="M72 42h3a4 4 0 0 1 0 8h-4" />
            <path d="M58 32c0-3 3-3 3-6M65 32c0-3 3-3 3-6" opacity=".5" />
            <Sprig x={172} y={124} flip />
        </Art>
    );
}

/** Booking rules: switches and an hourglass for notice and holds. */
export function RulesTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="40" y="30" width="96" height="90" rx="12" fill={PAPER} />
            {[0, 1, 2].map((i) => (
                <g key={i}>
                    <rect x="52" y={46 + i * 24} width={[34, 26, 30][i]} height="7" rx="3.5" fill={i === 1 ? SAND : SAGE} stroke="none" />
                    <rect x="98" y={42 + i * 24} width="26" height="15" rx="7.5" fill={i === 1 ? MIST : INK} stroke={i === 1 ? INK : "none"} />
                    <circle cx={i === 1 ? 106 : 116} cy={49.5 + i * 24} r="5" fill={PAPER} stroke={i === 1 ? INK : "none"} />
                </g>
            ))}
            <g transform="translate(152 88)">
                <path d="M-12-22h24M-12 22h24" />
                <path d="M-9-22c0 12 18 14 18 22S-9 10-9 22h18c0-12-18-14-18-22S9-10 9-22Z" fill={PAPER} />
                <path d="M-5 18h10l-5-6Z" fill={SAND} stroke="none" />
            </g>
            <Sprig x={30} y={124} />
        </Art>
    );
}

/** Booking link: a phone with the booking page and a shared link. */
export function ShareTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="58" y="20" width="58" height="110" rx="12" fill={PAPER} />
            <path d="M80 28h14" />
            <circle cx="87" cy="50" r="9" fill={SAGE} />
            <rect x="68" y="66" width="38" height="7" rx="3.5" fill={INK} stroke="none" />
            <rect x="68" y="80" width="38" height="12" rx="4" fill={MIST} stroke="none" />
            <rect x="68" y="96" width="38" height="12" rx="4" fill={SAND} stroke="none" />
            <path d="M122 50h38a9 9 0 0 1 9 9v14a9 9 0 0 1-9 9h-24l-10 8v-8h-4a9 9 0 0 1-9-9V59a9 9 0 0 1 9-9Z" fill={SAGE} />
            <g stroke={PAPER}>
                <path d="M134 69l4-4a5 5 0 0 1 7 7l-3 3" />
                <path d="M150 63l-4 4a5 5 0 0 1-7-7l3-3" transform="translate(4 4)" />
            </g>
            <Sprig x={46} y={124} />
        </Art>
    );
}

/** Plans: three plan cards growing in size, the middle one chosen. */
export function PlanTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="36" y="66" width="38" height="52" rx="10" fill={PAPER} />
            <circle cx="55" cy="84" r="6" fill={MIST} />
            <rect x="46" y="98" width="18" height="6" rx="3" fill={SAGE} stroke="none" />
            <rect x="82" y="44" width="40" height="74" rx="10" fill={PAPER} />
            <rect x="82" y="44" width="40" height="16" rx="10" fill={INK} stroke="none" />
            <circle cx="102" cy="78" r="7" fill={SAND} />
            <circle cx="96" cy="78" r="7" fill={SAGE} />
            <rect x="92" y="94" width="20" height="6" rx="3" fill={SAGE} stroke="none" />
            <rect x="92" y="104" width="14" height="6" rx="3" fill={MIST} stroke="none" />
            <rect x="130" y="34" width="38" height="84" rx="10" fill={PAPER} />
            <circle cx="149" cy="56" r="6" fill={MIST} />
            <circle cx="149" cy="72" r="6" fill={SAND} />
            <rect x="140" y="90" width="18" height="6" rx="3" fill={SAGE} stroke="none" />
            <circle cx="120" cy="40" r="10" fill={PAPER} />
            <path d="M115 40l4 4 6-7" />
            <Sprig x={28} y={124} />
        </Art>
    );
}

/** Time off: a calendar with a day blocked out and a holiday sun. */
export function TimeOffTipArt(props: ArtProps) {
    return (
        <Art {...props}>
            <rect x="40" y="36" width="96" height="82" rx="12" fill={PAPER} />
            <rect x="40" y="36" width="96" height="20" rx="12" fill={SAGE} stroke="none" opacity=".55" />
            <path d="M40 56h96M62 30v12M114 30v12" />
            {[0, 1, 2, 3].map((c) =>
                [0, 1].map((r) =>
                    c === 2 && r === 0 ? null : (
                        <rect key={`${c}-${r}`} x={52 + c * 20} y={66 + r * 22} width="12" height="12" rx="3" fill={MIST} stroke="none" />
                    )
                )
            )}
            <rect x="92" y="66" width="12" height="12" rx="3" fill={SAND} stroke="none" />
            <path d="M94 68l8 8M102 68l-8 8" strokeWidth={2} />
            <circle cx="152" cy="44" r="11" fill={SAND} />
            <path d="M152 24v5M152 59v5M132 44h5M167 44h5M138 30l3 3M163 55l3 3M166 30l-3 3M141 55l-3 3" opacity=".6" />
            <Sprig x={160} y={124} flip />
        </Art>
    );
}
