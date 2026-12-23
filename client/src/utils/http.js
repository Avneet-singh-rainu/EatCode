import axios from "axios";
import { ensureServerAwake, resetServerWake } from "./serverWake";

const MAX_RETRIES = 5;
const RETRY_DELAYS_MS = [2_000, 4_000, 8_000, 16_000, 30_000];
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
const IDEMPOTENT_METHODS = new Set(["get", "head", "options", "put", "delete"]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isCanceled(error) {
  return axios.isCancel(error) || error?.code === "ERR_CANCELED";
}

function isRetryable(error) {
  const config = error?.config;
  if (!config || config.skipHttpRetry || isCanceled(error)) return false;
  const method = String(config.method || "get").toLowerCase();
  const status = error?.response?.status;

  // 429 means the request was rejected before the app handled it, so retrying
  // is safe even for POST. 502/503/504 and network failures are only retried
  // for idempotent requests to avoid duplicating writes.
  if (status === 429) return true;
  if (!IDEMPOTENT_METHODS.has(method)) return false;
  return RETRYABLE_STATUSES.has(status) || !error.response;
}

export function attachHttpInterceptors(instance) {
  instance.interceptors.request.use(async (config) => {
    if (!config.skipServerWake) await ensureServerAwake();
    return config;
  });

  instance.interceptors.response.use(undefined, async (error) => {
    const config = error?.config;
    if (!config || !isRetryable(error)) throw error;

    const retryCount = config.__retryCount || 0;
    if (retryCount >= MAX_RETRIES) throw error;

    // A 429 can also mean the API went back to sleep after a long idle period.
    // Re-check health so concurrent retries share one wake-up ping.
    const status = error?.response?.status;
    if (status === 429 && retryCount === 0 && !config.skipServerWake) {
      resetServerWake();
      try {
        await ensureServerAwake();
      } catch {
        // Fall through to the normal backoff retry; the request itself may
        // still succeed once Render finishes booting.
      }
    }

    config.__retryCount = retryCount + 1;
    const delay =
      RETRY_DELAYS_MS[Math.min(retryCount, RETRY_DELAYS_MS.length - 1)];
    await sleep(delay);
    return instance.request(config);
  });
}

// Install on the default axios instance so existing direct axios calls inherit
// the wake-up gate and retry behaviour. The authenticated instance is wired in
// authApi.js as well.
attachHttpInterceptors(axios);
