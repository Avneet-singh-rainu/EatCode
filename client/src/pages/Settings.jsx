import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { useTheme } from "../hooks/useTheme";
import { useBrandSettings } from "../hooks/useBrandSettings";
import {
  APP_FONT_SIZES,
  useAppFontSize,
} from "../hooks/useAppFontSize";
import {
  DEFAULT_SIDEBAR_WIDTH,
  LINE_SPACING_VALUES,
  SIDEBAR_STATE_KEY,
  SIDEBAR_WIDTH_KEY,
  useReaderSettings,
} from "../hooks/useReaderSettings";

const Section = ({ title, description, children, hidden = false }) => (
  <section hidden={hidden} className="ec-settings-section rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
      {title}
    </h2>
    {description && (
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {description}
      </p>
    )}
    <div className="mt-4">{children}</div>
  </section>
);

// Label + a row of predefined choices. No free-form values anywhere.
const Choice = ({ label, value, options, onChange, renderHint = true }) => (
  <div className="ec-settings-choice py-2.5 first:pt-0 last:pb-0">
    <div className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
    </div>
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = value === option.key;
        return (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.key)}
            className={`rounded-lg border px-3 py-1.5 text-sm transition ${
              active
                ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800 ring-1 ring-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800"
            }`}
            title={option.hint}
            style={option.font ? { fontFamily: option.font } : undefined}
          >
            {option.label}
            {renderHint && option.hint && (
              <span className="ml-1.5 hidden text-[0.6875rem] font-normal text-slate-500 sm:inline dark:text-slate-400">
                {option.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </div>
);

const Toggle = ({ label, description, checked, onChange }) => (
  <div className="ec-settings-toggle flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
    <div className="min-w-0">
      <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {label}
      </div>
      {description && (
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
        checked
          ? "bg-emerald-600"
          : "bg-slate-300 dark:bg-slate-700"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  </div>
);

const Settings = () => {
  const { theme, setTheme } = useTheme();
  const { brand, updateBrand, saveBrand, resetBrand } = useBrandSettings();
  const { data: currentUser } = useSelector((state) => state.userSlice);
  const activeUser = Array.isArray(currentUser) ? currentUser[0] : currentUser;
  const isAdmin = activeUser?.role === "admin";
  const [brandSaving, setBrandSaving] = useState(false);
  const [brandMessage, setBrandMessage] = useState("");
  const readBrandImage = (field) => (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowed = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/svg+xml"];
    if (!allowed.includes(file.type) || file.size > 512 * 1024) {
      setBrandMessage("Choose a PNG, JPEG, WebP, AVIF or SVG file smaller than 512KB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateBrand(field, String(reader.result));
    reader.onerror = () => setBrandMessage("Could not read the selected image.");
    reader.readAsDataURL(file);
  };
  const handleSaveBrand = async () => {
    setBrandSaving(true);
    setBrandMessage("");
    try {
      await saveBrand();
      setBrandMessage("Branding saved. All visitors will receive the updated identity.");
    } catch (error) {
      setBrandMessage(error.response?.data?.message || "Could not save branding.");
    } finally {
      setBrandSaving(false);
    }
  };
  const { size, setSize } = useAppFontSize();
  const { settings, setSetting, options, remoteReady } = useReaderSettings();

  const [sidebarMode, setSidebarMode] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STATE_KEY) === "collapsed"
        ? "collapsed"
        : "open";
    } catch {
      return "open";
    }
  });
  const [widthReset, setWidthReset] = useState(false);
  const [activeTab, setActiveTab] = useState("appearance");
  useEffect(() => {
    if (!remoteReady || !sessionStorage.getItem("token")) return;
    api.put(`${API_BASE}/user/settings`, {
      codeBlockDefault: settings.codeBlockDefault,
    }).catch(() => {
      // Local preference remains available if account sync is temporarily down.
    });
  }, [remoteReady, settings.codeBlockDefault]);

  const chooseSidebar = (mode) => {
    setSidebarMode(mode);
    try {
      localStorage.setItem(SIDEBAR_STATE_KEY, mode);
    } catch {
      // Storage can be unavailable in private/incognito contexts.
    }
  };

  const resetSidebarWidth = () => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(DEFAULT_SIDEBAR_WIDTH));
      setWidthReset(true);
    } catch {
      // ignore
    }
  };

  return (
    <div className="ec-settings-page mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        Settings
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Personalise the interface and your reading experience. Most preferences are saved on this device.
      </p>

      <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800" role="tablist" aria-label="Settings categories">
        {[
          { key: "appearance", label: "Appearance" },
          { key: "reading", label: "Reading" },
          { key: "behaviour", label: "Behaviour" },
          { key: "sidebar", label: "Sidebar" },
          { key: "branding", label: "Branding" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${activeTab === tab.key
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-4">
        <Section
          hidden={activeTab !== "appearance"}
          title="Theme"
          description="Light is the default; dark is easier at night."
        >
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {[
              { key: "light", label: "Light", preview: "bg-white text-slate-900", dot: "bg-amber-400" },
              { key: "dark", label: "Dark", preview: "bg-slate-900 text-slate-100", dot: "bg-indigo-400" },
            ].map((option) => {
              const active = theme === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setTheme(option.key)}
                  aria-pressed={active}
                  className={`rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-emerald-500 ring-1 ring-emerald-500"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                  }`}
                >
                  <span
                    className={`flex h-12 items-center gap-2 rounded-md px-3 text-xs font-semibold ${option.preview}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${option.dot}`} />
                    Aa
                  </span>
                  <span className="mt-2 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200">
                    {option.label}
                    {active && (
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        ✓
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section
          hidden={activeTab !== "appearance"}
          title="Application text size"
          description="Adjusts the text size across the EatCode interface, including navigation, settings, and learning pages."
        >
          <Choice
            label="Text size"
            value={size}
            options={APP_FONT_SIZES}
            onChange={setSize}
          />
        </Section>

        <Section
          hidden={activeTab !== "branding"}
          title="Brand & website identity"
          description={isAdmin ? "Manage the shared logo and browser icon for every visitor. Changes are stored centrally, not in this browser." : "The site identity is managed centrally by an administrator."}
        >
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
            <img src={brand.logoUrl} alt={brand.name + " logo preview"} className="h-12 w-12 object-contain" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/eatcode-icon.svg"; }} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{brand.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Shared brand preview</p>
            </div>
          </div>
          {isAdmin ? (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">Navbar logo</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml" onChange={readBrandImage("logoData")} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-700 dark:text-slate-300 dark:file:bg-blue-950 dark:file:text-blue-300" />
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">PNG, JPEG, WebP, AVIF or sanitized SVG · max 512KB</span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">Favicon / browser icon</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml" onChange={readBrandImage("faviconData")} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-700 dark:text-slate-300 dark:file:bg-blue-950 dark:file:text-blue-300" />
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Use a square icon with a transparent background.</span>
                </label>
              </div>
              <div className="mt-4 grid gap-3">
                {[
                  { key: "name", label: "Brand name", placeholder: "EatCode" },
                  { key: "pageTitle", label: "Browser tab title", placeholder: "EatCode | Learn Data Structures, Algorithms & Coding" },
                  { key: "description", label: "Website description", placeholder: "Short description for search and link previews" },
                ].map((field) => (
                  <label key={field.key} className="block">
                    <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{field.label}</span>
                    <input type="text" value={brand[field.key] || ""} placeholder={field.placeholder} onChange={(event) => updateBrand(field.key, event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                  </label>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" disabled={brandSaving} onClick={handleSaveBrand} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">{brandSaving ? "Saving..." : "Save shared branding"}</button>
                <button type="button" onClick={resetBrand} className="text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400">Reset draft</button>
              </div>
              {brandMessage && <p role="status" className="mt-3 text-sm text-slate-600 dark:text-slate-300">{brandMessage}</p>}
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">You can view the current brand identity here. Only administrators can upload or change it.</p>
          )}
        </Section>

        <Section
          hidden={activeTab !== "reading"}
          title="Reading"
          description="How article copy is set. Applies to guides, never to problem statements."
        >
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            <Choice
              label="Article font"
              value={settings.readingFont}
              options={options.readingFont}
              onChange={(value) => setSetting("readingFont", value)}
              renderHint={false}
            />
            <Choice
              label="Article text size"
              value={settings.readingSize}
              options={options.readingSize}
              onChange={(value) => setSetting("readingSize", value)}
              renderHint={false}
            />
            <Choice
              label="Line width"
              value={settings.readingWidth}
              options={options.readingWidth}
              onChange={(value) => setSetting("readingWidth", value)}
            />
            <Choice
              label="Line spacing"
              value={settings.lineSpacing}
              options={options.lineSpacing}
              onChange={(value) => setSetting("lineSpacing", value)}
            />
            <Choice
              label="Text alignment"
              value={settings.textAlign}
              options={options.textAlign}
              onChange={(value) => setSetting("textAlign", value)}
              renderHint={false}
            />
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
            {/* .reader-surface must be an ancestor of .font-reading: the font
                rules in index.css use a descendant selector, so putting both
                classes on one element meant the preview never changed. */}
            <div className="reader-surface">
              <div
                className="markdown-body font-reading text-slate-700 dark:text-slate-200"
                style={{
                  lineHeight: LINE_SPACING_VALUES[settings.lineSpacing],
                  textAlign: settings.textAlign,
                  hyphens: settings.hyphenate ? "auto" : "none",
                }}
              >
                <h3 className="mb-1.5 text-lg font-semibold text-slate-900 dark:text-white">
                  Heading preview
                </h3>
                <p className="text-base">
                  Preview: this paragraph uses the article typeface and line
                  spacing you picked.{" "}
                  <span className="ink-blue">Blue words</span> and{" "}
                  <span className="ink-rose">rose words</span> stay crisp, and{" "}
                  <mark className="hl-yellow">highlighted text</mark> keeps its
                  contrast. The line width applies to guide pages, where the
                  text column is centred instead of running edge to edge.
                </p>
              </div>
            </div>
          </div>
        </Section>

        <Section hidden={activeTab !== "behaviour"} title="Behaviour" description="Small conveniences while reading.">
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            <Toggle
              label="Mark as done when I reach the end"
              description="Automatically ticks a guide once you scroll to its last paragraph. Headers and lists update too."
              checked={settings.autoComplete}
              onChange={(value) => setSetting("autoComplete", value)}
            />
            <Choice
              label="Code blocks"
              value={settings.codeBlockDefault}
              options={[
                { key: "expanded", label: "Expanded", hint: "Show code by default" },
                { key: "collapsed", label: "Collapsed", hint: "Save reading space" },
              ]}
              onChange={(value) => setSetting("codeBlockDefault", value)}
              renderHint={false}
            />
            <Toggle
              label="Wrap long code lines"
              description="Code blocks wrap instead of scrolling sideways. Useful on narrow screens."
              checked={settings.codeWrap}
              onChange={(value) => setSetting("codeWrap", value)}
            />
            <Toggle
              label="Hyphenate long words"
              description="Splits long words at line ends so justified text keeps an even edge."
              checked={settings.hyphenate}
              onChange={(value) => setSetting("hyphenate", value)}
            />
            <Toggle
              label="Reading ruler"
              description="A soft band follows the pointer so your eye keeps its place in dense paragraphs."
              checked={settings.readingRuler}
              onChange={(value) => setSetting("readingRuler", value)}
            />
            <Toggle
              label="Reduce motion"
              description="Turns off animations and transitions across the app."
              checked={settings.reduceMotion}
              onChange={(value) => setSetting("reduceMotion", value)}
            />
          </div>
        </Section>

        <Section
          hidden={activeTab !== "sidebar"}
          title="Guide sidebar"
          description="Defaults for the collapsible sidebar on guide pages."
        >
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            <Choice
              label="Sidebar opens"
              value={sidebarMode}
              options={[
                { key: "open", label: "Open", hint: "Show the topic list" },
                { key: "collapsed", label: "Collapsed", hint: "More room for reading" },
              ]}
              onChange={chooseSidebar}
              renderHint={false}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Sidebar width is set by dragging its edge on a guide page.
            </span>
            <button
              type="button"
              onClick={resetSidebarWidth}
              className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {widthReset ? "Width reset ✓" : "Reset width"}
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
};

export default Settings;
