import React from "react";
import { Link } from "react-router-dom";
import UserDashboard from "../components/DashBoard";
import "./Profile.css";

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

function initials(name) {
  return (name || "EatCode")
    .split(/[@\\s._-]+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatMemberSince(createdAt) {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en", { month: "long", year: "numeric" });
}

const Profile = () => {
  const user = getStoredUser();

  if (!user) {
    return (
      <main className="ec-profile-page ec-profile-logged-out">
        <section className="ec-profile-login-card">
          <div className="ec-profile-monogram" aria-hidden="true">E</div>
          <span className="ec-profile-kicker">YOUR LEARNING SPACE</span>
          <h1>Your progress starts here.</h1>
          <p>Sign in to see your coding activity, saved problems and learning progress in one place.</p>
          <div className="ec-profile-login-actions">
            <Link to="/login" className="ec-profile-primary-action">Sign in <span aria-hidden="true">→</span></Link>
            <Link to="/signup" className="ec-profile-secondary-action">Create account</Link>
          </div>
          <Link to="/topics" className="ec-profile-back-link">Explore learning paths</Link>
        </section>
      </main>
    );
  }

  const displayName = user.name || user.email?.split("@")[0] || "Coder";
  const memberSince = formatMemberSince(user.createdAt);

  return (
    <main className="ec-profile-page">
      <div className="ec-profile-shell">
        <div className="ec-profile-page-heading">
          <div>
            <span className="ec-profile-kicker">YOUR SPACE</span>
            <h1>Profile</h1>
            <p>Your learning journey, all in one place.</p>
          </div>
          <Link to="/settings" className="ec-profile-settings-link">
            <span aria-hidden="true">⚙</span> Settings
          </Link>
        </div>

        <section className="ec-profile-hero" aria-label="Profile information">
          <div className="ec-profile-hero-glow" aria-hidden="true" />
          <div className="ec-profile-identity">
            <div className="ec-profile-avatar">{initials(displayName)}</div>
            <div className="ec-profile-identity-copy">
              <span className="ec-profile-member-label">EATCODE MEMBER</span>
              <h2>{displayName}</h2>
              {user.email && <p className="ec-profile-email">{user.email}</p>}
              <div className="ec-profile-meta">
                <span><i aria-hidden="true" /> Active account</span>
                {memberSince && <span>Joined {memberSince}</span>}
              </div>
            </div>
          </div>
          <div className="ec-profile-hero-actions">
            <Link to="/topics" className="ec-profile-primary-action">Continue learning <span aria-hidden="true">→</span></Link>
            <Link to="/settings" className="ec-profile-hero-secondary">Manage account</Link>
          </div>
        </section>

        <section className="ec-profile-section-heading">
          <div>
            <span className="ec-profile-kicker">OVERVIEW</span>
            <h2>Your progress</h2>
            <p>A snapshot of your consistency, practice and saved work.</p>
          </div>
          <Link to="/topics" className="ec-profile-text-link">Explore topics <span aria-hidden="true">↗</span></Link>
        </section>

        <div className="ec-profile-dashboard">
          <UserDashboard />
        </div>

        <footer className="ec-profile-footer">
          <span>Small steps. Strong fundamentals. Better code.</span>
          <Link to="/topics">Find your next challenge <span aria-hidden="true">→</span></Link>
        </footer>
      </div>
    </main>
  );
};

export default Profile;
