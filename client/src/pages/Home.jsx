import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchTopicSummaries, fetchTracks } from "../utils/api";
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
        const [tr, tp] = await Promise.all([fetchTracks(), fetchTopicSummaries()]);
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
      `/topics/${trackSlug(topic.track)}/${topicSlug(topic.name)}/${topic._id || topic.id}`
    );
  };

  return (
    <main className="ec-home-page">
      <div className="ec-home-container">
        <section className="ec-home-hero">
          <div className="ec-home-hero-copy">
            <span className="ec-home-kicker">
              <span className="ec-home-kicker-dot" />
              THE DEVELOPER LEARNING PLATFORM
            </span>
            <h1>
              Think deeper.
              <br />
              <span>Code with confidence.</span>
            </h1>
            <p className="ec-home-intro">
              A focused space to understand programming, master data structures and algorithms, and turn knowledge into problem-solving skills.
            </p>
            <div className="ec-home-actions">
              <Link to="/topics" className="ec-home-primary-action">
                Explore the platform <span aria-hidden="true">→</span>
              </Link>
              {!uid && (
                <Link to="/signup" className="ec-home-secondary-action">
                  Create a free account
                </Link>
              )}
            </div>
          </div>

          <div className="ec-home-hero-art" aria-hidden="true">
            <svg className="ec-home-hero-visual" viewBox="0 0 620 500" fill="none">
              <defs>
                <linearGradient id="ecHeroLine" x1="80" y1="60" x2="520" y2="430" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#F59E0B" />
                  <stop offset=".52" stopColor="#EF6B42" />
                  <stop offset="1" stopColor="#8B5CF6" />
                </linearGradient>
                <radialGradient id="ecHeroGlow">
                  <stop stopColor="#3B82F6" stopOpacity=".24" />
                  <stop offset="1" stopColor="#3B82F6" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="330" cy="245" r="220" fill="url(#ecHeroGlow)" />
              <path d="M70 350C145 350 145 155 230 155S315 345 390 345 470 130 550 130" stroke="url(#ecHeroLine)" strokeWidth="2" strokeDasharray="5 9" opacity=".65" />
              <path d="M70 390H550M90 90V410" stroke="currentColor" strokeOpacity=".12" strokeDasharray="3 8" />
              {[ [145,350], [230,155], [390,345], [550,130] ].map(([cx, cy], index) => (
                <g key={index}>
                  <circle cx={cx} cy={cy} r="13" fill="url(#ecHeroLine)" opacity=".16" />
                  <circle cx={cx} cy={cy} r="4" fill="url(#ecHeroLine)" />
                </g>
              ))}
              <g className="ec-home-visual-node" transform="translate(390 55)">
                <rect width="142" height="58" rx="12" fill="var(--ec-surface)" stroke="currentColor" strokeOpacity=".12" />
                <circle cx="22" cy="29" r="7" fill="#22C55E" fillOpacity=".18" />
                <path d="m19 29 2 2 4-5" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <text x="38" y="25" fill="currentColor" fontSize="10" fontWeight="700">TESTS PASSED</text>
                <text x="38" y="39" fill="currentColor" opacity=".55" fontSize="9">All cases accepted</text>
              </g>
              <g className="ec-home-visual-node ec-home-visual-node-two" transform="translate(25 105)">
                <rect width="116" height="54" rx="11" fill="var(--ec-surface)" stroke="currentColor" strokeOpacity=".12" />
                <text x="14" y="22" fill="currentColor" opacity=".55" fontSize="9">TIME COMPLEXITY</text>
                <text x="14" y="40" fill="#F59E0B" fontSize="15" fontWeight="700">O(log n)</text>
              </g>
            </svg>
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
            <span className="ec-home-stat-value">{loading ? <span className="ec-home-stat-skeleton" aria-hidden="true" /> : topics.length}</span>
            <span className="ec-home-stat-label">Learning resources</span>
          </div>
          <div className="ec-home-stat">
            <span className="ec-home-stat-value">{loading ? <span className="ec-home-stat-skeleton" aria-hidden="true" /> : topicCount}</span>
            <span className="ec-home-stat-label">Topics</span>
          </div>
          <div className="ec-home-stat">
            <span className="ec-home-stat-value">{loading ? <span className="ec-home-stat-skeleton" aria-hidden="true" /> : tracks.length}</span>
            <span className="ec-home-stat-label">Learning paths</span>
          </div>
          {uid && (
            <div className="ec-home-stat">
              <span className="ec-home-stat-value">{loading ? <span className="ec-home-stat-skeleton" aria-hidden="true" /> : solved}</span>
              <span className="ec-home-stat-label">Completed</span>
            </div>
          )}
        </section>

        <section className="ec-home-tech-strip" aria-label="Technologies covered">
          <span>BUILD SKILLS ACROSS</span>
          <div className="ec-home-tech-list">
            <b>Java</b><i /> <b>Python</b><i /> <b>JavaScript</b><i /> <b>C++</b><i /> <b>SQL</b><i /> <b>Data Structures</b>
          </div>
        </section>

        {!loading && upNext && (
          <section className="ec-home-continue" aria-label="Recommended next step">
            <div className="ec-home-continue-copy">
              <span className="ec-home-section-kicker">
                {solved > 0 ? "Keep your momentum" : "A good place to start"}
              </span>
              <span className="ec-home-continue-eyebrow">UP NEXT IN YOUR LEARNING PATH</span>
              <h2>{upNext.title}</h2>
              <div className="ec-home-continue-meta">
                <span>{upNext.track}</span>
                <span>{upNext.name}</span>
                {upNext.kind !== "article" && (
                  <span className={difficultyColor(upNext.difficulty)}>
                    {upNext.difficulty}
                  </span>
                )}
              </div>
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
            <span className="ec-home-section-kicker">The EatCode approach</span>
            <h2 id="ec-home-benefits-title">Turn what you learn into what you can solve.</h2>
            <p>
              Every concept is a starting point. Understand the fundamentals,
              challenge yourself with problems, and build confidence one topic at a time.
            </p>
          </div>
          <div className="ec-home-benefit-grid">
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">01 / LEARN</span>
              <span className="ec-home-benefit-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none"><path d="M7 6.5A3.5 3.5 0 0 1 10.5 3H26v22H10.5A3.5 3.5 0 0 0 7 28.5v-22Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M7 7h15M12 10.5h9M12 14.5h7M7 25a3.5 3.5 0 0 1 3.5-3.5H26" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
              </span>
              <h3>Understand the fundamentals</h3>
              <p>Explore focused articles that make complex programming concepts easier to understand.</p>
            </article>
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">02 / SOLVE</span>
              <span className="ec-home-benefit-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none"><rect x="3.5" y="5" width="25" height="22" rx="4" stroke="currentColor" strokeWidth="1.8"/><path d="m10 13 3 3-3 3M16 20h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 10h24" stroke="currentColor" strokeWidth="1.8"/></svg>
              </span>
              <h3>Put knowledge to work</h3>
              <p>Apply what you know to programming challenges that test and strengthen your understanding.</p>
            </article>
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">03 / GROW</span>
              <span className="ec-home-benefit-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none"><path d="M5 25V7M5 25h23" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="m9 20 5-6 4 3 8-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M21 8h5v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </span>
              <h3>Build lasting progress</h3>
              <p>See what you have completed, find what to learn next, and pick up where you left off.</p>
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
            <div className="ec-home-track-grid" role="status" aria-busy="true" aria-label="Loading learning paths">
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
                  className="ec-home-track-link"
                >
                  <span className="ec-home-track-link-copy">
                    <strong>{track.track}</strong>
                    <span className="ec-home-track-link-meta">
                      {track.topics} topic{track.topics !== 1 ? "s" : ""}
                      <span aria-hidden="true">·</span>
                      {track.problems} problem{track.problems !== 1 ? "s" : ""}
                    </span>
                  </span>
                  <span className="ec-home-track-arrow" aria-hidden="true">↗</span>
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

        <section className="ec-home-experience" aria-labelledby="ec-home-experience-title">
          <div className="ec-home-experience-heading">
            <span className="ec-home-section-kicker">Learn with intention</span>
            <h2 id="ec-home-experience-title">Build understanding that lasts.</h2>
            <p>Move beyond collecting bookmarks. Build understanding through a repeatable learning routine.</p>
          </div>
          <div className="ec-home-experience-grid">
            <article className="ec-home-experience-card">
              <span className="ec-home-experience-index">01 / READ</span>
              <h3>Start with the why</h3>
              <p>Read focused explanations, follow examples and understand the idea before jumping into a solution.</p>
            </article>
            <article className="ec-home-experience-card">
              <span className="ec-home-experience-index">02 / APPLY</span>
              <h3>Learn by solving</h3>
              <p>Turn concepts into practical skills with programming problems. Try, make mistakes and refine your approach.</p>
            </article>
            <article className="ec-home-experience-card">
              <span className="ec-home-experience-index">03 / REVISIT</span>
              <h3>Keep your progress visible</h3>
              <p>Mark work as complete, revisit important explanations and pick up where you left off.</p>
            </article>
          </div>
        </section>

        <section className="ec-home-study" aria-labelledby="ec-home-study-title">
          <div className="ec-home-study-copy">
            <span className="ec-home-section-kicker">Small steps add up</span>
            <h2 id="ec-home-study-title">Make every session count.</h2>
            <p>You do not need to master everything in one sitting. Choose one topic, give it your attention and return tomorrow for the next step.</p>
            <Link to="/topics" className="ec-home-primary-action">Find your next topic <span aria-hidden="true">→</span></Link>
          </div>
          <div className="ec-home-study-list">
            <div><span>01</span><p><strong>Choose one topic</strong><small>Keep the goal clear and manageable.</small></p></div>
            <div><span>02</span><p><strong>Understand before moving on</strong><small>Take time with examples and tricky details.</small></p></div>
            <div><span>03</span><p><strong>Practice and revisit</strong><small>Build confidence through repetition.</small></p></div>
          </div>
        </section>

        <section className="ec-home-faq" aria-labelledby="ec-home-faq-title">
          <div className="ec-home-faq-heading">
            <span className="ec-home-section-kicker">A few quick answers</span>
            <h2 id="ec-home-faq-title">Getting started with EatCode</h2>
          </div>
          <div className="ec-home-faq-list">
            <details>
              <summary>Where should I start?</summary>
              <p>Open Explore learning paths, choose a subject that matches your goal and begin with its first topic.</p>
            </details>
            <details>
              <summary>Should I read or solve problems first?</summary>
              <p>Start by understanding the concept, then solve a related problem to check whether you can apply it.</p>
            </details>
            <details>
              <summary>Can I continue where I left off?</summary>
              <p>When you are signed in, EatCode can show your completed work and a suggested next item on the homepage.</p>
            </details>
          </div>
        </section>

      </div>
    </main>
  );
};

export default Home;
