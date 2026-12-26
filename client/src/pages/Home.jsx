import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchTopicSummaries, fetchTracks } from "../utils/api";
import fetchUserByid from "../utils/fetchUserById";
import { topicSlug, trackSlug } from "../utils/slug";
import "./Home.css";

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

const TRACK_META = {
  dsa: {
    mark: "DSA",
    name: "Data Structures",
    text: "Patterns behind interview problems",
  },
  "data structures": {
    mark: "DSA",
    name: "Data Structures",
    text: "Patterns behind interview problems",
  },
  java: {
    mark: "Jv",
    name: "Java",
    text: "Language fundamentals to problem solving",
  },
  python: {
    mark: "Py",
    name: "Python",
    text: "Readable code, quick practice",
  },
  javascript: {
    mark: "JS",
    name: "JavaScript",
    text: "The language of the web",
  },
  js: {
    mark: "JS",
    name: "JavaScript",
    text: "The language of the web",
  },
  cpp: {
    mark: "C++",
    name: "C++",
    text: "Performance and memory basics",
  },
  "c++": {
    mark: "C++",
    name: "C++",
    text: "Performance and memory basics",
  },
  sql: {
    mark: "SQL",
    name: "SQL",
    text: "Query and reason about data",
  },
  azure: {
    mark: "Az",
    name: "Azure",
    text: "Core cloud services and concepts",
  },
};

const FALLBACK_TRACKS = [
  { track: "DSA", topics: 0, problems: 0 },
  { track: "Java", topics: 0, problems: 0 },
  { track: "Python", topics: 0, problems: 0 },
  { track: "JavaScript", topics: 0, problems: 0 },
  { track: "C++", topics: 0, problems: 0 },
  { track: "SQL", topics: 0, problems: 0 },
  { track: "Azure", topics: 0, problems: 0 },
];

const MARQUEE_ITEMS = [
  "Java",
  "Python",
  "JavaScript",
  "C++",
  "SQL",
  "Data Structures",
  "Azure",
];

const SAMPLE_PROGRESS = [
  { name: "Data Structures", pct: 70, sample: true },
  { name: "Python", pct: 45, sample: true },
  { name: "SQL", pct: 20, sample: true },
];

const METHOD_STEPS = [
  {
    name: "1. Understand",
    text: "Identify inputs, expected output, constraints and edge cases.",
  },
  {
    name: "2. Plan",
    text: "Start straightforward. Pick the data structures and steps.",
  },
  {
    name: "3. Trace",
    text: "Walk a small example by hand before the full code.",
  },
  {
    name: "4. Refine",
    text: "Check time and space, then optimise where it matters.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Where should I start?",
    answer: "Choose one topic and keep the goal clear and manageable.",
  },
  {
    question: "Should I read or solve problems first?",
    answer: "Read enough to understand the idea, then solve to make it stick.",
  },
  {
    question: "Can I continue where I left off?",
    answer: "Yes. Mark work as complete and pick up where you stopped.",
  },
];

function revealDelay(index, step = 70, max = 420) {
  const ms = Math.min(max, index * step);
  // The scroll driver in Home.jsx converts this to extra scroll distance so
  // grouped items reveal one after another as the visitor scrolls.
  return { "--ecr-delay": `${ms}ms` };
}

function getTrackMeta(raw) {
  const key = String(raw || "").trim().toLowerCase();
  if (!key) return null;
  if (TRACK_META[key]) return TRACK_META[key];
  if (/javascript|\bjs\b/.test(key)) return TRACK_META.javascript;
  if (/python/.test(key)) return TRACK_META.python;
  if (/java/.test(key)) return TRACK_META.java;
  if (/dsa|data structure/.test(key)) return TRACK_META.dsa;
  if (/c\+\+|cpp/.test(key)) return TRACK_META.cpp;
  if (/sql|database/.test(key)) return TRACK_META.sql;
  if (/azure|cloud/.test(key)) return TRACK_META.azure;
  return null;
}

function buildPath(track) {
  const raw = String(track?.track || "").trim() || "Track";
  const meta = getTrackMeta(raw);
  const topics = Number(track?.topics) || 0;
  const problems = Number(track?.problems) || 0;
  const counts = `${topics} topic${topics === 1 ? "" : "s"} · ${problems} problem${
    problems === 1 ? "" : "s"
  }`;
  const fallbackMark =
    raw.replace(/[^a-z0-9+#]/gi, "").slice(0, 2).toUpperCase() || "EC";

  return {
    id: raw.toLowerCase(),
    track: raw,
    mark: meta?.mark || fallbackMark,
    name: meta?.name || raw,
    text: meta?.text || counts,
    to: `/topics/${trackSlug(raw)}`,
  };
}

const Home = () => {
  const [tracks, setTracks] = useState(null);
  const [topics, setTopics] = useState([]);
  const [completedIds, setCompletedIds] = useState(() => new Set());
  const [trackQuery, setTrackQuery] = useState("");
  const [barWidths, setBarWidths] = useState([0, 0, 0]);
  const [progressInView, setProgressInView] = useState(false);
  const [motionOn] = useState(() => {
    if (typeof window === "undefined") return false;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return false;
    }
    return document.documentElement.getAttribute("data-reduce-motion") !== "on";
  });
  const [reduceMotion, setReduceMotion] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const faqRef = useRef(null);
  const rootRef = useRef(null);
  const progressRef = useRef(null);
  const storedUser = useMemo(getStoredUser, []);
  const uid = storedUser?._id || storedUser?.id;
  const loading = tracks === null;
  const canReveal = motionOn && !reduceMotion;

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [trackData, topicData] = await Promise.all([
          fetchTracks(),
          fetchTopicSummaries(),
        ]);
        if (!active) return;

        const validTracks = Array.isArray(trackData)
          ? trackData.filter(
              (track) => track && typeof track === "object" && track.track
            )
          : [];
        const validTopics = Array.isArray(topicData)
          ? topicData.filter(
              (topic) =>
                topic && typeof topic === "object" && (topic._id || topic.id)
            )
          : [];

        setTracks(validTracks);
        setTopics(validTopics);

        if (uid) {
          const user = await fetchUserByid(uid).catch(() => null);
          if (!active) return;
          const completed = Array.isArray(user?.completed) ? user.completed : [];
          setCompletedIds(
            new Set(
              completed
                .filter(
                  (item) =>
                    item && (item.questionId || item.questionId === 0)
                )
                .map((item) => String(item.questionId))
            )
          );
        }
      } catch (error) {
        console.error("Error fetching home data:", error);
        if (active) setTracks([]);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [uid]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event) => setReduceMotion(event.matches);
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    }
    query.addListener(onChange);
    return () => query.removeListener(onChange);
  }, []);

  useEffect(() => {
    if (faqRef.current) faqRef.current.open = true;
  }, []);

  // Drive every reveal directly from scroll position. Each element gets an
  // `--ecr-p` progress value (0 before it enters the viewport, 1 once it has
  // risen into the upper part of the screen), so the animation visibly scrubs
  // in both directions and works regardless of browser view-timeline support
  // or whether an ancestor clips its overflow. A MutationObserver picks up
  // path cards added after the tracks request or a search filter change.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !canReveal) return undefined;

    const lastProgress = new WeakMap();
    let frame = 0;

    // offsetTop ignores transforms, unlike getBoundingClientRect(). Using the
    // un-transformed document position prevents the reveal's own translate
    // from feeding back into the progress calculation.
    const getDocumentTop = (node) => {
      let top = 0;
      let current = node;
      while (current) {
        top += current.offsetTop;
        current = current.offsetParent;
      }
      return top;
    };

    const update = () => {
      frame = 0;
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      // Let the hero's learning trail lag behind the document just slightly,
      // creating a quiet depth cue while the visitor moves down the page.
      root.style.setProperty(
        "--ecr-hero-drift",
        `${Math.min(scrollY * 0.12, 88).toFixed(1)}px`
      );
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - viewportHeight
      );
      // Reveal starts as the top edge enters the viewport and finishes around
      // the upper-middle of the screen: roughly 36% of the viewport of scroll.
      const baseStart = viewportHeight * 0.96;
      const baseEnd = viewportHeight * 0.6;

      root.querySelectorAll("[data-reveal]").forEach((node) => {
        const docTop = getDocumentTop(node);
        const viewportTop = docTop - scrollY;
        const minTop = docTop - maxScroll;
        const delayMs =
          parseFloat(node.style.getPropertyValue("--ecr-delay")) || 0;
        const delayOffset = delayMs * 0.22;
        // Elements near the bottom of the page may never reach the normal end
        // line, so finish them by the time the page bottoms out, keeping at
        // least 96px of scroll travel so they still animate visibly.
        const endTop = Math.max(baseEnd - delayOffset, minTop);
        const startTop = Math.max(baseStart - delayOffset, endTop + 96);
        const raw = Math.min(
          1,
          Math.max(0, (startTop - viewportTop) / (startTop - endTop))
        );
        const eased = raw * raw * (3 - 2 * raw);
        const progress = Math.round(eased * 1000) / 1000;
        if (lastProgress.get(node) === progress) return;
        lastProgress.set(node, progress);
        node.style.setProperty("--ecr-p", String(progress));
      });
    };

    const requestUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    const mutationObserver = new MutationObserver(requestUpdate);
    mutationObserver.observe(root, { childList: true, subtree: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(requestUpdate).catch(() => {});
    }

    return () => {
      mutationObserver.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, [canReveal]);

  // Start the progress-bar count-up only once the section is on screen.
  // IntersectionObserver plus a scroll/resize check keep this reliable.
  useEffect(() => {
    const node = progressRef.current;
    if (!node) return undefined;
    if (!canReveal) {
      setProgressInView(true);
      return undefined;
    }

    let done = false;
    let observer = null;
    let frame = 0;
    const check = () => {
      const rect = node.getBoundingClientRect();
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight;
      if (rect.top < viewportHeight * 0.88 && rect.bottom > 0) finish();
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        check();
      });
    };
    function finish() {
      if (done) return;
      done = true;
      if (observer) observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      setProgressInView(true);
    }

    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) finish();
        },
        { rootMargin: "0px 0px -12% 0px", threshold: 0.18 }
      );
      observer.observe(node);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    check();

    return () => {
      if (observer) observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [canReveal]);

  const paths = useMemo(() => {
    const source = tracks && tracks.length > 0 ? tracks : FALLBACK_TRACKS;
    return source.map(buildPath);
  }, [tracks]);

  const visiblePaths = useMemo(() => {
    const query = trackQuery.trim().toLowerCase();
    if (!query) return paths;
    return paths.filter((path) =>
      `${path.name} ${path.mark} ${path.text} ${path.track}`
        .toLowerCase()
        .includes(query)
    );
  }, [paths, trackQuery]);

  const practiceTo = useMemo(() => {
    const dsaTrack = (tracks || []).find((track) =>
      /dsa|data structure/i.test(String(track.track || ""))
    );
    return dsaTrack ? `/topics/${trackSlug(dsaTrack.track)}` : "/topics";
  }, [tracks]);

  const progressRows = useMemo(() => {
    if (!uid || topics.length === 0) return SAMPLE_PROGRESS;

    const byTrack = new Map();
    topics.forEach((topic) => {
      const rawTrack = String(topic.track || "").trim();
      if (!rawTrack) return;
      const key = rawTrack.toLowerCase();
      let row = byTrack.get(key);
      if (!row) {
        row = {
          key,
          name: getTrackMeta(rawTrack)?.name || rawTrack,
          total: 0,
          done: 0,
        };
        byTrack.set(key, row);
      }
      row.total += 1;
      const id = String(topic._id || topic.id);
      if (completedIds.has(id)) row.done += 1;
    });

    const rows = [...byTrack.values()].filter((row) => row.total > 0);
    if (rows.length === 0) return SAMPLE_PROGRESS;

    const picked = [];
    const preferred = [/dsa|data structure/, /python/, /sql/];
    preferred.forEach((pattern) => {
      const found = rows.find(
        (row) => pattern.test(row.key) || pattern.test(row.name)
      );
      if (found && !picked.includes(found)) picked.push(found);
    });
    rows
      .sort((a, b) => b.total - a.total)
      .forEach((row) => {
        if (picked.length < 3 && !picked.includes(row)) picked.push(row);
      });

    return picked.slice(0, 3).map((row) => {
      const pct = Math.min(100, Math.round((row.done / row.total) * 100));
      return {
        name: row.name,
        pct,
        sample: false,
        detail: `${row.done} of ${row.total} completed`,
      };
    });
  }, [uid, topics, completedIds]);

  useEffect(() => {
    const targets = progressRows.map((row) => row.pct);
    const reducedBySetting =
      typeof document !== "undefined" &&
      document.documentElement.getAttribute("data-reduce-motion") === "on";

    if (reduceMotion || reducedBySetting) {
      setBarWidths(targets);
      return undefined;
    }

    if (!progressInView) {
      setBarWidths(targets.map(() => 0));
      return undefined;
    }

    setBarWidths(targets.map(() => 0));
    let frame = 0;
    const start = performance.now();
    const duration = 1100;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setBarWidths(targets.map((target) => Math.round(target * eased)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [progressRows, reduceMotion, progressInView]);

  const upNext = useMemo(
    () =>
      topics.find(
        (topic) => !completedIds.has(String(topic._id || topic.id))
      ) || null,
    [topics, completedIds]
  );

  const continueCard = useMemo(() => {
    if (upNext) {
      const title = upNext.title || upNext.name || "Untitled topic";
      return {
        title,
        meta: `${
          getTrackMeta(upNext.track)?.name || upNext.track || "EatCode"
        } · ${upNext.kind === "article" ? "Article" : "Lesson in progress"}`,
        action: upNext.kind === "article" ? "Read article" : "Resume lesson",
        to: `/topics/${trackSlug(upNext.track)}/${topicSlug(
          upNext.name || upNext.title
        )}/${upNext._id || upNext.id}`,
      };
    }
    if (topics.length > 0) {
      return {
        title: "You're all caught up",
        meta: "Explore a new track to keep going",
        action: "Browse topics",
        to: "/topics",
      };
    }
    return {
      title: "Binary search",
      meta: "Data Structures · Lesson in progress",
      action: "Resume lesson",
      to: "/topics",
    };
  }, [upNext, topics.length]);

  const year = new Date().getFullYear();

  return (
    <div
      ref={rootRef}
      className={`ecr${canReveal ? " ecr-motion ecr-scroll" : ""}`}
    >
      <div className="ecr-shell">
        <section id="top" className="ecr-hero">
          <svg
            className="ecr-hero-trail"
            viewBox="0 0 1400 720"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              className="ecr-hero-trail-path"
              d="M 32 612 C 220 502, 190 260, 420 300 S 690 560, 860 414 S 1110 206, 1370 112"
            />
            <circle className="ecr-hero-trail-node" cx="32" cy="612" r="7" />
            <circle className="ecr-hero-trail-node" cx="420" cy="300" r="7" />
            <circle className="ecr-hero-trail-node" cx="860" cy="414" r="7" />
            <circle className="ecr-hero-trail-node" cx="1370" cy="112" r="7" />
          </svg>
          <div className="ecr-hero-copy">
            <h1 className="ecr-rise">
              Think deeper.
              <br />
              <span className="ecr-grad">
                Code with
                <br />
                confidence.
              </span>
            </h1>
            <p className="ecr-rise ecr-l2 ecr-hero-lead">
              Understand programming, master data structures and algorithms, and
              turn knowledge into problem-solving skills.
            </p>
            <div className="ecr-rise ecr-l3 ecr-hero-actions">
              <a className="ecr-btn ecr-btn-primary" href="#paths">
                Start a learning path
              </a>
              <a className="ecr-btn ecr-btn-ghost" href="#method">
                See how it works
              </a>
            </div>
          </div>

          <div
            className="ecr-rag ecr-rise ecr-l2"
            role="img"
            aria-label="Animated retrieval augmented generation pipeline: a query retrieves chunks 12, 23 and 38 before the model writes a grounded answer."
          >
            <div className="ecr-rag-blob" aria-hidden="true" />
            <div className="ecr-rag-top" aria-hidden="true">
              <span>rag_pipeline.py</span>
              <span>top_k = 3</span>
            </div>
            <div className="ecr-rag-query" aria-hidden="true">
              query: &quot;How does binary search work?&quot;
            </div>
            <svg
              className="ecr-rag-arrow"
              viewBox="0 0 24 20"
              width="100%"
              height="20"
              aria-hidden="true"
            >
              <path
                className="ecr-rag-arrow-line"
                d="M12 1V19"
                stroke="#4d5873"
                strokeWidth="2"
                fill="none"
              />
            </svg>
            <div className="ecr-rag-caption" aria-hidden="true">
              retriever · vector search over doc_chunks
            </div>
            <div className="ecr-rag-chunks" aria-hidden="true">
              <div>#04</div>
              <div className="ecr-t">#12</div>
              <div>#19</div>
              <div className="ecr-t ecr-t2">#23</div>
              <div>#31</div>
              <div className="ecr-t ecr-t3">#38</div>
            </div>
            <svg
              className="ecr-rag-arrow"
              viewBox="0 0 24 20"
              width="100%"
              height="20"
              aria-hidden="true"
            >
              <path
                className="ecr-rag-arrow-line-2"
                d="M12 1V19"
                stroke="#4d5873"
                strokeWidth="2"
                fill="none"
              />
            </svg>
            <div className="ecr-rag-caption" aria-hidden="true">
              model · answers only from retrieved chunks
            </div>
            <pre className="ecr-rag-code" aria-hidden="true">
              <code>{`context = chunks[12, 23, 38]
answer  = llm(query, context)`}</code>
            </pre>
            <div className="ecr-rag-status" aria-hidden="true">
              <span className="ecr-reveal-text">
                chunks #12, #23, #38 retrieved · grounded answer
              </span>
              <span className="ecr-blink">▌</span>
            </div>
          </div>
        </section>

        <div className="ecr-marquee-row" data-reveal>
          <span className="ecr-marquee-label">Build skills across</span>
          <div
            className="ecr-marquee-viewport"
            aria-label="Java, Python, JavaScript, C++, SQL, Data Structures and Azure"
          >
            <div className="ecr-marquee" aria-hidden="true">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
                <span key={`${item}-${index}`}>{item}</span>
              ))}
            </div>
          </div>
        </div>

        <section id="about" className="ecr-about">
          <h2 className="ecr-title" data-reveal>
            Turn what you learn into{" "}
            <span className="ecr-grad">what you can solve.</span>
          </h2>
          <p className="ecr-lead" data-reveal style={revealDelay(1, 60)}>
            Three things in one place.
          </p>
          <div className="ecr-about-grid">
            <article
              className="ecr-card ecr-about-card"
              data-reveal
              style={revealDelay(0, 90)}
            >
              <span className="ecr-about-index">01 / LEARN</span>
              <h3>Understand the fundamentals</h3>
              <p>
                Explore focused articles that make complex programming concepts
                easier to understand.
              </p>
            </article>
            <article
              className="ecr-card ecr-about-card"
              data-reveal
              style={revealDelay(1, 90)}
            >
              <span className="ecr-about-index">02 / SOLVE</span>
              <h3>Put knowledge to work</h3>
              <p>
                Apply what you know to programming challenges that test and
                strengthen your understanding.
              </p>
            </article>
            <article
              className="ecr-card ecr-about-card"
              data-reveal
              style={revealDelay(2, 90)}
            >
              <span className="ecr-about-index">03 / GROW</span>
              <h3>Build lasting progress</h3>
              <p>
                See what you&apos;ve completed, find what to learn next, and
                pick up where you left off.
              </p>
            </article>
          </div>
        </section>

        <section id="paths" className="ecr-paths">
          <h2 className="ecr-title" data-reveal>
            Pick your path
          </h2>
          <p className="ecr-lead" data-reveal style={revealDelay(1, 60)}>
            Choose a track and move at your own pace.
          </p>
          <input
            type="search"
            className="ecr-search"
            aria-label="Find a path"
            placeholder="Find a path, like DSA or Azure"
            value={trackQuery}
            onChange={(event) => setTrackQuery(event.target.value)}
            data-reveal
            style={revealDelay(2, 60)}
          />

          {loading ? (
            <div
              className="ecr-paths-grid"
              role="status"
              aria-busy="true"
              aria-label="Loading learning paths"
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <div className="ecr-path-skeleton" key={index} />
              ))}
            </div>
          ) : visiblePaths.length > 0 ? (
            <div className="ecr-paths-grid">
              {visiblePaths.map((path, index) => (
                <Link
                  key={path.id}
                  to={path.to}
                  className="ecr-card ecr-path-card"
                  data-reveal
                  style={revealDelay(index, 55)}
                >
                  <span className="ecr-path-mark" aria-hidden="true">
                    {path.mark}
                  </span>
                  <span className="ecr-path-copy">
                    <strong>{path.name}</strong>
                    <span>{path.text}</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="ecr-empty" role="status" data-reveal>
              <p>No paths match &ldquo;{trackQuery.trim()}&rdquo;.</p>
              <button
                type="button"
                className="ecr-btn ecr-btn-ghost"
                onClick={() => setTrackQuery("")}
              >
                Show all paths
              </button>
            </div>
          )}
        </section>

        <section id="method" className="ecr-method">
          <h2 className="ecr-title" data-reveal>
            A repeatable way to solve harder problems
          </h2>
          <p className="ecr-lead" data-reveal style={revealDelay(1, 60)}>
            Clarity first. Code second.
          </p>
          <svg
            className="ecr-method-timeline"
            viewBox="0 0 1072 24"
            width="100%"
            aria-hidden="true"
            data-reveal
            style={revealDelay(2, 60)}
          >
            <path
              className="ecr-dash"
              d="M10 12H1060"
              stroke="var(--ecr-blue)"
              strokeWidth="2"
              fill="none"
            />
            <circle cx="10" cy="12" r="8" fill="var(--ecr-blue)" />
            <circle cx="282" cy="12" r="8" fill="var(--ecr-blue)" />
            <circle cx="554" cy="12" r="8" fill="var(--ecr-blue)" />
            <circle cx="826" cy="12" r="8" fill="var(--ecr-blue)" />
          </svg>
          <div className="ecr-method-grid">
            {METHOD_STEPS.map((step, index) => (
              <div
                className="ecr-method-step"
                key={step.name}
                data-reveal
                style={revealDelay(index + 2, 70)}
              >
                <h3>{step.name}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="ecr-practice">
          <div
            className="ecr-practice-copy ecr-reveal-left"
            data-reveal
          >
            <h2 className="ecr-title">Practise on real problems</h2>
            <p className="ecr-lead">
              Read the problem, think it through, then check yourself. Hints
              come one at a time.
            </p>
            <Link className="ecr-btn ecr-btn-primary" to={practiceTo}>
              Try DSA practice
            </Link>
          </div>
          <div
            className="ecr-practice-card ecr-reveal-right"
            data-reveal
            style={revealDelay(1, 100)}
          >
            <div className="ecr-problem-head">
              <strong>Two Sum</strong>
              <span className="ecr-badge">Easy</span>
            </div>
            <p>
              Given a list of numbers and a target, return the positions of two
              numbers that add up to it.
            </p>
            <pre className="ecr-code-block">
              <code>{`nums = [2, 7, 11, 15], target = 9
answer = [0, 1]`}</code>
            </pre>
            <details className="ecr-hint">
              <summary>Hint 1</summary>
              <p>For each number, what partner would you need?</p>
            </details>
            <details className="ecr-hint">
              <summary>Hint 2</summary>
              <p>Remember numbers already seen in a dictionary.</p>
            </details>
          </div>
        </section>

        <section className="ecr-progress" ref={progressRef}>
          <h2 className="ecr-title" data-reveal>
            Your progress, at a glance
          </h2>
          <p className="ecr-lead" data-reveal style={revealDelay(1, 60)}>
            {uid
              ? "Your progress across the tracks, updated as you complete topics."
              : "Sample view. Real numbers come from the signed-in learner."}
          </p>
          <div className="ecr-progress-grid">
            <div
              className="ecr-progress-card"
              data-reveal
              style={revealDelay(1, 90)}
            >
              {progressRows.map((row, index) => {
                const shown = barWidths[index] ?? 0;
                return (
                  <div key={row.name}>
                    <div className="ecr-progress-row-head">
                      <strong>{row.name}</strong>
                      <span
                        title={
                          row.sample
                            ? "Sample progress shown until you sign in"
                            : row.detail
                        }
                      >
                        {row.sample ? `Sample ${shown}%` : `${shown}%`}
                      </span>
                    </div>
                    <div
                      className="ecr-progress-track"
                      role="progressbar"
                      aria-label={`${row.name} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={row.pct}
                      title={row.sample ? undefined : row.detail}
                    >
                      <div
                        className="ecr-progress-bar"
                        style={{ width: `${shown}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div
              className="ecr-continue-card"
              data-reveal
              style={revealDelay(2, 90)}
            >
              <strong>Pick up where you left off</strong>
              <p className="ecr-continue-title">{continueCard.title}</p>
              <p className="ecr-continue-meta">{continueCard.meta}</p>
              <Link className="ecr-continue-action" to={continueCard.to}>
                {continueCard.action}
              </Link>
            </div>
          </div>
        </section>

        <section className="ecr-cta">
          <div data-reveal>
            <h2>Make every session count.</h2>
            <p>One topic. Understand it, practise it, revisit it.</p>
          </div>
          <a
            className="ecr-btn ecr-btn-primary"
            href="#paths"
            data-reveal
            style={revealDelay(1, 90)}
          >
            Find your next topic
          </a>
        </section>

        <section id="faq" className="ecr-faq">
          <h2 data-reveal>Quick answers</h2>
          <div className="ecr-faq-list">
            {FAQ_ITEMS.map((item, index) => (
              <details
                className="ecr-faq-item"
                key={item.question}
                ref={index === 0 ? faqRef : undefined}
                data-reveal
                style={revealDelay(index, 80)}
              >
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <footer id="contact" className="ecr-footer">
        <div className="ecr-footer-stripe" aria-hidden="true" />
        <div className="ecr-footer-inner">
          <div className="ecr-footer-top">
            <div className="ecr-footer-brand" data-reveal>
              <div className="ecr-footer-logo">
                Eat<span>Code</span>
              </div>
              <p>
                Learn with intent. Improve with practice. A focused space for
                data structures and problem solving.
              </p>
            </div>
            <nav
              className="ecr-footer-col"
              aria-label="Explore EatCode"
              data-reveal
              style={revealDelay(1, 70)}
            >
              <strong>Explore</strong>
              <Link to="/topics">All topics</Link>
              <Link to={practiceTo}>DSA practice</Link>
              <a href="#method">How EatCode works</a>
            </nav>
            <nav
              className="ecr-footer-col"
              aria-label="Your space"
              data-reveal
              style={revealDelay(2, 70)}
            >
              <strong>Your space</strong>
              <Link to="/profile">My progress</Link>
              <Link to="/settings">Settings</Link>
              <Link to="/signup">Create account</Link>
            </nav>
            <nav
              className="ecr-footer-col"
              aria-label="Get in touch"
              data-reveal
              style={revealDelay(3, 70)}
            >
              <strong>Get in touch</strong>
              <Link to="/about">About us</Link>
              <Link to="/contact">Contact</Link>
              <a href="mailto:avneetsingh.8979@gmail.com">Email EatCode</a>
              <a
                href="https://github.com/Avneet-singh-rainu/EatCode"
                target="_blank"
                rel="noreferrer"
              >
                GitHub repository
              </a>
            </nav>
          </div>
          <div
            className="ecr-grad ecr-footer-wordmark"
            aria-hidden="true"
            data-reveal
            style={revealDelay(1, 90)}
          >
            Think deeper.
          </div>
          <div
            className="ecr-footer-bottom"
            data-reveal
            style={revealDelay(2, 90)}
          >
            <p>Keep learning. Keep building. Keep solving.</p>
            <p>© {year} EatCode</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
