# AGENTS.md - Codebase Guidelines

## Build & Test Commands

### Development
- `npm run dev` - Start Vite development server
- `npm run build` - Build production bundle
- `npm run preview` - Preview production build locally
- `npm run check` - Run Svelte type checking
- `npm run check:watch` - Watch mode for type checking

### Testing
- `npm run test:links` - Validate markdown post links (runs `node tests/test-links.js`)

### Single Test Execution
- `node tests/test-links.js` - Run link validation test

## Code Style Guidelines

### Imports
- Use `$lib` alias for lib directory: `import { func } from '$lib/utils/file.js'`
- Use `$app` aliases for SvelteKit modules: `$app/paths`, `$app/stores`, `$app/environment`
- Import order: external libs → $lib → $app
- All imports are ES modules (type: "module" in package.json)

### File Naming
- Svelte components: PascalCase.svelte (e.g., `Card.svelte`)
- Utility functions: camelCase.js (e.g., `loader.js`, `date.js`)
- Route files: use `+page.svelte`, `+layout.svelte`, `+error.svelte`
- Server routes: `+server.js`, `+page.js` (loader functions)

### Svelte Components
- Use `<script>` for component logic
- Export props with `export let propName = defaultValue`
- Use `$:` for reactive statements: `$: pageData = $page.data`
- Use `$page` store for route data: `$page.data`, `$page.params`
- Use `base` from `$app/paths` for routing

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

### Build Configuration
- Static adapter: `@sveltejs/adapter-static` with fallback to `index.html`
- Prerender all pages by default (see `svelte.config.js`)
- Vite config in `vite.config.js` with file system access to parent dirs
- Environment variables from `.env` files via `loadEnv()` from Vite

## Directory Structure
```
/app
├── src/
│   ├── lib/           # Shared components, utils, layouts
│   ├── routes/        # SvelteKit route files (+page.svelte, etc.)
│   └── app.css        # Global styles
├── posts/             # Markdown blog posts
├── static/            # Static assets
├── tests/             # Test scripts (test-links.js)
└── build/             # Production output (via adapter-static)
```

## Special Notes
- Project uses Svelte 4 (not Svelte 5)
- No TypeScript files (pure JavaScript)
- Memoization pattern in `$lib/utils/loader.js` for API responses
- Custom remark plugins in `$lib/renderers/remark-plugins.js`
- Loading indicator components in `$lib/components/UnderConstruction.svelte`
