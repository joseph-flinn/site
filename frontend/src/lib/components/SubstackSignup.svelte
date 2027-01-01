<script>
  export let publication = "josephsflinn";
  export let heading = "Enjoyed this post?";
  export let blurb = "Subscribe on Substack to get new posts delivered to your inbox.";

  // Links to Substack's own subscribe page. Substack blocks cross-site form posts to its
  // signup API (403 via Cloudflare), so the reader enters their email on Substack itself.
  $: href = `https://${publication}.substack.com/subscribe`;
</script>

<section class="m-4 p-6 rounded-md border border-tin-300 text-center">
  <div class="text-xl pb-2">{heading}</div>
  <p class="pb-4 text-tin-700">{blurb}</p>
  <a
    class="inline-block px-4 py-2 rounded-md bg-tin-700 text-tin-100 hover:bg-tin-800"
    {href}
    target="_blank"
    rel="noopener"
  >
    Subscribe
  </a>
</section>
