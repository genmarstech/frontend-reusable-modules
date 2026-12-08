import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Lock, Phone } from "lucide-react";
import { Alert, EmptyState, Field, PageHeader, Section, Spinner } from "../../components/ui";
import { MessagesArt } from "../../components/Illustrations";
import {
    adminTicket,
    adminTickets,
    replyTicket,
    TICKET_STATUS_LABELS_TEAM,
    updateTicket,
    type TicketDetail,
} from "../../lib/api/ops";
import { handleApiError } from "../../lib/api/handleErrors";
import { toast } from "../../lib/dialogs";
import { Facts, MoreButton, Pill, SearchBox, When } from "./shared";
import { PLAN_STATE_LABELS, PLAN_STATE_TONE, PRIORITY_TONE, TICKET_TONE, exact, useFilters, useLoad, usePaged } from "./adminData";

const TABS = [
    ["open", "Open"],
    ["waiting", "Waiting on owner"],
    ["resolved", "Resolved"],
    ["closed", "Closed"],
    ["all", "All"],
] as const;

export function AdminTickets() {
    const [f, set] = useFilters(["status", "category", "priority", "q", "mine"] as const);
    const status = f.status || "open";
    const [categories, setCategories] = useState<[string, string][]>([]);
    const { rows, count, counts, next, more, busy, error } = usePaged(
        async (offset) => {
            const d = await adminTickets({ ...f, status, offset });
            setCategories(d.categories);
            return d;
        },
        [status, f.category, f.priority, f.q, f.mine]
    );
    const openCount = (counts.open || 0) + (counts.in_progress || 0) + (counts.waiting || 0);

    return (
        <div className="dashboard-overview">
            <PageHeader title="Support tickets" text="Owners open these from Support in their dashboard. Replies reach them by email and in Velora." />
            <div className="v-tabs adm-tabs" role="tablist">
                {TABS.map(([k, label]) => (
                    <button key={k} type="button" role="tab" aria-selected={status === k} className={status === k ? "active" : ""} onClick={() => set("status", k === "open" ? "" : k)}>
                        {label}
                        {k === "open" ? <span className="adm-tab-count">{openCount}</span> : k !== "all" && counts[k] ? <span className="adm-tab-count">{counts[k]}</span> : null}
                    </button>
                ))}
            </div>
            <div className="v-filters adm-filters">
                <SearchBox value={f.q} onChange={(v) => set("q", v)} placeholder="Search VEL-00012, subject, owner..." />
                <Field label="Problem">
                    <select value={f.category} onChange={(e) => set("category", e.target.value)}>
                        <option value="">Any</option>
                        {categories.map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>
                </Field>
                <Field label="Priority">
                    <select value={f.priority} onChange={(e) => set("priority", e.target.value)}>
                        <option value="">Any</option>
                        <option value="urgent">Urgent</option>
                        <option value="high">High</option>
                        <option value="normal">Normal</option>
                        <option value="low">Low</option>
                    </select>
                </Field>
                <label className="adm-toggle">
                    <input type="checkbox" checked={Boolean(f.mine)} onChange={(e) => set("mine", e.target.checked ? "1" : "")} /> Only mine
                </label>
            </div>
            <Alert>{error}</Alert>
            <Section title="Tickets" badge={rows ? `${count}` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState art={<MessagesArt />} title="No tickets here" text="When an owner asks for help, the ticket lands here and the team gets an email." />
                ) : (
                    <>
                        <div className="v-table-wrap">
                            <table className="v-table v-table-stack adm-table">
                                <thead>
                                    <tr><th>Ticket</th><th>Owner</th><th>Problem</th><th>Status</th><th>With</th><th>Updated</th></tr>
                                </thead>
                                <tbody>
                                    {rows.map((t) => (
                                        <tr key={t.id} className={t.unread ? "adm-unread" : ""}>
                                            <td data-label="Ticket">
                                                <Link to={`/admin/tickets/${t.id}`} className="adm-row-link">
                                                    {t.unread && <i className="adm-dot" aria-label="New from owner" />}
                                                    {t.subject}
                                                </Link>
                                                <small>{t.reference} · {t.messages ?? 0} messages</small>
                                            </td>
                                            <td data-label="Owner">
                                                {t.owner.name}
                                                <small>{t.business?.name || t.owner.email}</small>
                                            </td>
                                            <td data-label="Problem">
                                                {t.category_label}
                                                {t.priority !== "normal" && <small><Pill tone={PRIORITY_TONE[t.priority]}>{t.priority}</Pill></small>}
                                            </td>
                                            <td data-label="Status"><Pill tone={TICKET_TONE[t.status]}>{TICKET_STATUS_LABELS_TEAM[t.status]}</Pill></td>
                                            <td data-label="With">{t.assigned_to?.name || <span className="adm-muted">Nobody yet</span>}</td>
                                            <td data-label="Updated"><When iso={t.updated_at} /></td>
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

export function TicketThread({ ticket, team }: { ticket: TicketDetail; team: boolean }) {
    return (
        <ol className="adm-thread">
            {ticket.thread.map((m) => {
                const mine = team ? m.from_staff : !m.from_staff;
                return (
                    <li key={m.id} className={`adm-msg ${mine ? "is-mine" : ""} ${m.internal ? "is-internal" : ""}`}>
                        <div className="adm-msg-meta">
                            <b>{m.internal && <Lock size={12} aria-hidden="true" />} {m.author?.name || (m.from_staff ? "Velora team" : "Owner")}</b>
                            {m.internal && <span>Team note, the owner can’t see this</span>}
                            <time dateTime={m.created_at} title={exact(m.created_at)}>{exact(m.created_at)}</time>
                        </div>
                        <p>{m.body}</p>
                    </li>
                );
            })}
        </ol>
    );
}

export function AdminTicketDetail() {
    const id = Number(useParams().ticketId);
    const { data, setData, error } = useLoad(() => adminTicket(id), [id]);
    const [body, setBody] = useState("");
    const [internal, setInternal] = useState(false);
    const [after, setAfter] = useState("waiting");
    const [sending, setSending] = useState(false);

    if (error) return <Alert>{error}</Alert>;
    if (!data) return <Spinner />;
    const t = data;

    const patch = async (change: Parameters<typeof updateTicket>[1]) => {
        try {
            setData(await updateTicket(id, change));
            toast("Ticket updated.");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        }
    };

    const send = async () => {
        if (!body.trim()) return;
        setSending(true);
        try {
            setData(await replyTicket(id, body.trim(), internal, internal ? undefined : after));
            setBody("");
            toast(internal ? "Team note added." : "Reply sent. The owner gets an email.");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        } finally {
            setSending(false);
        }
    };

    const owner = t.owner_details;
    const phone = owner?.phone;

    return (
        <div className="dashboard-overview">
            <Link to="/admin/tickets" className="adm-back"><ArrowLeft size={15} aria-hidden="true" /> All tickets</Link>
            <PageHeader title={t.subject} text={`${t.reference} · ${t.category_label} · opened ${exact(t.created_at)}`} />
            <div className="adm-grid-2 adm-grid-wide-left">
                <div>
                    <Section title="Conversation">
                        <TicketThread ticket={t} team />
                        <div className={`adm-reply ${internal ? "is-internal" : ""}`}>
                            <div className="v-tabs adm-reply-tabs" role="tablist">
                                <button type="button" role="tab" aria-selected={!internal} className={!internal ? "active" : ""} onClick={() => setInternal(false)}>Reply to owner</button>
                                <button type="button" role="tab" aria-selected={internal} className={internal ? "active" : ""} onClick={() => setInternal(true)}><Lock size={13} aria-hidden="true" /> Team note</button>
                            </div>
                            <textarea
                                rows={5}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                placeholder={internal ? "Only the Velora team sees this." : `Write to ${t.owner.name.split(" ")[0]}...`}
                                aria-label={internal ? "Team note" : "Reply"}
                            />
                            <div className="adm-reply-actions">
                                {!internal && (
                                    <label>
                                        Then set it to{" "}
                                        <select value={after} onChange={(e) => setAfter(e.target.value)}>
                                            <option value="waiting">Waiting on owner</option>
                                            <option value="in_progress">In progress</option>
                                            <option value="resolved">Resolved</option>
                                        </select>
                                    </label>
                                )}
                                <button type="button" className="v-btn" disabled={sending || !body.trim()} onClick={send}>
                                    {sending ? "Sending..." : internal ? "Add note" : "Send reply"}
                                </button>
                            </div>
                        </div>
                    </Section>
                </div>
                <div>
                    <Section title="Ticket">
                        <div className="adm-ticket-controls">
                            <Field label="Status">
                                <select value={t.status} onChange={(e) => patch({ status: e.target.value })}>
                                    {Object.entries(TICKET_STATUS_LABELS_TEAM).map(([k, v]) => (
                                        <option key={k} value={k}>{v}</option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Priority">
                                <select value={t.priority} onChange={(e) => patch({ priority: e.target.value })}>
                                    <option value="low">Low</option>
                                    <option value="normal">Normal</option>
                                    <option value="high">High</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </Field>
                            <Field label="Handled by">
                                <select value={t.assigned_to?.id || ""} onChange={(e) => patch({ assigned_to: e.target.value ? Number(e.target.value) : null })}>
                                    <option value="">Nobody yet</option>
                                    {(t.staff || []).map((s) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Problem">
                                <select value={t.category} onChange={(e) => patch({ category: e.target.value })}>
                                    {t.categories.map(([k, v]) => (
                                        <option key={k} value={k}>{v}</option>
                                    ))}
                                </select>
                            </Field>
                        </div>
                    </Section>
                    <Section title="Owner">
                        <Facts
                            rows={[
                                ["Name", <Link to={`/admin/users/${t.owner.id}`}>{t.owner.name}</Link>],
                                ["Email", <a href={`mailto:${t.owner.email}`}>{t.owner.email}</a>],
                                ["Phone", phone ? <a href={`tel:${phone}`}><Phone size={12} aria-hidden="true" /> {phone}</a> : "—"],
                                ["Business", t.business ? <Link to={`/admin/businesses/${t.business.id}`}>{t.business.name}</Link> : "—"],
                                ["Plan", owner ? <Pill tone={PLAN_STATE_TONE[owner.plan_state]}>{PLAN_STATE_LABELS[owner.plan_state] || owner.plan_state}</Pill> : "—"],
                                ["Joined", owner ? exact(owner.date_joined) : "—"],
                            ]}
                        />
                    </Section>
                    {t.context && Object.keys(t.context).length > 0 && (
                        <Section title="Sent from">
                            <Facts rows={Object.entries(t.context).map(([k, v]) => [k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " "), <span className="adm-ua">{v}</span>])} />
                        </Section>
                    )}
                    <Section title="Errors this owner hit" text="Around the time of the ticket">
                        {(t.owner_errors || []).length === 0 ? (
                            <p className="adm-muted">None recorded.</p>
                        ) : (
                            <ul className="adm-list">
                                {t.owner_errors!.map((e) => (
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
        </div>
    );
}
