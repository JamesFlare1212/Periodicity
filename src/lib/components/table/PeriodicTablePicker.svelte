<script lang="ts">
	import Icon from '#lib/components/shared/Icon.svelte';
	import LayoutSwitch from './LayoutSwitch.svelte';
	import ElementButton from './ElementButton.svelte';
	import PeriodicTable from './PeriodicTable.svelte';
	import { categoryById, type Element } from '#lib/data/elements.js';

	let {
		selected,
		pending = false,
		limit = 4,
		descriptionId,
		comparisonHref,
		onselect
	}: {
		selected: Element[];
		pending?: boolean;
		limit?: number;
		descriptionId?: string;
		comparisonHref?: string;
		onselect: (element: Element) => void;
	} = $props();
	let table: PeriodicTable;

	let mobileView = $state<'grid' | 'table'>('grid');
	const selectedNumbers = $derived(new Set(selected.map((element) => element.number)));
	const full = $derived(selected.length >= limit);

	export function focusElement(number: number) {
		table?.focusElement(number);
	}
</script>

<div class="periodic-picker" aria-busy={pending}>
	<div
		class="hidden max-lg:mb-4 max-lg:flex max-lg:items-center max-lg:justify-between max-lg:gap-3 max-lg:text-xs max-lg:text-muted"
	>
		<span>Element layout</span>
		<LayoutSwitch value={mobileView} onchange={(value) => (mobileView = value)} />
	</div>
	<p
		class="hidden max-xl:mb-3 max-xl:flex max-xl:items-center max-xl:gap-1.5 max-xl:text-xs max-xl:text-muted max-lg:not-data-[mobile-table=true]:hidden"
		data-mobile-table={mobileView === 'table'}
	>
		<Icon name="arrow-right" size={15} /> Scroll to see all groups
	</p>
	<PeriodicTable
		bind:this={table}
		{mobileView}
		variant="picker"
		label="Periodic table element selection"
	>
		{#snippet content()}
			<div class="table-help">
				<p class="font-display text-[19px] tracking-[-0.035em]">Choose up to {limit} elements.</p>
				<span class="mt-2 block text-xs text-muted"
					>Arrow keys to move. Enter or Space to select.</span
				>
				{#if selected.length > 0 && comparisonHref}
					<a
						class="mt-1.5 inline-flex min-h-11 items-center gap-1.5 text-label text-accent hover:underline hover:underline-offset-4"
						href={comparisonHref}>View comparison<Icon name="chevron-down" size={16} /></a
					>
				{/if}
			</div>
		{/snippet}
		{#snippet tile(element, tabindex)}
			{@const chosen = selectedNumbers.has(element.number)}
			{@const unavailable = pending || (full && !chosen)}
			<ElementButton
				{element}
				selected={chosen}
				{unavailable}
				selectionMark
				color={categoryById[element.category].color}
				background={categoryById[element.category].background}
				aria-label={element.number +
					'. ' +
					element.name +
					', ' +
					element.symbol +
					'. ' +
					(chosen ? 'Remove from comparison' : 'Add to comparison')}
				aria-describedby={descriptionId}
				{tabindex}
				onclick={() => {
					if (!unavailable) onselect(element);
				}}
				title={element.name +
					' (' +
					element.symbol +
					')' +
					(full && !chosen ? ' — remove an element to select this one' : '')}
			/>
		{/snippet}
	</PeriodicTable>
</div>
