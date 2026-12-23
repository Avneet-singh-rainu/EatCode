import { API_BASE } from "./apiBase";

// Render's free tier spins the API down after inactivity. The first request
// waits for it to boot, while concurrent startup requests can be rejected with
// 429 before CORS headers are attached. Gate initial traffic behind one tiny
// wake ping so only that request has to wait for the cold start.
// Use the DB-free root route (not /health) so waking never starts Neon compute
// or consumes Neon free-tier query/data-transfer budget.
const WAKE_PATH = "/";
const WAKE_BUDGET_MS = 65_000;
const PING_TIMEOUT_MS = 60_000;
const WAKE_RETRY_DELAYS_MS = [2_000, 4_000, 8_000];

let awake = false;
let wakePromise = null;
let snapshot = { status: "idle", attempt: 0 };
const listeners = new Set();

function setSnapshot(next) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export function subscribeServerWake(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getServerWakeSnapshot() {
  return snapshot;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function pingWake(timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE}${WAKE_PATH}`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      const error = new Error(`Wake ping failed with ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function wakeServer() {
  const deadline = Date.now() + WAKE_BUDGET_MS;
  let attempt = 0;
  let lastError = null;

  while (Date.now() < deadline) {
    attempt += 1;
    setSnapshot({ status: "waking", attempt });
    const remaining = Math.max(1_000, deadline - Date.now());
    try {
      await pingWake(Math.min(PING_TIMEOUT_MS, remaining));
      return;
    } catch (error) {
      lastError = error;
      const retryDelay =
        WAKE_RETRY_DELAYS_MS[
          Math.min(attempt - 1, WAKE_RETRY_DELAYS_MS.length - 1)
        ];
      const wait = Math.min(retryDelay, deadline - Date.now());
      if (wait <= 0) break;
      await sleep(wait);
    }
  }

  const error = new Error(
    lastError?.message || "Server did not wake up in time"
  );
  error.cause = lastError;
  throw error;
}

export function ensureServerAwake() {
  if (awake) return Promise.resolve();
  if (wakePromise) return wakePromise;

  wakePromise = wakeServer()
    .then(() => {
      awake = true;
      wakePromise = null;
      setSnapshot({ status: "awake", attempt: 0 });
    })
    .catch((error) => {
      wakePromise = null;
      setSnapshot({ status: "failed", attempt: 0 });
      throw error;
    });

  return wakePromise;
}

// Allow the caller to re-check after an unexpected disconnect. In-flight wake
// attempts stay shared so concurrent requests never start separate health pings.
export function resetServerWake() {
  if (wakePromise) return;
  awake = false;
  setSnapshot({ status: "idle", attempt: 0 });
}
