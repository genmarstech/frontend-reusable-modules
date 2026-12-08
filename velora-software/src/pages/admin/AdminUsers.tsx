import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Alert, EmptyState, Field, Modal, PageHeader, Section, Spinner } from "../../components/ui";
import { ClientsArt } from "../../components/Illustrations";
import { useAuth } from "../../context/auth-context";
import { adminUser, adminUsers, userAction, TICKET_STATUS_LABELS_TEAM, type UserDetail } from "../../lib/api/ops";
import { handleApiError } from "../../lib/api/handleErrors";
import { confirmDialog, toast } from "../../lib/dialogs";
import { ActivityList } from "./AdminActivity";
import { Facts, MoreButton, Pill, SearchBox, When } from "./shared";
import { PAYMENT_TONE, PLAN_STATE_LABELS, PLAN_STATE_TONE, TICKET_TONE, exact, kes, useFilters, useLoad, usePaged } from "./adminData";

const FILTERS = [
    ["", "Everyone"],
    ["owners", "Owners"],
    ["stuck", "Stuck in set up"],
    ["no_business", "No business"],
    ["early_access", "Early access"],
    ["grace", "Grace days"],
    ["inactive", "Deactivated"],
    ["staff", "Velora team"],
] as const;

export function AdminUsers() {
    const [f, set] = useFilters(["q", "filter"] as const);
    const { rows, count, next, more, busy, error } = usePaged((offset) => adminUsers({ ...f, offset }), [f.q, f.filter]);
    return (
        <div className="dashboard-overview">
            <PageHeader title="Owners & team" text="Every account: business owners and Velora team members. Open one to manage it." />
            <div className="v-filters adm-filters">
                <SearchBox value={f.q} onChange={(v) => set("q", v)} placeholder="Search name, email, phone..." />
                <div className="v-chips">
                    {FILTERS.map(([k, label]) => (
                        <button key={k} type="button" className={`v-chip ${f.filter === k ? "active" : ""}`} onClick={() => set("filter", k)}>
                            {label}
                        </button>
                    ))}
                </div>
            </div>
            <Alert>{error}</Alert>
            <Section title="Accounts" badge={rows ? `${count}` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState art={<ClientsArt />} title="Nobody matches" text="Try another search or filter." />
                ) : (
                    <>
                        <div className="v-table-wrap">
                            <table className="v-table v-table-stack adm-table">
                                <thead>
                                    <tr><th>Account</th><th>Phone</th><th className="v-num">Businesses</th><th>Plan</th><th>Last log in</th><th>Joined</th></tr>
                                </thead>
                                <tbody>
                                    {rows.map((u) => (
                                        <tr key={u.id} className={!u.is_active ? "adm-row-off" : ""}>
                                            <td data-label="Account">
                                                <Link to={`/admin/users/${u.id}`} className="adm-row-link">{u.name || u.email}</Link>
                                                <small>
                                                    {u.email} {u.is_staff && <Pill tone="ink">Velora team</Pill>} {!u.is_active && <Pill tone="red">Deactivated</Pill>}
                                                    {u.onboarding_step && <Pill tone="amber">Set up step {u.onboarding_step}</Pill>}
                                                </small>
                                            </td>
                                            <td data-label="Phone">{u.phone || "—"}</td>
                                            <td data-label="Businesses" className="v-num">{u.businesses}</td>
                                            <td data-label="Plan"><Pill tone={PLAN_STATE_TONE[u.plan_state]}>{PLAN_STATE_LABELS[u.plan_state] || u.plan_state}</Pill></td>
                                            <td data-label="Last log in"><When iso={u.last_login} empty="Never" /></td>
                                            <td data-label="Joined"><When iso={u.date_joined} /></td>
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

type Dialog = null | "deactivate" | "early";

export function AdminUserDetail() {
    const id = Number(useParams().userId);
    const { user: me } = useAuth();
    const { data, setData, error } = useLoad(() => adminUser(id), [id]);
    const [dialog, setDialog] = useState<Dialog>(null);
    const [reason, setReason] = useState("");
    const [until, setUntil] = useState("");
    const [busy, setBusy] = useState(false);

    if (error) return <Alert>{error}</Alert>;
    if (!data) return <Spinner />;
    const u: UserDetail = data;
    const self = me?.id === u.id;

    const act = async (action: string, extra: Record<string, string> = {}, done = "Done.") => {
        setBusy(true);
        try {
            setData(await userAction(u.id, action, extra));
            toast(done);
            setDialog(null);
            setReason("");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        } finally {
            setBusy(false);
        }
    };

    const ask = async (title: string, message: string, action: string, done: string, danger = false) => {
        if (await confirmDialog({ title, message, confirmLabel: "Yes, go ahead", tone: danger ? "danger" : "default" })) act(action, {}, done);
    };

    return (
        <div className="dashboard-overview">
            <Link to="/admin/users" className="adm-back"><ArrowLeft size={15} aria-hidden="true" /> All accounts</Link>
            <PageHeader
                title={u.name || u.email}
                text={`${u.email} · joined ${exact(u.date_joined)}`}
                actions={
                    <div className="adm-actions">
                        {u.early_access ? (
                            <button className="v-btn v-btn-ghost v-btn-small" onClick={() => ask("End early access?", "They go back to their paid plan, or to the plan page if they have none.", "end_early_access", "Early access ended.")}>End early access</button>
                        ) : (
                            <button className="v-btn v-btn-ghost v-btn-small" onClick={() => setDialog("early")}>Give early access</button>
                        )}
                        {!self && (u.is_active ? (
                            <button className="v-btn v-btn-danger v-btn-small" onClick={() => setDialog("deactivate")}>Deactivate</button>
                        ) : (
                            <button className="v-btn v-btn-small" onClick={() => ask("Reactivate this account?", "They can log in again straight away.", "activate", "Account reactivated.")}>Reactivate</button>
                        ))}
                    </div>
                }
            />
            {!u.is_active && <Alert>This account is deactivated. They can’t log in and their sessions were ended.</Alert>}
            <div className="adm-grid-2 adm-grid-wide-left">
                <div>
                    <Section title="Businesses">
                        {u.business_list.length === 0 ? (
                            <p className="adm-muted">{u.onboarding_step ? `Still setting up (step ${u.onboarding_step} of 4).` : "No business yet."}</p>
                        ) : (
                            <ul className="adm-list">
                                {u.business_list.map((b) => (
                                    <li key={b.id}>
                                        <Link to={`/admin/businesses/${b.id}`}>
                                            {b.suspended_at ? <Pill tone="red">Paused</Pill> : <Pill tone="green">Live</Pill>}
                                            <span><b>{b.name}</b><small>/book/{b.slug} · joined <When iso={b.created_at} /></small></span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                    <Section title="Activity" actions={<Link to={`/admin/activity?user=${u.id}`} className="v-link">Everything</Link>}>
                        <ActivityList rows={u.activity} />
                    </Section>
                </div>
                <div>
                    <Section title="Account">
                        <Facts
                            rows={[
                                ["Phone", u.phone || "—"],
                                ["Plan", <Pill tone={PLAN_STATE_TONE[u.plan_state]}>{PLAN_STATE_LABELS[u.plan_state] || u.plan_state}{u.plan_summary.plan ? ` · ${u.plan_summary.plan.name}` : ""}</Pill>],
                                ["Paid until", exact(u.plan_summary.paid_until)],
                                ["Early access", u.early_access ? (u.early_access_until ? `Until ${exact(u.early_access_until)}` : "No end date") : "No"],
                                ["Last log in", exact(u.last_login)],
                                ["Role", u.is_superuser ? "Velora team (superuser)" : u.is_staff ? "Velora team" : "Business owner"],
                            ]}
                        />
                        <div className="adm-actions adm-actions-left">
                            <button className="v-link" onClick={() => ask("Log them out everywhere?", "Every browser where they’re logged in is signed out.", "end_sessions", "Logged out everywhere.")}>Log out everywhere</button>
                            {me && !self && (u.is_staff ? (
                                <button className="v-link" onClick={() => ask("Remove from the Velora team?", "They lose the admin console. Only superusers can do this.", "remove_staff", "Removed from the team.", true)}>Remove from team</button>
                            ) : (
                                <button className="v-link" onClick={() => ask("Add to the Velora team?", "They get the admin console and see everything. Only superusers can do this.", "make_staff", "Added to the team.", true)}>Make Velora team</button>
                            ))}
                        </div>
                    </Section>
                    <Section title="M-Pesa payments">
                        {u.payments.length === 0 ? (
                            <p className="adm-muted">None.</p>
                        ) : (
                            <ul className="adm-list">
                                {u.payments.map((p) => (
                                    <li key={p.id}>
                                        <span className="adm-list-row">
                                            <Pill tone={PAYMENT_TONE[p.status]}>{p.status}</Pill>
                                            <span><b>{kes(p.amount)} · {p.plan}</b><small>{p.receipt || p.result || p.phone} · <When iso={p.created_at} /></small></span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                    <Section title="Support tickets">
                        {u.tickets.length === 0 ? (
                            <p className="adm-muted">None.</p>
                        ) : (
                            <ul className="adm-list">
                                {u.tickets.map((t) => (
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
                    <Section title="Errors they hit">
                        {u.errors.length === 0 ? (
                            <p className="adm-muted">None recorded.</p>
                        ) : (
                            <ul className="adm-list">
                                {u.errors.map((e) => (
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

            {dialog === "deactivate" && (
                <Modal title={`Deactivate ${u.name || u.email}?`} subtitle="They’re logged out everywhere and can’t log in. Their booking pages keep working unless you pause them." onClose={() => setDialog(null)}>
                    <Field label="Why?" hint="Kept in the activity log for the team.">
                        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Asked us to close the account" maxLength={255} />
                    </Field>
                    <div className="v-form-actions">
                        <button className="v-btn v-btn-ghost" onClick={() => setDialog(null)}>Cancel</button>
                        <button className="v-btn v-btn-danger-solid" disabled={busy || !reason.trim()} onClick={() => act("deactivate", { reason }, "Account deactivated.")}>Deactivate</button>
                    </div>
                </Modal>
            )}
            {dialog === "early" && (
                <Modal title="Give early access" subtitle="Every feature, nothing to pay. The dashboard shows an “Early access” label." onClose={() => setDialog(null)}>
                    <Field label="Until" hint="Leave empty for no end date.">
                        <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
                    </Field>
                    <div className="v-form-actions">
                        <button className="v-btn v-btn-ghost" onClick={() => setDialog(null)}>Cancel</button>
                        <button className="v-btn" disabled={busy} onClick={() => act("grant_early_access", until ? { until } : {}, "Early access given.")}>Give early access</button>
                    </div>
                </Modal>
            )}
        </div>
    );
}
