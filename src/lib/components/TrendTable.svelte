<script lang="ts">
	import Icon from './Icon.svelte';
	import {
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

<div class="table-search">
	<label for="trend-search">Find an element</label>
	<div>
		<Icon name="search" size={18} /><input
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
	<a class="exact-match" href={`/element/${exact.number}/`}
		>Exact match · {exact.symbol} · {exact.name}<Icon name="arrow-right" size={15} /></a
	>
{/if}
<div class="data-table-wrap">
	<table>
		<caption class="sr-only"
			>{definition.label} in {definition.unit} for {period === 'all'
				? 'all periods'
				: `period ${period}`}. Activate a column heading to sort.</caption
		>
		<thead
			><tr>
				<th scope="col" aria-sort={sortKey === 'number' ? sortDirection : 'none'}
					><button onclick={() => sortBy('number')} aria-label="Sort by atomic number"
						>No.<span aria-hidden="true"
							>{sortKey === 'number' ? (sortDirection === 'ascending' ? '↑' : '↓') : '↕'}</span
						></button
					></th
				>
				<th scope="col" aria-sort={sortKey === 'name' ? sortDirection : 'none'}
					><button onclick={() => sortBy('name')}
						>Element<span aria-hidden="true"
							>{sortKey === 'name' ? (sortDirection === 'ascending' ? '↑' : '↓') : '↕'}</span
						></button
					></th
				>
				<th scope="col" class="period-column">Period</th>
				<th
					scope="col"
					class="value-column"
					aria-sort={sortKey === 'value' ? sortDirection : 'none'}
					><button onclick={() => sortBy('value')} aria-label={`Sort by ${definition.label}`}
						><span class="unit-heading">Value<small>{definition.unit}</small></span><span
							aria-hidden="true"
							>{sortKey === 'value' ? (sortDirection === 'ascending' ? '↑' : '↓') : '↕'}</span
						></button
					></th
				>
			</tr></thead
		>
		<tbody>
			{#each visibleElements as element}
				<tr
					><td class="number-cell">{element.number}</td><td
						><a class="table-element" href={`/element/${element.number}/`}
							><span
								class="table-symbol"
								style={`color: var(--category-${element.category}); background: var(--category-${element.category}-bg)`}
								>{element.symbol}</span
							><span>{element.name}</span></a
						></td
					><td class="period-column">{element.period}</td><td
						class="value-column"
						class:unavailable={getTrendValue(element, selectedTrend) === null}
						>{formatTrendValue(element, selectedTrend)}</td
					></tr
				>
			{/each}
		</tbody>
	</table>
	{#if visibleElements.length === 0}
		<p class="no-results" role="status">
			No elements match “{query}”. Try a name, symbol, or atomic number.
		</p>
	{/if}
</div>
<div class="table-pagination">
	<span
		>{sortedElements.length
			? `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, sortedElements.length)} of ${sortedElements.length} elements`
			: '0 elements'}</span
	>
	<div>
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

<style>
	.exact-match {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		color: var(--accent);
		font-size: 13px;
		min-height: 44px;
		margin-top: -10px;
	}
	.unit-heading {
		display: grid;
		text-align: right;
		gap: 2px;
	}
	.unit-heading small {
		font-size: 11px;
		line-height: 1.25;
	}
	.table-search {
		margin: 17px 0;
	}
	.table-search > label {
		display: block;
		color: var(--muted);
		font-size: 12px;
		margin-bottom: 8px;
	}
	.table-search > div {
		position: relative;
	}
	.table-search :global(svg) {
		position: absolute;
		top: 13px;
		left: 13px;
		color: var(--muted);
	}
	.table-search input {
		width: 100%;
		padding-left: 40px;
		font-size: 14px;
		background: var(--surface-raised);
	}
	.data-table-wrap {
		border-top: 1px solid var(--border);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
		table-layout: fixed;
	}
	th {
		color: var(--muted);
		text-align: left;
		font-weight: 400;
		font-size: 11px;
		border-bottom: 1px solid var(--border);
	}
	th button {
		background: transparent;
		color: inherit;
		padding: 7px 0;
		border: 0;
		display: inline-flex;
		align-items: center;
		gap: 9px;
		min-height: 44px;
		font-size: 12px;
	}
	th button span[aria-hidden] {
		font-size: 14px;
		width: 1em;
		flex-shrink: 0;
		text-align: center;
	}
	th:first-child {
		width: 60px;
	}
	th,
	td {
		padding: 8px 12px;
	}
	th:first-child,
	td:first-child {
		padding-left: 0;
	}
	th:last-child,
	td:last-child {
		padding-right: 0;
	}
	td {
		border-bottom: 1px solid var(--border);
		font-variant-numeric: tabular-nums;
	}
	.number-cell {
		color: var(--muted);
	}
	.table-element {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
		border-radius: 4px;
		font-size: 13px;
		max-width: 100%;
	}
	.table-element > span:last-child {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.table-element:hover {
		color: var(--accent);
	}
	.table-symbol {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 5px;
		font-family: var(--font-display);
		font-size: 18px;
		flex-shrink: 0;
	}
	.period-column {
		width: 70px;
		text-align: center;
		color: var(--muted);
	}
	.value-column {
		width: 140px;
		text-align: right;
	}
	th.value-column button {
		justify-content: end;
	}
	.unavailable {
		color: var(--muted);
		font-size: 12px;
	}
	.no-results {
		padding: 28px 0;
		font-size: 13px;
		color: var(--muted);
		text-align: center;
		line-height: 1.8;
	}
	.table-pagination {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding-top: 17px;
	}
	.table-pagination > span {
		font-size: 12px;
		color: var(--muted);
	}
	.table-pagination > div {
		display: flex;
		gap: 8px;
	}
	@media (max-width: 600px) {
		th,
		td {
			padding: 7px 5px;
		}
		th:first-child {
			width: 44px;
		}
		.period-column {
			display: none;
		}
		.table-element {
			gap: 8px;
			font-size: 12px;
		}
		.table-symbol {
			width: 30px;
			height: 34px;
			font-size: 16px;
		}
		.value-column {
			font-size: 12px;
			width: 84px;
		}
	}
	@media (max-width: 400px) {
		th button {
			gap: 3px;
		}
		.table-pagination {
			gap: 6px;
		}
		.table-pagination > div {
			gap: 3px;
		}
		.table-symbol {
			display: none;
		}
	}
</style>
