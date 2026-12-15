import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { signupUser } from "../store/userSlice";

const Signup = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, errorMessage } = useSelector(
    (state) => state.userSlice
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }
    const resp = await dispatch(signupUser({ email, password }));
    if (resp.meta.requestStatus === "fulfilled") {
      navigate("/login");
    }
  };

  const err = localError || (isError ? errorMessage : "");

  return (
    <main className="ec-auth-page ec-signup-page ec-auth-redesign">
      <section className="ec-auth-story">
        <Link to="/" className="ec-auth-wordmark">Eat<span>Code</span></Link>
        <div className="ec-auth-story-copy">
          <span className="ec-about-kicker">START YOUR NEXT CHAPTER</span>
          <h1>Make learning<br /><em>a daily practice.</em></h1>
          <p>Create a free account to keep your progress, bookmark useful problems and build a consistent learning habit.</p>
        </div>
        <div className="ec-auth-story-foot"><span>YOUR JOURNEY, YOUR PACE</span><span>02 / 02</span></div>
      </section>
      <section className="ec-auth-form-side">
        <div className="ec-auth-card">
          <div className="ec-auth-form-heading"><span className="ec-about-kicker">GET STARTED</span><h2>Create your account</h2><p>It takes a moment. Your learning library is ready.</p></div>
          {err && <p className="ec-auth-error" role="alert">{err}</p>}
          <form onSubmit={handleSubmit} className="ec-auth-form">
            <label htmlFor="signup-email">Email address</label>
            <input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            <label htmlFor="signup-password">Password</label>
            <input id="signup-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={6} />
            <label htmlFor="signup-confirm-password">Confirm password</label>
            <input id="signup-confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required minLength={6} />
            <button type="submit" disabled={isLoading}>{isLoading ? "Creating account…" : "Create free account"} <span aria-hidden="true">→</span></button>
          </form>
          <p className="ec-auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
          <Link to="/" className="ec-auth-back">← Back to the learning library</Link>
        </div>
      </section>
    </main>
  );
};

export default Signup;
