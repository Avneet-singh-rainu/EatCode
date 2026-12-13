// Navbar.js
import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logOut } from "../store/userSlice";
import { useTheme } from "../hooks/useTheme";
import { SITE } from "../config/site";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import SettingsIcon from "@mui/icons-material/Settings";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/topics", label: "Topics" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

function initials(name) {
  return (name || "?")
    .split(/[@\s._-]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function isAdminUser(user) {
  const u = Array.isArray(user) ? user[0] : user;
  return u?.role === "admin";
}

const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-sm font-medium ${
    isActive
      ? "text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-slate-800"
      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
  }`;

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const { isLoggedIn, data: user } = useSelector((state) => state.userSlice);
  const { isDark, toggle } = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const handleLogOut = () => {
    dispatch(logOut());
    setOpen(false);
    setMenuOpen(false);
    navigate("/");
  };

  const go = (to) => {
    setOpen(false);
    setMenuOpen(false);
    navigate(to);
  };

  const openPalette = () => {
    setOpen(false);
    window.dispatchEvent(new CustomEvent("eatcode:palette-open"));
  };

  const menuItem =
    "w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800";

  return (
    <header
      data-app-chrome
      className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200 dark:border-slate-800"
    >
      <div className="w-full px-4 h-14 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <img
            src={SITE.logo}
            alt={SITE.logoAlt}
            className="w-8 h-8 rounded-lg object-cover"
            onError={(e) => {
              e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2310b981' rx='6'/%3E%3Ctext x='16' y='22' font-family='Arial' font-size='20' font-weight='bold' fill='white' text-anchor='middle'%3E%3C/text%3E%3C/svg%3E";
            }}
          />
          <span className="text-emerald-700 dark:text-emerald-300 font-bold">
            EatCode
          </span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop auth */}
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={openPalette}
            title="Search everything (Ctrl/⌘ K)"
            aria-label="Search everything"
            className="hidden lg:flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <span aria-hidden="true">⌕</span>
            <span>Search</span>
            <kbd className="rounded border border-slate-200 px-1 py-0.5 text-[10px] text-slate-400 dark:border-slate-600 dark:text-slate-500">
              ⌘K
            </kbd>
          </button>
          <button
            onClick={() => go("/settings")}
            title="Settings"
            aria-label="Settings"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
          >
            <SettingsIcon />
          </button>
          <button
            onClick={toggle}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
          >
            {isDark ? <LightModeIcon /> : <DarkModeIcon />}
          </button>
          {isLoggedIn ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                title={user?.name}
                className="w-8 h-8 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold text-white"
              >
                {initials(user?.name)}
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-1 shadow-none">
                  <button className={menuItem} onClick={() => go("/profile")}>
                    Profile
                  </button>
                  <button className={menuItem} onClick={() => go("/settings")}>
                    Settings
                  </button>
                  {isAdminUser(user) && (
                    <button className={menuItem} onClick={() => go("/admin")}>
                      Admin
                    </button>
                  )}
                  <button className={menuItem} onClick={handleLogOut}>
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                onClick={() => go("/login")}
                className="text-sm px-3 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
              >
                Log in
              </button>
              <button
                onClick={() => go("/signup")}
                className="text-sm px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
              >
                Sign up
              </button>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <div className="md:hidden flex items-center gap-1">
          <button
            onClick={openPalette}
            aria-label="Search everything"
            className="text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white p-2"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ⌕
            </span>
          </button>
          <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white p-2"
          >
            {isDark ? <LightModeIcon /> : <DarkModeIcon />}
          </button>
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            className="text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white p-2"
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      {open && (
        <nav className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-3 space-y-1">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
              className={linkClass}
            >
              {l.label}
            </NavLink>
          ))}
          <NavLink
            to="/profile"
            onClick={() => setOpen(false)}
            className={linkClass}
          >
            Profile
          </NavLink>
          <NavLink
            to="/settings"
            onClick={() => setOpen(false)}
            className={linkClass}
          >
            Settings
          </NavLink>
          {isAdminUser(user) && (
            <NavLink
              to="/admin"
              onClick={() => setOpen(false)}
              className={linkClass}
            >
              Admin
            </NavLink>
          )}
          <div className="pt-2 flex gap-2">
            {isLoggedIn ? (
              <button
                onClick={handleLogOut}
                className="flex-1 text-sm px-3 py-2 rounded-lg bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
              >
                Log out{user?.name ? ` (${user.name})` : ""}
              </button>
            ) : (
              <>
                <button
                  onClick={() => go("/login")}
                  className="flex-1 text-sm px-3 py-2 rounded-lg bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                >
                  Log in
                </button>
                <button
                  onClick={() => go("/signup")}
                  className="flex-1 text-sm px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold"
                >
                  Sign up
                </button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
