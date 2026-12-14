import Image from "@tiptap/extension-image";

// TipTap image node with a persisted pixel width and a drag handle.
//
// Width lives on the node as a `width` attribute (rendered as the HTML
// `width` attribute) so it survives saving/reopening the article. The node
// view below owns the image element and its bottom-right handle, which keeps
// the DOM in sync with ProseMirror instead of mutating editor markup by hand.

const MIN_WIDTH = 64;

function numericWidth(value) {
  const raw = String(value || "").trim().replace(/px$/i, "");
  if (!/^\d+(\.\d+)?$/.test(raw)) return null;
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
}

export function readImageWidth(element) {
  if (!element) return null;
  const fromAttr = numericWidth(element.getAttribute?.("width"));
  if (fromAttr) return fromAttr;
  // Older/imported HTML sometimes stores the size in an inline style.
  const style = element.style?.width || "";
  const fromStyle = numericWidth(style);
  if (fromStyle) return fromStyle;
  // Markdown images can carry a `w=320` title; note storage uses this because
  // plain Markdown has no width syntax.
  const title = element.getAttribute?.("title") || "";
  const fromTitle = /^w=(\d{2,5})$/i.exec(title.trim());
  return fromTitle ? Number(fromTitle[1]) : null;
}

const ResizableImage = Image.extend({
  addOptions() {
    return {
      ...this.parent?.(),
      // Optional display-only resolver for legacy `image:N` diagram tokens.
      // The node keeps the token as its src, so saving preserves the article's
      // compact reference while the editor shows the real picture.
      resolveSrc: (src) => src,
    };
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => readImageWidth(element),
        renderHTML: (attributes) => {
          if (!attributes.width) return {};
          return { width: attributes.width };
        },
      },
    };
  },

  addNodeView() {
    const resolveSrc =
      typeof this.options?.resolveSrc === "function"
        ? this.options.resolveSrc
        : (src) => src;

    return ({ node: initialNode, editor, getPos }) => {
      let node = initialNode;

      // Block images need a block wrapper; the inline variant stays a span.
      const wrapper = document.createElement(
        this.options.inline ? "span" : "div"
      );
      wrapper.className = "resizable-image";

      const img = document.createElement("img");
      img.draggable = false;
      img.className = "resizable-image-el";
      wrapper.appendChild(img);

      const handle = document.createElement("span");
      handle.className = "resizable-image-handle";
      handle.title = "Drag to resize image";
      handle.setAttribute("aria-hidden", "true");
      wrapper.appendChild(handle);

      const applyAttributes = (attrs) => {
        if (attrs.src) img.src = resolveSrc(attrs.src);
        else img.removeAttribute("src");
        img.alt = attrs.alt || "";
        const width = numericWidth(attrs.width);
        if (width) {
          img.style.width = `${width}px`;
          img.setAttribute("width", String(width));
        } else {
          img.style.width = "";
          img.removeAttribute("width");
        }
      };

      applyAttributes(node.attrs);

      let dragging = false;
      let startX = 0;
      let startWidth = 0;
      let currentWidth = 0;
      let maxWidth = 0;

      const onPointerMove = (event) => {
        if (!dragging) return;
        const next = Math.max(
          MIN_WIDTH,
          Math.min(
            maxWidth || Number.MAX_SAFE_INTEGER,
            Math.round(startWidth + (event.clientX - startX))
          )
        );
        currentWidth = next;
        img.style.width = `${next}px`;
        img.setAttribute("width", String(next));
      };

      const stopDragging = () => {
        if (!dragging) return;
        dragging = false;
        document.body.classList.remove("image-resizing");
        handle.removeEventListener("pointermove", onPointerMove);
        handle.removeEventListener("pointerup", stopDragging);
        handle.removeEventListener("pointercancel", stopDragging);
        if (!currentWidth || typeof getPos !== "function") return;
        const pos = getPos();
        if (typeof pos !== "number") return;
        const current = editor.view.state.doc.nodeAt(pos);
        if (!current) return;
        editor.view.dispatch(
          editor.view.state.tr.setNodeMarkup(pos, undefined, {
            ...current.attrs,
            width: currentWidth,
          })
        );
      };

      const startDragging = (event) => {
        if (event.button != null && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        dragging = true;
        startX = event.clientX;
        startWidth = img.getBoundingClientRect().width;
        currentWidth = Math.round(startWidth);
        maxWidth = wrapper.parentElement?.clientWidth || 0;
        document.body.classList.add("image-resizing");
        handle.setPointerCapture?.(event.pointerId);
        handle.addEventListener("pointermove", onPointerMove);
        handle.addEventListener("pointerup", stopDragging);
        handle.addEventListener("pointercancel", stopDragging);
      };

      const blockMouseDown = (event) => {
        event.preventDefault();
        event.stopPropagation();
      };

      handle.addEventListener("pointerdown", startDragging);
      handle.addEventListener("mousedown", blockMouseDown);

      return {
        dom: wrapper,
        // The image node is a leaf, so there is no contentDOM to expose.
        update(updatedNode) {
          if (updatedNode.type !== node.type) return false;
          node = updatedNode;
          applyAttributes(updatedNode.attrs);
          return true;
        },
        destroy() {
          handle.removeEventListener("pointerdown", startDragging);
          handle.removeEventListener("mousedown", blockMouseDown);
          handle.removeEventListener("pointermove", onPointerMove);
          handle.removeEventListener("pointerup", stopDragging);
          handle.removeEventListener("pointercancel", stopDragging);
        },
      };
    };
  },
});

export default ResizableImage;
