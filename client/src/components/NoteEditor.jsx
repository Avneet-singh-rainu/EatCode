import { useEffect, useMemo, useRef, useState } from "react";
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
import { markdownToHtml } from "../utils/markdownToHtml";
import { htmlToMarkdown, normalizePastedHtml } from "../utils/clipboardHtml";

// Markdown -> editor HTML. Running the clipboard normaliser here also turns
// the app's background-colour syntax into <mark>, which is the shape TipTap's
// highlight mark understands.
function prepareNoteHtml(markdown) {
  const html = markdownToHtml(markdown || "");
  return normalizePastedHtml(html, { allowDataImages: true });
}

const btnCls = (active) =>
  `flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-[11px] transition ${
    active
      ? "bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900"
      : "text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/70 dark:hover:text-slate-100"
  }`;

function Tool({ title, active, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={Boolean(active)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={btnCls(active)}
    >
      {children}
    </button>
  );
}

// Compact visual editor for reader notes. Pasting HTML from ChatGPT, Google
// Docs, Notion, etc. keeps headings, bold/italic, lists, code, quotes, links,
// images and tables. Notes are stored as Markdown so old notes and the note
// renderer/sync path keep working, and the editor itself is the preview.
const NoteEditor = ({ initialMarkdown = "", onChange, onSave, onCancel }) => {
  // Mount-only: the editor owns its document once opened.
  const initialHtml = useMemo(() => prepareNoteHtml(initialMarkdown), []);
  const latest = useRef(initialMarkdown);
  const [, setTick] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4] } }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ inline: false, allowBase64: true }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: initialHtml,
    autofocus: "end",
    onUpdate: ({ editor: ed }) => {
      // Notes created before this editor may contain inline data images; keep
      // them instead of silently dropping the image on the next save.
      const markdown = htmlToMarkdown(ed.getHTML(), {
        allowDataImages: true,
      });
      latest.current = markdown;
      onChange?.(markdown);
    },
    editorProps: {
      attributes: { class: "note-editor-prose" },
      transformPastedHTML: (html) =>
        normalizePastedHtml(html, { allowDataImages: false }),
    },
  });

  useEffect(() => {
    if (!editor) return undefined;
    const bump = () => setTick((t) => t + 1);
    editor.on("transaction", bump);
    return () => editor.off("transaction", bump);
  }, [editor]);

  if (!editor) {
    return (
      <div className="h-24 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-700/60" />
    );
  }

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

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel?.();
      return;
    }
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      onSave?.(latest.current);
    }
  };

  return (
    <div
      role="group"
      aria-label="Note editor"
      className="note-editor tiptap-editor overflow-hidden rounded-xl border border-black/[0.08] bg-white/80 dark:border-white/10 dark:bg-black/20"
      onKeyDown={onKeyDown}
    >
      <div
        role="toolbar"
        aria-label="Note formatting"
        className="flex flex-wrap items-center gap-0.5 border-b border-black/[0.06] px-1.5 py-1 dark:border-white/10"
      >
        <Tool
          title="Bold"
          active={is("bold")}
          onClick={() => chain().toggleBold().run()}
        >
          <span className="font-bold">B</span>
        </Tool>
        <Tool
          title="Italic"
          active={is("italic")}
          onClick={() => chain().toggleItalic().run()}
        >
          <span className="italic">I</span>
        </Tool>
        <Tool
          title="Strikethrough"
          active={is("strike")}
          onClick={() => chain().toggleStrike().run()}
        >
          <span className="line-through">S</span>
        </Tool>
        <span className="mx-0.5 h-4 w-px bg-slate-300 dark:bg-slate-600" />
        <Tool
          title="Heading"
          active={is("heading", { level: 2 })}
          onClick={() => chain().toggleHeading({ level: 2 }).run()}
        >
          H
        </Tool>
        <Tool
          title="Small heading"
          active={is("heading", { level: 3 })}
          onClick={() => chain().toggleHeading({ level: 3 }).run()}
        >
          h
        </Tool>
        <Tool
          title="Bullet list"
          active={is("bulletList")}
          onClick={() => chain().toggleBulletList().run()}
        >
          •≡
        </Tool>
        <Tool
          title="Numbered list"
          active={is("orderedList")}
          onClick={() => chain().toggleOrderedList().run()}
        >
          1≡
        </Tool>
        <Tool
          title="Quote"
          active={is("blockquote")}
          onClick={() => chain().toggleBlockquote().run()}
        >
          ❝
        </Tool>
        <Tool
          title="Inline code"
          active={is("code")}
          onClick={() => chain().toggleCode().run()}
        >
          <span className="font-mono">{"</>"}</span>
        </Tool>
        <Tool
          title="Code block"
          active={is("codeBlock")}
          onClick={() => chain().toggleCodeBlock().run()}
        >
          <span className="font-mono">{"{ }"}</span>
        </Tool>
        <Tool title="Link" active={is("link")} onClick={setLink}>
          🔗
        </Tool>
        <Tool
          title="Clear formatting"
          onClick={() => chain().clearNodes().unsetAllMarks().run()}
        >
          Tx
        </Tool>
      </div>

      <EditorContent editor={editor} ref={editorContentRef} />

      <div className="flex items-center justify-between gap-2 border-t border-black/[0.06] px-2 py-1 text-[10px] text-slate-400 dark:border-white/10 dark:text-slate-500">
        <span>Paste from ChatGPT, Docs or Notion — formatting is kept.</span>
        <span className="hidden shrink-0 sm:inline">⌘/Ctrl+Enter saves</span>
      </div>
    </div>
  );
};

export default NoteEditor;
