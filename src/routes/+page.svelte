<script lang="ts">
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { onDestroy, tick } from 'svelte';
	import {
		categories,
		elements,
		getElement,
		getTrendRange,
		trendDefinitions,
		type Element,
		type CategoryId,
		type TrendId
	} from '#lib/data/elements.js';
	import ElementTile from '#lib/components/ElementTile.svelte';
	import ElementPreview from '#lib/components/ElementPreview.svelte';
	import ElectronConfigurationDialog from '#lib/components/ElectronConfigurationDialog.svelte';
	import MassAddition from '#lib/components/MassAddition.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PeriodicTable from '#lib/components/PeriodicTable.svelte';
	import LayoutSwitch from '#lib/components/LayoutSwitch.svelte';
	import { exploreUrl, VIEW_DEFAULTS, readExploreView } from '#lib/view-state.js';
	import { calculateElementSelection } from '#lib/chemistry/element-selection.js';
	import { createViewLinkWriter } from '#lib/ui/view-link.js';
	import ElementSearch from '#lib/components/ElementSearch.svelte';
	import TemperatureControls from '#lib/components/TemperatureControls.svelte';
	import { isFocusAvailable, restoreFocus } from '#lib/ui/focus.js';

	const DEFAULT_TEMPERATURE = VIEW_DEFAULTS.explore.temperature;
	let linkNotice = $state('');
	const writeViewLink = createViewLinkWriter(
		(url) => goto(url, { shallow: true, replace: true, reset: false }),
		(message) => (linkNotice = message)
	);
	onDestroy(writeViewLink.dispose);

	let selectedFamilies = $state<CategoryId[]>([...VIEW_DEFAULTS.explore.families]);
	let display = $state<'families' | 'phase' | TrendId>(VIEW_DEFAULTS.explore.display);
	let temperature = $state(DEFAULT_TEMPERATURE);
	let selected = $state<Element | null>(getElement(VIEW_DEFAULTS.explore.element ?? '') ?? null);
	let hovered = $state<Element | null>(null);
	let focused = $state<Element | null>(null);
	let configurationElement = $state<Element | null>(null);
	let configurationTrigger = $state<HTMLButtonElement>();
	let mobileView = $state<'grid' | 'table'>('grid');
	let massSelection = $state<Element[]>([]);
	let massAddButton: HTMLButtonElement;
	let mobileAddButton: HTMLButtonElement | undefined;
	let table: PeriodicTable;
	let massTrigger: HTMLButtonElement | undefined;
	let massResult = $derived(calculateElementSelection(massSelection));
	let massAnnouncement = $derived(
		massResult
			? `${massResult.formula}: ${Number(massResult.totalMass.toFixed(3))} grams per mole, ${massResult.totalAtoms} ${massResult.totalAtoms === 1 ? 'atom' : 'atoms'}.`
			: ''
	);
	let effectiveUrl = $derived(page.shallow?.url ?? page.url);

	let matches = $derived(
		elements.filter(
			(element) => selectedFamilies.length === 0 || selectedFamilies.includes(element.category)
		)
	);
	let matchedNumbers = $derived(new Set(matches.map((element) => element.number)));
	let fallback = $derived(matchedNumbers.has(6) ? getElement(6)! : matches[0]);
	let preview = $derived(selected ?? hovered ?? focused ?? fallback);
	let dockVisible = $derived(Boolean(selected || focused || massResult));

	let trend = $derived(trendDefinitions.find((item) => item.id === display));

	$effect(() => {
		if (!browser) return;
		const view = readExploreView(effectiveUrl.searchParams);
		linkNotice = '';
		selectedFamilies = view.families;
		display = view.display;
		temperature = view.temperature;
		selected = getElement(view.element ?? '') ?? null;
	});
	function update() {
		// Serialize the whole local view: goto resolves asynchronously, so a second
		// event may run before effectiveUrl contains the previous event's patch.
		void writeViewLink(
			exploreUrl(effectiveUrl, {
				element: selected ? String(selected.number) : null,
				families: selectedFamilies,
				display,
				temperature
			})
		);
	}
	async function locate(element: Element) {
		if (!matchedNumbers.has(element.number)) selectedFamilies = [];
		selected = element;
		hovered = null;
		update();
		await tick();
		table.focusElement(element.number);
		void table.revealElement(element.number);
	}
	function unlock(restore = false) {
		const previous = selected;
		selected = null;
		hovered = null;
		update();
		if (restore && previous) {
			table.focusElement(matchedNumbers.has(previous.number) ? previous.number : fallback.number);
			focused = null;
		}
	}
	function selectElement(element: Element) {
		if (selected?.number === element.number) {
			void goto(`/element/${element.number}/`);
			return;
		}
		selected = element;
		hovered = null;
		update();
		void table.revealElement(element.number);
	}
	function openConfiguration(element: Element, trigger: HTMLButtonElement) {
		selected = element;
		hovered = null;
		configurationElement = element;
		configurationTrigger = trigger;
		update();
	}
	function filterFamily(id: CategoryId) {
		selectedFamilies = selectedFamilies.includes(id)
			? selectedFamilies.filter((family) => family !== id)
			: [...selectedFamilies, id];
		update();
	}
	function addToMass(element: Element, trigger: HTMLButtonElement) {
		massSelection = [...massSelection, element];
		massTrigger = trigger;
	}
	async function closeMass() {
		massSelection = [];
		await tick();
		const fallbackButton = isFocusAvailable(mobileAddButton) ? mobileAddButton : massAddButton;
		if (!isFocusAvailable(massTrigger) && !isFocusAvailable(fallbackButton))
			table?.focusElement(fallback.number);
		else restoreFocus(massTrigger, fallbackButton);
	}
	function undoMass() {
		if (massSelection.length === 1) {
			void closeMass();
			return;
		}
		massSelection = massSelection.slice(0, -1);
	}
	function reset() {
		selectedFamilies = [];
		update();
	}
	function changeDisplay(value: typeof display) {
		display = value;
		update();
	}
	function changeTemperature(value: number, commit: boolean) {
		temperature = Math.min(6000, Math.max(0, value));
		display = 'phase';
		if (commit) update();
	}
</script>

<svelte:window
	onfocusout={(event) => {
		const next = event.relatedTarget;
		// Keep the keyboard preview while its actions receive focus. Otherwise a
		// pointer click on “Add H” could blur H and calculate carbon before click.
		if (!(
			next instanceof HTMLElement &&
			next.closest('[data-element], .preview-actions, .quick-mass-add')
		))
			focused = null;
	}}
	onkeydown={(event) => {
		if (configurationElement) return;
		if (event.defaultPrevented || event.key !== 'Escape') return;
		if (massSelection.length > 0) {
			event.preventDefault();
			void closeMass();
		} else if (selected) {
			event.preventDefault();
			unlock();
		}
	}}
/>
<svelte:head
	><title>Periodicity — An atlas of the elements</title><meta
		name="description"
		content="Explore all 118 chemical elements. Discover periodic trends, compare properties, and calculate molecular mass with Periodicity."
	/></svelte:head
>
<div class="page-shell explore-page">
	<p class="sr-only" role="status">{massAnnouncement}</p>
	<p class="text-muted" role="status" hidden={!linkNotice}>{linkNotice}</p>
	<div class="page-intro">
		<h1 class="page-heading">The periodic table.</h1>
		<div class="find">
			<ElementSearch onchoose={locate} />
			<div class="mobile-view">
				<LayoutSwitch value={mobileView} onchange={(value) => (mobileView = value)} />
			</div>
		</div>
	</div>
	<div class="table-toolbar">
		<div class="display-field">
			<label for="display">Color by</label><select
				id="display"
				value={display}
				onchange={(event) => changeDisplay(event.currentTarget.value as typeof display)}
				><option value="families">Element family</option><option value="phase"
					>Physical state</option
				>{#each trendDefinitions as item}<option value={item.id}>{item.label}</option
					>{/each}</select
			>
		</div>
		<div class="mobile-family-filter">
			<label for="mobile-family">Family</label><select
				id="mobile-family"
				value="summary"
				onchange={(event) => {
					if (event.currentTarget.value) filterFamily(event.currentTarget.value as CategoryId);
					else reset();
					event.currentTarget.value = 'summary';
				}}
				><option value="summary" disabled
					>{selectedFamilies.length === 0
						? 'All families'
						: `${selectedFamilies.length} ${selectedFamilies.length === 1 ? 'family' : 'families'} selected`}</option
				><option value="">Reset filters</option>{#each categories as family}<option
						value={family.id}
						>{selectedFamilies.includes(family.id) ? '✓ ' : ''}{family.label}</option
					>{/each}</select
			>
		</div>
		<button
			type="button"
			class="button quick-mass-add"
			bind:this={massAddButton}
			aria-label={`Add ${preview.symbol} to mass, ${preview.name}`}
			title="Add the previewed element, or right-click any element tile"
			onclick={(event) => addToMass(preview, event.currentTarget)}
			><Icon name="plus" size={17} />Add {preview.symbol} to mass</button
		>

		<TemperatureControls {temperature} active={display === 'phase'} onchange={changeTemperature} />
	</div>
	{#if trend}
		{@const range = getTrendRange(trend.id)}
		<div class="table-caption">
			<span>{trend.label} · {trend.unit}</span>
			<span
				class="heatmap-key"
				style:--heatmap-color={display === 'electronAffinity' ? trend.color : 'var(--accent)'}
			>
				{range.min}<i aria-hidden="true"></i>{range.max}
			</span>
			<span class="missing-key">Unknown</span>
		</div>
	{/if}
	{#snippet mobileAdd()}
		<button
			type="button"
			class="button quick-mass-add dock-add"
			bind:this={mobileAddButton}
			aria-label={`Add ${preview.symbol} to mass, ${preview.name}`}
			onclick={(event) => addToMass(preview, event.currentTarget)}
			><Icon name="plus" size={16} />Add {preview.symbol} to mass</button
		>
	{/snippet}
	<div class="periodic-workspace">
		<PeriodicTable
			bind:this={table}
			{mobileView}
			label="Periodic table, horizontally scrollable on small screens"
			matched={matchedNumbers}
			{selectedFamilies}
			onfamily={filterFamily}
			mobileContent={dockVisible}
			bounded={!!massResult}
		>
			{#snippet content()}
				{#if massResult}
					<MassAddition
						{mobileAdd}
						selection={massSelection}
						result={massResult}
						onundo={undoMass}
						onclose={closeMass}
						embedded
					/>
				{:else}
					<ElementPreview
						{mobileAdd}
						outside={!!selected && !matchedNumbers.has(selected.number)}
						onunlock={selected ? () => unlock(true) : undefined}
						element={preview}
						{display}
						{temperature}
						onconfiguration={openConfiguration}
					/>
				{/if}
			{/snippet}
			{#snippet tile(element, tabindex)}
				<ElementTile
					{tabindex}
					{element}
					selected={selected?.number === element.number}
					dimmed={!matchedNumbers.has(element.number)}
					{display}
					{temperature}
					onselect={selectElement}
					onadd={addToMass}
					onpreview={(element, source) => {
						if (source === 'pointer') hovered = element;
						else focused = element;
					}}
					onleave={() => {
						if (hovered?.number === element.number) hovered = null;
					}}
				/>
			{/snippet}
		</PeriodicTable>
	</div>
	<div class="legend-wrap">
		<div class="legend-heading">
			<span>Element families</span>{#if selectedFamilies.length > 0}<button
					class="reset-filter"
					onclick={reset}><Icon name="reset" size={13} />Reset filters</button
				>{:else}<span class="legend-tip">Select families to highlight; click again to deselect</span
				>{/if}
		</div>
		<div class="family-legend" aria-label="Filter by element family">
			{#each categories as family}<button
					class:active={selectedFamilies.includes(family.id)}
					class:muted={selectedFamilies.length > 0 && !selectedFamilies.includes(family.id)}
					style={`--family-color:${family.color}`}
					aria-pressed={selectedFamilies.includes(family.id)}
					onclick={() => filterFamily(family.id)}
					><span class="family-marker" aria-hidden="true"><Icon name="check" size={11} /></span
					>{family.label}</button
				>{/each}
		</div>
	</div>
	<div class="explore-bottom">
		<div>
			<span class="sample-cell">6 <b>C</b></span>
			<p>
				<span>Select to lock, Esc to unlock. Right-click or Shift+Enter to add to mass.</span>
			</p>
		</div>
		<a href="/trends/">Discover the patterns <Icon name="arrow-right" size={17} /></a>
	</div>
</div>

{#if configurationElement}
	<ElectronConfigurationDialog
		element={configurationElement}
		trigger={configurationTrigger}
		onclose={() => (configurationElement = null)}
	/>
{/if}

<style>
	.explore-page {
		padding-block: 24px 30px;
	}
	.page-intro {
		align-items: center;
		margin-bottom: 16px;
	}
	.find {
		display: flex;
		gap: 10px;
		align-items: center;
		justify-content: flex-end;
		flex: 1;
	}
	.table-toolbar {
		display: flex;
		align-items: center;
		gap: 14px;
		padding-bottom: 10px;
		border-bottom: 1px solid var(--border);
	}
	.display-field {
		display: flex;
		gap: 12px;
		align-items: center;
	}
	.quick-mass-add {
		white-space: nowrap;
		width: 170px;
		flex: 0 0 170px;
		padding-inline: 12px;
	}
	.display-field label {
		font-size: 14px;
		font-weight: 600;
		color: var(--text);
		white-space: nowrap;
	}
	.display-field select {
		font-size: 16px;
		font-weight: 600;
		min-width: 220px;
		min-height: 48px;
		padding: 10px 14px;
		border: 2px solid var(--accent);
		background: var(--accent-soft);
		transition: background var(--motion-fast);
	}
	.display-field select:hover {
		background: var(--surface-raised);
	}
	.mobile-view {
		display: none;
	}
	.table-caption,
	.heatmap-key,
	.missing-key {
		display: flex;
		align-items: center;
	}
	.table-caption {
		flex-wrap: wrap;
		gap: 5px 18px;
		justify-content: flex-end;
		color: var(--muted);
		font-size: 12px;
		margin: 10px 0 0;
	}
	.missing-key {
		gap: 6px;
	}
	.missing-key::before {
		content: '';
		width: 14px;
		height: 12px;
		border: 1px dashed var(--muted);
		background: repeating-linear-gradient(135deg, transparent 0 4px, var(--border) 4px 5px);
	}
	.periodic-workspace {
		margin-top: 12px;
	}
	.dock-add {
		display: none;
	}
	.heatmap-key {
		gap: 5px;
	}
	.heatmap-key i {
		border: 1px solid var(--border);
		display: block;
		width: 80px;
		height: 10px;
		background: linear-gradient(
			90deg,
			var(--surface),
			color-mix(in srgb, var(--heatmap-color) 30%, var(--surface))
		);
		border-radius: 2px;
	}
	.legend-wrap {
		margin-top: 24px;
		padding: 17px 20px 19px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 9px;
	}
	.legend-heading {
		display: flex;
		justify-content: space-between;
		color: var(--text);
		font-size: 11px;
		margin-bottom: 9px;
		min-height: 44px;
		align-items: center;
	}
	.legend-tip {
		color: var(--muted);
	}
	.family-legend {
		display: flex;
		flex-wrap: wrap;
		column-gap: 16px;
		row-gap: 4px;
	}
	.family-legend button {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 5px 2px;
		min-height: 44px;
		background: transparent;
		border: 0;
		color: var(--family-color);
		font-size: 11px;
		font-weight: 500;
		transition: opacity var(--motion-fast);
	}
	.family-marker {
		width: 13px;
		height: 13px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: 2px;
		background: currentColor;
	}
	.family-marker :global(svg) {
		color: var(--bg);
		visibility: hidden;
	}
	.family-legend button.active .family-marker :global(svg) {
		visibility: visible;
	}
	.family-legend button.muted {
		opacity: 0.5;
	}
	.family-legend button:hover {
		opacity: 1;
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.reset-filter {
		min-height: 44px;
		color: var(--accent);
		border: 0;
		background: transparent;
		padding: 0;
		display: flex;
		align-items: center;
		gap: 5px;
		font-size: 11px;
	}
	.explore-bottom {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		padding: 24px 2px 0;
	}
	.explore-bottom > div {
		display: flex;
		gap: 12px;
		align-items: center;
	}
	.sample-cell {
		font-size: 8px;
		height: 36px;
		width: 32px;
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 2px 5px;
		color: var(--muted);
	}
	.sample-cell b {
		font-family: var(--font-display);
		display: block;
		text-align: center;
		font-size: 15px;
		line-height: 1.1;
		color: var(--text);
	}
	.explore-bottom p {
		display: flex;
		flex-direction: column;
		gap: 3px;
		font-size: 11px;
	}

	.explore-bottom p span {
		color: var(--muted);
	}
	.explore-bottom > a {
		color: var(--accent);
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 12px;
		min-height: 44px;
	}
	.mobile-family-filter {
		display: none;
	}
	@media (max-width: 1000px) {
		.explore-page {
			padding-top: 16px;
		}
		.page-intro {
			flex-direction: column;
			align-items: stretch;
			gap: 12px;
			margin-bottom: 12px;
		}
		.page-heading {
			font-size: clamp(22px, 4vw, 30px);
		}
		.mobile-view {
			display: block;
		}
		.table-toolbar {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 12px;
			padding: 0;
			border: 0;
		}
		.display-field,
		.mobile-family-filter {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			gap: 5px;
			min-width: 0;
		}
		.display-field label,
		.mobile-family-filter label {
			font-size: 13px;
			color: var(--muted);
			font-weight: 500;
		}
		.display-field select,
		.mobile-family-filter select {
			background: var(--surface);
			border: 1px solid var(--border);
			font-size: 14px;
			font-weight: 500;
			min-height: 44px;
			min-width: 0;
			width: 100%;
			padding: 0 8px;
		}
		.quick-mass-add {
			display: none;
		}
		.dock-add {
			display: inline-flex;
			flex: 1;
			width: auto;
			min-width: 0;
			padding: 6px;
			font-size: 12px;
		}
		.table-caption {
			justify-content: flex-start;
			gap: 5px 12px;
		}
		.periodic-workspace {
			margin-top: 16px;
		}
		:global(html:has(.explore-page .mobile-visible)) {
			scroll-padding-bottom: min(50dvh, 288px);
		}
		:global(body:has(.explore-page .mobile-visible)) {
			padding-bottom: min(50dvh, 288px);
		}
		.legend-wrap {
			margin-top: 20px;
			padding: 14px;
		}
		.family-legend {
			gap: 0 16px;
		}
		.family-legend button {
			font-size: 12px;
		}
		.legend-tip {
			display: none;
		}
		.explore-bottom {
			align-items: flex-start;
			gap: 12px;
		}
		.explore-bottom > a {
			max-width: 120px;
			font-size: 11px;
		}
	}
</style>
