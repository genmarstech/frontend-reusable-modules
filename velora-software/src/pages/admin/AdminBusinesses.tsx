import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, ExternalLink, PauseCircle, PlayCircle } from "lucide-react";
import { Alert, EmptyState, Field, Modal, PageHeader, Section, Spinner, StatusBadge } from "../../components/ui";
import { BookingArt } from "../../components/Illustrations";
import { adminBusiness, adminBusinesses, suspendBusiness } from "../../lib/api/ops";
import { mediaUrl, publicBookingUrl } from "../../lib/api/bookings";
import { handleApiError } from "../../lib/api/handleErrors";
import { confirmDialog, toast } from "../../lib/dialogs";
import { ActivityList } from "./AdminActivity";
import { Facts, MoreButton, Pill, SearchBox, Stat, When } from "./shared";
import { PLAN_STATE_LABELS, PLAN_STATE_TONE, TICKET_TONE, exact, useFilters, useLoad, usePaged } from "./adminData";
import { TICKET_STATUS_LABELS_TEAM } from "../../lib/api/ops";

const FILTERS = [
    ["", "All"],
    ["no_hours", "No opening hours"],
    ["no_bookings", "No bookings yet"],
    ["suspended", "Paused"],
] as const;

export function AdminBusinesses() {
    const [f, set] = useFilters(["q", "filter"] as const);
    const { rows, count, next, more, busy, error } = usePaged((offset) => adminBusinesses({ ...f, offset }), [f.q, f.filter]);
    return (
        <div className="dashboard-overview">
            <PageHeader title="Businesses" text="Every business on Velora, with its owner, bookings and booking page." />
            <div className="v-filters adm-filters">
                <SearchBox value={f.q} onChange={(v) => set("q", v)} placeholder="Search name, link, owner email, phone..." />
                <div className="v-chips">
                    {FILTERS.map(([k, label]) => (
                        <button key={k} type="button" className={`v-chip ${f.filter === k ? "active" : ""}`} onClick={() => set("filter", k)}>
                            {label}
                        </button>
                    ))}
                </div>
            </div>
            <Alert>{error}</Alert>
            <Section title="Businesses" badge={rows ? `${count}` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState art={<BookingArt />} title="No businesses match" text="Try another search." />
                ) : (
                    <>
                        <div className="v-table-wrap">
                            <table className="v-table v-table-stack adm-table">
                                <thead>
                                    <tr><th>Business</th><th>Owner</th><th className="v-num">Bookings</th><th>Last booking</th><th>State</th><th>Joined</th></tr>
                                </thead>
                                <tbody>
                                    {rows.map((b) => (
                                        <tr key={b.id}>
                                            <td data-label="Business">
                                                <Link to={`/admin/businesses/${b.id}`} className="adm-biz">
                                                    <span className="adm-biz-logo">{b.logo ? <img src={mediaUrl(b.logo) || ""} alt="" /> : b.name.charAt(0)}</span>
                                                    <span>
                                                        <b>{b.name}</b>
                                                        <small>{b.type_label || b.category_label.replace(" Category", "")} · /book/{b.slug}</small>
                                                    </span>
                                                </Link>
                                            </td>
                                            <td data-label="Owner">
                                                <Link to={`/admin/users/${b.owner.id}`}>{b.owner.name}</Link>
                                                <small>{b.owner.email}</small>
                                            </td>
                                            <td data-label="Bookings" className="v-num">
                                                {b.bookings}
                                                <small>{b.bookings_30d} in 30 days</small>
                                            </td>
                                            <td data-label="Last booking"><When iso={b.last_booking_at} empty="Never" /></td>
                                            <td data-label="State">
                                                {b.suspended_at ? <Pill tone="red">Paused</Pill> : b.hours_confirmed ? <Pill tone="green">Taking bookings</Pill> : <Pill tone="amber">No hours</Pill>}
                                            </td>
                                            <td data-label="Joined"><When iso={b.created_at} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <MoreButton next={next} busy={busy} onMore={more} shown={rows.length} total={count} />
                    </>
                )}
            </Section>
        </div>
    );
}

export function AdminBusinessDetail() {
    const id = Number(useParams().businessId);
    const { data, error, reload } = useLoad(() => adminBusiness(id), [id]);
    const [pausing, setPausing] = useState(false);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);

    if (error) return <Alert>{error}</Alert>;
    if (!data) return <Spinner />;
    const b = data;

    const pause = async () => {
        setBusy(true);
        try {
            await suspendBusiness(b.id, true, reason);
            toast(`${b.name}’s booking page is paused.`);
            setPausing(false);
            setReason("");
            reload();
        } catch (e) {
            toast(handleApiError(e).message, "error");
        } finally {
            setBusy(false);
        }
    };

    const resume = async () => {
        if (!(await confirmDialog({ title: `Turn ${b.name}’s booking page back on?`, message: "Customers can book again straight away.", confirmLabel: "Turn back on" }))) return;
        try {
            await suspendBusiness(b.id, false);
            toast("Booking page is back on.");
            reload();
        } catch (e) {
            toast(handleApiError(e).message, "error");
        }
    };

    const st = b.bookings_by_status;
    return (
        <div className="dashboard-overview">
            <Link to="/admin/businesses" className="adm-back"><ArrowLeft size={15} aria-hidden="true" /> All businesses</Link>
            <PageHeader
                title={b.name}
                text={`${b.type_label || b.category_label.replace(" Category", "")} · joined ${exact(b.created_at)}`}
                actions={
                    <div className="adm-actions">
                        <a className="v-btn v-btn-ghost v-btn-small" href={publicBookingUrl(b.slug)} target="_blank" rel="noreferrer">
                            Booking page <ExternalLink size={13} aria-hidden="true" />
                        </a>
                        {b.suspended_at ? (
                            <button className="v-btn v-btn-small" onClick={resume}><PlayCircle size={15} aria-hidden="true" /> Turn page back on</button>
                        ) : (
                            <button className="v-btn v-btn-danger v-btn-small" onClick={() => setPausing(true)}><PauseCircle size={15} aria-hidden="true" /> Pause booking page</button>
                        )}
                    </div>
                }
            />
            {b.suspended_at && (
                <Alert>
                    Booking page paused {exact(b.suspended_at)}: {b.suspended_reason}. Customers see “This booking page is paused”.
                </Alert>
            )}
            <div className="v-kpis adm-kpis">
                <Stat label="Bookings" value={b.bookings} note={`${b.upcoming} upcoming`} />
                <Stat label="Completed" value={st.completed || 0} note={`${st.no_show || 0} no-shows · ${st.cancelled || 0} cancelled`} />
                <Stat label="Customers" value={b.customers} note={`${b.services} services · ${b.staff} team`} />
                <Stat label="Messages" value={(b.messages.sent || 0) + (b.messages.delivered || 0)} note={`${b.messages.failed || 0} failed`} tone={b.messages.failed ? "amber" : undefined} />
            </div>
            <div className="adm-grid-2 adm-grid-wide-left">
                <div>
                    <Section title="Latest bookings">
                        {b.recent_bookings.length === 0 ? (
                            <p className="adm-muted">No bookings yet.</p>
                        ) : (
                            <div className="v-table-wrap">
                                <table className="v-table v-table-stack adm-table">
                                    <thead><tr><th>Customer</th><th>Service</th><th>For</th><th>Status</th><th>Made</th></tr></thead>
                                    <tbody>
                                        {b.recent_bookings.map((x) => (
                                            <tr key={x.id}>
                                                <td data-label="Customer">{x.customer}</td>
                                                <td data-label="Service">{x.service}<small>{x.channel.replace("_", " ")}</small></td>
                                                <td data-label="For">{exact(x.start)}</td>
                                                <td data-label="Status"><StatusBadge status={x.status} /></td>
                                                <td data-label="Made"><When iso={x.created_at} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Section>
                    <Section title="Activity" actions={<Link to={`/admin/activity?business=${b.id}`} className="v-link">Everything</Link>}>
                        <ActivityList rows={b.activity.slice(0, 12)} />
                    </Section>
                </div>
                <div>
                    <Section title="Details">
                        <Facts
                            rows={[
                                ["Owner", <Link to={`/admin/users/${b.owner.id}`}>{b.owner.name}</Link>],
                                ["Owner email", b.owner.email],
                                ["Business email", b.email],
                                ["WhatsApp", b.whatsapp],
                                ["Booking link", `/book/${b.slug}`],
                                ["Opening hours", b.hours_confirmed ? "Set" : <Pill tone="amber">Not set</Pill>],
                                ["Plan", <Pill tone={PLAN_STATE_TONE[b.plan.state]}>{PLAN_STATE_LABELS[b.plan.state] || b.plan.state}{b.plan.plan ? ` · ${b.plan.plan.name}` : ""}</Pill>],
                                ["Paid until", exact(b.plan.paid_until)],
                            ]}
                        />
                    </Section>
                    <Section title="Support tickets">
                        {b.tickets.length === 0 ? (
                            <p className="adm-muted">None.</p>
                        ) : (
                            <ul className="adm-list">
                                {b.tickets.map((t) => (
                                    <li key={t.id}>
                                        <Link to={`/admin/tickets/${t.id}`}>
                                            <Pill tone={TICKET_TONE[t.status]}>{TICKET_STATUS_LABELS_TEAM[t.status]}</Pill>
                                            <span><b>{t.subject}</b><small>{t.reference} · <When iso={t.updated_at} /></small></span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                    <Section title="Errors here">
                        {b.errors.length === 0 ? (
                            <p className="adm-muted">None recorded.</p>
                        ) : (
                            <ul className="adm-list">
                                {b.errors.map((e) => (
                                    <li key={e.id}>
                                        <Link to={`/admin/errors/${e.id}`}>
                                            <Pill tone={e.level === "error" ? "red" : "amber"}>×{e.count}</Pill>
                                            <span><b className="adm-mono-title">{e.title}</b><small><When iso={e.last_seen} /></small></span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                </div>
            </div>
            {pausing && (
                <Modal title={`Pause ${b.name}’s booking page?`} subtitle="Customers won’t be able to book until you turn it back on. The owner can still log in." onClose={() => setPausing(false)}>
                    <Field label="Why?" hint="Kept in the activity log for the team.">
                        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Reported as a fake business" maxLength={255} />
                    </Field>
                    <div className="v-form-actions">
                        <button className="v-btn v-btn-ghost" onClick={() => setPausing(false)}>Cancel</button>
                        <button className="v-btn v-btn-danger-solid" disabled={busy || !reason.trim()} onClick={pause}>{busy ? "Pausing..." : "Pause booking page"}</button>
                    </div>
                </Modal>
            )}
        </div>
    );
}
