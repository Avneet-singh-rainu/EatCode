import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { API_BASE } from "../utils/apiBase";

// Anonymous, first-party aggregate page-view beacon.
// It deliberately sends no account ID, token, cookie, or persistent identifier.
export default function useVisitBeacon() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;

    try {
      fetch(`${API_BASE}/api/visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Analytics must never break the app.
    }
  }, [pathname]);
}
