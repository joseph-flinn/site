<script>
  export let data;

  import { log } from '$lib/utils/logger.js';

  let copied = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;

  const copyHtml = async () => {
    try {
      await navigator.clipboard.writeText(data.html);
      copied = true;
      clearTimeout(timer);
      timer = setTimeout(() => (copied = false), 2000);
    } catch (e) {
      log('SubstackPreview', `Copy failed: ${e}`);
    }
  };
</script>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="flex flex-row items-center justify-between gap-4 mb-6">
  <p class="text-sm text-tin-600">Substack preview for <a class="underline" href="/posts/{data.slug}">/posts/{data.slug}</a></p>
  <button
    type="button"
    class="px-3 py-1 rounded border border-tin-400 text-sm hover:bg-tin-100"
    on:click={copyHtml}
  >
    {copied ? 'Copied!' : 'Copy HTML'}
  </button>
</div>

<div class="w-full text-center text-xl">
  <h1 class="p-4">{data.postTitle}</h1>
</div>

<div class="py-8 px-4">
  <article id="substack-html" class="prose prose-tin max-w-none">{@html data.html}</article>
</div>
