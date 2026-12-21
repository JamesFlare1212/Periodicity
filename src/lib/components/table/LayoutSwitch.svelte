<script lang="ts">
	import Icon from '#lib/components/shared/Icon.svelte';
	let {
		value,
		onchange
	}: {
		value: 'grid' | 'table';
		onchange: (value: 'grid' | 'table') => void;
	} = $props();
	const layouts = [
		{ id: 'grid', label: 'Grid view' },
		{ id: 'table', label: 'Periodic table view' }
	] as const;
</script>

<div
	class="flex shrink-0 rounded-[7px] border border-border p-0.5"
	role="group"
	aria-label="Element layout"
>
	{#each layouts as layout}
		<button
			class="grid size-11 place-items-center rounded-sm text-muted aria-pressed:bg-accent-soft aria-pressed:text-accent"
			type="button"
			aria-label={layout.label}
			aria-pressed={value === layout.id}
			onclick={() => onchange(layout.id)}><Icon name={layout.id} size={17} /></button
		>
	{/each}
</div>
