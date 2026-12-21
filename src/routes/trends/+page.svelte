<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import Icon from '#lib/components/shared/Icon.svelte';
	import TrendTable from '#lib/components/trends/TrendTable.svelte';
	import TrendChart from '#lib/components/trends/TrendChart.svelte';
	import {
		searchElements,
		getElement,
		availableTrends,
		formatTrendValue,
		getTrendValue,
		type Element,
		type TrendId
	} from '#lib/data/elements.js';

	import { trendsUrl, VIEW_DEFAULTS, readTrendsView } from '#lib/app/view-state.js';
	import { createViewLinkWriter } from '#lib/app/view-link.js';
	let linkNotice = $state('');
	const writeViewLink = createViewLinkWriter(
		(url) => goto(url, { shallow: true, replace: true, reset: false }),
		(message) => (linkNotice = message)
	);
	onDestroy(writeViewLink.dispose);
	let selectedTrend = $state<TrendId>(VIEW_DEFAULTS.trends.property);
	const views = [
		{ id: 'chart', label: 'Chart' },
		{ id: 'table', label: 'Data' }
	] as const;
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

{#snippet extreme(label: string, element: Element | undefined)}
	<div class="last:border-l last:border-border last:pl-6 max-sm:last:pl-4">
		<span class="mb-2 block text-2xs text-muted">{label}</span>
		{#if element}
			<a
				class="flex min-h-9 flex-wrap items-baseline justify-between gap-x-3.5 gap-y-1.5 rounded-sm max-sm:block"
				href={`/element/${element.number}/`}
			>
				<strong class="text-sm font-medium max-sm:mb-[3px] max-sm:block max-sm:text-label"
					>{element.name}</strong
				>
				<span class="font-display text-[19px] text-(--property-color) tabular-nums max-sm:text-lg">
					{formatTrendValue(element, selectedTrend)}
					<small class="font-sans text-[10px] text-muted">{definition.unit}</small>
				</span>
			</a>
		{:else}
			<strong class="text-sm font-medium max-sm:mb-[3px] max-sm:block max-sm:text-label"
				>No recorded values</strong
			>
		{/if}
	</div>
{/snippet}

<div class="page-shell">
	<p class="text-muted" role="status" hidden={!linkNotice}>{linkNotice}</p>
	<div class="page-intro">
		<div>
			<h1 class="page-heading">Periodic trends</h1>
		</div>
		<a
			class="inline-flex min-h-11 items-center gap-[9px] rounded-sm text-label text-muted hover:text-ink max-sm:hidden"
			href="/"><Icon name="table" size={18} /> Back to the table</a
		>
	</div>

	<div
		class="grid grid-cols-[232px_minmax(0,1fr)] items-start gap-8 max-xl:grid-cols-[205px_minmax(0,1fr)] max-xl:gap-6 max-[801px]:grid-cols-1 max-[801px]:gap-5"
	>
		<aside class="pt-1.5 max-[801px]:pt-0" aria-label="Choose a periodic property">
			<h2
				class="mb-4 ml-3 font-sans text-label font-medium text-muted max-[801px]:ml-0 max-sm:hidden"
			>
				Choose a property
			</h2>
			<div class="grid gap-[5px] max-[801px]:grid-cols-3 max-[801px]:gap-2 max-sm:hidden">
				{#each availableTrends as trend}
					<button
						class="group/property flex min-h-16.5 w-full items-center gap-3 rounded-lg border border-transparent bg-transparent p-[13px] text-left transition-colors hover:bg-surface aria-pressed:border-border aria-pressed:bg-surface motion-reduce:transition-none max-[801px]:min-h-15.5 max-[801px]:gap-[9px] max-[801px]:p-2.5"
						onclick={() => selectTrend(trend.id)}
						aria-pressed={selectedTrend === trend.id}
						style:--property-color={trend.color}
					>
						<span class="h-[25px] w-[3px] shrink-0 rounded-xs bg-(--property-color)"></span>
						<span
							><strong
								class="block text-sm font-medium text-muted group-aria-pressed/property:text-ink max-[801px]:text-xs"
								>{trend.label}</strong
							><small class="mt-[3px] block text-2xs text-muted">{trend.unit}</small></span
						>
						{#if selectedTrend === trend.id}<Icon
								class="ml-auto text-(--property-color) max-[801px]:hidden"
								name="check"
								size={16}
							/>{/if}
					</button>
				{/each}
			</div>
			<div
				class="hidden max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:items-center max-sm:gap-3.5"
			>
				<label class="max-sm:text-label max-sm:text-muted" for="mobile-property">Property</label>
				<select
					class="max-sm:w-full max-sm:bg-raised max-sm:text-sm"
					id="mobile-property"
					value={selectedTrend}
					onchange={(event) => selectTrend(event.currentTarget.value as TrendId)}
				>
					{#each availableTrends as trend}<option value={trend.id}>{trend.label}</option>{/each}
				</select>
			</div>
			<p class="mt-[25px] px-[13px] py-0 text-xs leading-[1.8] text-muted max-[801px]:hidden">
				Each view uses the same reference data. Unavailable measurements stay separate from measured
				zeroes.
			</p>
		</aside>

		<section
			class="panel min-w-0 px-8 pt-[29px] pb-6.5 max-xl:p-6 max-sm:px-4 max-sm:py-5"
			aria-labelledby="selected-property"
			style:--property-color={definition.color}
		>
			<div
				class="flex items-start justify-between gap-6 max-xl:flex-col max-[801px]:flex-row max-sm:flex-col"
			>
				<div class="min-w-0 flex-1">
					<h2 class="text-[25px] tracking-[-0.6px] max-sm:text-[23px]" id="selected-property">
						{definition.label}
					</h2>
					<div class="grid">
						{#each availableTrends as item}
							<p
								class="invisible mt-[9px] max-w-[60ch] text-label leading-[1.8] text-muted [grid-area:1_/_1] aria-[hidden=false]:visible max-sm:text-xs"
								aria-hidden={selectedTrend !== item.id}
							>
								{item.description}
							</p>
						{/each}
					</div>
				</div>
				<div
					class="view-switch flex shrink-0 rounded-lg border border-border bg-canvas p-1 max-xl:-mt-2 max-xl:self-end max-[801px]:mt-0 max-[801px]:self-start"
					aria-label="Visualization view"
				>
					{#each views as item}
						<button
							class="inline-flex min-h-11 items-center justify-center gap-[7px] rounded-[5px] px-2.5 py-2 text-xs text-muted aria-pressed:bg-raised aria-pressed:text-ink max-sm:px-3.5"
							onclick={() => selectView(item.id)}
							aria-pressed={view === item.id}
						>
							<Icon name={item.id} size={16} /><span>{item.label}</span>
						</button>
					{/each}
				</div>
			</div>

			<div
				class="mt-6 mb-[15px] flex items-center justify-between gap-4 border-b border-border pb-4.5 max-sm:mt-5 max-sm:flex-wrap max-sm:gap-2.5 max-sm:pb-4"
			>
				<div class="flex items-center gap-2.5">
					<label class="text-xs text-muted" for="period-filter">Show</label><select
						class="min-h-11 bg-raised px-3 py-2 text-label"
						id="period-filter"
						value={period}
						onchange={(event) => selectPeriod(event.currentTarget.value)}
						><option value="all">All periods</option>{#each [1, 2, 3, 4, 5, 6, 7] as item}<option
								value={String(item)}>Period {item}</option
							>{/each}</select
					>
				</div>
				<span class="data-coverage text-xs text-muted max-sm:text-2xs"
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

			<div class="mt-[25px] grid grid-cols-2 gap-6 border-t border-border pt-[21px] max-sm:gap-4">
				{@render extreme('Lowest recorded', minimumElement)}
				{@render extreme('Highest recorded', maximumElement)}
			</div>
		</section>
	</div>

	<div
		class="mt-6.5 ml-66 flex max-w-[72ch] items-start gap-3 text-muted max-xl:ml-[229px] max-[801px]:ml-0"
	>
		<Icon class="mt-px text-accent" name="flask" size={20} />
		<p class="text-xs leading-[1.8]">
			These are reference values, with measurement gaps and exceptions. Open an element to inspect
			its properties, or <a class="text-accent underline underline-offset-3" href="/compare/"
				>compare elements side by side</a
			>.
		</p>
	</div>
</div>
