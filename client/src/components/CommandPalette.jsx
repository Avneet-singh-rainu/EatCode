import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchTopicSummaries, fetchTracks } from "../utils/api";
import { topicSlug, trackSlug } from "../utils/slug";

const RECENTS_KEY = "eatcode-palette-recents";
const MAX_RECENTS = 5;
const MAX_RESULTS = 40;

const PAGES = [
  { label: "Home", hint: "Dashboard and streaks", to: "/" },
  { label: "Explore tracks", hint: "All DSA and AI tracks", to: "/topics" },
  { label: "Settings", hint: "Theme, text size, reading", to: "/settings" },
  { label: "Profile", hint: "Your account and progress", to: "/profile" },
  { label: "About", hint: "What EatCode is", to: "/about" },
  { label: "Contact", hint: "Get in touch", to: "/contact" },
];

const readRecents = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeRecents = (items) => {
  try {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(items));
  } catch {
    // storage may be unavailable
  }
};

const matches = (item, needle) =>
  `${item.label} ${item.hint || ""}`.toLowerCase().includes(needle);

// Ctrl/Cmd+K jump box: pages, tracks, guides and problems in one list, plus
// whatever you opened last. Everything is fetched once per session and cached.
const CommandPalette = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [catalogue, setCatalogue] = useState(null);
  const [recents, setRecents] = useState(readRecents);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const loadingRef = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const openPalette = () => setOpen(true);
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((previous) => !previous);
      }
    };
    window.addEventListener("eatcode:palette-open", openPalette);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("eatcode:palette-open", openPalette);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setActive(0);
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open || catalogue || loadingRef.current) return;
    loadingRef.current = true;
    let cancelled = false;
    Promise.all([fetchTracks(), fetchTopicSummaries()])
      .then(([tracks, topics]) => {
        if (cancelled) return;
        setCatalogue({
          tracks: Array.isArray(tracks) ? tracks : [],
          topics: Array.isArray(topics) ? topics : [],
        });
      })
      .catch(() => {})
      .finally(() => {
        loadingRef.current = false;
      });
    return () => {
      cancelled = true;
    };
  }, [open, catalogue]);

  const items = useMemo(() => {
    const pages = PAGES.map((page) => ({
      key: `page:${page.to}`,
      group: "Pages",
      label: page.label,
      hint: page.hint,
      recent: { label: page.label, hint: page.hint, to: page.to },
    }));

    const tracks = (catalogue?.tracks || []).map((entry) => ({
      key: `track:${entry.track}`,
      group: "Tracks",
      label: entry.track,
      hint: `${entry.problems || 0} problems · ${entry.topics || 0} topics`,
      recent: {
        label: entry.track,
        hint: "Track",
        to: `/topics/${trackSlug(entry.track)}`,
      },
    }));

    const topics = (catalogue?.topics || []).map((topic) => {
      const id = topic._id || topic.id;
      const isArticle = (topic.kind || "problem") === "article";
      return {
        key: `topic:${id}`,
        group: isArticle ? "Guides" : "Problems",
        label: topic.title,
        hint: isArticle
          ? `${topic.track || ""} · ${topic.name || "Guide"}`
          : `${topic.track || ""} · ${topic.name || "Problem"}`,
        recent: isArticle
          ? {
              label: topic.title,
              hint: "Guide",
              to: `/topics/${trackSlug(topic.track)}`,
              state: { guideId: id },
            }
          : {
              label: topic.title,
              hint: "Problem",
              to: `/topics/${trackSlug(topic.track)}/${topicSlug(
                topic.name
              )}/${id}`,
            },
      };
    });

    const recentItems = (Array.isArray(recents) ? recents : []).map(
      (entry, index) => ({
        key: `recent:${index}:${entry.to}`,
        group: "Recent",
        label: entry.label,
        hint: entry.hint,
        recent: entry,
      })
    );

    return [...recentItems, ...pages, ...tracks, ...topics];
  }, [catalogue, recents]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items.slice(0, MAX_RESULTS);
    const starts = [];
    const rest = [];
    items.forEach((item) => {
      if (!matches(item, needle)) return;
      if (item.label.toLowerCase().startsWith(needle)) starts.push(item);
      else rest.push(item);
    });
    return [...starts, ...rest].slice(0, MAX_RESULTS);
  }, [items, query]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector('[data-active="true"]');
    node?.scrollIntoView({ block: "nearest" });
  }, [active, open, filtered.length]);

  const remember = (entry) => {
    const next = [entry, ...recents.filter((item) => item.to !== entry.to)];
    const trimmed = next.slice(0, MAX_RECENTS);
    setRecents(trimmed);
    writeRecents(trimmed);
  };

  const choose = (item) => {
    if (!item) return;
    remember(item.recent);
    setOpen(false);
    navigate(item.recent.to, item.recent.state ? { state: item.recent.state } : undefined);
  };

  const onInputKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length === 0) return;
      setActive((previous) =>
        event.key === "ArrowDown"
          ? (previous + 1) % filtered.length
          : (previous - 1 + filtered.length) % filtered.length
      );
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      choose(filtered[active]);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };

  if (!open) return null;

  let lastGroup = "";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Jump to anything"
    >
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
            ⌕
          </span>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Jump to a track, guide or problem…"
            aria-label="Search pages, tracks, guides and problems"
            className="min-w-0 flex-1 bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <kbd className="hidden shrink-0 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-400 sm:block dark:border-slate-700 dark:text-slate-500">
            Esc
          </kbd>
        </div>

        <div
          ref={listRef}
          role="listbox"
          aria-label="Results"
          className="max-h-[52vh] overflow-y-auto p-2"
        >
          {!catalogue && (
            <p className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading tracks and guides…
            </p>
          )}
          {catalogue && filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Nothing matches “{query}”.
            </p>
          )}
          {filtered.map((item, index) => {
            const heading = item.group !== lastGroup ? item.group : "";
            lastGroup = item.group;
            const isActive = index === active;
            return (
              <React.Fragment key={item.key}>
                {heading && (
                  <div className="px-3 pb-1 pt-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {heading}
                  </div>
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-active={isActive}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(item)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                    isActive
                      ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100"
                      : "text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {item.label}
                    </span>
                    {item.hint && (
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                        {item.hint}
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-xs text-slate-400">
                    ↵
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-[0.6875rem] text-slate-400 dark:border-slate-800 dark:text-slate-500">
          <span>↑ ↓ to move · ↵ to open</span>
          <span className="hidden sm:inline">Ctrl/⌘ K</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
