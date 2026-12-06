import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Eye, EyeOff, ImagePlus, Loader2, Pencil } from "lucide-react";

import { deleteWorkPhoto, getWorkPhotos, reorderWorkPhotos, updateWorkPhoto, uploadWorkPhoto } from "../../lib/api/work";
import { fieldErrorsFrom, handleApiError } from "../../lib/api/handleErrors";
import { mediaUrl } from "../../lib/api/bookings";
import { shrinkPhoto } from "../../lib/images";
import { useBilling } from "../../context/billing-context";
import type { WorkPhoto } from "../../types/work";
import { Alert, EmptyState, Field, Modal, PageHeader, Section, Spinner } from "../../components/ui";
import { ProfileTipArt } from "../../components/Illustrations";
import { useDashboard } from "./dashboard-context";
import "../../styles/work.css";
import { confirmDialog, toast } from "../../lib/dialogs";

const CAPTION_MAX = 160;

interface Pending {
    key: string;
    name: string;
    preview: string;
    progress: number;
    error?: string;
}

/**
 * "Our work": photos of the business's work, shown on its public booking page. A photo
 * can be linked to a service, and customers then book that service from the photo.
 */
function WorkPage() {
    const { business, services } = useDashboard();
    const { billing } = useBilling();
    const [photos, setPhotos] = useState<WorkPhoto[] | null>(null);
    const [pending, setPending] = useState<Pending[]>([]);
    const [editing, setEditing] = useState<WorkPhoto | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const input = useRef<HTMLInputElement>(null);

    const limit = billing?.plan?.max_work_photos_per_business;
    const count = photos?.length ?? 0;
    const full = limit !== undefined && count >= limit;
    const shown = photos?.filter((p) => p.is_visible).length ?? 0;

    useEffect(() => {
        let active = true;
        getWorkPhotos(business.id)
            .then((rows) => active && setPhotos(rows))
            .catch((err) => {
                if (!active) return;
                setPhotos([]);
                setError(handleApiError(err).message);
            });
        return () => {
            active = false;
        };
    }, [business.id]);

    // Previews are object URLs; free any still on screen when the page closes.
    const pendingRef = useRef(pending);
    useEffect(() => {
        pendingRef.current = pending;
    }, [pending]);
    useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

    const pick = () => input.current?.click();

    const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
        e.target.value = "";
        if (!files.length) return;
        setError("");
        setNotice("");
        const room = limit === undefined ? files.length : Math.max(0, limit - count);
        const take = files.slice(0, room);
        if (take.length < files.length) {
            setNotice(
                room === 0
                    ? `Your plan shows up to ${limit} photos. Remove some or upgrade to add more.`
                    : `Only the first ${room} ${room === 1 ? "photo was" : "photos were"} added: your plan shows up to ${limit}.`
            );
        }
        const queue = take.map((file, i) => ({
            key: `${Date.now()}-${i}`,
            name: file.name,
            preview: URL.createObjectURL(file),
            progress: 0,
            file,
        }));
        setPending((p) => [...queue.map(({ key, name, preview, progress }) => ({ key, name, preview, progress })), ...p]);

        // One at a time: kinder to a phone on mobile data, and each lands in order.
        for (const item of queue) {
            const update = (patch: Partial<Pending>) =>
                setPending((p) => p.map((x) => (x.key === item.key ? { ...x, ...patch } : x)));
            try {
                const small = await shrinkPhoto(item.file);
                const saved = await uploadWorkPhoto(business.id, small, {}, (f) => update({ progress: f }));
                setPhotos((p) => [saved, ...(p || [])]);
                setPending((p) => p.filter((x) => x.key !== item.key));
                URL.revokeObjectURL(item.preview);
            } catch (err) {
                const fields = fieldErrorsFrom(err);
                update({ error: fields.image || handleApiError(err).message, progress: 0 });
            }
        }
    };

    const dismiss = (key: string) =>
        setPending((p) => {
            const gone = p.find((x) => x.key === key);
            if (gone) URL.revokeObjectURL(gone.preview);
            return p.filter((x) => x.key !== key);
        });

    const move = async (index: number, by: -1 | 1) => {
        if (!photos) return;
        const next = [...photos];
        const [item] = next.splice(index, 1);
        next.splice(index + by, 0, item);
        setPhotos(next);
        try {
            setPhotos(await reorderWorkPhotos(business.id, next.map((p) => p.id)));
        } catch (err) {
            setPhotos(photos);
            setError(handleApiError(err).message);
        }
    };

    const toggle = async (photo: WorkPhoto) => {
        try {
            const saved = await updateWorkPhoto(photo.id, { is_visible: !photo.is_visible });
            setPhotos((p) => (p || []).map((x) => (x.id === saved.id ? saved : x)));
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    const bookingUrl = `/book/${business.slug}#our-work`;

    return (
        <div className="dashboard-overview">
            <PageHeader
                title="Our work"
                text="Photos of your work, shown on your booking page. Link a photo to a service and customers can book it straight from the photo."
                actions={
                    <>
                        <a className="v-btn v-btn-ghost" href={bookingUrl} target="_blank" rel="noreferrer">
                            <ExternalLink /> View on booking page
                        </a>
                        <button className="v-btn" onClick={pick} disabled={full}>
                            <ImagePlus /> Add photos
                        </button>
                    </>
                }
            />
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={onFiles} />
            <Alert>{error}</Alert>
            <Alert kind="info">{notice}</Alert>

            <Section
                title="Your gallery"
                text={photos && count > 0 ? `${shown} of ${count} shown to customers. The first photos lead on your booking page.` : undefined}
                badge={limit !== undefined ? `${count} of ${limit} photos` : `${count} ${count === 1 ? "photo" : "photos"}`}
            >
                {photos === null ? (
                    <Spinner label="Loading your photos..." />
                ) : count === 0 && pending.length === 0 ? (
                    <EmptyState
                        art={<ProfileTipArt />}
                        title="Show customers what you do"
                        text="Add photos of finished looks: a fresh set of braids, a nail design, a clean fade. Daylight, a plain background and one look per photo work best."
                        action={
                            <button className="v-btn" onClick={pick}>
                                <ImagePlus /> Add your first photos
                            </button>
                        }
                    />
                ) : (
                    <ul className="work-grid">
                        {pending.map((p) => (
                            <li key={p.key} className={`work-tile is-pending ${p.error ? "has-error" : ""}`}>
                                <div className="work-img">
                                    <img src={p.preview} alt="" />
                                    {!p.error && (
                                        <span className="work-progress">
                                            <Loader2 size={18} className="v-spin" />
                                            {p.progress > 0 && p.progress < 1 ? `${Math.round(p.progress * 100)}%` : "Uploading"}
                                        </span>
                                    )}
                                </div>
                                <div className="work-meta">
                                    {p.error ? (
                                        <>
                                            <small className="field-error">{p.error}</small>
                                            <button className="v-link" onClick={() => dismiss(p.key)}>Dismiss</button>
                                        </>
                                    ) : (
                                        <small>{p.name}</small>
                                    )}
                                </div>
                            </li>
                        ))}
                        {photos.map((photo, i) => (
                            <li key={photo.id} className={`work-tile ${photo.is_visible ? "" : "is-hidden"}`}>
                                <button type="button" className="work-img" onClick={() => setEditing(photo)} aria-label="Edit photo">
                                    <img src={mediaUrl(photo.thumbnail_url) || ""} alt={photo.caption} loading="lazy" />
                                    {!photo.is_visible && <span className="work-flag"><EyeOff size={13} /> Hidden</span>}
                                </button>
                                <div className="work-meta">
                                    <p className={photo.caption ? "" : "is-empty"}>{photo.caption || "No caption yet"}</p>
                                    {photo.service_name && <span className="work-service">{photo.service_name}</span>}
                                </div>
                                <div className="work-tools">
                                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier" title="Move earlier">
                                        <ArrowLeft size={16} />
                                    </button>
                                    <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="Move later" title="Move later">
                                        <ArrowRight size={16} />
                                    </button>
                                    <button type="button" onClick={() => toggle(photo)} aria-label={photo.is_visible ? "Hide from booking page" : "Show on booking page"} title={photo.is_visible ? "Hide from booking page" : "Show on booking page"}>
                                        {photo.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                                    </button>
                                    <button type="button" onClick={() => setEditing(photo)} aria-label="Edit caption and service" title="Edit caption and service">
                                        <Pencil size={15} />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Section>

            {editing && (
                <WorkModal
                    photo={editing}
                    services={services.map((s) => ({ id: s.id, name: s.service_name, available: s.is_available }))}
                    onClose={() => setEditing(null)}
                    onSaved={(saved) => {
                        setPhotos((p) => (p || []).map((x) => (x.id === saved.id ? saved : x)));
                        setEditing(null);
                    }}
                    onDeleted={(id) => {
                        setPhotos((p) => (p || []).filter((x) => x.id !== id));
                        setEditing(null);
                    }}
                />
            )}
        </div>
    );
}

function WorkModal({
    photo,
    services,
    onClose,
    onSaved,
    onDeleted,
}: {
    photo: WorkPhoto;
    services: { id: number; name: string; available: boolean }[];
    onClose: () => void;
    onSaved: (photo: WorkPhoto) => void;
    onDeleted: (id: number) => void;
}) {
    const [caption, setCaption] = useState(photo.caption);
    const [service, setService] = useState(photo.service ? String(photo.service) : "");
    const [visible, setVisible] = useState(photo.is_visible);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        setError("");
        try {
            onSaved(await updateWorkPhoto(photo.id, { caption: caption.trim(), service: service ? Number(service) : null, is_visible: visible }));
        } catch (err) {
            setErrors(fieldErrorsFrom(err));
            setError(handleApiError(err).message);
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        const ok = await confirmDialog({
            title: "Delete this photo?",
            message: "It comes off your booking page straight away.",
            confirmLabel: "Delete photo",
            cancelLabel: "Keep it",
            tone: "danger",
        });
        if (!ok) return;
        try {
            await deleteWorkPhoto(photo.id);
            toast("Photo deleted.");
            onDeleted(photo.id);
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    return (
        <Modal title="Edit photo" onClose={onClose} wide>
            <form onSubmit={submit} className="work-edit">
                <div className="work-edit-photo">
                    <img src={mediaUrl(photo.image_url) || ""} alt={caption} />
                </div>
                <div>
                    <Alert>{error}</Alert>
                    <div className="v-form-grid">
                        <Field
                            label="Caption"
                            full
                            hint={`${caption.length}/${CAPTION_MAX}. What it is, and anything a customer would ask, e.g. "Waist-length knotless, 6 hours".`}
                            error={errors.caption}
                        >
                            <textarea value={caption} maxLength={CAPTION_MAX} onChange={(e) => setCaption(e.target.value)} rows={3} />
                        </Field>
                        <Field label="Service in this photo" full hint="Customers get a Book this button under the photo." error={errors.service}>
                            <select value={service} onChange={(e) => setService(e.target.value)}>
                                <option value="">Not linked to a service</option>
                                {services.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}{s.available ? "" : " (hidden)"}</option>
                                ))}
                            </select>
                        </Field>
                        <label className="v-check work-visible">
                            <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
                            Show on my booking page
                        </label>
                    </div>
                </div>
                <div className="v-form-actions">
                    <button type="button" className="v-btn v-btn-danger" style={{ marginRight: "auto" }} onClick={remove}>Delete</button>
                    <button type="button" className="v-btn v-btn-ghost" onClick={onClose}>Cancel</button>
                    <button type="submit" className="v-btn" disabled={saving}>{saving ? "Saving..." : "Save photo"}</button>
                </div>
            </form>
        </Modal>
    );
}

export default WorkPage;
