import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import TipTapEditor from "./TipTapEditor";
import CreatableCombobox from "./CreatableCombobox";
import { isHtmlContent } from "../utils/contentFormat";
import { markdownToHtml } from "../utils/markdownToHtml";
import { toast } from "../utils/toast";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { invalidateTopicCache } from "../utils/api";

// In-place article editor for admins.
//
// Opens over the article instead of sending the reader back to /admin: a fixed
// top bar holds Save/Cancel plus the article's metadata, and the same visual
// editor the admin page uses (with its formatting toolbar and resizable
// images) edits the body right here. On save the parent is handed the updated
// fields so the article re-renders without a reload.

const fieldCls =
  "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

const labelCls =
  "flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400";

const InlineArticleEditor = ({ article, onSave, onCancel }) => {
  const id = article?._id || article?.id;
  const [saving, setSaving] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [reading, setReading] = useState(0);
  const imageInputRef = useRef(null);

  const [tracks, setTracks] = useState([]);
  const [topics, setTopics] = useState([]);

  const [form, setForm] = useState(() => ({
    title: article?.title || "",
    name: article?.name || "",
    track: article?.track || "DSA",
    difficulty: article?.difficulty || "Medium",
    desc: article?.desc || "",
    tags: (article?.tags || []).join(", "),
    link: article?.link || "",
    videoUrl: article?.videoUrl || "",
    exampleImages: article?.exampleImages || [],
  }));
  const [content, setContent] = useState(article?.content || "");

  useEffect(() => {
    let active = true;
    api.get(`${API_BASE}/api/topics/admin/options`)
      .then(({ data }) => { if (active) setTracks(Array.isArray(data.tracks) ? data.tracks : []); })
      .catch(() => toast("Could not load track options.", { tone: "error" }));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!form.track) { setTopics([]); return undefined; }
    let active = true;
    api.get(`${API_BASE}/api/topics/admin/options`, { params: { track: form.track } })
      .then(({ data }) => { if (active) setTopics(Array.isArray(data.topics) ? data.topics : []); })
      .catch(() => toast("Could not load topic options.", { tone: "error" }));
    return () => { active = false; };
  }, [form.track]);


  // The editor wants HTML; old articles are Markdown until their first save.
  const initialHtml = useMemo(
    () =>
      isHtmlContent(article?.content || "")
        ? article.content
        : markdownToHtml(article?.content || ""),
    [article?.content]
  );

  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  // `image:N` diagrams live in exampleImages; show the real picture while
  // keeping the compact token in the stored HTML.
  const resolveImageSrc = (src) => {
    const match = /^image:(\d+)$/.exec(src || "");
    if (match) {
      const found = (article?.exampleImages || [])[Number(match[1])];
      if (found) return found;
    }
    return src;
  };

  const addImages = (files) => {
    const list = [...(files || [])].filter((f) => f.type.startsWith("image/"));
    for (const file of list) {
      if (file.size > 2 * 1024 * 1024) {
        toast(`"${file.name}" is larger than 2 MB and was skipped.`);
        continue;
      }
      setReading((n) => n + 1);
      const reader = new FileReader();
      reader.onload = () => {
        setForm((prev) =>
          prev && reader.result
            ? {
                ...prev,
                exampleImages: [...prev.exampleImages, reader.result],
              }
            : prev
        );
        setReading((n) => n - 1);
      };
      reader.onerror = () => setReading((n) => n - 1);
      reader.readAsDataURL(file);
    }
  };

  const removeImage = (index) => {
    setForm((prev) => ({
      ...prev,
      exampleImages: prev.exampleImages.filter((_, i) => i !== index),
    }));
  };

  const save = async () => {
    if (!id || saving) return;
    if (!form.track || !form.name || !topics.includes(form.name)) {
      toast("Choose a valid track and topic from the dropdowns.");
      return;
    }
    if (!form.title.trim()) {
      toast("A title is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        track: form.track.trim() || "DSA",
        kind: article?.kind || "article",
        name: form.name.trim(),
        title: form.title.trim(),
        difficulty: form.difficulty,
        desc: form.desc,
        content,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        link: form.link.trim(),
        videoUrl: form.videoUrl.trim(),
        examples: article?.examples || [],
        exampleImages: form.exampleImages.filter(Boolean),
      };
      const { data: saved } = await api.put(
        `${API_BASE}/api/topics/id/${id}`,
        payload
      );
      invalidateTopicCache(id);
      // Prefer the server's version (normalised tags/images) when it answers.
      onSave?.(
        saved && typeof saved === "object" && !Array.isArray(saved)
          ? { ...payload, ...saved }
          : payload
      );
      toast("Article updated.", { tone: "success" });
    } catch (error) {
      const status = error.response?.status;
      const message =
        error?.response?.data?.message ||
        (status === 401 || status === 403
          ? "Only an admin can save this article. Log out and back in if you were just promoted."
          : "Could not save the article.");
      toast(message, { tone: "error", duration: 7000 });
    } finally {
      setSaving(false);
    }
  };

  // Ctrl/Cmd+S saves, Escape cancels.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel?.();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, content, saving]);

  return createPortal(
    <div className="ec-inline-article-editor font-ios fixed inset-0 z-[100] flex flex-col bg-white dark:bg-slate-950">
      <div className="shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-3 py-2 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Editing
            </span>
            <input
              value={form.title}
              onChange={set("title")}
              placeholder="Article title"
              className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowDetails((open) => !open)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                showDetails
                  ? "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
              aria-expanded={showDetails}
            >
              Details
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="rounded-lg px-2.5 py-1.5 text-xs text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>

        {showDetails && (
          <div className="mx-auto grid max-w-4xl gap-2 border-t border-slate-200 px-3 py-2.5 sm:grid-cols-2 sm:px-4 lg:grid-cols-3 dark:border-slate-800">
            <label className={labelCls}>
              Track
              <CreatableCombobox label="Track" value={form.track} options={tracks} placeholder="Search or create a track…" onChange={(value) => { setForm((prev) => ({ ...prev, track: value, name: "" })); if (value && !tracks.some((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase())) setTracks((prev) => [...prev, value]); }} />
            </label>
            <label className={labelCls}>
              Topic
              <CreatableCombobox label="Topic" value={form.name} options={topics} placeholder={form.track ? "Search or create a topic…" : "Select a track first"} disabled={!form.track} onChange={(value) => { setForm((prev) => ({ ...prev, name: value })); if (value && !topics.some((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase())) setTopics((prev) => [...prev, value]); }} />
            </label>
            <label className={labelCls}>
              Difficulty
              <select
                value={form.difficulty}
                onChange={set("difficulty")}
                className={fieldCls}
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
            <label className={`${labelCls} sm:col-span-2 lg:col-span-3`}>
              Description
              <textarea
                value={form.desc}
                onChange={set("desc")}
                rows={2}
                className={`${fieldCls} resize-y`}
              />
            </label>
            <label className={labelCls}>
              Tags (comma separated)
              <input value={form.tags} onChange={set("tags")} className={fieldCls} />
            </label>
            <label className={labelCls}>
              Reference link
              <input
                value={form.link}
                onChange={set("link")}
                className={fieldCls}
                placeholder="https://"
              />
            </label>
            <label className={labelCls}>
              Video URL
              <input
                value={form.videoUrl}
                onChange={set("videoUrl")}
                className={fieldCls}
                placeholder="https://"
              />
            </label>

            <div className="sm:col-span-2 lg:col-span-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Extra images ({form.exampleImages.length})
                </span>
                <div className="flex items-center gap-2">
                  {reading > 0 && (
                    <span className="text-[11px] text-slate-400">
                      reading {reading}…
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    + Add images
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(event) => {
                      addImages(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </div>
              </div>
              {form.exampleImages.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {form.exampleImages.map((src, index) => (
                    <div
                      key={`${index}-${src.slice(-24)}`}
                      className="group relative h-14 w-20 overflow-hidden rounded-md border border-slate-200 dark:border-slate-700"
                    >
                      <img
                        src={src}
                        alt={`Extra ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        title="Remove image"
                        aria-label={`Remove image ${index + 1}`}
                        className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-bl bg-rose-600/90 text-[10px] leading-none text-white opacity-0 transition group-hover:opacity-100"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-4xl px-3 py-3 sm:px-4">
          <TipTapEditor
            key={id || "inline-article"}
            initialContent={initialHtml}
            onChange={setContent}
            onAddImages={addImages}
            resolveImageSrc={resolveImageSrc}
          />
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Drag the corner handle on an image to resize it. Ctrl/⌘+S saves,
            Esc cancels.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default InlineArticleEditor;
