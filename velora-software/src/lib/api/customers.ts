import backendClient from "./axios";
import type { CustomerBookings, CustomerSession } from "../../types/customers";

// Customer accounts on a business's booking link. The session cookie is
// shared with the rest of the app; the backend keeps the customer separate
// from any business-owner login in the same browser.

export const getCustomerSession = async (business?: string) =>
    (await backendClient.get<CustomerSession>("cu/session/", { params: business ? { business } : {} })).data;

export interface CustomerRegisterPayload {
    business: string;
    full_name: string;
    phone_number: string;
    email?: string;
    password: string;
}

export const registerCustomer = async (payload: CustomerRegisterPayload) =>
    (await backendClient.post<CustomerSession>("cu/register/", payload)).data;

export const loginCustomer = async (payload: { business?: string; phone_number: string; password: string }) =>
    (await backendClient.post<CustomerSession>("cu/login/", payload)).data;

export const logoutCustomer = async () => (await backendClient.post<CustomerSession>("cu/logout/")).data;

export const joinBusiness = async (business: string) =>
    (await backendClient.post<CustomerSession>("cu/join/", { business })).data;

export const updateCustomerProfile = async (business: string, payload: { full_name?: string; email?: string }) =>
    (await backendClient.patch<CustomerSession>("cu/session/", payload, { params: { business } })).data;

export const getMyBookings = async (business: string) =>
    (await backendClient.get<CustomerBookings>("cu/bookings/", { params: { business } })).data;

// Forgot password. The link in the email opens /book/<slug>/reset-password.

/** `identifier` is the phone number or email on the account. The answer is the same either way. */
export const requestCustomerPasswordReset = async (business: string, identifier: string) =>
    (await backendClient.post<{ message: string }>("cu/password-reset/", { business, identifier })).data;

export const validateCustomerPasswordReset = async (link: { uid: string; token: string }) =>
    (await backendClient.post<{ valid: boolean; first_name?: string }>("cu/password-reset/validate/", link)).data;

export const confirmCustomerPasswordReset = async (payload: { business: string; uid: string; token: string; password: string }) =>
    (await backendClient.post<CustomerSession>("cu/password-reset/confirm/", payload)).data;
