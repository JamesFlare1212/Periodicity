<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import type { Element } from '#lib/data/elements.js';
	import Icon from '#lib/components/shared/Icon.svelte';

	let {
		element,
		color,
		background,
		selected = false,
		dimmed = false,
		unknown = false,
		unavailable = false,
		value,
		selectionMark = false,
		...button
	}: {
		element: Element;
		color: string;
		background: string;
		selected?: boolean;
		dimmed?: boolean;
		unknown?: boolean;
		unavailable?: boolean;
		value?: string;
		selectionMark?: boolean;
	} & Omit<HTMLButtonAttributes, 'children' | 'class' | 'style'> = $props();
</script>

<button
	type="button"
	class={[
		'element-tile',
		value === undefined ? 'pb-1' : 'pb-0.5',
		unknown &&
			'border-dashed bg-surface bg-[repeating-linear-gradient(135deg,transparent_0_5px,var(--color-border)_5px_6px)] text-muted',
		dimmed && !selected && 'tile-dimmed'
	]}
	style:--tile-color={color}
	style:--tile-bg={background}
	data-element={element.number}
	aria-pressed={selected}
	aria-disabled={unavailable}
	{...button}
>
	<span class="tile-number">{element.number}</span>
	{#if selected && selectionMark}
		<span
			class="absolute top-[3px] right-[3px] grid size-[15px] place-items-center rounded-full bg-(--tile-color) text-(--tile-bg)"
			><Icon name="check" size={12} /></span
		>
	{/if}
	<span class="tile-symbol">{element.symbol}</span>
	<span
		class={[
			'tile-name',
			value === undefined ? 'mt-0.5 lg:text-[9px]' : 'mt-[3px]',
			element.name.length > 9 &&
				'[@container(max-width:58px)]:invisible [@container(max-width:74px)]:text-[9px]',
			element.name.length > 7 && '[@container(max-width:50px)]:invisible'
		]}>{element.name}</span
	>
	{#if value !== undefined}
		<span class={['tile-value', unknown && 'font-semibold']}>{value}</span>
	{/if}
</button>
