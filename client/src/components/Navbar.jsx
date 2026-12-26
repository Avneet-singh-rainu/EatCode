import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logOut } from "../store/userSlice";
import { useTheme } from "../hooks/useTheme";
import { useBrandSettings } from "../hooks/useBrandSettings";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import SettingsIcon from "@mui/icons-material/Settings";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import ExploreOutlinedIcon from "@mui/icons-material/ExploreOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import CloseIcon from "@mui/icons-material/Close";
import "./Navbar.css";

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
  "ec-nav-icon-button inline-flex h-10 w-10 items-center justify-center rounded-full";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopMenuRef = useRef(null);
  const mobileSheetRef = useRef(null);
  const { isLoggedIn, data: user } = useSelector((state) => state.userSlice);
  const { isDark, toggle } = useTheme();
  const { brand } = useBrandSettings();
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
      <header data-app-chrome className="ec-navbar ec-nav-pill">
        <div className="ec-navbar-inner ec-nav-pill-inner">
          <div className="flex min-w-0 items-center gap-5">
            <Link
              to="/"
              className="ec-nav-brand focus-visible:outline-none"
              aria-label={brand.name + " home"}
            >
              {brand.logoData ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.name + " logo"}
                  className="ec-navbar-brand-logo object-contain"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = "/eatcode-icon.svg?v=2";
                  }}
                />
              ) : (
                <span className="ec-nav-wordmark">
                  {brand.name && brand.name !== "EatCode" ? (
                    brand.name
                  ) : (
                    <>
                      Eat<span>Code</span>
                    </>
                  )}
                </span>
              )}
            </Link>

            <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
              {renderLinks()}
            </nav>
          </div>

          <div className="ec-nav-actions hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={openPalette}
              title="Search everything (Ctrl/⌘ K)"
              aria-label="Search everything"
              className="ec-nav-search ec-nav-search-pill inline-flex h-10 items-center rounded-full border text-sm"
            >
              <SearchOutlinedIcon fontSize="small" />
              <span className="ec-nav-search-label">Search topics</span>
              <kbd>⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={() => go("/settings")}
              title="Settings"
              aria-label="Settings"
              className={`${iconButtonClass} ec-nav-settings-button`}
            >
              <SettingsIcon fontSize="small" />
            </button>
            <button
              type="button"
              onClick={toggle}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="ec-nav-theme-button inline-flex h-10 items-center justify-center gap-2 rounded-full border text-sm"
            >
              {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
              <span className="ec-nav-theme-label">{isDark ? "Light mode" : "Dark mode"}</span>
            </button>

            {isLoggedIn ? (
              <div className="relative ml-1" ref={desktopMenuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((value) => !value)}
                  title={user?.name || "Account"}
                  aria-label="Open account menu"
                  aria-expanded={menuOpen}
                  className="ec-nav-avatar flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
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
              <div className="ec-nav-auth-actions ml-1 flex items-center gap-2">
                <button type="button" onClick={() => go("/login")} className="ec-nav-login inline-flex items-center rounded-full text-sm font-medium">Log in</button>
                <button type="button" onClick={() => go("/signup")} className="ec-nav-signup inline-flex items-center rounded-full text-sm font-semibold">Get started</button>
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
