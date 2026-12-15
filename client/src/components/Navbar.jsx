import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logOut } from "../store/userSlice";
import { useTheme } from "../hooks/useTheme";
import { SITE } from "../config/site";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import SettingsIcon from "@mui/icons-material/Settings";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import ExploreOutlinedIcon from "@mui/icons-material/ExploreOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import CloseIcon from "@mui/icons-material/Close";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/topics", label: "Explore" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

function initials(name) {
  return (name || "?")
    .split(/[@\s._-]+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function isAdminUser(user) {
  const currentUser = Array.isArray(user) ? user[0] : user;
  return currentUser?.role === "admin";
}

const navLinkClass = ({ isActive }) =>
  `ec-nav-link ${isActive ? "ec-nav-link-active" : ""}`;

const iconButtonClass =
  "ec-nav-icon-button inline-flex h-9 w-9 items-center justify-center rounded-xl";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopMenuRef = useRef(null);
  const mobileSheetRef = useRef(null);
  const { isLoggedIn, data: user } = useSelector((state) => state.userSlice);
  const { isDark, toggle } = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  // The reader/editor needs the full viewport on small screens.
  const isReaderRoute =
    /^\/topics\/[^/]+\/[^/]+\/[^/]+\/?$/.test(location.pathname) ||
    /^\/topics\/[^/]+\/[^/]+\/?$/.test(location.pathname);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const closeOnOutsideClick = (event) => {
      if (
        menuOpen &&
        !desktopMenuRef.current?.contains(event.target) &&
        !mobileSheetRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("mousedown", closeOnOutsideClick);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen || !window.matchMedia("(max-width: 767px)").matches) {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const handleLogOut = () => {
    dispatch(logOut());
    setMenuOpen(false);
    navigate("/");
  };

  const go = (to) => {
    setMenuOpen(false);
    navigate(to);
  };

  const openPalette = () => {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("eatcode:palette-open"));
  };

  const renderLinks = () =>
    LINKS.map((link) => (
      <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
        {link.label}
      </NavLink>
    ));

  return (
    <>
      <header
        data-app-chrome
        className="ec-navbar sticky top-0 z-30 border-b backdrop-blur-xl"
      >
        <div className="ec-navbar-inner mx-auto flex h-14 w-full items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-7">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none"
              aria-label="EatCode home"
            >
              <img
                src={SITE.logo}
                alt={SITE.logoAlt}
                className="h-8 w-8 rounded-xl object-cover shadow-sm"
                onError={(event) => {
                  event.currentTarget.src =
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23059669' rx='8'/%3E%3Ctext x='16' y='22' font-family='Arial' font-size='20' font-weight='bold' fill='white' text-anchor='middle'%3EE%3C/text%3E%3C/svg%3E";
                }}
              />
              <span className="text-[15px] font-extrabold tracking-tight text-[var(--ec-text)]">
                Eat<span className="text-[var(--ec-accent)]">Code</span>
              </span>
            </Link>

            <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
              {renderLinks()}
            </nav>
          </div>

          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={openPalette}
              title="Search everything (Ctrl/⌘ K)"
              aria-label="Search everything"
              className="ec-nav-search mr-1 inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-xs"
            >
              <span aria-hidden="true" className="text-base leading-none">⌕</span>
              <span>Search</span>
              <kbd className="ml-3 rounded-md border px-1.5 py-0.5 text-[10px] font-medium">⌘ K</kbd>
            </button>

            <button type="button" onClick={() => go("/settings")} title="Settings" aria-label="Settings" className={iconButtonClass}>
              <SettingsIcon fontSize="small" />
            </button>
            <button
              type="button"
              onClick={toggle}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className={iconButtonClass}
            >
              {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
            </button>

            {isLoggedIn ? (
              <div className="relative ml-1" ref={desktopMenuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((value) => !value)}
                  title={user?.name || "Account"}
                  aria-label="Open account menu"
                  aria-expanded={menuOpen}
                  className="ec-nav-avatar flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold"
                >
                  {initials(user?.name)}
                </button>
                {menuOpen && (
                  <div className="ec-nav-dropdown absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border py-1.5">
                    <div className="border-b px-3.5 py-3" style={{ borderColor: "var(--ec-border)" }}>
                      <p className="truncate text-sm font-semibold text-[var(--ec-text)]">{user?.name || "Your account"}</p>
                      <p className="mt-0.5 text-xs text-[var(--ec-text-muted)]">Account menu</p>
                    </div>
                    <button type="button" className="ec-nav-menu-item" onClick={() => go("/profile")}>Profile</button>
                    <button type="button" className="ec-nav-menu-item" onClick={() => go("/settings")}>Settings</button>
                    {isAdminUser(user) && <button type="button" className="ec-nav-menu-item" onClick={() => go("/admin")}>Admin</button>}
                    <div className="my-1 border-t" style={{ borderColor: "var(--ec-border)" }} />
                    <button type="button" className="ec-nav-menu-item ec-nav-menu-danger" onClick={handleLogOut}>Log out</button>
                  </div>
                )}
              </div>
            ) : (
              <div className="ml-1 flex items-center gap-2">
                <button type="button" onClick={() => go("/login")} className="ec-nav-login rounded-xl px-3.5 py-2 text-sm font-semibold">Log in</button>
                <button type="button" onClick={() => go("/signup")} className="ec-nav-signup rounded-xl px-4 py-2 text-sm font-semibold">Get started</button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={isLoggedIn ? "Open account menu" : "Open account options"}
              aria-haspopup="dialog"
              className="ec-mobile-account-button"
            >
              {isLoggedIn ? initials(user?.name) : <PersonOutlineOutlinedIcon fontSize="small" />}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className={`ec-mobile-bottom-nav md:hidden ${isReaderRoute ? "ec-mobile-bottom-nav-reader" : ""}`}
      >
        <NavLink to="/" end className={({ isActive }) => `ec-mobile-tab ${isActive ? "is-active" : ""}`}>
          <HomeOutlinedIcon />
          <span>Home</span>
        </NavLink>
        <NavLink to="/topics" className={({ isActive }) => `ec-mobile-tab ${isActive ? "is-active" : ""}`}>
          <ExploreOutlinedIcon />
          <span>Explore</span>
        </NavLink>
        <button type="button" onClick={openPalette} className="ec-mobile-tab" aria-label="Search EatCode">
          <SearchOutlinedIcon />
          <span>Search</span>
        </button>
        <NavLink to="/profile" className={({ isActive }) => `ec-mobile-tab ${isActive ? "is-active" : ""}`}>
          <PersonOutlineOutlinedIcon />
          <span>Profile</span>
        </NavLink>
      </nav>

      {menuOpen && (
        <div className="ec-mobile-sheet-backdrop md:hidden" onClick={() => setMenuOpen(false)}>
          <section
            ref={mobileSheetRef}
            className="ec-mobile-account-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Account and settings"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ec-mobile-sheet-handle" aria-hidden="true" />
            <div className="ec-mobile-sheet-heading">
              <div className="ec-mobile-sheet-identity">
                <span className="ec-mobile-sheet-avatar">{isLoggedIn ? initials(user?.name) : <PersonOutlineOutlinedIcon />}</span>
                <span>
                  <strong>{isLoggedIn ? (user?.name || "Your account") : "Welcome to EatCode"}</strong>
                  <small>{isLoggedIn ? "Account and preferences" : "Sign in to save your progress"}</small>
                </span>
              </div>
              <button type="button" className="ec-mobile-sheet-close" onClick={() => setMenuOpen(false)} aria-label="Close account menu">
                <CloseIcon fontSize="small" />
              </button>
            </div>

            {isLoggedIn ? (
              <div className="ec-mobile-sheet-links">
                <button type="button" onClick={() => go("/profile")}>Profile</button>
                <button type="button" onClick={() => go("/settings")}>Settings</button>
                {isAdminUser(user) && <button type="button" onClick={() => go("/admin")}>Admin dashboard</button>}
                <button type="button" onClick={toggle} className="ec-mobile-theme-action">
                  {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
                  <span>{isDark ? "Switch to light mode" : "Switch to dark mode"}</span>
                </button>
                <button type="button" onClick={handleLogOut} className="ec-mobile-sheet-logout">Log out</button>
              </div>
            ) : (
              <div className="ec-mobile-sheet-auth-actions">
                <button type="button" onClick={() => go("/login")} className="ec-nav-mobile-secondary">Log in</button>
                <button type="button" onClick={() => go("/signup")} className="ec-nav-signup">Create account</button>
                <button type="button" onClick={toggle} className="ec-mobile-theme-action">
                  {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
                  <span>{isDark ? "Switch to light mode" : "Switch to dark mode"}</span>
                </button>
              </div>
            )}
            <div className="ec-mobile-sheet-secondary-links">
              <Link to="/about" onClick={() => setMenuOpen(false)}>About</Link>
              <Link to="/contact" onClick={() => setMenuOpen(false)}>Contact</Link>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default Navbar;
