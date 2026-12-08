import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, CircleHelp, Copy, Info, X } from "lucide-react";
import { dismissToast, getDialogState, legacyCopy, subscribe, toast, type DialogRequest, type Tone, type ToastKind } from "../lib/dialogs";
import { resetPageZoom } from "../lib/zoom";

/** Renders the Velora dialogs and toasts opened through lib/dialogs. Mount once, at the app root. */
const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function DialogCard({
    request,
    onClose,
    icon,
    tone,
    title,
    children,
    actions,
}: {
    request: DialogRequest;
    onClose: () => void;
    icon: ReactNode;
    tone: Tone;
    title: string;
    children?: ReactNode;
    actions: ReactNode;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const bodyId = useId();
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const card = ref.current;
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        resetPageZoom();
        card?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

        // Capture phase on window runs before any open <Modal>'s own key handler, so Escape
        // closes only this dialog and Tab stays inside it.
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopImmediatePropagation();
                e.preventDefault();
                onCloseRef.current();
                return;
            }
            if (e.key !== "Tab" || !card) return;
            e.stopImmediatePropagation();
            const focusable = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (focusable.length === 0) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!card.contains(document.activeElement)) {
                e.preventDefault();
                first.focus();
            } else if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        window.addEventListener("keydown", onKey, true);
        return () => {
            window.removeEventListener("keydown", onKey, true);
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus?.();
        };
    }, []);

    return (
        <div className="v-dialog-backdrop" onMouseDown={onClose} data-dialog={request.kind}>
            <div
                ref={ref}
                className={`v-dialog v-dialog-${tone}`}
                role={request.kind === "confirm" ? "alertdialog" : "dialog"}
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={children ? bodyId : undefined}
                onMouseDown={(e) => e.stopPropagation()}
            >
                <span className="v-dialog-icon" aria-hidden="true">{icon}</span>
                <h2 id={titleId}>{title}</h2>
                {children && <div id={bodyId} className="v-dialog-body">{children}</div>}
                <div className="v-dialog-actions">{actions}</div>
            </div>
        </div>
    );
}

function CopyBody({ value, onDone }: { value: string; onDone: () => void }) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [copied, setCopied] = useState(false);
    useEffect(() => {
        inputRef.current?.select();
    }, []);
    const copy = async () => {
        inputRef.current?.select();
        let ok = false;
        try {
            await navigator.clipboard.writeText(value);
            ok = true;
        } catch {
            ok = legacyCopy(value);
        }
        if (ok) {
            setCopied(true);
            toast("Copied.");
            window.setTimeout(onDone, 500);
        }
    };
    return (
        <>
            <p>Your browser did not let Velora copy it for you. Copy it from here instead.</p>
            <div className="v-dialog-copy">
                <input ref={inputRef} readOnly value={value} onFocus={(e) => e.currentTarget.select()} aria-label="Text to copy" />
                <button type="button" className="v-btn" onClick={copy} data-autofocus>
                    {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
                </button>
            </div>
        </>
    );
}

function DialogView({ request }: { request: DialogRequest }) {
    const close = () => request.resolve(false);
    if (request.kind === "confirm") {
        const { title, message, confirmLabel = "OK", cancelLabel = "Cancel", tone = "default" } = request.options;
        return (
            <DialogCard
                request={request}
                onClose={close}
                tone={tone}
                title={title}
                icon={tone === "danger" ? <AlertTriangle /> : <CircleHelp />}
                actions={
                    <>
                        <button type="button" className="v-btn v-btn-ghost" onClick={close} data-autofocus={tone === "danger" ? true : undefined}>
                            {cancelLabel}
                        </button>
                        <button
                            type="button"
                            className={`v-btn ${tone === "danger" ? "v-btn-danger-solid" : ""}`}
                            onClick={() => request.resolve(true)}
                            data-autofocus={tone === "danger" ? undefined : true}
                        >
                            {confirmLabel}
                        </button>
                    </>
                }
            >
                {typeof message === "string" ? <p>{message}</p> : message}
            </DialogCard>
        );
    }
    if (request.kind === "notice") {
        return (
            <DialogCard
                request={request}
                onClose={close}
                tone={request.tone}
                title={request.title}
                icon={request.tone === "danger" ? <AlertTriangle /> : <Info />}
                actions={
                    <button type="button" className="v-btn" onClick={() => request.resolve(true)} data-autofocus>
                        OK
                    </button>
                }
            >
                {typeof request.message === "string" ? <p>{request.message}</p> : request.message}
            </DialogCard>
        );
    }
    return (
        <DialogCard
            request={request}
            onClose={close}
            tone="default"
            title={request.title}
            icon={<Copy />}
            actions={
                <button type="button" className="v-btn v-btn-ghost" onClick={close}>
                    Close
                </button>
            }
        >
            <CopyBody value={request.value} onDone={() => request.resolve(true)} />
        </DialogCard>
    );
}

const TOAST_ICON: Record<ToastKind, ReactNode> = {
    success: <Check />,
    error: <AlertTriangle />,
    info: <Info />,
};

export default function DialogHost() {
    const { dialogs, toasts } = useSyncExternalStore(subscribe, getDialogState, getDialogState);
    const top = dialogs[dialogs.length - 1];
    return createPortal(
        <>
            {top && <DialogView key={top.id} request={top} />}
            <div className="v-toasts" role="status" aria-live="polite">
                {toasts.map((t) => (
                    <div key={t.id} className={`v-toast v-toast-${t.kind}`}>
                        <span className="v-toast-icon" aria-hidden="true">{TOAST_ICON[t.kind]}</span>
                        <span>{t.message}</span>
                        <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss">
                            <X />
                        </button>
                    </div>
                ))}
            </div>
        </>,
        document.body
    );
}
