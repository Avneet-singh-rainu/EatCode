import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { fetchTopicById, fetchTopicSummaries, invalidateTopicCache } from "../utils/api";
import TipTapEditor from "../components/TipTapEditor";
import { toast } from "../utils/toast";

const EMPTY = {
  track: "DSA",
  kind: "problem",
  name: "",
  title: "",
  difficulty: "Medium",
  desc: "",
  content: "",
  tags: "",
  link: "",
  videoUrl: "",
  examples: "[]",
  exampleImages: [],
};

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

// Admin: full CRUD for problems + articles, images stored in Postgres
// (base64 data-URLs survive free hosting, unlike Render's wiped disk).
const Admin = () => {
  const navigate = useNavigate();
  const reduxUser = useSelector((s) => s.userSlice.data);
  const me = reduxUser || getStoredUser();
  const isAdmin = me?.role === "admin";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("All");
  const [editing, setEditing] = useState(null); // null | {…form, id?}
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(0); // pending image reads
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const summaries = await fetchTopicSummaries({ force: true });
      setItems(Array.isArray(summaries) ? summaries : []);
    } catch (e) {
      setError("Failed to load content.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const articleCount = items.filter((item) => item.kind === "article").length;
  const problemCount = items.length - articleCount;
  const trackCount = new Set(items.map((item) => item.track || "DSA")).size;

  const filtered = useMemo(
    () =>
      items.filter((t) => {
        if (
          query &&
          !`${t.title} ${t.name} ${t.track}`
            .toLowerCase()
            .includes(query.toLowerCase())
        )
          return false;
        if (kindFilter !== "All" && (t.kind || "problem") !== kindFilter)
          return false;
        return true;
      }),
    [items, query, kindFilter]
  );

  if (!me) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Link to="/login" className="text-emerald-600 hover:underline">
          Log in first →
        </Link>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Admin only</h1>
          <p className="text-slate-500">
            Your account ({me.name}) is not an admin. Log out and back in if
            you were just promoted.
          </p>
        </div>
      </div>
    );
  }

  const startNew = () => {
    setError("");
    setEditing({ ...EMPTY });
  };

  const startEdit = async (t) => {
    setError("");
    try {
      const full = await fetchTopicById(t._id || t.id);
      setEditing({
        id: full._id || full.id,
        track: full.track || "DSA",
        kind: full.kind || "problem",
        name: full.name || "",
        title: full.title || "",
        difficulty: full.difficulty || "Medium",
        desc: full.desc || "",
        content: full.content || "",
        tags: (full.tags || []).join(", "),
        link: full.link || "",
        videoUrl: full.videoUrl || "",
        examples: JSON.stringify(full.examples || [], null, 2),
        exampleImages: full.exampleImages || [],
      });
      window.scrollTo({ top: 0 });
    } catch (loadError) {
      setError("Failed to load this item's full content.");
    }
  };

  const onImages = (files) => {
    const arr = [...files];
    for (const f of arr) {
      if (f.size > 2 * 1024 * 1024) {
        setError(`"${f.name}" exceeds 2MB, skipped.`);
        continue;
      }
      setReading((n) => n + 1);
      const reader = new FileReader();
      reader.onload = () => {
        setEditing((prev) =>
          prev && reader.result
            ? { ...prev, exampleImages: [...prev.exampleImages, reader.result] }
            : prev
        );
        setReading((n) => n - 1);
      };
      reader.onerror = () => setReading((n) => n - 1);
      reader.readAsDataURL(f);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      let examples = [];
      try {
        examples = editing.examples.trim()
          ? JSON.parse(editing.examples)
          : [];
      } catch {
        throw new Error("Examples must be valid JSON array.");
      }
      const payload = {
        track: editing.track.trim() || "DSA",
        kind: editing.kind,
        name: editing.name.trim(),
        title: editing.title.trim(),
        difficulty: editing.difficulty,
        desc: editing.desc,
        content: editing.content,
        tags: editing.tags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        link: editing.link.trim(),
        videoUrl: editing.videoUrl.trim(),
        examples,
        exampleImages: editing.exampleImages,
      };
      if (!payload.title) throw new Error("Title is required.");
      if (editing.id) {
        await api.put(`${API_BASE}/api/topics/id/${editing.id}`, payload);
      } else {
        await api.post(`${API_BASE}/api/topics`, payload);
      }
      invalidateTopicCache(editing.id);
      setEditing(null);
      load();
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || "Save failed.";
      setError(message);
      toast(message, { tone: "error", duration: 7000 });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t) => {
    const id = t._id || t.id;
    if (!window.confirm(`Delete "${t.title}"?`)) return;
    try {
      await api.delete(`${API_BASE}/api/topics/id/${id}`);
      invalidateTopicCache(id);
      load();
    } catch (err) {
      const message = err?.response?.data?.message || "Delete failed.";
      setError(message);
      toast(message, { tone: "error", duration: 7000 });
    }
  };

  const inputCls =
    "w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const labelCls = "block text-xs font-semibold mb-1";

  return (
    <div className="ec-admin-page w-full max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400 mb-2">
            EatCode workspace
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Content management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create, organise and maintain your learning library.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/stats"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            View analytics
          </Link>
          <button
            onClick={startNew}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold py-2.5 px-4 rounded-xl shadow-sm"
          >
            + New content
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-7">
        {[
          { label: "Total content", value: items.length, detail: "All content records" },
          { label: "Articles", value: articleCount, detail: "Guides and explanations" },
          { label: "Problems", value: problemCount, detail: trackCount + " learning tracks" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm"
          >
            <p className="text-sm text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className="text-3xl font-bold tracking-tight mt-1 tabular-nums">{card.value}</p>
            <p className="text-xs text-slate-400 mt-1">{card.detail}</p>
          </div>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 px-4 py-3 mb-5 text-sm">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={save}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 mb-6 space-y-3"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <label className={labelCls}>
              Track
              <input
                value={editing.track}
                onChange={(e) => setEditing({ ...editing, track: e.target.value })}
                className={inputCls}
                placeholder="DSA"
              />
            </label>
            <label className={labelCls}>
              Topic
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className={inputCls}
                placeholder="Arrays"
              />
            </label>
            <label className={labelCls}>
              Kind
              <select
                value={editing.kind}
                onChange={(e) => setEditing({ ...editing, kind: e.target.value })}
                className={inputCls}
              >
                <option value="problem">Problem</option>
                <option value="article">Article</option>
              </select>
            </label>
            <label className={labelCls}>
              Difficulty
              <select
                value={editing.difficulty}
                onChange={(e) =>
                  setEditing({ ...editing, difficulty: e.target.value })
                }
                className={inputCls}
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
          </div>
          <label className={labelCls}>
            Title
            <input
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className={inputCls}
              required
            />
          </label>
          <label className={labelCls}>
            Description
            <textarea
              value={editing.desc}
              onChange={(e) => setEditing({ ...editing, desc: e.target.value })}
              rows={3}
              className={inputCls}
            />
          </label>
          {editing.kind === "article" && (
            <div className="block text-xs font-semibold mb-1">
              <span>Content</span>
              <div className="mt-1.5">
                <TipTapEditor
                  key={editing.id || "new-article"}
                  initialContent={editing.content}
                  onChange={(html) =>
                    setEditing((prev) =>
                      prev ? { ...prev, content: html } : prev
                    )
                  }
                  onAddImages={(srcs) =>
                    setEditing((prev) =>
                      prev
                        ? {
                            ...prev,
                            exampleImages: [...prev.exampleImages, ...srcs],
                          }
                        : prev
                    )
                  }
                  resolveImageSrc={(src) => {
                    const match = /^image:(\d+)$/.exec(src || "");
                    const found = match
                      ? (editing.exampleImages || [])[Number(match[1])]
                      : null;
                    return found || src;
                  }}
                  toolbarOffset={40}
                />
              </div>
              <p className="mt-1 text-[11px] font-normal leading-snug text-slate-500 dark:text-slate-400">
                Visual editor. Headings, lists, tables, text colour and
                highlights from the toolbar; paste or drag images straight
                into the text. Existing Markdown articles are converted
                automatically when opened here.
              </p>
            </div>
          )}
          {editing.kind === "problem" && (
            <label className={labelCls}>
              Examples (JSON: [{`input, output, explanation`}])
              <textarea
                value={editing.examples}
                onChange={(e) =>
                  setEditing({ ...editing, examples: e.target.value })
                }
                rows={4}
                className={`${inputCls} font-mono`}
              />
            </label>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className={labelCls}>
              Tags (comma separated)
              <input
                value={editing.tags}
                onChange={(e) => setEditing({ ...editing, tags: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              Link
              <input
                value={editing.link}
                onChange={(e) => setEditing({ ...editing, link: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              Video URL
              <input
                value={editing.videoUrl}
                onChange={(e) =>
                  setEditing({ ...editing, videoUrl: e.target.value })
                }
                className={inputCls}
              />
            </label>
          </div>
          <div>
            <span className={labelCls}>Diagrams / images (≤2MB each, stored in DB)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => onImages(e.target.files)}
              className="text-sm"
            />
            {editing.exampleImages.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-2">
                {editing.exampleImages.map((src, i) => (
                  <div key={i} className="relative">
                    <img
                      src={src}
                      alt={`upload ${i + 1}`}
                      className="w-24 h-24 object-cover rounded border border-slate-300 dark:border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          exampleImages: editing.exampleImages.filter(
                            (_, k) => k !== i
                          ),
                        })
                      }
                      className="absolute -top-2 -right-2 bg-rose-600 text-white text-xs w-5 h-5 rounded-full"
                    >
                      ×
                    </button>
                    {editing.kind !== "article" && (
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(`![](image:${i})`)}
                        title="Copy markdown to place this image in the article body"
                        className="mt-1 w-full text-[11px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 font-mono"
                      >
                        {`![](image:${i})`}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving || reading > 0}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold py-2 px-5 rounded-lg"
            >
              {reading > 0
                ? "Loading images..."
                : saving
                ? "Saving..."
                : editing.id
                ? "Update"
                : "Create"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-sm px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, topic or track..."
          aria-label="Search content"
          className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          aria-label="Filter content type"
          className="px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
        >
          <option value="All">All content</option>
          <option value="problem">Problems</option>
          <option value="article">Articles</option>
        </select>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
        <span>Library records</span>
        <span>{filtered.length} of {items.length} shown</span>
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading content">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 px-6 py-14 text-center">
          <h2 className="font-semibold">{items.length ? "No matching content" : "Your library is empty"}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {items.length ? "Try another search term or content filter." : "Create your first article or coding problem to get started."}
          </p>
          {!items.length && (
            <button onClick={startNew} className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
              Create content
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((t) => {
            const id = t._id || t.id;
            const isArticle = (t.kind || "problem") === "article";
            return (
              <article
                key={id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h2 className="font-semibold truncate">{t.title || "Untitled content"}</h2>
                    <span className={"text-[11px] font-semibold px-2 py-1 rounded-full " + (isArticle ? "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300")}>
                      {isArticle ? "Article" : "Problem"}
                    </span>
                    {!isArticle && t.difficulty && (
                      <span className="text-[11px] px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {t.difficulty}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {t.track || "DSA"} <span className="mx-1">/</span> {t.name || "Misc"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => startEdit(t)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(t)}
                    className="rounded-lg border border-rose-200 dark:border-rose-900 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mt-5">
        <span>{items.length} records loaded from the content API.</span>
        <button onClick={() => navigate("/topics")} className="hover:underline">
          Back to learning library →
        </button>
      </div>
    </div>
  );
};

export default Admin;
