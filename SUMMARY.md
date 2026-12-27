- Opened **PR #15** against master: https://github.com/Avneet-singh-rainu/DSA-platform/pull/15
- Diff: 34 files, +38/−391 (31 build files removed, plus .gitignore and the two docs files). GitHub reports **MERGEABLE / CLEAN**.
- Netlify deploy-preview **passed** building from source with client/build untracked, which confirms the deploy path does not rely on the committed bundle. The Header rules / Redirect rules checks are Netlify housekeeping and cleared on the final status refresh.

- Opened **PR #16** against master: https://github.com/Avneet-singh-rainu/DSA-platform/pull/16
- Diff: 3 files, **+168/−18**; GitHub reports **MERGEABLE / CLEAN**.
- client/build was rebuilt locally after the branch switch so the local preview serves the fixed bundle (index-CfEUyOUC.js); it is not part of the PR.
- Existing annotations do not need migrating: the same stored ranges now render as per-segment formatting instead of relocating copy. The **Tx** palette button clears any that were saved against older text.ummary Log

> Rule: every response ends with a summary of what was done and which files
> changed, and that summary is appended here.
>
> Code-specific summaries live in `CODE_SUMMARY.md`.

## 2026-12-05 — Overall summary (full session)

- **Reading UX redesign:** simplified article header (thin progress bar, icon-only bookmark star, no heavy pills); reading mark auto-advances to furthest line read, is draggable to correct without scrolling to top, with a floating Resume pill only when off-screen; expanded highlight/pen/markdown colour palettes.
- **Notes rework:** highlight-attached notes and the separate notes panel were replaced by standalone notes — right-click/long-press a paragraph → "Add Note" — anchored to that block and rendered inline as full Markdown. Notes are local-first (localStorage) and sync to Postgres per user via the existing `notes` annotation API; legacy panel notes are migrated onto the block instead of dropped. Note text is excluded from text-offset math, so highlights/progress never shift.
- **iOS-style note UI:** SF/system font, frosted-glass 20px-radius cards, yellow Notes-style icon chip, blue capsule Save, system-red Delete, native-feeling frosted context menu.
- **Content format decision:** moved articles from raw Markdown to a TipTap visual editor (toolbar, colours, tables, paste/drag images) saving HTML in the same `content` field; untouched Markdown still renders, opening one converts it one-way; problems stay Markdown. BlockNote/Notion-style was considered and deferred (TipTap chosen; hybrid BlockNote-on-HTML proposed later, user dismissed the choice).
- **Upload API:** `POST /api/upload` (admin only, 5MB, JPEG/PNG/WebP/GIF/AVIF, SVG excluded) storing into `server/uploads` served at `/uploads`; editor compresses to JPEG ≤1600px before upload with data-URL fallback. Everything remains 100% free (MIT libraries: TipTap core, multer, unified/remark; local disk + Neon free tier; no paid services).
- **SOLID migration:** script `server/scripts/migrate-solid-to-html.mjs` created and run — 5 SOLID articles converted Markdown → HTML in the DB, JSON backup saved to temp first, idempotent with `--dry-run`.
- **Code readability overhaul:** dark editor-style blocks on all surfaces, no mid-token wrapping (horizontal scroll), syntax highlighting (rehype-highlight/lowlight) on Markdown, HTML-converter, and notes paths, language label + Copy button, bigger 15px JetBrains Mono with ligatures.
- **PRs:** #9 (per-article notes v1, bookmarks, palettes) merged; #10 (standalone notes + iOS UI) merged; #11 (TipTap editor + upload API) open and mergeable on `feat/tiptap-editor-upload-api`. Code-readability changes are built but uncommitted on that branch pending user's local test.
- **Standing rules:** assistant does not test the app in-browser (user tests locally first, then commit); everything used must be free; every response ends with a summary + files changed, logged in this file.

### Files changed (full session)

- `client/src/components/MarkdownContent.jsx` — highlights, standalone inline notes, HTML converter, CodeBlock + highlighting, fonts
- `client/src/components/ArticleView.jsx` — simplified header, auto-tracking draggable reading mark, progress bar, note hint
- `client/src/components/TipTapEditor.jsx` — new visual editor (toolbar, palettes, image paste/drop/upload)
- `client/src/components/ArticleNotes.jsx` — deleted (panel replaced by inline notes)
- `client/src/pages/Admin.jsx` — TipTap editor for articles, image manager retained for problems
- `client/src/utils/textPosition.js` — text walkers ignore note UI
- `client/src/utils/contentFormat.js`, `client/src/utils/markdownToHtml.js` — new: HTML detection + Markdown→HTML conversion
- `client/src/utils/annotations.js` — notes annotation prefix restored
- `client/src/index.css` — `.font-code`/`.font-ios`, hl-noted layer, TipTap editor styles, code-block overrides
- `client/index.html` — JetBrains Mono font link
- `client/package.json`, `client/package-lock.json` — TipTap, unified/remark pipeline, rehype-highlight, lowlight
- `server/index.js` — upload route mount + `/uploads` static serving
- `server/routes/uploadRoutes.js` — new upload API
- `server/scripts/migrate-solid-to-html.mjs` — new SOLID migration script (run; DB updated)
- `server/package.json`, `server/package-lock.json` — multer
- `server/.gitignore` — restored original ignores + uploads rules; `server/uploads/.gitkeep` added
- `client/build/**` — rebuilt production assets (tracked)
- `SUMMARY.md` — this log
- Database: 5 SOLID articles migrated to HTML (backup in OS temp)

## 2026-12-05 — Code summary separated + sidebar hierarchy

- Code summaries moved to `CODE_SUMMARY.md`; `SUMMARY.md` now holds the overall log only (pointer added in the intro).
- Sidebar hierarchy fixed: main section headers are now 13px bold uppercase with wider tracking and stronger colour; sub-menu guide items are indented 16px behind a vertical guide line at 15px — a clear indentation and font-size difference between main groups and their items (applies to desktop sidebar and mobile drawer). Verified by production build only; uncommitted pending local test.

### Files changed

- `CODE_SUMMARY.md` — created with the code readability entries, plus sidebar entry
- `SUMMARY.md` — code sections removed, pointer added, this entry appended
- `client/src/components/TrackDocs.jsx` — sidebar group/item classes (see CODE_SUMMARY.md)
- `client/build/**` — rebuilt production assets

## 2026-12-05 — Sidebar: active group stays open, main header +2px

- The group containing the active article is always expanded in the sidebar: an effect adds it to `openGroups` whenever the selection changes, and the render pins it expanded even if manually toggled. Other groups still collapse/expand freely.
- Sidebar main (section) headings increased from 13px to 15px (+2px), still bold uppercase — distinct from the 15px regular indented guide items by weight/case/indent.
- Verified by production build only; uncommitted pending local test.

### Files changed

- `client/src/components/TrackDocs.jsx` — active-group open effect + expanded pin, main header text 13px → 15px
- `client/build/**` — rebuilt production assets
- `SUMMARY.md` — this entry appended

## 2026-12-05 — Sidebar font size decreased a bit

- Sidebar section headers 15px → 14px and guide items 15px → 14px (hierarchy kept via weight/case/indent). Verified by production build only; uncommitted pending local test.

### Files changed

- `client/src/components/TrackDocs.jsx` — sidebar header/item text 15px → 14px
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-05 — Article body text increased

- Main article body text increased by 2px: 17px → 19px on mobile, 18px → 20px on ≥sm screens. Verified by production build only; uncommitted pending local test.

### Files changed

- `client/src/components/ArticleView.jsx` — body text classes text-[17px] sm:text-lg → text-[19px] sm:text-[20px]
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-05 — Sidebar redesign

- Modern docs-style sidebar: header with compact title + count pill and circular icon buttons; pill search with magnifier icon; section headers as small bold uppercase labels with rotating chevron and muted count badge; guide items indented behind a guide line with numbered chips, pill rows, an emerald indicator bar + soft background on the active guide; bookmark stars reveal on hover (desktop) / stay faintly visible (touch); desktop panel gets rounded-2xl corners and the Topics toggle buttons become pills.
- Behaviour unchanged (toggle/search/bookmarks/resize/collapse, active group pinned open). Verified by production build only; uncommitted pending local test.

### Files changed

- `client/src/components/TrackDocs.jsx` — sidebar header/search/nav/group/item/aside classes and markup
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-05 — Sidebar surrounding spacing removed/tightened

- Removed excess padding/margin around the sidebar: article gap lg:gap-5 → lg:gap-3, header px-4/pt-4/pb-3 → px-3/pt-3/pb-2.5, nav px-3/py-3 → px-2/py-2. Hierarchy indentation inside the sidebar unchanged. Verified by production build only; uncommitted pending local test.

### Files changed

- `client/src/components/TrackDocs.jsx` — root gap, sidebar header/nav padding classes
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-05 — Sidebar default width full + persisted

- Sidebar now opens at full width by default (420px, still capped at 40% of the viewport) instead of 260px, and a dragged width is remembered in localStorage (`eatcode-docs-sidebar-width`) across reloads. Verified by production build only; uncommitted pending local test.

### Files changed

- `client/src/components/TrackDocs.jsx` — sidebarWidth init (stored ?? 420, clamped) + persistence effect
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-05 — LinkedIn cover photo captured

- Captured a real screenshot of the app (SOLID track → Dependency Inversion article, redesigned sidebar + article header) via the in-app browser and saved it as `eatcode-linkedin-cover.jpg` in the repo root for use as the LinkedIn Featured section thumbnail. No code changes.

### Files changed

- `eatcode-linkedin-cover.jpg` — new cover/thumbnail image (untracked asset, not committed)
- `SUMMARY.md` — this entry appended

## 2026-12-05 — LinkedIn cover switched to AI section

- Replaced the cover photo with a real screenshot of the Agentic AI track (LangChain Basics article, full phase curriculum 1–5B visible in the sidebar) — better targeted at AI recruiters. Saved over `eatcode-linkedin-cover.jpg`. No code changes.

### Files changed

- `eatcode-linkedin-cover.jpg` — updated cover image (Agentic AI section; untracked asset, not committed)
- `SUMMARY.md` — this entry appended

## 2026-12-05 — LinkedIn cover switched to RAG guide

- Replaced the cover photo with a real screenshot of the "Core RAG pipeline" guide (Phase 5A, RAG Architecture & Patterns) — sidebar shows the RAG guide list and the article tags (LangChain · RAG · Pipeline · LCEL · Citations). Saved over `eatcode-linkedin-cover.jpg`. No code changes.

### Files changed

- `eatcode-linkedin-cover.jpg` — updated cover image (RAG guide; untracked asset, not committed)
- `SUMMARY.md` — this entry appended

## 2026-12-05 — Pushed readability + sidebar polish to PR #11

- Committed and pushed everything since PR #11 was opened: code readability overhaul (dark blocks, highlighting on all paths, JetBrains Mono 15px, copy button), sidebar redesign + hierarchy/spacing/width fixes (active group pinned open, 14px fonts, tightened spacing, full default width persisted), article body +2px, and the SUMMARY/CODE_SUMMARY logs. LinkedIn cover JPG intentionally left untracked/uncommitted.

### Files changed

- `client/src/components/MarkdownContent.jsx`, `client/src/components/ArticleView.jsx`, `client/src/components/TrackDocs.jsx` — see CODE_SUMMARY.md entries
- `client/src/index.css`, `client/index.html`, `client/package.json`, `client/package-lock.json` — fonts/highlighter deps
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — logs (including this entry)

## 2026-12-05 — PR #11 merged; readability/sidebar work opened as new PR

- PR #11 (TipTap editor + upload API) was merged into master as `7f7dd53` before the readability/sidebar commit landed on the old branch, so that commit was cherry-picked onto a fresh branch (`feat/code-readability-sidebar`, clean apply) and opened as a new PR. LinkedIn cover JPG remains untracked by design.

### Files changed

- `SUMMARY.md`, `CODE_SUMMARY.md` — this entry appended (docs commit on the new branch)

## 2026-12-06 — Greeting only

- User greeted; no work requested or done. Status unchanged: PR #12 open/mergeable, LinkedIn RAG cover saved locally.

### Files changed

- `SUMMARY.md` — this entry appended

## 2026-12-07 — Interview questions collapsed accordion in Agentic AI

- Every one of the 61 Agentic AI articles now has an expandable **Interview Questions** section. The existing 58 `## Practice questions` sections are rendered as a native collapsible panel without changing their text (so highlights/notes keep their offsets); the three cheat sheets that lacked a section got tailored questions added by an idempotent, backed-up migration. The reader accepts `## Interview Questions` and `## Practice questions` as authoring syntax in both Markdown and HTML/TipTap article formats, and the admin editor gained a Q&A insert button.

### Files changed

- `client/src/utils/remarkInterviewAccordion.js` — new shared Markdown accordion transform
- `client/src/components/MarkdownContent.jsx` — Markdown + HTML accordion rendering with note anchors
- `client/src/components/TipTapEditor.jsx` — Q&A section insert button
- `client/src/index.css` — accordion styling (label, chevron, dark mode)
- `server/scripts/add-agentic-interview-questions.mjs` — backed-up DB migration for the three missing sections
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-07 — Accordion audit confirmation

- Background audit confirmed the Agentic AI articles live in the remote Postgres database, all 61 were covered, and the rebuilt bundle contains the accordion code/styles. Confirmed `markdownToHtml.js` does **not** run the accordion transform, so TipTap keeps the plain H2 heading and does not strip unknown `<details>` nodes on save.

### Files changed

- `SUMMARY.md`, `CODE_SUMMARY.md` — verification entry appended

## 2026-12-08 — Notes minimal UI + article formatting toolbar

- Made reader notes more minimal: smaller rounded-14 cards, tighter padding, smaller fonts and buttons.
- Removed bold/italic/text-size picker from note editing (it was notes-only).
- Added floating formatting toolbar over the **main article content**: appears on text selection in `.markdown-body` with Bold (B), Italic (I), and predefined text-size picker (14/16/18/20px). Text size changes article body font size; B/I wrap selected text in `<strong>`/`<em>`.
- Removed scrollbars from `.markdown-body` and accordion sections; fixed empty space at end of accordions (`margin-bottom: 0` on last child).

### Files changed

- `client/src/components/MarkdownContent.jsx` — removed note edit formatting toolbar, made notes minimal JSX, added `articleFontSize` + `formatPopover` state, `formatArticleSelection` / `showFormatToolbar` functions, format toolbar rendering, inline fontSize on markdown body
- `client/src/index.css` — removed scrollbars from markdown-body/accordion, accordion last-child margin fix, minimal note-card CSS overrides
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Better icons for interview/practice accordion sections

- Replaced the plain chevron (⌄) with emoji icons: ❓ for Interview Questions and 📝 for Practice Questions. Each section type gets its own visible icon + label in the summary header.
- The accordion now detects section type from the heading text (`## Interview Questions` vs `## Practice questions`) and renders the matching icon/label.
- HTML/TipTap path also uses the same icons via `sectionTypeFor` detection.
- Updated `remarkInterviewAccordion.js` to pass `data-section-type` through the mdast tree.

### Files changed

- `client/src/utils/remarkInterviewAccordion.js` — section type detection, `data-section-type` on details/summary nodes
- `client/src/components/MarkdownContent.jsx` — SECTION_ICONS, sectionTypeFor, InterviewSummary with icon/label, HTML path icon rendering
- `client/src/index.css` - icon/label styling, removed chevron pseudo-element
- `client/build/**` - rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` - entries appended

## 2026-12-08 — Removed the duplicate title/metadata block in the article body

- The article body no longer repeats the page header. The leading `# Title` H1 and the Agentic AI phase line (`Phase X · Part Y of Z · Previous … · Next …`) are now hidden inside the reader; the page-level title, tags and description are the only header.
- The duplicate text is hidden, not deleted, so saved highlight character offsets and `line:column` note anchors do not move.
- Works for Markdown articles (first H1 / leading phase paragraph) and HTML/TipTap articles (first block-level H1, and a phase paragraph in second position).

### Files changed

- `client/src/components/MarkdownContent.jsx` — `PHASE_META_RE`, `leadingText`, `isLeadingDuplicate`, `hideLeading` support in `blockWithNotes` (h1 + p), hidden-block support in `buildHtmlTree`
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Removed question accordions, unified article palette

- Removed the Interview/Practice Questions collapsible accordion completely. Those sections now render as normal headings and body text in both Markdown and HTML articles; no `<details>` wrapper is produced.
- Merged the two overlapping floating popovers into a single reader toolbar. Selecting text now shows one pill that contains the highlight colour swatches, the erase-highlight button, Bold, Italic, and the predefined article text sizes (14/16/18/20). No second palette can overlap it.
- Article text size is applied from the same toolbar with small preset buttons instead of a dropdown, so the format is predefined only.
- The admin editor's Q&A button still inserts an "Interview Questions" heading with starter Q&A content, but it no longer claims to collapse for readers.

### Files changed

- `client/src/components/MarkdownContent.jsx` — removed accordion imports/components/renderers and the H2→details transform, removed `formatPopover`/`showFormatToolbar`, merged colour + formatting controls into one `popover` toolbar, added `ARTICLE_FONT_SIZES`, kept `formatArticleSelection` for Bold/Italic
- `client/src/components/TipTapEditor.jsx` — Q&A button tooltip no longer mentions collapsing
- `client/src/utils/remarkInterviewAccordion.js` — deleted
- `client/src/index.css` — removed accordion/summary styles
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Text size now affects only the selected text

- The size control no longer rescales the whole article. Choosing a size wraps just the current selection in an inline `<span>`; the rest of the paragraph keeps its normal size.
- Replaced the fixed pixel list with four predefined relative presets, shown as A− / A / A+ / A++ (0.85em, 1em, 1.15em, 1.3em). Relative units mean "bigger" works even though the article's own base size differs per breakpoint.
- Removed the inline `fontSize` style that was overriding the article body, so the reader uses its designed 19/20px baseline again.
- Bold/Italic wrapping now uses `Range.extractContents()` so nested formatting (links, code, existing bold/italic) survives.

### Files changed

- `client/src/components/MarkdownContent.jsx` — `ARTICLE_FONT_SCALES`, `applyArticleFontScale`, removed the article-wide fontSize style, updated the toolbar buttons, safer `formatArticleSelection`
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Backend restarted (tracks page empty state)

- The "No tracks yet — check back soon." message was not a UI bug: the API on port 5000 had stopped, so `/api/topics/tracks` failed and the Try/Finally in `Topics.jsx` left the list empty.
- Restarted the Express server as a detached Node process (`node index.js` from `server/`, hidden window, logs in the temp dir) so it is not tied to the 5-minute shell timeout.
- Verified `/api/topics/tracks` returns 6 tracks (DSA, Agentic AI, Azure, OAuth2, DevOps, SOLID) and reloading the Topics page lists them.
- Note: the detached server does not run through nodemon, so server-side file edits need a manual restart until `npm run dev` is started again.

### Files changed

- No source files changed; runtime process restarted.
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Selected-text formatting is now persistent

- Added a new `format` annotation kind so selected-text Bold, Italic and the A−/A/A+/A++ sizes survive refreshes and article changes. Guests keep it in localStorage; signed-in readers sync it to Postgres like highlights and notes.
- Formatting is stored as character ranges `{ start, end, prop, value? }`, exactly like highlights. Wrapping text in elements never changes its length, so highlight ranges, note anchors and reading progress stay aligned.
- On load the reader unwraps any previous format wrappers and reapplies the stored list, so sizes never compound and wrappers never accumulate.
- Bold/Italic/size now toggle off when the selected range is already fully covered by the same format; overlapping ranges of the same property are replaced instead of stacked.

### Files changed

- `server/routes/annotationRoutes.js` — `format` added to the allowed annotation kinds
- `client/src/utils/annotations.js` — `eatcode-formats:` localStorage prefix
- `client/src/components/MarkdownContent.jsx` — `normalizeFormats`, `applyFormatsToDom`, synced `format` annotation, persisted apply/toggle handlers, active-size detection from stored ranges
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Backend restarted for the new annotation kind

- Stopped the detached server on port 5000 and started it again so `annotationRoutes.js` picks up the `format` kind. Logs confirm `Connected to Postgres (Neon)` and `Server running on port 5000`.
- `GET /api/topics/tracks` still returns 6 tracks.

### Files changed

- No source changes; process restarted only.

## 2026-12-08 — Authored highlights removed from topic content

- The `==text==` / `==colour:text==` highlights that were written into the articles themselves are gone from topic copy. These were content highlights rendered by `remarkColorText`, not the reader's own saved highlights.
- Removed from the database `Topic.content` column for 94 articles (~1,291 highlight ranges). The words remain, Markdown bold/italic inside them remains, only the coloured highlight wrapper was stripped: `**==green:No GPU needed==**` -> `**No GPU needed**`.
- Reader highlights/notes/formats are untouched: they live in the `Annotation` table and still render normally.
- Code is untouched. `==` inside fenced blocks and inline `code` (equality checks, `langchain-core==1.0.5`, `if (env == "prod")`) is preserved, so 52 articles still legitimately contain `==` in code.
- The authoring syntax still works, so new `==...==` highlights can still be added deliberately.

### Files changed

- `server/scripts/strip-authored-highlights.mjs` — new migration (dry-run by default, `--apply` to write, JSON backup of every changed row)
- `server/.gitignore` — ignores `scripts/backups/` so DB snapshots are not committed
- Database: `Topic.content` updated for 94 rows
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Pull request opened for the reader/formatting work

- Committed the outstanding reader changes as `5745bc2` and pushed `feat/code-readability-sidebar`.
- PR #12 had already been merged on 2026-12-05, so the new commits had no open PR. Opened **PR #13** against `master`:
  `https://github.com/Avneet-singh-rainu/DSA-platform/pull/13`
- First check showed the PR as conflicting: `master` had merged the same branch earlier, and the rebuild produced different hashed build assets plus duplicate doc history. Merged `origin/master` into the branch (`5aa031e`) instead of force-pushing:
  - Took the branch copy of `SUMMARY.md`, `CODE_SUMMARY.md` (they were strict supersets of `master`), `MarkdownContent.jsx` and `index.css` (master's source was identical to the branch's older commit).
  - Deleted and rebuilt `client/build` from the merged source so the tracked bundle matches: `index-DMoOeehC.js`, `index-B2OQc2b1.css`.
- Pushed the merge; GitHub now reports PR #13 as `MERGEABLE` / `CLEAN` with 4 commits.
- Intentional untracked files left alone: `eatcode-linkedin-cover.jpg`, `nocturne/`, `server/scripts/add-agentic-interview-questions.mjs`.

### Files changed

- `client/src/components/MarkdownContent.jsx`, `client/src/components/TipTapEditor.jsx`, `client/src/index.css`, `client/src/utils/annotations.js`
- `server/routes/annotationRoutes.js`, `server/.gitignore`, `server/scripts/strip-authored-highlights.mjs`
- `client/build/**` — rebuilt after the merge
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Article done tick, delayed Resume chip, app text size settings (PR #14)

- **Mark as done in articles:** every article header now has a tick beside the bookmark star. It calls the existing completion API (`PUT /user/:id/complete/:topicId`), so it syncs across devices, shows the solved state in track lists and feeds the dashboard. Guests are sent to `/login`.
- **Resume waits 20 seconds:** the floating `Resume · N%` chip only appears once the reading mark is available and 20 s have passed since the article opened. It resets per article, still hides when the mark is in view, and avoids flashing on every fresh open.
- **Settings page (`/settings`):** added to the app with a gear icon in the navbar, a Profile-menu entry and a mobile nav link. It manages theme (light/dark) and an application-level text size with four predefined presets: Compact 14 px, Default 16 px, Large 18 px, Extra large 20 px. Saved in `localStorage`; a small early script in `index.html` applies it before first paint so there is no size flash.
- **Scaling:** the preset sets the root font size, so rem-based UI scales together. Article copy moved from `19/20px` to `1.1875/1.25rem`, and markdown heading/code sizes moved from 15/17 px to 0.9375/1.0625 rem — identical at the default 16 px root, proportional at other presets.
- Work is on a new branch `feat/reading-done-font-size`; PR #13 was merged while this was in progress, so `origin/master` was merged in and `client/build` rebuilt from the combined source. Opened **PR #14**:
  `https://github.com/Avneet-singh-rainu/DSA-platform/pull/14`

### Files changed

- `client/src/components/ArticleView.jsx` — done tick + completion sync, 20 s Resume delay, rem body size
- `client/src/pages/Settings.jsx` — new settings page
- `client/src/hooks/useAppFontSize.js` — presets, persistence, early application, cross-tab sync
- `client/src/hooks/useTheme.js` — exposes `setTheme` for the settings page
- `client/src/App.jsx`, `client/src/components/Navbar.jsx`, `client/index.html` — route, settings links, early font-size script
- `client/src/components/MarkdownContent.jsx` — rem heading/code sizes
- `client/build/**` — rebuilt production assets
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Stop tracking the client build output (PR #15)

- `client/build/**` is no longer committed, so source changes no longer drag ~18 hashed asset files into every PR.
- Deployment is unaffected: `netlify.toml` builds `client/` with `npm run build` and publishes `build/`; the Render blueprint (`render.yaml`) only deploys the API.
- Added `/build` to `client/.gitignore` and ran `git rm -r --cached client/build`, untracking the 31 committed files. The folder remains on disk, so local previews still work.
- Opened as its own PR because PR #14 was squash-merged before the change landed; this keeps the removal reviewable on its own.

### Files changed

- `client/.gitignore` — `/build` with a short explanation
- `client/build/**` — untracked (still present locally)
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

## 2026-12-08 — Fix scrambled text when formatting a multi-block selection

- **Symptom:** selecting text across paragraphs (or tapping Bold / Italic / A+ on such a selection) injected stray fragments into the article — e.g. `IVF-Flat`, `ed a rebuild.`, `Tun`, `6. Real-wo` — and only part of the selection changed size. The junk came back on every reload because the saved format annotation was replayed each time, which made it look like a browser-cache problem.
- **Cause:** formats were applied with `range.extractContents()` + `range.insertNode()`. A range that starts inside one block and ends inside another makes `extractContents` split those blocks and move the middle ones; re-inserting that fragment inside a single inline wrapper relocates copy to the start of the range. Hence the fragments and the partially resized text. The stored offsets themselves were fine.
- **Fix:** `applyFormatsToDom` no longer moves DOM. Each annotation is resolved to per-text-node slices and wrapped in place with `splitText`, so document order and character offsets are untouched. Bold, italic and size now cover every character of the selection exactly once, including across paragraphs, list items and inline code.
- **Related fixes:** overlapping entries of the same property are trimmed (later wins) so sizes never nest and compound (`1.15em` inside `1.15em`); ranges are clamped to the current article length so stale offsets cannot target text that no longer exists; the wrappers are re-applied if React rebuilds the article DOM while the annotation list is unchanged.
- **Recovery path:** added a **Tx** button to the selection palette that removes every bold/italic/size annotation overlapping the selection, so any formatting saved against older article text can be cleared.
- Verified with a standalone simulation of the wrapping algorithm: every `(start, end)` pair on a three-block fixture keeps the text byte-identical and the wrapped run equals the requested slice. `npm run build` passes.

### Files changed

- `client/src/components/MarkdownContent.jsx` — segment-based format wrapping, overlap trimming, range clamping, DOM-rebuild recovery, clear-formatting action
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

### Follow-up — PR opened

- Opened **PR #15** against `master`: https://github.com/Avneet-singh-rainu/DSA-platform/pull/15
- Diff: 34 files, +38/−391 (31 build files removed, plus `.gitignore` and the two docs files). GitHub reports **MERGEABLE / CLEAN**.
- Netlify `deploy-preview` **passed** building from source with `client/build` untracked, which confirms the deploy path does not rely on the committed bundle. The `Header rules` / `Redirect rules` checks are Netlify housekeeping and cleared on the final status refresh.

- Opened **PR #16** against `master`: https://github.com/Avneet-singh-rainu/DSA-platform/pull/16
- Diff: 3 files, **+168/−18**; GitHub reports **MERGEABLE / CLEAN**.
- `client/build` was rebuilt locally after the branch switch so the local preview serves the fixed bundle (`index-CfEUyOUC.js`); it is not part of the PR.
- Existing annotations do not need migrating: the same stored ranges now render as per-segment formatting instead of relocating copy. The **Tx** palette button clears any that were saved against older text.

## 2026-12-08 — Sidebar legibility + completed ticks in the guide menu

- **Text size now follows the app setting.** The guide sidebar used fixed pixel sizes (`text-[15px]`, `text-[13px]`, `text-[14px]`, `text-[11px]`, `text-[12px]`, `text-[10px]`), so Compact/Large/Extra large in Settings only changed the rest of the app. All sidebar typography is now in rem (`0.9375rem`, `0.875rem`, `0.75rem`, `0.625rem`) and scales with the preset.
- **Readability pass on the sidebar:** guide titles are one step larger (0.9375rem instead of 0.875rem), row padding increased (`py-2`), inactive titles darkened to `slate-700` / `slate-200`, numbers and count badges darkened, search placeholder and counts given more contrast.
- **Submenu headers are no longer bold.** Group names dropped `font-bold uppercase tracking-[0.1em]` and are now `font-medium` normal case at 0.875rem, with active rows marked by colour, background and the emerald rail instead of heavy weight.
- **Completed ticks in the menu:** the sidebar now loads the reader's completions (same `Completed` rows as the dashboard and solved filter) and shows a green ✓ next to every finished guide. Marking an article done from its header updates the menu immediately through a `eatcode:completed` window event dispatched by `ArticleView`, and reverts if the API call fails.
- `npm run build` passes; `client/build` is ignored (PR #15 policy) and rebuilt locally only.

### Files changed

- `client/src/components/TrackDocs.jsx` — rem typography, contrast/padding, non-bold group headers, completion state, ✓ per completed guide
- `client/src/components/ArticleView.jsx` — dispatch `eatcode:completed` on completion toggle (and on rollback)
- `SUMMARY.md`, `CODE_SUMMARY.md` — entries appended

### Follow-up — PR opened

- Opened **PR #17** against `master`: https://github.com/Avneet-singh-rainu/DSA-platform/pull/17 — 4 files, **+128/−11**, **MERGEABLE / CLEAN**.
- PR #16 (formatting fix) was squash-merged while this was in flight (`079b7a6`), so `origin/master` was merged into the branch; the only conflicts were the two summary files at the tail, resolved by keeping both entries.
- `client/build` is not part of the diff; it was rebuilt locally from the merged source so the preview shows both the sidebar changes and the formatting fix.

### Settings expansion — Reading, Behaviour, Guide sidebar

- **Reading** (articles only, never problem statements): article font (Serif/Sans), line width (Full/Comfortable ~44rem/Narrow ~34rem), line spacing (Tight 1.55/Normal 1.75/Relaxed 2). Applied by wrapping the guide body in `.reader-surface` and reading `data-reading-font` / `data-reading-width` / `data-line-spacing` from `<html>`.
- **Behaviour:** "Mark as done when I reach the end" (auto-completes once you scroll to the bottom; requires a real scroll so short guides do not self-tick), "Wrap long code lines" (`white-space: pre-wrap` on article `pre`), "Reduce motion" (kills animations/transitions app-wide).
- **Guide sidebar:** opens Open/Collapsed (same `eatcode-docs-sidebar` key the sidebar already uses) plus a Reset width button for `eatcode-docs-sidebar-width`.
- New `client/src/hooks/useReaderSettings.js` stores each preference per device, applies it as a `<html>` attribute, syncs across tabs/hook instances, and fires `eatcode:reader-settings`.
- `client/index.html` applies the stored reader attributes before first paint (no flash).
- `ArticleView` now exposes `setDoneState` (used by the header tick, sidebar event and auto-complete) and resets the auto-done latch per article; the guide body is wrapped in `.reader-surface`.
- `Settings.jsx` rewritten with reusable `Choice` and `Toggle` components; all values are predefined presets, no free input.
- `npm run build` passes; bundle/CSS checks confirm the attribute rules and settings keys ship.

## 2026-12-11 — Reader navigation, menu progress, zen mode, palette, TOC, toasts, comfort extras

- **Reader navigation:** Prev/Next buttons under every guide, J/K to move, D to tick done, B to bookmark, `/` to focus search, `?` for a shortcut sheet. The sidebar remembers expanded groups and scrolls the current guide into view.
- **Menu progress:** the sidebar now shows a thin progress bar on partially-read guides, a "Continue reading" block with the three most recent in-progress guides, and an "x of y done" bar under the search box. The last guide read per track reopens automatically.
- **Zen mode:** a ⤢ button (or Z) hides the navbar and sidebar; Esc restores them.
- **Command palette:** Ctrl/⌘+K (or the navbar search button) jumps to any page, track, guide or problem, with recent picks.
- **Table of contents:** guides get a collapsible "On this page" list built from their headings, with anchor scrolling.
- **Toasts with Undo:** bookmark, done and clear-formatting actions confirm with an undoable toast; track and explore loading states are skeletons instead of bare text.
- **Comfort extras:** Atkinson Hyperlegible font option, left/justified alignment, optional hyphenation, and a reading ruler band that follows the pointer.
- All preferences stay per-device, predefined presets only; no backend changes. `npm run build` passes.

### Follow-up — PR opened

- Opened **PR #18** against `master`: https://github.com/Avneet-singh-rainu/DSA-platform/pull/18 — 17 files, **+1245/−18**, **MERGEABLE / CLEAN**, Netlify deploy preview passed.
- PR #17 (sidebar legibility + reader settings) was merged as `2bee076` while this batch was finishing, so the work was cherry-picked onto a fresh branch from `master` instead of reusing the merged branch.

## 2026-12-11 - Rich-text paste in notes and the article editor

- **What changed:** copying a formatted answer (ChatGPT, Google Docs, Notion, a web page) and pasting it into an EatCode editor now keeps the formatting instead of collapsing to plain text. Reader notes use a compact visual editor, so the paste and the saved note look the same.
- **Notes editor:** editing a note opens a small TipTap editor with a toolbar (bold, italic, strikethrough, two heading sizes, bullet/numbered list, quote, inline code, code block, link, clear formatting). ⌘/Ctrl+Enter saves, Esc cancels. Notes are still stored as **Markdown**, so the existing renderer, title extraction, search, annotations and sync are unchanged.
- **Paste handling:** the clipboard's HTML flavour is sanitised (scripts, styles, iframes, forms, event handlers and `javascript:` links removed) and normalised before it reaches the editor: ChatGPT/Docs wrapper divs and line-per-`<code>` blocks become a single fenced code block with its language, style-only bold/italic become real marks, background colours become highlights, and tables/links/images survive.
- **Colour syntax round-trip:** `==yellow:text==` and `++red:text++` still work. The sanitizer moves colour and highlight styles into the shape TipTap stores, and the Markdown conversion puts emphasis inside the colour token (`**++red:text++**`, not `++red:**text**++`), so re-opening and saving a note leaves it unchanged.
- **Article editor:** the Admin TipTap editor now applies the same normalisation to pasted HTML, keeps pasted markup when the clipboard also carries an image file, and the helper text mentions formatted paste.
- **Safety:** images pasted into notes must be ordinary URLs (inline `data:` images are not accepted from the clipboard and SVG data URLs are rejected everywhere), links must use `http(s)`, `mailto:`, `tel:` or a relative path, and table spans/alt/title are the only other attributes kept.
- **Implementation:** new `client/src/utils/clipboardHtml.js` (sanitiser + Turndown/GMF conversion) and `client/src/components/NoteEditor.jsx`; `MarkdownContent.jsx` renders note tables/images and swaps the textarea for the editor; `index.css` gains compact `.note-editor` typography. Two MIT dependencies added: `turndown` and `turndown-plugin-gfm`.
- No backend or schema changes, nothing paid, no preset text sizes changed. `npm run build` passes.
- Manual test: open any guide, add or edit a note, paste a formatted ChatGPT reply, check headings/bold/lists/code/table appear, save, reload - the note still shows the formatting. Repeat in Admin > article editor.

### Follow-up - PR opened

- Opened **PR #19** against `master`: https://github.com/Avneet-singh-rainu/DSA-platform/pull/19 - 9 files, **+848/−48**, **MERGEABLE / CLEAN**, Netlify deploy preview passed (https://deploy-preview-19--eatcode.netlify.app).
- PR #18 was already merged (`37e69d0`) when this batch finished, so the work was committed on a fresh branch from `master` (`feat/note-rich-paste`).
- `client/build/**` was rebuilt locally for the preview only and is not part of the diff.

## 2026-12-12 - Sidebar: numeric progress and per-guide done toggle + blank-page fix

- **Progress bars → numbers:** removed the bar under the "x/y done" counter; shows "x/y done" and "z%" side by side. Replaced the faint per-guide progress line with a small rounded percentage badge.
- **Mark as done from the sidebar:** every guide row gets a toggle button beside its bookmark star — empty circle until done, green tick when done. Uses the same `/user/:id/complete/:key` endpoint as the article header and D shortcut. Announces `eatcode:completed` so the open article's header tick updates immediately, with an undoable toast. Not signed in? Redirects to `/login`.
- `ArticleView` now listens for `eatcode:completed` for its own guide so the header tick and sidebar toggle can never disagree.
- **Blank-page fix:** added `key={key}` to the `.reader-surface` wrapper so MarkdownContent remounts cleanly when the article changes — fixes `NotFoundError: removeChild … not a child of this node` that blanked the page when re-opening an article. Also guarded `applyFormatsToDom` against removing nodes React already detached.
- `npm run build` passes.


## 2026-12-12 - Fix sidebar search overlap with navbar

- `client/src/components/TrackDocs.jsx` — Added `pt-[4rem]` to the sidebar's inner content div (`flex h-full min-h-0 flex-col pt-[4rem]`) so sidebar content starts below the fixed navbar, preventing the search box from overlapping with the nav bar at the top.
- Combined with previous changes: removed "Guides" heading, compacted header buttons to `h-6 w-6`, reduced padding, so the search input sits cleanly with proper spacing.
- `npm run build` passes.

### Verification

- `npm run build` passes.
- Both dev servers running: API on :5000, Vite on :5173 with HMR.
- No browser testing per project convention; owner verifies locally at http://localhost:5173/topics/agentic%20ai.

## 2026-12-12 - Fix gap between sidebar and main article

- `client/src/components/TrackDocs.jsx` — Replaced `lg:ml-[var(--sidebar-w)]` with inline `style={{ marginLeft: sidebarWidth }}` on the article wrapper. Tailwind's `ml-[var(--sidebar-w)]` arbitrary value wasn't reliably resolving, so the article margin didn't match the sidebar width, creating a visible gap. Both now use the same `sidebarWidth` state variable so they stay perfectly in sync.
- `client/src/components/ArticleView.jsx` — Reduced `lg:p-8` → `lg:p-4` internal card padding since ArticleView is only rendered inside the sidebar context, reducing extra space between the sidebar edge and article content.

### Verification

- `npm run build` passes.
- Vite dev server running with HMR at http://localhost:5173 — changes are live.
- No browser testing per project convention; owner verifies locally.

### Follow-up - PR opened

- Opened **PR #22** against `master`: https://github.com/Avneet-singh-rainu/DSA-platform/pull/22 - **MERGEABLE / CLEAN**; Netlify deploy preview passed (https://deploy-preview-22--eatcode.netlify.app).
- Fixes the cache-stale, sidebar layout, search overlap, and sidebar-article gap issues.

## 2026-12-13 - Word-based highlighting

- `client/src/components/MarkdownContent.jsx`: highlights are now stored as word text (`{ text: "highlighted words", ... }`) instead of brittle character offsets. On page load, `findTextRanges` searches the article text for the stored words and highlights every occurrence, so highlights survive article edits, reflows, and text shifts. Falls back to character offsets for old saved data or when the words no longer match.
- `npm run build` passes.

## 2026-12-13 - Smaller sidebar fonts + better readability

- `client/src/components/TrackDocs.jsx`: sidebar font sizes reduced throughout (count badges, shortcut buttons, search input, group headers, guide item titles, continue reading items, index numbers). Added `leading-relaxed` to guide item titles for better readability. Base `text-sm` applied to sidebar container.
- `npm run build` passes.

## 2026-12-13 - iOS-style minimal scrollbars

- `client/src/index.css`: thin 6px scrollbars with rounded pill thumbs, subtle hover state, light/dark variants. Applies globally to sidebar, article card, code blocks. Article body keeps no scrollbar.
- `npm run build` passes.

## 2026-12-14 - In-place admin article editing + node-view image resizing

- `client/src/components/ArticleView.jsx` - Article body keeps a local `data` copy so a saved inline edit renders immediately without a reload or redirect. Admin detection uses the Redux user role (`state.userSlice.data.role === "admin"`). Admins get a pencil button beside done/bookmark and an "Edit article" item in the right-click menu. Saved edits merge into `data` and bump `contentVersion` so the `.reader-surface` remounts before the DOM-applied format spans can fight React. `referenced` now also matches `<img src="image:N">` so visual-editor saves do not duplicate trailing figures.
- `client/src/components/InlineArticleEditor.jsx` (new) - Full-screen portal editor that stays on the article page. Fixed top bar holds the title, a Details toggle, Cancel and Save; the Details grid exposes every article field (track, topic name, difficulty, description, tags, reference link, video URL, extra images). The body reuses `TipTapEditor` (formatting toolbar + resizable images). Escape cancels, Ctrl/Cmd+S saves, failures raise a toast, and the request goes to `PUT /api/topics/id/:id` with the same payload shape as the admin page.
- `client/src/components/MarkdownContent.jsx` - New `onEditArticle` prop places "Edit article" above "Add Note" in the existing right-click menu and sizes the menu for two rows. The HTML `IMG` converter honours a persisted pixel `width`; Markdown images read `w=320` titles (the only width syntax Markdown can carry).
- `client/src/utils/resizableImage.js` (new) - `ResizableImage`, a TipTap `Image` extension with a numeric `width` attribute (parsed from width/style/title, rendered as `width="..."`), a node view that draws a bottom-right pointer drag handle, and an optional `resolveSrc` so legacy `image:N` diagrams display their real picture while the stored token is preserved.
- `client/src/components/TipTapEditor.jsx` / `NoteEditor.jsx` - Use `ResizableImage` instead of the base `Image`; removed the fragile DOM-wrapping resize effects, the `EditorContent` refs, and the `setImage`-during-drag calls that could insert duplicate images.
- `client/src/utils/clipboardHtml.js` - Sanitizer keeps a plain numeric `IMG` width (and still drops every other width/height); Turndown writes the live width into the Markdown image title (`![alt](src "w=320")`) so resized note images survive save/reopen.
- `client/src/index.css` - Replaced the old wrapper/handle rules with `.resizable-image`, `.resizable-image-el`, `.resizable-image-handle` and `.image-resizing` styles; editor images are capped at 100% instead of being stretched to full width.
- `client/src/pages/Admin.jsx` - Resolves `image:N` diagrams in the admin editor as well, so the admin page and the inline editor behave the same.

### Verification

- `npm run build` passes.
- API dev server on http://localhost:5000, Vite dev server on http://localhost:5173.
- No browser testing per project convention; verify locally by logging in as an admin, opening an article, right-clicking a paragraph, choosing "Edit article", resizing an image, saving, then reloading.

### Follow-up - PR opened

- Opened **PR #26** against `master`: https://github.com/Avneet-singh-rainu/EatCode/pull/26 - branch `feat/resizable-inline-edit`; MERGEABLE, Netlify deploy preview pending at the time of writing.


## 2026-12-14 - Sticky editor toolbar + clearer reading fonts

- The visual editor toolbar now actually sticks while scrolling. The wrapper's `overflow-hidden` made the sticky child inert (an `overflow: hidden` ancestor becomes the scrollport), so it was replaced with rounded top/bottom corners on the toolbar and footer. `TipTapEditor` gained a `toolbarOffset` prop: the inline article editor pins at 0 (its own full-screen scroller) while the Admin page pins at 40px, just under the compact navbar.
- Reader fonts expanded from 3 to 7: Source Serif 4 (default), system Sans, Atkinson Hyperlegible, Inter, Lexend, Source Sans 3 and IBM Plex Sans. All are free/OFL via Google Fonts, and each loads real 500/600/700 weights so headings, bold words and coloured/highlighted text stay crisp instead of relying on synthetic bold. Source Serif 4 now also loads 700.
- Article headings now inherit the chosen reader typeface (the old `font-sans` override was removed), so switching the article font visibly changes headings as well as paragraphs.
- Settings: each font button previews its own typeface, and the Reading preview is a real `.reader-surface` sample with a heading, blue/rose coloured words and a yellow highlight, so a font choice is visible before leaving the page.

### Verification

- `npm run build` passes.
- Vite transforms every changed module (HTTP 200); API on :5000 and Vite on :5173 are running.
- No browser testing per project convention. Check locally: Settings -> Reading, try each font and watch the preview; open Admin -> edit an article and scroll while the toolbar stays under the navbar; open an article as admin -> Edit article and scroll, the toolbar should stay pinned at the top of the overlay.

### Follow-up - font preview fix (free of cost)

- The Settings Reading preview put `reader-surface` and `font-reading` on the same element, but the font rules use a descendant selector (`.reader-surface .font-reading`), so the preview never picked up the chosen font. It is now a `.reader-surface` wrapper with a `.markdown-body .font-reading` child, so the sample heading, coloured words and highlight change with the font.
- All reader fonts are free/open-source (Google Fonts, OFL/Apache). The planned SVG work is also free of cost: DOMPurify (MPL-2.0/Apache-2.0), optional jsdom (MIT) for server-side sanitising, native Canvas/SVG APIs, and the existing local upload route. No paid API, subscription or credit-card service is required.

### Follow-up - Settings toggle knob

- The switch knob was absolutely positioned without a `left` value, so its static position followed the button's centred text alignment: "off" sat too far right and "on" slid past the 44px track. It is now anchored at `left-0.5` and travels from `translate-x-0` to `translate-x-5`, leaving 2px gaps on both sides in both states.

### Follow-up - PR #26 description refreshed

- The PR body now covers the full follow-up batch: sticky editor toolbar, seven free reader fonts with heading inheritance and a working Settings preview, and the corrected Settings toggle knob. It also lists the complete local test checklist. PR #26 stays open against `master`; this step only updates the description and logs.

### Follow-up - PR #26 finalized

- PR #26 is open, not a draft, against `master` from `feat/resizable-inline-edit`, head `d57a178`. The Netlify deploy preview check passes; the other Netlify checks are skipped by design. GitHub still reports mergeability as `UNKNOWN` while it recomputes, which clears on its own.
- PR body now documents the whole batch: resizable images, in-place admin editing, sticky toolbar, seven free reader fonts, Settings preview fix, toggle knob fix, free-of-cost SVG plan, and a local test checklist.


## 2026-12-14 - Merriweather article typography

- `client/index.html` - loads Merriweather (400/500/600/700 + italics); existing Inter and JetBrains Mono font loads retained.
- `client/src/hooks/useReaderSettings.js` - adds Merriweather as the default article font option; legacy saved `serif` preference falls back safely to Merriweather.
- `client/src/index.css` - Inter is the application UI font; Merriweather is used by article reading surfaces and the TipTap editor; JetBrains Mono remains assigned to code.
- User verification pending; no browser testing performed.


## 2026-12-14 - Zen mode article width fix

- `client/src/components/TrackDocs.jsx` - marks the article column with `data-docs-main`.
- `client/src/index.css` - in Zen mode, overrides the saved sidebar-width left margin and lets the article column fill the available row; comfortable/narrow reading measure preferences remain unchanged inside the article body.
- Build and browser verification pending.


## 2026-12-14 - Article heading typography hierarchy

- Article H1/H2 now use Source Serif 4 with stronger scale, weight and spacing; H3/H4 use Inter for clear subsection scanning. Body text continues to use the selected reader font (Merriweather by default).
- Applied matching heading families in the TipTap editor so authoring preview aligns with published articles.
- Build and browser verification pending.


## 2026-12-14 - Modern UI redesign: shared design system

- Established shared light/dark design tokens for page backgrounds, surfaces, borders, text, accent, focus rings, shadows and radii.
- Added reusable primitives for cards, interactive cards, page containers, section headings, labels, inputs and button variants.
- Added accessible focus-visible styling, text selection styling and reduced-motion handling.
- Updated the application root to use the shared shell class. Existing screens retain their current markup and behaviour; later redesign phases will progressively adopt the new primitives.
- Build and browser verification pending; inspect both themes in the Netlify deploy preview.

### Files changed

- `client/src/index.css` - shared design tokens and reusable UI primitives
- `client/src/App.jsx` - applies the shared application shell
- `SUMMARY.md` - overall change log
- `CODE_SUMMARY.md` - implementation notes


## 2026-12-14 - Modern UI redesign: responsive navbar

- Reworked the application navbar with a compact 56px header, updated EatCode wordmark treatment, active route pills, and a consistent light/dark semantic colour system.
- Refined desktop search, settings, theme, account dropdown and authentication actions; added a clearer account header and destructive-action hover treatment.
- Rebuilt the mobile navigation panel with full-width touch targets and consistent sign-in/account actions.
- Preserved route destinations, Redux logout, theme switching, command-palette event, admin-only navigation and existing authentication state behaviour. Added Escape-to-close and expanded-state accessibility attributes.
- Browser/build verification has not been run in this remote edit.

### Files changed

- `client/src/components/Navbar.jsx` - responsive navigation layout and interaction polish
- `client/src/index.css` - navbar tokens, states, dropdown and mobile panel styling
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log and implementation notes


## 2026-12-14 - Modern UI redesign: home dashboard

- Rebuilt the Home page around a responsive learning-focused hero, compact library statistics, a continue-learning panel and a learning-path card grid.
- Kept the existing track/topic/user data sources and completion lookup. Continue learning still opens the same next incomplete topic and preserves the topic object in router state.
- Added loading skeletons and an empty state for the learning-path list.
- Applied the shared semantic design tokens for light/dark themes and added mobile/tablet layouts, visible keyboard focus and reduced-motion handling.
- Build and browser verification have not been run in this remote edit.

### Files changed

- `client/src/pages/Home.jsx` - home dashboard structure and existing data behaviour
- `client/src/index.css` - home layout, responsive cards, hero and theme styling
- `SUMMARY.md`, `CODE_SUMMARY.md` - implementation notes


## 2026-12-14 - Modern UI redesign: Explore and track discovery

- Refreshed the Explore and track-topic page surfaces to use the shared semantic design tokens.
- Added clearer card-like track discovery rows, improved search/filter controls, consistent focus states, and responsive spacing.
- Kept existing track/topic API calls, URL-backed filters, pagination, bookmark/completion filtering, article-track routing and item navigation unchanged.
- Build and browser verification have not been run in this remote edit.

### Files changed

- `client/src/pages/Topics.jsx`
- `client/src/pages/TrackTopics.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Modern UI redesign: article reader and sidebar

- Refined the article reading surface with the shared light/dark design tokens, softer borders, consistent rounded surfaces and clearer heading hierarchy.
- Updated the guide sidebar and previous/next navigation surfaces with consistent backgrounds, focus states and responsive spacing.
- Preserved article rendering, inline editing, completion, bookmarks, synced annotations, reading progress, DrawingBoard storage/SVG functionality, Zen mode and keyboard shortcuts.
- Build and browser verification have not been run in this remote edit.

### Files changed

- `client/src/components/TrackDocs.jsx`
- `client/src/components/ArticleView.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Modern UI redesign: settings and responsive polish

- Redesigned the Settings page as a clearer preference workspace with consistent surfaces, selection states, switch controls, focus indicators and mobile spacing.
- Applied shared light/dark semantic tokens to settings cards and the reading preview.
- Added small-screen layout guardrails for the shared app shell and page containers, plus hover-device and reduced-motion considerations.
- Preserved theme, app font size, reading font/width/spacing/alignment, reading behaviour toggles, sidebar preference and sidebar-width reset logic.
- Build and browser verification have not been run in this remote edit.

### Files changed

- `client/src/pages/Settings.jsx`
- `client/src/index.css`
- `SUMMARY.md`
- `CODE_SUMMARY.md`


## 2026-12-14 - Article Reading Experience v2

- Reworked the article reader into a documentation-style reading layout: a narrow, quiet topic rail and a centered article column without the heavy card border, rounded panel or shadow.
- Reduced the default desktop sidebar width to 272px and tightened its resize range while preserving saved-width compatibility, collapse, mobile drawer and keyboard navigation.
- Split article title/metadata from the compact action row; made the table of contents compact and collapsed by default.
- Improved long-form paragraph rhythm, heading measure, code/media overflow and responsive spacing while retaining the existing reader font, width, line-spacing and alignment preferences.
- Preserved progress tracking and draggable reading marker, resume position, notes/highlights, inline admin editing, bookmarks, completion, video/reference links, DrawingBoard/SVG and Zen mode.
- Remote source changes committed to `feat/article-reading-experience-v2`. Build and browser verification remain pending.

## 2026-12-15 07:34:34 +05:30 - SVG support (sanitized, free/open-source)

### Overall summary
- Reported storage facts first: Neon 
eondb currently ~15 MB (15,327,232 bytes) per prior DB query; remaining Neon quota not determinable from repo/API here (check Neon project/plan dashboard for exact remaining). Render local server storage for uploads is only server/uploads (served at /uploads) and is ephemeral on redeploy; SVG/article content is intended to persist in Neon-backed article HTML/data URLs.
- Implemented free/open-source SVG support: client+server SVG sanitization (DOMPurify / isomorphic-dompurify), SVG file upload/insert path, inline <svg> paste conversion to sanitized <img> data URLs, and server-side SVG upload sanitization + restrictive SVG response headers.
- Added defence-in-depth re-sanitization of embedded data:image/svg+xml URLs in topic/annotation API payloads.
- Verified sanitizer blocks script/onload/javascript/external href/foreignObject/style-import cases in a Node check; client build passed; server JS syntax checks passed; local API and Vite restarted and confirmed responding on ports 5000 and 5173.

### Code summary
- client/src/utils/svgSanitize.js: new sanitizer/helpers (sanitizeSvgMarkup, svgMarkupToDataUrl, isSvgDataUrl, isSvgFile, eadSvgFileAsDataUrl); strips active SVG/script/handler/unsafe URL cases and allows safe fragment refs / embedded raster data images.
- client/src/utils/clipboardHtml.js: converts inline pasted <svg> to sanitized SVG data-URL <img>; accepts sanitized SVG data images when data images are allowed.
- client/src/components/TipTapEditor.jsx: accepts .svg uploads, sanitizes SVG files to data URLs (no rasterization), keeps SVG data URLs inline for persistence, supports SVG paste/insert, and adds a sample SVG insert action.
- server/utils/svgSanitize.js: new server sanitizer + sanitizeSvgDataUrls* helpers for defence-in-depth payload scrubbing.
- server/routes/uploadRoutes.js: allows image/svg+xml, enforces SVG size limit, sanitizes SVG uploads before storing, rejects unsafe/oversized SVG, keeps safe extension fallback.
- server/routes/topicRoutes.js, server/routes/annotationRoutes.js: re-sanitize embedded SVG data URLs in saved content/annotation payloads.
- server/index.js: serves /uploads SVGs with restrictive CSP/nosniff headers.
- client/package*.json, server/package*.json: added dompurify (client) and isomorphic-dompurify (server).

## 2026-12-15 07:44:53 +05:30 - Render raw SVG blocks in article/notes

### Overall summary
- Fixed article/note rendering so raw <svg>...</svg> markup displays as a sanitized SVG image instead of showing as raw text/markup.
- Covered both Markdown content (where raw HTML is not rendered by ReactMarkdown) and HTML content rendered by the custom HTML tree.

### Code summary
- client/src/components/MarkdownContent.jsx: added SVG sanitizer imports; convert raw SVG blocks in Markdown/note bodies to sanitized data:image/svg+xml image markdown (skipping fenced code blocks); added SVG to top-level HTML block handling and render sanitized <svg> nodes as <img> diagrams.

## 2026-12-15 07:58:58 +05:30 - Fix escaped raw SVG in HTML articles

### Overall summary
- Diagnosed why the user still saw raw SVG: the saved article content was HTML where the SVG was escaped as text (&lt;svg ...&gt;) inside a <p> (and the xmlns URL became a link), so it rendered as text, not an SVG node.
- Added a render-side recovery so escaped/raw SVG markup inside paragraph text is detected and rendered as a sanitized SVG image.

### Code summary
- client/src/components/MarkdownContent.jsx: detect paragraph text that is actually SVG markup and render it via svgMarkupToDataUrl() as a sanitized <img>; kept previous raw-SVG Markdown/HTML-node handling.
- client/src/utils/contentFormat.js: recognize <svg...> as HTML-start content for format detection.

## 2026-12-15 08:10:29 +05:30 - Reject unsafe SVG on save/upload

### Overall summary
- Changed SVG handling from "sanitize and maybe save a broken SVG" to "reject unsafe SVG" for persistence paths.
- Backend now blocks unsafe SVG in upload API and in topic/annotation save payloads (including raw SVG, SVG data URLs, and escaped SVG markup).

### Code summary
- server/utils/svgSanitize.js: added unsafe-SVG detection and ssertNoUnsafeSvgInValue(); sanitizeSvgMarkup() supports ejectUnsafe.
- server/routes/uploadRoutes.js: SVG uploads are rejected with 400 when unsafe (e.g. external/remote URL refs).
- server/routes/topicRoutes.js, server/routes/annotationRoutes.js: reject unsafe SVG payloads before DB write.
- client/src/utils/svgSanitize.js: added same unsafe-reason detection and strict ejectUnsafe option for SVG file/data-url sanitization.

## 2026-12-15 08:20:24 +05:30 - Visible error toasts for unsafe SVG save

### Overall summary
- Made save/upload failures visible as toasts (including backend unsafe-SVG rejection messages).
- Confirmed the reported Interface Segregation Principle SVG is accepted by the current sanitizer (it contains a safe internal url(#arrow) marker ref, not an external URL).

### Code summary
- client/src/components/Toaster.jsx: added tone-aware toast styling (error/success/info), higher z-index, alert role for errors.
- client/src/utils/toast.js: toast supports tone.
- client/src/components/InlineArticleEditor.jsx: show backend error message in an error toast on save failure; success toast uses success tone.
- client/src/pages/Admin.jsx: show backend save/delete errors as error toasts (and keep inline error text).

## 2026-12-15 08:29:52 +05:30 - SVG rejection diagnosis and paste handling

### Overall summary
- Confirmed the ISP SVG itself is safe; the rejection comes from unsafe/garbled saved SVG content (example: escaped SVG text containing an autolinked http://www.w3.org/2000/svg URL), which the backend now correctly rejects.
- Added plain-text SVG paste handling to insert SVG as a sanitized image instead of pasting SVG markup as text.

### Code summary
- client/src/components/TipTapEditor.jsx: intercept plain-text SVG paste and insert sanitized SVG data URL image; show insert errors as toasts.
- server-side rejection remains strict for external/unsafe URL refs in SVG payloads.


## 2026-12-15 08:37:03 +05:30 - Mobile selection toolbar/menu spacing

### Overall summary
- Adjusted mobile highlight toolbar placement to sit farther from the text selection and avoid overlap.
- Prevented the highlight toolbar from appearing while the paragraph context menu (Add note / Edit article) is open, and offset the menu slightly on small screens.

### Code summary
- client/src/components/MarkdownContent.jsx: added mobile-aware popover gap/height calculation; added menu-open ref guard; offset context menu on small screens; clear menu-open state on close/actions.


## 2026-12-15 08:42:37 +05:30 - Menu spacing tweak and PR prep

### Overall summary
- Moved the article context menu (Edit article / Add note) further down on desktop/mobile to avoid overlap with selection/highlight UI.
- Preparing a PR with the SVG + toast + menu spacing fixes on the current branch.

### Code summary
- client/src/components/MarkdownContent.jsx: increased context menu y-offset (mobile/desktop) for clearer separation from selection.


## 2026-12-15 21:20:16 +05:30 - Local dev DB setup PR

### Overall summary
- Added local-only development setup: localhost frontend/backend, local Prisma/PostgreSQL connection, and a reusable Postgres-to-Postgres data transfer script.
- Kept env files/backups ignored so local and Neon credentials are not committed.

### Code summary
- Added docker-compose.yml as an optional local Postgres service (not required when PostgreSQL is already installed).
- Added server/scripts/transfer-postgres-to-postgres.js and npm run transfer:pg.
- Updated .env examples for localhost defaults and documented Neon only as a production/one-off transfer example.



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

## 2026-12-23 21:02:15 +05:30 - Gate startup requests behind one Render wake-up ping and retry transient 429s

### Overall summary
- Fixed the free-tier Render cold-start 429 burst where the app fired `/api/brand`, `/api/topics/tracks`, `/api/topics?summary=true`, `/user/id/:id` and `/api/visits` simultaneously during spin-up, so Render woke the server for one request and rejected the others with fast 429s (which the client silently treated as empty data).
- Added a single shared DB-free `GET /` wake ping (`serverWake.js`) with retries inside a ~65s budget; all axios requests wait for it once, so concurrent startup callers share the same wake ping. Using `/` instead of `/health` avoids running `SELECT 1` on Neon or waking its compute during the wait, keeping Render instance-hour, bandwidth and Neon free-tier budgets unaffected.
- Added http interceptors (`http.js`) on the default axios instance and the authenticated `authApi` instance to retry 429s (safe because Render rejects them before the app handles them) plus idempotent 502/503/504 and network failures with exponential backoff.
- Gated the anonymous visit beacon on the wake gate and added short retries so it no longer fails as a CORS/network error on cold start.
- Added a small non-blocking `ServerWakeBanner` that shows "Waking up the server..." after 250ms while the health ping is in flight, and a failure notice with Refresh if wake-up fails.
- Verification: ESLint passed on all changed files; `npm run build` passed; mocked Node harness confirmed 3 concurrent `ensureServerAwake()` calls produce only 2 health pings (one 503 retry then success) and a 429 axios GET is retried and succeeds. UI/local run and production Render behavior still need user verification.

### Code summary
- `client/src/utils/serverWake.js` - shared `/health` wake gate, singleton promise, wake snapshot store, ~65s budget with 2/4/8s retries.
- `client/src/utils/http.js` - axios request wake gate and response retry interceptor (429 all methods; 502/503/504 + network for idempotent methods), installed on default axios.
- `client/src/utils/authApi.js` - attaches the same interceptors to the authenticated axios instance.
- `client/src/main.jsx` - imports `utils/http` before App renders.
- `client/src/App.jsx` - mounts `ServerWakeBanner` in the app shell.
- `client/src/hooks/useVisitBeacon.js` - waits for `ensureServerAwake()` and retries beacon failures quietly.
- `client/src/components/ServerWakeBanner.jsx` - non-blocking waking indicator and failure refresh notice.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-23 22:13:58 +05:30 - Fix CORS/429 wake ping failures with DB-free image wake endpoint

### Overall summary
- After PR #79 merged, `/` wake pings hit Render free-tier 429s during cold start; Render's edge 429 responses have no CORS headers, so browser `fetch()` surfaced CORS policy errors and retried too aggressively (2s/4s/8s).
- Switched the wake probe to a tiny 1x1 GIF at `GET /wake.gif` (34 bytes, no Prisma/Neon). Image loads are not CORS-blocked, so Render edge 429/interstitial responses fail as `onerror` without console CORS errors; load only fires once Express responds.
- Retries are now sparse (5s, 10s, 15s, 20s, 30s) with a 90s budget and 75s per-ping timeout, avoiding Render free-tier inbound rate-limit bursts.
- Added a compatibility fallback after 4 failed image attempts: fetch the existing root route so Netlify deploy previews or old API deployments without `/wake.gif` still work. Once Render deploys the new route, wake pings use the CORS-free image path.
- Verification: ESLint clean, Vite build passed, mocked harness verified shared image wake gate (no fetch used on success) and fallback path after 4 failures. Server syntax check passed and GIF bytes validated.

### Code summary
- `server/index.js` - added DB-free `GET /wake.gif` returning 34-byte transparent GIF with `Cache-Control: no-store`.
- `client/src/utils/serverWake.js` - wake ping now uses `Image` against `/wake.gif?t=...` (no CORS), sparse retry delays and 90s budget, plus root-route fetch fallback after 4 image failures for older API deployments.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-23 22:20:50 +05 - Improve article "On this page" TOC with active section highlight

### Overall summary
- Reworked the right-hand article TOC rail to match the reference layout: compact "On this page" header with a small list icon, text-only links on a subtle vertical rail, and an active-section indicator instead of boxed buttons.
- Added scroll-spy tracking in ArticleView: rAF-throttled scroll/resize/card-scroll listener plus ResizeObserver keeps the current heading highlighted as the reader scrolls; last heading activates at the bottom of the article. Clicking a heading sets it active immediately and respects prefers-reduced-motion.
- Styled active link + rail marker with the EatCode accent (blue; brighter blue in dark mode) and neutral muted links/hover, with accessible aria-current="location" and focus-visible outline.
- Verification: client build passed; ESLint clean for ArticleView changes when ignoring pre-existing react/prop-types warnings (existing file has 9 prop-types errors unrelated to this change). User to verify UI locally.

### Code summary
- `client/src/components/ArticleView.jsx` - added activeHeadingId state + scroll-spy effect, new TOC header icon, list/link markup with data-active and aria-current, reduced-motion click scrolling.
- `client/src/index.css` - appended `.ec-article-toc-*` styles for text-only rail, active marker, hover/focus states, light/dark accent variables.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-26 - Redesign home page from exported design reference

### Overall summary
- Built local-only home page redesign on branch `feat/home-redesign` (worktree `eatcode-home-redesign`) from `origin/master` (`674e4f6`); no push/deploy.
- Recreated the supplied reference: warm off-white light / charcoal dark palette with blue primary accent, warm gradient display text/progress bars/footer stripe, Inter + JetBrains Mono type, hero with animated RAG pipeline panel, skills marquee, 01/02/03 learn-solve-grow cards, searchable path cards, dashed method timeline, Two Sum practice card with hints, animated progress bars + resume card, CTA band, FAQ, and dark footer with giant "Think deeper." wordmark.
- Wired to live data where available: learning paths from `/api/topics/tracks` (falls back to the design's seven paths when empty), signed-in progress from completed topic IDs (sample 70/45/20 view when signed out), and "Pick up where you left off" links to the next incomplete topic. Home uses a full-bleed route wrapper and its own footer; global Navbar and mobile bottom nav remain.
- Added Inter weight 800, responsive styles, reduced-motion support (`prefers-reduced-motion` and `data-reduce-motion`), focus-visible states, and accessible labels.
- Verification: ESLint clean on `Home.jsx` and `App.jsx`; `npm run build` passed. Local servers running: API `http://localhost:5000` (local Postgres, not Neon) and Vite `http://localhost:5173`; both returned HTTP 200. User to inspect UI locally.

### Code summary
- `client/src/pages/Home.jsx` - rewritten home page with design sections, data loading, path filtering, progress animation, continue card, FAQ, and footer.
- `client/src/pages/Home.css` - new scoped `.ecr-*` styles, light/dark tokens, animations, responsive/reduced-motion rules.
- `client/src/App.jsx` - home route uses full-width `ec-home-route` wrapper and renders Home's own footer instead of the shared footer.
- `client/index.html` - added Inter 800 weight for display headings.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-26 - Floating pill navbar, wider home shell, scroll reveals

### Overall summary
- Restyled the shared Navbar as a floating, sticky pill matching the supplied screenshot/reference: translucent rounded bar with `EatCode` wordmark (custom uploaded logos still supported), pill nav links with soft-blue active state, rounded search/settings/theme controls, and primary pill auth buttons; adapts to light and dark themes and collapses labels on narrower desktop widths.
- Widened the home content and footer shells from 1120px to 1360px with fluid horizontal padding and a larger hero gap.
- Replaced view-timeline-only reveals with IntersectionObserver-driven scroll animations in `Home.jsx`: headings, cards, method steps, practice panels, progress cards, FAQ rows, CTA and footer elements fade/slide in as they enter the viewport with staggered delays; filtered/incoming path cards are picked up automatically. Progress bars now count up only when the progress section scrolls into view. Reduced-motion preferences and `data-reduce-motion` keep all content visible without animation.
- Verification: ESLint clean on `Home.jsx`, `App.jsx`, `Navbar.jsx`; `npm run build` passed. Local client/API still return HTTP 200 on `localhost:5173` / `localhost:5000` (local Postgres). Local-only branch `feat/home-redesign`, no push/deploy; user to review UI locally.

### Code summary
- `client/src/components/Navbar.jsx` - pill navbar markup, text logo fallback, search/theme pills, auth button classes, responsive labels.
- `client/src/components/Navbar.css` - new floating pill styles, light/dark tokens, hover/focus states, responsive tweaks.
- `client/src/pages/Home.css` - wider shell/footer, scroll-reveal keyframes and hidden-state rules, home shell background alignment, reduced-motion overrides.
- `client/src/pages/Home.jsx` - IntersectionObserver + MutationObserver reveal hook, progress-in-view gating, `data-reveal` attributes and staggered delays across sections/footer.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-26 - Scroll-scrubbed home reveals with reliable fallback

### Overall summary
- Fixed home scroll animations not being visible: reveals now use native CSS scroll-driven animations (`animation-timeline: view()`, `animation-range: entry ...`) in supporting browsers such as Brave/Chromium, so cards, method steps, practice panels, progress cards, FAQ rows, CTA and footer rise/fade in direct proportion to scroll position and reverse when scrolling back up; the element is also never left hidden if a JS callback is missed.
- Kept the IntersectionObserver + MutationObserver reveal as the fallback for browsers without view timelines, hardened with a passive scroll/resize visibility check as a safety net; progress-bar count-up now triggers from IntersectionObserver plus the same scroll/resize check instead of IO alone.
- Staggering now drives both modes from `revealDelay()`: `--ecr-delay` for the fallback animation delay and `--ecr-entry-start` / `--ecr-entry-end` for view-timeline entry offsets. `prefers-reduced-motion` and `data-reduce-motion="on"` still disable motion and keep content visible; the browser's stored reader setting is `eatcode-reduce-motion = off`.
- Verified the view-timeline CSS mechanism in an isolated headless Chromium page (hidden before entry, visible after scrolling in, reverses when scrolling back, works with `overflow-x: clip`). ESLint clean on `Home.jsx`; `npm run build` passed; Vite HMR applied and serves the updated modules; local API tracks endpoint returned HTTP 200. Local-only branch `feat/home-redesign`, no push/deploy; user to review UI locally.

### Code summary
- `client/src/pages/Home.css` - `.ecr.ecr-view [data-reveal]` scroll-timeline reveal inside `@supports (animation-timeline: view())`; IO fallback rules scoped to `:not(.ecr-view)`.
- `client/src/pages/Home.jsx` - `supportsViewTimeline()` detection and `ecr-view` class; fallback-only IO/MutationObserver effect with duplicate-schedule guard and scroll/resize safety net; robust progress-in-view effect; `revealDelay()` entry-range offsets.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-26 - JS scroll-driven home reveals + theme-matched background and footer

### Overall summary
- Replaced the native `animation-timeline: view()` reveal (which skipped elements inside clipped/overflow-hidden ancestors and finished too quickly over a 30% entry range) with a direct scroll-position driver in `Home.jsx`. Every `[data-reveal]` item now receives an `--ecr-p` progress value from 0 to 1 as it travels through a fixed ~36%-of-viewport scroll range, with per-item `--ecr-delay` stagger, smoothstep easing, MutationObserver pickup for async/filtered path cards, font-load recheck, and bottom-of-page clamping. Reveals run forward and backward with scroll and no longer depend on browser view-timeline support or IntersectionObserver callbacks.
- Fixed the homepage dark-mode background mismatch: dark home now uses the app-wide palette from `index.css` (`--ec-bg` `#0b1120` page, `--ec-surface` `#111a2b` cards, `--ec-border` `#26344a` lines, `--ec-accent` `#60a5fa`, etc.) and the shell behind the home route uses the same `--ec-bg`, so dark mode matches every other page.
- Fixed the always-dark footer: footer now uses theme-aware variables — light surface (`--ec-surface-muted` `#f0f4f8`) with dark ink and muted links in light mode, raised dark surface (`--ec-surface` `#111a2b`) with app dark text in dark mode; logo span, link hovers, focus outline, and bottom divider all follow the active theme.
- Reduced motion (`prefers-reduced-motion` and `html[data-reduce-motion="on"]`) now also forces `translate`/`scale` to none alongside opacity/transform overrides so scroll-driven reveals stay fully visible. Progress bars keep their IntersectionObserver + scroll/resize count-up trigger.
- Verified in an isolated headless Chromium page with the same driver and CSS: hidden at rest, partially revealed mid-scroll (staggered siblings at different progress), fully visible in range, reverses when scrolling back, works inside an `overflow: hidden` parent, and bottoms out at 1. ESLint clean on `Home.jsx`; `npm run build` passed; Vite HMR applied and serves the updated modules; local API tracks endpoint returned HTTP 200. Local-only branch `feat/home-redesign`, no push/deploy; user to hard-refresh and review locally.

### Code summary
- `client/src/pages/Home.jsx` - removed view-timeline detection/`ecr-view` class and IntersectionObserver reveal effect; added `useLayoutEffect` scroll driver (`getDocumentTop` via `offsetTop` chain to ignore the reveal's own translate, fixed start/end viewport lines, delay offset, 96px minimum travel for bottom elements, smoothstep progress written to `--ecr-p`, rAF-throttled passive scroll/resize, MutationObserver, font-ready recheck); root class `ecr-scroll`; simplified `revealDelay()` to `--ecr-delay`.
- `client/src/pages/Home.css` - added footer theme variables in `.ecr` and `html.dark .ecr`; dark home variables now reference app `--ec-*` tokens; `.ecr.ecr-scroll [data-reveal]` uses `opacity`/`translate`/`scale` driven by `--ecr-p` (leaves `transform` free for card hover lifts); footer backgrounds/text/links use footer variables; reduced-motion overrides update `translate`/`scale` and remove stale `.ecr-in` selectors.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-27 - Explore, guide reader and profile redesign (PDF pages 9-20)

### Overall summary
- Redesigned Explore, the guide/reader and Profile to follow the supplied EatCode redesign PDF while keeping Explore's existing catalogue/list layout (not the PDF card grid) and keeping the reader sidebar collapsible/resizable with its mobile drawer, keyboard shortcuts and persisted width.
- Explore now has the editorial header (breadcrumb, LEARNING LIBRARY kicker, gradient "Explore tracks" headline), an at-a-glance stats card (learning paths / resources / in progress), a search field with Search button, consolidated Browse-the-library toolbar with sort + filter pills, and richer catalogue rows (track mark, kind chip, metrics, semantic difficulty counts, progress bar, View track CTA) with matching skeleton and empty states. Existing search, `/` shortcut, filters, sort, progress and API logic are unchanged.
- Guide/reader: sidebar is now a bordered card with TRACK label, title/meta, gradient progress bar, contained search field and numbered accordion groups; active lesson uses a blue outline while preserving one-click choose, done/bookmark controls, resize handle and collapse pills. Article header now has an Inter display title with gradient accent on "vs" comparisons, Save + Mark complete text buttons, reading-time/lesson/tag chips, an "In one line" blue summary callout built from the guide description, blue left-bar key-term blockquotes, and a right-rail reading-time/lesson card (TOC/rail still hidden below 1400px). Prev/next links are redesigned as titled cards.
- Profile refinements: gradient amber-pink-purple avatar, tinted "Keep your momentum" panel with bright blue CTA in dark mode, blue-outlined Up next card with full-width solid "Solve now ->" button, neutral streak pill (accent when active), semantic difficulty text/mastery bars/pill tags, and a 6-month Daily activity calendar (182 days) with right-aligned total ("solved in 6 months") and summary line matching the PDF. All existing data fetching, routes and completion logic are preserved; no API/schema changes.
- Verification: `npx vite build` passed in the worktree. ESLint on touched files reports only the pre-existing repo issues (unused React imports, missing prop-types validation, hook dependency warnings); no new unused variables remain. Theme behavior checked in CSS for light/dark tokens; no browser UI testing performed. Local-only branch `feat/explore-reader-profile-redesign`, no push/deploy.

### Code summary
- `client/src/pages/Topics.jsx` - Explore header, stats, search form, toolbar, row mark/kind/CTA markup; preserves existing fetching/filter/sort/shortcut logic.
- `client/src/pages/Explore.css` - new scoped Explore styles (header, gradient headline, stats card, search, toolbar, rows, skeleton, empty state, responsive + reduced motion).
- `client/src/components/TrackDocs.jsx` - reader sidebar card markup/classes, numbered groups, active outline, gradient progress, icon/action classes, redesigned pager; collapse/resize/mobile/shortcut behavior untouched.
- `client/src/components/TrackDocs.css` - scoped reader layout/sidebar/pager styles with light/dark tokens and legacy-override handling.
- `client/src/components/ArticleView.jsx` - reading-time/title-split memos, Save/Mark complete buttons, meta chips, "In one line" callout, rail reading-time/lesson card; receives lessonIndex/lessonTotal from TrackDocs.
- `client/src/components/ArticleView.css` - scoped article header, gradient title accent, action buttons, chips, summary callout, key-term blockquotes, TOC rail and rail card styles.
- `client/src/components/DashBoard.jsx` - streak class, semantic difficulty helpers/bars/pills, Up next card markup, 6-month activity calendar with summary/total layout, list link/tag markup.
- `client/src/pages/Profile.css` - gradient avatar, momentum panel, dark primary CTA, Up next outline/solid button, streak pill, activity body/total/summary, difficulty pills/mastery fills, responsive updates.
- `client/src/pages/Profile.jsx` - momentum star glyph.
- `SUMMARY.md`, `CODE_SUMMARY.md` - change log.

## 2026-12-27 - Explore switched to PDF card grid with pagination

### Overall summary
- Replaced the Explore catalogue list with the PDF pages 9-10 card grid: 3-column responsive track cards (4 per page) showing soft-blue icon mark, category pill (Problem solving / AI / Architecture / Cloud & DevOps / Security / Database), title, description, topic/problem/guide counts, semantic difficulty pills, progress bar + percent for signed-in users, and "View track ->" CTA.
- Added pagination footer ("Showing 1-4 of 7 paths", Prev / numbered pages / Next) with page resets on search, filter and sort changes; existing search, `/` shortcut, filters, sort, loading and empty states are preserved. Skeleton now mirrors card cards. Light/dark styles match PDF (bright blue active pills/buttons in dark mode).

### Code summary
- `client/src/pages/Topics.jsx` - category mapping, page state/slicing helpers, card grid markup, pagination controls, card skeleton.
- `client/src/pages/Explore.css` - card grid/card/progress/pagination styles, dark accent states, responsive breakpoints, reduced motion.
- Verification: `npx vite build` passed; local Vite dev server on http://localhost:5173 hot-reloaded the changes.

## 2026-12-27 - Fix HTML colour tokens and save/complete redirect

### Overall summary
- HTML-format articles (e.g. "Phase 9 cheat sheet") now render leftover `++orange:...++` / `==colour:...==` authoring markers as coloured ink/highlight spans instead of showing the raw markers; code and preformatted blocks are left untouched.
- Save and Mark complete no longer bounce signed-in readers to the homepage. Expired/invalid sessions are now detected and cleared: an expired persisted JWT is ignored at startup, and any 401 (or missing user id) clears the stale Redux/storage session and sends the reader to `/login` with a short "Session expired" notice instead of letting Login redirect back to `/`.
- After logging in from that redirect, the reader is returned to the guide/problem they were on.

### Code summary
- `client/src/utils/remarkColorText.js` - exported shared `splitColorTokens` tokenizer; remark plugin now builds nodes from it.
- `client/src/components/MarkdownContent.jsx` - HTML article conversion renders colour tokens in text nodes as `<span class="ink-*">` / `<mark class="hl-*">`, skipping `pre`/`code`.
- `client/src/store/userSlice.jsx` - clears stored auth when the persisted JWT is expired; added storage cleanup helper.
- `client/src/components/ArticleView.jsx`, `TrackDocs.jsx`, `CodeEditor.jsx` - `goToLogin` dispatches `logOut()`, passes `state.from`, and surfaces expired-session/save-failure toasts.
- `client/src/pages/Login.jsx` - redirects back to `state.from` after login when present.
- Verification: `npx vite build` passed; tokenizer and markdown-to-HTML checks passed; local client/API respond 200.

## 2026-12-27 - Redesign About/Contact and reader hierarchy rail

### Overall summary
- Redesigned the About page to match the EatCode redesign reference: blue "About EatCode" eyebrow, "Practice DSA the way interviews test it." heading with gradient accent, lead copy, primary/secondary actions, three "How it works" cards with icon chips and arrow links, and a real-data stats strip (curated problems, tracks, in-browser Java editor).
- Redesigned the Contact page: "Get in touch" hero, contact cards for email / phone / GitHub, reply-time note, and a "Send a message" form card that keeps the existing mailto workflow with inline email validation and a success state with a "Send another message" action.
- Added a guide hierarchy (Track / Topic / Guide) to the reader. On desktop it sits above the sidebar card inside the same sticky left rail so the space above the sidebar is never empty while scrolling; when the sidebar is collapsed or on smaller screens the breadcrumb moves inline above the article.
- About/Contact now get full-width route wrappers without the old `container p-4` padding.

### Code summary
- `client/src/pages/InfoPages.css` - new scoped styles for `.ec-info-page` (light warm-paper + app dark palette, gradient display text, cards, buttons, form fields, responsive + reduced motion).
- `client/src/pages/About.jsx` - rewritten with icon cards, CTA links and live problem/track counts via `fetchTracks` / `fetchTopicSummaries` (fallback 131 / 10).
- `client/src/pages/Contact.jsx` - rewritten with contact rows, inline-validated form, mailto submit and thank-you state.
- `client/src/App.jsx` - `isInfoPage` route wrapper (`ec-info-route`) for `/about` and `/contact`.
- `client/src/components/TrackDocs.jsx` - added `ec-rd-rail` wrapper (hierarchy + sidebar), `ec-rd-hierarchy` breadcrumb, inline breadcrumb for mobile/collapsed; imported `trackSlug`.
- `client/src/components/TrackDocs.css` - sticky rail styling; sidebar card now flexes inside the rail; breadcrumb typography and mobile/collapsed display rules.
- Verification: `npx vite build` passed (1069 modules); local client/API render 200; dev server hot-reloaded.

## 2026-12-27 - Keep reader hierarchy on one line within sidebar width

### Overall summary
- Fixed the reader hierarchy wrapping onto two lines above the sidebar. In the desktop rail it now stays on a single line constrained to the sidebar width; track, topic and guide labels ellipsize cleanly and reveal more text as the sidebar is resized wider. Full labels are available on hover via `title` tooltips. Mobile/collapsed inline breadcrumb still wraps freely.

### Code summary
- `client/src/components/TrackDocs.jsx` - added `title` attributes on the topic and guide hierarchy segments.
- `client/src/components/TrackDocs.css` - desktop rail hierarchy is nowrap with `text-overflow: ellipsis`, max-width caps per segment and flex sizing so the current guide takes the remaining width.
- Verification: `npx vite build` passed.
