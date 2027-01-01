import matter from 'gray-matter';

const FENCE_REGEX = /^\s*(`{3,}|~{3,})/;
const SCRIPT_REGEX = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const MERMAID_REGEX = /<Mermaid>[ \t]*\n([\s\S]*?)\n[ \t]*<\/Mermaid>/g;

/** @param {string} text */
const countNewlines = (text) => (text.match(/\n/g) ?? []).length;

// Keep line numbers stable: removed text is replaced by the same number of
// newlines, so positions in the parsed tree still match the original file.
/** @param {string} text */
const blankOut = (text) => '\n'.repeat(countNewlines(text));

/** @param {string} text */
function dedent(text) {
  const lines = text.split('\n');
  const indents = lines
    .filter((line) => line.trim() !== '')
    .map((line) => (line.match(/^[ \t]*/) ?? [''])[0].length);
  const minIndent = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(minIndent).trimEnd()).join('\n');
}

/**
 * Split markdown into segments that are inside or outside fenced code
 * blocks, so the Svelte-syntax rewrites never touch code examples.
 *
 * @param {string} text
 * @returns {{ inFence: boolean, text: string }[]}
 */
function splitByFences(text) {
  /** @type {{ inFence: boolean, text: string }[]} */
  const segments = [];
  /** @type {string[]} */
  let current = [];
  /** @type {string | null} */
  let fence = null;

  /** @param {boolean} inFence */
  const flush = (inFence) => {
    if (current.length) segments.push({ inFence, text: current.join('\n') });
    current = [];
  };

  for (const line of text.split('\n')) {
    const match = line.match(FENCE_REGEX);
    if (!fence && match) {
      flush(false);
      fence = match[1];
      current.push(line);
    } else if (fence && match && match[1][0] === fence[0] && match[1].length >= fence.length
      && line.trim() === match[1]) {
      current.push(line);
      flush(true);
      fence = null;
    } else {
      current.push(line);
    }
  }
  flush(fence !== null);

  return segments;
}

/** @param {string} text */
function rewriteSvelteSyntax(text) {
  return text
    .replace(SCRIPT_REGEX, blankOut)
    .replace(MERMAID_REGEX, (/** @type {string} */ _, /** @type {string} */ body) => `\`\`\`mermaid\n${dedent(body)}\n\`\`\``);
}

/**
 * Source pre-pass: strip front matter (returned as metadata), remove
 * `<script>` blocks and turn `<Mermaid>` components into mermaid fences.
 * Removed text is replaced by blank lines so line numbers are preserved.
 *
 * @param {string} source raw post file contents
 * @returns {{ markdown: string, metadata: Record<string, any> }}
 */
export function prepass(source) {
  // Passing options disables gray-matter's shared result cache.
  const { content, data } = matter(source, {});
  const frontMatter = source.endsWith(content)
    ? source.slice(0, source.length - content.length)
    : '';

  const body = splitByFences(content)
    .map(({ inFence, text }) => (inFence ? text : rewriteSvelteSyntax(text)))
    .join('\n');

  return { markdown: blankOut(frontMatter) + body, metadata: data };
}
