import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchTopicSummaries, fetchTracks } from "../utils/api";
import fetchUserByid from "../utils/fetchUserById";
import { trackSlug } from "../utils/slug";
import "./Explore.css";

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

const TRACK_MARKS = {
  "data structures": "DSA",
  dsa: "DSA",
  "agentic ai": "AI",
  ai: "AI",
  solid: "SO",
  azure: "AZ",
  java: "Jv",
  python: "Py",
  javascript: "JS",
  "c++": "C++",
  sql: "SQL",
  "system design": "SD",
  database: "DB",
  security: "SE",
};

function trackMark(name) {
  const key = (name || "").trim().toLowerCase();
  if (TRACK_MARKS[key]) return TRACK_MARKS[key];
  const initials = (name || "EC")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return initials || "EC";
}

const TRACK_CATEGORIES = {
  dsa: "Problem solving",
  "data structures": "Problem solving",
  "agentic ai": "AI",
  ai: "AI",
  solid: "Architecture",
  azure: "Cloud & DevOps",
  devops: "Cloud & DevOps",
  oauth2: "Security",
  security: "Security",
  "sql server": "Database",
  sql: "Database",
  database: "Database",
  java: "Languages",
  python: "Languages",
  javascript: "Languages",
  "c++": "Languages",
  "system design": "Architecture",
};

const PAGE_SIZE = 4;

function trackCategory(track) {
  const key = (track.name || "").trim().toLowerCase();
  if (TRACK_CATEGORIES[key]) return TRACK_CATEGORIES[key];
  if (track.problems > 0 && track.articles > 0) return "Guides + practice";
  if (track.articles > 0) return "Guides";
  return "Problem solving";
}

const Topics = () => {
  const [tracks, setTracks] = useState([]);
  const [topics, setTopics] = useState([]);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("default");
  const [page, setPage] = useState(1);
  const searchRef = useRef(null);
  const stored = getStoredUser();
  const uid = stored?._id || stored?.id;

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [trackData, topicData, userData] = await Promise.all([
          fetchTracks(),
          fetchTopicSummaries(),
          uid ? fetchUserByid(uid).catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;
        setTracks(Array.isArray(trackData) ? trackData : []);
        setTopics(Array.isArray(topicData) ? topicData : []);
        setCompletedIds(
          new Set((userData?.completed || []).map((item) => item.questionId))
        );
      } catch (error) {
        console.error("Error loading learning paths:", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [uid]);

  useEffect(() => {
    const handleSearchShortcut = (event) => {
      const target = event.target;
      const isTyping = target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape" && document.activeElement === searchRef.current) {
        setQuery("");
        setPage(1);
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  const trackCards = useMemo(() => tracks.map((track) => {
    const name = track.track || "Untitled track";
    const items = topics.filter((item) => (item.track || "").toLowerCase() === name.toLowerCase());
    const articles = items.filter((item) => item.kind === "article");
    const problems = items.filter((item) => item.kind !== "article");
    const topicNames = new Set(items.map((item) => (item.name || "Misc").trim()));
    const completed = problems.filter((item) => completedIds.has(item._id || item.id)).length;
    const easy = problems.filter((item) => item.difficulty === "Easy").length;
    const medium = problems.filter((item) => item.difficulty === "Medium").length;
    const hard = problems.filter((item) => item.difficulty === "Hard").length;
    const total = problems.length;
    return {
      name,
      slug: trackSlug(name),
      topics: items.length ? topicNames.size : Number(track.topics) || 0,
      problems: items.length ? total : Number(track.problems) || 0,
      articles: articles.length,
      completed,
      progress: total ? Math.round((completed / total) * 100) : 0,
      easy, medium, hard,
    };
  }), [tracks, topics, completedIds]);

  const filteredTracks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return trackCards.filter((track) => {
      if (normalized && !track.name.toLowerCase().includes(normalized)) return false;
      if (filter === "practice" && track.problems === 0) return false;
      if (filter === "guides" && track.articles === 0) return false;
      if (filter === "progress" && (!uid || track.progress <= 0 || track.progress >= 100)) return false;
      return true;
    }).sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "problems") return b.problems - a.problems;
      if (sort === "guides") return b.articles - a.articles;
      if (sort === "progress") return b.progress - a.progress;
      return 0;
    });
  }, [trackCards, query, filter, sort, uid]);

  const totalProblems = trackCards.reduce((sum, track) => sum + track.problems, 0);
  const totalArticles = trackCards.reduce((sum, track) => sum + track.articles, 0);
  const inProgress = trackCards.filter((track) => track.progress > 0 && track.progress < 100).length;

  const totalPages = Math.max(1, Math.ceil(filteredTracks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = filteredTracks.length ? (safePage - 1) * PAGE_SIZE : 0;
  const pagedTracks = filteredTracks.slice(pageStart, pageStart + PAGE_SIZE);
  const pageEnd = Math.min(pageStart + PAGE_SIZE, filteredTracks.length);

  const changeFilter = (next) => {
    setFilter(next);
    setPage(1);
  };
  const changeSort = (next) => {
    setSort(next);
    setPage(1);
  };
  const changeQuery = (next) => {
    setQuery(next);
    setPage(1);
  };

  return (
    <main className="ec-explore-page ec-topics-page min-h-screen">
      <div className="ec-topics-container">
        <header className="ec-explore-heading">
          <div className="ec-explore-breadcrumb">
            <Link to="/">Home</Link><span aria-hidden="true">/</span><span>Explore</span>
          </div>
          <div className="ec-explore-heading-row">
            <div className="ec-explore-heading-copy">
              <span className="ec-topics-eyebrow"><span aria-hidden="true" /> LEARNING LIBRARY</span>
              <h1>Explore <span className="ec-explore-gradient">tracks</span></h1>
              <p>Browse subjects, find a topic, and choose what to learn next.</p>
            </div>
            <dl className="ec-explore-stats" aria-label="Learning library at a glance">
              <div>
                <dt>learning paths</dt>
                <dd>{loading ? "—" : tracks.length}</dd>
              </div>
              <div>
                <dt>resources</dt>
                <dd>{loading ? "—" : totalProblems + totalArticles}</dd>
              </div>
              <div>
                <dt>in progress</dt>
                <dd>{loading || !uid ? "—" : inProgress}</dd>
              </div>
            </dl>
          </div>
          <form
            className="ec-explore-search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              searchRef.current?.focus();
            }}
          >
            <span className="ec-explore-search-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              placeholder="Search by topic, e.g. Azure"
              aria-label="Search learning paths"
            />
            <kbd>/</kbd>
            <button type="submit">Search</button>
          </form>
        </header>

        <section className="ec-topics-library" aria-labelledby="ec-topics-heading">
          <div className="ec-explore-library-head">
            <div>
              <span className="ec-topics-section-kicker">FIND YOUR NEXT CHALLENGE</span>
              <h2 id="ec-topics-heading">Browse the library</h2>
              <p>Choose a track to see its topics, guides and practice problems.</p>
            </div>
            <label className="ec-explore-sort">
              <span>Sort</span>
              <select value={sort} onChange={(event) => changeSort(event.target.value)} aria-label="Sort learning paths">
                <option value="default">Recommended</option>
                <option value="name">Name: A–Z</option>
                <option value="problems">Most problems</option>
                <option value="guides">Most guides</option>
                {uid && <option value="progress">Most progress</option>}
              </select>
            </label>
          </div>

          <div className="ec-explore-toolbar">
            <div className="ec-explore-filters" role="group" aria-label="Filter learning paths">
              {[{ key: "all", label: "All" }, { key: "practice", label: "Problem solving" }, { key: "guides", label: "Guides" }, ...(uid ? [{ key: "progress", label: "In progress" }] : [])].map((item) => (
                <button key={item.key} type="button" className={filter === item.key ? "active" : ""} aria-pressed={filter === item.key} onClick={() => changeFilter(item.key)}>{item.label}</button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="ec-explore-grid ec-explore-grid-skeleton" role="status" aria-busy="true" aria-label="Loading learning paths">
              {Array.from({ length: 6 }).map((_, index) => (
                <div className="ec-explore-skeleton-card" key={index}>
                  <span className="ec-explore-skeleton-top">
                    <i className="ec-explore-skeleton-mark" />
                    <i className="ec-explore-skeleton-tag" />
                  </span>
                  <i className="ec-explore-skeleton-title" />
                  <i className="ec-explore-skeleton-line" />
                  <i className="ec-explore-skeleton-line is-short" />
                  <i className="ec-explore-skeleton-cta" />
                </div>
              ))}
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="ec-topics-empty">
              <span aria-hidden="true">⌕</span>
              <h3>No learning paths found</h3>
              <p>Try another search or switch to a different filter.</p>
              <button type="button" onClick={() => { changeQuery(""); changeFilter("all"); }}>Clear filters</button>
            </div>
          ) : (
            <>
              <div className="ec-explore-grid" role="list">
                {pagedTracks.map((track) => (
                  <Link key={track.slug || track.name} to={"/topics/" + track.slug} className="ec-explore-card" role="listitem">
                    <div className="ec-explore-card-top">
                      <span className="ec-explore-card-mark" aria-hidden="true">{trackMark(track.name)}</span>
                      <span className="ec-explore-card-tag">{trackCategory(track)}</span>
                    </div>
                    <h3>{track.name}</h3>
                    <p className="ec-explore-card-desc">{track.problems > 0 && track.articles > 0 ? "Concepts, guides and hands-on problem solving" : track.articles > 0 ? "Structured guides and explanations" : "Build problem-solving skills through practice"}</p>
                    <div className="ec-explore-card-metrics">
                      <span><strong>{track.topics}</strong> topics</span>
                      <span><strong>{track.problems}</strong> problems</span>
                      <span><strong>{track.articles}</strong> guides</span>
                    </div>
                    {(track.easy + track.medium + track.hard) > 0 && (
                      <div className="ec-explore-card-progress">
                        <span className="ec-explore-row-difficulty" aria-label={track.easy + " easy, " + track.medium + " medium, " + track.hard + " hard"}>
                          <i className="easy">{track.easy}E</i><i className="medium">{track.medium}M</i><i className="hard">{track.hard}H</i>
                        </span>
                        {uid && track.problems > 0 && (
                          <>
                            <span className="ec-explore-card-bar" aria-hidden="true"><i style={{ width: track.progress + "%" }} /></span>
                            <strong className="ec-explore-card-pct" aria-label={track.progress + "% completed"}>{track.progress}%</strong>
                          </>
                        )}
                      </div>
                    )}
                    <span className="ec-explore-card-cta">View track <span aria-hidden="true">→</span></span>
                  </Link>
                ))}
              </div>

              <div className="ec-explore-pagination">
                <span className="ec-explore-result-count">
                  Showing {filteredTracks.length ? pageStart + 1 : 0}–{pageEnd} of {filteredTracks.length} {filteredTracks.length === 1 ? "path" : "paths"}
                </span>
                {totalPages > 1 && (
                  <nav className="ec-explore-pages" aria-label="Learning paths pagination">
                    <button type="button" disabled={safePage === 1} onClick={() => setPage((current) => Math.max(1, Math.min(current, totalPages) - 1))}>
                      <span aria-hidden="true">‹</span> Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                      <button
                        key={number}
                        type="button"
                        className={number === safePage ? "active" : ""}
                        aria-current={number === safePage ? "page" : undefined}
                        aria-label={"Page " + number}
                        onClick={() => setPage(number)}
                      >
                        {number}
                      </button>
                    ))}
                    <button type="button" disabled={safePage === totalPages} onClick={() => setPage((current) => Math.min(totalPages, Math.min(current, totalPages) + 1))}>
                      Next <span aria-hidden="true">›</span>
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
};

export default Topics;
