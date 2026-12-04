/**
 * Velora's own confirm dialog, copy dialog and toasts, in place of the browser's
 * window.confirm / window.alert / window.prompt boxes.
 *
 *   if (!(await confirmDialog({ title: "Delete Hair cut?", tone: "danger", confirmLabel: "Delete" }))) return;
 *   toast("Hair cut deleted.");
 *   await copyText(url, "Copy your booking link");
 *
 * <DialogHost /> (components/DialogHost.tsx) is mounted once at the app root (main.tsx). It sits outside every page's
 * React tree, so a confirm opened from inside a <Modal> never closes that modal.
 */
import type { ReactNode } from "react";

export type Tone = "danger" | "default";

export interface ConfirmOptions {
    title: string;
    message?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: Tone;
}

export type DialogRequest =
    | { id: number; kind: "confirm"; options: ConfirmOptions; resolve: (ok: boolean) => void }
    | { id: number; kind: "copy"; title: string; value: string; resolve: (ok: boolean) => void }
    | { id: number; kind: "notice"; title: string; message?: ReactNode; tone: Tone; resolve: (ok: boolean) => void };

export type ToastKind = "success" | "error" | "info";
export interface ToastItem {
    id: number;
    kind: ToastKind;
    message: string;
}

let nextId = 1;
let dialogs: DialogRequest[] = [];
let toasts: ToastItem[] = [];
let snapshot = { dialogs, toasts };
const listeners = new Set<() => void>();
const emit = () => {
    snapshot = { dialogs, toasts };
    listeners.forEach((l) => l());
};
export const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

type NewRequest = DialogRequest extends infer R ? (R extends DialogRequest ? Omit<R, "id" | "resolve"> : never) : never;

function openDialog(req: NewRequest): Promise<boolean> {
    return new Promise((resolve) => {
        const id = nextId++;
        const done = (ok: boolean) => {
            dialogs = dialogs.filter((d) => d.id !== id);
            emit();
            resolve(ok);
        };
        dialogs = [...dialogs, { ...req, id, resolve: done } as DialogRequest];
        emit();
    });
}

/** Ask a yes/no question. Resolves true when the person confirms. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
    return openDialog({ kind: "confirm", options });
}

/** A one-button message, in place of window.alert. */
export function noticeDialog(title: string, message?: ReactNode, tone: Tone = "default"): Promise<boolean> {
    return openDialog({ kind: "notice", title, message, tone });
}

/** Show a short message at the bottom of the screen for a few seconds. */
export function toast(message: string, kind: ToastKind = "success") {
    const id = nextId++;
    toasts = [...toasts.slice(-2), { id, kind, message }];
    emit();
    window.setTimeout(() => dismissToast(id), kind === "error" ? 6000 : 3200);
}

export function dismissToast(id: number) {
    if (!toasts.some((t) => t.id === id)) return;
    toasts = toasts.filter((t) => t.id !== id);
    emit();
}

export function legacyCopy(value: string): boolean {
    try {
        const area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        area.remove();
        return ok;
    } catch {
        return false;
    }
}

/**
 * Copy text to the clipboard. Resolves true when it was copied. When the browser blocks the
 * clipboard, it opens a Velora dialog with the text selected and a Copy button, and resolves false.
 */
export async function copyText(value: string, title = "Copy this link"): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(value);
        return true;
    } catch {
        if (legacyCopy(value)) return true;
    }
    openDialog({ kind: "copy", title, value });
    return false;
}

/** Current dialogs and toasts, for <DialogHost />. */
export function getDialogState() {
    return snapshot;
}
