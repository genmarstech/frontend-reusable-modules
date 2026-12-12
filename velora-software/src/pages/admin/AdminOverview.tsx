import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { AreaChart } from "../../components/charts";
import { Alert, EmptyState, PageHeader, Section, Spinner } from "../../components/ui";
import { SuccessArt } from "../../components/Illustrations";
import { adminFlags, adminOverview, type RedFlag, type Series } from "../../lib/api/ops";
import { CHANNEL_LABELS, shortDate } from "../../lib/format";
import { ActivityList } from "./AdminActivity";
import { Eyebrow, Pill, Stat, When } from "./shared";
import { PLAN_STATE_LABELS, SEVERITY_TONE, TICKET_TONE, kes, useLoad } from "./adminData";

const points = (s: Series[], unit: string) =>
    s.map((p) => ({ label: shortDate(p.date), detail: `${p.value} ${unit} · ${shortDate(p.date)}`, value: p.value }));

const CHARTS = [
    { key: "bookings", label: "Bookings made", unit: "bookings" },
    { key: "signups", label: "Sign-ups", unit: "sign-ups" },
    { key: "businesses", label: "New businesses", unit: "businesses" },
    { key: "payments", label: "Paid plans", unit: "payments" },
    { key: "errors", label: "Errors", unit: "errors" },
] as const;

export function FlagCard({ flag }: { flag: RedFlag }) {
    return (
        <article className={`adm-flag adm-flag-${flag.severity}`}>
            <div className="adm-flag-head">
                <Pill tone={SEVERITY_TONE[flag.severity]}>{flag.severity === "critical" ? "Act now" : flag.severity === "warning" ? "Look soon" : "Good to know"}</Pill>
                <h3>{flag.title}</h3>
            </div>
            <p>{flag.detail}</p>
            {flag.items.length > 0 && (
                <ul>
                    {flag.items.map((item, i) => (
                        <li key={i}>{item}</li>
                    ))}
                </ul>
            )}
            <Link to={flag.link} className="v-link">
                Open <ArrowRight size={14} aria-hidden="true" />
            </Link>
        </article>
    );
}

export function FlagsPage() {
    const { data, error } = useLoad(adminFlags, []);
    return (
        <div className="dashboard-overview">
            <PageHeader title="Red flags" text="Problems on the platform that need someone from the team. A flag clears by itself once the problem behind it is fixed." />
            <Alert>{error}</Alert>
            {!data ? (
                <Spinner />
            ) : data.flags.length === 0 ? (
                <EmptyState art={<SuccessArt />} title="Nothing needs you right now" text="No failed payments, stuck messages, crashes or suspicious activity." />
            ) : (
                <div className="adm-flags">
                    {data.flags.map((f) => (
                        <FlagCard key={f.key} flag={f} />
                    ))}
                </div>
            )}
        </div>
    );
}

function AdminOverview() {
    const { data, error } = useLoad(adminOverview, []);
    const [chart, setChart] = useState<(typeof CHARTS)[number]["key"]>("bookings");

    if (error) return <Alert>{error}</Alert>;
    if (!data) return <Spinner label="Loading the console..." />;
    const t = data.stats.totals;
    const subs = data.stats.subscriptions;
    const current = CHARTS.find((c) => c.key === chart)!;
    const critical = data.flags.filter((f) => f.severity === "critical");

    return (
        <div className="dashboard-overview">
            <PageHeader
                title={`Hello ${data.me.name.split(" ")[0]}`}
                text="Everything happening on Velora Bookings, in one place. Numbers cover the last 30 days."
            />

            {critical.length > 0 && (
                <div className="adm-alert-strip" role="status">
                    <strong>{critical.length === 1 ? "1 thing needs action now" : `${critical.length} things need action now`}</strong>
                    <span>{critical.map((f) => f.title).join(" · ")}</span>
                    <Link to="flags" className="v-btn v-btn-small">See red flags</Link>
                </div>
            )}

            <div className="v-kpis adm-kpis">
                <Stat label="Owners" value={t.owners} note={`+${t.owners_new} new`} />
                <Stat label="Businesses" value={t.businesses} note={`+${t.businesses_new} new${t.businesses_suspended ? ` · ${t.businesses_suspended} paused` : ""}`} />
                <Stat label="Bookings" value={t.bookings_new} note={`${t.bookings_upcoming} upcoming · ${t.bookings} all time`} />
                <Stat label="Plan revenue" value={kes(t.revenue_kes_period)} note={`${t.payments_ok_period} paid · ${t.payments_failed_period} failed`} tone={t.payments_failed_period ? "amber" : undefined} />
                <Stat label="Messages sent" value={t.messages_period} note={`${t.messages_failed_period} failed`} tone={t.messages_failed_period ? "amber" : undefined} />
                <Stat label="Open errors" value={t.errors_open} note={`${t.tickets_open} open tickets`} tone={t.errors_open ? "red" : "green"} />
            </div>

            <div className="adm-grid-2">
                <Section title={current.label} text="Per day, last 30 days">
                    <div className="v-chips adm-chart-chips">
                        {CHARTS.map((c) => (
                            <button key={c.key} type="button" className={`v-chip ${chart === c.key ? "active" : ""}`} onClick={() => setChart(c.key)}>
                                {c.label}
                            </button>
                        ))}
                    </div>
                    <AreaChart points={points(data.stats.series[chart], current.unit)} ariaLabel={`${current.label} per day`} />
                </Section>

                <Section title="Plans" text="Every owner account by plan state">
                    <ul className="adm-bars">
                        {Object.entries(subs).length === 0 && <li className="adm-muted">No plans yet.</li>}
                        {Object.entries(subs)
                            .sort((a, b) => b[1] - a[1])
                            .map(([state, n]) => {
                                const total = Object.values(subs).reduce((a, b) => a + b, 0) || 1;
                                return (
                                    <li key={state}>
                                        <span>{PLAN_STATE_LABELS[state] || state}</span>
                                        <span className="adm-bar"><i style={{ width: `${(n / total) * 100}%` }} /></span>
                                        <b>{n}</b>
                                    </li>
                                );
                            })}
                    </ul>
                    <Eyebrow>Messages by channel</Eyebrow>
                    <ul className="adm-bars">
                        {data.stats.messages_by_channel.length === 0 && <li className="adm-muted">No messages yet.</li>}
                        {data.stats.messages_by_channel.map((m) => {
                            const total = m.sent + m.failed + m.other || 1;
                            return (
                                <li key={m.channel}>
                                    <span>{CHANNEL_LABELS[m.channel] || m.channel}</span>
                                    <span className="adm-bar adm-bar-split">
                                        <i style={{ width: `${(m.sent / total) * 100}%` }} />
                                        <i className="is-failed" style={{ width: `${(m.failed / total) * 100}%` }} />
                                    </span>
                                    <b title={`${m.sent} sent, ${m.failed} failed, ${m.other} other`}>
                                        {m.sent}
                                        {m.failed > 0 && <em> / {m.failed} failed</em>}
                                    </b>
                                </li>
                            );
                        })}
                    </ul>
                </Section>
            </div>

            <div className="adm-grid-2">
                <Section title="Red flags" badge={`${data.flags.length}`} actions={<Link to="flags" className="v-link">All flags</Link>}>
                    {data.flags.length === 0 ? (
                        <p className="adm-calm"><CheckCircle2 size={18} aria-hidden="true" /> Nothing needs you right now.</p>
                    ) : (
                        <ul className="adm-list">
                            {data.flags.slice(0, 6).map((f) => (
                                <li key={f.key}>
                                    <Link to={f.link}>
                                        <Pill tone={SEVERITY_TONE[f.severity]}>{f.count}</Pill>
                                        <span>
                                            <b>{f.title}</b>
                                            <small>{f.detail}</small>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Section>
                <Section title="Support tickets" text="Open, newest activity first" actions={<Link to="tickets" className="v-link">All tickets</Link>}>
                    {data.tickets.length === 0 ? (
                        <p className="adm-calm"><CheckCircle2 size={18} aria-hidden="true" /> No open tickets.</p>
                    ) : (
                        <ul className="adm-list">
                            {data.tickets.map((tk) => (
                                <li key={tk.id}>
                                    <Link to={`tickets/${tk.id}`}>
                                        <Pill tone={TICKET_TONE[tk.status]}>{tk.reference}</Pill>
                                        <span>
                                            <b>{tk.unread && <i className="adm-dot" aria-label="New reply" />}{tk.subject}</b>
                                            <small>
                                                {tk.owner.name} · {tk.category_label} · <When iso={tk.updated_at} />
                                            </small>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Section>
            </div>

            <div className="adm-grid-2">
                <Section title="Latest errors" actions={<Link to="errors" className="v-link">All errors</Link>}>
                    {data.errors.length === 0 ? (
                        <p className="adm-calm"><CheckCircle2 size={18} aria-hidden="true" /> No open errors.</p>
                    ) : (
                        <ul className="adm-list">
                            {data.errors.map((e) => (
                                <li key={e.id}>
                                    <Link to={`errors/${e.id}`}>
                                        <Pill tone={e.level === "error" ? "red" : "amber"}>×{e.count}</Pill>
                                        <span>
                                            <b className="adm-mono-title">{e.title}</b>
                                            <small>
                                                {e.source_label} · {e.culprit || "—"} · <When iso={e.last_seen} />
                                            </small>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Section>
                <Section title="Busiest businesses" text="Bookings made in the last 30 days">
                    {data.stats.top_businesses.length === 0 ? (
                        <p className="adm-muted">No bookings yet.</p>
                    ) : (
                        <ul className="adm-bars">
                            {data.stats.top_businesses.map((b) => (
                                <li key={b.id}>
                                    <Link to={`businesses/${b.id}`}>{b.name}</Link>
                                    <span className="adm-bar"><i style={{ width: `${(b.bookings / data.stats.top_businesses[0].bookings) * 100}%` }} /></span>
                                    <b>{b.bookings}</b>
                                </li>
                            ))}
                        </ul>
                    )}
                </Section>
            </div>

            {(data.stats.businesses_by_type?.length ?? 0) > 0 && (
                <div className="adm-grid-2">
                    <Section title="Business types" text="What owners picked when they set up">
                        <ul className="adm-bars">
                            {data.stats.businesses_by_type!.map((t) => (
                                <li key={t.type || "none"}>
                                    <span>{t.label}</span>
                                    <span className="adm-bar"><i style={{ width: `${(t.n / data.stats.businesses_by_type![0].n) * 100}%` }} /></span>
                                    <b>{t.n}</b>
                                </li>
                            ))}
                        </ul>
                    </Section>
                    <Section title="Typed under Other" text="Trades to consider adding to the list">
                        {(data.stats.other_types?.length ?? 0) === 0 ? (
                            <p className="adm-muted">Nobody has picked Other yet.</p>
                        ) : (
                            <ul className="adm-bars">
                                {data.stats.other_types!.map((t) => (
                                    <li key={t.text}>
                                        <span>{t.text}</span>
                                        <span className="adm-bar"><i style={{ width: `${(t.n / data.stats.other_types![0].n) * 100}%` }} /></span>
                                        <b>{t.n}</b>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                </div>
            )}

            <Section title="Latest activity" actions={<Link to="activity" className="v-link">Full activity log</Link>}>
                <ActivityList rows={data.activity} compact />
            </Section>
        </div>
    );
}

export default AdminOverview;
