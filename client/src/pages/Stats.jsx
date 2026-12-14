import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";

function getStoredUser() {
  try {
    const raw = sessionStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed[0] : parsed;
  } catch {
    return null;
  }
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(Number(value) || 0);
}

function MetricCard({ label, value, detail, icon }) {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <span className="text-lg text-emerald-600 dark:text-emerald-400" aria-hidden="true">{icon}</span>
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums">{formatNumber(value)}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{detail}</p>
    </section>
  );
}

function Bar({ value, max, day }) {
  const height = max > 0 ? Math.max(value > 0 ? 3 : 0, (value / max) * 100) : 0;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2" title={day + ": " + value + " views"}>
      <span className="text-[10px] tabular-nums text-slate-500">{value || ""}</span>
      <div className="flex h-36 w-full items-end overflow-hidden rounded-t-md bg-slate-100 dark:bg-slate-800">
        <div
          className="w-full rounded-t-md bg-emerald-500 transition-all"
          style={{ height: height + "%" }}
        />
      </div>
      <span className="text-[9px] text-slate-400 [writing-mode:vertical-rl] sm:[writing-mode:horizontal-tb]">
        {day.slice(5)}
      </span>
    </div>
  );
}

function RankingList({ title, items, nameKey, emptyText }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <h2 className="font-semibold">{title}</h2>
      </div>
      {items.length ? (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item, index) => (
            <div key={item[nameKey] || index} className="flex items-center gap-3 px-5 py-3">
              <span className="w-6 shrink-0 text-xs font-semibold text-slate-400">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {item[nameKey] || "(home)"}
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold tabular-nums">{formatNumber(item.views)}</span>
                <span className="block text-[10px] text-slate-400">{formatNumber(item.visitors)} visitors</span>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="px-5 py-8 text-sm text-slate-500">{emptyText}</p>
      )}
    </section>
  );
}

const Stats = () => {
  const reduxUser = useSelector((state) => state.userSlice.data);
  const me = reduxUser || getStoredUser();
  const isAdmin = me?.role === "admin";

  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(API_BASE + "/api/visits/stats?days=" + days);
      setData(response.data);
      setLastUpdated(new Date());
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not load analytics. Check your admin session and try again."
      );
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    if (isAdmin) {
      loadStats();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadStats]);

  const perDay = data?.perDay || [];
  const maxViews = Math.max(1, ...perDay.map((item) => Number(item.views) || 0));
  const totalSignups = useMemo(
    () => (data?.signups || []).reduce((sum, item) => sum + Number(item.signups || 0), 0),
    [data]
  );
  const totals = data?.totals || {};

  if (!me) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Admin sign-in required</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in with an administrator account to view analytics.</p>
          <Link to="/login" className="mt-4 inline-flex rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold">Administrator access required</h1>
          <p className="mt-2 text-sm text-slate-500">This analytics dashboard is restricted to EatCode administrators.</p>
          <Link to="/" className="mt-4 inline-flex text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
            Return to EatCode
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link to="/admin" className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 hover:underline dark:text-emerald-400">
            Admin workspace
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Analytics overview</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real page-view and account-creation records from the EatCode database.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="stats-range">Date range</label>
          <select
            id="stats-range"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button
            type="button"
            onClick={loadStats}
            disabled={loading}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Updating..." : "Refresh"}
          </button>
        </div>
      </header>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Source: EatCode PostgreSQL · last {days} days
        </span>
        <span>{lastUpdated ? "Updated " + lastUpdated.toLocaleTimeString() : "Waiting for first data load"}</span>
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <p>{error}</p>
          <button onClick={loadStats} className="mt-2 font-semibold underline">Try again</button>
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Page views"
              value={totals.views}
              detail="Every recorded page load. Reloads count again."
              icon="↗"
            />
            <MetricCard
              label="Visitor identities"
              value={totals.visitors}
              detail="Signed-in accounts plus anonymous daily IP identities."
              icon="◎"
            />
            <MetricCard
              label="New signups"
              value={totalSignups}
              detail="New user accounts created in this date range."
              icon="+"
            />
            <MetricCard
              label="Signed-in visitors"
              value={totals.signedInVisitors}
              detail="Distinct account IDs, deduplicated across the selected period."
              icon="◉"
            />
          </div>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold">Page views over time</h2>
                <p className="mt-1 text-xs text-slate-500">Daily recorded page-view beacons.</p>
              </div>
              <span className="text-xs text-slate-500">{perDay.length} days with activity</span>
            </div>
            {perDay.length ? (
              <div className="flex items-end gap-1 overflow-x-auto pb-2">
                {perDay.map((item) => (
                  <Bar key={item.day} day={item.day} value={Number(item.views) || 0} max={maxViews} />
                ))}
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-slate-500">No page-view records in this period yet.</p>
            )}
          </section>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RankingList title="Most viewed pages" items={data.topPaths || []} nameKey="path" emptyText="No page views recorded yet." />
            <RankingList title="Most viewed learning tracks" items={data.topTracks || []} nameKey="track" emptyText="No track views recorded yet." />
          </div>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-semibold">How to interpret these numbers</h2>
            <div className="mt-3 grid grid-cols-1 gap-4 text-sm text-slate-600 dark:text-slate-300 md:grid-cols-2">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Views</p>
                <p className="mt-1">One record is created when someone navigates to a non-admin route. Refreshing or revisiting a page creates another view.</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Signed-in visitors</p>
                <p className="mt-1">A valid JWT identifies the account. The same account is counted once in the selected date range, even across multiple pages and days.</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Anonymous visitors</p>
                <p className="mt-1">Anonymous traffic uses a one-way IP hash that rotates daily. The same person may therefore be counted again on another day; shared networks may combine multiple people.</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Signups</p>
                <p className="mt-1">Counts user records created in the database during the selected range. It is not inferred from visits.</p>
              </div>
            </div>
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800">
              Analytics are first-party and approximate. They are not a guarantee of unique real-world people, and browser blockers or failed network requests can cause undercounting.
            </p>
          </section>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center dark:border-slate-700">
          <h2 className="font-semibold">No analytics data available</h2>
          <p className="mt-1 text-sm text-slate-500">Try refreshing or selecting another date range.</p>
        </div>
      )}
    </main>
  );
};

export default Stats;
