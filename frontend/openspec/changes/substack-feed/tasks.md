# Tasks

## 0. Manual content review (decided; see 0.9 for the rules)

For each item, look at the post on the blog and pick one option:
**Convert** (the spec's default)
**Link out** (replace with a short note and a link to that part of the blog post) 
**Remove** (drop it from the Substack copy)
**Image** (render to PNG; tables only).

Write your choice at the end of the line, e.g. `→ Link out`. Once every item is decided, do 0.9 to update the spec with the choices.

### Mermaid diagrams (2)

- [x] 0.1 `posts/collaborative-remote-planning-tool.md:41`: a `flowchart LR` showing how planning splits into top-down and bottom-up. It uses Font Awesome icons (`fa:fa-arrow-down`, `fa:fa-arrow-up`), which mermaid-cli won't draw without the icon font. The PNG would show the labels without the arrows, or as literal text. Check whether the diagram still makes sense without the icons, or whether the paragraph right after it already explains it. Options: Convert (and drop the icons) / Link out / Remove. -> Image (let me know if I need to manually render this myself)
- [x] 0.2 `posts/graph-theory-of-org-comms.md:55`: an `xychart-beta` line chart, "Communication Channel Growth". The next paragraph talks about "the horizontal-looking line at the bottom", so the chart is needed to follow the text. Options: Convert / Link out (the paragraph would then need the link to make sense). -> Image (let me know if I need to generate it).

### Math (8 block equations, 0 inline)

- [x] 0.3 `posts/graph-theory-of-org-comms.md:47`: one block equation, `E_K(n) = \frac{n(n-1)} 2`. It's simple enough to write as plain text (`E(n) = n(n-1)/2`) if a PNG feels heavy. Options: Convert (PNG) / write it as plain text / Link out. -> Write in bold plain text.
- [x] 0.4 `posts/language-of-mathematics.md:42–136`: 7 block equations, including `\begin{align}` multi-line blocks and a made-up `@` operator. The whole post is about mathematical notation, so this is the riskiest post. Check whether 7 equation images in a row read well in a Substack email. Options: Convert all / link out the whole post (a short teaser in Substack plus "read on the blog") / Remove the post from the Substack mirror. -> Images (let me know if I need to generate them)
- [x] 0.5 Dollar amounts misread as math. **Confirmed by the pipeline (task 2.3): only `posts/what-how-negotiation.md:65–66` is affected.** "$100 increase when the apartment around the corner is $…" gets parsed as an equation, and **the live blog has the same bug** (it shows as KaTeX there). The other posts I suspected (`daily-journaling-report-3`, `foundations-of-project-management-part1`, `gen-ai-thoughts-2025-06-11`, `nostalgia-for-mathematics`) are fine. Options: escape the dollar signs as `\$` in the post (fixes both the blog and Substack) / leave as is. -> Escape the dollar signs

### Tables → lists (22 tables in 13 posts; originally miscounted as 26)

Each body row becomes one list item, `Header: value; Header: value; …`, followed by "View the original table at …". That works for 2-column tables. With 7 columns it gives very long list items.

- [x] 0.6 **Wide tables (7 columns, 9–10 rows). These are the strongest case for Link out or Image:**
  - `posts/engineering-portfolio-management-part2.md:62` (Product Definition / Physical Realization / Technical Requirements / …)
  - `posts/engineering-portfolio-management-part3.md:43` (Process description / Skill required to produce / Production Facilities / …)
  - `posts/engineering-portfolio-management-part3.md:66` (Process description / Skill required to operate / Infrastructure / …)
  Options: Link out / Image / Convert. -> Image with a link out
- [x] 0.7 **Medium tables (3–4 columns), where values are compared across columns. As a list, readers can't compare down a column:**
  - `posts/engineering-portfolio-management-part4.md:42` and `:55` (Area / Best / Worst / Ratio, numbers to compare)
  - `posts/engineering-portfolio-management-part5.md:42` (Agile vs. Plan-driven strengths, has `<br/>` in a header) and `:64` (Gated System vs. Agile)
  - `posts/foundations-of-project-management-part2.md:56` (the same Agile vs. Plan-driven table, `<br/>` in the header)
  - `posts/daily-journaling-report-2.md:72` (System / Notes / Conclusion)
  - `posts/foundations-of-project-management-part4.md:32` and `:54` (Level / Name / Description)
  - `posts/startup-2025-kickoff.md:57` (Milestone / Description / Target MAU)
  - `posts/daily-journaling-report-3.md:51` (the price table inside `<details>`, see 0.8)
  Options per table: Convert / Image / Link out. -> Image with a link out
- [x] 0.8 **Two-column "term: definition" tables. These read naturally as lists, so Convert is probably fine. Check them quickly:**
  - `posts/daily-journaling-report-2.md:110` (Term / Definition/Use)
  - `posts/engineering-portfolio-management-part2.md:38`, `:83`; `posts/engineering-portfolio-management-part3.md:25` (Level / Description)
  - `posts/engineering-portfolio-management-part4.md:110` (Review / Criteria Examples)
  - `posts/foundations-of-project-management-part3.md:30` (Process Group / Description)
  - `posts/hammer-arch-pattern.md:26` (Layer / Responsibilities)
  - `posts/multiple-intelligences-and-growth-mindset.md:36` (Intelligence / Description)
  - `posts/startup-2025-rfds.md:85` (Metadata / Description)
  Options: Convert / Link out. -> Image with a link out

### `<details>` sections (5, all long)

If expanded, these show up in full in the Substack post and the email. On the blog, readers have to click to open them. They're 56–290 lines long, so expanding them would make those posts much longer.

- [x] 0.8a `posts/consuming-books.md:73` "Example of a Lit Note": **290 lines** of code block. Options: Expand / Link out / Remove. -> Link out
- [x] 0.8b `posts/daily-journaling-report-3.md:36` "Journal Excerpt - Investment ROI": 56 lines, a blockquote with headings and a nested price table (see 0.5 and 0.7). Options: Expand / Link out / Remove. -> Link out
- [x] 0.8c `posts/gen-ai-development-1.md:195` "Raw project notes [click to expand]": 118 lines. The summary text ("click to expand") is wrong if the section is expanded. Options: Expand (and drop "[click to expand]") / Link out / Remove. -> Link out
- [x] 0.8d `posts/gen-ai-development-2.md:49` "Initial CLAUDE_PLAN.md": 146 lines. Options: Expand / Link out / Remove. -> Link out
- [x] 0.8e `posts/gen-ai-development-2.md:245` "Simple YAML CMS": **271 lines**. Options: Expand / Link out / Remove. -> Link out

### Decide how overrides work and update the spec

- [x] 0.9 Based on 0.1–0.8e, choose how exceptions are expressed, then update `specs/syndicated-post-rendering/spec.md` (and design D3/D5) before starting group 2. Possible approaches:
  - **(a) One rule per type of content**, e.g. "every `<details>` → Link out", "tables with more than 3 columns → Link out". Nothing needs marking in the posts.
  - **(b) Front matter override per post**, e.g. `substack: { details: link, tables: convert }`, or `substack: exclude` to leave a post out of the feed.
  - **(c) A marker per block in the markdown**, e.g. an HTML comment `<!-- substack: link -->` right before a table or `<details>`. This gives the most control but adds syntax the checker has to allow.
  **Rules**
  + Mermaid: Generated PNGs
  + Math: inline is written in bold text
  + Math: multi-line blocks are generated PNGs
  + Tables: Generated PNG with linkout
  + <details>: link out
  Link out needs something to link to. **Nothing on the blog has an id today**: built pages show `<h2>` with no `id`, and mdsvex has no slug plugin. Options: link to the top of the post (no site change), or add `rehype-slug` to `mdsvex.config.js` so headings get ids and link to the nearest heading (a small site change, outside the current scope; it also gives the blog linkable headings). Verify that `openspec validate substack-feed --strict` passes after the spec update.
  -> Add `rehype-slug` for linkable headers.

### Images (16 posts, little risk)

- [ ] 0.10 On the phase-1 preview page (`/substack/<slug>`, on staging or a local `APP_ENV=staging` build), check a couple of image posts (e.g. `consuming-books`, `collaborative-remote-planning-tool`). Images load from `blog-images.flinnlab.com`, not `-dev`, and alt text is present. Nothing to decide unless something looks wrong.

## 1. Setup

- [x] 1.1 Add dev dependencies `unified`, `remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-stringify`, `gray-matter`, `fast-xml-parser` (tests only). Check whether `unist-util-visit` and `remark-math@3` work alongside remark-parse v11; upgrade `remark-math` only inside the syndication pipeline if needed. Verify `npm ci && npm run build` still succeeds and the site's post rendering is unchanged.
- [x] 1.2 Create `src/lib/syndication/` with `index.js` exporting `renderSyndicatedPost(source, { slug, siteOrigin, imageOrigin, file })`. It returns `{ html, metadata }` and imports nothing from `$lib`, `$app` or `$env`. Verify `node -e "import('./src/lib/syndication/index.js')"` loads with no errors.
- [x] 1.3 Add `src/lib/syndication/origins.js`, which reads `PUBLIC_SITE` and `PUBLIC_IMAGESOURCE` from `.env.production` whatever `APP_ENV` is. Verify it returns `https://joseph.flinnlab.com` and `https://blog-images.flinnlab.com` under `APP_ENV=development`.

## 2. Core pipeline (phase 1)

- [x] 2.1 Add `tests/test-syndication.js` (in the style of `test-links.js`, exits non-zero on failure) and the `npm run test:syndication` script. Add it to `task test:frontend:all` in `Taskfile.yml`. Verify an empty test file runs and passes in `task test:frontend:all`.
- [x] 2.2 Implement the source pre-pass: remove front matter, remove `<script>` blocks, and turn `<Mermaid>…</Mermaid>` into a ```` ```mermaid ```` fence. Verify with a test that `graph-theory-of-org-comms.md` produces no `<script>` or `import Mermaid` text and does contain a `mermaid` code block.
- [x] 2.3 Connect the base unified pipeline (parse → gfm → math → rehype → stringify) so it emits plain semantic HTML. Until phase 2, math and Mermaid stay as `<pre><code>`. Verify with a test that every post renders and that headings, lists, blockquotes, code and emphasis come through.
- [x] 2.4 Implement the rehype URL rewrite for root-relative `img[src]` → image origin and `a[href]` → site origin, leaving absolute, `mailto:` and `#` links alone. Verify with tests matching the spec scenarios (`/posts/0095/consumed-book.jpg`, `/posts/e2m-st-addiction`, an external link), run under `APP_ENV=development`.
- [x] 2.5 Escape the dollar amounts in `posts/what-how-negotiation.md:65–66` as `\$` (review item 0.5). Verify that the built blog page `build/posts/what-how-negotiation.html` shows the text with dollar signs and no KaTeX markup, and that the pipeline finds no inline math in that post.
- [x] 2.6 Turn inline math into `<strong>` with the LaTeX source (no dollar signs), and make the test print a yellow warning listing every inline math expression across all posts (file and text). Verify with the `$f(n)$` fixture giving `<strong>f(n)</strong>` in its paragraph, and that after 2.5 the warning lists nothing.
- [x] 2.7 Implement the cleanup plugin that removes `class` and `style` attributes and `script`/`style` elements. Verify with a test that no post's HTML matches `class=`, `style=`, `<script` or `<style`.
- [x] 2.8 Implement the canonical footer. Verify with a test that the last element for `learning-through-writing` links to `https://joseph.flinnlab.com/posts/learning-through-writing`.
- [x] 2.9 Implement the unsupported-content check (allow-list over `html` nodes, raising `SyndicationError` with file and construct). Verify with tests that a `<Chart data={x} />` fixture fails and names `Chart`, that `<app>` inside a fenced block passes, and that all 100 current posts pass.

## 3. Feed and preview routes (phase 1)

- [x] 3.1 Add `src/routes/api/substack.xml/+server.js`: prerendered, `xmlns:content`, every post newest first, item fields as in the spec, CDATA with `]]>` splitting. Add `/api/substack.xml` to `prerender.entries` in `svelte.config.js`. Verify that `APP_ENV=production npm run build` produces `build/api/substack.xml` and that the test parses it with `fast-xml-parser`, with item count equal to the number of posts, the first item being the newest post, and a `]]>` fixture surviving the round trip.
- [x] 3.2 Verify `/api/rss.xml` is unchanged by diffing `build/api/rss.xml` against a build of `main` (ignoring the copyright year).
- [x] 3.3 Add `src/routes/substack/[slug]/` (`+page.server.js` with `prerender = true` and `entries()` listing every slug, and `+page.svelte` rendering `{@html}` in a `prose` container with a "Copy HTML" button and `<meta name="robots" content="noindex">`). Return a 404 for unknown slugs. Verify that `build/substack/<slug>.html` exists for every post (the site builds pages as `<slug>.html`), that its article HTML is identical to the feed's `content:encoded` in a test, that `npm run dev` gives a 404 at `/substack/does-not-exist`, and that `siteNav` has no `/substack` entry.
- [x] 3.4 Document the feed and preview URLs, and what's still pending (block math and diagrams shown as code, tables as HTML, `<details>` shown in full), in `frontend/README.md`. Update it when phase 2 lands. Verify the documented URLs load in `npm run preview`.
- [x] 3.5 Make the preview pages staging-only: with `APP_ENV=production` the route sets `prerender = false` and `load` throws a 404; other builds are unchanged. The preview test skips when `build/substack/` is absent. Update README, AGENTS.md, design and spec. Verified: the production build succeeds with no `build/substack/` (62/62 tests pass, preview check skipped); served as plain static files with SPA fallback, `/substack/consuming-books` shows the site's 404 page while `/posts/consuming-books` and `/api/substack.xml` load; the staging build writes 100 preview pages and 63/63 tests pass; `test:links` passes.
- [x] 3.6 Add `SUBSTACK_FEED` (`full` = unset = every post; `minimal` = the six `MINIMAL_FEED_SLUGS` in `src/lib/syndication/feed-selection.js`; anything else fails the build), read by `/api/substack.xml`. Minimal posts: `engineering-portfolio-management-part3` (tables), `language-of-mathematics` (block math), `graph-theory-of-org-comms` (Mermaid xychart + equation), `collaborative-remote-planning-tool` (Mermaid flowchart), `consuming-books` (`<details>`), `high-performing-team-building-blocks` (ordinary). Tests cover the values, the list (6 existing posts, newest first, a missing slug throws) and feature coverage (including both Mermaid types), and the built-feed checks follow the mode. Verified: `minimal` builds 6 items (65/65 pass), `full` and unset build identical 100-item feeds (65/65 pass), `SUBSTACK_FEED=mini` fails the build naming the allowed values, `test:links` passes.

## 4. Phase 1 trial import

- [ ] 4.1 Deploy, then import `https://joseph.flinnlab.com/api/substack.xml` into a throwaway Substack publication. Review `consuming-books`, a post with a table, `collaborative-remote-planning-tool` and one image-heavy post. Record in this change's design.md whether re-importing creates duplicates, whether images are re-hosted, and any elements Substack mangles, and file fixes as new tasks.

## 5. Heading ids and link-outs (phase 2)

- [x] 5.1 Add `rehype-slug` to `mdsvex.config.js`, in a version that works with mdsvex's unified setup. Verify that `build/posts/consuming-books.html` has `id="zettelkasten-method-my-flavor"`, and that a before/after diff of all built post pages (hashes masked) shows only added `id` attributes on headings.
- [x] 5.2 In the pipeline, slug the headings in order with `github-slugger` (one slugger per post) and record the nearest heading before each table and `<details>` node. Expose it as a helper the link-out plugins use. Verify with fixtures for duplicate headings (`notes`, `notes-1`) and for an element before any heading (no fragment).
- [x] 5.3 Replace each `<details>` block and its contents with one paragraph: the summary in italics (trailing `[…]` hint dropped), then a link to the section on the blog. Verify with tests: `consuming-books` links to `…/posts/consuming-books#zettelkasten-method-my-flavor` and has none of the lit-note contents; `gen-ai-development-1` shows "Raw project notes" without "[click to expand]"; no post contains `<details` or `<summary`.
- [x] 5.4 Add the post-build parity test (D8): every link-out fragment in `build/api/substack.xml` exists as an `id` on that post's built blog page. Verify that it passes, and that it fails if a fixture fragment is changed.

## 6. Block math images (phase 2)

- [x] 6.1 Add dev dependencies `mathjax-full` (or `@mathjax/src`) and `@resvg/resvg-js`. Add `scripts/syndication-assets.js` with the `npm run syndication:assets` script. It collects block math nodes from every post, hashes `kind|source|RENDER_VERSION`, and writes missing `data/images/syndication/<hash>.png` (scale 3, white background). Verify the first run creates 8 PNGs (7 in `language-of-mathematics`, 1 in `graph-theory-of-org-comms`) and that a second run changes nothing (`git status` clean).
- [x] 6.2 Add the `assetsDir` option and an `assets` list (hash, kind, path) to the `renderSyndicatedPost` result. Replace block math with a paragraph holding `<img src="<imageOrigin>/syndication/<hash>.png" alt="<latex>">`. Throw a `SyndicationError` naming the post and path when the PNG is missing. Verify with tests for the block image, the single-line `E_K(n)` equation being an image, and the missing-asset error (temporary assetsDir with no files).
- [x] 6.3 Look at the equations on `/substack/language-of-mathematics` and `/substack/graph-theory-of-org-comms` in `npm run preview`, including the multi-line `align` blocks. Verify by screenshot that they're sharp and readable at about 600px wide.

## 7. Mermaid and table images (phase 2)

- [x] 7.1 Add `@mermaid-js/mermaid-cli` and `puppeteer-core` as dev dependencies (`frontend/.puppeteerrc.cjs` with `skipDownload: true` is already in place, so `npm ci` downloads no Chrome). Add a Chromium lookup shared by the Mermaid and table renderers: `PUPPETEER_EXECUTABLE_PATH` if set, else `chromium`, `chromium-browser`, `google-chrome` or `google-chrome-stable` on `PATH`, else the standard macOS Chrome location. If none is found, fail with a message saying what to install or set. No Nix dev shell is needed. Verify that the lookup finds the system Chromium here, that an empty `PATH` fixture gives the clear error, and that `npx mmdc -p <config> -i <fixture>.mmd -o <scratch>/out.png` works with the found binary. (Checked 2027-01-01: system Chromium 159 works with puppeteer-core 26 and mermaid-cli 12 using `--no-sandbox`.)
- [x] 7.2 Extend `syndication:assets` to render Mermaid fences (white background, scale 2). Set an xychart plot palette with strong contrast: in the default theme, the second line in `graph-theory-of-org-comms` is faint lavender and barely visible, and the paragraph after it refers to that line. Font Awesome `fa:` icons render as arrows with mermaid-cli 12, so keep them. Verify by looking at both PNGs (both lines clearly visible, arrows present) and that a second run changes nothing.
- [x] 7.3 Replace Mermaid code nodes in the pipeline with hosted `<img>`, using the same missing-asset error. Verify that `graph-theory-of-org-comms` has an image with no Mermaid source text, and that editing a fixture diagram changes its URL.
- [x] 7.4 Extend `syndication:assets` to render every table: build a standalone HTML page from the table's mdast (plain CSS, header row shaded, about 1100px wide) and screenshot it with Puppeteer at scale 2, cropped to the table. Verify 20 table PNGs are created: 22 tables, minus the one inside `daily-journaling-report-3`'s `<details>` (that section links out), and `foundations-of-project-management-part2` shares an identical table, and so its PNG, with `engineering-portfolio-management-part5`, the 7-column tables aren't cut off, and a second run changes nothing.
- [x] 7.5 Replace each table in the pipeline with its image, with `alt` holding the rows as `Header: value; …` text, followed by a "View the table on the blog" paragraph linking to the section (5.2). Verify with tests: no post contains `<table`; the `A|B / 1|2` fixture gives alt containing `A: 1; B: 2`; the link points to the nearest heading; editing a cell changes the URL.
- [ ] 7.6 Commit the generated PNGs and run `task deploy:data:production`. Verify that each `https://blog-images.flinnlab.com/syndication/<hash>.png` the feed references returns HTTP 200 (script it in the test with an opt-in `--check-remote` flag).

## 8. Integration and docs

- [ ] 8.1 Run `task test:frontend:all` and `task build:frontend:production` from a clean checkout. Verify both pass and that CI (`ci.yml`) is green on the PR.
- [ ] 8.2 Import the feed into the throwaway Substack publication again. Check the math, Mermaid, table and `<details>` posts, and click a few link-outs to confirm they land on the right heading. Verify by reviewing those posts in Substack, and record any fixes as new tasks.
- [x] 8.3 Add a "Mirroring a new post to Substack" checklist to `frontend/AGENTS.md`: write the post (keep inline math simple, escape dollar amounts as `\$`) → `npm run syndication:assets` if it has tables, block math or diagrams → commit the PNGs → `task deploy:data:production` → merge/deploy → check `/substack/<slug>` → import again or paste into Substack (choose email on/off). Verify by following it for one existing post.

## Workflow follow-up

- Do the real import into the production Substack publication after 8.2 signs off.
- Archive the change once it's implemented and reviewed (`openspec archive substack-feed`), and check that `openspec/specs/substack-feed/`, `openspec/specs/syndicated-post-rendering/` and `openspec/specs/post-heading-anchors/` are created.
