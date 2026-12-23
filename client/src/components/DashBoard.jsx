import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import fetchUserByid from "../utils/fetchUserById";
import { fetchTopicSummaries, API_THIS_MONTH_QUESTIONS } from "../utils/api";
import { DashboardSkeleton } from "./LoadingSkeletons";
import { topicSlug, trackSlug } from "../utils/slug";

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

function dayKey(d) {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
}

function difficultyColor(d) {
  if (d === "Easy") return "text-emerald-600 dark:text-emerald-400";
  if (d === "Medium") return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

const UserDashboard = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [topicsData, setTopicsData] = useState([]);
  const [solvedPerDay, setSolvedPerDay] = useState([]);
  const [loading, setLoading] = useState(true);
  const stored = getStoredUser();
  const uid = stored?._id || stored?.id;

  useEffect(() => {
    if (!uid) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const [u, topics, perMonth] = await Promise.all([
          fetchUserByid(uid),
          fetchTopicSummaries(),
          API_THIS_MONTH_QUESTIONS(uid).catch(() => null),
        ]);
        if (u) setUserData({
          ...u,
          completed: Array.isArray(u.completed)
            ? u.completed.filter((item) => item && item.questionId != null)
            : [],
          bookmarks: Array.isArray(u.bookmarks)
            ? u.bookmarks.filter((id) => id != null)
            : [],
        });
        if (Array.isArray(topics)) {
          setTopicsData(topics.filter((topic) => topic && typeof topic === "object" && (topic._id || topic.id)));
        }
        if (Array.isArray(perMonth?.solvedPerDay)) {
          setSolvedPerDay(perMonth.solvedPerDay.map((count) => Number(count) || 0));
        }
      } catch (e) {
        console.error("Dashboard load failed:", e);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  const topicById = useMemo(() => {
    const m = new Map();
    for (const t of topicsData) m.set(String(t._id || t.id), t);
    return m;
  }, [topicsData]);

  const completed = Array.isArray(userData?.completed) ? userData.completed : [];
  const problemTopics = useMemo(
    () => topicsData.filter((topic) => topic.kind !== "article"),
    [topicsData]
  );
  const problemIds = useMemo(
    () => new Set(problemTopics.map((topic) => String(topic._id || topic.id))),
    [problemTopics]
  );
  const completedIds = useMemo(
    () => new Set(completed
      .map((item) => String(item.questionId))
      .filter((id) => problemIds.has(id))),
    [completed, problemIds]
  );
  const solved = completedIds.size;
  const total = problemIds.size;
  const rate = total > 0 ? Math.round((solved / total) * 100) : 0;

  const streak = useMemo(() => {
    const days = new Set(completed
      .filter((item) => item.completedAt && !Number.isNaN(new Date(item.completedAt).getTime()))
      .map((item) => dayKey(item.completedAt)));
    let s = 0;
    const d = new Date();
    if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
    while (days.has(dayKey(d))) {
      s++;
      d.setDate(d.getDate() - 1);
    }
    return s;
  }, [completed]);

  const diffSplit = useMemo(() => {
    const split = { Easy: { solved: 0, total: 0 }, Medium: { solved: 0, total: 0 }, Hard: { solved: 0, total: 0 } };
    for (const t of problemTopics) {
      const d = t.difficulty;
      if (!split[d]) continue;
      split[d].total++;
      if (completedIds.has(String(t._id || t.id))) split[d].solved++;
    }
    return split;
  }, [problemTopics, completedIds]);

  const recent = useMemo(() => {
    return [...completed]
      .filter((item) => topicById.has(String(item.questionId)))
      .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
      .slice(0, 5)
      .map((item) => ({ ...item, topic: topicById.get(String(item.questionId)) }));
  }, [completed, topicById]);

  const saved = useMemo(() => {
    return (userData?.bookmarks || [])
      .map((id) => topicById.get(String(id)))
      .filter(Boolean)
      .slice(0, 5);
  }, [userData, topicById]);

  const upNext = useMemo(
    () => problemTopics.find((topic) => !completedIds.has(String(topic._id || topic.id))) || null,
    [problemTopics, completedIds]
  );

  const currentDate = new Date();
  const monthName = currentDate.toLocaleString("default", { month: "long" });
  const thisMonth = solvedPerDay.reduce((sum, count) => sum + (Number(count) || 0), 0);
  const activeDays = solvedPerDay.filter((count) => Number(count) > 0).length;
  const bestDayCount = solvedPerDay.reduce((best, count) => Math.max(best, Number(count) || 0), 0);
  const bestDay = bestDayCount ? solvedPerDay.findIndex((count) => Number(count) === bestDayCount) + 1 : null;
  const monthStartOffset = (new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay() + 6) % 7;
  const calendarWeekCount = Math.ceil((monthStartOffset + solvedPerDay.length) / 7);
  const activityCells = Array.from({ length: calendarWeekCount * 7 }, (_, index) => {
    const day = index - monthStartOffset + 1;
    const count = day > 0 && day <= solvedPerDay.length ? Number(solvedPerDay[day - 1]) || 0 : null;
    const level = count == null || count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
    return { day, count, level };
  });
  const firstName = (userData?.name || stored?.name || "coder").split("@")[0];

  const openTopic = (t) => {
    navigate(
      `/topics/${trackSlug(t.track)}/${topicSlug(t.name)}/${t._id || t.id}`
    );
  };

  if (!uid) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
        <p className="text-slate-600 dark:text-slate-300 mb-4">Log in to see your dashboard.</p>
        <Link
          to="/login"
          className="text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          Go to login →
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <DashboardSkeleton />
    );
  }

  return (
    <div className="ec-dashboard-content w-full space-y-5">
      {/* Greeting + streak */}
      <div className="ec-dashboard-greeting flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">
            {greeting()}, {firstName}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {solved === 0
              ? "Solve your first problem to start your streak."
              : `${solved} of ${total} problems solved — keep going.`}
          </p>
        </div>
        <div
          className={`px-4 py-2 rounded-full text-sm font-semibold ${
            streak > 0
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300"
              : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          }`}
        >
          {streak > 0 ? `🔥 ${streak}-day streak` : "No streak yet"}
        </div>
      </div>

      {/* Stat cards */}
      <div className="ec-dashboard-stats grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Solved", value: solved, sub: `of ${total} problems` },
          { label: "Completion", value: `${rate}%`, sub: "overall progress" },
          {
            label: "Saved",
            value: userData?.bookmarks?.length || 0,
            sub: "bookmarked",
          },
          {
            label: "This month",
            value: thisMonth,
            sub: `solved in ${monthName}`,
          },
        ].map((s) => (
          <div key={s.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {s.label}
            </p>
            <p className="text-3xl font-bold mt-1">{s.value}</p>
            <p className="text-xs text-slate-500 mt-1">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Progress + up next */}
      <div className="ec-dashboard-analysis grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="ec-dashboard-panel lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-semibold mb-1">Mastery by difficulty</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Share of solved problems per level
          </p>
          <div className="space-y-4">
            {["Easy", "Medium", "Hard"].map((lv) => {
              const s = diffSplit[lv];
              const pct =
                s.total > 0 ? Math.round((s.solved / s.total) * 100) : 0;
              return (
                <div key={lv}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className={`font-semibold ${difficultyColor(lv)}`}>
                      {lv}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {s.solved}/{s.total} · {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        lv === "Easy"
                          ? "bg-emerald-500 dark:bg-emerald-400"
                          : lv === "Medium"
                          ? "bg-amber-500 dark:bg-amber-400"
                          : "bg-rose-500 dark:bg-rose-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="ec-dashboard-next bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              Up next
            </p>
            {upNext ? (
              <>
                <h3 className="text-lg font-bold mt-2">{upNext.title}</h3>
                <p className={`text-sm font-semibold mt-1 ${difficultyColor(upNext.difficulty)}`}>
                  {upNext.difficulty}
                  <span className="text-slate-500 dark:text-slate-400 font-normal">
                    {" "}
                    · {upNext.name}
                  </span>
                </p>
              </>
            ) : (
              <h3 className="text-lg font-bold mt-2">
                Everything solved 🎉
              </h3>
            )}
          </div>
          {upNext ? (
            <button
              onClick={() => openTopic(upNext)}
              className="mt-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-4 rounded-lg text-sm"
            >
              Solve now →
            </button>
          ) : (
            <Link
              to="/topics"
              className="mt-4 text-center bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 font-semibold py-2 px-4 rounded-lg text-sm"
            >
              Browse topics
            </Link>
          )}
        </div>
      </div>

      {/* Activity */}
      <div className="ec-dashboard-activity bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="ec-activity-heading">
          <div>
            <span className="ec-activity-kicker">YOUR CONSISTENCY</span>
            <h3>Daily activity</h3>
            <p>Practice days in {monthName}</p>
          </div>
          <div className="ec-activity-total">
            <strong>{thisMonth}</strong>
            <span>solved this month</span>
          </div>
        </div>
        <div className="ec-activity-summary" aria-label={`${activeDays} active days${bestDay ? `, best day ${bestDay} with ${bestDayCount} solved` : ""}`}>
          <span><strong>{activeDays}</strong> active days</span>
          {bestDay && <span>Best day <strong>{bestDay}</strong><small> · {bestDayCount} solved</small></span>}
        </div>
        <div className="ec-activity-calendar-wrap">
          <div className="ec-activity-weekdays" aria-hidden="true">
            {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
          </div>
          <div className="ec-activity-calendar" style={{ "--activity-weeks": calendarWeekCount }} role="group" aria-label={`Daily solved problems in ${monthName}`}>
            {activityCells.map(({ day, count, level }, index) => count == null ? (
              <span key={`empty-${index}`} className="ec-activity-cell is-empty" aria-hidden="true" />
            ) : (
              <span key={day} role="img" className={`ec-activity-cell level-${level}`} title={`${monthName} ${day}: ${count} solved`} aria-label={`${monthName} ${day}: ${count} solved`}>
                {day}
              </span>
            ))}
          </div>
          <div className="ec-activity-legend" aria-hidden="true">
            <span>Less</span><i className="level-0" /><i className="level-1" /><i className="level-2" /><i className="level-3" /><i className="level-4" /><span>More</span>
          </div>
        </div>
      </div>

      {/* Recent + saved */}
      <div className="ec-dashboard-lists grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="ec-dashboard-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-semibold mb-3">Recently solved</h3>
          {recent.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Nothing yet — your solves will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-700">
              {recent.map((r) => (
                <li key={r.id || r.questionId} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    onClick={() => r.topic && openTopic(r.topic)}
                    className="text-sm text-left hover:text-emerald-700 dark:hover:text-emerald-300 truncate"
                  >
                    {r.topic?.title || r.questionId}
                  </button>
                  {r.topic?.difficulty && (
                    <span className={`shrink-0 text-xs font-semibold ${difficultyColor(r.topic.difficulty)}`}>
                      {r.topic.difficulty}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ec-dashboard-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-semibold mb-3">Saved for later</h3>
          {saved.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No bookmarks — tap ☆ on any guide or problem to park it here.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-700">
              {saved.map((t) => (
                <li key={t._id || t.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    onClick={() => openTopic(t)}
                    className="text-sm text-left hover:text-emerald-700 dark:hover:text-emerald-300 truncate"
                  >
                    {t.title}
                  </button>
                  {t.difficulty && (
                    <span className={`shrink-0 text-xs font-semibold ${difficultyColor(t.difficulty)}`}>
                      {t.difficulty}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
