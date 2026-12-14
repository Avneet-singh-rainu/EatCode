import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { API_BASE } from "../utils/apiBase";

function readToken() {
  try {
    return sessionStorage.getItem("token");
  } catch {
    return null;
  }
}

// Fire-and-forget page-view beacon. Admin pages are excluded from analytics.
export default function useVisitBeacon() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const token = readToken();
    try {
      fetch(`${API_BASE}/api/visits`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ path: pathname }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Analytics must never break the app.
    }
  }, [pathname]);
}
