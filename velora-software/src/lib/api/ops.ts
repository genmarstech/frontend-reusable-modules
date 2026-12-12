import backendClient from "./axios";

// ------------------------------------------------------------------
// Admin console (Velora team only) and support tickets (backend app "ops")
// ------------------------------------------------------------------

export interface Person {
    id: number;
    name: string;
    email: string;
}

export interface BizRef {
    id: number;
    name: string;
    slug?: string;
}

export interface Paged<T> {
    count: number;
    results: T[];
    next_offset: number | null;
    counts?: Record<string, number>;
    categories?: unknown;
}

export interface RedFlag {
    key: string;
    severity: "critical" | "warning" | "info";
    title: string;
    detail: string;
    count: number;
    link: string;
    items: string[];
}

export interface ErrorRow {
    id: number;
    source: "frontend" | "backend" | "api" | "job";
    source_label: string;
    level: "error" | "warning";
    title: string;
    culprit: string;
    count: number;
    status: "open" | "resolved" | "ignored";
    regressed: boolean;
    first_seen: string;
    last_seen: string;
    users: number | null;
}

export interface ErrorOccurrence {
    id: number;
    created_at: string;
    user: Person | null;
    business: BizRef | null;
    url: string;
    method: string;
    status_code: number | null;
    message: string;
    ip: string | null;
    user_agent: string;
    release: string;
    context: Record<string, unknown>;
}

export interface ErrorDetail extends ErrorRow {
    message: string;
    stack: string;
    note: string;
    resolved_by: Person | null;
    resolved_at: string | null;
    occurrences: ErrorOccurrence[];
}

export interface ActivityRow {
    id: number;
    created_at: string;
    actor: Person | null;
    actor_label: string;
    category: string;
    action: string;
    summary: string;
    level: "info" | "warning" | "critical";
    business: { id: number | null; name: string } | null;
    target_type: string;
    target_id: string;
    changes: Record<string, [unknown, unknown]>;
    ip: string | null;
    user_agent: string;
    path: string;
}

export type TicketStatus = "open" | "in_progress" | "waiting" | "resolved" | "closed";
export type TicketPriority = "low" | "normal" | "high" | "urgent";

export interface TicketRow {
    id: number;
    reference: string;
    subject: string;
    category: string;
    category_label: string;
    status: TicketStatus;
    status_label: string;
    priority: TicketPriority;
    owner: Person;
    business: BizRef | null;
    assigned_to: Person | null;
    created_at: string;
    updated_at: string;
    last_owner_message_at: string | null;
    last_staff_message_at: string | null;
    unread: boolean;
    messages: number | null;
}

export interface TicketMessage {
    id: number;
    body: string;
    from_staff: boolean;
    internal: boolean;
    created_at: string;
    author: { id?: number; name: string; email?: string } | null;
}

export interface TicketDetail extends TicketRow {
    context: Record<string, string> | null;
    thread: TicketMessage[];
    categories: [string, string][];
    staff?: Person[];
    owner_details?: UserRow;
    owner_errors?: ErrorRow[];
}

export interface BusinessRow {
    id: number;
    name: string;
    slug: string;
    category: string;
    category_label: string;
    /** "Tattoo & piercing", or the owner's own words for "Other" (newer servers). */
    type_label?: string;
    owner: Person;
    email: string;
    whatsapp: string;
    created_at: string;
    suspended_at: string | null;
    suspended_reason: string;
    bookings: number | null;
    bookings_30d: number | null;
    last_booking_at: string | null;
    hours_confirmed: boolean;
    logo: string;
}

export interface BusinessDetail extends BusinessRow {
    description: string;
    services: number;
    staff: number;
    customers: number;
    bookings_by_status: Record<string, number>;
    upcoming: number;
    messages: Record<string, number>;
    plan: { state: string; plan: { name: string } | null; paid_until: string | null; early_access: boolean };
    recent_bookings: { id: number; customer: string; service: string; start: string; status: string; channel: string; created_at: string }[];
    activity: ActivityRow[];
    tickets: TicketRow[];
    errors: ErrorRow[];
}

export interface UserRow {
    id: number;
    name: string;
    email: string;
    phone: string;
    is_active: boolean;
    is_staff: boolean;
    is_superuser: boolean;
    date_joined: string;
    last_login: string | null;
    businesses: number | null;
    plan: string | null;
    plan_state: string;
    early_access: boolean;
    early_access_until: string | null;
    onboarding_step: number | null;
}

export interface UserDetail extends UserRow {
    plan_summary: { state: string; plan: { name: string } | null; paid_until: string | null; trial_until: string | null };
    business_list: (BizRef & { suspended_at: string | null; created_at: string })[];
    payments: { id: number; amount: number; plan: string; status: string; phone: string; receipt: string | null; result: string; created_at: string }[];
    activity: ActivityRow[];
    tickets: TicketRow[];
    errors: ErrorRow[];
}

export interface PaymentRow {
    id: number;
    owner: Person | null;
    amount: number;
    plan: string;
    status: string;
    status_label: string;
    phone: string;
    receipt: string | null;
    result_code: number | null;
    result: string;
    applied: boolean;
    first_month_offer: boolean;
    paid_at: string | null;
    created_at: string;
}

export interface MessageRow {
    id: number;
    business: BizRef | null;
    event: string;
    event_label: string;
    channel: string;
    recipient_type: string;
    recipient_name: string;
    to: string;
    subject: string;
    body: string;
    status: string;
    attempts: number;
    provider: string;
    error: string;
    scheduled_for: string;
    sent_at: string | null;
    created_at: string;
}

export interface InviteRow {
    id: number;
    code: string;
    label: string;
    expires_at: string | null;
    max_uses: number | null;
    uses: number;
    access_days: number | null;
    revoked: boolean;
    problem: string;
    created_by: Person | null;
    created_at: string;
}

export interface Series {
    date: string;
    value: number;
}

export interface PlatformStats {
    days: number;
    totals: Record<string, number>;
    subscriptions: Record<string, number>;
    bookings_by_status: Record<string, number>;
    bookings_by_channel: Record<string, number>;
    businesses_by_category: { category: string; n: number }[];
    /** What owners picked at "What do you do?" (newer servers). */
    businesses_by_type?: { type: string; label: string; n: number }[];
    /** What owners typed under "Other", most common first. */
    other_types?: { text: string; n: number }[];
    messages_by_channel: { channel: string; sent: number; failed: number; other: number }[];
    series: Record<"signups" | "businesses" | "bookings" | "payments" | "errors", Series[]>;
    top_businesses: { id: number; name: string; slug: string; bookings: number }[];
}

export interface Overview {
    stats: PlatformStats;
    flags: RedFlag[];
    errors: ErrorRow[];
    tickets: TicketRow[];
    activity: ActivityRow[];
    me: Person & { superuser: boolean };
}

type Params = Record<string, string | number | boolean | undefined | null>;
const clean = (p: Params = {}) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined && v !== null));
const get = async <T>(url: string, params?: Params) => (await backendClient.get<T>(url, { params: clean(params) })).data;

export const adminOverview = () => get<Overview>("ops/admin/overview/");
export const adminFlags = () => get<{ flags: RedFlag[] }>("ops/admin/flags/");
export const adminStats = (days: number) => get<PlatformStats>("ops/admin/stats/", { days });

export const adminErrors = (p: Params) => get<Paged<ErrorRow>>("ops/admin/errors/", p);
export const adminError = (id: number) => get<ErrorDetail>(`ops/admin/errors/${id}/`);
export const updateError = async (id: number, data: { status?: string; note?: string }) =>
    (await backendClient.patch<ErrorDetail>(`ops/admin/errors/${id}/`, data)).data;
export const bulkUpdateErrors = async (ids: number[], status: string) =>
    (await backendClient.post<{ updated: number }>("ops/admin/errors/bulk/", { ids, status })).data;

export const adminActivity = (p: Params) => get<Paged<ActivityRow> & { categories: string[] }>("ops/admin/activity/", p);

export const adminBusinesses = (p: Params) => get<Paged<BusinessRow>>("ops/admin/businesses/", p);
export const adminBusiness = (id: number) => get<BusinessDetail>(`ops/admin/businesses/${id}/`);
export const suspendBusiness = async (id: number, suspend: boolean, reason = "") =>
    (await backendClient.post(`ops/admin/businesses/${id}/suspend/`, { suspend, reason })).data;

export const adminUsers = (p: Params) => get<Paged<UserRow>>("ops/admin/users/", p);
export const adminUser = (id: number) => get<UserDetail>(`ops/admin/users/${id}/`);
export const userAction = async (id: number, action: string, extra: Params = {}) =>
    (await backendClient.post<UserDetail>(`ops/admin/users/${id}/action/`, { action, ...extra })).data;

export const adminPayments = (p: Params) => get<Paged<PaymentRow>>("ops/admin/payments/", p);
export const adminMessages = (p: Params) => get<Paged<MessageRow>>("ops/admin/notifications/", p);
export const retryMessage = async (id: number) =>
    (await backendClient.post<{ id: number; status: string; error: string }>(`ops/admin/notifications/${id}/retry/`)).data;

export const adminInvites = () => get<{ results: InviteRow[] }>("ops/admin/early-access/");
export const createInvite = async (data: { label: string; valid_days: number; max_uses?: number | null; access_days?: number | null }) =>
    (await backendClient.post<InviteRow>("ops/admin/early-access/", data)).data;
export const setInviteRevoked = async (id: number, revoked: boolean) =>
    (await backendClient.patch<InviteRow>(`ops/admin/early-access/${id}/`, { revoked })).data;

export const adminTickets = (p: Params) => get<Paged<TicketRow> & { categories: [string, string][] }>("ops/admin/tickets/", p);
export const adminTicket = (id: number) => get<TicketDetail>(`ops/admin/tickets/${id}/`);
export const updateTicket = async (id: number, data: Partial<{ status: string; priority: string; category: string; assigned_to: number | null }>) =>
    (await backendClient.patch<TicketDetail>(`ops/admin/tickets/${id}/`, data)).data;
export const replyTicket = async (id: number, body: string, internal = false, status?: string) =>
    (await backendClient.post<TicketDetail>(`ops/admin/tickets/${id}/messages/`, { body, internal, status })).data;

// Owners
export const myTickets = () => get<{ results: TicketRow[]; categories: [string, string][] }>("ops/support/tickets/");
export const myTicket = (id: number) => get<TicketDetail>(`ops/support/tickets/${id}/`);
export const openTicket = async (data: { category: string; subject: string; body: string; business?: number; context?: Record<string, string> }) =>
    (await backendClient.post<TicketDetail>("ops/support/tickets/", data)).data;
export const answerTicket = async (id: number, data: { body?: string; status?: "resolved" | "open" }) =>
    (await backendClient.post<TicketDetail>(`ops/support/tickets/${id}/`, data)).data;
export const unreadSupport = () => get<{ unread: number }>("ops/support/unread/");

export const TICKET_STATUS_LABELS: Record<string, string> = {
    open: "Open",
    in_progress: "In progress",
    waiting: "Waiting on you",
    resolved: "Resolved",
    closed: "Closed",
};

/** What the team sees: "waiting" means waiting on the owner. */
export const TICKET_STATUS_LABELS_TEAM: Record<string, string> = {
    ...TICKET_STATUS_LABELS,
    waiting: "Waiting on owner",
};
