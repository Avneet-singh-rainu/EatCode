import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logOut } from "../store/userSlice";
import ReactPlayer from "react-player";
import MarkdownContent from "./MarkdownContent";
import DrawingBoard from "./DrawingBoard";
import useSyncedAnnotation from "../hooks/useSyncedAnnotation";
import useBookmarks from "../hooks/useBookmarks";
import { useReaderSettings } from "../hooks/useReaderSettings";
import { toggleZen } from "../hooks/useZenMode";
import { toast } from "../utils/toast";
import { caretRectAt, textLength, textOffsetAt } from "../utils/textPosition";
import api from "../utils/authApi";
import fetchUserByid from "../utils/fetchUserById";
import { API_BASE } from "../utils/apiBase";
import InlineArticleEditor from "./InlineArticleEditor";
import "./ArticleView.css";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// The Resume chip waits a few seconds before appearing so a freshly opened
// article is not greeted by a jump-back button while the mark is still being
// placed.
const RESUME_DELAY_MS = 20000;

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

// Long-form article view for kind === "article" (e.g. LangChain track).
// Body comes from `content` (markdown); diagrams from `exampleImages`.
// Place an image mid-article with ![](image:N) — unreferenced images
// are appended as figures at the end.
const ArticleView = ({
  data: initialData,
  bookmarked,
  onToggleBookmark,
  lessonIndex = 0,
  lessonTotal = 0,
}) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  // Clear any stale/expired session before sending the reader to /login;
  // otherwise the login page sees isLoggedIn and redirects to the homepage.
  const goToLogin = useCallback(
    ({ expired = false } = {}) => {
      dispatch(logOut());
      if (expired) {
        toast("Session expired. Please log in again.", { tone: "error" });
      }
      navigate("/login", {
        state: { from: window.location.pathname + window.location.search },
      });
    },
    [dispatch, navigate]
  );
  // Keep a local copy so an inline admin edit re-renders the article in place
  // without waiting for (or redirecting through) the admin page.
  const [data, setData] = useState(initialData);
  const dataKeyRef = useRef(
    String(initialData?._id || initialData?.id || initialData?.title || "")
  );
  useEffect(() => {
    const nextKey = String(
      initialData?._id || initialData?.id || initialData?.title || ""
    );
    // Only adopt a new object when the reader moves to a different article;
    // parent re-renders (progress, bookmarks) must not wipe a just-saved edit.
    if (nextKey !== dataKeyRef.current) {
      dataKeyRef.current = nextKey;
      setData(initialData);
    }
  }, [initialData]);

  const [showVideo, setShowVideo] = useState(true);
  const [markerTop, setMarkerTop] = useState(null);
  const [markerOffscreen, setMarkerOffscreen] = useState(false);
  const [resumeReady, setResumeReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const cardRef = useRef(null);
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef(null);
  // Set briefly after a programmatic jump so the smooth scroll does not count
  // as reading and push the mark forward.
  const suppressTrackRef = useRef(0);

  const key = String(data?._id || data?.id || data?.title || "");

  // Only admins get the inline editor; the server still enforces the role on
  // the PUT request.
  const reduxUser = useSelector((state) => state.userSlice.data);
  const me = reduxUser || getStoredUser();
  const isAdmin = me?.role === "admin";
  const [isEditingArticle, setIsEditingArticle] = useState(false);
  // Bumped on every save so the reader surface remounts with the new content;
  // in-place format spans are applied straight to the DOM, so React must not
  // reconcile the previous body against the new one.
  const [contentVersion, setContentVersion] = useState(0);

  const handleArticleSaved = useCallback((patch) => {
    setData((previous) => ({ ...previous, ...patch }));
    setIsEditingArticle(false);
    setContentVersion((version) => version + 1);
  }, []);

  // Reading position is per-reader and follows the same local-first +
  // account-sync path as highlights/drawings. The offset is a character index
  // into the rendered markdown, so it survives reflows and font changes.
  const [progress, setProgress] = useSyncedAnnotation("progress", key, null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // TrackDocs owns the bookmark set so the sidebar star and the article star
  // stay in step; direct article pages fall back to their own copy.
  const ownBookmarks = useBookmarks({ enabled: !onToggleBookmark });
  const isSaved = onToggleBookmark
    ? Boolean(bookmarked)
    : ownBookmarks.isBookmarked(key);

  const hasProgress = Number.isFinite(progress?.offset);
  const percent = hasProgress ? clamp(Math.round(progress.percent || 0), 0, 100) : 0;

  const storedUid = getStoredUser();
  const myId = storedUid?._id || storedUid?.id;

  const { settings: readerSettings } = useReaderSettings();
  const autoDoneRef = useRef(false);
  const setDoneStateRef = useRef(null);
  const [tocState, setTocState] = useState({ articleKey: key, headings: [] });
  const [activeHeadingId, setActiveHeadingId] = useState("");
  const [rulerY, setRulerY] = useState(null);
  const handleHeadings = useCallback(
    (headings) => setTocState({ articleKey: key, headings }),
    [key]
  );
  const tocItems = useMemo(
    () =>
      (tocState.articleKey === key ? tocState.headings : []).filter(
        (heading) => heading.level >= 2
      ),
    [tocState, key]
  );

  // Reading time comes from the article body itself so it stays accurate when
  // authors edit a guide. ~200 words per minute, rounded up to whole minutes.
  const readingMinutes = useMemo(() => {
    const text = String(data?.content || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/[#>*_`~[\]()!|-]/g, " ");
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return Math.max(1, Math.ceil(words / 200));
  }, [data?.content]);

  // Editorial titles like "Short-term vs long-term memory" carry a gradient on
  // the contrast half; every other title stays plain.
  const titleParts = useMemo(() => {
    const title = String(data?.title || "");
    const match = /^(.+?\bvs\.?)\s+(.+)$/i.exec(title);
    if (!match) return { lead: title, accent: "" };
    return { lead: match[1], accent: match[2] };
  }, [data?.title]);

  // Highlight the section currently being read in the right-hand TOC rail.
  // Headings are normal page flow, so their viewport position works for both
  // window scrolling and (if a layout makes the reader card scroll) card scroll.
  useEffect(() => {
    if (!tocItems.length) {
      setActiveHeadingId("");
      return undefined;
    }

    const card = cardRef.current;
    let frame = 0;
    const update = () => {
      frame = 0;
      const headings = tocItems
        .map((heading) => ({
          id: heading.id,
          node: document.getElementById(heading.id),
        }))
        .filter((heading) => heading.node);
      if (!headings.length) return;

      const cardScrolls =
        card && card.scrollHeight > card.clientHeight + 8;
      const atEnd = cardScrolls
        ? card.scrollTop + card.clientHeight >= card.scrollHeight - 8
        : window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 8;

      let current = headings[0].id;
      if (atEnd) {
        current = headings[headings.length - 1].id;
      } else {
        const marker = 128;
        for (const heading of headings) {
          if (heading.node.getBoundingClientRect().top <= marker) {
            current = heading.id;
          } else {
            break;
          }
        }
      }
      setActiveHeadingId((previous) =>
        previous === current ? previous : current
      );
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    card?.addEventListener("scroll", schedule, { passive: true });

    let observer;
    if (typeof ResizeObserver !== "undefined" && card) {
      observer = new ResizeObserver(schedule);
      observer.observe(card);
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      card?.removeEventListener("scroll", schedule);
      observer?.disconnect();
    };
  }, [tocItems, key]);

  // Articles reuse the same completion list as problems, so a finished read
  // shows its tick in the track list and dashboard, and syncs across devices.
  useEffect(() => {
    if (!myId || !key) {
      setIsDone(false);
      return undefined;
    }
    let cancelled = false;
    fetchUserByid(myId)
      .then((u) => {
        if (cancelled || !u) return;
        setIsDone((u.completed || []).some((c) => c.questionId === key));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [myId, key]);

  // The sidebar has its own done buttons; mirror them on the open article so
  // its header tick does not go stale.
  useEffect(() => {
    const onCompleted = (event) => {
      if (String(event.detail?.id) !== String(key)) return;
      setIsDone(Boolean(event.detail?.done));
    };
    window.addEventListener("eatcode:completed", onCompleted);
    return () => window.removeEventListener("eatcode:completed", onCompleted);
  }, [key]);

  // Shared by the header tick, the sidebar list and the "auto-mark done when
  // you reach the end" preference.
  const setDoneState = useCallback(
    async (next) => {
      if (!myId) {
        goToLogin();
        return;
      }
      setIsDone(next);
      try {
        await api.put(`${API_BASE}/user/${myId}/complete/${key}`);
        // Keep the track sidebar in sync without refetching the user.
        window.dispatchEvent(
          new CustomEvent("eatcode:completed", {
            detail: { id: key, done: next },
          })
        );
        toast(next ? "Marked as done" : "Marked as not done", {
          actionLabel: "Undo",
          onAction: () => setDoneStateRef.current?.(!next),
        });
      } catch (e) {
        setIsDone(!next);
        window.dispatchEvent(
          new CustomEvent("eatcode:completed", {
            detail: { id: key, done: !next },
          })
        );
        if (e.response?.status === 401) {
          goToLogin({ expired: true });
        } else {
          toast("Could not update progress. Please try again.", {
            tone: "error",
          });
        }
      }
    },
    [myId, key, goToLogin]
  );
  setDoneStateRef.current = setDoneState;

  const toggleDone = () => {
    if (!myId) {
      goToLogin();
      return;
    }
    setDoneState(!isDone);
  };

  // The sidebar (or a keyboard shortcut) can ask the article to toggle its
  // tick or star without duplicating the API logic.
  useEffect(() => {
    const onDone = () => toggleDone();
    const onBookmark = () => {
      toggleBookmark();
    };
    window.addEventListener("eatcode:toggle-done", onDone);
    window.addEventListener("eatcode:toggle-bookmark", onBookmark);
    return () => {
      window.removeEventListener("eatcode:toggle-done", onDone);
      window.removeEventListener("eatcode:toggle-bookmark", onBookmark);
    };
  });

  // "Mark as done when I reach the end": the article page scrolls with the
  // window on small screens and inside the card on desktop, so watch both.
  useEffect(() => {
    if (!readerSettings.autoComplete || !myId || !key || isDone) {
      return undefined;
    }
    const card = cardRef.current;
    if (!card) return undefined;

    let scrolled = false;
    const atEnd = () => {
      if (card.scrollHeight > card.clientHeight + 8) {
        return card.scrollTop + card.clientHeight >= card.scrollHeight - 96;
      }
      const rect = card.getBoundingClientRect();
      return rect.bottom <= window.innerHeight + 96;
    };
    const check = () => {
      // Require at least one scroll so short articles opened at the top are not
      // marked done the moment they render.
      if (!scrolled || autoDoneRef.current || isDone) return;
      if (!atEnd()) return;
      autoDoneRef.current = true;
      setDoneState(true);
    };
    const onScroll = () => {
      scrolled = true;
      check();
    };

    card.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      card.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", check);
    };
  }, [readerSettings.autoComplete, myId, key, isDone, setDoneState]);

  // Optional reading ruler: a soft band that follows a fine pointer over the
  // article. Touch-only devices are skipped.
  useEffect(() => {
    if (!readerSettings.readingRuler) {
      setRulerY(null);
      return undefined;
    }
    const card = cardRef.current;
    if (!card) return undefined;
    if (
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(hover: hover)").matches
    ) {
      return undefined;
    }
    const onMove = (event) => {
      const rect = card.getBoundingClientRect();
      const y = event.clientY - rect.top + card.scrollTop;
      setRulerY(y >= 0 && y <= card.scrollHeight ? y : null);
    };
    const clear = () => setRulerY(null);
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", clear);
    return () => {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", clear);
    };
  }, [readerSettings.readingRuler]);

  const images = useMemo(
    () => (data.exampleImages || []).filter(Boolean),
    [data.exampleImages]
  );
  const referenced = useMemo(() => {
    // Markdown articles reference diagrams with ![](image:N); articles saved
    // from the visual editor carry the same token in an <img src="image:N">.
    const content = data.content || "";
    const found = new Set();
    for (const match of content.matchAll(/!\[[^\]]*\]\(\s*image:(\d+)\s*\)/g)) {
      found.add(Number(match[1]));
    }
    for (const match of content.matchAll(
      /<img[^>]+src=["']image:(\d+)["']/gi
    )) {
      found.add(Number(match[1]));
    }
    return found;
  }, [data.content]);
  const trailing = useMemo(
    () => images.filter((_, i) => !referenced.has(i)),
    [images, referenced]
  );

  const getRoot = () =>
    cardRef.current?.querySelector(".markdown-body") || null;

  const markerTopFor = useCallback((offset) => {
    const card = cardRef.current;
    const root = card?.querySelector(".markdown-body");
    if (!card || !root) return null;
    const rect = caretRectAt(root, offset);
    if (!rect) return null;
    const cardRect = card.getBoundingClientRect();
    return Math.max(
      0,
      rect.top - cardRect.top - card.clientTop + card.scrollTop
    );
  }, []);

  const persistProgress = useCallback(
    (offset, { force = false } = {}) => {
      const root = getRoot();
      if (!root || !Number.isFinite(offset)) return;
      const total = textLength(root);
      if (total <= 0) return;

      const next = clamp(offset, 0, total);
      const previous = progressRef.current;
      const previousOffset = Number.isFinite(previous?.offset)
        ? previous.offset
        : -1;

      // Auto-tracking only moves forward; dragging can move either way.
      if (!force && next <= previousOffset + 32) return;

      setProgress({
        offset: next,
        percent: clamp(Math.round((next / total) * 100), 0, 100),
        updatedAt: new Date().toISOString(),
      });
      // The guide sidebar shows a progress bar per article.
      window.dispatchEvent(
        new CustomEvent("eatcode:progress", {
          detail: {
            id: key,
            percent: clamp(Math.round((next / total) * 100), 0, 100),
            updatedAt: new Date().toISOString(),
          },
        })
      );
    },
    [setProgress, key]
  );

  // As the reader scrolls, keep the mark at the furthest line they have
  // reached. No button press needed to move it forward.
  const autoTrackProgress = useCallback(() => {
    if (draggingRef.current) return;
    const root = getRoot();
    if (!root) return;

    const rootRect = root.getBoundingClientRect();
    const y = Math.min(rootRect.bottom - 2, window.innerHeight - 64);
    if (y <= rootRect.top + 12) return;

    const offset = textOffsetAt(
      root,
      rootRect.left + rootRect.width / 2,
      y
    );
    if (offset != null) persistProgress(offset);
  }, [persistProgress]);

  useEffect(() => {
    let timer = 0;
    const startY = window.scrollY;
    const onScroll = () => {
      if (draggingRef.current || Date.now() < suppressTrackRef.current) return;
      // Ignore the scroll reset that happens when another guide is selected.
      if (Math.abs(window.scrollY - startY) < 48) return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(autoTrackProgress, 650);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [autoTrackProgress, key]);

  useEffect(() => {
    setMarkerTop(null);
    setMarkerOffscreen(false);
    setResumeReady(false);
    setRulerY(null);
    autoDoneRef.current = false;
  }, [key]);

  // Give the reading mark time to settle before offering a jump back, so the
  // chip does not flash on every freshly opened article.
  useEffect(() => {
    if (!hasProgress) return undefined;
    const timer = window.setTimeout(
      () => setResumeReady(true),
      RESUME_DELAY_MS
    );
    return () => window.clearTimeout(timer);
  }, [hasProgress, key]);

  // Place the line at the stored character, then keep it aligned through
  // resizes, font swaps, image loads, and sidebar reflow.
  useEffect(() => {
    if (!hasProgress) {
      setMarkerTop(null);
      return undefined;
    }

    const place = () => setMarkerTop(markerTopFor(progress.offset));

    const frame = window.requestAnimationFrame(place);
    const timer = window.setTimeout(place, 300);
    window.addEventListener("resize", place);
    document.fonts?.ready.then(place);

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(place);
      const card = cardRef.current;
      const root = card?.querySelector(".markdown-body");
      if (card) observer.observe(card);
      if (root) observer.observe(root);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("resize", place);
      observer?.disconnect();
    };
  }, [hasProgress, progress?.offset, key, data?.content, markerTopFor]);

  // A small Resume chip only shows when the mark is outside the viewport, so
  // the reading surface itself stays quiet.
  useEffect(() => {
    if (!hasProgress) {
      setMarkerOffscreen(false);
      return undefined;
    }
    const check = () => {
      const rect = caretRectAt(getRoot(), progress.offset);
      if (!rect) {
        setMarkerOffscreen(false);
        return;
      }
      setMarkerOffscreen(
        rect.bottom < 72 || rect.top > window.innerHeight - 16
      );
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [hasProgress, progress?.offset, key, data?.content]);

  // Drag the dashed line to correct the mark without scrolling to the top.
  const startMarkDrag = (event) => {
    if (!hasProgress) return;
    event.preventDefault();
    const root = getRoot();
    if (!root) return;

    draggingRef.current = true;
    setDragging(true);
    dragOffsetRef.current = progressRef.current?.offset ?? null;

    const move = (moveEvent) => {
      const offset = textOffsetAt(root, moveEvent.clientX, moveEvent.clientY);
      if (offset == null) return;
      dragOffsetRef.current = offset;
      const top = markerTopFor(offset);
      if (top != null) setMarkerTop(top);
    };

    const finish = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      draggingRef.current = false;
      setDragging(false);

      const offset = dragOffsetRef.current;
      dragOffsetRef.current = null;
      if (offset != null) persistProgress(offset, { force: true });
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    move(event);
  };

  const scrollToProgress = () => {
    const card = cardRef.current;
    const root = getRoot();
    if (!card || !root || !hasProgress) return;
    const rect = caretRectAt(root, progress.offset);
    if (!rect) return;

    // Jumping to the mark is navigation, not new reading.
    suppressTrackRef.current = Date.now() + 1600;

    if (card.scrollHeight > card.clientHeight + 8) {
      const cardRect = card.getBoundingClientRect();
      card.scrollTo({
        top: Math.max(0, card.scrollTop + rect.top - cardRect.top - 72),
        behavior: "smooth",
      });
    } else {
      window.scrollTo({
        top: Math.max(0, window.scrollY + rect.top - 96),
        behavior: "smooth",
      });
    }
  };

  const toggleBookmark = async () => {
    // The track sidebar owns bookmark feedback and login redirects when a
    // parent handler is supplied.
    if (onToggleBookmark) {
      await onToggleBookmark(key);
      return;
    }
    const result = await ownBookmarks.toggle(key);
    if (result?.needsLogin) {
      goToLogin({ expired: result.reason === "request_failed" });
    } else if (result && !result.ok) {
      toast("Could not update bookmark. Please try again.", { tone: "error" });
    }
  };

  return (
    <div
      className={`ec-article-reading-grid ${
        data.content && tocItems.length >= 2 ? "has-toc" : ""
      }`}
    >
      <div className="ec-article-reading-main">
        <div
          ref={cardRef}
          className="ec-article-surface relative mx-auto w-full px-5 py-7 sm:px-8 sm:py-10 lg:px-10"
        >
      <header className="ec-article-header mb-8">
        <h1 className="ec-article-title break-words text-3xl font-bold sm:text-4xl">
          {titleParts.lead}
          {titleParts.accent && (
            <>
              {" "}
              <span className="ec-article-title-accent">{titleParts.accent}</span>
            </>
          )}
        </h1>
        <div className="ec-article-actions mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleBookmark}
            title={isSaved ? "Remove bookmark" : "Bookmark this article"}
            aria-label={isSaved ? "Remove bookmark" : "Bookmark this article"}
            aria-pressed={isSaved}
            className={`ec-article-action-btn is-save ${isSaved ? "is-on" : ""}`}
          >
            <span aria-hidden="true">{isSaved ? "★" : "☆"}</span>
            <span>{isSaved ? "Saved" : "Save"}</span>
          </button>
          <button
            type="button"
            onClick={toggleDone}
            title={isDone ? "Mark as not done" : "Mark as done"}
            aria-label={isDone ? "Mark as not done" : "Mark as done"}
            aria-pressed={isDone}
            className={`ec-article-action-btn is-done ${isDone ? "is-on" : ""}`}
          >
            <span aria-hidden="true">{isDone ? "✓" : "○"}</span>
            <span>{isDone ? "Completed" : "Mark complete"}</span>
          </button>
          <span className="ec-article-actions-spacer" aria-hidden="true" />
          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsEditingArticle(true)}
              title="Edit this article in place"
              aria-label="Edit this article"
              className="ec-article-icon-btn is-edit"
            >
              <span aria-hidden="true">✎</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleZen}
            title="Zen mode (Z)"
            aria-label="Toggle zen mode"
            className="ec-article-icon-btn"
          >
            <span aria-hidden="true">⤢</span>
          </button>
        </div>
        <div className="ec-article-tags mt-4 flex flex-wrap gap-2 text-xs">
          <span className="ec-article-meta-chip is-primary">
            {readingMinutes} min read
          </span>
          {lessonTotal > 1 && lessonIndex > 0 && (
            <span className="ec-article-meta-chip">
              Lesson {lessonIndex} of {lessonTotal}
            </span>
          )}
          {(data.tags || []).map((tag) => (
            <span key={tag} className="ec-article-meta-chip">{tag}</span>
          ))}
        </div>
        {data.desc && (
          <div className="ec-article-callout is-summary mt-6">
            <span className="ec-article-callout-icon" aria-hidden="true">i</span>
            <div className="ec-article-callout-body">
              <span className="ec-article-callout-kicker">In one line</span>
              <p className="ec-article-description">{data.desc}</p>
            </div>
          </div>
        )}
      </header>

      {data.content && (
        <p className="ec-article-note-hint mb-4 flex items-center gap-2 text-xs">
          <span
            aria-hidden="true"
            className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px] bg-[#FFCC00] text-[10px] leading-none text-slate-900"
          >
            ✎
          </span>
          <span>
            Right-click or long-press a paragraph to add a note
            {isAdmin ? " or edit this article" : ""}. Notes support Markdown.
          </span>
        </p>
      )}



      {data.content && (
        // `key` forces a clean remount when the article changes so the
        // manually applied format wrappers (bold/italic/size spans) never
        // conflict with React's reconciliation of the markdown tree.
        <div className="reader-surface" key={`${key}:${contentVersion}`}>
          <MarkdownContent
            content={data.content}
            images={images}
            className="mt-2 text-[0.9375rem] sm:text-base"
            storageKey={key}
            onHeadings={handleHeadings}
            onEditArticle={
              isAdmin ? () => setIsEditingArticle(true) : undefined
            }
          />
        </div>
      )}

      {isEditingArticle && (
        <InlineArticleEditor
          key={key}
          article={data}
          onSave={handleArticleSaved}
          onCancel={() => setIsEditingArticle(false)}
        />
      )}

      {trailing.length > 0 && (
        <div className="mt-6 space-y-4">
          {trailing.map((src) => {
            const i = images.indexOf(src);
            return (
              <figure key={src.slice(0, 32) + i}>
                <img
                  src={src}
                  alt={`${data.title} diagram ${i + 1}`}
                  className="max-w-full max-h-[60vh] w-auto h-auto rounded-lg border border-slate-200 dark:border-slate-800"
                  loading="lazy"
                />
                <figcaption className="text-xs text-slate-500 dark:text-slate-400 mt-1 text-center">
                  Figure {i + 1}
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}

      <div className="flex gap-4 mt-6 text-sm">
        {data.link && (
          <a
            href={data.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            Reference link →
          </a>
        )}
        {data.videoUrl && (
          <button
            onClick={() => setShowVideo((v) => !v)}
            className="text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            {showVideo ? "Hide video" : "Watch video"}
          </button>
        )}
      </div>

      {showVideo && data.videoUrl && (
        <div className="mt-4 aspect-video bg-black rounded-lg overflow-hidden">
          <ReactPlayer
            url={data.videoUrl}
            controls
            width="100%"
            height="100%"
          />
        </div>
      )}

      {rulerY != null && (
        <div
          aria-hidden="true"
          className="reading-ruler pointer-events-none absolute inset-x-2 z-[5] rounded-md print:hidden"
          style={{
            top: rulerY,
            height: "1.9em",
            transform: "translateY(-50%)",
          }}
        />
      )}

      {hasProgress && markerTop != null && (
        <div
          style={{ top: markerTop }}
          className="absolute inset-x-0 z-10 -translate-y-1/2 print:hidden"
        >
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label={`Reading mark at ${percent} percent. Drag to move it.`}
            title="Drag up or down to move your reading mark"
            onPointerDown={startMarkDrag}
            className="group mx-1 flex cursor-row-resize touch-none select-none items-center sm:mx-2"
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500/90 ring-2 ring-white dark:ring-slate-900" />
            <span className="h-0 flex-1 border-t border-dashed border-emerald-400/60 dark:border-emerald-500/40" />
            <span
              className={`ml-1.5 whitespace-nowrap rounded-full border border-emerald-200/70 bg-emerald-50/90 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 transition-opacity dark:border-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 ${
                dragging
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
              }`}
            >
              {dragging ? "Move mark" : "Read to here"} · {percent}%
            </span>
          </div>
        </div>
      )}

      {hasProgress && resumeReady && markerOffscreen && (
        <button
          type="button"
          onClick={scrollToProgress}
          title="Jump back to your reading mark"
          className="ec-resume-button fixed bottom-4 left-4 z-30 inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur transition print:hidden"
        >
          <span aria-hidden="true">↧</span>
          Resume · {percent}%
        </button>
      )}

          <DrawingBoard storageKey={key} />
        </div>
      </div>

      {data.content && tocItems.length >= 2 && (
        <aside className="ec-article-toc-rail" aria-label="Article contents">
          <nav aria-label="On this page">
            <div className="ec-article-toc-header">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                className="ec-article-toc-icon"
              >
                <path
                  d="M5.5 4h8M5.5 8h8M5.5 12h8"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="2.5" cy="4" r="0.9" fill="currentColor" />
                <circle cx="2.5" cy="8" r="0.9" fill="currentColor" />
                <circle cx="2.5" cy="12" r="0.9" fill="currentColor" />
              </svg>
              <p className="ec-article-toc-title">On this page</p>
            </div>
            <ol className="ec-article-toc-list">
              {tocItems.map((heading) => {
                const isActive = heading.id === activeHeadingId;
                return (
                  <li
                    key={heading.id}
                    className="ec-toc-item"
                    data-active={isActive ? "true" : undefined}
                    style={{
                      paddingLeft: `${(heading.level - 2) * 0.7}rem`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveHeadingId(heading.id);
                        const node = document.getElementById(heading.id);
                        if (!node) return;
                        const reduceMotion =
                          typeof window.matchMedia === "function" &&
                          window.matchMedia("(prefers-reduced-motion: reduce)")
                            .matches;
                        node.scrollIntoView({
                          behavior: reduceMotion ? "auto" : "smooth",
                          block: "start",
                        });
                      }}
                      aria-current={isActive ? "location" : undefined}
                      className="ec-toc-link"
                    >
                      {heading.text}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          <div className="ec-article-rail-card">
            <div>
              <span>Reading time</span>
              <strong>{readingMinutes} min</strong>
            </div>
            {lessonTotal > 1 && lessonIndex > 0 && (
              <div>
                <span>Lesson</span>
                <strong>{lessonIndex} of {lessonTotal}</strong>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};

export default ArticleView;
