import backendClient from "./axios";
import type { WorkPhoto } from "../../types/work";

export const getWorkPhotos = async (businessId: number): Promise<WorkPhoto[]> => {
    const { data } = await backendClient.get<WorkPhoto[]>("bn/work/", { params: { business: businessId } });
    return data;
};

export const uploadWorkPhoto = async (
    businessId: number,
    file: File,
    fields: { caption?: string; service?: number | null } = {},
    onProgress?: (fraction: number) => void
): Promise<WorkPhoto> => {
    const form = new FormData();
    form.append("business", String(businessId));
    form.append("image", file);
    form.append("is_visible", "true");
    if (fields.caption) form.append("caption", fields.caption);
    if (fields.service) form.append("service", String(fields.service));
    const { data } = await backendClient.post<WorkPhoto>("bn/work/", form, {
        // A photo over a slow mobile connection can take a while.
        timeout: 90000,
        onUploadProgress: (e) => onProgress && e.total && onProgress(e.loaded / e.total),
    });
    return data;
};

export const updateWorkPhoto = async (
    id: number,
    payload: Partial<Pick<WorkPhoto, "caption" | "service" | "is_visible">>
): Promise<WorkPhoto> => {
    const { data } = await backendClient.patch<WorkPhoto>(`bn/work/${id}/`, payload);
    return data;
};

export const deleteWorkPhoto = async (id: number): Promise<void> => {
    await backendClient.delete(`bn/work/${id}/`);
};

export const reorderWorkPhotos = async (businessId: number, order: number[]): Promise<WorkPhoto[]> => {
    const { data } = await backendClient.post<WorkPhoto[]>("bn/work/reorder/", { business: businessId, order });
    return data;
};
