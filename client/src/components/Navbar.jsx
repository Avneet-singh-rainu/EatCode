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
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const { isLoggedIn, data: user } = useSelector((state) => state.userSlice);
  const { isDark, toggle } = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const close = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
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
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("eatcode:palette-open"));
  };

  const renderLinks = (mobile = false) =>
    LINKS.map((link) => (
      <NavLink
        key={link.to}
        to={link.to}
        end={link.end}
        onClick={mobile ? () => setOpen(false) : undefined}
        className={navLinkClass}
      >
        {link.label}
      </NavLink>
    ));

  return (
    <header
      data-app-chrome
      className="ec-navbar sticky top-0 z-30 border-b backdrop-blur-xl"
    >
      <div className="ec-navbar-inner mx-auto flex h-14 w-full items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-7">
          <Link
            to="/"
            onClick={() => setOpen(false)}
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

          <button
            type="button"
            onClick={() => go("/settings")}
            title="Settings"
            aria-label="Settings"
            className={iconButtonClass}
          >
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
            <div className="relative ml-1" ref={menuRef}>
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
                    <p className="truncate text-sm font-semibold text-[var(--ec-text)]">
                      {user?.name || "Your account"}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ec-text-muted)]">Account menu</p>
                  </div>
                  <button type="button" className="ec-nav-menu-item" onClick={() => go("/profile")}>
                    Profile
                  </button>
                  <button type="button" className="ec-nav-menu-item" onClick={() => go("/settings")}>
                    Settings
                  </button>
                  {isAdminUser(user) && (
                    <button type="button" className="ec-nav-menu-item" onClick={() => go("/admin")}>
                      Admin
                    </button>
                  )}
                  <div className="my-1 border-t" style={{ borderColor: "var(--ec-border)" }} />
                  <button type="button" className="ec-nav-menu-item ec-nav-menu-danger" onClick={handleLogOut}>
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="ml-1 flex items-center gap-2">
              <button type="button" onClick={() => go("/login")} className="ec-nav-login rounded-xl px-3.5 py-2 text-sm font-semibold">
                Log in
              </button>
              <button type="button" onClick={() => go("/signup")} className="ec-nav-signup rounded-xl px-4 py-2 text-sm font-semibold">
                Get started
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Search everything"
            className={iconButtonClass}
          >
            <span aria-hidden="true" className="text-xl leading-none">⌕</span>
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label="Toggle theme"
            className={iconButtonClass}
          >
            {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className={iconButtonClass}
          >
            {open ? <CloseIcon fontSize="small" /> : <MenuIcon fontSize="small" />}
          </button>
        </div>
      </div>

      {open && (
        <nav aria-label="Mobile navigation" className="ec-mobile-nav border-t px-4 pb-4 pt-3 md:hidden">
          <div className="flex flex-col gap-1">
            {renderLinks(true)}
            <NavLink to="/profile" onClick={() => setOpen(false)} className={navLinkClass}>
              Profile
            </NavLink>
            <NavLink to="/settings" onClick={() => setOpen(false)} className={navLinkClass}>
              Settings
            </NavLink>
            {isAdminUser(user) && (
              <NavLink to="/admin" onClick={() => setOpen(false)} className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </div>
          <div className="mt-3 flex gap-2 border-t pt-3" style={{ borderColor: "var(--ec-border)" }}>
            {isLoggedIn ? (
              <button type="button" onClick={handleLogOut} className="ec-nav-mobile-secondary flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold">
                Log out{user?.name ? ` · ${user.name}` : ""}
              </button>
            ) : (
              <>
                <button type="button" onClick={() => go("/login")} className="ec-nav-mobile-secondary flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold">
                  Log in
                </button>
                <button type="button" onClick={() => go("/signup")} className="ec-nav-signup flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold">
                  Get started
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
