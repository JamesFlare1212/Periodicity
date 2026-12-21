<script lang="ts">
	let { configuration }: { configuration: string } = $props();
	let parts = $derived(configuration.split(/(\d[spdf]\d+)/g));
</script>

{#if configuration}
	{#each parts as part}
		{@const orbital = part.match(/^(\d[spdf])(\d+)$/)}
		{#if orbital}<span class="whitespace-nowrap"
				><span aria-hidden="true"
					>{orbital[1]}<sup class="static align-super text-[0.65em] leading-0">{orbital[2]}</sup
					></span
				><span class="sr-only select-none">{orbital[1]}, {orbital[2]} electrons; </span></span
			>{:else}{part}{/if}
	{/each}
{:else}
	Not available
{/if}
