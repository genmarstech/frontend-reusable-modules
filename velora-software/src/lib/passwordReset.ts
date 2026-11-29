import { useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";

/** Read uid and token once, then drop them from the address bar (and from Referer headers). */
export function useResetLink() {
    const [params] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();
    const saved = location.state as { uid?: string; token?: string } | null;
    const uid = params.get("uid") || saved?.uid || "";
    const token = params.get("token") || saved?.token || "";

    useEffect(() => {
        if (params.get("uid") || params.get("token")) {
            navigate(location.pathname, { replace: true, state: { uid, token } });
        }
    }, [params, navigate, location.pathname, uid, token]);

    return { uid, token };
}

export function checkNewPassword(password: string, confirm: string) {
    const errors: { password?: string; confirm?: string } = {};
    if (password.length < 8) errors.password = "Use at least 8 characters.";
    else if (/^\d+$/.test(password)) errors.password = "Use some letters too, not only numbers.";
    if (!errors.password && confirm !== password) errors.confirm = "The two passwords don't match.";
    return errors;
}
