import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getServerWakeSnapshot,
  subscribeServerWake,
} from "../utils/serverWake";

export default function ServerWakeBanner() {
  const snapshot = useSyncExternalStore(
    subscribeServerWake,
    getServerWakeSnapshot,
    getServerWakeSnapshot
  );
  const [showWaking, setShowWaking] = useState(false);

  // Avoid flashing the banner on fast local/API responses.
  useEffect(() => {
    if (snapshot.status !== "waking") {
      setShowWaking(false);
      return undefined;
    }
    const timer = globalThis.setTimeout(() => setShowWaking(true), 250);
    return () => globalThis.clearTimeout(timer);
  }, [snapshot.status]);

  if (snapshot.status === "failed") {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex justify-center px-4 pt-3">
        <div
          role="alert"
          className="pointer-events-auto flex items-center gap-3 rounded-full border border-amber-300 bg-white/95 px-4 py-2 text-sm font-medium text-slate-800 shadow-lg backdrop-blur dark:border-amber-800 dark:bg-slate-900/95 dark:text-slate-100"
        >
          <span>Could not reach the server.</span>
          <button
            type="button"
            onClick={() => globalThis.location.reload()}
            className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  if (snapshot.status !== "waking" || !showWaking) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex justify-center px-4 pt-3">
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-3 rounded-full border border-emerald-200 bg-white/95 px-4 py-2 text-sm font-medium text-slate-700 shadow-lg backdrop-blur dark:border-emerald-900 dark:bg-slate-900/95 dark:text-slate-100"
      >
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent"
        />
        <span>Waking up the server… first load can take up to a minute.</span>
      </div>
    </div>
  );
}
