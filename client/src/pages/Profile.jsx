import React from "react";
import { Link } from "react-router-dom";
import UserDashboard from "../components/DashBoard";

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
  return (name || "?").split(/[@\\s._-]+/).filter(Boolean).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}

const Profile = () => {
  const user = getStoredUser();

  if (!user) {
    return (
      <main className="ec-profile-page ec-profile-guest min-h-screen">
        <section className="ec-profile-guest-card">
          <span className="ec-about-kicker">YOUR LEARNING SPACE</span>
          <h1>Your progress<br /><em>starts here.</em></h1>
          <p>Sign in to see completed problems, saved work and your learning activity in one place.</p>
          <Link to="/login">Log in to EatCode <span aria-hidden="true">→</span></Link>
        </section>
      </main>
    );
  }

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("default", { month: "long", year: "numeric" })
    : null;

  return (
    <main className="ec-profile-page min-h-screen">
      <div className="ec-profile-container">
        <header className="ec-profile-heading">
          <div className="ec-profile-identity">
            <div className="ec-profile-avatar">{initials(user.name)}</div>
            <div><span className="ec-about-kicker">YOUR EATCODE SPACE</span><h1>{user.name || "Learner"}</h1><p>{memberSince ? `Learning with EatCode since ${memberSince}` : "Your learning activity and progress"}</p></div>
          </div>
          <div className="ec-profile-heading-actions"><Link to="/settings">Preferences <span aria-hidden="true">↗</span></Link><Link to="/topics" className="ec-profile-primary">Continue learning <span aria-hidden="true">→</span></Link></div>
        </header>
        <div className="ec-profile-dashboard-heading"><div><span className="ec-about-kicker">AT A GLANCE</span><h2>Your learning overview</h2></div><p>A record of the work you've put in, and a guide to what comes next.</p></div>
        <UserDashboard />
      </div>
    </main>
  );
};

export default Profile;
