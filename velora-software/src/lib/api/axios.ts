import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

export const API_URL: string =
    import.meta.env.VITE_API_URL || "http://localhost:8000/";

const backendClient = axios.create({
    baseURL: API_URL,
    timeout: 15000,
    withCredentials: true,
});

// ------------------------------------------------------------------
// CSRF
//
// Django checks an X-CSRFToken header on every session-authenticated
// write. The token is kept in memory (the backend returns it from
// csrf/, login/, register/ and me/), with the csrftoken cookie as a
// fallback. If a write is about to go out with no token, we fetch one
// first, and if Django still rejects it we refresh it and retry once.
// ------------------------------------------------------------------

let csrfToken: string | null = null;
let csrfRequest: Promise<string | null> | null = null;

const SAFE_METHODS = ["get", "head", "options"];

function readCookieToken(): string | null {
    const match = document.cookie
        .split("; ")
        .find((row) => row.startsWith("csrftoken="));
    return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export function setCsrfToken(token: string | null | undefined): void {
    if (token) csrfToken = token;
}

export async function ensureCsrfToken(force = false): Promise<string | null> {
    if (!force && (csrfToken || readCookieToken())) {
        return csrfToken || readCookieToken();
    }
    if (!csrfRequest) {
        csrfRequest = axios
            .get<{ csrfToken: string }>("idn/api/auth/csrf/", {
                baseURL: API_URL,
                withCredentials: true,
            })
            .then(({ data }) => {
                csrfToken = data.csrfToken;
                return csrfToken;
            })
            .catch(() => null)
            .finally(() => {
                csrfRequest = null;
            });
    }
    return csrfRequest;
}

backendClient.interceptors.request.use(async (config) => {
    const method = (config.method || "get").toLowerCase();
    if (!SAFE_METHODS.includes(method)) {
        const token = await ensureCsrfToken();
        if (token) config.headers.set("X-CSRFToken", token);
    }
    return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _csrfRetried?: boolean };

backendClient.interceptors.response.use(
    (response) => {
        const data = response.data as { csrfToken?: string } | undefined;
        if (data && typeof data === "object" && "csrfToken" in data) {
            setCsrfToken(data.csrfToken);
        }
        return response;
    },
    async (error: AxiosError<{ detail?: string; code?: string }>) => {
        const config = error.config as RetriableConfig | undefined;
        reportApiFailure(error);
        const detail = error.response?.data?.detail || "";
        // The plan ran out while the workspace was open: every owner API answers 402.
        // Go to the plan page rather than leave the owner looking at error messages.
        if (error.response?.status === 402 && !window.location.pathname.startsWith("/onboarding/plan")) {
            window.location.assign("/onboarding/plan");
        }
        if (
            config &&
            !config._csrfRetried &&
            error.response?.status === 403 &&
            /csrf/i.test(detail)
        ) {
            config._csrfRetried = true;
            const token = await ensureCsrfToken(true);
            if (token) config.headers.set("X-CSRFToken", token);
            return backendClient(config);
        }
        return Promise.reject(error);
    }
);

/** Server crashes, timeouts and unreachable API: tell the admin console (4xx are logged by the server). */
function reportApiFailure(error: AxiosError) {
    const status = error.response?.status;
    if (status !== undefined && status < 500) return;
    const api = `${(error.config?.method || "get").toUpperCase()} ${(error.config?.url || "").split("?")[0]}`;
    // Loaded lazily so the API client stays small and has no import cycle.
    void import("../errorReporting").then(({ reportError }) =>
        reportError({
            kind: status ? "api" : "network",
            name: status ? `HTTP ${status}` : error.code || "NetworkError",
            message: status
                ? `${status} from ${api.replace(/\/\d+(?=\/|$)/g, "/:id")}`
                : `${error.code === "ECONNABORTED" ? "Timed out" : "Could not reach the server"}: ${api.replace(/\/\d+(?=\/|$)/g, "/:id")}`,
            status,
            api,
        })
    );
}

export default backendClient;
