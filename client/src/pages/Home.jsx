import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchAllTopics, fetchTracks } from "../utils/api";
import fetchUserByid from "../utils/fetchUserById";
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

function difficultyColor(d) {
  if (d === "Easy") return "ec-difficulty-easy";
  if (d === "Medium") return "ec-difficulty-medium";
  return "ec-difficulty-hard";
}

function TrackMark({ name }) {
  return (
    <span className="ec-track-mark" aria-hidden="true">
      {(name || "EC").slice(0, 2).toUpperCase()}
    </span>
  );
}

const Home = () => {
  const [tracks, setTracks] = useState([]);
  const [topics, setTopics] = useState([]);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const stored = getStoredUser();
  const uid = stored?._id || stored?.id;

  useEffect(() => {
    const load = async () => {
      try {
        const [tr, tp] = await Promise.all([fetchTracks(), fetchAllTopics()]);
        if (Array.isArray(tr)) setTracks(tr);
        if (Array.isArray(tp)) setTopics(tp);
        if (uid) {
          const u = await fetchUserByid(uid).catch(() => null);
          if (u) setCompletedIds(new Set((u.completed || []).map((c) => c.questionId)));
        }
      } catch (e) {
        console.error("Error fetching home data:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  const topicCount = useMemo(() => {
    return new Set(topics.map((t) => (t.name || "Misc").trim())).size;
  }, [topics]);

  const upNext = useMemo(
    () => topics.find((t) => !completedIds.has(t._id || t.id)) || null,
    [topics, completedIds]
  );

  const solved = completedIds.size;
  const rate = topics.length > 0 ? Math.min(100, Math.round((solved / topics.length) * 100)) : 0;

  const openTopic = (topic) => {
    navigate(
      `/topics/${trackSlug(topic.track)}/${topicSlug(topic.name)}/${topic._id || topic.id}`,
      { state: { data: topic } }
    );
  };

  return (
    <main className="ec-home-page">
      <div className="ec-home-container">
        <section className="ec-home-hero">
          <div className="ec-home-hero-copy">
            <span className="ec-home-kicker">
              <span className="ec-home-kicker-dot" />
              A better way to learn
            </span>
            <h1>
              Build your skills.
              <br />
              <span>One problem at a time.</span>
            </h1>
            <p className="ec-home-intro">
              Practical programming, data structures and algorithms — explained
              clearly, then learned by doing.
            </p>
            <div className="ec-home-actions">
              <Link to="/topics" className="ec-home-primary-action">
                Explore learning paths <span aria-hidden="true">→</span>
              </Link>
              {!uid && (
                <Link to="/signup" className="ec-home-secondary-action">
                  Create a free account
                </Link>
              )}
            </div>
          </div>

          <div className="ec-home-hero-art" aria-hidden="true">
            <div className="ec-home-art-orbit ec-home-art-orbit-one" />
            <div className="ec-home-art-orbit ec-home-art-orbit-two" />
            <div className="ec-home-code-window">
              <div className="ec-home-code-top">
                <span /><span /><span />
                <small>solution.java</small>
              </div>
              <div className="ec-home-code-lines">
                <p><i>01</i><b>class</b> <strong>Solution</strong> {"{"}</p>
                <p><i>02</i>  <b>public int</b> solve() {"{"}</p>
                <p><i>03</i>    <em>return</em> <strong>practice</strong>();</p>
                <p><i>04</i>  {"}"}</p>
                <p><i>05</i>{"}"}</p>
              </div>
              <div className="ec-home-code-status">
                <span className="ec-home-status-check">✓</span>
                Keep learning. Keep building.
              </div>
            </div>
            <span className="ec-home-art-chip ec-home-art-chip-top">Learn</span>
            <span className="ec-home-art-chip ec-home-art-chip-bottom">Practice</span>
          </div>
        </section>

        <section className={`ec-home-stats${uid ? " has-progress" : ""}`} aria-label="Learning library statistics">
          <div className="ec-home-stat">
            <span className="ec-home-stat-value">{loading ? "—" : topics.length}</span>
            <span className="ec-home-stat-label">Problems & articles</span>
          </div>
          <div className="ec-home-stat">
            <span className="ec-home-stat-value">{loading ? "—" : topicCount}</span>
            <span className="ec-home-stat-label">Topics</span>
          </div>
          <div className="ec-home-stat">
            <span className="ec-home-stat-value">{loading ? "—" : tracks.length}</span>
            <span className="ec-home-stat-label">Learning paths</span>
          </div>
          {uid && (
            <div className="ec-home-stat">
              <span className="ec-home-stat-value">{loading ? "—" : solved}</span>
              <span className="ec-home-stat-label">Completed</span>
            </div>
          )}
        </section>

        {!loading && upNext && (
          <section className="ec-home-continue">
            <div className="ec-home-continue-icon" aria-hidden="true">↗</div>
            <div className="ec-home-continue-copy">
              <span className="ec-home-section-kicker">
                {solved > 0 ? "Keep your momentum" : "A good place to start"}
              </span>
              <h2>{upNext.title}</h2>
              <p>
                {upNext.track} <span>·</span> {upNext.name}
                {upNext.kind !== "article" && (
                  <>
                    <span>·</span>
                    <span className={difficultyColor(upNext.difficulty)}>
                      {upNext.difficulty}
                    </span>
                  </>
                )}
              </p>
              {uid && (
                <div
                  className="ec-home-progress"
                  role="progressbar"
                  aria-label="Overall completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={rate}
                >
                  <span style={{ width: `${rate}%` }} />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => openTopic(upNext)}
              className="ec-home-continue-action"
            >
              {upNext.kind === "article" ? "Read article" : "Continue solving"}
              <span aria-hidden="true">→</span>
            </button>
          </section>
        )}

        <section className="ec-home-benefits" aria-labelledby="ec-home-benefits-title">
          <div className="ec-home-benefits-heading">
            <span className="ec-home-section-kicker">A simple learning loop</span>
            <h2 id="ec-home-benefits-title">Learn it. Solve it. Make progress.</h2>
            <p>Everything you need to turn a concept into a skill, one step at a time.</p>
          </div>
          <div className="ec-home-benefit-grid">
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">01</span>
              <div className="ec-home-benefit-icon" aria-hidden="true">⌘</div>
              <h3>Understand the concept</h3>
              <p>Build a strong foundation with focused articles and topic explanations.</p>
            </article>
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">02</span>
              <div className="ec-home-benefit-icon" aria-hidden="true">{ "{ }" }</div>
              <h3>Put it into practice</h3>
              <p>Apply what you learn by working through programming problems.</p>
            </article>
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">03</span>
              <div className="ec-home-benefit-icon" aria-hidden="true">↗</div>
              <h3>See your progress</h3>
              <p>Keep track of completed topics and pick up where you left off.</p>
            </article>
          </div>
        </section>

        <section className="ec-home-paths">
          <div className="ec-home-section-header">
            <div>
              <span className="ec-home-section-kicker">Choose your direction</span>
              <h2>Explore learning paths</h2>
              <p>Pick a track and make steady progress at your own pace.</p>
            </div>
            <Link to="/topics" className="ec-home-view-all">
              Browse all <span aria-hidden="true">→</span>
            </Link>
          </div>

          {loading ? (
            <div className="ec-home-track-grid" aria-label="Loading learning paths">
              {[1, 2, 3].map((item) => (
                <div className="ec-home-track-skeleton" key={item}>
                  <span /><i /><i />
                </div>
              ))}
            </div>
          ) : tracks.length > 0 ? (
            <div className="ec-home-track-grid">
              {tracks.map((track) => (
                <Link
                  key={track.track}
                  to={`/topics/${trackSlug(track.track)}`}
                  className="ec-home-track-card"
                >
                  <div className="ec-home-track-card-top">
                    <TrackMark name={track.track} />
                    <span className="ec-home-track-arrow" aria-hidden="true">↗</span>
                  </div>
                  <h3>{track.track}</h3>
                  <p>
                    {track.topics} topic{track.topics !== 1 ? "s" : ""}
                    <span>·</span>
                    {track.problems} problem{track.problems !== 1 ? "s" : ""}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="ec-home-empty">
              <p>No learning paths are available right now.</p>
              <Link to="/topics">Visit Explore</Link>
            </div>
          )}
        </section>

        <footer className="ec-home-footer">
          <span>EatCode</span>
          <span>Learn with intent. Improve with practice.</span>
        </footer>
      </div>
    </main>
  );
};

export default Home;
