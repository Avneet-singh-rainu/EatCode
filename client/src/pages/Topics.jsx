import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchTopicSummaries, fetchTracks } from "../utils/api";
import fetchUserByid from "../utils/fetchUserById";
import { trackSlug } from "../utils/slug";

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

function getInitials(name) {
  return (name || "EC").split(/\\s+/).filter(Boolean).slice(0, 2)
    .map((part) => part[0]).join("").toUpperCase();
}

const Topics = () => {
  const [tracks, setTracks] = useState([]);
  const [topics, setTopics] = useState([]);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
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
      return true;
    });
  }, [trackCards, query, filter]);

  const totalProblems = trackCards.reduce((sum, track) => sum + track.problems, 0);
  const totalArticles = trackCards.reduce((sum, track) => sum + track.articles, 0);
  const totalTopics = trackCards.reduce((sum, track) => sum + track.topics, 0);
  const totalCompleted = trackCards.reduce((sum, track) => sum + track.completed, 0);

  return (
    <main className="ec-explore-page ec-topics-page min-h-screen">
      <div className="ec-topics-container">
        <div className="ec-explore-heading">
          <div className="ec-explore-breadcrumb">
            <Link to="/">Home</Link><span aria-hidden="true">/</span><span>Explore</span>
          </div>
          <div className="ec-explore-heading-row">
            <div>
              <span className="ec-topics-eyebrow"><span aria-hidden="true" /> LEARNING LIBRARY</span>
              <h1>Explore <span>tracks</span></h1>
              <p>Browse subjects, find a topic, and choose what to learn next.</p>
            </div>
            <div className="ec-explore-library-count">
              <strong>{loading ? "—" : tracks.length}</strong>
              <span>learning paths</span>
              <i aria-hidden="true" />
              <strong>{loading ? "—" : totalProblems + totalArticles}</strong>
              <span>resources</span>
            </div>
          </div>
        </div>

        <section className="ec-topics-library" aria-labelledby="ec-topics-heading">
          <div className="ec-topics-library-heading">
            <div>
              <span className="ec-topics-section-kicker">FIND YOUR NEXT CHALLENGE</span>
              <h2 id="ec-topics-heading">Browse the library</h2>
              <p>Choose a track to see its topics, guides and practice problems.</p>
            </div>
            <label className="ec-topics-search">
              <span className="ec-topics-search-icon" aria-hidden="true">⌕</span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search learning paths" aria-label="Search learning paths" />
              <kbd>/</kbd>
            </label>
          </div>

          <div className="ec-topics-toolbar">
            <div className="ec-topics-filters" role="group" aria-label="Filter learning paths">
              {[{ key: "all", label: "All paths" }, { key: "practice", label: "Problem solving" }, { key: "guides", label: "Guides" }].map((item) => (
                <button key={item.key} type="button" className={filter === item.key ? "active" : ""} aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label}</button>
              ))}
            </div>
            <span className="ec-topics-result-count">{loading ? <span className="ec-inline-count-skeleton" aria-label="Loading path count" /> : filteredTracks.length + (filteredTracks.length === 1 ? " path" : " paths")}</span>
          </div>

          {loading ? (
            <div className="ec-topics-grid" role="status" aria-busy="true" aria-label="Loading learning paths">
              {Array.from({ length: 4 }).map((_, index) => <div className="ec-topics-skeleton" key={index}><span /><i /><i /><b /></div>)}
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="ec-topics-empty">
              <span aria-hidden="true">⌕</span>
              <h3>No learning paths found</h3>
              <p>Try another search or switch to a different filter.</p>
              <button type="button" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>
            </div>
          ) : (
            <div className="ec-topics-grid">
              {filteredTracks.map((track, index) => (
                <Link key={track.slug || track.name} to={"/topics/" + track.slug} className="ec-topics-card">
                  <div className="ec-topics-card-top">
                    <span className="ec-topics-track-mark">{getInitials(track.name)}</span>
                    <span className="ec-topics-card-index">{String(index + 1).padStart(2, "0")}</span>
                    <span className="ec-topics-card-arrow" aria-hidden="true">↗</span>
                  </div>
                  <h3>{track.name}</h3>
                  <p className="ec-topics-card-summary">
                    {track.problems > 0 && track.articles > 0 ? "Learn the concepts and reinforce them with practice." : track.articles > 0 ? "Build understanding with structured guides and explanations." : "Strengthen your problem-solving skills through practice."}
                  </p>
                  <div className="ec-topics-card-meta">
                    <span>{track.topics} topics</span><span>{track.problems} problems</span>
                    {track.articles > 0 && <span>{track.articles} guides</span>}
                  </div>
                  {(track.easy + track.medium + track.hard) > 0 && (
                    <div className="ec-topics-difficulty" aria-label={"Difficulty: " + track.easy + " easy, " + track.medium + " medium, " + track.hard + " hard"}>
                      <span className="easy">Easy <b>{track.easy}</b></span>
                      <span className="medium">Medium <b>{track.medium}</b></span>
                      <span className="hard">Hard <b>{track.hard}</b></span>
                    </div>
                  )}
                  {uid && track.problems > 0 && (
                    <div className="ec-topics-progress">
                      <div><span>Your progress</span><strong>{track.progress}%</strong></div>
                      <div className="ec-topics-progress-track"><span style={{ width: track.progress + "%" }} /></div>
                    </div>
                  )}
                  <div className="ec-topics-card-footer"><span>Explore path</span><span aria-hidden="true">→</span></div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {uid && !loading && totalProblems > 0 && (
          <section className="ec-topics-progress-note">
            <span className="ec-topics-progress-note-icon" aria-hidden="true">✓</span>
            <div><strong>{totalCompleted} problems completed</strong><p>Your progress is saved to your account. Keep the momentum going.</p></div>
          </section>
        )}
      </div>
    </main>
  );
};

export default Topics;
