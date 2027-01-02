# site - Frontend

The frontend for a personal brand site.

## Documentation


## Boundaries and Guardrails

- **B1.** Do not use comments in code.
- **B2.** Keep docblocks concise. Do not referenece requirement or decision
  numbers
- **B3.** Use descriptive variable and function names when writing code.
- **B4.** _IF_ a durable note is required future agent reference, add them to a doc in `docs/`


## Commands

```bash
npm run dev                  # Start Vite development server
npm run build                # Build production bundle
npm run preview              # Preview production build locally
npm run check                # Run Svelte type checking
npm run check:watch          # Watch mode for type checking
npm run syndication:assets   # render missing PNGs into ../data/images/syndication/
```

## Verification & Testing

```bash
npm run test:links         # Validate markdown post links (runs `node tests/test-links.js`)
node tests/test-links.js   # Run link validation test
npm run test:syndication   # pipeline tests; run after `APP_ENV=staging npm run build` for the feed/preview checks too (previews are staging-only)
```

## Conventions

### Imports
- Use `$lib` alias for lib directory: `import { func } from '$lib/utils/file.js'`
- Use `$app` aliases for SvelteKit modules: `$app/paths`, `$app/stores`, `$app/environment`
- Import order: external libs → $lib → $app
- All imports are ES modules (type: "module" in package.json)

### JavaScript/TypeScript
- ES modules only (no CommonJS require)
- Use arrow functions for callbacks
- Avoid console.log in production (use `$lib/utils/logger.js` with `PUBLIC_LOGGING_ENABLED` env)
- Use async/await for server calls
- Error handling: use `throw error(status, message)` from `@sveltejs/kit`

### Naming Conventions
- Variables/functions: camelCase (e.g., `getPostList`, `getImageUrl`)
- Constants: UPPER_SNAKE_CASE (e.g., `POSTS_DIR`, `PUBLIC_DATASOURCE`)
- Svelte components: PascalCase
- CSS classes: Tailwind utility classes (e.g., `p-4`, `flex flex-col`)

### Styling
- Tailwind CSS with custom theme in `tailwind.config.js`
- Custom color palette: `tin-100` through `tin-950`
- Custom font families: `ubuntuRegular`, `ubuntu`
- Typography plugin configured with `tin` theme
- Global styles in `src/app.css` (imported in layouts)
- Design optimizes for minimalism

### Error Handling
- 404 errors: `throw error(404, 'Message')` from `@sveltejs/kit`
- Log errors with context: `console.error('Context:', error)`
- Validate posts exist before rendering in `+page.js` load functions

### Markdown & Content
- Posts stored in `/posts/` directory
- Markdown processed with MDsveX (`.md`, `.svx` extensions)
- Reading time auto-calculated in `readingTimePreprocessor`
- Images referenced via `$lib/utils/loader.js` with `getImageUrl()`
- Use Svelte components in markdown via MDsveX
- Every post is also rendered for Substack by `src/lib/syndication/` (see README "Substack mirror"). Only `<Mermaid>`, `<details>`/`<summary>` and `<br>` are supported there; any other component or raw HTML tag fails the build. Adding one means adding a syndication rule first.
- Escape dollar amounts as `\$`: two `$` in one paragraph are parsed as math on the blog and in the feed.
- Keep inline math simple: in Substack it shows as bold LaTeX source. Use a `$$` block for anything complex (it becomes an image).
- Headings get GitHub-style ids (`rehype-slug`); Substack link-outs point at them.

### Build Configuration
- Static adapter: `@sveltejs/adapter-static` with fallback to `index.html`
- Prerender all pages by default (see `svelte.config.js`)
- Vite config in `vite.config.js` with file system access to parent dirs
- Environment variables from `.env` files via `loadEnv()` from Vite

## Special Notes
- Project uses Svelte 4 (not Svelte 5)
- No TypeScript files (pure JavaScript)
- Memoization pattern in `$lib/utils/loader.js` for API responses
- Custom remark plugins in `$lib/renderers/remark-plugins.js`
- Loading indicator components in `$lib/components/UnderConstruction.svelte`

---

**Note:** This file is to be kept lightwieght. Agents are not allowed to edit the AGENTS.md unless
explicitly requested by the user. (see B4)
agent.
