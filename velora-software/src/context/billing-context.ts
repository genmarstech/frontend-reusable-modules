import { createContext, useContext } from "react";
import type { BillingSummary } from "../types/billing";

export interface BillingContextValue {
    /** The owner's plan and usage, or null outside the workspace. */
    billing: BillingSummary | null;
    refreshBilling: () => Promise<void>;
}

export const BillingContext = createContext<BillingContextValue>({ billing: null, refreshBilling: async () => undefined });

export function useBilling(): BillingContextValue {
    return useContext(BillingContext);
}
