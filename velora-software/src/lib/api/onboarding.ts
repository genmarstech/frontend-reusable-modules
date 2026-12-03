import backendClient from "./axios";
import type { Business } from "../../types/business";

/**
 * "Set up your business" progress, kept on the server so closing the tab (or
 * switching phone and laptop) comes back to the same step with the boxes filled in.
 */
export interface OnboardingDraft {
    /** Step 1 before the business exists. `logo` is the shrunk logo as a data URL. */
    business?: Record<string, string>;
    /** A service typed into step 2 but not added yet. */
    service?: Record<string, unknown>;
    /** A team member typed into step 3 but not added yet. */
    staff?: Record<string, unknown>;
}

export interface OnboardingProgress {
    active: boolean;
    step: number;
    business: Business | null;
    draft: OnboardingDraft;
    updated_at: string | null;
}

const URL = "idn/api/onboarding/";

export const getOnboarding = async (): Promise<OnboardingProgress> =>
    (await backendClient.get<OnboardingProgress>(URL)).data;

export const saveOnboarding = async (payload: {
    step: number;
    business: number | null;
    draft: OnboardingDraft;
}): Promise<OnboardingProgress> => (await backendClient.put<OnboardingProgress>(URL, payload)).data;

export const finishOnboarding = async (): Promise<void> => {
    await backendClient.post(`${URL}finish/`);
};

export const discardOnboarding = async (): Promise<void> => {
    await backendClient.delete(URL);
};

/** A File as a data URL, to keep a picked logo in the draft. */
export const fileToDataUrl = (file: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

/** A data URL back into a File for the upload. */
export const dataUrlToFile = async (dataUrl: string, name: string): Promise<File> => {
    const blob = await (await fetch(dataUrl)).blob();
    return new File([blob], name, { type: blob.type || "image/jpeg" });
};
