import { useState, type FormEvent } from "react";
import { FormTips } from "../../components/FormTips";
import { TIPS } from "../../lib/formTips";
import { Link } from "react-router";
import { Copy, MessageCircle, Plus, RefreshCw } from "lucide-react";

import { createStaff, deleteStaff, resetStaffScheduleLink, updateStaff } from "../../lib/api/auth";
import { isPlanLimit } from "../../lib/api/billing";
import { fieldErrorsFrom, handleApiError } from "../../lib/api/handleErrors";
import type { Staff } from "../../types/staff";
import { Alert, EmptyState, Field, Modal, PageHeader, Section } from "../../components/ui";
import HoursEditor from "./HoursEditor";
import { useDashboard } from "./dashboard-context";
import { TeamArt } from "../../components/Illustrations";
import { confirmDialog, toast } from "../../lib/dialogs";

function TeamPage() {
    const { staff, services } = useDashboard();
    const [editing, setEditing] = useState<Staff | "new" | null>(null);
    const { reloadStaff } = useDashboard();

    return (
        <div className="dashboard-overview">
            <PageHeader
                title="Team"
                text="Who provides which services, and when they work. Each person gets WhatsApp alerts and a private link to their own bookings."
                actions={
                    <button className="v-btn" onClick={() => setEditing("new")}>
                        <Plus /> Add team member
                    </button>
                }
            />
            <Section title="Your team" badge={`${staff.length} ${staff.length === 1 ? "member" : "members"}`}>
                {staff.length === 0 ? (
                    <EmptyState
                        art={<TeamArt />}
                        title="No team members yet"
                        text="Customers can only book once at least one team member is added. Add yourself if you work alone."
                    />
                ) : (
                    <div className="staff-list">
                        {staff.map((member) => (
                            <button
                                type="button"
                                className="staff-card"
                                key={member.id}
                                onClick={() => setEditing(member)}
                                style={{ font: "inherit", textAlign: "left", cursor: "pointer", width: "100%" }}
                            >
                                <div className="staff-avatar">{member.staff_name.charAt(0).toUpperCase()}</div>
                                <div className="staff-details">
                                    <h3>{member.staff_name}</h3>
                                    <p>
                                        {member.staff_email}
                                        {member.staff_phone && member.whatsapp_alerts !== false ? " · WhatsApp alerts on" : ""}
                                        {" · "}
                                        {member.skills?.length
                                            ? services.filter((s) => member.skills.includes(s.id)).map((s) => s.service_name).join(", ")
                                            : "All services"}
                                    </p>
                                </div>
                                <span className={member.is_available ? "staff-status available" : "staff-status unavailable"}>
                                    {member.is_available ? "Available" : "Unavailable"}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </Section>
            {editing && (
                <StaffModal
                    member={editing === "new" ? null : editing}
                    onClose={() => setEditing(null)}
                    onSaved={async (close) => {
                        await reloadStaff();
                        if (close) setEditing(null);
                    }}
                />
            )}
        </div>
    );
}

function StaffModal({
    member,
    onClose,
    onSaved,
}: {
    member: Staff | null;
    onClose: () => void;
    onSaved: (close: boolean) => Promise<void>;
}) {
    const { business, services } = useDashboard();
    const [form, setForm] = useState({
        staff_name: member?.staff_name || "",
        staff_email: member?.staff_email || "",
        staff_phone: member?.staff_phone || "",
        id_number: member?.id_number || "",
        is_available: member?.is_available ?? true,
        whatsapp_alerts: member?.whatsapp_alerts ?? true,
        skills: member?.skills || [],
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [planLimit, setPlanLimit] = useState(false);
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    const toggleSkill = (id: number) =>
        setForm((f) => ({ ...f, skills: f.skills.includes(id) ? f.skills.filter((s) => s !== id) : [...f.skills, id] }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        setError("");
        setMessage("");
        try {
            if (member) {
                await updateStaff(member.id, form);
                setMessage("Saved.");
                await onSaved(false);
            } else {
                await createStaff(business.id, form);
                await onSaved(true);
            }
        } catch (err) {
            setErrors(fieldErrorsFrom(err));
            setError(handleApiError(err).message);
            setPlanLimit(isPlanLimit(err));
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!member) return;
        const ok = await confirmDialog({
            title: `Remove ${member.staff_name}?`,
            message: "They come off your team and booking page. Their past bookings stay.",
            confirmLabel: "Remove",
            cancelLabel: "Keep them",
            tone: "danger",
        });
        if (!ok) return;
        try {
            await deleteStaff(member.id);
            toast(`${member.staff_name} removed from the team.`);
            await onSaved(true);
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    return (
        <Modal title={member ? member.staff_name : "Add team member"} onClose={onClose} wide>
            <FormTips set={TIPS.teamMember} compact />
            <form onSubmit={submit}>
                <Alert>{error}</Alert>
                {planLimit && (
                    <p className="plan-limit-link">
                        <Link to="/billing">See plans and upgrade</Link>
                    </p>
                )}
                <Alert kind="success">{message}</Alert>
                <div className="v-form-grid">
                    <Field label="Full name" tip="staff_name" error={errors.staff_name}>
                        <input value={form.staff_name} onChange={(e) => setForm({ ...form, staff_name: e.target.value })} required />
                    </Field>
                    <Field label="Email" tip="staff_email" hint="New-booking alerts go here" error={errors.staff_email}>
                        <input type="email" value={form.staff_email} onChange={(e) => setForm({ ...form, staff_email: e.target.value })} required />
                    </Field>
                    <Field label="WhatsApp number" tip="staff_phone" hint="Booking alerts for them go here" error={errors.staff_phone}>
                        <input type="tel" placeholder="0712 345 678" value={form.staff_phone} onChange={(e) => setForm({ ...form, staff_phone: e.target.value })} />
                    </Field>
                    <Field label="ID number" error={errors.id_number}>
                        <input maxLength={8} value={form.id_number} onChange={(e) => setForm({ ...form, id_number: e.target.value })} required />
                    </Field>
                </div>
                <h3 className="v-subheading">Services they perform</h3>
                <p className="v-hint" style={{ marginTop: -6, marginBottom: 10 }}>Leave all unselected if they can do every service.</p>
                <div className="v-chips" data-tip="skills">
                    {services.map((s) => (
                        <button type="button" key={s.id} className={`v-chip ${form.skills.includes(s.id) ? "active" : ""}`} onClick={() => toggleSkill(s.id)}>
                            {s.service_name}
                        </button>
                    ))}
                </div>
                {errors.skills && <small className="field-error">{errors.skills}</small>}
                <label className="v-check" style={{ marginTop: 16 }}>
                    <input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} />
                    Available for bookings
                </label>
                <label className="v-check" style={{ marginTop: 10 }}>
                    <input type="checkbox" checked={form.whatsapp_alerts} onChange={(e) => setForm({ ...form, whatsapp_alerts: e.target.checked })} />
                    WhatsApp them when a booking is made for them, moved or cancelled
                </label>
                <div className="v-form-actions">
                    {member && (
                        <button type="button" className="v-btn v-btn-danger" style={{ marginRight: "auto" }} onClick={remove}>
                            Remove
                        </button>
                    )}
                    <button type="button" className="v-btn v-btn-ghost" onClick={onClose}>Close</button>
                    <button type="submit" className="v-btn" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
                </div>
            </form>
            {member && <ScheduleLink member={member} onChanged={() => onSaved(false)} />}
            {member && (
                <>
                    <h3 className="v-subheading">Working hours</h3>
                    <HoursEditor staffId={member.id} />
                </>
            )}
        </Modal>
    );
}

/** The staff member's private page with only their own bookings, and ways to hand it over. */
function ScheduleLink({ member, onChanged }: { member: Staff; onChanged: () => Promise<void> }) {
    const [link, setLink] = useState(member.schedule_link || "");
    const [note, setNote] = useState("");
    const [error, setError] = useState("");
    if (!link) return null;

    const phone = (member.staff_phone || "").replace(/\D/g, "");
    const text = `Hi ${member.staff_name.split(" ")[0]}, here is your private Velora link. It shows the bookings made for you: ${link}`;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(link);
            setNote("Link copied.");
        } catch {
            setNote("Copy the link above.");
        }
    };

    const reset = async () => {
        const ok = await confirmDialog({
            title: `Give ${member.staff_name} a new link?`,
            message: "The old link stops working straight away, so you will need to send them the new one.",
            confirmLabel: "Make new link",
        });
        if (!ok) return;
        try {
            const updated = await resetStaffScheduleLink(member.id);
            setLink(updated.schedule_link || "");
            setNote("New link ready. Send it to them again.");
            await onChanged();
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    return (
        <div className="team-link">
            <h3 className="v-subheading">Their bookings link</h3>
            <p className="v-hint">
                {member.staff_name.split(" ")[0]} opens this to see only the bookings made for them, today and coming up.
                No password needed, so share it only with them. You still see and manage every booking.
            </p>
            <Alert>{error}</Alert>
            <div className="team-link-row">
                <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Bookings link" />
                <button type="button" className="v-btn v-btn-ghost v-btn-small" onClick={copy}><Copy size={15} /> Copy</button>
                {phone && (
                    <a className="v-btn v-btn-small" href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
                        <MessageCircle size={15} /> Send on WhatsApp
                    </a>
                )}
                <button type="button" className="v-btn v-btn-ghost v-btn-small" onClick={reset}><RefreshCw size={15} /> New link</button>
            </div>
            {note && <small className="v-hint">{note}</small>}
        </div>
    );
}

export default TeamPage;
