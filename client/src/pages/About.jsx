import React from "react";
import { Link } from "react-router-dom";

const PILLARS = [
  { number: "01", title: "Learn with context", copy: "Start with a clear explanation, examples and the ideas behind a problem—not just a prompt." },
  { number: "02", title: "Practice in the same place", copy: "Move from reading to writing and running code without losing the thread of what you learned." },
  { number: "03", title: "Build a learning habit", copy: "Save useful problems, mark completed work and use your progress to decide what comes next." },
];

const About = () => (
  <main className="ec-info-page ec-about-page min-h-screen">
    <section className="ec-about-masthead">
      <div className="ec-info-container">
        <div className="ec-about-overline"><span>THE EATCODE APPROACH</span><span>LEARN · PRACTICE · REPEAT</span></div>
        <div className="ec-about-hero-grid">
          <div>
            <p className="ec-about-index">A learning space for curious developers</p>
            <h1>Understand the idea.<br /><em>Then make it yours.</em></h1>
            <p className="ec-about-lede">EatCode brings programming guides, problem-solving practice and a coding workspace together—so learning feels like one connected process.</p>
            <div className="ec-about-actions">
              <Link to="/topics" className="ec-about-primary">Explore the library <span aria-hidden="true">↗</span></Link>
              <Link to="/signup" className="ec-about-secondary">Create a free account</Link>
            </div>
          </div>
          <div className="ec-about-visual" aria-label="A visual representation of the learning process">
            <div className="ec-about-visual-top"><span>THE LEARNING LOOP</span><span>01 — 03</span></div>
            <div className="ec-about-loop">
              <div className="ec-about-loop-step"><b>01</b><span>Read</span><small>Build understanding</small></div>
              <div className="ec-about-loop-connector" />
              <div className="ec-about-loop-step is-active"><b>02</b><span>Practice</span><small>Turn ideas into code</small></div>
              <div className="ec-about-loop-connector" />
              <div className="ec-about-loop-step"><b>03</b><span>Reflect</span><small>See your progress</small></div>
            </div>
            <div className="ec-about-visual-foot"><span>SMALL STEPS, STRONG FOUNDATIONS</span><span>↗</span></div>
          </div>
        </div>
      </div>
    </section>

    <section className="ec-about-principles ec-info-container">
      <div className="ec-about-section-heading">
        <div><span className="ec-about-kicker">WHY EATCODE</span><h2>One place. A more connected way to learn.</h2></div>
        <p>Good practice starts with understanding. The tools should support that—not get in the way.</p>
      </div>
      <div className="ec-about-pillar-grid">
        {PILLARS.map((pillar) => (
          <article className="ec-about-pillar" key={pillar.number}>
            <span className="ec-about-pillar-number">{pillar.number}</span>
            <div className="ec-about-pillar-rule" />
            <h3>{pillar.title}</h3>
            <p>{pillar.copy}</p>
          </article>
        ))}
      </div>
    </section>

    <section className="ec-about-bottom ec-info-container">
      <div><span className="ec-about-kicker">YOUR NEXT STEP</span><h2>Choose a topic. Start somewhere.</h2><p>Explore the learning library and find a concept worth working on today.</p></div>
      <Link to="/topics" className="ec-about-bottom-link">Find your next topic <span aria-hidden="true">→</span></Link>
    </section>
  </main>
);

export default About;
