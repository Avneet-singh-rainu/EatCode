import React, { useEffect, useRef, useState } from "react";
import useSyncedAnnotation from "../hooks/useSyncedAnnotation";
import { canSync, annotationStatusLabel } from "../utils/annotations";

const DRAW_COLORS = [
  { label: "Ink", value: "#0f172a" },
  { label: "White", value: "#ffffff" },
  { label: "Red", value: "#dc2626" },
  { label: "Blue", value: "#2563eb" },
  { label: "Green", value: "#16a34a" },
  { label: "Orange", value: "#ea580c" },
  { label: "Purple", value: "#7c3aed" },
  { label: "Pink", value: "#db2777" },
  { label: "Amber", value: "#d97706" },
];

const WIDTHS = [
  { label: "Thin", value: 2 },
  { label: "Medium", value: 4 },
  { label: "Thick", value: 8 },
];

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const PenIcon = ({ className = "" }) => (
  <svg {...iconProps} className={className}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const EraserIcon = ({ className = "" }) => (
  <svg {...iconProps} className={className}>
    <path d="m7 21-4.3-4.3a2 2 0 0 1 0-2.8l9.6-9.6a2 2 0 0 1 2.8 0l5.6 5.6a2 2 0 0 1 0 2.8L14 21" />
    <path d="M22 21H7" />
    <path d="m5 11 9 9" />
  </svg>
);

const UndoIcon = ({ className = "" }) => (
  <svg {...iconProps} className={className}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);

const TrashIcon = ({ className = "" }) => (
  <svg {...iconProps} className={className}>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="m19 6-1 14H6L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
  </svg>
);

const CheckIcon = ({ className = "" }) => (
  <svg {...iconProps} className={className}>
    <path d="m20 6-11 11-5-5" />
  </svg>
);

const isLightColor = (hex) => {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
};

const prepareCanvas = (canvas) => {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  return { ctx, rect };
};

// The article body the pen is drawn over. Anchoring strokes to it is what
// keeps them on the same words after the text rewraps at another width.
const contentRoot = (canvas) => {
  const card = canvas?.parentElement;
  return card ? card.querySelector(".markdown-body") : null;
};

const caretRectAt = (root, offset) => {
  if (!root || !Number.isFinite(offset) || offset < 0) return null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let position = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const length = node.nodeValue.length;
    if (offset <= position + length) {
      const local = Math.max(0, Math.min(length, offset - position));
      const range = document.createRange();
      range.setStart(node, local);
      range.setEnd(node, local);
      const rect = range.getBoundingClientRect();
      if (rect && (rect.height || rect.width || rect.top || rect.left)) {
        return rect;
      }
      const parent = node.parentElement;
      return parent ? parent.getBoundingClientRect() : null;
    }
    position += length;
  }
  return null;
};

// Character offset of the caret nearest a viewport point. Same coordinate
// system as text highlights, so both stay glued to the copy.
const textOffsetAt = (root, clientX, clientY) => {
  let range = null;
  if (document.caretRangeFromPoint) {
    range = document.caretRangeFromPoint(clientX, clientY);
  } else if (document.caretPositionFromPoint) {
    const position = document.caretPositionFromPoint(clientX, clientY);
    if (position) {
      range = document.createRange();
      range.setStart(position.offsetNode, position.offset);
    }
  }
  if (!range || !root.contains(range.startContainer)) return null;
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(range.startContainer, range.startOffset);
  return before.toString().length;
};

const roundPoints = (points) =>
  points.map((point) => ({
    x: Math.round(point.x * 1000) / 1000,
    y: Math.round(point.y * 1000) / 1000,
  }));

// A stroke is kept twice: a stable text anchor plus pixel offsets from that
// caret. Legacy strokes (normalized points only) still paint as before.
const anchorStroke = (canvas, stroke) => {
  const root = contentRoot(canvas);
  const rect = canvas.getBoundingClientRect();
  const first = stroke.points[0];
  if (!root || !first || !rect.width || !rect.height) {
    return { ...stroke, points: roundPoints(stroke.points) };
  }

  const clientX = rect.left + first.x * rect.width;
  const clientY = rect.top + first.y * rect.height;

  // Hit testing would return the canvas itself while the pen is active.
  const previousEvents = canvas.style.pointerEvents;
  canvas.style.pointerEvents = "none";
  const offset = textOffsetAt(root, clientX, clientY);
  canvas.style.pointerEvents = previousEvents;

  const anchorRect = offset == null ? null : caretRectAt(root, offset);
  if (offset == null || !anchorRect) {
    return { ...stroke, points: roundPoints(stroke.points) };
  }

  return {
    tool: stroke.tool,
    color: stroke.color,
    width: stroke.width,
    anchor: offset,
    anchorPoints: stroke.points.map((point) => [
      Math.round((rect.left + point.x * rect.width - anchorRect.left) * 10) / 10,
      Math.round((rect.top + point.y * rect.height - anchorRect.top) * 10) / 10,
    ]),
  };
};

const paintStroke = (ctx, rect, stroke, root) => {
  let points = null;

  if (
    root &&
    typeof stroke.anchor === "number" &&
    Array.isArray(stroke.anchorPoints)
  ) {
    const anchorRect = caretRectAt(root, stroke.anchor);
    if (anchorRect) {
      points = stroke.anchorPoints.map(([dx, dy]) => ({
        x: anchorRect.left - rect.left + dx,
        y: anchorRect.top - rect.top + dy,
      }));
    }
  }

  if (!points) {
    points = (stroke.points || []).map((point) => ({
      x: point.x * rect.width,
      y: point.y * rect.height,
    }));
  }
  if (!points.length) return;

  ctx.save();
  ctx.globalCompositeOperation =
    stroke.tool === "eraser" ? "destination-out" : "source-over";
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (points.length === 1) {
    const point = points[0];
    ctx.beginPath();
    ctx.arc(point.x, point.y, stroke.width / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      ctx.lineTo(points[index].x, points[index].y);
    }
    ctx.stroke();
  }
  ctx.restore();
};

const paintStrokes = (canvas, strokes) => {
  if (!canvas) return;
  const prepared = prepareCanvas(canvas);
  if (!prepared) return;
  const root = contentRoot(canvas);
  strokes.forEach((stroke) =>
    paintStroke(prepared.ctx, prepared.rect, stroke, root)
  );
};

const drawLiveSegment = (canvas, stroke, from, to) => {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = window.devicePixelRatio || 1;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation =
    stroke.tool === "eraser" ? "destination-out" : "source-over";
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(from.x * rect.width, from.y * rect.height);
  ctx.lineTo(to.x * rect.width, to.y * rect.height);
  ctx.stroke();
  ctx.restore();
};

const pointFromEvent = (canvas, event) => {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
  };
};

// Transparent pen layer over the article. Strokes are stored as normalized
// coordinates so they survive resizes and can be replayed on return.
const DrawingBoard = ({ storageKey, onActivate }) => {
  const key = storageKey ? String(storageKey) : "";
  const canvasRef = useRef(null);
  const [strokes, setStrokes, syncStatus] = useSyncedAnnotation("drawing", key, []);
  const strokesRef = useRef([]);
  const currentStrokeRef = useRef(null);
  const [mode, setMode] = useState(false);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(DRAW_COLORS[0].value);
  const [width, setWidth] = useState(4);

  useEffect(() => {
    setMode(false);
    setTool("pen");
    currentStrokeRef.current = null;
  }, [key]);

  useEffect(() => {
    const safeStrokes = Array.isArray(strokes) ? strokes : [];
    strokesRef.current = safeStrokes;
    const canvas = canvasRef.current;
    if (canvas) paintStrokes(canvas, safeStrokes);
  }, [strokes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const redraw = () => paintStrokes(canvas, strokesRef.current);
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    window.addEventListener("resize", redraw);
    // Web fonts swap in after first paint and rewrap the text underneath.
    document.fonts?.ready.then(redraw);
    redraw();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", redraw);
    };
  }, []);

  const updateStrokes = (next) => {
    strokesRef.current = next;
    setStrokes(next);
  };

  const toggleMode = () => {
    if (!mode) onActivate?.();
    setMode((value) => {
      if (!value) setTool("pen");
      return !value;
    });
  };

  const handlePointerDown = (event) => {
    if (!mode) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    const canvas = canvasRef.current;
    const point = canvas ? pointFromEvent(canvas, event) : null;
    if (!canvas || !point) return;
    paintStrokes(canvas, strokesRef.current);
    const stroke = {
      tool,
      color,
      width: tool === "eraser" ? 22 : width,
      points: [point],
    };
    currentStrokeRef.current = stroke;
    paintStroke(canvas.getContext("2d"), canvas.getBoundingClientRect(), stroke);
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic/touch pointers may not support capture.
    }
  };

  const handlePointerMove = (event) => {
    const stroke = currentStrokeRef.current;
    const canvas = canvasRef.current;
    if (!stroke || !canvas) return;
    event.preventDefault();
    const point = pointFromEvent(canvas, event);
    if (!point) return;
    const previous = stroke.points[stroke.points.length - 1];
    if (Math.hypot(point.x - previous.x, point.y - previous.y) < 0.0015) return;
    stroke.points.push(point);
    drawLiveSegment(canvas, stroke, previous, point);
  };

  const finishStroke = (event) => {
    const stroke = currentStrokeRef.current;
    const canvas = canvasRef.current;
    if (!stroke) return;
    currentStrokeRef.current = null;
    if (canvas) {
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Nothing to release.
      }
    }
    // Store the stroke anchored to the text under it so it survives resizes
    // and rewrapping instead of drifting with the page.
    updateStrokes([...strokesRef.current, anchorStroke(canvas, stroke)]);
  };

  const undo = () => {
    if (!strokesRef.current.length) return;
    updateStrokes(strokesRef.current.slice(0, -1));
  };

  const clear = () => {
    if (!strokesRef.current.length) return;
    if (!window.confirm("Remove every stroke on this page?")) return;
    updateStrokes([]);
    const canvas = canvasRef.current;
    if (canvas) paintStrokes(canvas, []);
  };

  const toolButton = (active) =>
    `flex h-8 w-8 items-center justify-center rounded-xl transition ${
      active
        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    }`;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`absolute inset-0 z-20 h-full w-full ${
          mode ? "pointer-events-auto cursor-crosshair touch-none" : "pointer-events-none"
        }`}
      />

      <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-50 flex flex-col items-end gap-1.5 print:hidden sm:right-6 md:bottom-6">
        {mode && (
          <div
            role="toolbar"
            aria-label="Drawing tools"
            className="flex max-w-[calc(100vw-2rem)] flex-col gap-1 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-[0_18px_45px_-18px_rgba(15,23,42,0.45)] backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/95 sm:flex-row sm:items-center"
          >
            <div className="flex flex-wrap items-center justify-center gap-1">
              {DRAW_COLORS.map((option) => {
                const selected = tool === "pen" && color === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    title={`${option.label} pen`}
                    aria-label={`${option.label} pen`}
                    aria-pressed={selected}
                    onClick={() => {
                      setColor(option.value);
                      setTool("pen");
                    }}
                    style={{ backgroundColor: option.value }}
                    className={`relative flex h-6 w-6 items-center justify-center rounded-full transition ${
                      option.value === "#ffffff"
                        ? "border border-slate-300"
                        : "border border-black/10"
                    } ${
                      selected
                        ? "ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900"
                        : "hover:scale-110"
                    }`}
                  >
                    {selected && (
                      <CheckIcon
                        className={`h-3 w-3 ${
                          isLightColor(option.value)
                            ? "text-slate-900"
                            : "text-white"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <span className="hidden h-6 w-px shrink-0 bg-slate-200 dark:bg-slate-700 sm:block" />

            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-0.5 rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
                {WIDTHS.map((option) => {
                  const selected = tool === "pen" && width === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      title={`${option.label} stroke`}
                      aria-label={`${option.label} stroke`}
                      aria-pressed={selected}
                      onClick={() => {
                        setWidth(option.value);
                        setTool("pen");
                      }}
                      className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                        selected
                          ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                          : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                      }`}
                    >
                      <span
                        className="rounded-full bg-current"
                        style={{
                          width: option.value + 2,
                          height: option.value + 2,
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              <span className="h-6 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  title="Eraser"
                  aria-label="Eraser"
                  aria-pressed={tool === "eraser"}
                  onClick={() => setTool("eraser")}
                  className={toolButton(tool === "eraser")}
                >
                  <EraserIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Undo last stroke"
                  aria-label="Undo last stroke"
                  onClick={undo}
                  disabled={strokes.length === 0}
                  className={toolButton(false)}
                >
                  <UndoIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Clear page drawing"
                  aria-label="Clear page drawing"
                  onClick={clear}
                  disabled={strokes.length === 0}
                  className={`${toolButton(false)} disabled:opacity-35`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={toggleMode}
                className="ml-0.5 flex h-8 items-center gap-1 rounded-xl bg-emerald-600 px-2.5 text-xs font-bold text-white shadow-sm shadow-emerald-600/30 transition hover:bg-emerald-500"
              >
                <CheckIcon className="h-3.5 w-3.5" />
                Done
              </button>
            </div>
          </div>
        )}

        {!mode && (
          <button
            type="button"
            onClick={toggleMode}
            title="Draw on this page"
            aria-label="Start drawing"
            className="group flex h-12 items-center gap-2 rounded-full bg-emerald-600 pl-4 pr-5 text-sm font-bold text-white shadow-lg shadow-emerald-600/30 ring-1 ring-emerald-700/20 transition hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
          >
            <PenIcon className="h-4 w-4 transition-transform group-hover:-rotate-6" />
            Draw
          </button>
        )}

        {(mode || strokes.length > 0) && (
          <span className="max-w-[75vw] truncate rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/80 dark:bg-slate-900/90 dark:text-slate-400 dark:ring-slate-700/80">
            {annotationStatusLabel(syncStatus, canSync())}
          </span>
        )}
      </div>
    </>
  );
};

export default DrawingBoard;
