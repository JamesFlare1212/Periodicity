<script lang="ts">
	import Icon from '#lib/components/shared/Icon.svelte';
	import FormulaDisplay from './FormulaDisplay.svelte';
	import type { MolarMassResult } from '#lib/chemistry/formula.js';
	let {
		result,
		isChanged,
		massFormat,
		countFormat
	}: {
		result: MolarMassResult | null;
		isChanged: boolean;
		massFormat: Intl.NumberFormat;
		countFormat: Intl.NumberFormat;
	} = $props();
	let value: HTMLDivElement | undefined = $state();
	export function reveal() {
		if (!value || !matchMedia('(max-width:760px)').matches) return;
		const rect = value.getBoundingClientRect();
		if (rect.bottom > innerHeight || rect.top < 0) value.scrollIntoView({ block: 'center' });
	}
</script>

<div
	class="mass-result col-start-2 row-start-1 row-end-3 flex min-w-0 flex-col justify-center border-l border-border bg-raised p-8.5 max-xl:p-6.5 max-md:col-auto max-md:row-auto max-md:border-y max-md:border-l-0 max-md:p-4.5"
>
	{#if result}
		<div
			class="flex items-center justify-between gap-3 text-label text-muted max-xl:flex-wrap max-md:flex-nowrap max-md:text-xs"
		>
			<span>Calculated molar mass</span><span
				class={[
					'flex min-w-29 items-center justify-center gap-[5px] rounded-[20px] border px-[9px] py-[5px] text-2xs whitespace-nowrap',
					isChanged ? 'border-border text-muted' : 'border-accent/22 bg-accent/8 text-accent'
				]}><Icon name="check" size={14} /> {isChanged ? 'Previous result' : 'Calculated'}</span
			>
		</div>
		<div
			class="result-formula mt-10.5 mb-4.5 font-display text-[clamp(38px,4.5vw,64px)] leading-[1.2] font-medium tracking-[-0.04em] wrap-anywhere text-accent max-md:mt-3.5 max-md:mb-1.5 max-md:text-3xl"
			aria-label={`Formula ${result.formula}`}
		>
			<FormulaDisplay formula={result.formula} />
		</div>
		<div class="mass-value flex flex-wrap items-baseline gap-2.5" bind:this={value}>
			<strong
				class="min-w-0 font-display text-[clamp(36px,4vw,55px)] leading-[1.15] font-medium tracking-[-0.055em] wrap-anywhere tabular-nums max-md:text-[clamp(32px,9vw,44px)]"
				>{massFormat.format(result.totalMass)}</strong
			><span class="text-lg text-muted">g/mol</span>
		</div>
		<div
			class="mt-7.5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-6 text-label text-muted max-md:mt-3 max-md:pt-3"
		>
			<span
				><strong class="font-medium text-ink">{countFormat.format(result.totalAtoms)}</strong>
				{result.totalAtoms === 1 ? 'atom' : 'atoms'} in the formula</span
			><span
				><strong class="font-medium text-ink">{result.composition.length}</strong>
				{result.composition.length === 1 ? 'element' : 'elements'}</span
			>
		</div>
		{#if isChanged}<p class="mt-3 min-h-[3.2em] text-xs leading-[1.6] text-accent">
				Formula changed. Select Calculate to update this result.
			</p>{:else}<p class="mt-3 min-h-[3.2em] text-xs leading-[1.6] text-muted max-md:hidden">
				The mass of one mole of this formula’s atoms.
			</p>{/if}
	{:else}
		<div class="px-0 py-7.5 text-center text-muted max-md:px-0 max-md:py-1">
			<Icon class="mb-4 inline align-baseline max-md:hidden" name="flask" size={40} />
			<h3 class="text-xl font-medium text-ink">Check your formula</h3>
			<p class="mx-auto mt-3 max-w-[32ch] text-sm leading-[1.7]">
				Correct the highlighted field or choose an example to calculate its molar mass.
			</p>
		</div>
	{/if}
</div>
