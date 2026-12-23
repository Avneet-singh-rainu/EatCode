import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { API_BASE } from "../utils/apiBase";
import { ensureServerAwake } from "../utils/serverWake";

const VISIT_RETRY_DELAYS_MS = [2_000, 4_000];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function sendVisit(pathname, isCancelled) {
  for (let attempt = 0; attempt <= VISIT_RETRY_DELAYS_MS.length; attempt += 1) {
    if (isCancelled()) return;
    try {
      const response = await fetch(`${API_BASE}/api/visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname }),
        keepalive: true,
      });
      if (response.status === 429 || response.status >= 500) {
        throw new Error(`Visit beacon failed with ${response.status}`);
      }
      return;
    } catch (error) {
      if (attempt >= VISIT_RETRY_DELAYS_MS.length) {
        // Analytics must never break the app.
        return;
      }
      await sleep(VISIT_RETRY_DELAYS_MS[attempt]);
    }
  }
}

// Anonymous, first-party aggregate page-view beacon.
// It deliberately sends no account ID, token, cookie, or persistent identifier.
export default function useVisitBeacon() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname.startsWith("/admin")) return undefined;
    let cancelled = false;
    const isCancelled = () => cancelled;

    ensureServerAwake()
      .then(() => sendVisit(pathname, isCancelled))
      .catch(() => {
        // Analytics must never break the app.
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);
}
