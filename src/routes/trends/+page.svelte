<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import TrendTable from '#lib/components/TrendTable.svelte';
	import TrendChart from '#lib/components/TrendChart.svelte';
	import {
		searchElements,
		getElement,
		availableTrends,
		formatTrendValue,
		getTrendValue,
		type TrendId
	} from '#lib/data/elements.js';

	import { trendsUrl, VIEW_DEFAULTS, readTrendsView } from '#lib/view-state.js';
	import { createViewLinkWriter } from '#lib/ui/view-link.js';
	let linkNotice = $state('');
	const writeViewLink = createViewLinkWriter(
		(url) => goto(url, { shallow: true, replace: true, reset: false }),
		(message) => (linkNotice = message)
	);
	onDestroy(writeViewLink.dispose);
	let selectedTrend = $state<TrendId>(VIEW_DEFAULTS.trends.property);
	let view = $state<'chart' | 'table'>(VIEW_DEFAULTS.trends.view);
	let period = $state(VIEW_DEFAULTS.trends.period);
	let chartElement = $state<number | null>(null);
	let query = $state('');
	let effectiveUrl = $derived(page.shallow?.url ?? page.url);
	let definition = $derived(availableTrends.find((item) => item.id === selectedTrend)!);
	let filteredElements = $derived(
		searchElements(view === 'table' ? query : '').filter(
			(element) => period === 'all' || element.period === Number(period)
		)
	);
	let knownElements = $derived(
		filteredElements.filter((element) => getTrendValue(element, selectedTrend) !== null)
	);
	let rankedElements = $derived(
		[...knownElements].sort(
			(a, b) => getTrendValue(a, selectedTrend)! - getTrendValue(b, selectedTrend)!
		)
	);
	let minimumElement = $derived(rankedElements[0]);
	let maximumElement = $derived(rankedElements.at(-1));
	$effect(() => {
		if (!browser) return;
		const parameters = effectiveUrl.searchParams;
		untrack(() => {
			const requested = readTrendsView(parameters);
			linkNotice = '';
			selectedTrend = requested.property;
			view = requested.view;
			period = requested.period;
			chartElement = allowedElement(requested.element);
			// URL-driven transitions must obey the same invariant as the Chart button.
			if (view === 'chart') query = '';
		});
	});

	function syncUrl() {
		if (!browser) return;

		void writeViewLink(
			trendsUrl(effectiveUrl, { property: selectedTrend, period, view, element: chartElement })
		);
	}
	function allowedElement(number: number | null) {
		if (number === null || view !== 'chart') return null;
		return period === 'all' || getElement(number)?.period === Number(period) ? number : null;
	}
	function selectElement(number: number) {
		chartElement = number;
		syncUrl();
	}
	function selectTrend(trend: TrendId) {
		selectedTrend = trend;

		syncUrl();
	}

	function selectView(nextView: 'chart' | 'table') {
		view = nextView;
		chartElement = allowedElement(chartElement);
		if (nextView === 'chart') {
			query = '';
		}
		syncUrl();
	}

	function selectPeriod(nextPeriod: string) {
		period = nextPeriod;
		chartElement = allowedElement(chartElement);

		syncUrl();
	}
</script>

<svelte:head>
	<title>Periodic trends · Periodicity</title>
	<meta
		name="description"
		content="Explore six periodic trends across all 118 elements. Compare ionization energy, electronegativity, atomic radius, electron affinity, density, and melting point with interactive charts and exact data."
	/>
</svelte:head>

<div class="page-shell trends-page">
	<p class="text-muted" role="status" hidden={!linkNotice}>{linkNotice}</p>
	<div class="page-intro">
		<div>
			<h1 class="page-heading">Periodic trends</h1>
		</div>
		<a class="table-return" href="/"><Icon name="table" size={18} /> Back to the table</a>
	</div>

	<div class="trends-workspace">
		<aside class="property-navigation" aria-label="Choose a periodic property">
			<h2>Choose a property</h2>
			<div class="property-list">
				{#each availableTrends as trend}
					<button
						class="property-option"
						class:selected={selectedTrend === trend.id}
						onclick={() => selectTrend(trend.id)}
						aria-pressed={selectedTrend === trend.id}
						style={`--property-color: ${trend.color}`}
					>
						<span class="property-indicator"></span>
						<span><strong>{trend.label}</strong><small>{trend.unit}</small></span>
						{#if selectedTrend === trend.id}<Icon name="check" size={16} />{/if}
					</button>
				{/each}
			</div>
			<div class="property-mobile">
				<label for="mobile-property">Property</label>
				<select
					id="mobile-property"
					value={selectedTrend}
					onchange={(event) => selectTrend(event.currentTarget.value as TrendId)}
				>
					{#each availableTrends as trend}<option value={trend.id}>{trend.label}</option>{/each}
				</select>
			</div>
			<p class="property-note">
				Each view uses the same reference data. Unavailable measurements stay separate from measured
				zeroes.
			</p>
		</aside>

		<section
			class="trend-main panel"
			aria-labelledby="selected-property"
			style={`--property-color: ${definition.color}`}
		>
			<div class="trend-main-heading">
				<div>
					<h2 id="selected-property">{definition.label}</h2>
					<div class="property-description">
						{#each availableTrends as item}
							<p class:current={selectedTrend === item.id} aria-hidden={selectedTrend !== item.id}>
								{item.description}
							</p>
						{/each}
					</div>
				</div>
				<div class="view-switch" aria-label="Visualization view">
					<button
						class:active={view === 'chart'}
						onclick={() => selectView('chart')}
						aria-pressed={view === 'chart'}
						><Icon name="chart" size={16} /><span>Chart</span></button
					>
					<button
						class:active={view === 'table'}
						onclick={() => selectView('table')}
						aria-pressed={view === 'table'}><Icon name="table" size={16} /><span>Data</span></button
					>
				</div>
			</div>

			<div class="trend-filters">
				<div class="period-filter">
					<label for="period-filter">Show</label><select
						id="period-filter"
						value={period}
						onchange={(event) => selectPeriod(event.currentTarget.value)}
						><option value="all">All periods</option>{#each [1, 2, 3, 4, 5, 6, 7] as item}<option
								value={String(item)}>Period {item}</option
							>{/each}</select
					>
				</div>
				<span class="data-coverage"
					>{knownElements.length} of {filteredElements.length} values recorded</span
				>
			</div>

			{#if view === 'chart'}
				<TrendChart
					trend={selectedTrend}
					items={filteredElements}
					active={chartElement}
					onselect={selectElement}
				/>
			{:else}
				<TrendTable bind:query {filteredElements} {definition} {period} />
			{/if}

			<div class="trend-extremes">
				<div>
					<span>Lowest recorded</span>{#if minimumElement}<a
							href={`/element/${minimumElement.number}/`}
							><strong>{minimumElement.name}</strong><span
								>{formatTrendValue(minimumElement, selectedTrend)}
								<small>{definition.unit}</small></span
							></a
						>{:else}<strong>No recorded values</strong>{/if}
				</div>
				<div>
					<span>Highest recorded</span>{#if maximumElement}<a
							href={`/element/${maximumElement.number}/`}
							><strong>{maximumElement.name}</strong><span
								>{formatTrendValue(maximumElement, selectedTrend)}
								<small>{definition.unit}</small></span
							></a
						>{:else}<strong>No recorded values</strong>{/if}
				</div>
			</div>
		</section>
	</div>

	<div class="trend-reference">
		<Icon name="flask" size={20} />
		<p>
			These are reference values, with measurement gaps and exceptions. Open an element to inspect
			its properties, or <a href="/compare/">compare elements side by side</a>.
		</p>
	</div>
</div>

<style>
	.table-return {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		color: var(--muted);
		font-size: 13px;
		min-height: 44px;
		border-radius: 4px;
	}
	.table-return:hover {
		color: var(--text);
	}
	.trends-workspace {
		display: grid;
		grid-template-columns: 232px minmax(0, 1fr);
		gap: 32px;
		align-items: start;
	}
	.property-navigation {
		padding-top: 6px;
	}
	.property-navigation h2 {
		font-size: 13px;
		font-family: var(--font-body);
		color: var(--muted);
		font-weight: 500;
		margin: 0 0 16px 12px;
	}
	.property-list {
		display: grid;
		gap: 5px;
	}
	.property-option {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 13px 13px;
		width: 100%;
		border: 1px solid transparent;
		border-radius: 8px;
		background: transparent;
		text-align: left;
		min-height: 66px;
		transition:
			background var(--motion-fast),
			border-color var(--motion-fast);
	}
	.property-option:hover {
		background: var(--surface);
	}
	.property-option.selected {
		background: var(--surface);
		border-color: var(--border);
	}
	.property-indicator {
		flex-shrink: 0;
		width: 3px;
		height: 25px;
		border-radius: 2px;
		background: var(--property-color);
	}
	.property-option strong {
		display: block;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
	}
	.property-option.selected strong {
		color: var(--text);
	}
	.property-option small {
		display: block;
		font-size: 11px;
		color: var(--muted);
		margin-top: 3px;
	}
	.property-option :global(svg) {
		color: var(--property-color);
		margin-left: auto;
	}
	.property-note {
		color: var(--muted);
		font-size: 12px;
		line-height: 1.8;
		padding: 0 13px;
		margin-top: 25px;
	}
	.property-mobile {
		display: none;
	}
	.trend-main {
		min-width: 0;
		padding: 29px 32px 26px;
	}
	.trend-main-heading {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 24px;
	}
	.trend-main-heading h2 {
		font-size: 25px;
		letter-spacing: -0.6px;
	}
	.trend-main-heading > div:first-child {
		flex: 1;
		min-width: 0;
	}
	.property-description {
		display: grid;
	}
	.trend-main-heading p {
		color: var(--muted);
		font-size: 13px;
		line-height: 1.8;
		max-width: 60ch;
		margin-top: 9px;
		grid-area: 1 / 1;
		visibility: hidden;
	}
	.trend-main-heading p.current {
		visibility: visible;
	}
	.view-switch {
		display: flex;
		background: var(--bg);
		border: 1px solid var(--border);
		padding: 4px;
		border-radius: 8px;
		flex-shrink: 0;
	}
	.view-switch button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		font-size: 12px;
		color: var(--muted);
		padding: 8px 10px;
		min-height: 44px;
		border: 0;
		border-radius: 5px;
		background: transparent;
	}
	.view-switch button.active {
		color: var(--text);
		background: var(--surface-raised);
	}
	.trend-filters {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		margin: 24px 0 15px;
		padding-bottom: 18px;
		border-bottom: 1px solid var(--border);
	}
	.period-filter {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.period-filter label {
		color: var(--muted);
		font-size: 12px;
	}
	.period-filter select {
		font-size: 13px;
		background: var(--surface-raised);
		min-height: 44px;
		padding: 8px 12px;
	}
	.data-coverage {
		color: var(--muted);
		font-size: 12px;
	}
	.trend-extremes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 24px;
		margin-top: 25px;
		padding-top: 21px;
		border-top: 1px solid var(--border);
	}
	.trend-extremes > div + div {
		border-left: 1px solid var(--border);
		padding-left: 24px;
	}
	.trend-extremes > div > span {
		display: block;
		font-size: 11px;
		color: var(--muted);
		margin-bottom: 8px;
	}
	.trend-extremes a {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 6px 14px;
		min-height: 36px;
		border-radius: 4px;
	}
	.trend-extremes strong {
		font-size: 14px;
		font-weight: 500;
	}
	.trend-extremes a > span {
		font-family: var(--font-display);
		color: var(--property-color);
		font-size: 19px;
		font-variant-numeric: tabular-nums;
	}
	.trend-extremes small {
		font-family: var(--font-body);
		font-size: 10px;
		color: var(--muted);
	}
	.trend-reference {
		display: flex;
		align-items: start;
		gap: 12px;
		color: var(--muted);
		max-width: 72ch;
		margin: 26px 0 0 264px;
	}
	.trend-reference :global(svg) {
		margin-top: 1px;
		color: var(--accent);
	}
	.trend-reference p {
		font-size: 12px;
		line-height: 1.8;
	}
	.trend-reference a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	@media (max-width: 1100px) {
		.trends-workspace {
			grid-template-columns: 205px minmax(0, 1fr);
			gap: 24px;
		}
		.trend-main {
			padding: 24px;
		}
		.trend-reference {
			margin-left: 229px;
		}
		.trend-main-heading {
			flex-direction: column;
		}
		.view-switch {
			align-self: end;
			margin-top: -8px;
		}
	}
	@media (max-width: 800px) {
		.trends-workspace {
			grid-template-columns: 1fr;
			gap: 20px;
		}
		.property-navigation {
			padding-top: 0;
		}
		.property-list {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 8px;
		}
		.property-navigation h2 {
			margin-left: 0;
		}
		.property-option {
			padding: 10px;
			min-height: 62px;
			gap: 9px;
		}
		.property-option strong {
			font-size: 12px;
		}
		.property-option :global(svg) {
			display: none;
		}
		.property-note {
			display: none;
		}
		.trend-main-heading {
			flex-direction: row;
		}
		.view-switch {
			margin-top: 0;
			align-self: start;
		}
		.trend-reference {
			margin-left: 0;
		}
	}
	@media (max-width: 600px) {
		.table-return {
			display: none;
		}
		.property-list,
		.property-navigation h2 {
			display: none;
		}
		.property-mobile {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			gap: 14px;
			align-items: center;
		}
		.property-mobile label {
			font-size: 13px;
			color: var(--muted);
		}
		.property-mobile select {
			width: 100%;
			font-size: 14px;
			background: var(--surface-raised);
		}
		.trend-main {
			padding: 20px 16px;
		}
		.trend-main-heading {
			flex-direction: column;
		}
		.trend-main-heading h2 {
			font-size: 23px;
		}
		.trend-main-heading p {
			font-size: 12px;
		}

		.view-switch button {
			padding: 8px 14px;
		}
		.trend-filters {
			flex-wrap: wrap;
			gap: 10px;
			margin-top: 20px;
			padding-bottom: 16px;
		}
		.data-coverage {
			font-size: 11px;
		}
		.trend-extremes {
			gap: 16px;
		}
		.trend-extremes > div + div {
			padding-left: 16px;
		}
		.trend-extremes a {
			display: block;
		}
		.trend-extremes strong {
			display: block;
			font-size: 13px;
			margin-bottom: 3px;
		}
		.trend-extremes a > span {
			font-size: 18px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.property-option {
			transition: none;
		}
	}
</style>
