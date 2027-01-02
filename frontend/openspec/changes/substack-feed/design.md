# Design

## Context

- Posts are `frontend/posts/*.md`, compiled by mdsvex into Svelte components. `src/lib/posts.js` loads their metadata with `import.meta.glob`. The existing `src/routes/api/rss.xml/+server.js` builds the XML with template strings. This change follows the same pattern.
- The mdsvex output isn't portable. `remarkDynamicBlobLinks` makes image URLs absolute only for whichever env the build uses (`.env` points at `blog-images-dev`). KaTeX emits HTML that needs its CSS. `<Mermaid>` renders in the browser. Tailwind classes get added to inline code and tables.
- What's in the 100 posts today: 16 use root-relative images, 44 link to `/posts/...`, 12 have tables, 3 have `<details>`, 2 use `<Mermaid>` with a `<script>` import, and about 3 use `$`/`$$` math. There are no footnotes.
- Images live in `data/images/` (paths like `/posts/0095/…`). `task deploy:data:production` syncs them to the `flinnlab-blog-images` R2 bucket with rclone, which serves `https://blog-images.flinnlab.com`. The frontend CI build has no R2 credentials and uploads nothing.
- The build uses `adapter-static` with `strict: true`. A thrown error during prerender fails `task build:frontend:production` in `ci.yml` and `build-n-publish.yml`.

## Goals / Non-Goals

**Goals:**
- One pure function, `renderSyndicatedPost(source, { slug })`, that returns the HTML. The feed route, the preview route, the asset generator and the tests all call it, so their output can't differ.
- Builds stay deterministic and need no browser. Only generating assets needs Chromium.
- Phase 1 (feed + preview + URL rewriting + fallbacks) can ship before any PNG work.

**Non-Goals:**
- Automatically publishing to Substack through its API, or syncing on a schedule. Substack doesn't offer this for RSS, and importing stays manual.
- Changing how posts render on the site, or reusing this pipeline for the site.
- Pointing links between posts at their Substack copies. Links always go to the canonical site.

## Decisions

### D1. A dedicated unified pipeline instead of post-processing mdsvex output
Pipeline: `remark-parse → remark-gfm → remark-math → syndication remark plugins → remark-rehype (allowDangerousHtml) → rehype plugins → rehype-stringify`. It lives in `src/lib/syndication/` as plain ES modules, with no `$lib`, `$app` or `$env` imports, so Node scripts and tests can import it directly.
- *Alternative:* SSR-render the mdsvex component (`module.default.render()`) and clean up the HTML. Rejected: it would mean undoing Tailwind classes, the KaTeX DOM, layout wrappers and client-side Mermaid after the fact, and would break with every site change.

### D2. A text pre-pass for Svelte-only syntax
Before parsing, a small source pre-pass:
1. removes front matter (`gray-matter`, which also returns the metadata),
2. removes `<script>…</script>` blocks,
3. rewrites `<Mermaid>…</Mermaid>` into a ```` ```mermaid ```` fence.

CommonMark ends an HTML block at a blank line, so a `<Mermaid>` body with blank lines would be split into separate nodes. Turning it into a fence first avoids that, and from there on there's only one diagram form to handle.

### D3. Transforms as remark/rehype plugins
- **`<details>`/`<summary>`:** remark sees them as `html` nodes around normal markdown. A remark plugin finds each `<details>` node, drops every sibling up to and including the matching `</details>`, and puts one paragraph in their place: `*<summary text>*: view it on the blog`, linking to the section (D8). A trailing `[…]` hint in the summary is dropped.
- **Tables:** a remark plugin replaces each `table` node with a paragraph holding an image (D5), then a paragraph "View the table on the blog" linking to the section (D8). The image `alt` is built from the mdast: one `Header: value; Header: value` group per body row, rows separated by ` | `, inline formatting flattened to text.
- **URLs:** a rehype plugin rewrites root-relative `img[src]` to `IMAGE_ORIGIN + path` and `a[href]` to `SITE_ORIGIN + path`.
- **Cleanup:** a rehype plugin removes every `class`/`style` attribute and any remaining `style`/`script` elements. As a last step it checks that none are left.
- **Footer:** a rehype plugin adds `<hr><p>Originally published at <a href="…">…</a></p>`.
- **Unsupported-content check:** remark visits `html` nodes only. Code and inlineCode nodes are separate node types, so `<app>` inside a code block is never flagged. Anything not in the allow-list (`script`, `details`, `summary`, `br`, closing tags for these) throws `SyndicationError(file, construct)`.

### D4. Always use production origins
`SITE_ORIGIN` and `IMAGE_ORIGIN` are read from `.env.production` (`loadEnv('production', …)` → `PUBLIC_SITE`, `PUBLIC_IMAGESOURCE`), whatever `APP_ENV` is. The pure pipeline takes them as options. A staging or dev build of the feed therefore still points Substack at images it can fetch.

### D5. Generated PNGs: render locally, commit to `data/images/`, verify in CI
Rasterizing happens in a separate command, `npm run syndication:assets`. It walks every post, collects each diagram, table and block math node, and writes `data/images/syndication/<hash>.png`, where `hash = sha256(kind | displayMode | source | RENDER_VERSION)` truncated to 16 hex characters. Files that already exist are skipped, so running it again changes nothing. The PNGs get committed and published by the existing `task deploy:data:production`. During the build, the pipeline replaces each node with `<img src="IMAGE_ORIGIN/syndication/<hash>.png" alt="…">`. If `../data/images/syndication/<hash>.png` doesn't exist, the build fails and names the post and the path.
- **Mermaid:** rendered with `@mermaid-js/mermaid-cli` (Puppeteer/Chromium), light theme, white background, scale 2.
- **Block math:** MathJax (TeX → SVG, no browser), then `@resvg/resvg-js` converts to PNG at scale 3 on white. `alt` is the LaTeX source. Single-line and multi-line blocks are treated the same.
- **Inline math:** not an image. It becomes `<strong>` with the LaTeX source, in the pipeline itself, so it needs no asset.
- **Tables:** the table's mdast is rendered to a standalone HTML page (plain CSS, borders, header row shaded, about 1100px wide, the blog's font if available) and screenshotted with Puppeteer at scale 2 on white, cropped to the table. This shares the Chromium that Mermaid needs. The hash covers the table's markdown source, so any cell edit gives a new image.
- `RENDER_VERSION` is a constant to bump whenever theme or scale settings change, which forces every image to regenerate.
- *Alternative considered: render in CI and upload to R2 during the frontend build.* Rejected for now. It would add Chromium and R2 write credentials to the frontend build, make a content build depend on a network upload, and make PR builds write to the production bucket. The assets change rarely (about 3 posts today), so committing them costs little. Hash-based names plus the build check give the same guarantee: the feed can't point at a missing image. If diagrams become common, this can move into `build-n-publish.yml` later without changing the specs.
- **Chromium:** the asset script uses whatever Chromium or Chrome the machine already has: `PUPPETEER_EXECUTABLE_PATH`, then `chromium`/`google-chrome` on `PATH`, then the macOS Chrome location. It's not pinned in the Nix flake. Fonts come from the system either way, so a pinned browser wouldn't make the output identical across machines. Hash-based names mean a different browser only affects newly rendered images, never committed ones. `frontend/.puppeteerrc.cjs` sets `skipDownload: true`, so `npm ci` never downloads Chrome. Math rendering needs no browser.

### D6. Routes
- `src/routes/api/substack.xml/+server.js`: `prerender = true`. It loads raw sources with `import.meta.glob('/posts/*.md', { query: '?raw', import: 'default', eager: true })` and gets metadata and title from the existing `getPosts()`/`buildTitle`. It wraps the HTML in CDATA and splits any `]]>` into `]]]]><![CDATA[>`. It's added to `prerender.entries` in `svelte.config.js`.
- `src/routes/substack/[slug]/+page.server.js` + `+page.svelte`: staging-only. `prerender` is `true` unless `APP_ENV=production`, when it is `false` and `load` throws a 404, so a production build writes no preview pages and the URL falls through to the SPA fallback, which shows the site's 404 page (the static host has no `__data.json` for it). `prerender = true` with no entries isn't an option: SvelteKit 2.5 fails the build for a prerenderable route it never saw. Outside production, `entries()` returns every slug, because nothing links to these pages and the crawler wouldn't find them. The page renders `{@html html}` inside a plain `prose` container, with a "Copy HTML" button and `<meta name="robots" content="noindex">`. It isn't added to `siteNav`.

### D7. Tests
`tests/test-syndication.js`, written in the style of `test-links.js` and run by `task test:frontend:all`. It renders every post, checks for forbidden attributes and elements, checks that the feed XML parses, and runs fixture cases that map to the spec scenarios (table, details, script, `]]>`, unknown component, tags in code).

### D8. Heading ids, shared by the blog and the pipeline
The blog gets `rehype-slug` in `mdsvex.config.js`, using a version compatible with mdsvex's unified setup. The pipeline needs the same ids without depending on the blog's plugin versions, so it uses `github-slugger` directly: it walks the mdast headings in order with one slugger per post (so duplicates get `-1`, `-2` like on the blog), and records, for every table and `<details>` node, the id of the nearest heading before it. With no heading before it, the link has no fragment.
- **Keeping them in sync:** the test builds the site, reads every `id` on each built post page, and checks that every link-out fragment in the feed exists on that page. If the two slug implementations ever disagree, CI fails.
- *Alternative:* render the site's heading ids into a JSON file at build time and have the pipeline read it. Rejected: the feed would then depend on the order of build steps, for a problem the test already catches.
- *Alternative:* link to the top of the post. Rejected by the content review: section links are more useful, and linkable headings help the blog too.

## Risks / Trade-offs

- [Inline math as bold LaTeX source is hard to read for anything complex, e.g. `\frac{a}{b}`] → No current post uses inline math. The AGENTS.md checklist tells future posts to keep inline math simple or use a block.
- [remark-math reads text between two `$` signs (dollar amounts) as inline math] → Only `what-how-negotiation.md` is affected, and it gets `\$`. The syndication test prints a warning listing every inline math expression it finds, so a misread dollar sign in a new post shows up in the test output instead of quietly becoming bold LaTeX.
- [Table images: 7-column tables become small text at Substack's roughly 600px email width; links inside cells stop working; screen readers and image-blocking email clients get no table] → Every table image is followed by a visible link to the section, and the alt text carries the full content as text.
- [Heading ids in the pipeline and on the blog disagree, so link-outs miss] → D8's build test compares them for every post.
- [The heading-id plugin changes site HTML] → The only intended change is added `id` attributes. The build is diffed before and after (only ids may differ).
- [Substack may strip or reformat elements (e.g. `<hr>`, nested lists, `<pre>` language hints)] → Trial import into a throwaway Substack publication before the real one. The preview page makes fixes quick.
- [Someone edits a diagram and forgets `syndication:assets`] → The build fails with the exact command to run. The AGENTS.md checklist covers it.
- [Images are committed but the data deploy hasn't run, so the feed points at 404s] → The checklist orders it: generate → commit → `task deploy:data:production` → import. The asset generator also prints a reminder.
- [Old images pile up in `data/images/syndication/` when diagrams change] → Acceptable (small files). A `--prune` flag can delete hashes no post uses.
- [The two renderers drift: a post looks right on the site but breaks in the feed] → The unsupported-content check and per-post tests run in CI on every PR.

## Migration Plan

1. **Phase 1:** pipeline (D1–D4), feed route, preview route, unsupported-content check, tests. Until phase 2, Mermaid fences and math stay as `<pre><code>` with the source. They're valid, just not pretty, and affect about 3 posts.
2. **Trial import:** import `/api/substack.xml` into a throwaway Substack publication and review the tricky posts (tables, details, images).
3. **Phase 2:** heading ids (D8), then `<details>` link-outs, math (block PNGs, inline bold), then Chromium in the flake devShell for Mermaid and table PNGs (D5). Generate, commit, deploy data, and import into the throwaway publication again.
4. **Real import**, then add the new-post checklist to `frontend/AGENTS.md`.
5. **Rollback:** the feed and preview routes are additive. Removing them and their prerender entry brings the site back to its current state. Imported Substack posts can be deleted in Substack.

## Open Questions

- Does importing into Substack again skip posts already imported (by `guid`/link), or create duplicates? This only affects the manual checklist for new posts (import again vs. paste from the preview), not the design.
- Does Substack re-host imported images or hotlink them? Either works with the bucket as-is. Re-hosting would mean pruning old images can't break already-imported posts.
