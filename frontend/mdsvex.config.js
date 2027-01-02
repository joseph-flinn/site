import { defineMDSveXConfig as defineConfig } from 'mdsvex';
import remarkMath from 'remark-math';
import rehypeKatexSvelte from 'rehype-katex-svelte';
import rehypeSlug from 'rehype-slug';

import { 
	remarkDynamicBlobLinks,
	remarkInlineCodeStyle,
	remarkTableCell,
	remarkTableWrap
} from './src/lib/renderers/remark-plugins.js';


const config = defineConfig({
  extensions: ['.svelte.md', '.md', '.svx'],
	layout: {
		blog: "./src/lib/layouts/mdsvex/blog-layout.svelte",
		_: "./src/lib/layouts/mdsvex/blog-layout.svelte",
	},
	remarkPlugins: [
		remarkMath,
	  remarkDynamicBlobLinks,
		remarkInlineCodeStyle,
		remarkTableCell,
		remarkTableWrap,
	],
	rehypePlugins: [
		// Heading ids (GitHub-style slugs); the syndication pipeline links to them.
		rehypeSlug,
		rehypeKatexSvelte,
	],
	highlight: false,
})


export default config;
