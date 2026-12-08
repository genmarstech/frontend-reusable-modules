import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft, MessageCircle, Phone, PlayCircle } from "lucide-react";
import { Alert, EmptyState, Field, Modal, PageHeader, Section, Spinner } from "../../components/ui";
import { MessagesArt } from "../../components/Illustrations";
import { answerTicket, myTicket, myTickets, openTicket, TICKET_STATUS_LABELS, type TicketDetail, type TicketRow } from "../../lib/api/ops";
import { fieldErrorsFrom, handleApiError } from "../../lib/api/handleErrors";
import { toast } from "../../lib/dialogs";
import { SUPPORT, supportWhatsAppHref } from "../../lib/support";
import { APP_VERSION } from "../../lib/version";
import { timeAgo } from "../../lib/format";
import type { DashboardContext } from "./dashboard-context";

/** What each kind of problem covers, shown under the choice so owners pick the right one. */
const CATEGORY_HINTS: Record<string, string> = {
    bookings: "Bookings missing, double bookings, the calendar, rescheduling",
    booking_page: "Your booking link, what customers see, customers can’t book",
    payments: "Paying for your plan, M-Pesa prompts, receipts",
    messages: "WhatsApp, email or Telegram messages and reminders",
    account: "Logging in, your password, your email or phone",
    team: "Team members, services, opening hours, time off",
    bug: "A page shows an error, a button does nothing, something looks wrong",
    feature: "Something you’d like Velora to do",
    other: "Anything else",
};

const STATUS_TONE: Record<string, string> = { open: "blue", in_progress: "amber", waiting: "green", resolved: "grey", closed: "grey" };

export function OwnerStatus({ status }: { status: string }) {
    // For owners, "waiting" means the team answered and is waiting for them.
    const label = status === "waiting" ? "Answered" : status === "open" ? "Sent to the team" : TICKET_STATUS_LABELS[status];
    return <span className={`adm-pill adm-pill-${STATUS_TONE[status] || "grey"}`}>{label}</span>;
}

function NewTicket({ categories, onClose, onDone }: { categories: [string, string][]; onClose: () => void; onDone: (t: TicketDetail) => void }) {
    // Also used outside the dashboard (owners still setting up), where there is no business yet.
    const business = useOutletContext<DashboardContext | undefined>()?.business;
    const [category, setCategory] = useState("");
    const [subject, setSubject] = useState("");
    const [body, setBody] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setErrors({});
        setError("");
        try {
            const t = await openTicket({
                category,
                subject: subject.trim(),
                body: body.trim(),
                business: business?.id,
                context: {
                    page: document.referrer && document.referrer.startsWith(window.location.origin) ? new URL(document.referrer).pathname : window.location.pathname,
                    business: business?.business_name || "none yet",
                    app_version: APP_VERSION,
                    browser: navigator.userAgent,
                    screen: `${window.innerWidth}x${window.innerHeight}`,
                },
            });
            onDone(t);
        } catch (err) {
            setErrors(fieldErrorsFrom(err));
            setError(handleApiError(err).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal title="Ask the Velora team" subtitle="We reply by email and here, usually the same working day." onClose={onClose} wide>
            <form onSubmit={submit} className="sup-form">
                <fieldset className="sup-categories">
                    <legend>What is it about?</legend>
                    {categories.map(([k, v]) => (
                        <label key={k} className={`sup-category ${category === k ? "is-active" : ""}`}>
                            <input type="radio" name="category" value={k} checked={category === k} onChange={() => setCategory(k)} />
                            <b>{v}</b>
                            <small>{CATEGORY_HINTS[k]}</small>
                        </label>
                    ))}
                    {errors.category && <small className="field-error">{errors.category}</small>}
                </fieldset>
                <Field label="In a few words" error={errors.subject} full>
                    <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} placeholder="e.g. Customers can’t pick Saturday" />
                </Field>
                <Field label="Tell us what happened" error={errors.body} hint="What you did, what you expected, and what happened instead. We can see your account, so no passwords please." full>
                    <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
                </Field>
                {error && !Object.keys(errors).length && <Alert>{error}</Alert>}
                <div className="v-form-actions">
                    <button type="button" className="v-btn v-btn-ghost" onClick={onClose}>Cancel</button>
                    <button type="submit" className="v-btn" disabled={busy || !category}>{busy ? "Sending..." : "Send to the team"}</button>
                </div>
            </form>
        </Modal>
    );
}

function TicketList() {
    const navigate = useNavigate();
    const [rows, setRows] = useState<TicketRow[] | null>(null);
    const [categories, setCategories] = useState<[string, string][]>([]);
    const [error, setError] = useState("");
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        myTickets()
            .then((d) => {
                setRows(d.results);
                setCategories(d.categories);
            })
            .catch((e) => setError(handleApiError(e).message));
    }, []);

    return (
        <div className="dashboard-overview">
            <PageHeader title="Support" text="Ask the Velora team anything. Every question gets a ticket, so nothing gets lost." />
            <div className="sup-ways">
                <button type="button" className="sup-way is-main" onClick={() => setCreating(true)}>
                    <MessageCircle size={20} aria-hidden="true" />
                    <span><b>Open a ticket</b><small>Best for anything we need to look into</small></span>
                </button>
                <a className="sup-way" href={supportWhatsAppHref()} target="_blank" rel="noreferrer">
                    <Phone size={20} aria-hidden="true" />
                    <span><b>WhatsApp {SUPPORT.phoneDisplay}</b><small>For something urgent, or <span className="sup-call">call us on the same number</span></small></span>
                </a>
                <Link className="sup-way" to="/help">
                    <PlayCircle size={20} aria-hidden="true" />
                    <span><b>Tutorials and guides</b><small>Quick answers on the Get help page</small></span>
                </Link>
            </div>
            <Alert>{error}</Alert>
            <Section title="Your tickets" badge={rows ? `${rows.length}` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState
                        art={<MessagesArt />}
                        title="No tickets yet"
                        text="If something isn’t working, or you have a question, open a ticket and the team will reply."
                        action={<button className="v-btn" onClick={() => setCreating(true)}>Open a ticket</button>}
                    />
                ) : (
                    <ul className="sup-list">
                        {rows.map((t) => (
                            <li key={t.id}>
                                <Link to={String(t.id)} className={t.unread ? "is-unread" : ""}>
                                    <span>
                                        <b>{t.unread && <i className="adm-dot" aria-label="New reply" />}{t.subject}</b>
                                        <small>{t.reference} · {t.category_label} · updated {timeAgo(t.updated_at)}</small>
                                    </span>
                                    <OwnerStatus status={t.status} />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </Section>
            {creating && (
                <NewTicket
                    categories={categories}
                    onClose={() => setCreating(false)}
                    onDone={(t) => {
                        setCreating(false);
                        toast(`Ticket ${t.reference} sent. We’ll reply by email and here.`);
                        window.dispatchEvent(new Event("velora:support-changed"));
                        navigate(String(t.id));
                    }}
                />
            )}
        </div>
    );
}

function TicketView({ id }: { id: number }) {
    const [t, setT] = useState<TicketDetail | null>(null);
    const [error, setError] = useState("");
    const [body, setBody] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        myTicket(id)
            .then((d) => {
                setT(d);
                window.dispatchEvent(new Event("velora:support-changed"));
            })
            .catch((e) => setError(handleApiError(e).message));
    }, [id]);

    const send = async (data: { body?: string; status?: "resolved" | "open" }) => {
        setBusy(true);
        try {
            setT(await answerTicket(id, data));
            setBody("");
            toast(data.status === "resolved" ? "Marked as solved. Thank you!" : data.status === "open" ? "Ticket opened again." : "Sent to the team.");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        } finally {
            setBusy(false);
        }
    };

    if (error) return <Alert>{error}</Alert>;
    if (!t) return <Spinner />;
    const closed = t.status === "resolved" || t.status === "closed";

    return (
        <div className="dashboard-overview">
            <Link to=".." relative="path" className="adm-back"><ArrowLeft size={15} aria-hidden="true" /> All tickets</Link>
            <PageHeader title={t.subject} text={`${t.reference} · ${t.category_label}`} actions={<OwnerStatus status={t.status} />} />
            <Section title="Conversation">
                <ol className="adm-thread">
                    {t.thread.map((m) => (
                        <li key={m.id} className={`adm-msg ${m.from_staff ? "is-team" : "is-mine"}`}>
                            <div className="adm-msg-meta">
                                <b>{m.from_staff ? m.author?.name || "Velora team" : "You"}</b>
                                <time dateTime={m.created_at}>{new Date(m.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</time>
                            </div>
                            <p>{m.body}</p>
                        </li>
                    ))}
                </ol>
                {t.status === "open" && t.thread.every((m) => !m.from_staff) && (
                    <p className="sup-wait">The team has your ticket and will reply by email and here.</p>
                )}
                {closed ? (
                    <div className="sup-closed">
                        <p>This ticket is {t.status === "resolved" ? "solved" : "closed"}. Still having trouble?</p>
                        <button className="v-btn v-btn-ghost v-btn-small" disabled={busy} onClick={() => send({ status: "open" })}>Open it again</button>
                    </div>
                ) : (
                    <div className="adm-reply">
                        <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a reply..." aria-label="Reply" />
                        <div className="adm-reply-actions">
                            <button type="button" className="v-link" disabled={busy} onClick={() => send({ status: "resolved" })}>It’s solved, close the ticket</button>
                            <button type="button" className="v-btn" disabled={busy || !body.trim()} onClick={() => send({ body: body.trim() })}>{busy ? "Sending..." : "Send"}</button>
                        </div>
                    </div>
                )}
            </Section>
        </div>
    );
}

function SupportPage() {
    const { ticketId } = useParams<{ ticketId?: string }>();
    return ticketId ? <TicketView id={Number(ticketId)} /> : <TicketList />;
}

export default SupportPage;
