# Spec Delta

## Purpose

Turns a markdown blog post into self-contained, portable HTML that displays correctly outside the site (Substack's importer and editor, email clients). Unsupported content is caught at build time instead of silently breaking.

## ADDED Requirements

### Requirement: Portable HTML body
The syndicated HTML SHALL contain only the post body (no front matter, site layout, navigation or title heading). It SHALL use plain semantic HTML (paragraphs, headings, lists, links, emphasis, blockquotes, code, images, horizontal rules, line breaks).

#### Scenario: Front matter excluded
- **WHEN** a post with YAML front matter is rendered
- **THEN** none of the front matter keys or values appear in the syndicated HTML

#### Scenario: Markdown constructs preserved
- **WHEN** a post contains headings, ordered and unordered lists, blockquotes, emphasis, inline code and fenced code blocks
- **THEN** the syndicated HTML contains the matching `<h2>`–`<h6>`, `<ol>`/`<ul>`, `<blockquote>`, `<em>`/`<strong>`, `<code>` and `<pre><code>` elements with the original text

### Requirement: No site styling
The syndicated HTML SHALL NOT contain `class` or `style` attributes, `<style>` elements, or `<script>` elements.

#### Scenario: Svelte script block removed
- **WHEN** a post contains a `<script>` block importing a Svelte component
- **THEN** the syndicated HTML contains no `<script>` element and none of the script's text

#### Scenario: Styling attributes stripped
- **WHEN** a post is rendered that on the site receives Tailwind classes (inline code, tables)
- **THEN** the syndicated HTML has no `class` attributes

### Requirement: Absolute image URLs
Every root-relative image `src` SHALL be rewritten to an absolute URL on the production image host (`https://blog-images.flinnlab.com`), whatever environment runs the build. Absolute image URLs SHALL be left unchanged.

#### Scenario: Relative image rewritten to production host
- **WHEN** a post contains `![Tabbed Book](/posts/0095/consumed-book.jpg)` and the build runs with the development environment
- **THEN** the syndicated HTML contains `<img src="https://blog-images.flinnlab.com/posts/0095/consumed-book.jpg" alt="Tabbed Book">`

### Requirement: Absolute internal links
Every root-relative link `href` SHALL be rewritten to an absolute URL on the production site (`https://joseph.flinnlab.com`). Absolute, `mailto:` and fragment-only links SHALL be left unchanged.

#### Scenario: Internal post link rewritten
- **WHEN** a post links to `/posts/e2m-st-addiction`
- **THEN** the syndicated HTML contains `href="https://joseph.flinnlab.com/posts/e2m-st-addiction"`

#### Scenario: External link untouched
- **WHEN** a post links to `https://simonsinek.com/books/leaders-eat-last/`
- **THEN** the href is unchanged

### Requirement: Canonical footer
The syndicated HTML SHALL end with a paragraph reading "Originally published at" followed by a link to the post's canonical URL on the site.

#### Scenario: Footer present
- **WHEN** post `learning-through-writing` is rendered
- **THEN** the last element of the syndicated HTML is a paragraph containing a link to `https://joseph.flinnlab.com/posts/learning-through-writing`

### Requirement: Table fallback
Markdown tables SHALL be converted to a form that displays without table support. Each body row SHALL become a list item that pairs each column header with that row's cell value, and the list SHALL be followed by a link to the post on the site for the original table.

#### Scenario: Table rendered as list
- **WHEN** a post contains a table with headers `A | B` and a row `1 | 2`
- **THEN** the syndicated HTML contains no `<table>` element
- **AND** contains a list item containing both `A` with `1` and `B` with `2`
- **AND** the list is followed by a link to the canonical post URL

### Requirement: Collapsible section fallback
`<details>`/`<summary>` blocks SHALL be expanded: the summary text SHALL become a bold paragraph and the block's contents SHALL be rendered inline after it as markdown.

#### Scenario: Details expanded
- **WHEN** a post contains `<details><summary>Example of a Lit Note</summary>` followed by a fenced code block
- **THEN** the syndicated HTML contains no `<details>` or `<summary>` elements
- **AND** contains `<strong>Example of a Lit Note</strong>` followed by the code block as `<pre><code>`

### Requirement: Mermaid diagrams as images
Each `<Mermaid>` component or ```` ```mermaid ```` fenced block SHALL be replaced by an `<img>` whose `src` is an absolute URL on the production image host, pointing to a PNG of that diagram. The filename is based on a hash of the diagram source.

#### Scenario: Diagram replaced by hosted PNG
- **WHEN** a post contains `<Mermaid>xychart-beta ...</Mermaid>`
- **THEN** the syndicated HTML contains an `<img>` with `src` under `https://blog-images.flinnlab.com/` ending in `.png`, and none of the Mermaid source text

#### Scenario: Changed diagram gets a new image
- **WHEN** a diagram's source text is edited
- **THEN** its image URL changes, so previously imported or cached images are not reused for the new diagram

### Requirement: Math as images
Each inline (`$…$`) and block (`$$…$$`) LaTeX expression SHALL be replaced by an `<img>` pointing to a PNG of the rendered expression on the production image host. The filename is based on a hash of the expression and display mode. The `alt` text is the LaTeX source. Block math SHALL appear as its own paragraph, and inline math within the surrounding text.

#### Scenario: Block equation
- **WHEN** a post contains a `$$ … $$` block
- **THEN** the syndicated HTML contains a paragraph holding only an `<img>` whose `alt` is the LaTeX source and whose `src` is a `.png` URL under `https://blog-images.flinnlab.com/`

#### Scenario: Inline expression
- **WHEN** a paragraph contains inline math `$f(n)$`
- **THEN** that paragraph contains an `<img>` with alt `f(n)` in place of the expression, surrounded by the original text

### Requirement: Generated image assets are present
For every diagram and math expression in the posts, a matching PNG SHALL exist in the repository's image directory (`data/images/`) at the path its URL points to. The build SHALL fail, naming the post and the missing asset, when one is missing.

#### Scenario: Missing asset fails the build
- **WHEN** a post adds a new equation and the PNGs have not been regenerated
- **THEN** the production build fails with an error naming the post and the expected asset path

#### Scenario: Regeneration is idempotent
- **WHEN** the asset generation command runs twice with no post changes
- **THEN** the second run creates, modifies or deletes no files

### Requirement: Unsupported content fails the build
The build SHALL fail, naming the post and the construct, when a post contains a Svelte component or raw HTML tag the pipeline doesn't support. Supported means: `<Mermaid>`, `<script>` (removed), `<details>`/`<summary>`, `<br>`, and tags inside code spans or fenced code blocks.

#### Scenario: Unknown component
- **WHEN** a post contains `<Chart data={...} />`
- **THEN** the build fails with an error naming the post file and `Chart`

#### Scenario: Tags inside code are allowed
- **WHEN** a post contains `<app>` inside a fenced code block
- **THEN** the build does not fail and the tag is shown as escaped code text
