import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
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
const demoSnippets = {
  Java: { file: "Solution.java", lines: ["class Solution {", "  int solve(int[] values) {", "    int answer = 0;", "    // build the solution", "    return answer;", "  }", "}"] },
  Python: { file: "solution.py", lines: ["def solve(values):", "    answer = 0", "    # build the solution", "    return answer", "", "print(solve([1, 2, 3]))"] },
  JavaScript: { file: "solution.js", lines: ["function solve(values) {", "  let answer = 0;", "  // build the solution", "  return answer;", "}", "", "console.log(solve([1, 2, 3]));"] },
};
const Home = () => {
  const [tracks, setTracks] = useState([]);
  const [topics, setTopics] = useState([]);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [demoLanguage, setDemoLanguage] = useState("Java");
  const [trackQuery, setTrackQuery] = useState("");
  const homeRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const stored = getStoredUser();
  const uid = stored?._id || stored?.id;

  useEffect(() => {
    const load = async () => {
      try {
        const [tr, tp] = await Promise.all([fetchTracks(), fetchTopicSummaries()]);
        const validTracks = Array.isArray(tr) ? tr.filter((track) => track && typeof track === "object" && track.track) : [];
        const validTopics = Array.isArray(tp) ? tp.filter((topic) => topic && typeof topic === "object" && (topic._id || topic.id)) : [];
        setTracks(validTracks);
        setTopics(validTopics);
        if (uid) {
          const u = await fetchUserByid(uid).catch(() => null);
          const completed = Array.isArray(u?.completed) ? u.completed : [];
          setCompletedIds(new Set(completed
            .filter((item) => item && (item.questionId || item.questionId === 0))
            .map((item) => String(item.questionId))));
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

  useEffect(() => {
    if (!homeRef.current || shouldReduceMotion) return undefined;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const revealGroups = [
        [".ec-home-benefits-heading > *", ".ec-home-benefits"],
        [".ec-home-benefit-card", ".ec-home-benefit-grid"],
        [".ec-home-paths-heading > *", ".ec-home-paths"],
        [".ec-home-track-link", ".ec-home-track-grid"],
        [".ec-home-method-heading > *", ".ec-home-method"],
        [".ec-home-method-step", ".ec-home-method-grid"],
        [".ec-home-experience-heading > *", ".ec-home-experience"],
        [".ec-home-learning-node", ".ec-home-learning-visual"],
        [".ec-home-study-copy > *", ".ec-home-study"],
        [".ec-home-study-list > div", ".ec-home-study-list"],
        [".ec-home-faq-heading > *", ".ec-home-faq"],
        [".ec-home-faq-list details", ".ec-home-faq-list"],
      ];

      revealGroups.forEach(([items, trigger]) => {
        const elements = gsap.utils.toArray(items);
        if (!elements.length) return;

        gsap.fromTo(
          elements,
          { autoAlpha: 0, y: 42 },
          {
            autoAlpha: 1,
            y: 0,
            ease: "none",
            stagger: 0.12,
            scrollTrigger: {
              trigger,
              start: "top 82%",
              end: "top 38%",
              scrub: 0.7,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      const heroArt = homeRef.current.querySelector(".ec-home-hero-art");
      if (heroArt) {
        gsap.to(heroArt, {
          yPercent: 16,
          rotate: 2,
          ease: "none",
          scrollTrigger: {
            trigger: ".ec-home-hero",
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      }

      const learningVisual = homeRef.current.querySelector(".ec-home-learning-visual-canvas");
      if (learningVisual) {
        gsap.fromTo(
          learningVisual,
          { scale: 0.9, rotate: -2 },
          {
            scale: 1.04,
            rotate: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ".ec-home-learning-visual",
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      }

      gsap.utils.toArray(".ec-home-rain-drop").forEach((drop, index) => {
        gsap.to(drop, {
          y: 180 + (index % 4) * 85,
          ease: "none",
          scrollTrigger: {
            trigger: homeRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.2,
          },
        });
      });
    }, homeRef.current);

    return () => ctx.revert();
  }, [shouldReduceMotion]);

  const topicCount = useMemo(() => {
    return new Set(
      topics
        .map((topic) => (typeof topic.name === "string" ? topic.name.trim() : ""))
        .filter(Boolean)
    ).size;
  }, [topics]);

  const visibleTracks = useMemo(() => {
    const query = trackQuery.trim().toLocaleLowerCase();
    if (!query) return tracks;
    return tracks.filter((track) => track.track.toLocaleLowerCase().includes(query));
  }, [tracks, trackQuery]);

  const upNext = useMemo(
    () => topics.find((t) => !completedIds.has(String(t._id || t.id))) || null,
    [topics, completedIds]
  );

  const problemIds = useMemo(
    () => new Set(topics
      .filter((topic) => topic.kind !== "article")
      .map((topic) => String(topic._id || topic.id))),
    [topics]
  );
  const solved = completedIds.size;
  const problemCount = problemIds.size;
  const rate = problemCount > 0 ? Math.min(100, Math.round((solved / problemCount) * 100)) : 0;
  const activeDemo = demoSnippets[demoLanguage];
  const revealInitial = shouldReduceMotion ? false : { opacity: 0, y: 26 };
  const revealTransition = { duration: 0.65, ease: [0.22, 1, 0.36, 1] };

  const openTopic = (topic) => {
    navigate(
      `/topics/${trackSlug(topic.track)}/${topicSlug(topic.name)}/${topic._id || topic.id}`
    );
  };

  return (
    <main ref={homeRef} className="ec-home-page">
      <svg className="ec-home-rain-field" viewBox="0 0 1440 2400" preserveAspectRatio="none" fill="none" aria-hidden="true">
        {/* Data moving through a simple input → process → output pipeline. */}
        <g className="ec-home-rain-drop ec-home-rain-drop-a" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="105" y="115" width="112" height="54" rx="10" />
          <text x="161" y="148" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-label">INPUT</text>
          <path d="M217 142h76m-10-8 10 8-10 8" />
          <rect x="293" y="115" width="126" height="54" rx="10" />
          <text x="356" y="148" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-label">PROCESS</text>
          <path d="M419 142h76m-10-8 10 8-10 8" />
          <rect x="495" y="115" width="112" height="54" rx="10" />
          <text x="551" y="148" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-label">OUTPUT</text>
          <path d="M161 190v32m0 0-6-8m6 8 6-8" opacity=".7" />
        </g>

        {/* A decision branch: the familiar shape behind if / else logic. */}
        <g className="ec-home-rain-drop ec-home-rain-drop-b" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1125 360 1200 410 1125 460 1050 410Z" />
          <text x="1125" y="416" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-label">IF</text>
          <path d="M1050 410h-62v-38m0 0-7 9m7-9 7 9M1200 410h62v38m0 0-7-9m7 9 7-9" />
          <text x="968" y="355" className="ec-home-rain-label" fill="currentColor" stroke="none">TRUE</text>
          <text x="1268" y="475" className="ec-home-rain-label" fill="currentColor" stroke="none">ELSE</text>
        </g>

        {/* Function signature and a compact code block. */}
        <g className="ec-home-rain-drop ec-home-rain-drop-c" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M285 850h-18v150h18M470 850h18v150h-18" />
          <text x="310" y="880" fill="currentColor" stroke="none" className="ec-home-rain-code-text">function solve(input) {"{"}</text>
          <path d="M322 908h116M322 936h84M322 964h132" opacity=".8" />
          <text x="310" y="1030" fill="currentColor" stroke="none" className="ec-home-rain-code-text">{"}"}</text>
          <path d="M310 1080h160" strokeDasharray="5 8" opacity=".6" />
        </g>

        {/* Array indexing and linked data: structures developers work with daily. */}
        <g className="ec-home-rain-drop ec-home-rain-drop-d" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="870" y="1190" width="66" height="58" rx="7" />
          <rect x="936" y="1190" width="66" height="58" rx="7" />
          <rect x="1002" y="1190" width="66" height="58" rx="7" />
          <text x="903" y="1227" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-code-text">0</text>
          <text x="969" y="1227" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-code-text">1</text>
          <text x="1035" y="1227" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-code-text">2</text>
          <path d="M903 1260v22m66-22v22m66-22v22" opacity=".65" />
          <text x="870" y="1320" fill="currentColor" stroke="none" className="ec-home-rain-label">ARRAY INDEX</text>
        </g>

        {/* Database cylinder with a query flowing in and results flowing out. */}
        <g className="ec-home-rain-drop ec-home-rain-drop-a" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="1170" cy="1760" rx="76" ry="23" />
          <path d="M1094 1760v92c0 13 34 23 76 23s76-10 76-23v-92M1094 1806c0 13 34 23 76 23s76-10 76-23" />
          <text x="1170" y="1800" textAnchor="middle" fill="currentColor" stroke="none" className="ec-home-rain-label">DATABASE</text>
          <path d="M1000 1806h-52m8-8-8 8 8 8M1288 1806h52m-8-8 8 8-8 8" />
        </g>

        {/* Small code tokens tie the larger diagrams together. */}
        <g className="ec-home-rain-drop ec-home-rain-code" fill="currentColor">
          <text x="710" y="570">{"if (ready)"}</text>
          <text x="180" y="1510">{"O(n log n)"}</text>
          <text x="690" y="2070">{"return result;"}</text>
        </g>
      </svg>
      <div className="ec-home-container">
        <motion.section className="ec-home-hero" initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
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

          <motion.div className="ec-home-hero-art" aria-label="Interactive code preview. Choose a language to change the example." initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92, rotate: -2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}>
            <svg className="ec-home-hero-network" viewBox="0 0 520 360" fill="none" aria-hidden="true">
              <path className="ec-home-network-path" d="M42 178 132 72l112 82 104-104 118 100M42 178l102 118 100-142 108 102 114-108M132 72l12 224M244 154l104-104M244 154l100 102" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 8" />
              <circle cx="42" cy="178" r="7" fill="var(--ec-accent)" />
              <circle cx="132" cy="72" r="5" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <circle cx="244" cy="154" r="8" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <circle cx="348" cy="50" r="5" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <circle cx="466" cy="150" r="7" fill="var(--ec-accent)" />
              <circle cx="144" cy="296" r="5" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <circle cx="344" cy="256" r="6" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <circle className="ec-home-network-pulse" cx="244" cy="154" r="19" stroke="var(--ec-accent)" strokeOpacity=".45" />
            </svg>
            <div className="ec-home-art-orbit ec-home-art-orbit-one" />
            <div className="ec-home-art-orbit ec-home-art-orbit-two" />
            <div className="ec-home-code-window">
              <div className="ec-home-code-top"><span /><span /><span /><small>{activeDemo.file}</small></div>
              <div className="ec-home-code-language-tabs" role="tablist" aria-label="Code language">
                {Object.keys(demoSnippets).map((language) => <button key={language} type="button" role="tab" aria-selected={demoLanguage === language} className={demoLanguage === language ? "active" : ""} onClick={() => setDemoLanguage(language)}>{language}</button>)}
              </div>
              <div className="ec-home-code-lines" role="tabpanel" aria-label={`${demoLanguage} example`}>
                {activeDemo.lines.map((line, index) => (
                  <motion.p
                    key={`${demoLanguage}-${index}`}
                    initial={shouldReduceMotion ? false : { opacity: 0, x: -7 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.24, delay: shouldReduceMotion ? 0 : index * 0.035 }}
                  >
                    <i>{String(index + 1).padStart(2, "0")}</i><code>{line || " "}</code>
                  </motion.p>
                ))}
              </div>
              <div className="ec-home-code-status"><span className="ec-home-status-check">✓</span>Switch languages. Keep learning.</div>
            </div>
            <motion.span className="ec-home-art-chip ec-home-art-chip-top" animate={shouldReduceMotion ? {} : { y: [0, -7, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}>Learn</motion.span>
            <motion.span className="ec-home-art-chip ec-home-art-chip-bottom" animate={shouldReduceMotion ? {} : { y: [0, 7, 0] }} transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}>Practice</motion.span>
            <span className="ec-home-art-badge ec-home-art-badge-terminal" aria-hidden="true">
              <svg viewBox="0 0 28 28" fill="none"><rect x="3.5" y="4.5" width="21" height="19" rx="4" /><path d="m8 11 3 3-3 3m6 0h6" /></svg>
              <small>Build</small>
            </span>
            <span className="ec-home-art-badge ec-home-art-badge-brackets" aria-hidden="true">
              <svg viewBox="0 0 28 28" fill="none"><path d="m10 7-6 7 6 7m8-14 6 7-6 7m-2-16-4 18" /></svg>
              <small>Think</small>
            </span>
            <span className="ec-home-art-spark ec-home-art-spark-one" aria-hidden="true">✳</span>
            <span className="ec-home-art-spark ec-home-art-spark-two" aria-hidden="true">＋</span>
          </motion.div>
        </motion.section>

        {!loading && upNext && (
          <motion.section className="ec-home-continue" aria-label="Recommended next step" initial={revealInitial} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={revealTransition}>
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
          </motion.section>
        )}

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

        <motion.section className="ec-home-benefits" initial={revealInitial} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={revealTransition} aria-labelledby="ec-home-benefits-title">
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
                <svg viewBox="0 0 40 40" fill="none"><path d="M8 8.5A4.5 4.5 0 0 1 12.5 4H33v27H12.5A4.5 4.5 0 0 0 8 35.5v-27Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><path d="M8 9h20M15 14h11M15 19h8M8 31a4.5 4.5 0 0 1 4.5-4.5H33" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
              </span>
<h3>Understand the fundamentals</h3>
              <p>Explore focused articles that make complex programming concepts easier to understand.</p>
            </article>
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">02 / SOLVE</span>
              <span className="ec-home-benefit-icon" aria-hidden="true">
                <svg viewBox="0 0 40 40" fill="none"><rect x="4" y="6" width="32" height="28" rx="6" stroke="currentColor" strokeWidth="1.7"/><path d="M4 13h32M12 20l4 4-4 4M21 28h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><circle cx="9" cy="9.5" r="1" fill="currentColor"/></svg>
              </span>
<h3>Put knowledge to work</h3>
              <p>Apply what you know to programming challenges that test and strengthen your understanding.</p>
            </article>
            <article className="ec-home-benefit-card">
              <span className="ec-home-benefit-number">03 / GROW</span>
              <span className="ec-home-benefit-icon" aria-hidden="true">
                <svg viewBox="0 0 40 40" fill="none"><path d="M7 32V8M7 32h27" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><path d="m12 26 7-8 5 4 9-12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M26 10h7v7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </span>
<h3>Build lasting progress</h3>
              <p>See what you have completed, find what to learn next, and pick up where you left off.</p>
            </article>
          </div>
        </motion.section>

        <motion.section className="ec-home-paths" initial={revealInitial} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={revealTransition}>
          <div className="ec-home-section-header">
            <div className="ec-home-paths-heading">
              <span className="ec-home-section-kicker">Choose your direction</span>
              <h2>Explore learning paths</h2>
              <p>Pick a track and make steady progress at your own pace.</p>
              <label className="ec-home-track-search">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="8.75" cy="8.75" r="5.5" /><path d="m13 13 4 4" /></svg>
                <span className="sr-only">Search learning paths</span>
                <input
                  type="search"
                  value={trackQuery}
                  onChange={(event) => setTrackQuery(event.target.value)}
                  placeholder="Find a path, like DSA or Azure"
                />
                {trackQuery && <button type="button" onClick={() => setTrackQuery("")} aria-label="Clear path search">×</button>}
              </label>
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
            visibleTracks.length > 0 ? (
            <div className="ec-home-track-grid">
              {visibleTracks.map((track) => (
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
              <div className="ec-home-empty" aria-live="polite">
                <p>No paths match “{trackQuery}”.</p>
                <button type="button" onClick={() => setTrackQuery("")}>Show all paths</button>
              </div>
            )
          ) : (
            <div className="ec-home-empty">
              <p>No learning paths are available right now.</p>
              <Link to="/topics">Visit Explore</Link>
            </div>
          )}
        </motion.section>

        <motion.section className="ec-home-method" initial={revealInitial} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={revealTransition} aria-labelledby="ec-home-method-title">
          <div className="ec-home-method-heading">
            <span className="ec-home-section-kicker">Think before you code</span>
            <h2 id="ec-home-method-title">A repeatable way to solve harder problems.</h2>
            <p>Good problem solving is a process. Slow down, make the logic clear, then turn that clarity into code.</p>
          </div>
          <div className="ec-home-method-grid">
            <article className="ec-home-method-step">
              <span className="ec-home-method-index">01</span>
              <span className="ec-home-method-label">UNDERSTAND</span>
              <h3>Define the problem</h3>
              <p>Identify the inputs, expected output, constraints and the edge cases hidden in the question.</p>
            </article>
            <article className="ec-home-method-step">
              <span className="ec-home-method-index">02</span>
              <span className="ec-home-method-label">PLAN</span>
              <h3>Choose an approach</h3>
              <p>Start with a straightforward solution. Pick the data structures and steps that fit the task.</p>
            </article>
            <article className="ec-home-method-step">
              <span className="ec-home-method-index">03</span>
              <span className="ec-home-method-label">TRACE</span>
              <h3>Test the logic</h3>
              <p>Walk through a small example by hand. Check boundaries before writing the full implementation.</p>
            </article>
            <article className="ec-home-method-step">
              <span className="ec-home-method-index">04</span>
              <span className="ec-home-method-label">REFINE</span>
              <h3>Improve with purpose</h3>
              <p>Review time and space complexity, then optimize only where the constraints call for it.</p>
            </article>
          </div>
          <div className="ec-home-method-footer">
            <span>Clarity first. Code second.</span>
            <Link to="/topics" className="ec-home-view-all">Put it into practice <span aria-hidden="true">→</span></Link>
          </div>
        </motion.section>

        <motion.section className="ec-home-experience" initial={revealInitial} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={revealTransition} aria-labelledby="ec-home-experience-title">
          <div className="ec-home-experience-heading">
            <span className="ec-home-section-kicker">Learn with intention</span>
            <h2 id="ec-home-experience-title">Build understanding that lasts.</h2>
            <p>Move beyond collecting bookmarks. Build understanding through a repeatable learning routine.</p>

          </div>
          <div className="ec-home-learning-visual" aria-label="An animated illustration of the learning cycle: read, apply, and revisit">
            <svg className="ec-home-learning-visual-canvas" viewBox="0 0 1000 270" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="ec-learning-flow" x1="90" y1="135" x2="910" y2="135" gradientUnits="userSpaceOnUse">
                  <stop stopColor="var(--ec-accent)" stopOpacity=".12" />
                  <stop offset=".5" stopColor="var(--ec-accent)" />
                  <stop offset="1" stopColor="var(--ec-accent)" stopOpacity=".12" />
                </linearGradient>
                <radialGradient id="ec-learning-glow">
                  <stop stopColor="var(--ec-accent)" stopOpacity=".24" />
                  <stop offset="1" stopColor="var(--ec-accent)" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx="500" cy="135" rx="390" ry="92" stroke="var(--ec-accent)" strokeOpacity=".12" strokeDasharray="3 10" />
              <path className="ec-home-learning-flow" d="M105 145C205 25 330 25 500 135S795 245 895 125" stroke="url(#ec-learning-flow)" strokeWidth="3" strokeLinecap="round" />
              <path className="ec-home-learning-flow ec-home-learning-flow-secondary" d="M105 145C205 265 330 245 500 135S795 25 895 125" stroke="var(--ec-accent)" strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="5 9" />
              <circle cx="500" cy="135" r="100" fill="url(#ec-learning-glow)" />
              <circle className="ec-home-learning-orbit" cx="500" cy="135" r="70" stroke="var(--ec-accent)" strokeOpacity=".2" strokeDasharray="2 8" />
              <circle className="ec-home-learning-orbit-dot" cx="500" cy="65" r="5" fill="var(--ec-accent)" />
              <circle className="ec-home-learning-particle" cx="300" cy="73" r="4" fill="var(--ec-accent)" />
              <circle className="ec-home-learning-particle ec-home-learning-particle-two" cx="710" cy="204" r="3" fill="var(--ec-accent)" />
              <circle className="ec-home-learning-particle ec-home-learning-particle-three" cx="825" cy="72" r="3" fill="var(--ec-accent)" />
              <circle cx="105" cy="145" r="17" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <circle cx="500" cy="135" r="22" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <circle cx="895" cy="125" r="17" fill="var(--ec-surface)" stroke="var(--ec-accent)" strokeWidth="2" />
              <path d="m97 145 6 6 11-13M490 135l7 7 14-16M887 125l6 6 11-13" stroke="var(--ec-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="ec-home-learning-node ec-home-learning-node-read"><span>01</span><strong>Read</strong><small>Build the mental model</small></div>
            <div className="ec-home-learning-node ec-home-learning-node-apply"><span>02</span><strong>Apply</strong><small>Turn ideas into skills</small></div>
            <div className="ec-home-learning-node ec-home-learning-node-revisit"><span>03</span><strong>Revisit</strong><small>Make knowledge stick</small></div>
            <div className="ec-home-learning-core"><strong>Learn. Practice. Grow.</strong><small>Progress is a cycle.</small></div>
          </div>
          <div className="ec-home-experience-grid">
            <article className="ec-home-experience-card">
              <span className="ec-home-experience-icon"><svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M7 7h22v23H7z" stroke="currentColor" strokeWidth="1.5"/><path d="M12 13h12M12 18h12M12 23h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></span>
              <span className="ec-home-experience-index">01 / READ</span>
              <h3>Start with the why</h3>
              <p>Read focused explanations, follow examples and understand the idea before jumping into a solution.</p>
            </article>
            <article className="ec-home-experience-card">
              <span className="ec-home-experience-icon"><svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="m7 11 7 7-7 7M18 25h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><rect x="3" y="4" width="30" height="28" rx="5" stroke="currentColor" strokeWidth="1.4" opacity=".55"/></svg></span>
              <span className="ec-home-experience-index">02 / APPLY</span>
              <h3>Learn by solving</h3>
              <p>Turn concepts into practical skills with programming problems. Try, make mistakes and refine your approach.</p>
            </article>
            <article className="ec-home-experience-card">
              <span className="ec-home-experience-icon"><svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M6 28V8M6 28h25M11 23l6-7 5 4 8-10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><path d="M24 15h6v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
              <span className="ec-home-experience-index">03 / REVISIT</span>
              <h3>Keep your progress visible</h3>
              <p>Mark work as complete, revisit important explanations and pick up where you left off.</p>
            </article>
          </div>
        </motion.section>

        <motion.section className="ec-home-study" initial={revealInitial} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={revealTransition} aria-labelledby="ec-home-study-title">
          <div className="ec-home-study-copy">
            <span className="ec-home-section-kicker">Small steps add up</span>
            <h2 id="ec-home-study-title">Make every session count.</h2>
            <p>You do not need to master everything in one sitting. Choose one topic, give it your attention and return tomorrow for the next step.</p>
            <Link to="/topics" className="ec-home-primary-action">Find your next topic <span aria-hidden="true">→</span></Link>
          </div>
          <div className="ec-home-study-list" aria-label="A simple learning routine">
            <svg className="ec-home-study-art" viewBox="0 0 420 54" fill="none" aria-hidden="true">
              <path d="M12 27H408" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 7" opacity=".28"/>
              <circle cx="18" cy="27" r="8" fill="var(--ec-accent)" fillOpacity=".16" stroke="var(--ec-accent)"/>
              <circle cx="210" cy="27" r="8" fill="var(--ec-accent)" fillOpacity=".16" stroke="var(--ec-accent)"/>
              <circle cx="402" cy="27" r="8" fill="var(--ec-accent)" fillOpacity=".16" stroke="var(--ec-accent)"/>
              <path d="m14 27 3 3 5-6M206 27l3 3 5-6M398 27l3 3 5-6" stroke="var(--ec-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <div><span>01</span><p><strong>Choose one topic</strong><small>Keep the goal clear and manageable.</small></p></div>
            <div><span>02</span><p><strong>Understand before moving on</strong><small>Take time with examples and tricky details.</small></p></div>
            <div><span>03</span><p><strong>Practice and revisit</strong><small>Build confidence through repetition.</small></p></div>
          </div>
        </motion.section>

        <motion.section className="ec-home-faq" initial={revealInitial} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={revealTransition} aria-labelledby="ec-home-faq-title">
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
        </motion.section>

      </div>
    </main>
  );
};

export default Home;
