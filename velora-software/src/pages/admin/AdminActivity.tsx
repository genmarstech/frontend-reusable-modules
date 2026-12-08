import { useState } from "react";
import { Link } from "react-router";
import { ChevronDown } from "lucide-react";
import { Alert, EmptyState, Field, PageHeader, Section, Spinner } from "../../components/ui";
import { InsightsArt } from "../../components/Illustrations";
import { adminActivity, type ActivityRow } from "../../lib/api/ops";
import { MoreButton, Pill, SearchBox, When } from "./shared";
import { LEVEL_TONE, exact, useFilters, usePaged } from "./adminData";

const CATEGORY_LABELS: Record<string, string> = {
    auth: "Log ins",
    account: "Accounts",
    business: "Businesses",
    team: "Team",
    settings: "Settings",
    customers: "Customers",
    booking: "Bookings",
    billing: "Plans & payments",
    notifications: "Messages",
    support: "Support",
    security: "Security",
    admin: "Velora team",
};

function show(value: unknown) {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
}

export function ActivityList({ rows, compact = false }: { rows: ActivityRow[]; compact?: boolean }) {
    const [open, setOpen] = useState<number | null>(null);
    if (rows.length === 0) return <p className="adm-muted">Nothing recorded yet.</p>;
    return (
        <ol className={`adm-timeline ${compact ? "is-compact" : ""}`}>
            {rows.map((a) => {
                const changes = Object.entries(a.changes || {});
                const expanded = open === a.id;
                return (
                    <li key={a.id} className={`adm-tl-${a.level}`}>
                        <span className="adm-tl-dot" aria-hidden="true" />
                        <div className="adm-tl-body">
                            <div className="adm-tl-line">
                                <span className="adm-tl-summary">{a.summary}</span>
                                {a.level !== "info" && <Pill tone={LEVEL_TONE[a.level]}>{a.level}</Pill>}
                            </div>
                            <small>
                                {a.actor ? <Link to={`/admin/users/${a.actor.id}`}>{a.actor.email}</Link> : a.actor_label || "System"}
                                {a.business?.name && (
                                    <>
                                        {" · "}
                                        {a.business.id ? <Link to={`/admin/businesses/${a.business.id}`}>{a.business.name}</Link> : a.business.name}
                                    </>
                                )}
                                {" · "}
                                <When iso={a.created_at} />
                                {!compact && a.ip && <> · {a.ip}</>}
                            </small>
                            {!compact && (
                                <button type="button" className="adm-tl-more" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : a.id)}>
                                    Details <ChevronDown size={13} aria-hidden="true" />
                                </button>
                            )}
                            {expanded && (
                                <div className="adm-tl-detail">
                                    {changes.length > 0 && (
                                        <table className="adm-diff">
                                            <thead>
                                                <tr><th>Field</th><th>Before</th><th>After</th></tr>
                                            </thead>
                                            <tbody>
                                                {changes.map(([field, [before, after]]) => (
                                                    <tr key={field}>
                                                        <td>{field}</td>
                                                        <td><del>{show(before)}</del></td>
                                                        <td><ins>{show(after)}</ins></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                    <dl className="adm-facts">
                                        <div><dt>When</dt><dd>{exact(a.created_at)}</dd></div>
                                        <div><dt>Action</dt><dd><code>{a.action}</code></dd></div>
                                        <div><dt>Record</dt><dd>{a.target_type ? `${a.target_type} #${a.target_id}` : "—"}</dd></div>
                                        <div><dt>Request</dt><dd>{a.path || "—"}</dd></div>
                                        <div><dt>IP address</dt><dd>{a.ip ? <Link to={`/admin/activity?ip=${a.ip}`}>{a.ip}</Link> : "—"}</dd></div>
                                        <div><dt>Device</dt><dd className="adm-ua">{a.user_agent || "—"}</dd></div>
                                    </dl>
                                </div>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

function AdminActivity() {
    const [f, set] = useFilters(["q", "category", "level", "action", "business", "user", "ip"] as const);
    const { rows, count, next, more, busy, error } = usePaged(
        (offset) => adminActivity({ ...f, offset, limit: 60 }),
        [f.q, f.category, f.level, f.action, f.business, f.user, f.ip]
    );
    const scoped = f.action || f.business || f.user || f.ip;

    return (
        <div className="dashboard-overview">
            <PageHeader title="Activity log" text="Every sign-in, change, booking, payment and message failure on Velora, with who did it and from where." />
            <div className="v-filters adm-filters">
                <SearchBox value={f.q} onChange={(v) => set("q", v)} placeholder="Search people, businesses, IPs..." />
                <Field label="Area">
                    <select value={f.category} onChange={(e) => set("category", e.target.value)}>
                        <option value="">Everything</option>
                        {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>
                </Field>
                <Field label="Level">
                    <select value={f.level} onChange={(e) => set("level", e.target.value)}>
                        <option value="">All</option>
                        <option value="warning">Warnings</option>
                        <option value="critical">Critical</option>
                    </select>
                </Field>
            </div>
            {scoped && (
                <p className="adm-scope">
                    Showing only {f.action && <code>{f.action}</code>} {f.business && `business #${f.business}`} {f.user && `account #${f.user}`} {f.ip && `IP ${f.ip}`}
                    <button type="button" className="v-link" onClick={() => ["action", "business", "user", "ip"].forEach((k) => set(k as "action", ""))}>
                        Show everything
                    </button>
                </p>
            )}
            <Alert>{error}</Alert>
            <Section title="Timeline" badge={rows ? `${count} entries` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState art={<InsightsArt />} title="Nothing matches" text="Try another search or area." />
                ) : (
                    <>
                        <ActivityList rows={rows} />
                        <MoreButton next={next} busy={busy} onMore={more} shown={rows.length} total={count} />
                    </>
                )}
            </Section>
        </div>
    );
}

export default AdminActivity;
