# EatCode.io — Code Summary

> Code-change summaries, kept separate from the overall log in `SUMMARY.md`.

## 2026-12-05 — Code readability overhaul (Markdown + HTML articles)

### What was done

Code in articles/problems looked poor and was hard to read: lines wrapped
mid-token, blocks were light gray with weak contrast, plain fenced blocks
(no language) got inline-code styling, and there was no syntax colouring,
language label, or copy button. Fixed on all rendering surfaces (Markdown
articles, HTML/TipTap articles, and reader notes):

- **Dark editor-style code blocks everywhere:** always `slate-950`
  background in both light and dark mode, rounded corners, header bar with
  the block's language label and a **Copy** button ("Copied ✓" feedback).
- **No mid-token wrapping:** `white-space: pre` with horizontal scrolling
  and a thin scrollbar, so long lines stay intact.
- **Syntax highlighting:** free `rehype-highlight` + `lowlight` (common
  language subset: JS/TS, Python, Java, C/C++, Go, Rust, SQL, Bash, JSON…)
  with the GitHub-dark token theme — keywords, strings, functions, numbers
  and comments each get their own colour. The HTML converter path (SOLID
  migrated articles, TipTap articles) highlights via lowlight directly,
  auto-detecting the language when a block has none; notes got the same
  plugin. Plain ``` fences deliberately stay uncoloured — specify a
  language (e.g. ```js) for colours.
- **Bigger text, better font:** block code 13px → 15px (line-height 28px),
  inline code bumped to full text size, all in **JetBrains Mono** (free/OFL
  via Google Fonts) with ligatures (`=>`, `===`, `!=` render as single
  glyphs). Applied to reader code, note code, and the TipTap editor surface.

### Verification

- Production build passes (`npm run build`); no in-browser testing (per
  standing instruction — user tests locally first).
- Changes are **uncommitted** on branch `feat/tiptap-editor-upload-api`
  (PR #11), pending user's local test. Bundle grew ~180 KB from the
  highlighter (gzip 399 → 453 KB).

### Files changed

- `client/package.json`, `client/package-lock.json` — added `rehype-highlight`, `lowlight`
- `client/src/components/MarkdownContent.jsx` — `CodeBlock` component (dark block, language label, copy button), `preWithNotes` anchor wrapper, rehype highlighting on Markdown + notes, HTML converter now highlights code via lowlight (`tokensToReact`), JetBrains Mono classes + 15px sizing in all code renderers
- `client/src/index.css` — `.font-code` utility (JetBrains Mono + ligatures), `.markdown-body pre` scroll/override rules so dark blocks win over inline-code chips, JetBrains Mono in TipTap editor styles
- `client/index.html` — JetBrains Mono Google Fonts link (400/500/600)
- `client/build/**` — rebuilt production assets (tracked in repo)

## 2026-12-05 — Code summary in points

- Dark editor-style code blocks (`slate-950`) in both light and dark mode, on all surfaces — Markdown articles, HTML/TipTap articles, notes
- No mid-token wrapping: `white-space: pre` + horizontal scroll with thin scrollbar
- Syntax highlighting via free `rehype-highlight`/`lowlight` — keywords, strings, functions, numbers, comments each coloured (GitHub-dark theme)
- "All words same colour" root cause fixed: HTML converter now highlights via lowlight directly (language class when present, auto-detect otherwise); notes' Markdown got the rehype plugin too
- Header bar on every block: language label + Copy button ("Copied ✓" feedback)
- Bigger text: blocks 13px → 15px, inline code to full text size
- JetBrains Mono (free/OFL via Google Fonts) with ligatures, applied to reader code, note code, and admin editor
- Plain ``` fences stay uncoloured by design — specify a language for colours
- CSS overrides make the dark block win over inline-code chip styling
- Verified by production build only; uncommitted on `feat/tiptap-editor-upload-api` (PR #11) pending local test; bundle +~180 KB from the highlighter

### Files changed

- `CODE_SUMMARY.md` — appended this entry (no code changes this turn)

## 2026-12-05 — Sidebar hierarchy (TrackDocs)

- Main section headers: 13px bold uppercase, tracking 0.08em, stronger slate-800/white colour, px-3 padding
- Sub-menu guide items: indented with ml-4 + border-l guide line + pl-1.5, text 15px (were flush at 16px — bigger than their own section header)
- Clear size + indent difference between main groups and their guides; shared by desktop sidebar and mobile drawer

### Files changed

- `client/src/components/TrackDocs.jsx` — group header, items wrapper, item button classes
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Sidebar: active group stays open, main header +2px

- Effect on `selected.group` adds the active article's group to `openGroups` (union only, never removes)
- Render pins the active group expanded: `expanded = query || group.name === selected.group || openGroups.has(group.name)`
- Main section header font 13px → 15px (bold uppercase kept; sub items stay 15px regular, indented)

### Files changed

- `client/src/components/TrackDocs.jsx` — active-group effect + expanded logic, header text size
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Sidebar font size decreased a bit

- Section headers 15px → 14px, guide items 15px → 14px (bold-uppercase + indent hierarchy unchanged)

### Files changed

- `client/src/components/TrackDocs.jsx` — sidebar header/item text-[15px] → text-[14px]
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Article body text increased

- `ArticleView` passes `text-[19px] sm:text-[20px]` to MarkdownContent (was 17px / text-lg 18px), +2px at both breakpoints; line-height stays 1.75 from `.markdown-body`

### Files changed

- `client/src/components/ArticleView.jsx` — MarkdownContent className bumped +2px
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Sidebar redesign (TrackDocs)

- Header: 15px semibold title + count pill (replaces stacked subtext), circular h-7 icon buttons (close/collapse)
- Search: pill input (rounded-full, gray fill, inline SVG magnifier, emerald focus ring)
- Nav: px-3 py-3, sections mb-3.5; group headers 13px bold uppercase tracking-widest-style with rotating ▸ chevron (rotate-90 when open) and muted count badge
- Items: ml-3 border-l guide line, rounded-lg rows, active row emerald-50 + 3px emerald indicator bar + aria-current; number chips 12px tabular; unsaved stars opacity-40 on touch / hover-reveal on lg
- Panel: lg:rounded-2xl; Topics toggle buttons rounded-full pills

### Files changed

- `client/src/components/TrackDocs.jsx` — sidebar JSX/classes (header, search, nav, groups, items, aside, toggles)
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Sidebar spacing tightened (TrackDocs)

- Root flex gap lg:gap-5 → lg:gap-3 (sidebar ↔ article)
- Sidebar header px-4 pb-3 pt-4 → px-3 pb-2.5 pt-3
- Nav px-3 py-3 → px-2 py-2

### Files changed

- `client/src/components/TrackDocs.jsx` — gap/padding classes only
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Sidebar default width full + persisted (TrackDocs)

- `sidebarWidth` initialiser: stored `eatcode-docs-sidebar-width` else 420, passed through existing `clampWidth` (200–420, ≤40vw)
- New effect persists width changes to localStorage (mirrors collapsed-state persistence)

### Files changed

- `client/src/components/TrackDocs.jsx` — width init + persistence effect
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Pushed to PR #11

- All code-readability and sidebar/body-text changes since PR #11 opened are committed and pushed together (see entries above); LinkedIn cover JPG remains untracked by design.

### Files changed

- `client/src/components/MarkdownContent.jsx`, `client/src/components/ArticleView.jsx`, `client/src/components/TrackDocs.jsx`, `client/src/index.css`, `client/index.html`, `client/package.json`, `client/package-lock.json`, `client/build/**`, `SUMMARY.md`, `CODE_SUMMARY.md`

## 2026-12-05 — PR split after #11 merge

- Cherry-picked `b00f990` (readability + sidebar) onto fresh branch from master (`7f7dd53`) as `6f9ee9a`, clean apply; opened as new PR. No content changes in the split.

### Files changed

- `SUMMARY.md`, `CODE_SUMMARY.md` — this entry appended (docs commit on the new branch)

## 2026-12-07 — Interview questions accordion (Agentic AI)

### What was done

- Added `remarkInterviewAccordion`, which turns a root-level `## Interview Questions` (or legacy `## Practice questions`) and everything until the next H1/H2 into a native `<details>` element. The original heading text remains in the DOM but is visually hidden; CSS renders a consistent "Interview Questions" label and chevron, preserving text offsets used by highlights, notes and reading progress.
- `MarkdownContent.jsx` now styles `details`/`summary` on the Markdown path and performs the same grouping on the HTML/TipTap path (`buildHtmlTree`), keeping block note anchors and note slots intact.
- `TipTapEditor.jsx` gained a Q&A toolbar button that inserts the accepted H2 heading plus starter questions; the Markdown→HTML conversion deliberately keeps the plain H2 so TipTap never strips an unknown details node.
- Added an idempotent DB migration that appends tailored interview sections only to Agentic AI cheat sheets missing one, with `--dry-run` and a JSON backup in the OS temp dir. 58 existing articles were untouched; 3 were updated; re-running reports zero missing.

### Verification

- `npm run build` passes and client build assets were rebuilt.
- Migration dry-run showed exactly 3 missing sections; after apply, re-run showed 0. Backup: `C:\Users\avnee\AppData\Local\Temp\eatcode-agentic-interview-backup-2026-12-07T16-52-38-450Z.json`.
- No in-browser testing (per standing instruction); local visual verification pending.

### Files changed

- `client/src/utils/remarkInterviewAccordion.js` — new remark plugin + heading matcher
- `client/src/components/MarkdownContent.jsx` — accordion components, plugin wiring, HTML-tree grouping
- `client/src/components/TipTapEditor.jsx` — interview section insert button
- `client/src/index.css` — accordion label/chevron/dark-mode styles
- `server/scripts/add-agentic-interview-questions.mjs` — backup + migration script
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-07 — Accordion audit confirmation

- Verified the rebuilt `client/build/assets/index-*.js/css` contain `interview-accordion`, the remark transform and the Q&A toolbar button.
- Verified `client/src/utils/markdownToHtml.js` has no `remarkInterviewAccordion` import/use; the admin editor therefore receives a normal `<h2>` and cannot lose the section through TipTap's lack of a Details node.

### Files changed

- `SUMMARY.md`, `CODE_SUMMARY.md` — verification entry appended

## 2026-12-08 — Notes minimal UI + article formatting toolbar

### What was done

- Made reader notes more minimal: smaller rounded-14 cards, tighter padding, smaller fonts and buttons.
- Removed bold/italic/text-size picker from note editing (it was notes-only).
- Added floating formatting toolbar over the **main article content**: appears on text selection in `.markdown-body` with Bold (B), Italic (I), and predefined text-size picker (14/16/18/20px). Text size changes article body font size; B/I wrap selected text in `<strong>`/`<em>`.
- Removed scrollbars from `.markdown-body` and accordion sections; fixed empty space at end of accordions (`margin-bottom: 0` on last child).

### Verification

- `npm run build` passes and client build assets were rebuilt.
- No in-browser testing (per standing instruction); local visual verification pending.

### Files changed

- `client/src/components/MarkdownContent.jsx` — removed note edit formatting toolbar, made notes minimal JSX, added `articleFontSize` + `formatPopover` state, `formatArticleSelection` / `showFormatToolbar` functions, format toolbar rendering, inline fontSize on markdown body
- `client/src/index.css` — removed scrollbars from markdown-body/accordion, accordion last-child margin fix, minimal note-card CSS overrides
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Better icons for interview/practice accordion sections

### What was done

- Replaced the plain chevron (⌄) with emoji icons: ❓ for Interview Questions and 📝 for Practice Questions. Each section type gets its own visible icon + label in the summary header.
- The accordion now detects section type from the heading text (`## Interview Questions` vs `## Practice questions`) and renders the matching icon/label.
- HTML/TipTap path also uses the same icons via `sectionTypeFor` detection.
- Updated `remarkInterviewAccordion.js` to pass `data-section-type` through the mdast tree.

### Verification

- `npm run build` passes and client build assets were rebuilt.
- No in-browser testing (per standing instruction); local visual verification pending.

### Files changed

- `client/src/utils/remarkInterviewAccordion.js` — section type detection, `data-section-type` on details/summary nodes
- `client/src/components/MarkdownContent.jsx` — SECTION_ICONS, sectionTypeFor, InterviewSummary with icon/label, HTML path icon rendering
- `client/src/index.css` - icon/label styling, removed chevron pseudo-element
- `client/build/**` - rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` - entries appended

## 2026-12-08 — Removed the duplicate title/metadata block in the article body

### What was done

- Added `PHASE_META_RE = /^Phase\s+\d+[a-z]?\s*·\s*Part\s+\d+/i`, `leadingText(node)` (mdast text join) and `isLeadingDuplicate(node, tag)` (only within the first 8 source lines).
- `blockWithNotes` gained a `hideLeading` option; it renders the element with `hidden`/`aria-hidden` instead of dropping it, preserving text-node offsets for the CSS Custom Highlight ranges and `data-note-anchor` positions. Applied to `h1` (always a leading duplicate) and `p` (only when it matches the phase line).
- `buildHtmlTree` now tracks `leadingBlocks`; the first top-level block is hidden when it is an `H1`, and the second when it is a `P` matching the phase regex. `pushBlock` accepts `hidden` and forwards it through `cloneElement`.

### Verification

- `npm run build` passes (1033 modules) and `client/build/**` was rebuilt.
- Manual review of both render paths (Markdown component overrides and the HTML block builder).
- No in-browser testing (per standing instruction).

### Files changed

- `client/src/components/MarkdownContent.jsx` — helpers + hidden leading blocks (Markdown and HTML paths)
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended
## 2026-12-08 — Removed question accordions, unified article palette

### What was done

- Deleted `remarkInterviewAccordion.js` and stopped passing `remarkInterviewAccordion` to `ReactMarkdown`, so `## Interview Questions` / `## Practice questions` stay ordinary H2 headings.
- Removed `InterviewDetails`/`InterviewSummary`, the `details`/`summary` entries in `components`, and the equivalent H2 scanning branch in `buildHtmlTree`'s `walkTop`, so HTML articles render the heading and following blocks normally.
- Removed the accordion CSS block from `index.css` (including `.interview-accordion*`, `.interview-summary*` and their dark variants).
- Unified selection UI: deleted the separate `formatPopover` state, the second `selectionchange` effect and the `showFormatToolbar` callback. The highlight `popover` now owns the whole toolbar and stores start/end offsets, colour, and position.
- Toolbar layout: 8 highlight swatches → divider → eraser → divider → B → I → divider → four preset size buttons (`ARTICLE_FONT_SIZES = [14, 16, 18, 20]`). `PALETTE_WIDTH` raised from 344 to 422; the pill scrolls horizontally on narrow viewports with hidden scrollbars.
- `formatArticleSelection` now guards that the selection is inside the article root and re-selects the wrapped node so Bold and Italic can be chained.

### Verification

- `npm run build` passes (1033 modules) and `client/build/**` was rebuilt.
- Grep confirms no remaining references to the deleted plugin, accordion components, `formatPopover`, or `showFormatToolbar`.
- No in-browser testing (per standing instruction); local visual verification pending.

### Files changed

- `client/src/components/MarkdownContent.jsx` — accordion removal, unified toolbar, `ARTICLE_FONT_SIZES`, safer `formatArticleSelection`
- `client/src/components/TipTapEditor.jsx` — Q&A tool tooltip text
- `client/src/utils/remarkInterviewAccordion.js` — deleted
- `client/src/index.css` — accordion CSS removed
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Text size now affects only the selected text

### What was done

- Removed `articleFontSize` state and the `style={{ fontSize }}` on the article wrapper, so size selection can no longer change the whole document.
- Added `ARTICLE_FONT_SCALES` (predefined, relative): A− = `0.85em`, A = `1em`, A+ = `1.15em`, A++ = `1.3em`; state tracks the last applied key for the active pill.
- Added `applyArticleFontScale(preset)`: verifies the selection is inside `contentRef`, wraps it with `document.createElement("span")` + `range.extractContents()` + `range.insertNode()`, then re-selects the span so further Bold/Italic/other size actions keep working.
- `formatArticleSelection` now clones the selection with `extractContents()` instead of `textContent`, preserving nested inline markup; both helpers bail out if extraction fails.
- Widened the unified toolbar to 444px for the four `A…` labels.

### Verification

- `npm run build` passes (1033 modules) and `client/build/**` was rebuilt.
- No in-browser testing (per standing instruction); local visual verification pending.

### Files changed

- `client/src/components/MarkdownContent.jsx` — selection-only font scaling, toolbar presets, safer formatting helper
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Backend restarted (tracks page empty state)

### Cause

- `GET http://localhost:5000/api/topics/tracks` was refused (ECONNREFUSED); the Express process was no longer running. `Topics.jsx` catches the fetch error and shows the empty state, so the message looked like an empty database.

### Fix

- Started `node index.js` in `server/` with `Start-Process` (detached, hidden window, stdout/stderr redirected to `%TEMP%\opencode\eatcode-server.log`). It logged `Connected to Postgres (Neon)` and `Server running on port 5000`.
- Verified `/api/topics/tracks` → 200 with 6 tracks.

### Verification

- Backend API returns data; no client rebuild needed. No in-browser testing (per standing instruction).

### Files changed

- No source changes; process restarted only.
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Selected-text formatting is now persistent

### What was done

- Server: added `"format"` to the annotation `KINDS` allow-list (the Prisma `Annotation.kind` is a free string, so no migration is needed).
- Client: `annotations.js` maps the kind to the `eatcode-formats:` localStorage prefix.
- `MarkdownContent.jsx`:
  - `useSyncedAnnotation("format", storageKey, [])` loads/saves the list; `normalizeFormats` validates `{ start, end, prop, value? }`, with `prop ∈ bold|italic|size` and size values `sm|md|lg|xl`.
  - `applyFormatsToDom(root, list)` first unwraps every `[data-format]` wrapper, then wraps each stored range with `<strong>`, `<em>` or `<span style="font-size: …">`.
  - `commitFormats(next)` applies immediately, records the applied signature + content, updates the ref, and calls `setFormats` (debounced local/remote save via the existing hook).
  - Handlers now compute offsets with `offsetsFromRange`, remove overlapping same-property entries, toggle off when fully covered, and restore the selection with `rangeFromOffsets` so B/I/size can be chained.
  - `showForSelection` detects a size entry covering the selection to mark the active preset.
  - The reapply effect is guarded by `{ sig, content }` so it does not double-apply after a click but does reapply after reload/remote load/article change.
- Restarted the backend so the new kind is accepted.

### Verification

- `npm run build` passes (1033 modules); `client/build/**` rebuilt.
- Backend restarted successfully and tracks API returns 200 with 6 tracks.
- No in-browser testing (per standing instruction).

### Files changed

- `server/routes/annotationRoutes.js` — allow the `format` kind
- `client/src/utils/annotations.js` — `format` local prefix
- `client/src/components/MarkdownContent.jsx` — persistent formatting pipeline
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Authored highlights removed from topic content

### What was done

- Added `server/scripts/strip-authored-highlights.mjs`. Default mode is a dry run; `--apply` writes a timestamped JSON backup to `server/scripts/backups/` before updating rows.
- `stripHighlights(markdown)` walks lines, copies fenced code blocks verbatim, splits other lines into inline-code and prose segments, and only transforms prose. `stripInline` uses the same token grammar as `remarkColorText` (`==body==`, `==colour:body==`), keeps the body text, and mirrors the renderer for unknown colour names.
- Ran the dry run first: 94 topics, ~2,582 delimiters, zero leftover `==` in prose (all remaining `==` were inside code fences). Then applied and verified through `/api/topics`: 0 prose occurrences remain.
- Added `scripts/backups/` to `server/.gitignore`.

### Verification

- Post-apply API scan: 94 changed articles, no `==` outside code fences/inline code, sample table row renders as `| **Same code for many providers** | … |`.
- Reader annotations were not touched (separate table); no client source changed, so `client/build/**` needed no rebuild.
- No in-browser testing (per standing instruction).

### Files changed

- `server/scripts/strip-authored-highlights.mjs` — new content migration
- `server/.gitignore` — ignore `scripts/backups/`
- Database — `Topic.content` for 94 rows
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Pull request opened for the reader/formatting work

### What was done

- Committed the accumulated work (header de-duplication, unified selection palette, selection-only sizes, persistent `format` annotations, authored-highlight cleanup script, rebuilt bundle) as `5745bc2`.
- PR #12 was already merged on master, so created **PR #13** from `feat/code-readability-sidebar` into `master`.
- The PR initially reported conflicts because master contained a squashed merge of the same branch and a differently-hashed `client/build`. Merged `origin/master` (`5aa031e`) rather than force-pushing:
  - `git diff 6f9ee9a origin/master -- client/src server` was empty, so master's source matched the branch's earlier commit; resolved `MarkdownContent.jsx` and `index.css` with the branch side.
  - `git diff HEAD origin/master --numstat -- SUMMARY.md CODE_SUMMARY.md` was `0 214` / `0 151`, so the branch docs were strict supersets; kept the branch side.
  - Removed `client/build`, reran `npm run build`, and staged the regenerated output (`index-DMoOeehC.js`, `index-B2OQc2b1.css`).
- Pushed; `gh pr view 13` now reports `mergeable: MERGEABLE`, `mergeStateStatus: CLEAN`, 4 commits.

### Verification

- `npm run build` passes after the merge (same bundle hashes as before the conflict resolution).
- Local `git status` clean except the three intentionally untracked paths.
- No in-browser testing (per standing instruction).

### Files changed

- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended
- `client/build/**` — rebuilt after merge resolution

## 2026-12-08 — Article done tick, delayed Resume chip, app text size settings (PR #14)

### What was done

- `ArticleView.jsx`: added `getStoredUser`, completion state loaded via `fetchUserByid` and toggled with `api.put(`${API_BASE}/user/:id/complete/:key`)`; header actions now group the done tick and bookmark star. Added `RESUME_DELAY_MS = 20000` and `resumeReady` state; the key-change effect resets it, and a timer starts once `hasProgress` is true. Resume render gate is now `hasProgress && resumeReady && markerOffscreen`. Article body class changed to `text-[1.1875rem] sm:text-[1.25rem]`.
- `useAppFontSize.js`: `APP_FONT_SIZES` (compact 14 / default 16 / large 18 / xlarge 20), `applyAppFontSize` sets `document.documentElement.style.fontSize` + `data-font-size`, hook persists to `eatcode-font-size` and listens to `storage` plus a `eatcode:font-size` custom event.
- `Settings.jsx`: Appearance cards for light/dark (uses `useTheme().setTheme`) and a radiogroup of size presets with active state, current label, reset link and a live preview block.
- `Navbar.jsx`/`App.jsx`: `/settings` route, gear button, avatar-menu item, mobile link. `index.html`: early script maps the saved key to a px root size before paint.
- `MarkdownContent.jsx`: heading/code sizes converted to rem (`0.9375rem`, `1.0625rem`).
- Process: new branch from master; PR #14 opened; #13 merged meanwhile, so `origin/master` was merged in, build conflicts resolved by rebuilding `client/build`.

### Verification

- `npm run build` passes after the merge; bundle regenerated (`index-DMhCD6_G.js`, `index-4OIvuxiC.css`) and contains `eatcode-formats`, the font-size key and the settings page.
- Source grep confirms both #13 features and the new work coexist after the merge.
- No in-browser testing (per standing instruction).

### Files changed

- `client/src/components/ArticleView.jsx`, `client/src/components/MarkdownContent.jsx`, `client/src/components/Navbar.jsx`, `client/src/App.jsx`, `client/src/hooks/useTheme.js`
- `client/src/hooks/useAppFontSize.js`, `client/src/pages/Settings.jsx` — new
- `client/index.html`, `client/build/**`
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Stop tracking the client build output (PR #15)

### What was done

- `client/.gitignore`: added an anchored `/build` rule with a comment explaining that Netlify builds from source.
- `git rm -r --cached client/build`: untracked all 31 build files without deleting them from disk.
- Verified with `git check-ignore -v client/build/index.html` → resolves to `client/.gitignore:17:/build`, and `git ls-files client/build` → 0 rows, while `Test-Path client/build/index.html` → `True`.
- `vite.config.js` (`outDir: "build"`) and `netlify.toml` (`publish = "build"`, `command = "npm run build"`, `base = "client"`) confirm the deploy pipeline regenerates the bundle, so the tracked copy was purely redundant.

### Verification

- No source files touched, so no rebuild or behaviour change is involved.
- Local `client/build` still exists and still serves; a local `npm run build` is only needed when refreshing that untracked folder.
- No in-browser testing.

### Files changed

- `client/.gitignore`
- `client/build/**` — removed from the index (ignored, kept locally)
## 2026-12-08 — Fix scrambled text when formatting a multi-block selection

### Root cause

`applyFormatsToDom` built the format wrapper with `range.extractContents()` + `range.insertNode()`. When the range crossed block boundaries the DOM spec has `extractContents` split the partial blocks and move the fully covered ones into the fragment; `insertNode` then dropped that block-level fragment inside a single `<strong>`/`<em>`/`<span>`, which relocates the selected copy to the start of the range. Result: stray fragments pulled to the top of the article and only part of the selection styled. Because the annotation was saved as character offsets and replayed on every load, the damage reappeared each time.

### What was done

- Removed `range.extractContents()`/`insertNode()` entirely (also removed the `rangeFromOffsets` dependency from the apply path).
- `wrapTextSlice(node, from, to, entry)`: splits a text node with `splitText` and wraps only that slice, in place. Document order and total character count are unchanged.
- `applyFormatsToDom(root, list)` now:
  1. unwraps the previous `[data-format]` pass,
  2. computes `textLength(root)` once,
  3. trims same-property overlaps (`trimFormatOverlaps`, later entry wins) so sizes cannot nest and compound,
  4. clamps each range to the current text length and drops empty ranges,
  5. walks article text nodes (notes excluded by `createTextWalker`), collects intersecting slices and wraps them back-to-front so splitting never invalidates a later segment.
- The format effect compares a signature *and* checks that wrappers still exist (`root.querySelector("[data-format]")`), so a React rebuild of the article DOM no longer leaves the annotations unapplied.
- `clearArticleFormatting()` + a `Tx` palette button: removes every `format` annotation overlapping the selection, giving readers a way to clear formatting saved against older article text.
- `textLength` imported from `utils/textPosition`.

### Verification

- Standalone simulation (temp harness mirroring the new algorithm with a three-block fixture: `<p>`, `<h3>`, `<p>`):
  - targeted cases pass: single node, adjacent nodes, cross-block, cross-all-blocks with `size: xl`, overlapping sizes, stale range past the end, fully out of range, zero length.
  - exhaustive loop over every `(start, end)` pair: text is byte-identical to the original after formatting, the wrapped run concatenates exactly to `text.slice(start, end)`, and zero-length ranges create no wrapper.
- `npm run build` passes; `client/build` is ignored (PR #15 policy) so it is not part of this diff.
- No in-browser testing; owner verifies on the HNSW article.

### Files changed

- `client/src/components/MarkdownContent.jsx`
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

### Follow-up — PR opened

- PR #15 (`chore/untrack-client-build` → `master`): 34 files, +38/−391; state OPEN, **MERGEABLE / CLEAN**.
- Netlify deploy preview passed with the bundle untracked, verifying `netlify.toml` builds `client/` from source.
- Branch commits: `95bc375` (untrack + gitignore) and the docs commit appended here.
- PR #16 (`fix/selection-format-junk` → `master`): 3 files, +168/−18, **MERGEABLE / CLEAN**.
- Branch commit contains the algorithm change, the overlap trimming, the DOM-rebuild re-apply guard, the Tx action and these docs entries.
- Local `client/build` rebuilt to `index-CfEUyOUC.js` (ignored, not committed), verified to contain the new "Clear formatting" action.

## 2026-12-08 — Sidebar legibility + completed ticks in the guide menu

### What was done

- `TrackDocs.jsx` typography converted from px to rem so the `/settings` text-size preset scales it:
  - sidebar heading `text-[15px]` → `text-[0.9375rem]`, count badge `text-[11px]` → `text-[0.75rem]`;
  - search input `text-[15px]` → `text-[0.9375rem]`;
  - group header `text-[13px]` → `text-[0.875rem]`; chevron `text-[10px]` → `text-[0.625rem]`; group count `text-[11px]` → `text-[0.75rem]`;
  - guide title `text-[14px]` → `text-[0.9375rem]`, index `text-[12px]` → `text-[0.75rem]`, bookmark `text-[15px]` → `text-[0.9375rem]`.
- Contrast/legibility: group header `text-slate-600`/`slate-300` (was `slate-500`/`slate-400`), inactive guide `text-slate-700`/`slate-200` (was `slate-600`/`slate-300`), numbers and counts darkened, search placeholder `slate-500`/`slate-400`, row padding `py-[7px]` → `py-2`, index column `w-4` → `min-w-4`.
- Group headers (`font-bold uppercase tracking-[0.1em]`) changed to `font-medium tracking-normal`; active guide uses `font-medium` + emerald colour/background/rail instead of `font-semibold`.
- Completed state in the sidebar:
  - `getStoredUser()` helper + `completedIds` state;
  - mount effect resolves the signed-in user (`fetchUserByid`) and stores `completed.map(c => c.questionId)` in a `Set`;
  - `eatcode:completed` window listener adds/removes an id when the article header tick is toggled;
  - each completed guide renders a `✓` (`text-emerald-600` / `slate` dark variant) before the bookmark star.
- `ArticleView.jsx`: `toggleDone` dispatches `window.dispatchEvent(new CustomEvent("eatcode:completed", { detail: { id: key, done } }))` on success and on rollback, so the menu updates without refetching.

### Verification

- `npm run build` passes.
- No in-browser testing; owner verifies by changing Settings → Text size and watching the guide sidebar, and by marking an article done from its header.

### Files changed

- `client/src/components/TrackDocs.jsx`
- `client/src/components/ArticleView.jsx`
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

### Follow-up — PR opened

- PR #17 (`feat/sidebar-legibility-completed` → `master`): 4 files, +128/−11, **MERGEABLE / CLEAN**.
- `origin/master` merged after PR #16 landed; `SUMMARY.md` / `CODE_SUMMARY.md` tail conflicts resolved by keeping both sections, build files taken from master so no bundle churn enters the diff.
- Local `client/build` rebuilt from the merged tree for preview only.

### Settings expansion — Reading, Behaviour, Guide sidebar

#### What was added

- `client/src/hooks/useReaderSettings.js` (new): per-device preferences with an attribute-based application layer.
  - Fields: `readingFont` (`serif|sans`), `readingWidth` (`full|comfortable|narrow`), `lineSpacing` (`tight|normal|relaxed`), `codeWrap` (bool), `reduceMotion` (bool), `autoComplete` (bool).
  - Storage keys `eatcode-reading-font`, `eatcode-reading-width`, `eatcode-line-spacing`, `eatcode-code-wrap`, `eatcode-reduce-motion`, `eatcode-auto-complete`; applied as `data-reading-font` etc. on `<html>` (all except `autoComplete`, which has no attribute).
  - `readReaderSettings`, `applyReaderSettings`, `useReaderSettings`, `SIDEBAR_STATE_KEY`, `SIDEBAR_WIDTH_KEY`, `DEFAULT_SIDEBAR_WIDTH`; writes on change, syncs via `storage` + `eatcode:reader-settings`, equality check prevents feedback loops.
- `client/index.html`: the pre-paint script now also copies stored reader keys to their `data-*` attributes, so an article never flashes the default typeface/width/spacing.
- `client/src/index.css`:
  - `[data-reading-font="sans"] .reader-surface .font-reading` → system sans, zero letter-spacing (scoped to articles).
  - `[data-reading-width="comfortable|narrow"] .reader-surface .markdown-body` → 44rem / 34rem max-width, auto margins.
  - `[data-line-spacing="tight|relaxed"] .reader-surface .markdown-body` → 1.55 / 2.
  - `[data-code-wrap="on"] .reader-surface .markdown-body pre` → `pre-wrap` + `anywhere`.
  - `[data-reduce-motion="on"] *` → near-zero animation/transition durations, `scroll-behavior: auto`.
- `client/src/pages/Settings.jsx`: new `Choice` and `Toggle` primitives; sections **Reading** (font, line width, line spacing + live preview), **Behaviour** (auto-mark done, wrap code, reduce motion), **Guide sidebar** (Open/Collapsed via the sidebar’s existing storage key, Reset width).
- `client/src/components/ArticleView.jsx`:
  - `setDoneState(next)` as a `useCallback`, shared by `toggleDone`, the `eatcode:completed` event and auto-complete.
  - Auto-complete effect watches both card and window scroll, requires at least one scroll, latches via `autoDoneRef`, resets on article `key` change.
  - Article body wrapped in `<div className="reader-surface">` so width/spacing are article-only.

#### Verification

- `npm run build` passes; built CSS contains `data-reading-font`, `data-reading-width`, `data-code-wrap`, `data-reduce-motion`, `reader-surface`; built JS contains the storage keys and the new Settings copy.
- No in-browser testing per project convention.

## 2026-12-11 — Reader navigation, menu progress, zen mode, palette, TOC, toasts, comfort extras

### What was added

- `client/src/utils/toast.js` + `client/src/components/Toaster.jsx`
  - `toast(message, { actionLabel, onAction, duration })` dispatches `eatcode:toast`; `<Toaster />` (mounted in `App`) renders up to 3 bottom-centre toasts with a one-shot Undo and auto-dismiss.
  - Wired to bookmark toggles (`TrackDocs`), done toggles and auto-complete (`ArticleView`), and "clear formatting" (`MarkdownContent`).
- `client/src/components/CommandPalette.jsx`
  - Ctrl/⌘+K or the navbar/mobile search button (`eatcode:palette-open`) opens a cached list of pages, tracks, guides and problems from `fetchTracks()` + `fetchAllTopics()`.
  - Arrow/Enter keyboard flow, recent picks (`eatcode-palette-recents`, max 5), track navigation, guide navigation via router state `{ guideId }`, problem deep links.
- `client/src/hooks/useZenMode.js`
  - Applies `data-zen="on"` on `<html>`, listens for `eatcode:zen-toggle`, toggles on `Z` and exits on Esc; ignores inputs/contenteditable.
- `client/src/index.css`
  - Zen rules hide `[data-app-chrome]`, `[data-docs-sidebar]` and `[data-docs-chrome]`.
  - `.reading-ruler` band (light/dark), Atkinson Hyperlegible rule, justified text, hyphenation, and heading `scroll-margin-top`.
- `client/src/index.html`
  - Loads Atkinson Hyperlegible; pre-paint script also applies `data-text-align`, `data-hyphenate`, `data-reading-ruler`.
- `client/src/hooks/useReaderSettings.js`
  - `TEXT_ALIGNS` plus `textAlign`, `hyphenate`, `readingRuler` fields; `legible` font option; `textAlign` in `options`.
- `client/src/pages/Settings.jsx`
  - Reading gains **Text alignment**; Behaviour gains **Hyphenate long words** and **Reading ruler**; preview reflects alignment/hyphenation.
- `client/src/components/MarkdownContent.jsx`
  - `headingSlug` helper, new `onHeadings` prop, an effect that assigns unique heading ids and reports `{ id, text, level }`; clear-formatting now raises an undoable toast.
- `client/src/components/ArticleView.jsx`
  - TOC state from `onHeadings`, collapsible "On this page" card, anchor scrolling.
  - Reading ruler pointer tracking (fine-pointer devices only).
  - Zen button in the header; listens for `eatcode:toggle-done` / `eatcode:toggle-bookmark`.
  - `setDoneState` emits an undoable toast; `setDoneStateRef` lets Undo re-enter it; per-article reset clears TOC/ruler.
  - Progress updates dispatch `eatcode:progress` for the sidebar.
- `client/src/components/TrackDocs.jsx`
  - `initialId` prop for palette navigation; last-read-per-track (`eatcode-last-guide:<track>`).
  - Expanded groups persisted in `eatcode-docs-groups`; active guide scrolled into view (`data-guide-id`).
  - Keyboard layer (J/K/D/B///?), help sheet, `/?` button in the sidebar header.
  - Progress map from `eatcode-progress:<id>`, `eatcode:progress` listener, "Continue reading" block, per-guide progress bar, completed-count bar.
  - Prev/Next footer; bookmark toast; `data-docs-sidebar` / `data-docs-chrome` markers for zen.
- `client/src/pages/TrackTopics.jsx`
  - Passes `location.state.guideId` as `initialId`; skeleton loading rows.
- `client/src/pages/Topics.jsx` — skeleton track cards.
- `client/src/components/Navbar.jsx`
  - `data-app-chrome` on the header; desktop search button (⌘K) and mobile search icon dispatch `eatcode:palette-open`.
- `client/src/App.jsx`
  - Mounts `useZenMode()`, `<CommandPalette />` and `<Toaster />`.

### Verification

- `npm run build` passes; bundle contains the palette event, toasts, progress event, sidebar markers, Atkinson font, "On this page", "Keyboard shortcuts" and "Continue reading".
- No browser testing per project convention; owner verifies locally.

### Follow-up — PR opened

- PR #18 (`feat/reader-ux` → `master`): 17 files, +1245/−18, **MERGEABLE / CLEAN**; deploy preview passed.
- Base is `master` @ `2bee076` (PR #17 squash). The equivalent commit also exists on the merged `feat/sidebar-legibility-completed` branch as `0f0ee20`; PR #18 carries the rebased copy `40705a1`.
- Local `client/build` is tracked on `master` (PR #15 not merged yet), was rebuilt for preview only, and is not part of the diff.

## 2026-12-11 - Rich-text paste (notes editor + article editor)

- `client/src/utils/clipboardHtml.js` (new)
  - `normalizePastedHtml(html, { allowDataImages })`: parses clipboard HTML with `DOMParser`, drops `script/style/noscript/iframe/object/embed/form/input/button/select/textarea/link/meta/base/svg`, removes `on*`, `srcdoc`, `formaction`, and unsafe `href`/`src` (links: `http(s)`, `mailto:`, `tel:`, `#`, relative; images: `http(s)`, relative, optionally raster `data:` only).
  - Normalisers: `normalisePre` collapses ChatGPT/Docs `<pre>` wrappers and line-per-`<code>` blocks into one `<pre><code class="language-x">`; `normaliseStyledSpans` turns `font-weight/font-style` spans into `strong`/`em`; `normaliseHighlights` turns background styles into `<mark>`; `normaliseFormattingColors` moves colour/highlight inside emphasis so the Markdown token stays valid; `normaliseTables` restores a header row (adds a blank one for headerless tables) and drops TipTap colgroups; `normaliseListItems` unwraps TipTap's paragraph-in-`li` to keep lists tight.
  - `htmlToMarkdown(html, options)`: singleton Turndown (`atx` headings, `-` bullets, fenced code, `*`/`**` emphasis) + `turndown-plugin-gfm`; custom rules keep the language on fences, turn colour spans into `++name:text++` and marks into `==name:text==` using the app's existing colour maps; falls back to plain text if conversion throws.
- `client/src/components/NoteEditor.jsx` (new)
  - Compact TipTap editor (StarterKit, Color, TextStyle, Highlight, Link, Image, Table/Row/Header/Cell) with a toolbar (B/I/S, H2/H3, bullet/numbered list, quote, inline code, code block, link, clear formatting), `transformPastedHTML={normalizePastedHtml}`, mount-only markdown -> HTML via `markdownToHtml`, and `onUpdate` -> `htmlToMarkdown(ed.getHTML(), { allowDataImages: true })`.
  - ⌘/Ctrl+Enter saves, Esc cancels; toolbar active state follows transactions; footer hint "Paste from ChatGPT, Docs or Notion".
- `client/src/components/MarkdownContent.jsx`
  - `NoteCard` uses `NoteEditor` instead of the textarea; `save(nextMarkdown)` accepts the editor's Markdown; removed the manual focus timer and `formatSelection` textarea helper.
  - Note renderer gains `table`/`th`/`td` and lazy `img` components (keeps `urlTransform` so stored data images still render).
- `client/src/components/TipTapEditor.jsx`
  - `transformPastedHTML` -> `normalizePastedHtml(html, { allowDataImages: true })` for the Admin editor.
  - `handlePaste` only intercepts clipboard files when there is no `text/html`, so a ChatGPT copy with an image file still pastes its formatting.
  - Footer text mentions formatted paste.
- `client/src/index.css` - `.note-editor .ProseMirror` compact typography (14px, 84px min / 360px max height), tighter heading sizes and code blocks.
- `client/package.json` / `client/package-lock.json` - `turndown@^7.2.5`, `turndown-plugin-gfm@^1.0.2` (both MIT).

### Verification

- jsdom harness: a synthetic ChatGPT-style clipboard payload produced headings, bold/italic, style-bold, highlight, nested/ordered lists, fenced `jsx` code, quote, GFM table, link and image, while `<script>`, `javascript:` links and SVG data images were removed; 17/17 checks passed.
- Round-trip test: note Markdown -> editor HTML -> Markdown is byte-identical on the second open/save (headings, colours, lists, code, table, image).
- WYSIWYG test with TipTap: pasted HTML survives parsing; `**++red:text++**` and `***++red:text++***` keep emphasis inside the colour token; tables regain a GFM header row after TipTap's colgroup.
- `npm run build` passes; bundle contains "Paste from ChatGPT", `note-editor`, `transformPastedHTML` and the Turndown runtime.
- No browser testing per project convention; owner verifies locally.

### Follow-up - PR opened

- PR #19 (`feat/note-rich-paste` -> `master`): 9 files, +848/-48, **MERGEABLE / CLEAN**; Netlify deploy preview passed.
- Branched from `master` @ `37e69d0` (PR #18 squash) because #18 merged before this work was pushed.
- Local `client/build` was rebuilt for the preview only and is not committed.

## 2026-12-12 - Sidebar numeric progress + per-guide done toggle + blank-page fix

- `client/src/components/TrackDocs.jsx`
  - Header progress row: removed the `<span>` bar; now shows "x/y done" on the left and "z%" on the right.
  - Guide rows: removed the absolute-positioned partial-progress bar; partial reads show a rounded `NN%` badge before the actions.
  - Replaced the static completion tick with a toggle button (`○` -> `✓`, `aria-pressed`, tooltips "Mark as done"/"Mark as not done") mirroring the bookmark star's hover-reveal styling.
  - New `markArticleDone(id, next)`: checks the stored user (redirects to `/login` when absent), announces `eatcode:completed` optimistically, `PUT`s `${API_BASE}/user/:uid/complete/:id`, shows an undoable toast, reverts the announcement on failure or 401.
- `client/src/components/ArticleView.jsx`
  - Adds an `eatcode:completed` listener scoped to its guide id so the header tick settles to the value announced by the sidebar.
  - Added `key={key}` to the `.reader-surface` wrapper so MarkdownContent remounts cleanly when the article changes. This fixes `NotFoundError: removeChild … not a child of this node` that blanked the page when re-opening an article: `applyFormatsToDom` mutates the DOM directly, and without a fresh mount React's reconciliation conflicted with the manually added `<span data-format>` wrappers.
- `client/src/components/MarkdownContent.jsx`
  - `applyFormatsToDom` now skips `el.remove()` for nodes no longer attached to the document, preventing the same `removeChild` error if React already removed them.

### Verification

- `npm run build` passes. Lint output for the touched files shows only pre-existing `react/prop-types` / unused-React entries.
- No browser testing per project convention; owner verifies locally.

## 2026-12-12 - Fix sidebar search overlap with navbar

- `client/src/components/TrackDocs.jsx` — Added `pt-[4rem]` to the sidebar's inner content div so all sidebar content (count badge, action buttons, search input) starts below the fixed navbar instead of overlapping it.
- Removed the "Guides" heading (previous change) and compacted the header row (count badge + ?/×/« buttons) so the search input has clean vertical separation.
- `npm run build` passes.
- No browser testing per project convention; owner verifies locally.

## 2026-12-12 - Fix gap between sidebar and main article

- `client/src/components/TrackDocs.jsx` — Replaced `lg:ml-[var(--sidebar-w)]` Tailwind arbitrary value with inline `style={{ marginLeft: sidebarWidth }}` on the article div. Tailwind's CSS-variable arbitrary value wasn't reliably resolving, causing the article margin to not match the sidebar width, leaving a visible gap. Now both use the same `sidebarWidth` state variable so they always stay in sync.
- `client/src/components/ArticleView.jsx` — Reduced internal card padding from `lg:p-8` to `lg:p-4` (32px → 16px) since ArticleView is only used inside the sidebar context, reducing extra space between the sidebar edge and article content.
- `npm run build` passes.
- No browser testing per project convention; owner verifies locally at http://localhost:5173/topics/agentic%20ai.

### Follow-up - PR opened

- Opened **PR #22** against `master`: https://github.com/Avneet-singh-rainu/DSA-platform/pull/22 - 7 files, **+81/−46**, **MERGEABLE / CLEAN**; Netlify deploy preview passed (https://deploy-preview-22--eatcode.netlify.app).
- Fixes: cache stale on login/logout (reload after login/logout), sidebar full height/width (lg:h-screen, flush top/left), search input overlap with navbar (pt-[4rem] + removed Guides heading), gap between sidebar and article (inline marginLeft + reduced ArticleView padding).

## 2026-12-13 - Word-based highlighting (survives text shifts)

- `client/src/components/MarkdownContent.jsx`
  - New `findTextRanges(root, searchText)`: walks all article text nodes, concatenates them, and searches for the stored highlighted words (case-insensitive). Returns all matching DOM ranges, so every occurrence of the highlighted words gets highlighted on reload.
  - Stored highlight shape is now `{ color: [{ text?, start?, end? }] }`: `text` is the highlighted words (primary), `start`/`end` are character offsets kept for backward compatibility and as fallback.
  - `paintHighlights` tries word-based matching first; falls back to `rangeFromOffsets` when `text` is absent or no longer matches (e.g. the highlighted words were edited away).
  - `addRange` accepts and stores the selected text content alongside offsets.
  - `applyColor` captures `range.toString()` from the user's selection and stores it.
  - `findEntryContaining` also matches by text content for popover color detection.
  - `showForSelection` passes the selected text to `findEntryContaining`.
  - Old saved highlights (offset-only) continue to work via the fallback path.
  - `npm run build` passes.
- No backend or schema changes — annotation JSON is stored as-is.
- No browser testing per project convention; owner verifies locally.

## 2026-12-13 - Smaller sidebar fonts + better readability

- `client/src/components/TrackDocs.jsx` — Reduced sidebar font sizes across the board:
  - Container: added `text-sm` base
  - Count badge: `text-[0.75rem]` → `text-[0.6875rem]`
  - Shortcut buttons (?, ×, «): `text-[0.75rem]` → `text-[0.6875rem]`
  - Search input: `text-[0.9375rem]` → `text-[0.875rem]`
  - Group header: `text-[0.875rem]` → `text-[0.8125rem]`
  - Group count badge: `text-[0.75rem]` → `text-[0.6875rem]`
  - Guide item title: `text-[0.9375rem]` → `text-[0.875rem]` with `leading-relaxed` (was `leading-snug`)
  - Continue reading item: `text-[0.8125rem]` → `text-[0.75rem]`
  - Index number: `text-[0.75rem]` → `text-[0.6875rem]`
- `npm run build` passes.
- No browser testing per project convention; owner verifies locally at http://localhost:5173/topics/agentic%20ai.

## 2026-12-13 - iOS-style minimal scrollbars

- `client/src/index.css` — Replaced all scrollbar styles with iOS-style minimal scrollbars:
  - Thin 6px track, hidden by default, appears on scroll/hover
  - Rounded pill-shaped thumb with soft shadow
  - Light mode: dark gray thumb on transparent track
  - Dark mode: light gray thumb on transparent track
  - Hover state slightly darkens/lightens the thumb
  - Applies globally: sidebar, article card, code blocks, and any scrollable element
  - Article body and article text keep `scrollbar-width: none` (clean flow, no scrollbar)
- `npm run build` passes.
- No browser testing per project convention; owner verifies locally at http://localhost:5173/topics/agentic%20ai

## 2026-12-14 - In-place admin article editing + node-view image resizing

### New files

- `client/src/utils/resizableImage.js`
  - `numericWidth(value)` accepts only whole pixel numbers (`320`, `320px`) and rejects `%`, `auto`, etc.
  - `readImageWidth(element)` checks the `width` attribute, then inline `style.width`, then a `w=NNN` image title (the Markdown note width convention).
  - `ResizableImage = Image.extend({...})` adds a `width` attribute (`parseHTML` via `readImageWidth`, `renderHTML` emits `width="NNN"` when set).
  - `addOptions()` adds `resolveSrc`, a display-only resolver for `image:N` tokens.
  - `addNodeView()` builds `span.resizable-image > img.resizable-image-el + span.resizable-image-handle`. The handle captures the pointer, clamps width to `MIN_WIDTH = 64` and the paragraph width, previews the width live, and dispatches `tr.setNodeMarkup(pos, undefined, { ...attrs, width })` on pointer-up. `update()` re-applies `src`/`alt`/`width`; `destroy()` removes listeners. A `mousedown` blocker stops ProseMirror from starting a node drag from the handle.
- `client/src/components/InlineArticleEditor.jsx`
  - Rendered with `createPortal(..., document.body)` as `fixed inset-0 z-[100] flex flex-col`; the header is `shrink-0` (fixed top bar) and the body is `flex-1 overflow-y-auto overscroll-contain`.
  - State: `form` (title, name, track, difficulty, desc, tags string, link, videoUrl, exampleImages), `content`, `saving`, `showDetails`, `reading` counter.
  - `initialHtml` converts legacy Markdown with `markdownToHtml` / keeps HTML via `isHtmlContent`.
  - `resolveImageSrc` maps `image:N` to `article.exampleImages[N]` for display.
  - `addImages(files)` reads `image/*` files up to 2 MB into data URLs and appends them to `exampleImages`; `removeImage(index)` removes one.
  - `save()` builds the same payload as `Admin.jsx`, rejects an empty title, `PUT ${API_BASE}/api/topics/id/${id}`, merges the server response into the payload and calls `onSave(patch)`. Toasts on success and maps 401/403 to an "only an admin" message.
  - A window `keydown` listener handles Escape (cancel) and Ctrl/Cmd+S (save).

### Changed files

- `client/src/components/ArticleView.jsx`
  - `data` is now local state initialised from the `initialData` prop; a `dataKeyRef` only adopts a new prop when the article id/title changes, so parent re-renders (progress, bookmarks) cannot wipe a saved edit.
  - `useSelector((state) => state.userSlice.data)` plus the stored-user fallback decides `isAdmin`; an edit pencil button renders next to done/bookmark and `onEditArticle` is passed to `MarkdownContent`.
  - `isEditingArticle` renders `InlineArticleEditor` (portal) and `handleArticleSaved` merges the patch, closes the editor and increments `contentVersion`; the reader div is keyed `${key}:${contentVersion}` while notes still use `storageKey={key}`.
  - `referenced` matches both `![](image:N)` and `<img src="image:N">`; unreferenced images still become trailing figures.
- `client/src/components/MarkdownContent.jsx`
  - New `onEditArticle` prop. The existing right-click menu now renders an "Edit article / Admin - edits in place" row above "Add Note" when the prop exists and reserves 116px (vs 58px) when placing itself.
  - Markdown `img` renderer accepts `title` and applies `w=NNN` as an inline pixel width while keeping `max-w-full max-h-[60vh]`.
  - HTML `IMG` converter parses only integer `width` attributes or `NNNpx` styles and forwards them as an inline width.
- `client/src/components/TipTapEditor.jsx`
  - Imports `ResizableImage`; configures `resolveSrc`; new `resolveImageSrc` prop. Removed the DOM-wrap resize `useEffect`, `editorContentRef` and `setImage` drag calls.
- `client/src/components/NoteEditor.jsx`
  - Swaps `Image` for `ResizableImage`; removed the same DOM-wrap resize block and ref.
- `client/src/utils/clipboardHtml.js`
  - `cleanAttributes`: keeps `width` only on `IMG` when it is 1-5 digits, drops `height` and all other width/height attributes.
  - `createTurndown`: new `imageWithWidth` rule (added after the defaults so it wins) writes `![alt](src "w=NNN")` from a live width or preserves an existing title; percent widths are ignored.
- `client/src/index.css`
  - `.tiptap-editor .ProseMirror img` changed from `width: 100%` to `max-width: 100%`.
  - New `.resizable-image`, `.resizable-image-el`, `.resizable-image-handle` (hover/selected reveal, `cursor: nwse-resize`, `touch-action: none`) and `.image-resizing` rules; removed `.image-resize-wrapper` / `.image-resize-handle`.
- `client/src/pages/Admin.jsx`
  - `TipTapEditor` receives `resolveImageSrc` so `image:N` diagrams preview correctly in the admin form too.

### Verification

- `npm run build` passes.
- ESLint on the two new files reports no errors (remaining repo errors are pre-existing `react/prop-types` / `no-undef` items).
- No browser testing per project convention.

PR #26 (`feat/resizable-inline-edit`) carries these changes: https://github.com/Avneet-singh-rainu/EatCode/pull/26


## 2026-12-14 - Sticky editor toolbar + clearer reading fonts

### Changed files

- `client/src/components/TipTapEditor.jsx` - added `toolbarOffset = 0`; the wrapper no longer uses `overflow-hidden` (which disabled `position: sticky`), the toolbar is `sticky z-10 rounded-t-xl` with `style={{ top: toolbarOffset }}`, and the footer is `rounded-b-xl`.
- `client/src/pages/Admin.jsx` - passes `toolbarOffset={40}` so the editor toolbar pins below the 40px navbar while the page scrolls.
- `client/src/hooks/useReaderSettings.js` - `READING_FONTS` now has seven entries, each with a `font` stack for live previews: serif (Source Serif 4), sans (system), legible (Atkinson Hyperlegible), inter, lexend, source-sans (Source Sans 3), plex (IBM Plex Sans). `fromStored` keeps validating the saved key against this list, so older values still work.
- `client/index.html` - Source Serif 4 now loads weight 700; one extra Google Fonts request adds Inter, Lexend, Source Sans 3 and IBM Plex Sans with 500/600/700 weights.
- `client/src/index.css` - new `[data-reading-font="inter"|"lexend"|"source-sans"|"plex"] .reader-surface .font-reading` families with per-font letter spacing, plus a shared heading letter-spacing rule.
- `client/src/components/MarkdownContent.jsx` - removed the `font-sans` override from article `h1`-`h4` in both `ARTICLE_BLOCKS` and `HTML_BLOCK_CLS`, so headings inherit `.font-reading`.
- `client/src/pages/Settings.jsx` - `Choice` applies `option.font` as an inline `fontFamily`, so font buttons render in their own face; the Reading preview is now a `.markdown-body .reader-surface .font-reading` block with an `h3`, `.ink-blue`/`.ink-rose` words and an `.hl-yellow` mark, which also fixes the preview not receiving the `data-reading-font` CSS.

### Verification

- `npm run build` passes.
- No browser testing per project convention.

### Follow-up - font preview selector fix

- `client/src/pages/Settings.jsx` - the Reading preview now nests `.markdown-body font-reading` inside a `.reader-surface` wrapper. The font rules in `index.css` are descendant selectors, so having both classes on one element meant the preset never applied to the preview heading or paragraph. `npm run build` passes.

### Follow-up - Settings toggle knob

- `client/src/pages/Settings.jsx` - `Toggle` knob now uses `absolute left-0.5 top-0.5` with `translate-x-0` / `translate-x-5` (previously `translate-x-0.5` / `translate-x-[1.375rem]` and no `left`, which let the button's centred text alignment displace the knob). Added `duration-200`. `npm run build` passes.

### Follow-up - PR #26 description refreshed

- No code changes. `gh pr edit 26` updated the PR body with the follow-up notes and test plan. The branch head is still the Settings toggle fix (`be30275`).

### Follow-up - PR #26 finalized

- No code changes. Verified PR #26 state: OPEN, non-draft, base `master`, head `be30275` -> `d57a178` (docs commit), Netlify deploy preview passing. `SUMMARY.md`/`CODE_SUMMARY.md` updated for this reply.


## 2026-12-14 - Merriweather article typography

- `client/index.html` - added Google Fonts loading for Merriweather with regular, medium, semibold, bold and italic styles; retained Inter and JetBrains Mono.
- `client/src/hooks/useReaderSettings.js` - replaced the generic default serif preset with a Merriweather preset and changed the fallback to `merriweather`, so old `serif` localStorage values safely resolve to the new default.
- `client/src/index.css` - application UI uses Inter; `.font-reading` and TipTap article editor use Merriweather; code continues to use JetBrains Mono.
- Build/browser verification not run in this remote edit; owner should verify locally.


## 2026-12-14 - Zen mode article width fix

- `client/src/components/TrackDocs.jsx` - adds `data-docs-main` to the flex article column that normally receives an inline `marginLeft` equal to the saved sidebar width.
- `client/src/index.css` - `[data-zen="on"] [data-docs-main]` overrides that inline offset with `margin-left: 0 !important`, sets full width/max-width, and gives the column the full flex basis. The inner `.markdown-body` comfortable/narrow reading-width preferences are intentionally preserved.
- Build/browser verification not run in the remote edit.


## 2026-12-14 - Article heading typography hierarchy

- `client/src/index.css` - adds a distinct heading system: H1/H2 use Source Serif 4, H3/H4 use Inter, with responsive sizing, weights, line heights and vertical rhythm. Body paragraphs retain the selected reading font. TipTap editor H1-H4 receive matching heading families.
- Build and browser verification not run in this remote edit.


## 2026-12-14 - Modern UI redesign: shared design system

### What changed

- `client/src/index.css` defines light and dark semantic tokens: canvas, surface, raised surface, muted surface, border, text, muted text, accent, focus, shadows and radii.
- Added reusable `.ec-*` primitives for page containers, cards, hoverable cards, eyebrow labels, section headings, muted text, dividers, inputs and primary/secondary/ghost buttons.
- Added consistent focus-visible rings, selection colour and reduced-motion support.
- `client/src/App.jsx` now applies `ec-app-shell`, which uses the semantic page background and foreground tokens.
- This is a foundation-only phase: existing page components and their behaviour are intentionally unchanged. The following phases will adopt these primitives screen by screen.

### Verification

- Remote source changes committed to the feature branch.
- Build and browser verification have not been run in this remote edit. Check light and dark themes in the Netlify deploy preview.

### Files changed

- `client/src/index.css`
- `client/src/App.jsx`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Responsive application navbar

- `client/src/components/Navbar.jsx`
  - Updated the header to a 56px layout with a compact EatCode wordmark and semantic design-system colours.
  - Replaced the old text links with active-route pills; the Topics destination is presented as Explore while retaining the same `/topics` route.
  - Refined search, settings, theme, login/signup and account controls for desktop.
  - Added an account dropdown heading, consistent menu rows and clearer logout hover treatment.
  - Rebuilt the mobile menu as a vertical navigation panel with larger touch targets and matching authentication actions.
  - Preserved Redux logout, navigation destinations, theme toggle, admin-only link and `eatcode:palette-open` event. Added Escape-to-close and `aria-expanded` state.
- `client/src/index.css`
  - Added responsive navbar styles using the shared `--ec-*` tokens for both themes.
  - Added active/hover/focus states, dropdown shadow, mobile panel styling and reduced-motion handling.
- Verification: source edits committed remotely; no local build or browser test has been run.

### Files changed

- `client/src/components/Navbar.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Home dashboard redesign

- `client/src/pages/Home.jsx`
  - Replaced the narrow centred text-only hero with a responsive two-column hero and CSS-rendered code-window illustration.
  - Added live library counts, an optional authenticated completion count, and a continue-learning panel with accessible progress semantics.
  - Replaced divider-only track rows with responsive learning-path cards, track initials and topic/problem counts.
  - Added skeleton loading cards and an empty state.
  - Preserved `fetchTracks`, `fetchAllTopics`, `fetchUserByid`, completion ID mapping, topic/track slug routing and the router state payload when opening a topic.
  - No API, database, authentication or progress-write behaviour was changed.
- `client/src/index.css`
  - Added Home-specific semantic-token styling for the hero, decorative code panel, stats, continue card, track grid, loading/empty states and footer.
  - Added responsive breakpoints for tablet and mobile, focus-visible styling and reduced-motion handling.
- Verification: remote edits committed to the existing redesign branch; build and browser testing have not been run.

### Files changed

- `client/src/pages/Home.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Explore and track discovery refresh

- `client/src/pages/Topics.jsx`
  - Applied a dedicated Explore page scope while retaining the existing backend-driven track list, search and route destinations.
- `client/src/pages/TrackTopics.jsx`
  - Applied a dedicated track page scope without changing data loading, filters, URL query synchronisation, pagination, progress/bookmark state, or article/problem navigation.
- `client/src/index.css`
  - Added semantic-token styling for Explore and track discovery surfaces, search/filter fields, track rows, problem rows, pagination, keyboard focus and mobile layouts.
- Verification: remote edits committed to the existing redesign branch; no local build or browser test has been run.

### Files changed

- `client/src/pages/Topics.jsx`
- `client/src/pages/TrackTopics.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Article reader and sidebar refresh

- `client/src/components/TrackDocs.jsx`
  - Added reader layout/sidebar/main surface hooks for the design system.
  - Retained responsive sidebar open/collapse/resize behaviour, topic grouping, keyboard shortcuts and article navigation.
- `client/src/components/ArticleView.jsx`
  - Added a dedicated article surface class while preserving article content, editor actions, progress marker, bookmark/completion actions, annotations and DrawingBoard.
- `client/src/index.css`
  - Added semantic-token styles for the reader sidebar, article surface and previous/next navigation, including responsive and reduced-motion rules.
- Verification: remote edits committed to the existing redesign branch; no local build or browser test has been run.

### Files changed

- `client/src/components/TrackDocs.jsx`
- `client/src/components/ArticleView.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Settings and responsive polish

- `client/src/pages/Settings.jsx`
  - Added dedicated settings page, section, choice and toggle styling hooks.
  - Preserved all existing settings state, localStorage persistence, reset actions and preview behaviour.
- `client/src/index.css`
  - Added semantic-token styling for settings sections, selected preference controls, switches, preview surface and responsive spacing.
  - Added narrow viewport guardrails and hover-device handling for redesigned shared surfaces.
- Verification: remote edits committed to the existing redesign branch; no local build or browser test has been run.

### Files changed

- `client/src/pages/Settings.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Article Reading Experience v2

### Changed files

- `client/src/components/ArticleView.jsx`
  - Replaced the heavy bordered/shadowed article card with a centered, responsive reading surface.
  - Separated the title, tags and description from the compact article action toolbar.
  - Kept admin edit, completion, bookmark and Zen controls wired to their existing handlers.
  - Made the table of contents compact and collapsed by default; note instructions now use a quieter hint style.
- `client/src/components/TrackDocs.jsx`
  - Changed the default topic sidebar width from 420px to 272px and constrained the resize range to 230–320px (or 32% of the viewport), retaining persisted user widths through clamping.
  - Preserved the fixed sidebar, mobile drawer, collapse/resize interactions, keyboard navigation and previous/next controls.
- `client/src/hooks/useReaderSettings.js`
  - Updated the sidebar reset default to 272px so Settings and the reader use the same baseline.
- `client/src/index.css`
  - Replaced the reader's card-heavy styling with a quiet documentation layout, centered 820px article measure, minimal sidebar rail and responsive mobile spacing.
  - Added long-form paragraph rhythm and safe code/media overflow while preserving existing font, width, spacing, text alignment and Zen-mode selectors.

### Behaviour preserved

- Reading progress, draggable progress marker and resume jump.
- Synced annotations, highlights, notes and DrawingBoard/SVG content.
- Inline admin editing, bookmarks, completion and auto-complete.
- TOC navigation, video/reference links, keyboard shortcuts, mobile sidebar and Zen mode.

### Verification

- Remote source changes committed to the feature branch.
- Build and browser testing have not been run in this remote edit. Verify light/dark themes, narrow screens, sidebar resize/collapse, Zen mode, progress tracking and article interactions in the deploy preview.

## 2026-12-15 07:34:46 +05:30 - SVG support code notes

### Overall summary
- SVGs are treated as untrusted active content: sanitized before insert/upload/save and rendered as <img src="data:image/svg+xml;base64,..."> (not inline SVG DOM).
- Storage/persistence decision: prefer SVG data URLs in article/annotation content (Neon) over Render local /uploads, because Render upload disk is ephemeral.
- Server accepts SVG uploads only after sanitization and serves uploaded SVG files with restrictive headers.

### Code summary
- Client sanitizer (client/src/utils/svgSanitize.js): DOMPurify SVG profile + forbidden tags/attrs + explicit URL/style checks; allows #... fragment refs and embedded raster data-image URLs only.
- Paste path (client/src/utils/clipboardHtml.js): inline <svg> -> sanitized data URL <img>; raster/SVG data-image URLs allowed only where llowDataImages is enabled.
- Editor path (client/src/components/TipTapEditor.jsx): .svg selected/pasted/dropped files are read+sanitized to data URLs (no canvas rasterization); SVG data URLs are not re-uploaded to ephemeral storage.
- Server sanitizer (server/utils/svgSanitize.js): same policy with isomorphic-dompurify + regex/URL defence; also exports payload scrubbers for embedded SVG data URLs.
- Upload route (server/routes/uploadRoutes.js): image/svg+xml allowlisted, 1MB SVG cap, sanitize before write, reject invalid SVG.
- API defence-in-depth (server/routes/topicRoutes.js, server/routes/annotationRoutes.js): sanitize embedded SVG data URLs in content/annotation payloads before DB write.
- Static serving (server/index.js): SVG responses get Content-Security-Policy: default-src 'none'... and X-Content-Type-Options: nosniff.

## 2026-12-15 07:44:53 +05:30 - Raw SVG rendering fix

### Overall summary
- Raw SVG markup in article content now renders visually as a sanitized image.

### Code summary
- client/src/components/MarkdownContent.jsx: markdownSvgToImages() pre-converts raw SVG blocks for ReactMarkdown; HTML renderer now treats SVG as a top-level block and renders sanitized SVG as an image.

## 2026-12-15 07:58:58 +05:30 - Escaped SVG render recovery

### Overall summary
- Render-side fix for saved articles containing escaped SVG text in HTML paragraphs.

### Code summary
- client/src/components/MarkdownContent.jsx: render <p> whose text is SVG markup as a sanitized SVG image.
- client/src/utils/contentFormat.js: include svg in HTML-start detection.

## 2026-12-15 08:10:29 +05:30 - Unsafe SVG rejection

### Overall summary
- Unsafe SVGs are rejected by backend save/upload paths instead of being silently stored.

### Code summary
- Added strict unsafe-SVG detection (xternal/unsafe URL reference, scripts/handlers/foreignObject/javascript URLs) in server/client sanitizers.
- Enforced rejection in upload route and topic/annotation write routes.

## 2026-12-15 08:20:24 +05:30 - Toast visibility + SVG diagnosis

### Overall summary
- Save errors (including unsafe SVG rejection) now surface as visible error toasts.

### Code summary
- Toast system now supports tones and renders prominent error/success styles.
- Admin/inline editor catch blocks use server-provided error messages.

## 2026-12-15 08:29:52 +05:30 - SVG paste fix

### Overall summary
- Prevent plain-text SVG pastes from becoming mangled/unsafe text that backend rejects.

### Code summary
- TipTap editor handles plain-text <svg> paste as sanitized image insertion.


## 2026-12-15 08:37:03 +05:30 - Mobile highlight/menu overlap fix

### Overall summary
- Reduced overlap between selection highlight toolbar and context menu on mobile.

### Code summary
- MarkdownContent: mobile popover spacing + menu-open suppression/position offset.


## 2026-12-15 08:42:37 +05:30 - Context menu offset

### Overall summary
- Pushed Edit article/Add note menu lower to reduce overlap.

### Code summary
- MarkdownContent: larger menu y-offset values.


## 2026-12-15 21:20:16 +05:30 - Local DB transfer PR

### Overall summary
- Local dev config and Postgres data transfer tooling added without committing secrets.

### Code summary
- .gitignore files ignore .env* except .env.example; added transfer script + npm command; env examples updated for local-first setup.



## 2026-12-16 - Dynamic EatCode branding

- Added a cohesive SVG brand mark: code brackets + an open book in charcoal and teal, with a full EatCode wordmark and a compact icon for the navbar/favicon. SVG keeps assets crisp and lightweight.
- Added a Brand & website identity section in Settings. The brand name, navbar logo URL/public path, favicon URL/public path, browser tab title and website description can be changed live and reset to defaults.
- Branding preferences persist in localStorage, sync across open tabs, update the navbar immediately, and update document.title, favicon, meta description and Open Graph site name. No backend/database storage or paid service is required; settings are browser/device-local.
- Set the new SVG icon as the default navbar logo and favicon. The full horizontal logo is also available at /eatcode-logo.svg.
- Verification: source changes committed to feat/dynamic-branding-settings. Build/browser verification has not been run remotely; test locally before merging.

### Files changed

- client/public/eatcode-logo.svg - new horizontal wordmark
- client/public/eatcode-icon.svg - new compact icon/favicon
- client/src/hooks/useBrandSettings.js - new local brand settings hook and document metadata updates
- client/src/components/Navbar.jsx - live logo/name rendering
- client/src/pages/Settings.jsx - Brand & website identity controls
- client/src/config/site.js - SVG defaults
- client/index.html - SVG favicon default
- SUMMARY.md, CODE_SUMMARY.md - change log

## 2026-12-23 21:02:15 +05:30 - Cold-start wake gate and 429 retry fix

- Added shared `client/src/utils/serverWake.js` health wake gate and `client/src/utils/http.js` axios retry interceptors, wired through `client/src/main.jsx`, `client/src/utils/authApi.js`, `client/src/hooks/useVisitBeacon.js`, and `client/src/components/ServerWakeBanner.jsx` (mounted in `client/src/App.jsx`).
- Verification: ESLint clean, Vite build passed, mocked harness confirmed shared wake pings and 429 retry. See SUMMARY.md entry for details.

## 2026-12-23 22:13:58 +05:30 - CORS-free image wake ping + sparse retries

- Added `GET /wake.gif` (DB-free 1x1 GIF) in `server/index.js`; updated `client/src/utils/serverWake.js` to use Image pings (`onload`/`onerror`, no CORS errors) with 5/10/15/20/30s retries, 90s budget, and root-route fetch fallback after 4 failures for old API/preview deployments.

## 2026-12-23 22:20:50 +05 - Article TOC active-section highlight

- `client/src/components/ArticleView.jsx`: scroll-spy active heading tracking (rAF scroll/resize + ResizeObserver, bottom-page last-heading fallback, reduced-motion clicks) and new "On this page" rail markup with aria-current.
- `client/src/index.css`: text-only TOC rail styling, accent marker/link active state, muted links, dark/light accent vars.

## 2026-12-26 - Home page redesign

- `client/src/pages/Home.jsx`: replaced the home page with the design-reference layout (hero + animated RAG panel, skills marquee, 01/02/03 cards, searchable path cards, method timeline, Two Sum hints, animated progress + continue card, CTA, FAQ, dark footer); wired tracks/topics/progress through existing APIs with design fallbacks.
- `client/src/pages/Home.css`: new `.ecr-*` scoped styles (warm light/dark tokens, blue accent, gradient display text, animations, responsive and reduced-motion handling).
- `client/src/App.jsx`: route-specific full-width home wrapper; shared footer suppressed on `/` because Home renders its own.
- `client/index.html`: added Inter weight 800.
- Local-only branch `feat/home-redesign`; servers on `localhost:5173` (client) and `localhost:5000` (API, local Postgres).

## 2026-12-26 - Pill navbar, wider home layout, scroll-triggered animations

- `client/src/components/Navbar.jsx`: floating pill navbar markup; text `EatCode` wordmark with custom logo fallback; search/theme pill controls; rounded auth actions; responsive label spans.
- `client/src/components/Navbar.css`: scoped pill nav styling with light/dark tokens, sticky offset, backdrop blur, nav/button/dropdown states, tablet/mobile sizing.
- `client/src/pages/Home.css`: max-width 1360px home and footer shells, fluid padding, scroll-reveal hidden/animation keyframes, reveal direction helpers, reduced-motion overrides, home app-shell background.
- `client/src/pages/Home.jsx`: reveal observers with MutationObserver for async/filtered path cards, stagger delay helper and `data-reveal` markup, progress bar animation gated on section visibility.
- `SUMMARY.md`, `CODE_SUMMARY.md`: change log.

## 2026-12-26 - Scroll-scrubbed home reveals + fallback

- `client/src/pages/Home.css`: added `.ecr.ecr-view [data-reveal]` view-timeline animation (`animation-timeline: view()`, `animation-range: entry var(--ecr-entry-start, 0%) entry var(--ecr-entry-end, 30%)`, `backwards` fill so base/hover styles apply after entry); scoped IO hidden/reveal rules to `:not(.ecr-view)`.
- `client/src/pages/Home.jsx`: added `supportsViewTimeline()`; `ecr-view` class on home root when supported; reveal observer effect is now fallback-only (`!useViewTimeline`), guards duplicate scheduling, and includes a passive scroll/resize visibility safety net; progress-in-view effect uses IO plus scroll/resize checks; `revealDelay()` returns `--ecr-delay`, `--ecr-entry-start`, `--ecr-entry-end`.
- Verification: isolated headless Chromium check confirmed scrubbed forward/reverse reveals; ESLint clean; `npm run build` passed.

## 2026-12-26 - JS scroll driver + home theme/footer colors

- `client/src/pages/Home.jsx`: removed `supportsViewTimeline()`/`viewTimeline`/`useViewTimeline` and the IntersectionObserver reveal effect; added `useLayoutEffect` scroll driver that reads document top via `offsetTop` chain, computes progress from viewport position (`baseStart = 0.96 * vh`, `baseEnd = 0.6 * vh`, delay offset `0.22px/ms`, minimum 96px travel near page bottom), eases with smoothstep, and writes `--ecr-p` to `[data-reveal]`; passive scroll/resize + rAF + MutationObserver + `document.fonts.ready` trigger updates; root class now `ecr-motion ecr-scroll`; `revealDelay()` returns only `--ecr-delay`. Progress-bar visibility effect unchanged.
- `client/src/pages/Home.css`: added `--ecr-footer-bg/ink/mute/line` defaults and dark overrides; dark `.ecr` palette now maps to app `--ec-bg`/`--ec-surface`/`--ec-text`/`--ec-border`/`--ec-accent` tokens; `html.dark .ec-app-shell:has(.ecr)` uses `var(--ec-bg)`; replaced view-timeline/IO reveal block with `.ecr.ecr-scroll [data-reveal] { --ecr-p: 0; opacity: var(--ecr-p); translate: calc(...); scale: calc(...); }`; footer switched from hard-coded dark colors to theme variables; reduced-motion blocks now force opacity 1 and `translate`/`scale`/`transform` none.
- Verification: isolated headless Chromium scroll-driver test showed partial/staggered progress, non-clipped behavior inside `overflow: hidden`, reverse scrolling, and full progress at page bottom; ESLint clean; `npm run build` passed.
## 2026-12-27 - Explore, guide reader and profile redesign

- `client/src/pages/Topics.jsx`, `client/src/pages/Explore.css`: PDF-style Explore header (kicker, gradient "Explore tracks", stats card for learning paths/resources/in progress, search form with Search button), Browse-the-library toolbar with sort and filter pills, catalogue rows with track mark/kind chip/metrics/difficulty/progress/View track CTA, matching skeleton/empty states; existing list layout and data logic preserved.
- `client/src/components/TrackDocs.jsx`, `client/src/components/TrackDocs.css`: collapsible/resizable sidebar card (TRACK label, title/meta, gradient progress, search, numbered accordion groups, outlined active lesson) and prev/next pager cards; sidebar state, shortcuts, resize and mobile drawer unchanged.
- `client/src/components/ArticleView.jsx`, `client/src/components/ArticleView.css`: gradient-accent editorial title, Save/Mark complete buttons + zen/edit icons, read-time/lesson/tag chips, "In one line" summary callout, keys-from-description, blue key-term blockquotes, TOC rail card with reading time/lesson; lesson props added from TrackDocs.
- `client/src/components/DashBoard.jsx`, `client/src/pages/Profile.css`, `client/src/pages/Profile.jsx`: gradient avatar, tinted momentum panel, blue-outlined Up next card with solid full-width Solve now button, neutral/accent streak pill, semantic difficulty text/mastery fills/pill tags, 6-month (182-day) activity calendar with right-side total and bottom summary.
- Verification: `npx vite build` passed; ESLint on touched files shows only pre-existing repo-wide issues (unused React imports, prop-types, hook warnings). Local-only branch `feat/explore-reader-profile-redesign`; no push/deploy.

## 2026-12-27 - Explore card grid with pagination

- `client/src/pages/Topics.jsx`: added track category mapping, 4-per-page pagination state/slicing, PDF-style track cards (mark, category pill, title, desc, metrics, difficulty pills, progress bar, CTA), pagination footer, card skeletons; search/filter/sort reset page.
- `client/src/pages/Explore.css`: replaced list-row styles with responsive 3/2/1-column card grid, progress row, pagination, skeleton cards and dark-mode bright-blue active states.
- Verification: `npx vite build` passed.

## 2026-12-27 - Colour tokens in HTML + auth redirect fix

- `client/src/utils/remarkColorText.js`: added exported `splitColorTokens`; remark plugin reuses it.
- `client/src/components/MarkdownContent.jsx`: HTML article renderer converts `++colour:text++` and `==colour:text==` in text nodes to `ink-*`/`hl-*` elements, skipping `pre`/`code`.
- `client/src/store/userSlice.jsx`: detects expired JWT on startup and clears stored auth keys.
- `client/src/components/ArticleView.jsx`, `TrackDocs.jsx`, `CodeEditor.jsx`: stale 401/missing-user paths dispatch `logOut()` and navigate to `/login` with `state.from`; toast feedback for expired sessions and failed updates.
- `client/src/pages/Login.jsx`: honors safe `state.from` redirect after login.
- Verification: `npx vite build` passed.

## 2026-12-27 - About/Contact redesign + reader hierarchy rail

- `client/src/pages/InfoPages.css`: new shared scoped stylesheet for About and Contact pages.
- `client/src/pages/About.jsx`: reference layout (hero, how-it-works cards, stats) with live counts from `fetchTracks`/`fetchTopicSummaries`.
- `client/src/pages/Contact.jsx`: reference layout (hero, contact cards, reply note, message form, success state) with mailto submit + inline validation.
- `client/src/App.jsx`: `/about` and `/contact` wrapped in `ec-info-route` instead of padded container.
- `client/src/components/TrackDocs.jsx`: sticky `ec-rd-rail` containing the `ec-rd-hierarchy` breadcrumb above the sidebar; inline breadcrumb fallback for collapsed sidebar and <1024px.
- `client/src/components/TrackDocs.css`: rail sticky/top/height, sidebar flex sizing inside rail, hierarchy styles.
- Verification: `npx vite build` passed.

## 2026-12-27 - Hierarchy single-line truncation within sidebar width

- `client/src/components/TrackDocs.jsx`: `title` tooltips for topic + guide breadcrumb segments.
- `client/src/components/TrackDocs.css`: desktop `ec-rd-rail > .ec-rd-hierarchy` is single-line (`nowrap`, `overflow: hidden`, ellipsis) with per-segment max widths; inline mobile/collapsed hierarchy unchanged.
- Verification: `npx vite build` passed.
