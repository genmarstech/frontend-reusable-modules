import { useState } from "react";
import { Link } from "react-router";
import { Alert, EmptyState, Field, Modal, PageHeader, Section, Spinner } from "../../components/ui";
import { MessagesArt, MpesaArt, ShareTipArt } from "../../components/Illustrations";
import {
    adminInvites,
    adminMessages,
    adminPayments,
    createInvite,
    retryMessage,
    setInviteRevoked,
    type InviteRow,
    type MessageRow,
} from "../../lib/api/ops";
import { handleApiError } from "../../lib/api/handleErrors";
import { copyText, toast } from "../../lib/dialogs";
import { CHANNEL_LABELS } from "../../lib/format";
import { MoreButton, Pill, SearchBox, When } from "./shared";
import { PAYMENT_TONE, exact, kes, useFilters, useLoad, usePaged, type Tone } from "./adminData";

// ------------------------------------------------------------------
// M-Pesa payments
// ------------------------------------------------------------------

const PAY_TABS = [
    ["", "All"],
    ["paid", "Paid"],
    ["pending", "Waiting"],
    ["failed", "Failed or cancelled"],
] as const;

export function AdminPayments() {
    const [f, set] = useFilters(["status", "q"] as const);
    const { rows, count, counts, next, more, busy, error } = usePaged((offset) => adminPayments({ ...f, offset }), [f.status, f.q]);
    const failed = (counts.failed || 0) + (counts.cancelled || 0) + (counts.expired || 0);
    return (
        <div className="dashboard-overview">
            <PageHeader title="Payments" text="Every M-Pesa plan payment, with Safaricom’s answer. “Paid, plan not updated” means the money came but the plan did not move." />
            <div className="v-tabs adm-tabs" role="tablist">
                {PAY_TABS.map(([k, label]) => (
                    <button key={k} type="button" role="tab" aria-selected={f.status === k} className={f.status === k ? "active" : ""} onClick={() => set("status", k)}>
                        {label}
                        <span className="adm-tab-count">
                            {k === "" ? Object.values(counts).reduce((a, b) => a + b, 0) : k === "failed" ? failed : counts[k] || 0}
                        </span>
                    </button>
                ))}
            </div>
            <div className="v-filters adm-filters">
                <SearchBox value={f.q} onChange={(v) => set("q", v)} placeholder="Search phone, receipt, owner email..." />
            </div>
            <Alert>{error}</Alert>
            <Section title="M-Pesa payments" badge={rows ? `${count}` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState art={<MpesaArt />} title="No payments here" text="Payments show up the moment an owner presses Pay." />
                ) : (
                    <>
                        <div className="v-table-wrap">
                            <table className="v-table v-table-stack adm-table">
                                <thead>
                                    <tr><th>Owner</th><th>Plan</th><th className="v-num">Amount</th><th>Status</th><th>M-Pesa said</th><th>When</th></tr>
                                </thead>
                                <tbody>
                                    {rows.map((p) => (
                                        <tr key={p.id}>
                                            <td data-label="Owner">
                                                {p.owner ? <Link to={`/admin/users/${p.owner.id}`}>{p.owner.name}</Link> : "Deleted account"}
                                                <small>{p.phone}</small>
                                            </td>
                                            <td data-label="Plan" style={{ textTransform: "capitalize" }}>
                                                {p.plan}
                                                {p.first_month_offer && <small>First-month offer</small>}
                                            </td>
                                            <td data-label="Amount" className="v-num">{kes(p.amount)}</td>
                                            <td data-label="Status">
                                                <Pill tone={PAYMENT_TONE[p.status] || "grey"}>{p.status_label}</Pill>
                                                {p.status === "paid" && !p.applied && <small><Pill tone="red">Plan not updated</Pill></small>}
                                            </td>
                                            <td data-label="M-Pesa said">
                                                {p.receipt ? <b>{p.receipt}</b> : null}
                                                <small>{p.result || "—"}{p.result_code !== null ? ` (code ${p.result_code})` : ""}</small>
                                            </td>
                                            <td data-label="When"><When iso={p.created_at} /></td>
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

// ------------------------------------------------------------------
// Messages (notifications to customers, owners and staff)
// ------------------------------------------------------------------

const MSG_TONE: Record<string, Tone> = { sent: "green", delivered: "green", queued: "amber", failed: "red", skipped: "grey", cancelled: "grey" };

export function AdminMessages() {
    const [f, set] = useFilters(["status", "channel", "q"] as const);
    const { rows, setRows, count, counts, next, more, busy, error } = usePaged((offset) => adminMessages({ ...f, offset }), [f.status, f.channel, f.q]);
    const [open, setOpen] = useState<MessageRow | null>(null);

    const retry = async (m: MessageRow) => {
        try {
            const r = await retryMessage(m.id);
            setRows((list) => (list || []).map((x) => (x.id === m.id ? { ...x, status: r.status, error: r.error } : x)));
            toast(r.status === "sent" ? "Sent." : `Still ${r.status}: ${r.error || "see the error"}`, r.status === "sent" ? "success" : "error");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        }
    };

    return (
        <div className="dashboard-overview">
            <PageHeader title="Messages" text="Every WhatsApp, email, Telegram and SMS Velora sent for every business, with delivery status and errors." />
            <div className="v-filters adm-filters">
                <SearchBox value={f.q} onChange={(v) => set("q", v)} placeholder="Search number, email, business, error..." />
                <Field label="Status">
                    <select value={f.status} onChange={(e) => set("status", e.target.value)}>
                        <option value="">All</option>
                        <option value="failed">Failed{counts.failed ? ` (${counts.failed} in 30 days)` : ""}</option>
                        <option value="queued">Waiting to send</option>
                        <option value="sent">Sent</option>
                        <option value="delivered">Delivered</option>
                        <option value="skipped">Skipped</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </Field>
                <Field label="Channel">
                    <select value={f.channel} onChange={(e) => set("channel", e.target.value)}>
                        <option value="">All</option>
                        {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>
                </Field>
            </div>
            <Alert>{error}</Alert>
            <Section title="Message log" badge={rows ? `${count}` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState art={<MessagesArt />} title="No messages here" text="Try another filter." />
                ) : (
                    <>
                        <div className="v-table-wrap">
                            <table className="v-table v-table-stack adm-table">
                                <thead>
                                    <tr><th>Message</th><th>Business</th><th>To</th><th>Status</th><th>When</th><th /></tr>
                                </thead>
                                <tbody>
                                    {rows.map((m) => (
                                        <tr key={m.id} className="v-clickable" onClick={() => setOpen(m)}>
                                            <td data-label="Message">
                                                {m.event_label}
                                                <small>{CHANNEL_LABELS[m.channel] || m.channel} · {m.recipient_type}</small>
                                            </td>
                                            <td data-label="Business">{m.business ? <Link to={`/admin/businesses/${m.business.id}`} onClick={(e) => e.stopPropagation()}>{m.business.name}</Link> : "—"}</td>
                                            <td data-label="To">{m.recipient_name || "—"}<small>{m.to}</small></td>
                                            <td data-label="Status">
                                                <Pill tone={MSG_TONE[m.status] || "grey"}>{m.status}</Pill>
                                                {m.error && <small className="adm-clip adm-error-text">{m.error}</small>}
                                            </td>
                                            <td data-label="When"><When iso={m.sent_at || m.created_at} />{m.attempts > 1 && <small>{m.attempts} tries</small>}</td>
                                            <td data-label="" className="v-num">
                                                {(m.status === "failed" || m.status === "queued") && (
                                                    <button className="v-link" onClick={(e) => { e.stopPropagation(); retry(m); }}>Send again</button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <MoreButton next={next} busy={busy} onMore={more} shown={rows.length} total={count} />
                    </>
                )}
            </Section>
            {open && (
                <Modal title={open.subject || open.event_label} subtitle={`${CHANNEL_LABELS[open.channel] || open.channel} to ${open.to} · ${exact(open.created_at)}`} onClose={() => setOpen(null)}>
                    <pre className="adm-pre adm-pre-soft">{open.body}</pre>
                    {open.error && <Alert>{open.error}</Alert>}
                    <p className="adm-muted">Provider: {open.provider || "—"} · {open.attempts} {open.attempts === 1 ? "try" : "tries"}</p>
                </Modal>
            )}
        </div>
    );
}

// ------------------------------------------------------------------
// Early access links (same links as `manage.py early_access link`)
// ------------------------------------------------------------------

const PROBLEM_LABEL: Record<string, [string, Tone]> = {
    "": ["Working", "green"],
    revoked: ["Switched off", "grey"],
    expired: ["Expired", "grey"],
    used_up: ["Used up", "amber"],
};

export function AdminEarlyAccess() {
    const { data, setData, error } = useLoad(adminInvites, []);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ label: "", valid_days: "14", max_uses: "", access_days: "" });
    const [busy, setBusy] = useState(false);
    const link = (i: InviteRow) => `${window.location.origin}/early-access/${i.code}`;

    const create = async () => {
        setBusy(true);
        try {
            const row = await createInvite({
                label: form.label.trim(),
                valid_days: Number(form.valid_days) || 14,
                max_uses: form.max_uses ? Number(form.max_uses) : null,
                access_days: form.access_days ? Number(form.access_days) : null,
            });
            setData((d) => ({ results: [row, ...(d?.results || [])] }));
            setCreating(false);
            setForm({ label: "", valid_days: "14", max_uses: "", access_days: "" });
            await copyText(link(row), "Your new early access link");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        } finally {
            setBusy(false);
        }
    };

    const toggle = async (i: InviteRow) => {
        try {
            const row = await setInviteRevoked(i.id, !i.revoked);
            setData((d) => ({ results: (d?.results || []).map((x) => (x.id === i.id ? row : x)) }));
            toast(row.revoked ? "Link switched off." : "Link switched back on.");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        }
    };

    return (
        <div className="dashboard-overview">
            <PageHeader
                title="Early access links"
                text="Sign-up links for friends, family and testers: every feature, nothing to pay. To give one person access directly, open their account."
                actions={<button className="v-btn v-btn-small" onClick={() => setCreating(true)}>New link</button>}
            />
            <Alert>{error}</Alert>
            <Section title="Links" badge={data ? `${data.results.length}` : undefined}>
                {!data ? (
                    <Spinner />
                ) : data.results.length === 0 ? (
                    <EmptyState art={<ShareTipArt />} title="No links yet" text="Make one and share it on WhatsApp." />
                ) : (
                    <div className="v-table-wrap">
                        <table className="v-table v-table-stack adm-table">
                            <thead>
                                <tr><th>For</th><th>Used</th><th>Link works until</th><th>Access lasts</th><th>State</th><th /></tr>
                            </thead>
                            <tbody>
                                {data.results.map((i) => {
                                    const [label, tone] = PROBLEM_LABEL[i.problem] || [i.problem, "grey"];
                                    return (
                                        <tr key={i.id}>
                                            <td data-label="For">{i.label}<small>{i.code} · by {i.created_by?.name || "—"}</small></td>
                                            <td data-label="Used">{i.uses}{i.max_uses ? ` of ${i.max_uses}` : ""}</td>
                                            <td data-label="Until">{exact(i.expires_at)}</td>
                                            <td data-label="Access">{i.access_days ? `${i.access_days} days` : "No end date"}</td>
                                            <td data-label="State"><Pill tone={tone}>{label}</Pill></td>
                                            <td data-label="" className="v-num adm-nowrap">
                                                {!i.problem && <button className="v-link" onClick={() => copyText(link(i), "Early access link")}>Copy</button>}{" "}
                                                {(i.problem === "" || i.problem === "revoked") && (
                                                    <button className="v-link" onClick={() => toggle(i)}>{i.revoked ? "Switch on" : "Switch off"}</button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>
            {creating && (
                <Modal title="New early access link" subtitle="Anyone with the link can join without paying, until it expires or is used up." onClose={() => setCreating(false)}>
                    <div className="v-form-grid">
                        <Field label="Who it’s for" full>
                            <input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Friends & family, December" maxLength={120} />
                        </Field>
                        <Field label="Link works for (days)">
                            <input type="number" min={1} max={365} value={form.valid_days} onChange={(e) => setForm({ ...form, valid_days: e.target.value })} />
                        </Field>
                        <Field label="How many people" hint="Empty = no limit">
                            <input type="number" min={1} value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} />
                        </Field>
                        <Field label="Free access lasts (days)" hint="Empty = no end date" full>
                            <input type="number" min={1} value={form.access_days} onChange={(e) => setForm({ ...form, access_days: e.target.value })} />
                        </Field>
                    </div>
                    <div className="v-form-actions">
                        <button className="v-btn v-btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
                        <button className="v-btn" disabled={busy || !form.label.trim()} onClick={create}>{busy ? "Making..." : "Make link"}</button>
                    </div>
                </Modal>
            )}
        </div>
    );
}
