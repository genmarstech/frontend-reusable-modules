import { useEffect, useState, type FormEvent } from "react";
import { FormTips } from "../../components/FormTips";
import { TIPS } from "../../lib/formTips";
import { Plus } from "lucide-react";

import { createService, deleteService, updateService } from "../../lib/api/auth";
import { getResources } from "../../lib/api/bookings";
import { fieldErrorsFrom, handleApiError } from "../../lib/api/handleErrors";
import { formatMoney } from "../../lib/format";
import type { Resource } from "../../types/bookings";
import type { Service } from "../../types/services";
import { confirmDialog, toast } from "../../lib/dialogs";
import { Alert, EmptyState, Field, Modal, PageHeader, Section } from "../../components/ui";
import { useDashboard } from "./dashboard-context";
import { ServicesArt } from "../../components/Illustrations";
import { StarterServices } from "../../components/StarterServices";
import { businessTypeFor, clientWord, type StarterService } from "../../lib/businessTypes";

function ServicesPage() {
    const { business, services, reloadServices, policy } = useDashboard();
    const [editing, setEditing] = useState<Service | "new" | null>(null);
    const [resources, setResources] = useState<Resource[]>([]);
    const [error, setError] = useState("");

    useEffect(() => {
        getResources(business.id).then(setResources).catch(() => setResources([]));
    }, [business.id]);

    const toggle = async (service: Service) => {
        try {
            await updateService(service.id, { is_available: !service.is_available });
            await reloadServices();
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    // Suggested services for their trade that they don't have yet (none for "Other").
    const type = businessTypeFor(business);
    const have = new Set(services.map((s) => s.service_name.trim().toLowerCase()));
    const suggestionsLeft = type.id === "other" ? 0 : type.services.filter((s) => !have.has(s.name.toLowerCase())).length;
    const addStarter = async (starter: StarterService) => {
        try {
            await createService({
                business: business.id,
                service_name: starter.name,
                service_description: starter.description,
                price: String(starter.price),
                duration_minutes: starter.minutes,
                is_available: true,
            });
            await reloadServices();
            toast(`${starter.name} added. Edit it any time to change the price or time.`);
        } catch (err) {
            setError(handleApiError(err).message);
            throw err;
        }
    };

    return (
        <div className="dashboard-overview">
            <PageHeader
                title="Services"
                text={`What ${clientWord(business)} can book, how long it takes and what it costs.`}
                actions={
                    <button className="v-btn" onClick={() => setEditing("new")}>
                        <Plus /> Add service
                    </button>
                }
            />
            <Alert>{error}</Alert>
            <Section title="Service menu" badge={`${services.length} ${services.length === 1 ? "service" : "services"}`}>
                {services.length === 0 ? (
                    <EmptyState art={<ServicesArt />} title="No services yet" text="Add your first service to open bookings." />
                ) : (
                    <div className="v-table-wrap">
                        <table className="v-table v-table-stack">
                            <thead>
                                <tr>
                                    <th>Service</th>
                                    <th className="v-num">Duration</th>
                                    <th className="v-num">Buffers</th>
                                    <th className="v-num">Price</th>
                                    <th className="v-num">Deposit</th>
                                    <th>Bookable</th>
                                    <th />
                                </tr>
                            </thead>
                            <tbody>
                                {services.map((s) => (
                                    <tr key={s.id}>
                                        <td data-label="Service">
                                            <strong>{s.service_name}</strong>
                                            {s.service_description && <small>{s.service_description}</small>}
                                        </td>
                                        <td data-label="Duration" className="v-num">{s.duration_minutes} min</td>
                                        <td data-label="Buffers" className="v-num">
                                            {s.buffer_before_minutes || s.buffer_after_minutes
                                                ? `${s.buffer_before_minutes} / ${s.buffer_after_minutes} min`
                                                : "—"}
                                        </td>
                                        <td data-label="Price" className="v-num">{formatMoney(s.price)}</td>
                                        <td data-label="Deposit" className="v-num">
                                            {!policy.deposit_required
                                                ? "—"
                                                : s.deposit_amount !== null
                                                  ? formatMoney(s.deposit_amount)
                                                  : `${Number(policy.deposit_percentage)}%`}
                                        </td>
                                        <td data-label="Bookable">
                                            <label className="v-check">
                                                <input type="checkbox" checked={s.is_available} onChange={() => toggle(s)} />
                                                {s.is_available ? "Yes" : "Hidden"}
                                            </label>
                                        </td>
                                        <td data-label="" className="v-num">
                                            <button className="v-link" onClick={() => setEditing(s)}>Edit</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>
            {suggestionsLeft > 0 && (
                <StarterServices
                    type={type}
                    label={business.business_type_label || type.label}
                    existing={services.map((s) => s.service_name)}
                    onAdd={addStarter}
                />
            )}
            {editing && (
                <ServiceModal
                    service={editing === "new" ? null : editing}
                    resources={resources}
                    onClose={() => setEditing(null)}
                    onSaved={async () => {
                        setEditing(null);
                        await reloadServices();
                    }}
                />
            )}
        </div>
    );
}

function ServiceModal({
    service,
    resources,
    onClose,
    onSaved,
}: {
    service: Service | null;
    resources: Resource[];
    onClose: () => void;
    onSaved: () => void;
}) {
    const { business } = useDashboard();
    const [form, setForm] = useState({
        service_name: service?.service_name || "",
        service_description: service?.service_description || "",
        price: service?.price || "",
        duration_minutes: String(service?.duration_minutes || 60),
        buffer_before_minutes: String(service?.buffer_before_minutes || 0),
        buffer_after_minutes: String(service?.buffer_after_minutes || 0),
        deposit_amount: service?.deposit_amount || "",
        resource: service?.resource ? String(service.resource) : "",
        is_available: service?.is_available ?? true,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const set = (key: string, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        setError("");
        const payload = {
            business: business.id,
            service_name: form.service_name.trim(),
            service_description: form.service_description.trim(),
            price: String(form.price),
            duration_minutes: Number(form.duration_minutes),
            buffer_before_minutes: Number(form.buffer_before_minutes) || 0,
            buffer_after_minutes: Number(form.buffer_after_minutes) || 0,
            deposit_amount: form.deposit_amount === "" ? null : String(form.deposit_amount),
            resource: form.resource ? Number(form.resource) : null,
            is_available: form.is_available,
        };
        try {
            if (service) await updateService(service.id, payload);
            else await createService(payload);
            onSaved();
        } catch (err) {
            setErrors(fieldErrorsFrom(err));
            setError(handleApiError(err).message);
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!service) return;
        const ok = await confirmDialog({
            title: `Delete ${service.service_name}?`,
            message: "Services that already have bookings cannot be deleted. Untick \"Customers can book this service\" to hide it instead.",
            confirmLabel: "Delete service",
            cancelLabel: "Keep it",
            tone: "danger",
        });
        if (!ok) return;
        try {
            await deleteService(service.id);
            toast(`${service.service_name} deleted.`);
            onSaved();
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    return (
        <Modal title={service ? "Edit service" : "Add service"} onClose={onClose} wide>
            <FormTips set={TIPS.service} compact />
            <form onSubmit={submit}>
                <Alert>{error}</Alert>
                <div className="v-form-grid">
                    <Field label="Service name" tip="service_name" error={errors.service_name}>
                        <input value={form.service_name} onChange={(e) => set("service_name", e.target.value)} required />
                    </Field>
                    <Field label="Price" tip="price" error={errors.price}>
                        <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} required />
                    </Field>
                    <Field label="Duration (minutes)" tip="duration_minutes" error={errors.duration_minutes}>
                        <input type="number" min="5" step="5" value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} required />
                    </Field>
                    <Field label="Room or equipment" hint="Limits how many of these can run at once" error={errors.resource}>
                        <select value={form.resource} onChange={(e) => set("resource", e.target.value)}>
                            <option value="">None needed</option>
                            {resources.map((r) => (
                                <option key={r.id} value={r.id}>{r.name} (fits {r.capacity})</option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Prep time before (minutes)" tip="buffer_before_minutes" error={errors.buffer_before_minutes}>
                        <input type="number" min="0" step="5" value={form.buffer_before_minutes} onChange={(e) => set("buffer_before_minutes", e.target.value)} />
                    </Field>
                    <Field label="Cleanup time after (minutes)" tip="buffer_after_minutes" error={errors.buffer_after_minutes}>
                        <input type="number" min="0" step="5" value={form.buffer_after_minutes} onChange={(e) => set("buffer_after_minutes", e.target.value)} />
                    </Field>
                    <Field label="Fixed deposit" tip="deposit_amount" hint="Leave empty to use the deposit % from Settings" error={errors.deposit_amount}>
                        <input type="number" min="0" step="0.01" value={form.deposit_amount} onChange={(e) => set("deposit_amount", e.target.value)} />
                    </Field>
                    <Field label="Visibility">
                        <label className="v-check" style={{ paddingTop: 10 }}>
                            <input type="checkbox" checked={form.is_available} onChange={(e) => set("is_available", e.target.checked)} />
                            Customers can book this service
                        </label>
                    </Field>
                    <Field label="Description" tip="service_description" full error={errors.service_description}>
                        <textarea value={form.service_description} onChange={(e) => set("service_description", e.target.value)} />
                    </Field>
                </div>
                <div className="v-form-actions">
                    {service && (
                        <button type="button" className="v-btn v-btn-danger" style={{ marginRight: "auto" }} onClick={remove}>
                            Delete
                        </button>
                    )}
                    <button type="button" className="v-btn v-btn-ghost" onClick={onClose}>Cancel</button>
                    <button type="submit" className="v-btn" disabled={saving}>{saving ? "Saving..." : "Save service"}</button>
                </div>
            </form>
        </Modal>
    );
}

export default ServicesPage;
