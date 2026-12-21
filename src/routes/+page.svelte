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
		type CategoryId
	} from '#lib/data/elements.js';
	import ElementTile from '#lib/components/table/ElementTile.svelte';
	import ElementPreview from '#lib/components/table/ElementPreview.svelte';
	import ElectronConfigurationDialog from '#lib/components/configuration/ElectronConfigurationDialog.svelte';
	import MassAddition from '#lib/components/calculator/MassAddition.svelte';
	import Icon from '#lib/components/shared/Icon.svelte';
	import PeriodicTable from '#lib/components/table/PeriodicTable.svelte';
	import LayoutSwitch from '#lib/components/table/LayoutSwitch.svelte';
	import {
		exploreUrl,
		VIEW_DEFAULTS,
		readExploreView,
		type ExploreDisplay
	} from '#lib/app/view-state.js';
	import { calculateElementSelection } from '#lib/chemistry/element-selection.js';
	import { createViewLinkWriter } from '#lib/app/view-link.js';
	import ElementSearch from '#lib/components/table/ElementSearch.svelte';
	import TemperatureControls from '#lib/components/table/TemperatureControls.svelte';
	import { isFocusAvailable, restoreFocus } from '#lib/components/shared/focus.js';

	const DEFAULT_TEMPERATURE = VIEW_DEFAULTS.explore.temperature;
	let linkNotice = $state('');
	const writeViewLink = createViewLinkWriter(
		(url) => goto(url, { shallow: true, replace: true, reset: false }),
		(message) => (linkNotice = message)
	);
	onDestroy(writeViewLink.dispose);

	let selectedFamilies = $state<CategoryId[]>([...VIEW_DEFAULTS.explore.families]);
	let display = $state<ExploreDisplay>(VIEW_DEFAULTS.explore.display);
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
<div class="page-shell pt-6 pb-7.5 max-lg:pt-4">
	<p class="sr-only" role="status">{massAnnouncement}</p>
	<p class="text-muted" role="status" hidden={!linkNotice}>{linkNotice}</p>
	<div
		class="page-intro mb-4 items-center max-lg:mb-3 max-lg:flex-col max-lg:items-stretch max-lg:gap-3"
	>
		<h1 class="page-heading max-lg:text-[clamp(22px,4vw,30px)]">The periodic table.</h1>
		<div class="flex flex-1 items-center justify-end gap-2.5">
			<ElementSearch onchoose={locate} />
			<div class="hidden max-lg:block">
				<LayoutSwitch value={mobileView} onchange={(value) => (mobileView = value)} />
			</div>
		</div>
	</div>
	<div
		class="flex items-center gap-3.5 border-b border-border pb-2.5 max-lg:grid max-lg:grid-cols-2 max-lg:gap-3 max-lg:border-0 max-lg:p-0"
	>
		<div
			class="flex items-center gap-3 max-lg:flex max-lg:min-w-0 max-lg:flex-col max-lg:items-stretch max-lg:gap-[5px]"
		>
			<label
				class="text-sm font-semibold whitespace-nowrap text-ink max-lg:text-label max-lg:font-medium max-lg:text-muted"
				for="display">Color by</label
			><select
				class="min-h-12 min-w-55 border-2 border-accent bg-accent-soft px-3.5 py-2.5 text-base font-semibold transition-colors hover:bg-raised motion-reduce:transition-none max-lg:min-h-11 max-lg:w-full max-lg:min-w-0 max-lg:border max-lg:border-border max-lg:bg-surface max-lg:px-2 max-lg:py-0 max-lg:text-sm max-lg:font-medium"
				id="display"
				value={display}
				onchange={(event) => changeDisplay(event.currentTarget.value as typeof display)}
				><option value="families">Element family</option><option value="phase"
					>Physical state</option
				>{#each trendDefinitions as item}<option value={item.id}>{item.label}</option
					>{/each}</select
			>
		</div>
		<div
			class="hidden max-lg:flex max-lg:min-w-0 max-lg:flex-col max-lg:items-stretch max-lg:gap-[5px]"
		>
			<label class="max-lg:text-label max-lg:font-medium max-lg:text-muted" for="mobile-family"
				>Family</label
			><select
				class="max-lg:min-h-11 max-lg:w-full max-lg:min-w-0 max-lg:border max-lg:border-border max-lg:bg-surface max-lg:px-2 max-lg:py-0 max-lg:text-sm max-lg:font-medium"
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
			class="button quick-mass-add w-42.5 flex-[0_0_170px] px-3 whitespace-nowrap max-lg:hidden"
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
		<div
			class="heatmap-legend mt-2.5 flex flex-wrap items-center justify-end gap-x-4.5 gap-y-[5px] text-xs text-muted max-lg:justify-start max-lg:gap-x-3 max-lg:gap-y-[5px]"
		>
			<span>{trend.label} · {trend.unit}</span>
			<span
				class="flex items-center gap-[5px]"
				style:--heatmap-color={display === 'electronAffinity' ? trend.color : 'var(--color-accent)'}
			>
				{range.min}<i
					class="block h-2.5 w-20 rounded-xs border border-border [background:linear-gradient(90deg,var(--color-surface),color-mix(in_srgb,var(--heatmap-color)_30%,var(--color-surface)))]"
					aria-hidden="true"
				></i>{range.max}
			</span>
			<span
				class="flex items-center gap-1.5 before:box-content before:h-3 before:w-3.5 before:border before:border-dashed before:border-muted before:content-[''] before:[background:repeating-linear-gradient(135deg,transparent_0_4px,var(--color-border)_4px_5px)]"
				>Unknown</span
			>
		</div>
	{/if}
	{#snippet mobileAdd()}
		<button
			type="button"
			class="button quick-mass-add dock-add hidden w-42.5 flex-[0_0_170px] px-3 whitespace-nowrap max-lg:inline-flex max-lg:w-auto max-lg:min-w-0 max-lg:flex-1 max-lg:p-1.5 max-lg:text-xs"
			bind:this={mobileAddButton}
			aria-label={`Add ${preview.symbol} to mass, ${preview.name}`}
			onclick={(event) => addToMass(preview, event.currentTarget)}
			><Icon name="plus" size={16} />Add {preview.symbol} to mass</button
		>
	{/snippet}
	<div class="mt-3 max-lg:mt-4">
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
	<div
		class="mt-6 rounded-[9px] border border-border bg-surface px-5 pt-[17px] pb-[19px] max-lg:mt-5 max-lg:p-3.5"
	>
		<div class="mb-[9px] flex min-h-11 items-center justify-between text-2xs text-ink">
			<span>Element families</span>{#if selectedFamilies.length > 0}<button
					class="flex min-h-11 items-center gap-[5px] border-0 bg-transparent p-0 text-2xs text-accent"
					onclick={reset}><Icon name="reset" size={13} />Reset filters</button
				>{:else}<span class="text-muted max-lg:hidden"
					>Select families to highlight; click again to deselect</span
				>{/if}
		</div>
		<div
			class="family-legend flex flex-wrap gap-x-4 gap-y-1 max-lg:gap-x-4 max-lg:gap-y-0"
			aria-label="Filter by element family"
		>
			{#each categories as family}<button
					class="group/family flex min-h-11 items-center gap-1.5 border-0 bg-transparent px-0.5 py-[5px] text-2xs font-medium text-(--family-color) transition-opacity hover:underline hover:underline-offset-4 hover:opacity-100 data-[muted=true]:opacity-50 motion-reduce:transition-none max-lg:text-xs"
					data-muted={selectedFamilies.length > 0 && !selectedFamilies.includes(family.id)}
					style:--family-color={family.color}
					aria-pressed={selectedFamilies.includes(family.id)}
					onclick={() => filterFamily(family.id)}
					><span
						class="grid h-[13px] w-[13px] shrink-0 place-items-center rounded-xs bg-current"
						aria-hidden="true"
						><Icon
							class="invisible text-canvas group-aria-pressed/family:visible"
							name="check"
							size={11}
						/></span
					>{family.label}</button
				>{/each}
		</div>
	</div>
	<div
		class="flex items-center justify-between gap-5 px-0.5 pt-6 pb-0 max-lg:items-start max-lg:gap-3"
	>
		<div class="flex items-center gap-3">
			<span class="h-9 w-8 rounded-sm border border-border px-[5px] py-0.5 text-[8px] text-muted"
				>6 <b class="block text-center font-display text-[15px] leading-[1.1] text-ink">C</b></span
			>
			<p class="flex flex-col gap-[3px] text-2xs">
				<span class="text-muted"
					>Select to lock, Esc to unlock. Right-click or Shift+Enter to add to mass.</span
				>
			</p>
		</div>
		<a
			class="flex min-h-11 items-center gap-2.5 text-xs text-accent max-lg:max-w-30 max-lg:text-2xs"
			href="/trends/">Discover the patterns <Icon name="arrow-right" size={17} /></a
		>
	</div>
</div>

{#if configurationElement}
	<ElectronConfigurationDialog
		element={configurationElement}
		trigger={configurationTrigger}
		onclose={() => (configurationElement = null)}
	/>
{/if}
