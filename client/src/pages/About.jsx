import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchTopicSummaries, fetchTracks } from "../utils/api";
import "./InfoPages.css";

const FolderIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M2 4h5l1.5 2H14v6a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

const PlayIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 3h12v10H2z" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M6 6.5 10 8l-4 1.5Z" fill="currentColor" />
  </svg>
);

const BarsIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path
      d="M2 13V9M6 13V5M10 13V7M14 13V3"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const STEPS = [
  {
    n: "01",
    title: "Pick a topic",
    text: "Arrays, Strings, and more — each with a curated problem list and difficulty badges.",
    to: "/topics",
    cta: "Browse topics",
    icon: <FolderIcon />,
  },
  {
    n: "02",
    title: "Solve in the editor",
    text: "Read examples, watch the linked walkthrough, then run Java against custom input.",
    to: "/topics/dsa",
    cta: "Try a problem",
    icon: <PlayIcon />,
  },
  {
    n: "03",
    title: "Track progress",
    text: "Mark solves, save bookmarks, and watch your streak and activity grow on your profile.",
    to: "/profile",
    cta: "See your dashboard",
    icon: <BarsIcon />,
  },
];

const About = () => {
  const [stats, setStats] = useState({ problems: 131, tracks: 10 });

  useEffect(() => {
    let active = true;
    Promise.all([fetchTracks(), fetchTopicSummaries()])
      .then(([trackData, topicData]) => {
        if (!active) return;
        const tracks = Array.isArray(trackData) ? trackData : [];
        const topics = Array.isArray(topicData) ? topicData : [];
        const problems = topics.filter((topic) => topic.kind !== "article").length;
        setStats((previous) => ({
          problems: problems > 0 ? problems : previous.problems,
          tracks: tracks.length > 0 ? tracks.length : previous.tracks,
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="ec-info-page ec-about-page">
      <div className="ec-info-container">
        <section className="ec-about-hero" aria-labelledby="about-title">
          <p className="ec-info-eyebrow">About EatCode</p>
          <h1 id="about-title">
            Practice DSA{" "}
            <span className="ec-info-grad">the way interviews test it.</span>
          </h1>
          <p className="ec-info-lead">
            EatCode is a focused Data Structures &amp; Algorithms practice app:
            short problem statements, concrete examples, video walkthroughs,
            and an in-browser Java editor — with your solves, bookmarks, and
            streaks tracked per account.
          </p>
          <div className="ec-info-actions">
            <Link to="/topics" className="ec-info-btn ec-info-btn-primary">
              Start practicing
            </Link>
            <Link to="/signup" className="ec-info-btn ec-info-btn-secondary">
              Create account
            </Link>
          </div>
        </section>

        <section className="ec-about-section" aria-labelledby="how-it-works-title">
          <h2 id="how-it-works-title">How it works</h2>
          <div className="ec-about-steps">
            {STEPS.map((step) => (
              <article key={step.n} className="ec-info-card ec-about-step">
                <div className="ec-about-step-head">
                  <span className="ec-info-icon" aria-hidden="true">
                    {step.icon}
                  </span>
                  <h3>{step.title}</h3>
                </div>
                <p>{step.text}</p>
                <Link to={step.to} className="ec-info-text-link">
                  {step.cta} <span aria-hidden="true">&rarr;</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="ec-about-stats" aria-label="EatCode at a glance">
          <div className="ec-about-stat">
            <strong>{stats.problems}</strong>
            <span>curated problems</span>
          </div>
          <div className="ec-about-stat">
            <strong>{stats.tracks}</strong>
            <span>tracks, beginner to advanced</span>
          </div>
          <div className="ec-about-stat">
            <strong>In-browser</strong>
            <span>Java editor, no setup</span>
          </div>
        </section>
      </div>
    </main>
  );
};

export default About;
