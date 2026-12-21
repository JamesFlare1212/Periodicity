<script lang="ts">
	import { goto } from '$app/navigation';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { onDestroy, tick } from 'svelte';
	import PropertyComparison from '#lib/components/compare/PropertyComparison.svelte';
	import Icon from '#lib/components/shared/Icon.svelte';
	import ElementSearch from '#lib/components/table/ElementSearch.svelte';
	import { getComparison } from '#lib/app/comparison.js';
	import PeriodicTablePicker from '#lib/components/table/PeriodicTablePicker.svelte';
	import { categoryById, getElement, type Element } from '#lib/data/elements.js';
	import { compareUrl, readCompareView } from '#lib/app/view-state.js';
	import { createViewLinkWriter } from '#lib/app/view-link.js';

	const comparison = getComparison();

	let pending = $state(false);
	let notice = $state('');
	let picker: PeriodicTablePicker;
	const writeSelection = createViewLinkWriter(
		(url) => goto(url, { shallow: true, replace: true, reset: false }),
		(message) => (notice = message),
		{ failureMessage: 'The comparison could not be updated. Try again.' }
	);
	onDestroy(writeSelection.dispose);

	const effectiveUrl = $derived(page.shallow?.url ?? page.url);
	$effect(() => {
		comparison.numbers = selected.map((element) => element.number);
		notice = '';
	});
	const selected = $derived(
		readCompareView(browser ? effectiveUrl.searchParams : new URLSearchParams()).elements.map(
			(number) => getElement(number)!
		)
	);
	const presets = [
		{ name: 'Carbon’s group', elements: [6, 14, 32, 50] },
		{ name: 'Elements of life', elements: [1, 6, 7, 8] }
	];

	async function setSelection(next: Element[], message: string): Promise<URL | null> {
		if (pending) return null;
		pending = true;
		try {
			const url = compareUrl(
				effectiveUrl,
				next.map((element) => element.number)
			);
			if (!(await writeSelection(url))) return null;
			notice = message;
			return url;
		} finally {
			pending = false;
		}
	}

	function selectionCount(count: number) {
		return `${count} ${count === 1 ? 'element' : 'elements'} selected.`;
	}
	function toggleElement(element: Element) {
		if (pending) return;
		if (selected.some((chosen) => chosen.number === element.number)) {
			const next = selected.filter((chosen) => chosen.number !== element.number);
			void setSelection(next, `Removed ${element.name}. ${selectionCount(next.length)}`);
		} else if (selected.length < 4) {
			void setSelection(
				[...selected, element],
				`Added ${element.name}. ${selectionCount(selected.length + 1)}`
			);
		} else {
			notice = 'Four elements selected. Remove an element to choose another.';
		}
	}

	async function removeElement(element: Element) {
		if (pending) return;
		const next = selected.filter((chosen) => chosen.number !== element.number);
		const applied = await setSelection(
			next,
			`Removed ${element.name}. ${selectionCount(next.length)}`
		);
		if (!applied) return;
		await tick();
		if (effectiveUrl.href === applied.href) picker?.focusElement(element.number);
	}

	async function clearSelection() {
		if (pending) return;
		const applied = await setSelection(
			[],
			'Comparison cleared. Select elements from the periodic table.'
		);
		if (!applied) return;
		await tick();
		if (effectiveUrl.href === applied.href) picker?.focusElement(1);
	}

	function addSearchMatch(element: Element) {
		if (selected.some((item) => item.number === element.number)) {
			notice = element.name + ' is already selected.';
			return;
		}
		toggleElement(element);
	}
	function preset(identifiers: number[]) {
		const next = identifiers.map((identifier) => getElement(identifier)!).filter(Boolean);
		void setSelection(next, `Comparing ${next.map((element) => element.name).join(', ')}.`);
	}
</script>

<svelte:head>
	<title>Compare elements | Periodicity</title>
	<meta
		name="description"
		content="Compare up to four chemical elements side by side, from atomic structure to melting points and density."
	/>
</svelte:head>

<div class="page-shell compare-page pb-16">
	<header class="page-intro">
		<div>
			<h1 class="page-heading">Compare elements</h1>
			<p class="page-description">Compare up to four elements side by side.</p>
		</div>
	</header>

	<section
		class="selection-panel panel p-6 max-md:p-4 max-lg:[&_[data-element]]:scroll-mt-7.5"
		aria-labelledby="selection-heading"
	>
		<div
			class="mb-4 flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-1.5"
		>
			<h2 id="selection-heading" class="sr-only text-xl font-semibold tracking-[-0.03em]">
				Select elements
			</h2>
			<ElementSearch
				onchoose={addSearchMatch}
				disabled={selected.length >= 4}
				label="Add an element to comparison"
			/>
			<div class="flex items-center gap-4 max-sm:justify-between">
				<span class="text-sm whitespace-nowrap text-muted tabular-nums max-[441px]:text-xs"
					>{selected.length} of 4 selected</span
				>
				<button
					class="min-h-11 rounded-[7px] border border-border bg-transparent px-3 py-0 text-label whitespace-nowrap text-muted enabled:hover:bg-raised enabled:hover:text-ink"
					type="button"
					disabled={pending || selected.length === 0}
					onclick={clearSelection}>Clear all</button
				>
			</div>
		</div>

		<div
			class="selection-tray max-lg:sticky max-lg:top-0 max-lg:z-3 max-lg:flex max-lg:flex-wrap max-lg:items-center max-lg:justify-between max-lg:gap-x-2 max-lg:gap-y-0.5 max-lg:border-b max-lg:border-border max-lg:bg-surface max-lg:px-0 max-lg:py-1.5"
		>
			<div
				class="selected-elements flex min-h-11 flex-wrap items-center gap-2 max-lg:gap-[5px]"
				aria-label="Selected elements"
			>
				{#if selected.length > 0}
					{#each selected as element (element.number)}
						<button
							type="button"
							class="selected-element inline-flex min-h-11 items-center gap-2.5 rounded-[7px] border border-[color-mix(in_srgb,var(--element-color)_34%,var(--color-border))] bg-(--element-bg) px-3 py-2 text-label text-ink enabled:hover:border-(--element-color) max-lg:gap-1 max-lg:px-[9px] max-lg:py-1.5"
							style:--element-color={categoryById[element.category].color}
							style:--element-bg={categoryById[element.category].background}
							aria-label={`Remove ${element.name} from comparison`}
							onclick={() => removeElement(element)}
							disabled={pending}
						>
							<strong
								class="font-display text-xl leading-none font-medium text-(--element-color) max-lg:text-[17px]"
								>{element.symbol}</strong
							>
							<span class="max-lg:hidden">{element.name}</span>
							<Icon class="text-muted" name="close" size={14} />
						</button>
					{/each}
				{:else}
					<p class="text-sm leading-normal text-muted">Search or select an element below.</p>
				{/if}
			</div>
			{#if selected.length}
				<a
					class="hidden max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:gap-1 max-lg:text-label max-lg:text-accent"
					href="#properties-heading"
					>View comparison · {selected.length}/4<Icon name="chevron-down" size={15} /></a
				>
			{/if}
		</div>
		<p
			class="mt-3 mb-5 min-h-[21px] text-label leading-[1.6] text-muted"
			id="selection-instructions"
		>
			{selected.length >= 4
				? 'Remove an element to choose another.'
				: 'Select an element again to remove it.'}
		</p>

		<PeriodicTablePicker
			bind:this={picker}
			{selected}
			{pending}
			descriptionId="selection-instructions"
			comparisonHref="#properties-heading"
			onselect={toggleElement}
		/>

		<div
			class="mt-5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 border-t border-border pt-3 max-xl:block"
		>
			<p class="text-label leading-[1.6] text-muted">
				Your selection is saved in this page’s link.
			</p>
			<div
				class="flex flex-wrap items-center gap-2 text-label max-xl:mt-[5px]"
				aria-label="Suggested comparisons"
			>
				<span class="text-muted">Try</span>
				{#each presets as item}
					<button
						class="min-h-11 rounded-md px-2.5 py-0 text-accent hover:bg-raised"
						type="button"
						onclick={() => preset(item.elements)}
						disabled={pending}
					>
						{item.name}
					</button>
				{/each}
			</div>
		</div>
		<p class="sr-only" role="status">{notice}</p>
	</section>

	{#if selected.length > 0}
		<PropertyComparison {selected} />
	{/if}
</div>
