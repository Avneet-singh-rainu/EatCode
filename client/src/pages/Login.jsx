import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginUser } from "../store/userSlice";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    typeof location.state?.from === "string" &&
    location.state.from.startsWith("/")
      ? location.state.from
      : "/";
  const { isLoading, isError, errorMessage, isLoggedIn } = useSelector(
    (state) => state.userSlice
  );

  useEffect(() => {
    if (isLoggedIn) navigate(from, { replace: true });
  }, [from, isLoggedIn, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = await dispatch(loginUser({ email: email.trim(), password }));
    if (result.meta.requestStatus === "fulfilled") {
      navigate(from, { replace: true });
    }
  };

  return (
    <main className="ec-auth-page">
      <div className="ec-auth-layout">
        <aside className="ec-auth-aside">
          <Link to="/" className="ec-auth-brand" aria-label="EatCode home">
            <span className="ec-auth-brand-mark">E</span>
            <span>Eat<span>Code</span></span>
          </Link>

          <div className="ec-auth-aside-content">
            <span className="ec-auth-eyebrow">YOUR DEVELOPER LEARNING SPACE</span>
            <h1>Build skills.<br /><span>One concept</span> at a time.</h1>
            <p>Pick up where you left off. Your learning paths, notes, bookmarks and progress are waiting for you.</p>
            <div className="ec-auth-proof">
              <span className="ec-auth-proof-icon">✓</span>
              <span>Learn at your pace. Keep your progress in sync.</span>
            </div>
          </div>

          <div className="ec-auth-aside-footer">
            <span>Learn with intention.</span>
            <span>© {new Date().getFullYear()} EatCode</span>
          </div>
          <div className="ec-auth-orbit ec-auth-orbit-one" aria-hidden="true" />
          <div className="ec-auth-orbit ec-auth-orbit-two" aria-hidden="true" />
        </aside>

        <section className="ec-auth-main">
          <div className="ec-auth-card">
            <div className="ec-auth-mobile-brand">
              <span className="ec-auth-brand-mark">E</span>
              <span>Eat<span>Code</span></span>
            </div>
            <div className="ec-auth-heading">
              <span className="ec-auth-eyebrow">WELCOME BACK</span>
              <h2>Sign in to EatCode</h2>
              <p>Continue your learning journey right where you left it.</p>
            </div>

            {isError && (
              <div className="ec-auth-error" role="alert">
                <span aria-hidden="true">!</span>
                <p>{errorMessage || "We couldn't sign you in. Check your details and try again."}</p>
              </div>
            )}

            <form className="ec-auth-form" onSubmit={handleSubmit}>
              <label className="ec-auth-label" htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                className="ec-auth-input"
                type="email"
                name="email"
                autoComplete="username"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <div className="ec-auth-password-label">
                <label className="ec-auth-label" htmlFor="login-password">Password</label>
              </div>
              <div className="ec-auth-password-wrap">
                <input
                  id="login-password"
                  className="ec-auth-input"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={6}
                />
                <button
                  className="ec-auth-show-password"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button className="ec-auth-submit" type="submit" disabled={isLoading}>
                {isLoading ? (
                  <><span className="ec-auth-spinner" aria-hidden="true" /> Signing you in…</>
                ) : (
                  <>Sign in <span aria-hidden="true">→</span></>
                )}
              </button>
            </form>

            <p className="ec-auth-switch">
              New to EatCode? <Link to="/signup">Create an account</Link>
            </p>
            <Link to="/" className="ec-auth-back">← Back to EatCode</Link>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Login;
