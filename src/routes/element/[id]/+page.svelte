<script lang="ts">
	import { onDestroy } from 'svelte';
	import { getComparison } from '#lib/app/comparison.js';
	import Atom from '#lib/components/configuration/Atom.svelte';
	import ElectronConfigurationViewer from '#lib/components/configuration/ElectronConfigurationViewer.svelte';
	import { type ConfigurationView } from '#lib/chemistry/electron-configuration.js';
	import { page } from '$app/state';
	import { browser } from '$app/env';
	import { goto } from '$app/navigation';
	import Icon from '#lib/components/shared/Icon.svelte';
	import TrendChart from '#lib/components/trends/TrendChart.svelte';
	import {
		categoryById,
		getElement,
		availableTrends,
		type Element,
		type TrendId
	} from '#lib/data/elements.js';
	import type { PageData } from './$types';
	import { phaseReading } from '#lib/components/table/element-display.js';
	import { formatNumber } from '#lib/data/format.js';
	import { configurationUrl, VIEW_DEFAULTS, readElementView } from '#lib/app/view-state.js';
	import { createViewLinkWriter } from '#lib/app/view-link.js';

	const comparison = getComparison();
	const sectionTitle = 'text-[21px] tracking-[-0.5px]';
	const physicalCell =
		'min-w-0 border-border max-sm:odd:pr-3.5 max-sm:even:border-l max-sm:even:pl-4 sm:px-5 sm:border-l sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0 sm:max-[1181px]:nth-3:pr-0 sm:max-[1181px]:nth-4:border-l-0 sm:max-[1181px]:nth-4:pl-0';
	const note = 'mt-1.5 text-sm leading-[1.7] tabular-nums wrap-anywhere';
	let linkNotice = $state('');
	const writeViewLink = createViewLinkWriter(
		(url) => goto(url, { shallow: true, replace: true, reset: false }),
		(message) => (linkNotice = message)
	);
	onDestroy(writeViewLink.dispose);

	let { data }: { data: PageData } = $props();
	let element = $derived(data.element);
	const estimate = $derived(phaseReading(element, VIEW_DEFAULTS.explore.temperature));
	const alreadySelected = $derived(comparison.numbers.includes(element.number));
	const canAdd = $derived(!alreadySelected && comparison.numbers.length < 4);
	const comparisonIds = $derived(
		canAdd ? [...comparison.numbers, element.number] : comparison.numbers
	);
	let category = $derived(categoryById[element.category]);
	let previous = $derived(getElement(element.number - 1));
	let next = $derived(getElement(element.number + 1));
	let selectedTrend = $state<TrendId>(VIEW_DEFAULTS.trends.property);
	let effectiveUrl = $derived(page.shallow?.url ?? page.url);
	let configurationView = $state<ConfigurationView>(VIEW_DEFAULTS.element.configuration);
	$effect(() => {
		if (!browser) return;
		linkNotice = '';
		configurationView = readElementView(effectiveUrl.searchParams).configuration;
	});

	function changeConfigurationView(view: ConfigurationView) {
		configurationView = view;
		const url = configurationUrl(effectiveUrl, view);
		void writeViewLink(url);
	}
	function neighborHref(number: number) {
		return `/element/${number}/${configurationView === 'full' ? '' : `?configuration=${configurationView}`}`;
	}

	function number(value: number | null | undefined, unit = '') {
		return formatNumber(value, {
			locale: 'en',
			maximumFractionDigits: 10,
			missing: 'Not available',
			unit
		});
	}

	function text(value: string | number | null | undefined) {
		if (value === null || value === undefined || value === '') return 'Not recorded';
		return String(value).replace(/^./, (letter) => letter.toUpperCase());
	}
</script>

<svelte:head>
	<title>{element.name} ({element.symbol}) · Periodicity</title>
	<meta
		name="description"
		content={`Explore ${element.name}: atomic number ${element.number}, electron configuration, physical properties, and periodic trends.`}
	/>
</svelte:head>

{#snippet measurement(
	label: string,
	value: number | string | null,
	unit?: string,
	showUnit = value !== null
)}
	<dt class="text-xs leading-normal text-muted">{label}</dt>
	<dd
		class={[
			'mt-[9px] leading-[1.4] wrap-anywhere tabular-nums',
			typeof value === 'string' ? 'pt-[3px] text-base' : 'font-display'
		]}
	>
		{typeof value === 'string' ? value : number(value)}
		{#if unit && showUnit}
			<small class="mt-0.5 block font-sans text-2xs text-muted">{unit}</small>
		{/if}
	</dd>
{/snippet}

{#snippet neighbor(item: Element | undefined, direction: 'Previous' | 'Next')}
	{#if item}
		{@const forward = direction === 'Next'}
		<a
			href={neighborHref(item.number)}
			class={[
				'flex min-w-0 items-center gap-[15px] rounded-lg border border-border px-4.5 py-3.5 transition-colors hover:border-muted hover:bg-surface motion-reduce:transition-none max-sm:gap-2 max-sm:p-3',
				forward && 'flex-row-reverse text-right'
			]}
		>
			<Icon class="max-sm:hidden" name={forward ? 'arrow-right' : 'arrow-left'} size={20} />
			<span
				class="font-display text-3xl text-(--element-color) max-sm:text-2xl sm:min-w-[43px]"
				style:--element-color={categoryById[item.category].color}>{item.symbol}</span
			>
			<span>
				<small class="mb-[3px] block text-2xs text-muted max-sm:text-[10px]"
					>{direction} element</small
				>
				<strong class="block text-[15px] font-medium wrap-anywhere max-sm:text-xs"
					>{item.name}</strong
				>
			</span>
			<span
				class={['font-display text-2xl text-muted max-sm:hidden', forward ? 'mr-auto' : 'ml-auto']}
				>{item.number}</span
			>
		</a>
	{:else}
		<div></div>
	{/if}
{/snippet}

<div
	class="page-shell"
	style:--element-color={category.color}
	style:--element-bg={category.background}
>
	<p class="text-muted" role="status" hidden={!linkNotice}>{linkNotice}</p>
	<div class="mb-8 flex items-center justify-between gap-5 max-sm:mb-[21px] max-sm:gap-2.5">
		<a
			class="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-muted hover:text-ink"
			href="/"><Icon name="arrow-left" size={18} /> Periodic table</a
		>
		<div class="flex gap-5 text-label text-muted max-sm:gap-2.5 max-sm:text-2xs">
			<span>Period {element.period}</span><span class="border-l border-border pl-5 max-sm:pl-2.5"
				>{element.group ? `Group ${element.group}` : (category?.label ?? 'f-block element')}</span
			>
		</div>
	</div>

	<section
		class="grid grid-cols-[215px_minmax(0,1fr)_320px] items-center gap-9 pb-9.5 max-[1181px]:grid-cols-[190px_minmax(0,1fr)_250px] max-[1181px]:gap-6 max-[921px]:grid-cols-[180px_minmax(0,1fr)] max-[921px]:items-start max-sm:grid-cols-[112px_minmax(0,1fr)] max-sm:gap-[17px] max-sm:pb-7"
		aria-labelledby="element-title"
	>
		<div
			class="flex min-h-[267px] flex-col rounded-xl border border-(--element-color) bg-(--element-bg) px-5 py-[19px] text-(--element-color) max-[1181px]:min-h-[245px] max-sm:row-start-1 max-sm:row-end-3 max-sm:min-h-44 max-sm:rounded-[9px] max-sm:p-3"
		>
			<div
				class="specimen-top flex items-center justify-between text-lg tabular-nums max-sm:text-label"
			>
				<span>{element.number}</span>
				<span class="text-right font-sans text-xs leading-[1.35] max-sm:text-[9px]"
					>Standard state<br /><strong>{text(element.phase)}</strong></span
				>
			</div>
			<span
				class="my-auto block font-display text-[100px] leading-[1.2] font-medium tracking-[-6px] max-[1181px]:text-[88px] max-sm:text-[64px] max-sm:tracking-[-4px]"
				>{element.symbol}</span
			>
			<span class="font-display text-[23px] font-medium tabular-nums max-sm:text-base"
				>{number(element.atomicMass)}</span
			>
			<span class="mt-[3px] text-2xs max-sm:text-[9px]">Atomic mass · u</span>
		</div>

		<div class="max-sm:contents">
			<span
				class="inline-flex items-center gap-2 text-label text-(--element-color) max-sm:gap-1.5 max-sm:self-end max-sm:text-2xs"
				><span class="h-1.5 w-1.5 rounded-full bg-current"></span>{category?.label ??
					text(element.category)}</span
			>
			<h1
				class="mt-3 mb-4.5 font-display text-[clamp(40px,4.5vw,60px)] leading-[1.13] font-medium tracking-[-2px] wrap-anywhere max-sm:col-start-2 max-sm:row-start-2 max-sm:mt-[9px] max-sm:mb-3.5 max-sm:self-start max-sm:text-[35px] max-sm:tracking-[-1.2px]"
				id="element-title"
			>
				{element.name}
			</h1>
			<p
				class="max-w-[64ch] text-[15px] leading-[1.8] text-muted max-sm:col-span-full max-sm:text-sm max-sm:leading-[1.7]"
			>
				{element.summary ||
					`Explore the atomic structure and physical properties of ${element.name}.`}
			</p>
			{#if element.phase === 'unknown' && estimate.value !== 'unknown'}
				<div class="standard-state col-span-full mt-3 text-label text-muted max-sm:m-0">
					{estimate.label} · {text(estimate.value)}. The reference has no recorded standard state.
				</div>
			{/if}
			<div
				class="mt-[21px] flex flex-wrap gap-1.5 text-xs leading-[1.7] text-muted max-sm:col-span-full max-sm:-mt-1"
			>
				<span>Discovery</span>
				<strong class="font-medium text-ink">{text(element.yearDiscovered)}</strong>
				{#if element.discoveredBy}<span>({element.discoveredBy})</span>{/if}
			</div>
			<div
				class="compare-action col-span-full mt-4 flex flex-wrap items-center gap-2.5 text-label max-sm:m-0"
			>
				<a class="button" href={`/compare/?elements=${comparisonIds.join(',')}`}>
					<Icon name="compare" size={16} />{canAdd
						? `Add ${element.symbol} to comparison`
						: 'View comparison'}
				</a>
				{#if !canAdd && !alreadySelected}<span
						>All four slots are filled. Remove an element to add {element.symbol}.</span
					>{/if}
			</div>
		</div>
		<div
			class="atom-preview w-full max-w-80 justify-self-center max-[921px]:col-span-full max-[921px]:-mt-1 max-[921px]:max-w-70 max-sm:mt-0 max-sm:max-w-65"
		>
			<Atom {element} />
		</div>
	</section>

	<section
		class="border-y border-border px-0 pt-[29px] pb-8 max-sm:px-0 max-sm:py-6"
		aria-labelledby="physical-heading"
	>
		<div
			class="mb-6.5 flex items-center justify-between gap-6 max-[921px]:flex-col max-[921px]:items-start max-[921px]:gap-2"
		>
			<h2 class={sectionTitle} id="physical-heading">Physical properties</h2>
			<p class="text-label text-muted">Values for the element in its standard state.</p>
		</div>
		<dl
			class="physical-properties grid grid-cols-6 text-[22px] max-[1181px]:grid-cols-3 max-[1181px]:gap-y-7 max-sm:grid-cols-2 max-sm:gap-y-[23px]"
		>
			<div class={physicalCell}>{@render measurement('Density', element.density, 'g/cm³')}</div>
			<div class={physicalCell}>
				{@render measurement('Melting point', element.meltingPoint, 'K')}
			</div>
			<div class={physicalCell}>
				{@render measurement('Boiling point', element.boilingPoint, 'K')}
			</div>
			<div class={physicalCell}>
				{@render measurement('Atomic radius', element.atomicRadius, 'pm')}
			</div>
			<div class={physicalCell}>
				{@render measurement('Bonding type', text(element.bondingType))}
			</div>
			<div class={physicalCell}>
				{@render measurement('Molar heat', element.molarHeat, 'J/(mol·K)')}
			</div>
		</dl>
	</section>

	<div
		class="my-8 grid grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] gap-6 max-[921px]:grid-cols-1 max-sm:my-[25px] max-sm:gap-5"
	>
		<section class="panel min-w-0 p-7 max-sm:p-[21px]" aria-labelledby="electronic-heading">
			<h2 class={sectionTitle} id="electronic-heading">Inside the atom</h2>
			<p class="mt-[9px] mb-6 text-label leading-[1.7] text-muted">
				Electron arrangement and the energy behind its behavior.
			</p>
			<ElectronConfigurationViewer
				{element}
				view={configurationView}
				onviewchange={changeConfigurationView}
			/>
			<dl
				class="mt-6.5 grid grid-cols-2 gap-x-5 gap-y-6 text-2xl max-sm:gap-x-4 max-sm:gap-y-[23px] max-sm:text-[21px]"
			>
				<div>
					{@render measurement(
						'Electronegativity',
						element.electronegativity,
						'Pauling scale',
						true
					)}
				</div>
				<div>
					{@render measurement('First ionization energy', element.ionizationEnergy, 'kJ/mol')}
				</div>
				<div>{@render measurement('Electron affinity', element.electronAffinity, 'kJ/mol')}</div>
				<div>{@render measurement('Van der Waals radius', element.vanDerWaalsRadius, 'pm')}</div>
			</dl>
		</section>

		<section class="panel min-w-0 p-7 max-sm:p-[21px]" aria-labelledby="trends-heading">
			<div class="mb-4.5 flex items-center justify-between gap-4">
				<h2 class={sectionTitle} id="trends-heading">Across the table</h2>
				<a
					class="-my-2.5 -mr-2.5 grid min-h-11 min-w-11 place-items-center rounded-md text-muted hover:bg-raised hover:text-ink"
					href={`/trends/?property=${selectedTrend}&element=${element.number}`}
					aria-label="Explore all periodic trends"><Icon name="external" size={18} /></a
				>
			</div>
			<label class="mb-[7px] block text-xs text-muted" for="detail-trend">Compare a property</label>
			<select
				class="mb-3.5 w-full rounded-[7px] bg-raised text-sm"
				id="detail-trend"
				bind:value={selectedTrend}
			>
				{#each availableTrends as trend}<option value={trend.id}>{trend.label}</option>{/each}
			</select>
			<TrendChart trend={selectedTrend} active={element.number} compact />
		</section>
	</div>

	<section class="px-0 pt-0 pb-8" aria-labelledby="notes-heading">
		<h2 class={sectionTitle} id="notes-heading">About {element.name.toLowerCase()}</h2>
		<dl
			class="mt-[23px] mb-5.5 grid grid-cols-[1.2fr_1fr_0.8fr] gap-6 max-sm:grid-cols-1 max-sm:gap-4.5"
		>
			<div>
				<dt class="text-xs leading-normal text-muted">Appearance</dt>
				<dd class={note}>{text(element.appearance)}</dd>
			</div>
			<div>
				<dt class="text-xs leading-normal text-muted">Discovery</dt>
				<dd class={note}>
					{element.yearDiscovered
						? `${element.yearDiscovered}${element.discoveredBy ? ` (${element.discoveredBy})` : ''}`
						: text(element.discoveredBy)}
				</dd>
			</div>
			<div>
				<dt class="text-xs leading-normal text-muted">Data source</dt>
				<dd class={note}>
					{#if element.source}<a
							class="inline-flex min-h-8 items-center gap-[7px] text-accent hover:underline"
							href={element.source}
							target="_blank"
							rel="noreferrer">Read the reference <Icon name="external" size={15} /></a
						>{:else}Source not recorded{/if}
				</dd>
			</div>
		</dl>
		<p class="max-w-[84ch] text-xs leading-[1.7] text-muted">
			A missing value means it is unavailable in this reference dataset. Values can vary with
			measurement method and conditions.
		</p>
	</section>

	<nav
		class="neighbor-nav grid grid-cols-2 gap-5 border-t border-border pt-6.5 max-sm:gap-3"
		aria-label="Browse neighboring elements"
	>
		{@render neighbor(previous, 'Previous')}
		{@render neighbor(next, 'Next')}
	</nav>
</div>
