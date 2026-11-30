
export interface Staff {
    id: number;
    business: number;
    staff_name: string;
    staff_email: string;
    id_number: string;
    staff_phone?: string;
    skills: number[];
    is_available: boolean;
    /** WhatsApp messages to staff_phone about bookings made for them. */
    whatsapp_alerts?: boolean;
    /** Their private page listing only their own bookings. */
    schedule_link?: string;
    business_category: string;
    created_at: string;
    updated_at: string;
}

export interface StaffFormData {
    staff_name: string;
    staff_email: string;
    id_number: string;
    staff_phone?: string;
    skills?: number[];
    is_available: boolean;
    whatsapp_alerts?: boolean;
}

export interface StaffApiError {
    staff_name?: string[];
    staff_email?: string[];
    id_number?: string[];
    business?: string[];
    is_available?: string[];
    non_field_errors?: string[];
}
