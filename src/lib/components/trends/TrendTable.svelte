<script lang="ts">
	import Icon from '#lib/components/shared/Icon.svelte';
	import {
		categoryById,
		formatTrendValue,
		getElement,
		getTrendValue,
		type Element,
		type TrendDefinition
	} from '#lib/data/elements.js';
	let {
		query = $bindable(),
		filteredElements,
		definition,
		period
	}: {
		query: string;
		filteredElements: Element[];
		definition: TrendDefinition;
		period: string;
	} = $props();
	const exact = $derived(getElement(query));
	const selectedTrend = $derived(definition.id);
	const pageSize = 24;
	type SortKey = 'number' | 'name' | 'value';
	const row =
		'*:border-b *:border-border *:px-3 *:py-2 *:first:pl-0 *:last:pr-0 max-sm:*:px-[5px] max-sm:*:py-[7px]';
	const periodColumn = 'w-17.5 text-center text-muted max-sm:hidden';
	const valueColumn = 'value-column w-35 text-right max-sm:w-21 max-sm:text-xs';
	let pageIndex = $state(0);
	let sortKey = $state<SortKey>('number');
	let sortDirection = $state<'ascending' | 'descending'>('ascending');
	let sortedElements = $derived.by(() => {
		const direction = sortDirection === 'ascending' ? 1 : -1;
		return [...filteredElements].sort((a, b) => {
			if (sortKey === 'number') return (a.number - b.number) * direction;
			if (sortKey === 'name') return a.name.localeCompare(b.name) * direction;
			const aValue = getTrendValue(a, selectedTrend);
			const bValue = getTrendValue(b, selectedTrend);
			if (aValue === null && bValue === null) return a.number - b.number;
			if (aValue === null) return 1;
			if (bValue === null) return -1;
			return (aValue - bValue) * direction || a.number - b.number;
		});
	});
	let totalPages = $derived(Math.max(1, Math.ceil(sortedElements.length / pageSize)));
	let visibleElements = $derived(
		sortedElements.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize)
	);

	function sortBy(key: SortKey) {
		if (sortKey === key) sortDirection = sortDirection === 'ascending' ? 'descending' : 'ascending';
		else {
			sortKey = key;
			sortDirection = key === 'value' ? 'descending' : 'ascending';
		}
		pageIndex = 0;
	}

	$effect(() => {
		filteredElements;
		selectedTrend;
		pageIndex = 0;
	});
</script>

{#snippet sortableHeading(key: SortKey, label: string, accessibleLabel?: string)}
	{@const sorted = sortKey === key}
	<th
		scope="col"
		class={[key === 'value' ? valueColumn : 'text-left', key === 'number' && 'w-15 max-sm:w-11']}
		aria-sort={sorted ? sortDirection : 'none'}
	>
		<button
			class="inline-flex min-h-11 items-center gap-[9px] px-0 py-[7px] text-xs max-[401px]:gap-[3px]"
			aria-label={accessibleLabel}
			onclick={() => sortBy(key)}
		>
			{#if key === 'value'}
				<span class="grid gap-0.5 text-right"
					>{label}<small class="text-2xs leading-tight">{definition.unit}</small></span
				>
			{:else}
				{label}
			{/if}
			<span class="w-[1em] shrink-0 text-center text-sm" aria-hidden="true">
				{sorted ? (sortDirection === 'ascending' ? '↑' : '↓') : '↕'}
			</span>
		</button>
	</th>
{/snippet}

<div class="my-[17px]">
	<label class="mb-2 block text-xs text-muted" for="trend-search">Find an element</label>
	<div class="relative">
		<Icon class="absolute top-[13px] left-[13px] text-muted" name="search" size={18} /><input
			class="w-full bg-raised pl-10 text-sm"
			id="trend-search"
			type="search"
			value={query}
			oninput={(event) => {
				query = event.currentTarget.value;
			}}
			placeholder="Name, symbol, or atomic number"
			autocomplete="off"
		/>
	</div>
</div>
{#if exact && filteredElements.length > 1 && filteredElements.includes(exact)}
	<a
		class="exact-match -mt-2.5 inline-flex min-h-11 items-center gap-2.5 text-label text-accent"
		href={`/element/${exact.number}/`}
		>Exact match · {exact.symbol} · {exact.name}<Icon name="arrow-right" size={15} /></a
	>
{/if}
<div class="border-t border-border">
	<table class="w-full table-fixed text-label">
		<caption class="sr-only"
			>{definition.label} in {definition.unit} for {period === 'all'
				? 'all periods'
				: `period ${period}`}. Activate a column heading to sort.</caption
		>
		<thead class="text-2xs text-muted">
			<tr class={[row, '*:font-normal']}>
				{@render sortableHeading('number', 'No.', 'Sort by atomic number')}
				{@render sortableHeading('name', 'Element')}
				<th scope="col" class={periodColumn}>Period</th>
				{@render sortableHeading('value', 'Value', `Sort by ${definition.label}`)}
			</tr>
		</thead>
		<tbody class="tabular-nums">
			{#each visibleElements as element (element.number)}
				<tr class={row}>
					<td class="number-cell text-muted">{element.number}</td>
					<td>
						<a
							class="inline-flex min-h-11 max-w-full items-center gap-3 rounded-sm hover:text-accent max-sm:gap-2 max-sm:text-xs"
							href={`/element/${element.number}/`}
						>
							<span
								class="grid size-9 shrink-0 place-items-center rounded-[5px] bg-(--element-bg) font-display text-lg text-(--element-color) max-sm:h-8.5 max-sm:w-7.5 max-sm:text-base max-[401px]:hidden"
								style:--element-color={categoryById[element.category].color}
								style:--element-bg={categoryById[element.category].background}
								>{element.symbol}</span
							>
							<span class="min-w-0 wrap-anywhere">{element.name}</span>
						</a>
					</td>
					<td class={periodColumn}>{element.period}</td>
					<td
						class={[
							valueColumn,
							'data-[unavailable=true]:text-xs data-[unavailable=true]:text-muted'
						]}
						data-unavailable={getTrendValue(element, selectedTrend) === null}
						>{formatTrendValue(element, selectedTrend)}</td
					>
				</tr>
			{/each}
		</tbody>
	</table>
	{#if visibleElements.length === 0}
		<p class="px-0 py-7 text-center text-label leading-[1.8] text-muted" role="status">
			No elements match “{query}”. Try a name, symbol, or atomic number.
		</p>
	{/if}
</div>
<div class="flex items-center justify-between gap-4 pt-[17px] max-[401px]:gap-1.5">
	<span class="text-xs text-muted"
		>{sortedElements.length
			? `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, sortedElements.length)} of ${sortedElements.length} elements`
			: '0 elements'}</span
	>
	<div class="flex gap-2 max-[401px]:gap-[3px]">
		<button
			class="icon-button"
			aria-label="Previous page"
			disabled={pageIndex === 0}
			onclick={() => (pageIndex -= 1)}><Icon name="arrow-left" size={18} /></button
		><button
			class="icon-button"
			aria-label="Next page"
			disabled={pageIndex >= totalPages - 1}
			onclick={() => (pageIndex += 1)}><Icon name="arrow-right" size={18} /></button
		>
	</div>
</div>
