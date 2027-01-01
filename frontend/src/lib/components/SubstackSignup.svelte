<script>
  export let publication = "josephsflinn";
  export let heading = "Enjoyed this post?";
  export let blurb = "Subscribe on Substack to get new posts delivered to your inbox.";

  // Substack's official embeddable signup form, in its transparent mode so the card's
  // background shows through. (Substack blocks cross-site form posts to its signup API,
  // so a custom form can't be used.)
  $: src = `https://${publication}.substack.com/embed?transparent=1`;
</script>

<section class="m-4 p-6 rounded-md border border-tin-300 text-center">
  <div class="text-xl pb-2">{heading}</div>
  <p class="pb-4 text-tin-700">{blurb}</p>
  <div class="flex justify-center">
    <iframe
      title="Subscribe on Substack"
      {src}
      width="480"
      height="150"
      class="max-w-full"
      style="border: 0; background: transparent"
      frameborder="0"
      scrolling="no"
      loading="lazy"
    ></iframe>
  </div>
</section>
