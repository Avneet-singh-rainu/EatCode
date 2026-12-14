import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ArticleView from "./ArticleView";
import useBookmarks from "../hooks/useBookmarks";
import fetchUserByid from "../utils/fetchUserById";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { toast } from "../utils/toast";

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

// ArticleView announces a completion toggle so the sidebar tick updates without
// a refetch. Name kept in one place for both sides.
const COMPLETED_EVENT = "eatcode:completed";
const GROUPS_KEY = "eatcode-docs-groups";
const LAST_GUIDE_PREFIX = "eatcode-last-guide:";
const PROGRESS_PREFIX = "eatcode-progress:";

const readProgressFor = (id) => {
  try {
    const raw = localStorage.getItem(`${PROGRESS_PREFIX}${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const percent = Number(parsed?.percent);
    if (!Number.isFinite(percent)) return null;
    return { percent, updatedAt: parsed.updatedAt || "" };
  } catch {
    return null;
  }
};

// Docs layout for article tracks: organised, collapsible topic sidebar + article.
// groups: [{ name, items: [{...article}] }]
const clampWidth = (width) =>
  Math.min(320, Math.max(230, Math.min(width, window.innerWidth * 0.32)));

const SHORTCUTS = [
  ["J / K", "Next / previous guide"],
  ["D", "Mark the guide done or not done"],
  ["B", "Bookmark the guide"],
  ["/", "Search guides"],
  ["?", "This shortcut sheet"],
  ["Z", "Zen mode"],
  ["Esc", "Close search, sidebar or zen mode"],
];

const TrackDocs = ({ groups = [], initialId = null }) => {
  const navigate = useNavigate();
  const { isBookmarked, toggle } = useBookmarks();
  const sortedGroups = useMemo(
    () => [...groups].sort((a, b) => a.name.localeCompare(b.name)),
    [groups]
  );

  const all = useMemo(
    () =>
      sortedGroups.flatMap((g) =>
        g.items.map((a) => ({ ...a, group: g.name }))
      ),
    [sortedGroups]
  );

  const trackKey = groups[0]?.items?.[0]?.track || "";
  const initialSelection = useMemo(() => {
    if (initialId) return String(initialId);
    if (!trackKey) return null;
    try {
      return localStorage.getItem(`${LAST_GUIDE_PREFIX}${trackKey}`);
    } catch {
      return null;
    }
  }, [initialId, trackKey]);

  const [selectedId, setSelectedId] = useState(initialSelection);
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [completedIds, setCompletedIds] = useState(() => new Set());
  const [progressById, setProgressById] = useState({});
  const [showHelp, setShowHelp] = useState(false);
  const navRef = useRef(null);
  const searchRef = useRef(null);
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("eatcode-docs-sidebar-width"));
      return clampWidth(Number.isFinite(saved) && saved > 0 ? saved : 272);
    } catch {
      return clampWidth(272);
    }
  });
  // Desktop users can fold the sidebar away; the choice is remembered.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("eatcode-docs-sidebar") === "collapsed";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "eatcode-docs-sidebar",
        collapsed ? "collapsed" : "open"
      );
    } catch {
      // Storage can be unavailable in private/incognito contexts.
    }
  }, [collapsed]);

  // Remember a dragged sidebar width; first visit opens at full width.
  useEffect(() => {
    try {
      localStorage.setItem(
        "eatcode-docs-sidebar-width",
        String(Math.round(sidebarWidth))
      );
    } catch {
      // Storage can be unavailable in private/incognito contexts.
    }
  }, [sidebarWidth]);

  // Every group starts collapsed unless the reader expanded it before. Tap a
  // group name to toggle it.
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(GROUPS_KEY) || "[]");
      return new Set(Array.isArray(raw) ? raw : []);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(GROUPS_KEY, JSON.stringify([...openGroups]));
    } catch {
      // Storage can be unavailable in private/incognito contexts.
    }
  }, [openGroups]);

  useEffect(() => {
    const onResize = () => setSidebarWidth((width) => clampWidth(width));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Completed guides mirror the article header tick: the same completion rows
  // the dashboard and solved filter use, loaded once per track page.
  useEffect(() => {
    const stored = getStoredUser();
    const uid = stored?._id || stored?.id;
    if (!uid) {
      setCompletedIds(new Set());
      return undefined;
    }
    let cancelled = false;
    fetchUserByid(uid)
      .then((user) => {
        if (cancelled || !user) return;
        setCompletedIds(new Set((user.completed || []).map((c) => c.questionId)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onCompleted = (event) => {
      const id = event.detail?.id;
      if (!id) return;
      setCompletedIds((previous) => {
        const next = new Set(previous);
        if (event.detail?.done) next.add(id);
        else next.delete(id);
        return next;
      });
    };
    window.addEventListener(COMPLETED_EVENT, onCompleted);
    return () => window.removeEventListener(COMPLETED_EVENT, onCompleted);
  }, []);

  const selected =
    all.find((a) => (a._id || a.id) === selectedId) || all[0] || null;
  const selectedKey = selected ? selected._id || selected.id : null;
  const selectedIndex = all.findIndex(
    (a) => (a._id || a.id) === selectedKey
  );

  // Palette links arrive as `initialId`; follow them even if the viewer is
  // already on this track.
  useEffect(() => {
    if (initialId) setSelectedId(String(initialId));
  }, [initialId]);

  // Remember the last guide read per track so returning to a track reopens it.
  useEffect(() => {
    if (!trackKey || !selectedKey) return;
    try {
      localStorage.setItem(`${LAST_GUIDE_PREFIX}${trackKey}`, String(selectedKey));
    } catch {
      // Storage can be unavailable in private/incognito contexts.
    }
  }, [trackKey, selectedKey]);

  // Reading percentages for the menu come from the same local copies the
  // article writes, refreshed whenever the guide list changes.
  useEffect(() => {
    const next = {};
    all.forEach((item) => {
      const id = item._id || item.id;
      const saved = readProgressFor(id);
      if (saved) next[id] = saved;
    });
    setProgressById(next);
  }, [all]);

  useEffect(() => {
    const onProgress = (event) => {
      const { id, percent, updatedAt } = event.detail || {};
      const value = Number(percent);
      if (!id || !Number.isFinite(value)) return;
      setProgressById((previous) => ({
        ...previous,
        [id]: { percent: value, updatedAt: updatedAt || "" },
      }));
    };
    window.addEventListener("eatcode:progress", onProgress);
    return () => window.removeEventListener("eatcode:progress", onProgress);
  }, []);

  // Keep the active article's group open in the sidebar.
  useEffect(() => {
    const groupName = selected?.group;
    if (!groupName) return;
    setOpenGroups((previous) => {
      if (previous.has(groupName)) return previous;
      const next = new Set(previous);
      next.add(groupName);
      return next;
    });
  }, [selected?.group]);

  const visibleGroups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return sortedGroups;
    return sortedGroups
      .map((g) => ({
        ...g,
        items: g.items.filter((a) =>
          `${g.name} ${a.title || ""} ${(a.tags || []).join(" ")}`
            .toLowerCase()
            .includes(needle)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [sortedGroups, query]);

  const doneCount = useMemo(
    () => all.filter((a) => completedIds.has(a._id || a.id)).length,
    [all, completedIds]
  );
  const donePercent = all.length
    ? Math.round((doneCount / all.length) * 100)
    : 0;

  // Up to three guides the reader has started but not finished.
  const continueItems = useMemo(
    () =>
      all
        .map((item) => {
          const id = item._id || item.id;
          const progress = progressById[id];
          if (!progress) return null;
          const percent = Math.round(progress.percent);
          if (percent <= 0 || percent >= 100) return null;
          return { id, item, percent, updatedAt: progress.updatedAt || "" };
        })
        .filter(Boolean)
        .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
        .slice(0, 3),
    [all, progressById]
  );

  const toggleGroup = (name) => {
    setOpenGroups((previous) => {
      const next = new Set(previous);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const choose = (id) => {
    setSelectedId(id);
    setMobileOpen(false);
    // Switching guides does not change the route, so reset the scroll here.
    window.scrollTo(0, 0);
  };

  // Keep the current guide visible when the menu opens or a shortcut moves to
  // the next one.
  useEffect(() => {
    if (!selectedKey) return;
    const node = navRef.current?.querySelector(
      `[data-guide-id="${selectedKey}"]`
    );
    node?.scrollIntoView({ block: "nearest" });
  }, [selectedKey, openGroups, query]);

  // Keyboard reading: J/K navigate, D ticks, B bookmarks, / searches, ? opens
  // the shortcut sheet. Ignored while typing in a field.
  useEffect(() => {
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (typing) {
        if (event.key === "Escape") target.blur();
        return;
      }

      const index = all.findIndex((a) => (a._id || a.id) === selectedKey);
      const idAt = (position) => {
        const item = all[position];
        return item ? item._id || item.id : null;
      };

      if (event.key === "j") {
        event.preventDefault();
        const id = idAt(Math.min(all.length - 1, index + 1));
        if (id && id !== selectedKey) choose(id);
      } else if (event.key === "k") {
        event.preventDefault();
        const id = idAt(Math.max(0, index - 1));
        if (id && id !== selectedKey) choose(id);
      } else if (event.key === "d") {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("eatcode:toggle-done"));
      } else if (event.key === "b") {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("eatcode:toggle-bookmark"));
      } else if (event.key === "/") {
        event.preventDefault();
        if (window.innerWidth < 1024) setMobileOpen(true);
        setCollapsed(false);
        window.setTimeout(() => searchRef.current?.focus(), 60);
      } else if (event.key === "?") {
        event.preventDefault();
        setShowHelp((previous) => !previous);
      } else if (event.key === "Escape") {
        setShowHelp(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [all, selectedKey, choose, setCollapsed]);

  const toggleArticleBookmark = async (id) => {
    const result = await toggle(id);
    if (result?.needsLogin) {
      navigate("/login");
    } else if (result?.ok) {
      toast(result.saved ? "Bookmarked" : "Bookmark removed", {
        actionLabel: "Undo",
        onAction: () => toggleArticleBookmark(id),
      });
    }
    return result;
  };

  // The star keeps the bookmark set in TrackDocs; done marks live on the user
  // record, so the sidebar writes them directly and announces the change so
  // the open article's header tick follows along.
  const markArticleDone = async (id, next) => {
    const stored = getStoredUser();
    const uid = stored?._id || stored?.id;
    if (!uid) {
      navigate("/login");
      return;
    }
    const announce = (done) =>
      window.dispatchEvent(
        new CustomEvent(COMPLETED_EVENT, { detail: { id, done } })
      );
    announce(next);
    try {
      await api.put(`${API_BASE}/user/${uid}/complete/${id}`);
      toast(next ? "Marked as done" : "Marked as not done", {
        actionLabel: "Undo",
        onAction: () => markArticleDone(id, !next),
      });
    } catch (error) {
      announce(!next);
      if (error.response?.status === 401) navigate("/login");
    }
  };

  const startResize = (event) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = sidebarWidth;
    const onMove = (moveEvent) => {
      const next = startWidth + moveEvent.clientX - startX;
      setSidebarWidth(clampWidth(next));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  if (!selected) {
    return (
      <p className="py-10 text-center text-slate-500 dark:text-slate-400">
        No guides yet — check back soon.
      </p>
    );
  }

  const prevItem = selectedIndex > 0 ? all[selectedIndex - 1] : null;
  const nextItem =
    selectedIndex >= 0 && selectedIndex < all.length - 1
      ? all[selectedIndex + 1]
      : null;

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col pt-[4rem] text-sm">
      <div className="shrink-0 px-3 pb-2 pt-2">
        <div className="flex items-center justify-between gap-2">
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[0.6875rem] font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {all.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              onClick={() => setShowHelp(true)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[0.6875rem] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              ?
            </button>
            <button
              type="button"
              aria-label="Close topics"
              onClick={() => setMobileOpen(false)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[0.6875rem] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:hidden"
            >
              ✕
            </button>
            <button
              type="button"
              aria-label="Collapse topics sidebar"
              title="Collapse sidebar"
              onClick={() => setCollapsed(true)}
              className="hidden h-6 w-6 items-center justify-center rounded-full text-[0.6875rem] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:flex"
            >
              «
            </button>
          </div>
        </div>
        <div className="mt-2 relative">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search guides..."
            className="w-full rounded-full border border-transparent bg-slate-100 py-2 pl-9 pr-3 text-[0.875rem] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-400"
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[0.6875rem] text-slate-500 dark:text-slate-400">
          <span className="shrink-0 tabular-nums">
            {doneCount}/{all.length} done
          </span>
          <span className="shrink-0 tabular-nums">{donePercent}%</span>
        </div>
      </div>

      <nav
        ref={navRef}
        className="min-h-0 flex-1 overflow-y-auto px-2 py-2"
        aria-label="Guide topics"
      >
        {!query && continueItems.length > 0 && (
          <section className="mb-3.5">
            <p className="px-2.5 pb-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              Continue reading
            </p>
            {continueItems.map(({ id, item, percent }) => (
              <button
                key={id}
                type="button"
                onClick={() => choose(id)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[0.75rem] text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
              >
                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                <span className="shrink-0 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {percent}%
                </span>
              </button>
            ))}
          </section>
        )}
        {visibleGroups.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No guides match “{query}”.
          </p>
        ) : (
          visibleGroups.map((group) => {
            const expanded =
              Boolean(query) ||
              group.name === selected.group ||
              openGroups.has(group.name);
            return (
              <section key={group.name} className="mb-3.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.name)}
                  aria-expanded={expanded}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[0.8125rem] font-medium tracking-normal text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`inline-block shrink-0 text-[0.625rem] leading-none text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
                        expanded ? "rotate-90" : ""
                      }`}
                    >
                      ▸
                    </span>
                    <span className="min-w-0 break-words">{group.name}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[0.6875rem] font-medium tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {group.items.length}
                  </span>
                </button>

                {expanded && (
                  <div className="ml-3 mt-1 space-y-0.5 border-l border-slate-200/80 pl-2 dark:border-slate-700/60">
                    {group.items.map((item, index) => {
                      const id = item._id || item.id;
                      const active = (selected._id || selected.id) === id;
                      const saved = isBookmarked(id);
                      const done = completedIds.has(id);
                      const progress = progressById[id];
                      const partial =
                        progress && progress.percent > 0 && progress.percent < 100;
                      return (
                        <div
                          key={id}
                          data-guide-id={id}
                          className={`group relative flex items-center rounded-lg transition-colors ${
                            active
                              ? "bg-emerald-50 dark:bg-emerald-950/50"
                              : "hover:bg-slate-100/80 dark:hover:bg-slate-800/70"
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-emerald-500"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => choose(id)}
                            aria-current={active ? "page" : undefined}
                            className={`flex min-w-0 flex-1 items-baseline gap-2 rounded-lg px-2.5 py-2 text-left text-[0.875rem] leading-relaxed ${
                              active
                                ? "font-medium text-emerald-900 dark:text-emerald-200"
                                : "font-normal text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            {group.items.length > 1 && (
                              <span className="min-w-4 shrink-0 text-right text-[0.6875rem] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                                {index + 1}.
                              </span>
                            )}
                            <span className="min-w-0 break-words whitespace-normal">
                              {item.title}
                            </span>
                          </button>
                          {partial && (
                            <span className="ml-1 shrink-0 self-center rounded-full bg-emerald-50 px-1.5 py-0.5 text-[0.625rem] font-semibold tabular-nums text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {Math.round(progress.percent)}%
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => markArticleDone(id, !done)}
                            title={done ? "Mark as not done" : "Mark as done"}
                            aria-label={
                              done ? "Mark as not done" : "Mark as done"
                            }
                            aria-pressed={done}
                            className={`shrink-0 self-center rounded-md p-1.5 text-[0.875rem] leading-none transition ${
                              done
                                ? "text-emerald-600 opacity-100 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                                : "text-slate-300 opacity-40 hover:text-emerald-600 focus:opacity-100 group-hover:opacity-100 dark:text-slate-600 dark:hover:text-emerald-400 lg:opacity-0 lg:group-hover:opacity-100"
                            }`}
                          >
                            {done ? "✓" : "○"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleArticleBookmark(id)}
                            title={saved ? "Remove bookmark" : "Bookmark this guide"}
                            aria-label={saved ? "Remove bookmark" : "Bookmark this guide"}
                            aria-pressed={saved}
                            className={`mr-1 shrink-0 self-center rounded-md p-1.5 text-[0.9375rem] leading-none transition ${
                              saved
                                ? "text-amber-500 opacity-100 hover:text-amber-600"
                                : "text-slate-300 opacity-40 hover:text-amber-500 focus:opacity-100 group-hover:opacity-100 dark:text-slate-600 dark:hover:text-amber-400 lg:opacity-0 lg:group-hover:opacity-100"
                            }`}
                          >
                            {saved ? "★" : "☆"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        )}
      </nav>
    </div>
  );

  return (
    <div
      className="ec-reader-layout flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-0"
      style={{ "--sidebar-w": `${sidebarWidth}px` }}
    >
      {!mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open topics"
          data-docs-chrome
          className="sticky top-[2.75rem] z-30 flex w-fit items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
        >
          ☰ Topics
        </button>
      )}

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        data-docs-sidebar
        className={`ec-reader-sidebar fixed inset-y-0 left-0 z-50 w-full transform bg-white shadow-xl transition-transform duration-200 dark:bg-slate-900 lg:fixed lg:top-0 lg:z-auto lg:h-screen lg:max-h-screen lg:flex-col lg:w-[var(--sidebar-w)] lg:translate-x-0 lg:overflow-hidden lg:rounded-2xl lg:shadow-none ${
          collapsed ? "lg:hidden" : "lg:flex"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {sidebar}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Drag to resize topics sidebar"
          title="Drag to resize"
          onPointerDown={startResize}
          className="group absolute right-1 top-0 hidden h-full w-1 cursor-col-resize touch-none lg:block"
        >
          <span className="absolute right-1 top-1/2 h-12 w-1 -translate-y-1/2 rounded-full bg-slate-300/60 transition-colors group-hover:bg-emerald-500 dark:bg-slate-600/60 dark:group-hover:bg-emerald-500" />
        </div>
      </aside>

      <div
        data-docs-main
        className="ec-reader-main min-w-0 flex-1"
        style={{ marginLeft: !collapsed ? `${sidebarWidth}px` : 0 }}
      >
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Show topics sidebar"
            aria-expanded="false"
            data-docs-chrome
            className="mb-2 hidden w-fit items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:sticky lg:top-[2.75rem] lg:z-30 lg:flex"
          >
            ☰ Topics
          </button>
        )}
        <ArticleView
          data={selected}
          bookmarked={isBookmarked(selected._id || selected.id)}
          onToggleBookmark={toggleArticleBookmark}
        />
        {all.length > 1 && (
          <nav
            className="mt-3 flex items-center gap-2"
            aria-label="Guide navigation"
          >
            <button
              type="button"
              onClick={() =>
                prevItem && choose(prevItem._id || prevItem.id)
              }
              disabled={!prevItem}
              title={prevItem?.title}
              className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
            >
              <span aria-hidden="true">←</span>
              <span className="truncate">
                {prevItem ? prevItem.title : "Previous"}
              </span>
            </button>
            <span className="shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {Math.max(1, selectedIndex + 1)} / {all.length}
            </span>
            <button
              type="button"
              onClick={() =>
                nextItem && choose(nextItem._id || nextItem.id)
              }
              disabled={!nextItem}
              title={nextItem?.title}
              className="flex min-w-0 flex-1 items-center justify-end gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-right text-sm text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
            >
              <span className="truncate">
                {nextItem ? nextItem.title : "Next"}
              </span>
              <span aria-hidden="true">→</span>
            </button>
          </nav>
        )}
      </div>

      {showHelp && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowHelp(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Keyboard shortcuts
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowHelp(false)}
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>
            <dl className="mt-3 space-y-1.5">
              {SHORTCUTS.map(([keys, label]) => (
                <div
                  key={keys}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <dt>
                    <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {keys}
                    </kbd>
                  </dt>
                  <dd className="text-right text-slate-600 dark:text-slate-300">
                    {label}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Shortcuts are off while typing in a field.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackDocs;
