<script lang="ts">
	import { scrollRegion } from '#lib/components/shared/focus.js';
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/shared/Icon.svelte';
	import FormulaDisplay from './FormulaDisplay.svelte';
	import type { Element } from '#lib/data/elements.js';
	import type { MolarMassResult } from '#lib/chemistry/formula.js';

	let {
		selection,
		result,
		onundo,
		onclose,
		mobileAdd,
		embedded = false
	}: {
		selection: Element[];
		result: MolarMassResult;
		onundo: () => void;
		onclose: () => void;
		mobileAdd: Snippet;
		embedded?: boolean;
	} = $props();
	const massFormat = new Intl.NumberFormat('en-US', {
		maximumFractionDigits: 3,
		useGrouping: false
	});
	let formula = $derived(
		result.composition
			.map(({ element, count }) => `${element.symbol}${count > 1 ? count : ''}`)
			.join('')
	);
</script>

<section
	class="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-hidden rounded-xl border border-border bg-surface px-4.5 py-3 data-[embedded=true]:rounded-none data-[embedded=true]:border-0 data-[embedded=true]:bg-transparent max-lg:h-auto max-lg:gap-[5px] max-lg:px-3.5 max-lg:py-1.5"
	data-embedded={embedded}
	aria-label="Quick molar mass calculation"
>
	<header class="flex items-center justify-between gap-2">
		<h2 class="flex items-center gap-2 text-[15px] text-muted">
			<Icon name="calculator" size={18} /> Molar mass
		</h2>
		<div class="flex gap-2">
			<button
				type="button"
				class="icon-button border-transparent text-muted"
				aria-label="Undo last atom"
				title="Undo last atom"
				onclick={onundo}><Icon name="arrow-left" size={18} /></button
			>
			<button
				type="button"
				class="icon-button border-transparent text-muted"
				aria-label="Close and clear molar mass calculation"
				title="Close and clear (Escape)"
				onclick={onclose}><Icon name="close" size={18} /></button
			>
		</div>
	</header>
	<div
		class="min-h-7 flex-1 [scrollbar-color:var(--color-border)_var(--color-surface)] [scrollbar-gutter:stable] overflow-y-auto text-[clamp(14px,1.5vw,20px)] leading-[1.7] text-muted tabular-nums max-lg:max-h-10 max-lg:min-h-5.5 max-lg:flex-none max-lg:text-sm"
		{...scrollRegion('Atomic mass addition')}
	>
		{#each selection as element, index}
			<span class="inline-block whitespace-nowrap">
				{#if index > 0}<span class="mx-2">+</span>{/if}
				{massFormat.format(element.atomicMass)}
			</span>
		{/each}
	</div>
	<div class="mass-result flex items-baseline justify-between gap-3 font-display max-lg:gap-1.5">
		<div
			class="flex max-h-[1.4em] min-w-0 [scrollbar-color:var(--color-border)_var(--color-surface)] [scrollbar-gutter:stable] flex-wrap gap-x-1 gap-y-0 overflow-y-auto text-[clamp(20px,2vw,28px)] leading-[1.4] [--formula-sub-offset:0.25em]"
			{...scrollRegion(`Formula ${result.formula}`)}
		>
			<FormulaDisplay {formula} wrapAtoms />
		</div>
		<div class="flex shrink-0 items-baseline gap-2 tabular-nums">
			<span class="text-2xl text-muted" aria-hidden="true">=</span>
			<span
				class="mass-value text-[clamp(26px,2.8vw,38px)] leading-[1.2] text-accent max-lg:text-[22px]"
				>{massFormat.format(result.totalMass)}</span
			>
			<span class="text-xs text-muted">g/mol</span>
		</div>
	</div>
	<footer class="flex items-center justify-between gap-2 text-2xs text-muted">
		{@render mobileAdd()}
		<p class="max-lg:hidden">
			{result.totalAtoms}
			{result.totalAtoms === 1 ? 'atom' : 'atoms'} · Right-click to add more
		</p>
		<a
			class="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-accent hover:underline hover:underline-offset-4 max-lg:flex-1 max-lg:justify-center"
			href={`/calculator/?formula=${encodeURIComponent(result.formula)}`}
			>Full calculator<Icon name="arrow-right" size={14} /></a
		>
	</footer>
</section>
