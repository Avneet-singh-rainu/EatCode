import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { signupUser } from "../store/userSlice";

const Signup = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, errorMessage } = useSelector(
    (state) => state.userSlice
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLocalError("");

    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }

    const result = await dispatch(
      signupUser({ email: email.trim(), password })
    );

    if (result.meta.requestStatus === "fulfilled") {
      navigate("/login", { replace: true });
    }
  };

  const error = localError || (isError ? errorMessage : "");

  return (
    <main className="ec-auth-page">
      <div className="ec-auth-layout">
        <aside className="ec-auth-aside">
          <Link to="/" className="ec-auth-brand" aria-label="EatCode home">
            <span className="ec-auth-brand-mark">E</span>
            <span>
              Eat<span>Code</span>
            </span>
          </Link>

          <div className="ec-auth-aside-content">
            <span className="ec-auth-eyebrow">YOUR DEVELOPER LEARNING SPACE</span>
            <h1>
              Start building.
              <br />
              <span>Keep growing</span> every day.
            </h1>
            <p>
              Create your space to learn, practise and track your progress.
              Your next coding milestone starts here.
            </p>
            <div className="ec-auth-proof">
              <span className="ec-auth-proof-icon">✓</span>
              <span>One account. Your learning journey, all in one place.</span>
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
              <span>
                Eat<span>Code</span>
              </span>
            </div>

            <div className="ec-auth-heading">
              <span className="ec-auth-eyebrow">GET STARTED FOR FREE</span>
              <h2>Create your account</h2>
              <p>Join EatCode and make your next learning session count.</p>
            </div>

            {error && (
              <div className="ec-auth-error" role="alert">
                <span aria-hidden="true">!</span>
                <p>{error}</p>
              </div>
            )}

            <form className="ec-auth-form" onSubmit={handleSubmit}>
              <label className="ec-auth-label" htmlFor="signup-email">
                Email address
              </label>
              <input
                id="signup-email"
                className="ec-auth-input"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <div className="ec-auth-password-label">
                <label className="ec-auth-label" htmlFor="signup-password">
                  Password
                </label>
              </div>
              <div className="ec-auth-password-wrap">
                <input
                  id="signup-password"
                  className="ec-auth-input"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  placeholder="Create a password"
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

              <div className="ec-auth-password-label">
                <label className="ec-auth-label" htmlFor="signup-confirm-password">
                  Confirm password
                </label>
              </div>
              <div className="ec-auth-password-wrap">
                <input
                  id="signup-confirm-password"
                  className="ec-auth-input"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Enter your password again"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  minLength={6}
                />
                <button
                  className="ec-auth-show-password"
                  type="button"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button
                className="ec-auth-submit"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="ec-auth-spinner" aria-hidden="true" />
                    Creating your account…
                  </>
                ) : (
                  <>
                    Create account <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>

            <p className="ec-auth-switch">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
            <Link to="/" className="ec-auth-back">
              ← Back to EatCode
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Signup;
