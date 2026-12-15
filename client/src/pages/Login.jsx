import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginUser } from "../store/userSlice";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, errorMessage, isLoggedIn } = useSelector(
    (state) => state.userSlice
  );

  useEffect(() => {
    window.scrollTo(0, 100);
  }, []);

  useEffect(() => {
    if (isLoggedIn) navigate("/");
  }, [isLoggedIn, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const resp = await dispatch(loginUser({ email, password }));
    if (resp.meta.requestStatus === "fulfilled") {
      navigate("/");
    }
  };

  return (
    <main className="ec-auth-page ec-login-page ec-auth-redesign">
      <section className="ec-auth-story">
        <Link to="/" className="ec-auth-wordmark">Eat<span>Code</span></Link>
        <div className="ec-auth-story-copy">
          <span className="ec-about-kicker">WELCOME BACK</span>
          <h1>Pick up where<br /><em>your curiosity left off.</em></h1>
          <p>Your saved problems, completed work and learning paths are waiting for you.</p>
        </div>
        <div className="ec-auth-story-foot"><span>LEARN WITH INTENTION</span><span>01 / 02</span></div>
      </section>
      <section className="ec-auth-form-side">
        <div className="ec-auth-card">
          <div className="ec-auth-form-heading"><span className="ec-about-kicker">YOUR ACCOUNT</span><h2>Sign in to EatCode</h2><p>Use your email and password to continue.</p></div>
          {isError && <p className="ec-auth-error" role="alert">{errorMessage}</p>}
          <form onSubmit={handleSubmit} className="ec-auth-form">
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            <label htmlFor="login-password">Password</label>
            <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required minLength={6} />
            <button type="submit" disabled={isLoading}>{isLoading ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span></button>
          </form>
          <p className="ec-auth-switch">New to EatCode? <Link to="/signup">Create an account</Link></p>
          <Link to="/" className="ec-auth-back">← Back to the learning library</Link>
        </div>
      </section>
    </main>
  );
};

export default Login;
