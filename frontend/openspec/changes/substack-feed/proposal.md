# Proposal

## Why

I want to mirror the posts in `frontend/posts/` into Substack, and Substack's importer needs an RSS feed with the full post HTML in `<content:encoded>`. The existing `/api/rss.xml` only has a `<description>`. The posts also use features that break outside the site: Svelte components, KaTeX math, Mermaid diagrams drawn in the browser, root-relative image and link URLs, and Tailwind classes. So the mirror needs its own HTML built for Substack.

## What Changes

- Add a new prerendered `/api/substack.xml` RSS 2.0 feed. It declares the `content` namespace and puts each post's full HTML in `<content:encoded>` (CDATA). `/api/rss.xml` stays as it is.
- Add a separate markdown → HTML pipeline (remark/rehype) that reads the same `.md` files as mdsvex and produces plain HTML Substack can use:
  - Front matter, `<script>` blocks and Tailwind classes are removed.
  - Root-relative image URLs become absolute using the **production** image host. Root-relative links to `/posts/...` become absolute using the site URL.
  - Tables become images followed by a link to that section of the blog. The image's alt text carries the table content. `<details>` sections are replaced by their summary and a link to the section on the blog.
  - Each post ends with an "Originally published at …" footer that links to the canonical post.
- Render Mermaid diagrams (`<Mermaid>` component), tables and block LaTeX math to PNG images automatically. Images are named by content hash and hosted on the existing `blog-images` bucket, so the feed points at them with `<img>`. Inline math becomes bold text.
- Add GitHub-style `id`s to blog post headings (`rehype-slug`), so link-outs can point to a section. This is a visible improvement on the blog too: headings become linkable.
- Escape the dollar amounts in `posts/what-how-negotiation.md` that are currently rendered as math, on the blog as well.
- Add a `/substack/[slug]` preview page, on staging and local builds only (not production), that shows exactly the HTML that goes into the feed. It is for checking posts by eye and for copying and pasting into Substack's editor.
- Add a build-time check that fails the build when a post contains a component or tag the pipeline can't convert, or a diagram or equation whose PNG hasn't been generated.
- Add a checklist to `frontend/AGENTS.md` for mirroring new posts.
- Delivered in phases: the basic feed (absolute URLs, scripts removed, no math or diagrams) works on its own and covers about 95 of the 100 posts before any PNG work is done.

## Capabilities

### New Capabilities
- `substack-feed`: Delivers the Substack feed. Covers the `/api/substack.xml` endpoint (channel and item fields, `content:encoded`, ordering, escaping) and the `/substack/[slug]` preview page, which serves the same per-post HTML.
- `syndicated-post-rendering`: Turns a markdown post into self-contained, portable HTML. Covers URL rewriting, removing scripts and Svelte components, tables and Mermaid and block math rendered to hosted PNGs, inline math as bold text, `<details>` link-outs and where they point, the canonical footer, and the check that fails the build on unsupported content.
- `post-heading-anchors`: Blog post headings have stable, unique ids that can be linked to.

### Modified Capabilities
- None. No specs exist yet under `openspec/specs/`, and `/api/rss.xml` keeps working the same way.

## Impact

- **New code (frontend):** a feed route `src/routes/api/substack.xml/+server.js`, a preview route `src/routes/substack/[slug]/`, the pipeline and plugins under `src/lib/syndication/`, an asset-rendering script under `tools/` or `frontend/scripts/`, and a prerender entry in `svelte.config.js`.
- **New dev dependencies:** `unified`, `remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-raw`, `rehype-stringify`, `gray-matter`, and a MathJax SVG renderer with `@resvg/resvg-js` for math. `remark-math` v6 is installed under an alias so the site's v3 stays. `@mermaid-js/mermaid-cli` and Puppeteer (for tables) need headless Chromium. They only run where PNGs are rendered, not in every build (see design.md). `rehype-slug` (or `github-slugger`) for heading ids.
- **Site change:** `mdsvex.config.js` gets a heading-id plugin; `posts/what-how-negotiation.md` gets escaped dollar signs.
- **Data:** generated PNGs are committed under `data/images/` and published by the existing `task deploy:data:production` (rclone to R2).
- **Build:** the new check can fail CI (`ci.yml` → `task build:frontend:production`) when a post needs PNGs that haven't been generated.
- **Process:** Substack import is a manual, one-time action, not a live sync. New posts reach Substack by running the import again or by pasting from the preview page.
- **Not changing:** `/api/rss.xml`, and how posts look on the site (apart from heading ids and the dollar-sign fix).
