# Tasks

## 0. Manual content review (decide before implementing 2.5, 2.6, 5 and 6)

For each item, look at the post on the blog and pick one option:
**Convert** (the spec's default) / **Link out** (replace with a short note and a link to that part of the blog post) / **Remove** (drop it from the Substack copy) / **Image** (render to PNG; tables only).
Write your choice at the end of the line, e.g. `→ Link out`. Once every item is decided, do 0.9 to update the spec with the choices.

### Mermaid diagrams (2)

- [ ] 0.1 `posts/collaborative-remote-planning-tool.md:41`: a `flowchart LR` showing how planning splits into top-down and bottom-up. It uses Font Awesome icons (`fa:fa-arrow-down`, `fa:fa-arrow-up`), which mermaid-cli won't draw without the icon font. The PNG would show the labels without the arrows, or as literal text. Check whether the diagram still makes sense without the icons, or whether the paragraph right after it already explains it. Options: Convert (and drop the icons) / Link out / Remove.
- [ ] 0.2 `posts/graph-theory-of-org-comms.md:55`: an `xychart-beta` line chart, "Communication Channel Growth". The next paragraph talks about "the horizontal-looking line at the bottom", so the chart is needed to follow the text. Options: Convert / Link out (the paragraph would then need the link to make sense).

### Math (8 block equations, 0 inline)

- [ ] 0.3 `posts/graph-theory-of-org-comms.md:47`: one block equation, `E_K(n) = \frac{n(n-1)} 2`. It's simple enough to write as plain text (`E(n) = n(n-1)/2`) if a PNG feels heavy. Options: Convert (PNG) / write it as plain text / Link out.
- [ ] 0.4 `posts/language-of-mathematics.md:42–136`: 7 block equations, including `\begin{align}` multi-line blocks and a made-up `@` operator. The whole post is about mathematical notation, so this is the riskiest post. Check whether 7 equation images in a row read well in a Substack email. Options: Convert all / link out the whole post (a short teaser in Substack plus "read on the blog") / Remove the post from the Substack mirror.
- [ ] 0.5 Dollar amounts misread as math. **Confirmed by the pipeline (task 2.3): only `posts/what-how-negotiation.md:65–66` is affected.** "$100 increase when the apartment around the corner is $…" gets parsed as an equation, and **the live blog has the same bug** (it shows as KaTeX there). The other posts I suspected (`daily-journaling-report-3`, `foundations-of-project-management-part1`, `gen-ai-thoughts-2025-06-11`, `nostalgia-for-mathematics`) are fine. Options: escape the dollar signs as `\$` in the post (fixes both the blog and Substack) / leave as is.

### Tables → lists (26 tables in 15 posts)

Each body row becomes one list item, `Header: value; Header: value; …`, followed by "View the original table at …". That works for 2-column tables. With 7 columns it gives very long list items.

- [ ] 0.6 **Wide tables (7 columns, 9–10 rows). These are the strongest case for Link out or Image:**
  - `posts/engineering-portfolio-management-part2.md:62` (Product Definition / Physical Realization / Technical Requirements / …)
  - `posts/engineering-portfolio-management-part3.md:43` (Process description / Skill required to produce / Production Facilities / …)
  - `posts/engineering-portfolio-management-part3.md:66` (Process description / Skill required to operate / Infrastructure / …)
  Options: Link out / Image / Convert.
- [ ] 0.7 **Medium tables (3–4 columns), where values are compared across columns. As a list, readers can't compare down a column:**
  - `posts/engineering-portfolio-management-part4.md:42` and `:55` (Area / Best / Worst / Ratio, numbers to compare)
  - `posts/engineering-portfolio-management-part5.md:42` (Agile vs. Plan-driven strengths, has `<br/>` in a header) and `:64` (Gated System vs. Agile)
  - `posts/foundations-of-project-management-part2.md:56` (the same Agile vs. Plan-driven table, `<br/>` in the header)
  - `posts/daily-journaling-report-2.md:72` (System / Notes / Conclusion)
  - `posts/foundations-of-project-management-part4.md:32` and `:54` (Level / Name / Description)
  - `posts/startup-2025-kickoff.md:57` (Milestone / Description / Target MAU)
  - `posts/daily-journaling-report-3.md:51` (the price table inside `<details>`, see 0.8)
  Options per table: Convert / Image / Link out.
- [ ] 0.8 **Two-column "term: definition" tables. These read naturally as lists, so Convert is probably fine. Check them quickly:**
  - `posts/daily-journaling-report-2.md:110` (Term / Definition/Use)
  - `posts/engineering-portfolio-management-part2.md:38`, `:83`; `posts/engineering-portfolio-management-part3.md:25` (Level / Description)
  - `posts/engineering-portfolio-management-part4.md:110` (Review / Criteria Examples)
  - `posts/foundations-of-project-management-part3.md:30` (Process Group / Description)
  - `posts/hammer-arch-pattern.md:26` (Layer / Responsibilities)
  - `posts/multiple-intelligences-and-growth-mindset.md:36` (Intelligence / Description)
  - `posts/startup-2025-rfds.md:85` (Metadata / Description)
  Options: Convert / Link out.

### `<details>` sections (5, all long)

If expanded, these show up in full in the Substack post and the email. On the blog, readers have to click to open them. They're 56–290 lines long, so expanding them would make those posts much longer.

- [ ] 0.8a `posts/consuming-books.md:73` "Example of a Lit Note": **290 lines** of code block. Options: Expand / Link out / Remove.
- [ ] 0.8b `posts/daily-journaling-report-3.md:36` "Journal Excerpt - Investment ROI": 56 lines, a blockquote with headings and a nested price table (see 0.5 and 0.7). Options: Expand / Link out / Remove.
- [ ] 0.8c `posts/gen-ai-development-1.md:195` "Raw project notes [click to expand]": 118 lines. The summary text ("click to expand") is wrong if the section is expanded. Options: Expand (and drop "[click to expand]") / Link out / Remove.
- [ ] 0.8d `posts/gen-ai-development-2.md:49` "Initial CLAUDE_PLAN.md": 146 lines. Options: Expand / Link out / Remove.
- [ ] 0.8e `posts/gen-ai-development-2.md:245` "Simple YAML CMS": **271 lines**. Options: Expand / Link out / Remove.

### Decide how overrides work and update the spec

- [ ] 0.9 Based on 0.1–0.8e, choose how exceptions are expressed, then update `specs/syndicated-post-rendering/spec.md` (and design D3/D5) before starting group 2. Possible approaches:
  - **(a) One rule per type of content**, e.g. "every `<details>` → Link out", "tables with more than 3 columns → Link out". Nothing needs marking in the posts.
  - **(b) Front matter override per post**, e.g. `substack: { details: link, tables: convert }`, or `substack: exclude` to leave a post out of the feed.
  - **(c) A marker per block in the markdown**, e.g. an HTML comment `<!-- substack: link -->` right before a table or `<details>`. This gives the most control but adds syntax the checker has to allow.
  Link out needs something to link to. **Nothing on the blog has an id today**: built pages show `<h2>` with no `id`, and mdsvex has no slug plugin. Options: link to the top of the post (no site change), or add `rehype-slug` to `mdsvex.config.js` so headings get ids and link to the nearest heading (a small site change, outside the current scope; it also gives the blog linkable headings). Verify that `openspec validate substack-feed --strict` passes after the spec update.

### Images (16 posts, little risk)

- [ ] 0.10 On the phase-1 preview page (`/substack/<slug>`), check a couple of image posts (e.g. `consuming-books`, `collaborative-remote-planning-tool`). Images load from `blog-images.flinnlab.com`, not `-dev`, and alt text is present. Nothing to decide unless something looks wrong.

## 1. Setup

- [x] 1.1 Add dev dependencies `unified`, `remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-stringify`, `gray-matter`, `fast-xml-parser` (tests only). Check whether `unist-util-visit` and `remark-math@3` work alongside remark-parse v11; upgrade `remark-math` only inside the syndication pipeline if needed. Verify `npm ci && npm run build` still succeeds and the site's post rendering is unchanged.
- [x] 1.2 Create `src/lib/syndication/` with `index.js` exporting `renderSyndicatedPost(source, { slug, siteOrigin, imageOrigin, file })`. It returns `{ html, metadata }` and imports nothing from `$lib`, `$app` or `$env`. Verify `node -e "import('./src/lib/syndication/index.js')"` loads with no errors.
- [x] 1.3 Add `src/lib/syndication/origins.js`, which reads `PUBLIC_SITE` and `PUBLIC_IMAGESOURCE` from `.env.production` whatever `APP_ENV` is. Verify it returns `https://joseph.flinnlab.com` and `https://blog-images.flinnlab.com` under `APP_ENV=development`.

## 2. Core pipeline (phase 1)

- [x] 2.1 Add `tests/test-syndication.js` (in the style of `test-links.js`, exits non-zero on failure) and the `npm run test:syndication` script. Add it to `task test:frontend:all` in `Taskfile.yml`. Verify an empty test file runs and passes in `task test:frontend:all`.
- [x] 2.2 Implement the source pre-pass: remove front matter, remove `<script>` blocks, and turn `<Mermaid>…</Mermaid>` into a ```` ```mermaid ```` fence. Verify with a test that `graph-theory-of-org-comms.md` produces no `<script>` or `import Mermaid` text and does contain a `mermaid` code block.
- [x] 2.3 Connect the base unified pipeline (parse → gfm → math → rehype → stringify) so it emits plain semantic HTML. Until phase 2, math and Mermaid stay as `<pre><code>`. Verify with a test that every post renders and that headings, lists, blockquotes, code and emphasis come through.
- [x] 2.4 Implement the rehype URL rewrite for root-relative `img[src]` → image origin and `a[href]` → site origin, leaving absolute, `mailto:` and `#` links alone. Verify with tests matching the spec scenarios (`/posts/0095/consumed-book.jpg`, `/posts/e2m-st-addiction`, an external link), run under `APP_ENV=development`.
- [ ] 2.5 Implement the table → list fallback with a link to the original table. Verify with a test that no post's HTML contains `<table` and that the `A|B / 1|2` fixture gives the expected list item and link.
- [ ] 2.6 Implement the `<details>`/`<summary>` expansion. Verify with a test that `consuming-books.md` contains `<strong>Example of a Lit Note</strong>` followed by `<pre><code>`, and that no post contains `<details` or `<summary`.
- [x] 2.7 Implement the cleanup plugin that removes `class` and `style` attributes and `script`/`style` elements. Verify with a test that no post's HTML matches `class=`, `style=`, `<script` or `<style`.
- [x] 2.8 Implement the canonical footer. Verify with a test that the last element for `learning-through-writing` links to `https://joseph.flinnlab.com/posts/learning-through-writing`.
- [x] 2.9 Implement the unsupported-content check (allow-list over `html` nodes, raising `SyndicationError` with file and construct). Verify with tests that a `<Chart data={x} />` fixture fails and names `Chart`, that `<app>` inside a fenced block passes, and that all 100 current posts pass.

## 3. Feed and preview routes (phase 1)

- [x] 3.1 Add `src/routes/api/substack.xml/+server.js`: prerendered, `xmlns:content`, every post newest first, item fields as in the spec, CDATA with `]]>` splitting. Add `/api/substack.xml` to `prerender.entries` in `svelte.config.js`. Verify that `APP_ENV=production npm run build` produces `build/api/substack.xml` and that the test parses it with `fast-xml-parser`, with item count equal to the number of posts, the first item being the newest post, and a `]]>` fixture surviving the round trip.
- [x] 3.2 Verify `/api/rss.xml` is unchanged by diffing `build/api/rss.xml` against a build of `main` (ignoring the copyright year).
- [x] 3.3 Add `src/routes/substack/[slug]/` (`+page.server.js` with `prerender = true` and `entries()` listing every slug, and `+page.svelte` rendering `{@html}` in a `prose` container with a "Copy HTML" button and `<meta name="robots" content="noindex">`). Return a 404 for unknown slugs. Verify that `build/substack/<slug>.html` exists for every post (the site builds pages as `<slug>.html`), that its article HTML is identical to the feed's `content:encoded` in a test, that `npm run dev` gives a 404 at `/substack/does-not-exist`, and that `siteNav` has no `/substack` entry.
- [ ] 3.4 Document the feed and preview URLs and the phase-1 limits (math and diagrams shown as source) in `frontend/README.md`. Verify the documented URLs load in `npm run preview`.

## 4. Phase 1 trial import

- [ ] 4.1 Deploy, then import `https://joseph.flinnlab.com/api/substack.xml` into a throwaway Substack publication. Review `consuming-books`, a post with a table, `collaborative-remote-planning-tool` and one image-heavy post. Record in this change's design.md whether re-importing creates duplicates, whether images are re-hosted, and any elements Substack mangles, and file fixes as new tasks.

## 5. Math images (phase 2)

- [ ] 5.1 Add dev dependencies `mathjax-full` (or `@mathjax/src`) and `@resvg/resvg-js`. Add `scripts/syndication-assets.js` with the `npm run syndication:assets` script. It collects math nodes from every post, hashes `kind|displayMode|source|RENDER_VERSION`, and writes missing `data/images/syndication/<hash>.png` (scale 3, white background). Verify the first run creates PNGs for `language-of-mathematics.md` and that a second run reports 0 files changed (`git status` clean).
- [ ] 5.2 Add the `assetsDir` option and an `assets` list (hash, kind, path) to the `renderSyndicatedPost` result, then replace math nodes in the pipeline with `<img src="<imageOrigin>/syndication/<hash>.png" alt="<latex>">`: block math as its own paragraph, inline math within the text. Throw a `SyndicationError` naming the post and path when the PNG is missing from `assetsDir`. Verify with tests for block and inline images and for the missing-asset error (temporary assetsDir with no files).
- [ ] 5.3 Look at the generated PNGs for `language-of-mathematics` on the preview page, and check that inline images line up with the text. Verify by screenshotting `/substack/language-of-mathematics` in `npm run preview`.

## 6. Mermaid images (phase 2)

- [ ] 6.1 Add Chromium (and `PUPPETEER_EXECUTABLE_PATH`) or nixpkgs `mermaid-cli` to the `flake.nix` devShell, and add `@mermaid-js/mermaid-cli` as a dev dependency. Verify `npx mmdc -i <fixture>.mmd -o /tmp/out.png` works inside `nix develop`.
- [ ] 6.2 Extend `syndication:assets` to render Mermaid fences (light theme, white background, scale 2) into the same hash-named layout. Verify PNGs are created for both Mermaid posts and that a second run changes nothing.
- [ ] 6.3 Replace Mermaid code nodes in the pipeline with hosted `<img>`, using the same missing-asset error. Verify that `graph-theory-of-org-comms` has an image with no Mermaid source text, and that editing a fixture diagram changes its URL.
- [ ] 6.4 Commit the generated PNGs and run `task deploy:data:production`. Verify that each `https://blog-images.flinnlab.com/syndication/<hash>.png` the feed references returns HTTP 200 (script it in the test with an opt-in `--check-remote` flag).

## 7. Integration and docs

- [ ] 7.1 Run `task test:frontend:all` and `task build:frontend:production` from a clean checkout. Verify both pass and that CI (`ci.yml`) is green on the PR.
- [ ] 7.2 Import the feed into the throwaway Substack publication again and check the math and Mermaid posts. If inline math breaks in Substack (design risk), update the `syndicated-post-rendering` spec and tasks before continuing. Verify by reviewing the three math/diagram posts in Substack.
- [ ] 7.3 Add a "Mirroring a new post to Substack" checklist to `frontend/AGENTS.md`: write the post → `npm run syndication:assets` if it has math or diagrams → commit PNGs → `task deploy:data:production` → merge/deploy → check `/substack/<slug>` → import again or paste into Substack (choose email on/off). Verify by following it for one existing post.

## Workflow follow-up

- Do the real import into the production Substack publication after 7.2 signs off.
- Archive the change once it's implemented and reviewed (`openspec archive substack-feed`), and check that `openspec/specs/substack-feed/` and `openspec/specs/syndicated-post-rendering/` are created.
