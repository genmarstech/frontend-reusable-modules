import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Logo } from "../components/Brand";
import type { ChangeEvent, FormEvent } from "react";
import axios from "axios";

import { useAuth } from "../context/auth-context";
import { isPlanLimit } from "../lib/api/billing";
import type { Staff, StaffFormData } from "../types/staff";
import type { Service, ServicePayload } from "../types/services";
import type { Business } from "../types/business";
import {
    createBusiness,
    createService,
    createStaff,
    getBusinessStaff,
    getServices,
} from "../lib/api/auth";
import {
    dataUrlToFile,
    discardOnboarding,
    fileToDataUrl,
    finishOnboarding as markOnboardingFinished,
    getOnboarding,
    saveOnboarding,
    type OnboardingDraft,
} from "../lib/api/onboarding";

import "./BusinessOnboarding.css";
import { shrinkLogo } from "../lib/images";
import HoursEditor from "./dashboard/HoursEditor";
import { FormTips } from "../components/FormTips";
import { TIPS } from "../lib/formTips";
import { forgetSignupCategory, readSignupCategory } from "../lib/signupCategory";
import { BusinessTypePicker } from "../components/BusinessTypePicker";
import { StarterServices } from "../components/StarterServices";
import { businessTypeById, businessTypeFor, clientWord, type StarterService } from "../lib/businessTypes";

interface BusinessFormData {
    business_name: string;
    business_description: string;
    business_category: string;
    /** "What do you do?" (src/lib/businessTypes.ts). Picking it sets the category on the server. */
    business_type: string;
    business_type_other: string;
    whatsapp_number: string;
    business_email: string;
    number_of_service_users: string;
    business_logo: File | null;
}

interface ServiceFormData {
    service_name: string;
    service_description: string;
    price: string;
    duration_minutes: number;
    is_available: boolean;
}

type FieldErrors = Record<string, string>;

const initialBusinessForm: BusinessFormData = {
    business_name: "",
    business_description: "",
    business_category: "",
    business_type: "",
    business_type_other: "",
    whatsapp_number: "",
    business_email: "",
    number_of_service_users: "1",
    business_logo: null,
};

const initialServiceForm: ServiceFormData = {
    service_name: "",
    service_description: "",
    price: "",
    duration_minutes: 60,
    is_available: true,
};

const initialStaffForm: StaffFormData = {
    staff_name: "",
    staff_email: "",
    id_number: "",
    is_available: true,
};

function getApiErrors(data: unknown): FieldErrors {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return {};
    }

    const errors: FieldErrors = {};

    Object.entries(data).forEach(([field, messages]) => {
        if (Array.isArray(messages)) {
            errors[field] = messages.join(" ");
        } else if (typeof messages === "string") {
            errors[field] = messages;
        }
    });

    return errors;
}

function newRequestId(): string {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
        return crypto.randomUUID();
    }
    // Older browsers: a v4-shaped id from Math.random is enough here.
    return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (Number(c) ^ ((Math.random() * 16) >> (Number(c) / 4))).toString(16)
    );
}

function BusinessOnboarding() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState<number>(1);

    const [business, setBusiness] = useState<Business | null>(null);

    // Business form
    const [formData, setFormData] =
        useState<BusinessFormData>(() => {
            // Came in through a category link like /salon: start with that category picked.
            const fromLink = readSignupCategory();
            return fromLink
                ? { ...initialBusinessForm, business_category: fromLink.code, business_type: fromLink.type || "" }
                : initialBusinessForm;
        });

    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState<boolean>(false);
    // One id for this business, sent with every "Create business" attempt. If an
    // attempt times out after the server already saved the business, pressing
    // the button again returns that business instead of making a second one.
    const creationRequestId = useRef<string>(newRequestId());
    const [error, setError] = useState<string>("");
    const [planLimit, setPlanLimit] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    // Services
    const [services, setServices] = useState<Service[]>([]);
    const [serviceForm, setServiceForm] =
        useState<ServiceFormData>(initialServiceForm);

    const [serviceSubmitting, setServiceSubmitting] =
        useState<boolean>(false);
    const [serviceError, setServiceError] = useState<string>("");
    const [serviceFieldErrors, setServiceFieldErrors] =
        useState<FieldErrors>({});

    // Staff
    const [staff, setStaff] = useState<Staff[]>([]);
    const [staffForm, setStaffForm] =
        useState<StaffFormData>(initialStaffForm);

    const [staffSubmitting, setStaffSubmitting] =
        useState<boolean>(false);
    const [staffError, setStaffError] = useState<string>("");
    const [staffFieldErrors, setStaffFieldErrors] =
        useState<FieldErrors>({});

    const displayName = user?.name || "User";

    // --------------------------------------------------
    // PICK UP WHERE THEY LEFT OFF
    // --------------------------------------------------
    // The step, the business and anything typed but not yet saved are kept on the
    // server as they go, so closing the tab, logging out or switching devices
    // brings them back here, on the same step, with the boxes filled in.

    const [restoring, setRestoring] = useState<boolean>(true);
    const [resumed, setResumed] = useState<boolean>(false);
    // The picked logo, shrunk, as a data URL: kept in the draft until the business exists.
    const [logoDataUrl, setLogoDataUrl] = useState<string>("");
    const finished = useRef<boolean>(false);
    const saveTimer = useRef<number | undefined>(undefined);

    useEffect(() => {
        if (!user) return;
        let active = true;
        (async () => {
            try {
                const progress = await getOnboarding();
                if (!active || !progress.active) return;
                const draft = progress.draft || {};
                const saved = draft.business;
                if (saved) {
                    const { logo, logo_name, creation_request_id, ...fields } = saved;
                    setFormData((prev) => ({ ...prev, ...fields, business_logo: prev.business_logo }));
                    if (creation_request_id) creationRequestId.current = creation_request_id;
                    if (logo) {
                        try {
                            const file = await dataUrlToFile(logo, logo_name || "logo.jpg");
                            if (!active) return;
                            setFormData((prev) => ({ ...prev, business_logo: file }));
                            setLogoPreview(URL.createObjectURL(file));
                            setLogoDataUrl(logo);
                        } catch {
                            // An unreadable saved logo: they can pick it again.
                        }
                    }
                }
                if (draft.service) setServiceForm({ ...initialServiceForm, ...draft.service } as ServiceFormData);
                if (draft.staff) setStaffForm({ ...initialStaffForm, ...draft.staff } as StaffFormData);
                if (progress.business) {
                    const [savedServices, savedStaff] = await Promise.all([
                        getServices(progress.business.id).catch(() => [] as Service[]),
                        getBusinessStaff(progress.business.id).catch(() => [] as Staff[]),
                    ]);
                    if (!active) return;
                    setBusiness(progress.business);
                    setServices(savedServices);
                    setStaff(savedStaff);
                    setStep(progress.step);
                }
                setResumed(true);
            } catch (err) {
                // No saved progress (or an older server): start fresh.
                console.warn("Could not load set-up progress:", err);
            } finally {
                if (active) setRestoring(false);
            }
        })();
        return () => {
            active = false;
        };
    }, [user]);

    useEffect(() => {
        if (restoring || finished.current || !user) return;
        const { business_logo: _file, ...businessFields } = formData;
        void _file;
        const typedProfile = Object.entries(businessFields).some(
            ([k, v]) => v !== initialBusinessForm[k as keyof BusinessFormData]
        ) || Boolean(logoDataUrl);
        // Nothing typed yet on a fresh start: no need to remember anything.
        if (step === 1 && !business && !typedProfile) return;

        const draft: OnboardingDraft = {};
        if (!business) {
            draft.business = {
                ...businessFields,
                creation_request_id: creationRequestId.current,
                ...(logoDataUrl
                    ? { logo: logoDataUrl, logo_name: formData.business_logo?.name || "logo.jpg" }
                    : {}),
            };
        }
        if (serviceForm.service_name || serviceForm.service_description || serviceForm.price) {
            draft.service = { ...serviceForm };
        }
        if (staffForm.staff_name || staffForm.staff_email || staffForm.id_number) {
            draft.staff = { ...staffForm };
        }

        window.clearTimeout(saveTimer.current);
        saveTimer.current = window.setTimeout(() => {
            if (finished.current) return;
            saveOnboarding({ step, business: business?.id ?? null, draft }).catch((err) =>
                console.warn("Could not save set-up progress:", err)
            );
        }, 700);
        return () => window.clearTimeout(saveTimer.current);
    }, [restoring, user, step, business, formData, logoDataUrl, serviceForm, staffForm]);

    const startOver = () => {
        window.clearTimeout(saveTimer.current);
        discardOnboarding().catch(() => undefined);
        creationRequestId.current = newRequestId();
        setFormData(initialBusinessForm);
        setLogoPreview(null);
        setLogoDataUrl("");
        setResumed(false);
    };

    useEffect(() => {
        return () => {
            if (logoPreview) {
                URL.revokeObjectURL(logoPreview);
            }
        };
    }, [logoPreview]);

    // --------------------------------------------------
    // STEP 1: BUSINESS PROFILE
    // --------------------------------------------------

    const handleChange = (
        e: ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ): void => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setFieldErrors((prev) => ({
            ...prev,
            [name]: "",
        }));

        setError("");
    };

    const handleLogoChange = (
        e: ChangeEvent<HTMLInputElement>
    ): void => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setFieldErrors((prev) => ({
                ...prev,
                business_logo: "Please select a valid image file.",
            }));
            return;
        }

        setFormData((prev) => ({
            ...prev,
            business_logo: file,
        }));

        setLogoPreview(URL.createObjectURL(file));

        // Keep a small copy in the saved draft, so the logo is still there if the
        // tab closes before "Create business".
        setLogoDataUrl("");
        shrinkLogo(file)
            .then(fileToDataUrl)
            .then((url) => setLogoDataUrl(url.length < 400_000 ? url : ""))
            .catch(() => setLogoDataUrl(""));

        setFieldErrors((prev) => ({
            ...prev,
            business_logo: "",
        }));

        setError("");
    };

    const handleSubmit = async (
        e: FormEvent<HTMLFormElement>
    ): Promise<void> => {
        e.preventDefault();

        setSubmitting(true);
        setError("");
        setFieldErrors({});

        const payload = new FormData();

        payload.append("business_name", formData.business_name);
        payload.append(
            "business_description",
            formData.business_description
        );
        if (!formData.business_type) {
            setSubmitting(false);
            setFieldErrors({ business_type: "Pick what your business does." });
            setError("Pick what your business does, at the top of the form.");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        payload.append("business_type", formData.business_type);
        payload.append(
            "business_type_other",
            formData.business_type === "other" ? formData.business_type_other.trim() : ""
        );
        payload.append("whatsapp_number", formData.whatsapp_number);
        payload.append("business_email", formData.business_email);
        payload.append(
            "number_of_service_users",
            String(Math.max(1, Number(formData.number_of_service_users) || 1))
        );

        payload.append("creation_request_id", creationRequestId.current);

        try {
            if (formData.business_logo) {
                payload.append(
                    "business_logo",
                    await shrinkLogo(formData.business_logo)
                );
            }

            const response = await createBusiness(payload);

            const createdBusiness: Business = response;

            if (!createdBusiness?.id) {
                throw new Error(
                    "The business was created, but its ID was not returned."
                );
            }

            setBusiness(createdBusiness);
            forgetSignupCategory();
            setStep(2);

        } catch (err: unknown) {
            console.error("Business creation failed:", err);

            if (axios.isAxiosError(err) && !err.response) {
                setError(
                    err.code === "ECONNABORTED" || err.code === "ETIMEDOUT"
                        ? "This is taking longer than usual. Press Create business again; your business will not be created twice."
                        : "We couldn't reach Velora. Check your connection and press Create business again."
                );
            } else if (axios.isAxiosError(err)) {
                const responseData = err.response?.data;
                setPlanLimit(isPlanLimit(err));

                setFieldErrors(getApiErrors(responseData));

                const data = responseData as
                    | Record<string, unknown>
                    | undefined;

                if (typeof data?.detail === "string") {
                    setError(data.detail);
                } else if (data?.non_field_errors) {
                    setError(
                        Array.isArray(data.non_field_errors)
                            ? data.non_field_errors.join(" ")
                            : String(data.non_field_errors)
                    );
                } else {
                    setError(
                        "Unable to create your business. Please check the information and try again."
                    );
                }
            } else {
                setError(
                    err instanceof Error
                        ? err.message
                        : "An unexpected error occurred."
                );
            }
        } finally {
            setSubmitting(false);
        }
    };

    // --------------------------------------------------
    // STEP 2: SERVICES
    // --------------------------------------------------

    const handleServiceChange = (
        e: ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ): void => {
        const target = e.target;

        const value =
            target instanceof HTMLInputElement &&
            target.type === "checkbox"
                ? target.checked
                : target.value;

        setServiceForm((prev) => ({
            ...prev,
            [target.name]: value,
        }));

        setServiceFieldErrors((prev) => ({
            ...prev,
            [target.name]: "",
        }));

        setServiceError("");
    };

    const handleAddService = async (
        e: FormEvent<HTMLFormElement>
    ): Promise<void> => {
        e.preventDefault();

        if (!business?.id) {
            setServiceError(
                "Your business information is missing. Please restart onboarding."
            );
            return;
        }

        setServiceSubmitting(true);
        setServiceError("");
        setServiceFieldErrors({});

        const payload: ServicePayload = {
            business: business.id,
            service_name: serviceForm.service_name.trim(),
            service_description:
                serviceForm.service_description.trim(),
            price: serviceForm.price,
            duration_minutes: Number(serviceForm.duration_minutes),
            is_available: serviceForm.is_available,
        };

        try {
            const response = await createService(payload);

            const createdService: Service = response;

            setServices((prev) => [...prev, createdService]);
            setServiceForm(initialServiceForm);

        } catch (err: unknown) {
            console.error("Service creation failed:", err);

            if (axios.isAxiosError(err)) {
                const responseData = err.response?.data;

                setServiceFieldErrors(getApiErrors(responseData));

                const data = responseData as
                    | Record<string, unknown>
                    | undefined;

                if (typeof data?.detail === "string") {
                    setServiceError(data.detail);
                } else {
                    setServiceError(
                        "Unable to save this service. Check the information and try again."
                    );
                }
            } else {
                setServiceError(
                    "Unable to connect to Velora. Please try again."
                );
            }
        } finally {
            setServiceSubmitting(false);
        }
    };

    // Starter services for their trade: "Add" saves one as it is, "Edit first" fills the form.
    const addStarterService = async (starter: StarterService): Promise<void> => {
        if (!business?.id) return;
        setServiceError("");
        try {
            const created = await createService({
                business: business.id,
                service_name: starter.name,
                service_description: starter.description,
                price: String(starter.price),
                duration_minutes: starter.minutes,
                is_available: true,
            });
            setServices((prev) => [...prev, created]);
        } catch (err) {
            const data = axios.isAxiosError(err) ? (err.response?.data as Record<string, unknown> | undefined) : undefined;
            setServiceError(
                typeof data?.detail === "string"
                    ? data.detail
                    : `Could not add ${starter.name}. Try "Edit first" and save it from the form.`
            );
            throw err;
        }
    };

    const editStarterService = (starter: StarterService): void => {
        setServiceForm({
            service_name: starter.name,
            service_description: starter.description,
            price: String(starter.price),
            duration_minutes: starter.minutes,
            is_available: true,
        });
        setServiceFieldErrors({});
        window.requestAnimationFrame(() => document.getElementById("service_name")?.focus());
    };

    const handleContinueToStepThree = (): void => {
        if (services.length === 0) {
            setServiceError(
                "Please add at least one service before continuing."
            );
            return;
        }

        setServiceError("");
        setStep(3);
    };

    // --------------------------------------------------
    // STEP 3: STAFF
    // --------------------------------------------------

    const handleStaffChange = (
        e: ChangeEvent<HTMLInputElement>
    ): void => {
        const { name, value, type, checked } = e.target;

        setStaffForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));

        setStaffFieldErrors((prev) => ({
            ...prev,
            [name]: "",
        }));

        setStaffError("");
    };

    const handleAddStaff = async (
        e: FormEvent<HTMLFormElement>
    ): Promise<void> => {
        e.preventDefault();

        if (!business?.id) {
            setStaffError("Please create your business first.");
            return;
        }

        setStaffSubmitting(true);
        setStaffError("");
        setStaffFieldErrors({});

        try {
            const createdStaff = await createStaff(
                business.id,
                staffForm
            );

            setStaff((prev) => [...prev, createdStaff]);
            setStaffForm(initialStaffForm);

        } catch (err: unknown) {
            console.error("Staff creation failed:", err);

            if (axios.isAxiosError(err)) {
                const responseData = err.response?.data;

                setStaffFieldErrors(getApiErrors(responseData));

                const data = responseData as
                    | Record<string, unknown>
                    | undefined;

                if (typeof data?.detail === "string") {
                    setStaffError(data.detail);
                } else {
                    setStaffError(
                        "Unable to add this staff member. Check the information and try again."
                    );
                }
            } else {
                setStaffError(
                    "An unexpected error occurred. Please try again."
                );
            }
        } finally {
            setStaffSubmitting(false);
        }
    };

    const [finishing, setFinishing] = useState<boolean>(false);

    const handleFinishOnboarding = async (): Promise<void> => {
        if (!business?.id) return;

        // Bookings are made with a staff member. A solo professional who
        // skipped this step is added as the first team member, so their
        // booking page has open slots straight away.
        if (staff.length === 0 && user) {
            setFinishing(true);
            try {
                await createStaff(business.id, {
                    staff_name: user.name || "Owner",
                    staff_email: user.email,
                    id_number: "OWNER",
                    is_available: true,
                });
            } catch (err) {
                console.error("Could not add the owner as staff:", err);
            } finally {
                setFinishing(false);
            }
        }

        setStep(4);
    };

    const finishOnboarding = async () => {
        if (!business?.id) return;
        finished.current = true;
        window.clearTimeout(saveTimer.current);
        await markOnboardingFinished().catch((err) =>
            console.warn("Could not mark set-up as finished:", err)
        );
        navigate(`/dashboard/${business.slug || business.id}/overview`, { replace: true });
    };

    // --------------------------------------------------
    // AUTHENTICATION CHECKS
    // --------------------------------------------------

    if (loading || (user && restoring)) {
        return (
            <div className="onboarding-loading">
                <div className="onboarding-spinner" />
                <p>Verifying your session...</p>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (step > 1 && !business) {
        return <Navigate to="/onboarding/business" replace />;
    }

    // --------------------------------------------------
    // PAGE
    // --------------------------------------------------

    return (
        <main className="business-onboarding">
            <header className="onboarding-header">
                <Link to="/" className="velora-logo" aria-label="Velora home">
                    <Logo />
                </Link>

                <div className="onboarding-account">
                    <div className="account-avatar">
                        {displayName.charAt(0).toUpperCase()}
                    </div>

                    <div>
                        <strong>{displayName}</strong>
                        <small>{user.email}</small>
                    </div>
                </div>
            </header>

            <section className="onboarding-content has-tips">
                {/* INTRODUCTION */}
                <div className="onboarding-intro">
                    <span className="onboarding-step">
                        {step === 1
                            ? "STEP 01 — BUSINESS PROFILE"
                            : step === 2
                            ? "STEP 02 — ADD SERVICES"
                            : step === 3
                            ? "STEP 03 — ADD STAFF"
                            : "STEP 04 — OPENING HOURS"}
                    </span>

                    <h1>
                        {step === 1 ? (
                            <>
                                Let's set up your
                                <span> business.</span>
                            </>
                        ) : step === 2 ? (
                            <>
                                Introduce your
                                <span> services.</span>
                            </>
                        ) : step === 3 ? (
                            <>
                                Build your
                                <span> team.</span>
                            </>
                        ) : (
                            <>
                                Set your
                                <span> opening hours.</span>
                            </>
                        )}
                    </h1>

                    <p>
                        {step === 1
                            ? `Welcome, ${displayName}. Tell us about your business so we can create your Velora workspace.`
                            : step === 2
                            ? `Add the services that ${business?.business_name} offers to its ${clientWord(business)}.`
                            : step === 3
                            ? `Add the people who will help run ${business?.business_name}. You can also add more staff later from your dashboard.`
                            : `Customers can only book when you are open. Check the days and times below and save them to open your booking link.`}
                    </p>

                    {resumed && (
                        <div className="onboarding-resumed" role="status">
                            <p>
                                <strong>Welcome back.</strong>{" "}
                                {step === 1
                                    ? "We kept what you typed, so you can carry on."
                                    : `${business?.business_name ?? "Your business"} is saved. Carry on from step ${step}.`}
                            </p>
                            {step === 1 && (
                                <button type="button" onClick={startOver}>
                                    Start over
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* PROGRESS */}
                <div className="onboarding-progress">
                    <div className="progress-track">
                        <div
                            className="progress-fill"
                            style={{
                                width: `${(step / 4) * 100}%`,
                            }}
                        />
                    </div>

                    <span>Step {step} of 4</span>
                </div>

                {/* Good-practice tips for this step (beside the form on wide screens). */}
                <FormTips
                    key={step}
                    set={
                        [
                            TIPS.onboardingProfile,
                            business
                                ? {
                                      ...TIPS.onboardingServices,
                                      tips: [...businessTypeFor(business).tips, ...TIPS.onboardingServices.tips],
                                  }
                                : TIPS.onboardingServices,
                            TIPS.onboardingTeam,
                            TIPS.hours,
                        ][step - 1] ?? TIPS.onboardingProfile
                    }
                />

                {/* ====================================== */}
                {/* STEP 1: BUSINESS PROFILE */}
                {/* ====================================== */}

                {step === 1 && (
                    <form
                        className="business-form"
                        onSubmit={handleSubmit}
                        encType="multipart/form-data"
                    >
                        <div className="form-section-heading">
                            <div>
                                <h2>Business information</h2>
                                <p>
                                    Enter the basic details of your business.
                                </p>
                            </div>
                        </div>

                        {error && (
                            <div className="form-error" role="alert">
                                {error}
                                {planLimit && (
                                    <>
                                        {" "}
                                        <Link to="/billing">See plans</Link>
                                    </>
                                )}
                            </div>
                        )}

                        <div className="form-grid">
                            <div className="form-field full-width" data-tip="business_type">
                                <span className="form-label" id="business_type_label">
                                    What do you do? *
                                </span>
                                <BusinessTypePicker
                                    value={formData.business_type}
                                    other={formData.business_type_other}
                                    onChange={(type) => {
                                        setFormData((prev) => ({ ...prev, business_type: type }));
                                        setFieldErrors((prev) => ({ ...prev, business_type: "", business_category: "" }));
                                        setError("");
                                    }}
                                    onOtherChange={(text) => {
                                        setFormData((prev) => ({ ...prev, business_type_other: text }));
                                        setFieldErrors((prev) => ({ ...prev, business_type_other: "" }));
                                    }}
                                    error={fieldErrors.business_type || fieldErrors.business_category}
                                    otherError={fieldErrors.business_type_other}
                                />
                            </div>

                            <div className="form-field full-width">
                                <label htmlFor="business_name">
                                    Business name *
                                </label>

                                <input
                                    id="business_name"
                                    name="business_name"
                                    type="text"
                                    placeholder={businessTypeById(formData.business_type)?.example ?? "e.g. Glow Beauty Studio"}
                                    value={formData.business_name}
                                    onChange={handleChange}
                                    required
                                />

                                {fieldErrors.business_name && (
                                    <small className="field-error">
                                        {fieldErrors.business_name}
                                    </small>
                                )}
                            </div>

                            <div className="form-field full-width">
                                <label htmlFor="business_description">
                                    Business description
                                </label>

                                <textarea
                                    id="business_description"
                                    name="business_description"
                                    placeholder="Tell us what your business offers..."
                                    rows={4}
                                    value={formData.business_description}
                                    onChange={handleChange}
                                />

                                {fieldErrors.business_description && (
                                    <small className="field-error">
                                        {fieldErrors.business_description}
                                    </small>
                                )}
                            </div>

                            <div className="form-field">
                                <label htmlFor="whatsapp_number">
                                    WhatsApp number *
                                </label>

                                <input
                                    id="whatsapp_number"
                                    name="whatsapp_number"
                                    type="tel"
                                    placeholder="+254 7XX XXX XXX"
                                    value={formData.whatsapp_number}
                                    onChange={handleChange}
                                    required
                                />

                                {fieldErrors.whatsapp_number && (
                                    <small className="field-error">
                                        {fieldErrors.whatsapp_number}
                                    </small>
                                )}
                            </div>

                            <div className="form-field">
                                <label htmlFor="business_email">
                                    Business email *
                                </label>

                                <input
                                    id="business_email"
                                    name="business_email"
                                    type="email"
                                    placeholder="hello@yourbusiness.com"
                                    value={formData.business_email}
                                    onChange={handleChange}
                                    required
                                />

                                {fieldErrors.business_email && (
                                    <small className="field-error">
                                        {fieldErrors.business_email}
                                    </small>
                                )}
                            </div>

                            <div className="form-field">
                                <label htmlFor="number_of_service_users">
                                    People providing services *
                                </label>

                                <input
                                    id="number_of_service_users"
                                    name="number_of_service_users"
                                    type="number"
                                    min="1"
                                    value={formData.number_of_service_users}
                                    onChange={handleChange}
                                    required
                                />

                                {fieldErrors.number_of_service_users && (
                                    <small className="field-error">
                                        {fieldErrors.number_of_service_users}
                                    </small>
                                )}
                            </div>

                            <div className="form-field full-width">
                                <label htmlFor="business_logo">
                                    Business logo
                                </label>

                                <label className="logo-upload">
                                    {logoPreview ? (
                                        <img
                                            src={logoPreview}
                                            alt="Business logo preview"
                                        />
                                    ) : (
                                        <div className="logo-upload-placeholder">
                                            <span>+</span>
                                            <strong>
                                                Upload your logo
                                            </strong>
                                            <small>PNG, JPG or WEBP</small>
                                        </div>
                                    )}

                                    <input
                                        id="business_logo"
                                        name="business_logo"
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={handleLogoChange}
                                    />
                                </label>

                                {fieldErrors.business_logo && (
                                    <small className="field-error">
                                        {fieldErrors.business_logo}
                                    </small>
                                )}
                            </div>
                        </div>

                        <div className="form-footer">
                            <p>
                                Creating a workspace for{" "}
                                <strong>{user.email}</strong>
                            </p>

                            <button
                                type="submit"
                                disabled={submitting}
                            >
                                {submitting
                                    ? "Creating business..."
                                    : "Create business"}

                                {!submitting && <span>→</span>}
                            </button>
                        </div>
                    </form>
                )}

                {/* ====================================== */}
                {/* STEP 2: SERVICES */}
                {/* ====================================== */}

                {step === 2 && business && (
                    <section className="services-onboarding">
                        <div className="form-section-heading">
                            <div>
                                <h2>Introduce your services</h2>
                                <p>
                                    What services does{" "}
                                    {business.business_name} offer?
                                    Start from the suggestions, or add your own below.
                                </p>
                            </div>
                        </div>

                        {serviceError && (
                            <div className="form-error" role="alert">
                                {serviceError}
                            </div>
                        )}

                        <StarterServices
                            type={businessTypeFor(business)}
                            label={business.business_type_label || businessTypeFor(business).label}
                            existing={services.map((s) => s.service_name)}
                            onAdd={addStarterService}
                            onEdit={editStarterService}
                        />

                        <form
                            className="business-form service-form"
                            onSubmit={handleAddService}
                        >
                            <div className="form-grid">
                                <div className="form-field full-width">
                                    <label htmlFor="service_name">
                                        Service name *
                                    </label>

                                    <input
                                        id="service_name"
                                        name="service_name"
                                        type="text"
                                        placeholder={`e.g. ${businessTypeFor(business).services[0]?.name ?? "Hair Styling"}`}
                                        value={serviceForm.service_name}
                                        onChange={handleServiceChange}
                                        required
                                    />

                                    {serviceFieldErrors.service_name && (
                                        <small className="field-error">
                                            {serviceFieldErrors.service_name}
                                        </small>
                                    )}
                                </div>

                                <div className="form-field full-width">
                                    <label htmlFor="service_description">
                                        Service description
                                    </label>

                                    <textarea
                                        id="service_description"
                                        name="service_description"
                                        rows={3}
                                        placeholder="Describe what this service includes..."
                                        value={serviceForm.service_description}
                                        onChange={handleServiceChange}
                                    />

                                    {serviceFieldErrors.service_description && (
                                        <small className="field-error">
                                            {serviceFieldErrors.service_description}
                                        </small>
                                    )}
                                </div>

                                <div className="form-field">
                                    <label htmlFor="price">
                                        Price (KES) *
                                    </label>

                                    <input
                                        id="price"
                                        name="price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder="1500"
                                        value={serviceForm.price}
                                        onChange={handleServiceChange}
                                        required
                                    />

                                    {serviceFieldErrors.price && (
                                        <small className="field-error">
                                            {serviceFieldErrors.price}
                                        </small>
                                    )}
                                </div>

                                <div className="form-field">
                                    <label htmlFor="duration_minutes">
                                        Duration (minutes) *
                                    </label>

                                    <input
                                        id="duration_minutes"
                                        name="duration_minutes"
                                        type="number"
                                        min="1"
                                        placeholder="60"
                                        value={serviceForm.duration_minutes}
                                        onChange={handleServiceChange}
                                        required
                                    />

                                    {serviceFieldErrors.duration_minutes && (
                                        <small className="field-error">
                                            {serviceFieldErrors.duration_minutes}
                                        </small>
                                    )}
                                </div>

                                <div className="form-field full-width">
                                    <label className="service-availability">
                                        <input
                                            type="checkbox"
                                            name="is_available"
                                            checked={serviceForm.is_available}
                                            onChange={handleServiceChange}
                                        />

                                        <span>
                                            Make this service available for booking
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div className="form-footer">
                                <p>
                                    Adding services for{" "}
                                    <strong>{business.business_name}</strong>
                                </p>

                                <button
                                    type="submit"
                                    disabled={serviceSubmitting}
                                >
                                    {serviceSubmitting
                                        ? "Saving service..."
                                        : "Add service"}

                                    {!serviceSubmitting && <span>+</span>}
                                </button>
                            </div>
                        </form>

                        {services.length > 0 && (
                            <div className="saved-services">
                                <div className="saved-services-heading">
                                    <div>
                                        <h3>Your services</h3>
                                        <p>
                                            {services.length} service
                                            {services.length !== 1 ? "s" : ""} added
                                        </p>
                                    </div>
                                </div>

                                <div className="saved-services-list">
                                    {services.map((service) => (
                                        <div
                                            className="saved-service-item"
                                            key={service.id}
                                        >
                                            <div className="service-item-icon">
                                                ✦
                                            </div>

                                            <div className="service-item-details">
                                                <strong>
                                                    {service.service_name}
                                                </strong>
                                                <small>
                                                    {service.duration_minutes} minutes
                                                </small>
                                            </div>

                                            <div className="service-item-price">
                                                KES{" "}
                                                {Number(service.price).toLocaleString()}
                                            </div>

                                            <span
                                                className={
                                                    service.is_available
                                                        ? "service-status available"
                                                        : "service-status unavailable"
                                                }
                                            >
                                                {service.is_available
                                                    ? "Available"
                                                    : "Unavailable"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="services-continue">
                            <p>
                                You can add more services at any time from your dashboard.
                            </p>

                            <button
                                type="button"
                                onClick={handleContinueToStepThree}
                                disabled={services.length === 0}
                            >
                                Continue to next step <span>→</span>
                            </button>
                        </div>
                    </section>
                )}

                {/* ====================================== */}
                {/* STEP 3: STAFF */}
                {/* ====================================== */}

                {step === 3 && business && (
                    <section className="staff-onboarding">
                        <div className="form-section-heading">
                            <div>
                                <h2>Add your team members</h2>
                                <p>
                                    Add the staff members who will provide
                                    services at {business.business_name}.
                                </p>
                            </div>
                        </div>

                        {staffError && (
                            <div className="form-error" role="alert">
                                {staffError}
                            </div>
                        )}

                        <form
                            className="business-form staff-form"
                            onSubmit={handleAddStaff}
                        >
                            <div className="form-grid">
                                <div className="form-field full-width">
                                    <label htmlFor="staff_name">
                                        Staff member's name *
                                    </label>

                                    <input
                                        id="staff_name"
                                        name="staff_name"
                                        type="text"
                                        placeholder="e.g. Jane Wanjiku"
                                        value={staffForm.staff_name}
                                        onChange={handleStaffChange}
                                        required
                                    />

                                    {staffFieldErrors.staff_name && (
                                        <small className="field-error">
                                            {staffFieldErrors.staff_name}
                                        </small>
                                    )}
                                </div>

                                <div className="form-field">
                                    <label htmlFor="staff_email">
                                        Staff email *
                                    </label>

                                    <input
                                        id="staff_email"
                                        name="staff_email"
                                        type="email"
                                        placeholder="jane@example.com"
                                        value={staffForm.staff_email}
                                        onChange={handleStaffChange}
                                        required
                                    />

                                    {staffFieldErrors.staff_email && (
                                        <small className="field-error">
                                            {staffFieldErrors.staff_email}
                                        </small>
                                    )}
                                </div>

                                <div className="form-field">
                                    <label htmlFor="id_number">
                                        ID number *
                                    </label>

                                    <input
                                        id="id_number"
                                        name="id_number"
                                        type="text"
                                        maxLength={8}
                                        placeholder="National ID number"
                                        value={staffForm.id_number}
                                        onChange={handleStaffChange}
                                        required
                                    />

                                    {staffFieldErrors.id_number && (
                                        <small className="field-error">
                                            {staffFieldErrors.id_number}
                                        </small>
                                    )}
                                </div>

                                <div className="form-field full-width">
                                    <label className="service-availability">
                                        <input
                                            type="checkbox"
                                            name="is_available"
                                            checked={staffForm.is_available}
                                            onChange={handleStaffChange}
                                        />

                                        <span>
                                            This staff member is currently available
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div className="form-footer">
                                <p>
                                    Adding staff for{" "}
                                    <strong>{business.business_name}</strong>
                                </p>

                                <button
                                    type="submit"
                                    disabled={staffSubmitting}
                                >
                                    {staffSubmitting
                                        ? "Adding staff..."
                                        : "Add staff member"}

                                    {!staffSubmitting && <span>+</span>}
                                </button>
                            </div>
                        </form>

                        {/* SAVED STAFF */}
                        {staff.length > 0 && (
                            <div className="saved-services">
                                <div className="saved-services-heading">
                                    <div>
                                        <h3>Your team</h3>
                                        <p>
                                            {staff.length} team member
                                            {staff.length !== 1 ? "s" : ""} added
                                        </p>
                                    </div>
                                </div>

                                <div className="saved-services-list">
                                    {staff.map((member) => (
                                        <div
                                            className="saved-service-item"
                                            key={member.id}
                                        >
                                            <div className="service-item-icon">
                                                {member.staff_name
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="service-item-details">
                                                <strong>
                                                    {member.staff_name}
                                                </strong>
                                                <small>
                                                    {member.staff_email}
                                                </small>
                                            </div>

                                            <span
                                                className={
                                                    member.is_available
                                                        ? "service-status available"
                                                        : "service-status unavailable"
                                                }
                                            >
                                                {member.is_available
                                                    ? "Available"
                                                    : "Unavailable"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* FINISH */}
                        <div className="services-continue">
                            <p>
                                {staff.length > 0
                                    ? "Your team has been added. You are ready to enter your workspace."
                                    : "Working alone? Skip this step and we will add you as the first team member, so customers can book you straight away."}
                            </p>

                            <button
                                type="button"
                                onClick={handleFinishOnboarding}
                                disabled={finishing}
                            >
                                {finishing ? "Setting up..." : "Continue to opening hours"} <span>→</span>
                            </button>
                        </div>
                    </section>
                )}

                {/* ====================================== */}
                {/* STEP 4: OPENING HOURS (required to take bookings) */}
                {/* ====================================== */}

                {step === 4 && business && (
                    <section className="hours-onboarding">
                        <div className="form-section-heading">
                            <div>
                                <h2>When are you open?</h2>
                                <p>
                                    We filled in Monday to Saturday, 9:00 to 18:00. Change anything that is different,
                                    then save. Your booking link opens once your hours are saved.
                                </p>
                            </div>
                        </div>
                        <HoursEditor
                            staffId={null}
                            businessId={business.id}
                            saveLabel="Save hours and open my booking link"
                            onSaved={finishOnboarding}
                        />
                    </section>
                )}
            </section>
        </main>
    );
}

export default BusinessOnboarding;