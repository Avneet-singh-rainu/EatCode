import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Color from "@tiptap/extension-color";
import TextStyle from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import Underline from "@tiptap/extension-underline";
import { isHtmlContent } from "../utils/contentFormat";
import { normalizePastedHtml } from "../utils/clipboardHtml";
import { markdownToHtml } from "../utils/markdownToHtml";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";

// Authoring palettes (same colours the Markdown syntax offered).
const INK_COLORS = [
  { key: "red", value: "#b91c1c" },
  { key: "blue", value: "#1d4ed8" },
  { key: "green", value: "#15803d" },
  { key: "orange", value: "#c2410c" },
  { key: "emerald", value: "#047857" },
  { key: "purple", value: "#6d28d9" },
  { key: "teal", value: "#0f766e" },
  { key: "indigo", value: "#4338ca" },
  { key: "pink", value: "#be185d" },
  { key: "rose", value: "#be123c" },
];

const MARK_COLORS = [
  { key: "yellow", swatch: "#fde68a" },
  { key: "green", swatch: "#bbf7d0" },
  { key: "blue", swatch: "#bfdbfe" },
  { key: "pink", swatch: "#fbcfe8" },
  { key: "orange", swatch: "#fed7aa" },
  { key: "red", swatch: "#fecaca" },
  { key: "emerald", swatch: "#a7f3d0" },
  { key: "purple", swatch: "#ddd6fe" },
  { key: "teal", swatch: "#99f6e4" },
  { key: "indigo", swatch: "#c7d2fe" },
  { key: "lime", swatch: "#d9f99d" },
  { key: "rose", swatch: "#fecdd3" },
];

// Shrink uploads before they join the article: full-size screenshots make the
// stored HTML huge. Diagrams stay legible at 1600px on the longest side.
async function compressImageFile(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const max = 1600;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }
}

const toolCls = (active) =>
  `flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-sm transition ${
    active
      ? "bg-emerald-600 text-white shadow-sm"
      : "text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700/70"
  }`;

// Send the compressed image to the upload API and use the hosted URL.
// Falls back to the data URL (stored in the article HTML itself) whenever the
// API is unreachable or rejects the file, so inserting never hard-fails.
async function uploadImageDataUrl(dataUrl) {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const form = new FormData();
    form.append("image", blob, "image.jpg");
    const { data } = await api.post(`${API_BASE}/api/upload`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (data?.url) {
      return data.url.startsWith("http") ? data.url : `${API_BASE}${data.url}`;
    }
  } catch {
    // fall through to the data URL
  }
  return dataUrl;
}

function Tool({ active, title, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={Boolean(active)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={toolCls(Boolean(active))}
    >
      {children}
    </button>
  );
}

// Visual (WYSIWYG) article editor. Output is HTML saved into the same
// `content` field; existing Markdown articles are converted once on open.
// Parent should remount this per article (key by article id).
const TipTapEditor = ({ initialContent = "", onChange, onAddImages }) => {
  const editorRef = useRef(null);
  const addImagesRef = useRef(onAddImages);
  addImagesRef.current = onAddImages;
  const fileRef = useRef(null);
  const [, setTick] = useState(0);

  const initialHtml = useMemo(
    () =>
      isHtmlContent(initialContent)
        ? initialContent
        : markdownToHtml(initialContent || ""),
    // Mount-only by design: the parent remounts per article via key.
    []
  );

  const insertFiles = useCallback(async (files, pos) => {
    const list = [...(files || [])].filter((f) => f.type.startsWith("image/"));
    for (const file of list) {
      const src = await compressImageFile(file);
      if (!src) continue;
      const ed = editorRef.current;
      if (!ed) continue;
      const finalSrc = await uploadImageDataUrl(src);
      const chain = ed.chain().focus();
      if (typeof pos === "number") chain.setTextSelection(pos);
      chain.setImage({ src: finalSrc }).run();
      // Only inline data URLs also join the legacy exampleImages manager;
      // hosted uploads already live on the server.
      if (finalSrc.startsWith("data:")) addImagesRef.current?.([finalSrc]);
    }
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ inline: false, allowBase64: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Underline,
    ],
    content: initialHtml,
    onUpdate: ({ editor: ed }) => onChange?.(ed.getHTML()),
    editorProps: {
      // Keep pasted HTML (ChatGPT, Docs, Notion, web pages) but strip
      // scripts/handlers and normalise the markup TipTap understands.
      transformPastedHTML: (html) =>
        normalizePastedHtml(html, { allowDataImages: true }),
      handlePaste: (_view, event) => {
        // A copied ChatGPT answer can carry both HTML and an image file. Let
        // the formatted HTML through in that case; only take the file path
        // when the clipboard is an image/screenshot with no markup.
        if (
          event.clipboardData?.files?.length &&
          !event.clipboardData.getData("text/html")
        ) {
          insertFiles(event.clipboardData.files);
          return true;
        }
        return false;
      },
      handleDrop: (view, event) => {
        if (event.dataTransfer?.files?.length) {
          const coords = view.posAtCoords({
            left: event.clientX,
            top: event.clientY,
          });
          insertFiles(event.dataTransfer.files, coords?.pos);
          return true;
        }
        return false;
      },
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    if (!editor) return undefined;
    const bump = () => setTick((t) => t + 1);
    editor.on("transaction", bump);
    return () => editor.off("transaction", bump);
  }, [editor]);

  if (!editor) return null;

  const chain = () => editor.chain().focus();
  const is = (...args) => editor.isActive(...args);

  // Make images in the editor resizable via a bottom-right drag handle.
  const editorContentRef = useRef(null);
  useEffect(() => {
    if (!editor || !editorContentRef.current) return undefined;

    let resizeTarget = null;
    let startX = 0;
    let startWidth = 0;

    const wrapImages = () => {
      editorContentRef.current.querySelectorAll("img:not([data-resize-wrapped])").forEach((img) => {
        img.setAttribute("data-resize-wrapped", "true");
        const wrapper = document.createElement("div");
        wrapper.className = "image-resize-wrapper";
        img.parentNode.insertBefore(wrapper, img);
        wrapper.appendChild(img);

        const handle = document.createElement("div");
        handle.className = "image-resize-handle";
        wrapper.appendChild(handle);

        handle.addEventListener("mousedown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          resizeTarget = img;
          startX = e.clientX;
          startWidth = img.clientWidth;
          document.body.classList.add("image-resizing");
          document.addEventListener("mousemove", onMouseMove);
          document.addEventListener("mouseup", onMouseUp);
        });
      });
    };

    const onMouseMove = (e) => {
      if (!resizeTarget) return;
      const dx = e.clientX - startX;
      const nextWidth = Math.max(100, startWidth + dx);
      resizeTarget.style.width = `${nextWidth}px`;
      editor.chain().focus().run();
      editor
        .chain()
        .setImage({ src: resizeTarget.getAttribute("src"), width: nextWidth })
        .run();
    };

    const onMouseUp = () => {
      resizeTarget = null;
      document.body.classList.remove("image-resizing");
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    editor.on("transaction", () => {
      wrapImages();
    });
    wrapImages();

    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };
  }, [editor]);

  const setLink = () => {
    const previous = editor.getAttributes("link").href || "";
    const url = window.prompt("Link URL (empty to remove)", previous);
    if (url === null) return;
    if (!url.trim()) {
      chain().extendMarkRange("link").unsetLink().run();
      return;
    }
    chain().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const wordCount = editor.getText().trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 px-2 py-1.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center gap-1">
          <Tool title="Paragraph" active={is("paragraph")} onClick={() => chain().setParagraph().run()}>
            ¶
          </Tool>
          <Tool title="Heading 1" active={is("heading", { level: 1 })} onClick={() => chain().toggleHeading({ level: 1 }).run()}>
            <span className="text-base font-bold">H1</span>
          </Tool>
          <Tool title="Heading 2" active={is("heading", { level: 2 })} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
            <span className="font-bold">H2</span>
          </Tool>
          <Tool title="Heading 3" active={is("heading", { level: 3 })} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
            <span className="text-xs font-bold">H3</span>
          </Tool>
          <span className="mx-0.5 h-6 w-px bg-slate-300 dark:bg-slate-700" />
          <Tool title="Bold" active={is("bold")} onClick={() => chain().toggleBold().run()}>
            <span className="font-bold">B</span>
          </Tool>
          <Tool title="Italic" active={is("italic")} onClick={() => chain().toggleItalic().run()}>
            <span className="italic">I</span>
          </Tool>
          <Tool title="Underline" active={is("underline")} onClick={() => chain().toggleUnderline().run()}>
            <span className="underline">U</span>
          </Tool>
          <Tool title="Strikethrough" active={is("strike")} onClick={() => chain().toggleStrike().run()}>
            <span className="line-through">S</span>
          </Tool>
          <span className="mx-0.5 h-6 w-px bg-slate-300 dark:bg-slate-700" />
          <Tool title="Bullet list" active={is("bulletList")} onClick={() => chain().toggleBulletList().run()}>
            •≡
          </Tool>
          <Tool title="Numbered list" active={is("orderedList")} onClick={() => chain().toggleOrderedList().run()}>
            1≡
          </Tool>
          <Tool title="Blockquote" active={is("blockquote")} onClick={() => chain().toggleBlockquote().run()}>
            ❝
          </Tool>
          <Tool title="Inline code" active={is("code")} onClick={() => chain().toggleCode().run()}>
            <span className="font-mono text-xs">{"</>"}</span>
          </Tool>
          <Tool title="Code block" active={is("codeBlock")} onClick={() => chain().toggleCodeBlock().run()}>
            <span className="font-mono text-xs">{"{ }"}</span>
          </Tool>
          <span className="mx-0.5 h-6 w-px bg-slate-300 dark:bg-slate-700" />
          <Tool title="Link" active={is("link")} onClick={setLink}>
            🔗
          </Tool>
          <Tool
            title="Insert image (or paste / drag one in)"
            onClick={() => fileRef.current?.click()}
          >
            🖼
          </Tool>
          <Tool
            title="Insert table"
            onClick={() =>
              chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
          >
            ▦
          </Tool>
          <Tool title="Divider" onClick={() => chain().setHorizontalRule().run()}>
            ―
          </Tool>
          <Tool
            title="Insert interview questions section"
            onClick={() =>
              chain()
                .insertContent(
                  "<h2>Interview Questions</h2><p><strong>1. [Open] Your interview question?</strong></p><p><strong>Answer:</strong> Write the expected answer here.</p><p><strong>2. [MCQ] Add another question?</strong></p><p>A. Option one<br>B. Option two</p><p><strong>Answer:</strong> **A**. Explain why.</p>"
                )
                .run()
            }
          >
            Q&amp;A
          </Tool>
          <span className="mx-0.5 h-6 w-px bg-slate-300 dark:bg-slate-700" />
          <Tool title="Undo" onClick={() => chain().undo().run()}>
            ↶
          </Tool>
          <Tool title="Redo" onClick={() => chain().redo().run()}>
            ↷
          </Tool>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <div className="flex items-center gap-1">
            <span className="mr-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Text
            </span>
            {INK_COLORS.map((color) => (
              <button
                key={color.key}
                type="button"
                title={`Text colour · ${color.key}`}
                aria-label={`Text colour ${color.key}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chain().setColor(color.value).run()}
                className={`flex h-6 min-w-6 items-center justify-center rounded-md border px-1 text-sm font-bold leading-none transition hover:scale-110 ${
                  is("textStyle", { color: color.value })
                    ? "border-slate-500 ring-2 ring-slate-400/60 dark:border-slate-300"
                    : "border-slate-300 dark:border-slate-600"
                }`}
                style={{ color: color.value }}
              >
                A
              </button>
            ))}
            <button
              type="button"
              title="Clear text colour"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => chain().unsetColor().run()}
              className="rounded-md border border-slate-300 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200/70 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700/70"
            >
              None
            </button>
          </div>

          <span className="hidden h-5 w-px bg-slate-300 dark:bg-slate-700 sm:block" />

          <div className="flex items-center gap-1">
            <span className="mr-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Highlight
            </span>
            {MARK_COLORS.map((color) => (
              <button
                key={color.key}
                type="button"
                title={`Highlight · ${color.key}`}
                aria-label={`Highlight ${color.key}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chain().toggleHighlight({ color: color.swatch }).run()}
                className={`h-6 w-6 rounded-full border border-black/10 transition hover:scale-110 ${
                  is("highlight", { color: color.swatch })
                    ? "ring-2 ring-slate-400 ring-offset-1 dark:ring-slate-500 dark:ring-offset-slate-900"
                    : ""
                }`}
                style={{ backgroundColor: color.swatch }}
              />
            ))}
            <button
              type="button"
              title="Clear highlight"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => chain().unsetHighlight().run()}
              className="rounded-md border border-slate-300 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200/70 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700/70"
            >
              None
            </button>
          </div>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          insertFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <EditorContent editor={editor} className="tiptap-editor" ref={editorContentRef} />

      <div className="flex items-center justify-between border-t border-slate-200 px-3 py-1.5 text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
        <span>
          Visual editor — paste formatted text (ChatGPT, Docs, Notion) or drag
          images straight in.
        </span>
        <span>{wordCount} words</span>
      </div>
    </div>
  );
};

export default TipTapEditor;
