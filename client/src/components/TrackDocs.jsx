import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { logOut } from "../store/userSlice";
import ArticleView from "./ArticleView";
import useBookmarks from "../hooks/useBookmarks";
import fetchUserByid from "../utils/fetchUserById";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { toast } from "../utils/toast";
import { fetchTopicById } from "../utils/api";
import { trackSlug } from "../utils/slug";
import { ArticlePageSkeleton } from "./LoadingSkeletons";
import "./TrackDocs.css";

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
  Math.min(440, Math.max(260, Math.min(width, window.innerWidth * 0.42)));

const SHORTCUTS = [
  ["J / K", "Next / previous guide"],
  ["D", "Mark the guide done or not done"],
  ["B", "Bookmark the guide"],
  ["/", "Search guides"],
  ["?", "This shortcut sheet"],
  ["Z", "Zen mode"],
  ["Esc", "Close search, sidebar or zen mode"],
];

const TrackDocs = ({ groups = [], initialId = null, trackTitle = "", topicCount = 0, guideCount = 0 }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isBookmarked, toggle } = useBookmarks();
  const sortedGroups = groups;

  // Drop any stale/expired session first so the login page stays visible
  // instead of bouncing straight back to the homepage.
  const goToLogin = ({ expired = false } = {}) => {
    dispatch(logOut());
    if (expired) {
      toast("Session expired. Please log in again.", { tone: "error" });
    }
    navigate("/login", {
      state: { from: window.location.pathname + window.location.search },
    });
  };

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
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [articleLoading, setArticleLoading] = useState(false);
  const [articleLoadAttempt, setArticleLoadAttempt] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const navRef = useRef(null);
  const searchRef = useRef(null);
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("eatcode-docs-sidebar-width"));
      return clampWidth(Number.isFinite(saved) && saved > 0 ? Math.max(saved, 260) : 280);
    } catch {
      return clampWidth(280);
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
  // Accordion navigation: only one topic can be expanded at a time.
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(GROUPS_KEY) || "[]");
      const lastOpen = Array.isArray(raw) ? raw[raw.length - 1] : null;
      return new Set(lastOpen ? [lastOpen] : []);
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

  useEffect(() => {
    if (!selectedKey) {
      setSelectedArticle(null);
      return undefined;
    }
    let active = true;
    setSelectedArticle(null);
    setArticleLoading(true);
    fetchTopicById(selectedKey)
      .then((article) => { if (active) setSelectedArticle(article); })
      .catch((error) => {
        if (active) {
          console.error("Failed to load article:", error);
          setSelectedArticle(null);
        }
      })
      .finally(() => { if (active) setArticleLoading(false); });
    return () => { active = false; };
  }, [selectedKey, articleLoadAttempt]);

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
    setOpenGroups((previous) =>
      previous.size === 1 && previous.has(groupName)
        ? previous
        : new Set([groupName])
    );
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

  const toggleGroup = (name) => {
    setOpenGroups((previous) =>
      previous.has(name) ? new Set() : new Set([name])
    );
  };

  const choose = (id) => {
    setSelectedId(id);
    setMobileOpen(false);
    // Switching guides does not change the route, so reset the scroll here.
    window.scrollTo(0, 0);
  };

  // Keep the active guide visible by scrolling only the sidebar list.
  // scrollIntoView() can also scroll outer ancestors (including the document),
  // which makes opening an article unexpectedly jump the whole page.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !selectedKey) return;

    const node = nav.querySelector(`[data-guide-id="${selectedKey}"]`);
    if (!node) return;

    const navRect = nav.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();

    if (nodeRect.top < navRect.top) {
      nav.scrollTop -= navRect.top - nodeRect.top;
    } else if (nodeRect.bottom > navRect.bottom) {
      nav.scrollTop += nodeRect.bottom - navRect.bottom;
    }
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
      goToLogin({ expired: result.reason === "request_failed" });
    } else if (result?.ok) {
      toast(result.saved ? "Bookmarked" : "Bookmark removed", {
        actionLabel: "Undo",
        onAction: () => toggleArticleBookmark(id),
      });
    } else {
      toast("Could not update bookmark. Please try again.", { tone: "error" });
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
      goToLogin();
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
      if (error.response?.status === 401) {
        goToLogin({ expired: true });
      } else {
        toast("Could not update progress. Please try again.", {
          tone: "error",
        });
      }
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

  // Track / topic / guide hierarchy. On desktop it sits above the sidebar
  // card inside the same sticky rail, so the space above the sidebar stays
  // occupied while the article scrolls.
  const displayTrack =
    groups[0]?.items?.[0]?.track || trackTitle || "Learning track";
  const hierarchy = (
    <nav className="ec-rd-hierarchy" aria-label="Guide hierarchy">
      <Link
        to={`/topics/${trackSlug(trackTitle || displayTrack)}`}
        className="ec-rd-hierarchy-track"
      >
        {displayTrack}
      </Link>
      <span className="ec-rd-hierarchy-sep" aria-hidden="true">/</span>
      <span className="ec-rd-hierarchy-group" title={selected.group}>
        {selected.group}
      </span>
      <span className="ec-rd-hierarchy-sep" aria-hidden="true">/</span>
      <span
        className="ec-rd-hierarchy-current"
        aria-current="page"
        title={selected.title}
      >
        {selected.title}
      </span>
    </nav>
  );

  const sidebar = (
    <div className="ec-rd-sidebar-inner flex h-full min-h-0 flex-col pt-[4rem] text-[0.8125rem] lg:pt-0">
      <div className="ec-rd-sidebar-head shrink-0 px-4 pb-3 pt-3">
        <div className="mb-4 flex items-center justify-between">
          <Link to="/topics" className="ec-reader-back-link"><span aria-hidden="true">←</span> All tracks</Link>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={() => setShowHelp(true)} className="ec-rd-icon-btn flex h-7 w-7 items-center justify-center rounded-lg text-xs transition">?</button>
            <button type="button" aria-label="Close topics" onClick={() => setMobileOpen(false)} className="ec-rd-icon-btn flex h-7 w-7 items-center justify-center rounded-lg text-xs transition lg:hidden">✕</button>
            <button type="button" aria-label="Collapse topics sidebar" title="Collapse sidebar" onClick={() => setCollapsed(true)} className="ec-rd-icon-btn hidden h-7 w-7 items-center justify-center rounded-lg text-xs transition lg:flex">«</button>
          </div>
        </div>
        <div className="ec-rd-track">
          <span className="ec-rd-track-kicker">TRACK</span>
          <h2 className="ec-rd-track-title" title={trackTitle}>{trackTitle}</h2>
          <p className="ec-rd-track-meta">{topicCount} topics · {guideCount} guides</p>
        </div>
        <div className="ec-rd-progress">
          <div className="ec-rd-progress-row">
            <span>Your progress</span>
            <strong className="tabular-nums">{doneCount}/{all.length}</strong>
          </div>
          <div className="ec-rd-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={donePercent} aria-label="Track progress">
            <div className="ec-rd-progress-fill" style={{ width: `${donePercent}%` }} />
          </div>
        </div>
      </div>
      <div className="ec-rd-sidebar-search shrink-0 px-4 pb-3">
        <div className="relative">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search topics and guides..." className="w-full rounded-xl border py-2.5 pl-9 pr-3 text-[0.75rem] focus:outline-none focus:ring-2" />
        </div>
      </div>
      <div className="ec-rd-divider mx-4 h-px shrink-0" />
      <nav
        ref={navRef}
        className="ec-reader-sidebar-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-8 pt-3"
        aria-label="Guide topics"
      >
        {visibleGroups.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No guides match “{query}”.
          </p>
        ) : (
          visibleGroups.map((group, groupIndex) => {
            const expanded =
              Boolean(query) ||
              group.name === selected.group ||
              openGroups.has(group.name);
            const groupActive = group.name === selected.group;
            return (
              <section key={group.name} className="ec-rd-group mb-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.name)}
                  aria-expanded={expanded}
                  className={`ec-rd-group-btn flex w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-[0.78rem] transition ${groupActive ? "is-active" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span aria-hidden="true" className="ec-rd-group-index shrink-0 text-[0.7rem] tabular-nums">
                      {groupIndex + 1}
                    </span>
                    <span className="min-w-0 flex-1 whitespace-normal break-words [overflow-wrap:anywhere]">{group.name}</span>
                  </span>
                  <span className="ec-rd-group-count shrink-0 text-[0.7rem] tabular-nums">
                    {group.items.length}
                  </span>
                </button>

                {expanded && (
                  <div className="ec-rd-items ml-3 mt-0.5 space-y-0.5 pb-1 pl-2">
                    {group.items.map((item, index) => {
                      const id = item._id || item.id;
                      const active = (selected._id || selected.id) === id;
                      const saved = isBookmarked(id);
                      const done = completedIds.has(id);
                      const progress = progressById[id];
                      const hasProgress =
                        progress && progress.percent > 0 && progress.percent <= 100;
                      const revealOnHover =
                        "ec-rd-row-action transition-opacity duration-150 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100";
                      return (
                        <div
                          key={id}
                          data-guide-id={id}
                          data-active={active ? "true" : undefined}
                          className={`ec-rd-item group relative flex min-w-0 items-start rounded-lg transition-colors ${active ? "is-active" : ""}`}
                        >
                          <button
                            type="button"
                            onClick={() => choose(id)}
                            aria-current={active ? "page" : undefined}
                            className="ec-rd-item-btn flex min-w-0 flex-1 items-start gap-1.5 rounded-lg px-2 py-2 text-left text-[0.75rem] leading-snug"
                          >
                            {group.items.length > 1 && (
                              <span className={`ec-rd-item-index min-w-4 shrink-0 text-right text-[0.6875rem] font-medium tabular-nums ${revealOnHover}`}>
                                {index + 1}.
                              </span>
                            )}
                            <span className="min-w-0 flex-1 whitespace-normal break-words [overflow-wrap:anywhere]">
                              {item.title}
                            </span>
                          </button>
                          {hasProgress && (
                            <span className={`ec-rd-progress-badge ml-1 shrink-0 self-center rounded-full px-1.5 py-0.5 text-[0.625rem] font-semibold tabular-nums ${revealOnHover}`}>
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
                            className={`ec-rd-item-action shrink-0 self-center rounded-md p-1.5 text-[0.875rem] leading-none transition ${
                              done ? "is-done" : ""
                            } ${revealOnHover}`}
                          >
                            {done ? "✓" : "○"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleArticleBookmark(id)}
                            title={saved ? "Remove bookmark" : "Bookmark this guide"}
                            aria-label={saved ? "Remove bookmark" : "Bookmark this guide"}
                            aria-pressed={saved}
                            className={`ec-rd-item-action mr-1 shrink-0 self-center rounded-md p-1.5 text-[0.9375rem] leading-none transition ${
                              saved ? "is-saved" : ""
                            } ${revealOnHover}`}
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
      className={`ec-reader-layout flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-0 ${collapsed ? "is-sidebar-collapsed" : ""}`}
      style={{ "--sidebar-w": `${sidebarWidth}px`, gridTemplateColumns: collapsed ? "minmax(0, 1fr)" : `${sidebarWidth}px minmax(0, 1fr)` }}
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

      <div className={`ec-rd-rail ${collapsed ? "is-collapsed" : ""}`}>
        {hierarchy}
        <aside
          data-docs-sidebar
          className={`ec-reader-sidebar fixed inset-y-0 left-0 z-50 w-[min(88vw,360px)] overflow-y-auto overscroll-contain transform bg-white shadow-xl transition-transform duration-200 dark:bg-slate-900 lg:relative lg:z-auto lg:flex-col lg:w-[var(--sidebar-w)] lg:translate-x-0 lg:overflow-hidden lg:rounded-2xl lg:shadow-none ${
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
            <span className="ec-rd-resize-handle absolute right-1 top-1/2 h-12 w-1 -translate-y-1/2 rounded-full transition-colors" />
          </div>
        </aside>
      </div>

      <div
        data-docs-main
        className="ec-reader-main min-w-0"
        style={{ "--reader-sidebar-width": collapsed ? "0px" : `${sidebarWidth}px` }}
      >
        <div className="ec-rd-inline-hierarchy">{hierarchy}</div>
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
        {selectedArticle &&
        String(selectedArticle._id || selectedArticle.id) === String(selectedKey) ? (
          <ArticleView
            key={selectedKey}
            data={selectedArticle}
            lessonIndex={selectedIndex + 1}
            lessonTotal={all.length}
            bookmarked={isBookmarked(selected._id || selected.id)}
            onToggleBookmark={toggleArticleBookmark}
          />
        ) : articleLoading ? (
          <ArticlePageSkeleton />
        ) : (
          <div
            className="flex min-h-[40vh] items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
            role="status"
          >
            <div className="text-center">
              <p>Unable to load this guide.</p>
              <button
                type="button"
                onClick={() => setArticleLoadAttempt((attempt) => attempt + 1)}
                className="mt-2 text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Try again
              </button>
            </div>
          </div>
        )}
        {all.length > 1 && (
          <nav
            className="ec-reader-pager"
            aria-label="Guide navigation"
          >
            <button
              type="button"
              onClick={() =>
                prevItem && choose(prevItem._id || prevItem.id)
              }
              disabled={!prevItem}
              title={prevItem?.title}
              className="ec-reader-pager-card is-prev"
            >
              <span className="ec-reader-pager-label"><span aria-hidden="true">←</span> Previous</span>
              <span className="ec-reader-pager-title">{prevItem ? prevItem.title : "Previous guide"}</span>
            </button>
            <span className="sr-only">
              Lesson {Math.max(1, selectedIndex + 1)} of {all.length}
            </span>
            <button
              type="button"
              onClick={() =>
                nextItem && choose(nextItem._id || nextItem.id)
              }
              disabled={!nextItem}
              title={nextItem?.title}
              className="ec-reader-pager-card is-next"
            >
              <span className="ec-reader-pager-label">Next <span aria-hidden="true">→</span></span>
              <span className="ec-reader-pager-title">{nextItem ? nextItem.title : "Next guide"}</span>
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
