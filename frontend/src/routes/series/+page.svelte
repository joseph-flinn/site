<script>
  export let data;

  import { goto } from '$app/navigation';
  import PageTitle from "$lib/components/PageTitle.svelte";

  let screenSize;
  const base = '';
</script>

<svelte:window bind:innerWidth={screenSize}/>

<PageTitle name="Series"/>
<div class="flex p-2 flex-col">
{#each Object.entries(data.series) as [seriesName, posts]}
  <div 
    class="p-2" 
    on:click={() => {
      const slug = seriesName.toLowerCase().replace(/\s+/g, '-');
      goto(`${base}/series/${slug}`).then(() => {})
    }}
  >
    {#if screenSize > 800}
      <div class="flex">
        <div class="w-24 shrink-0 pr-4 text-right whitespace-nowrap font-black text-tin-950">{posts.length} posts</div>
        <div class="text-tin-700 hover:underline hover:cursor-pointer">
          {seriesName}
        </div>
      </div>
    {:else}
      <div class="text-xs"><b>{posts.length} posts</b></div>
      <div class="text-tin-700 hover:underline hover:cursor-pointer">
        {seriesName}
      </div>
    {/if}
  </div>
{/each}
</div>
