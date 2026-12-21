<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onDestroy, tick, untrack } from 'svelte';
	import Icon from '#lib/components/shared/Icon.svelte';
	import FormulaDisplay from '#lib/components/calculator/FormulaDisplay.svelte';
	import CompositionTable from '#lib/components/calculator/CompositionTable.svelte';
	import CalculatorForm from '#lib/components/calculator/CalculatorForm.svelte';
	import MassResult from '#lib/components/calculator/MassResult.svelte';
	import masses from '#lib/data/generated/masses.generated.json' with { type: 'json' };
	import { calculatorUrl, VIEW_DEFAULTS, readCalculatorView } from '#lib/app/view-state.js';
	import { createViewLinkWriter } from '#lib/app/view-link.js';
	import {
		FormulaError,
		calculateMolarMass,
		normalizeFormula,
		type MolarMassResult
	} from '#lib/chemistry/formula.js';

	let formula = $state(VIEW_DEFAULTS.calculator.formula);
	let result = $state<MolarMassResult | null>(
		calculateMolarMass(VIEW_DEFAULTS.calculator.formula, masses)
	);
	let error = $state('');
	let notice = $state('');
	let linkNotice = $state('');
	const writeViewLink = createViewLinkWriter(
		(url) => goto(url, { shallow: true, replace: true, reset: false }),
		(message) => (linkNotice = message)
	);
	onDestroy(writeViewLink.dispose);
	let lastUrlFormula: string | undefined;
	let entry: CalculatorForm;
	let summary: MassResult;
	let issue: FormulaError | null = null;
	const massFormat = new Intl.NumberFormat('en-US', {
		minimumFractionDigits: 3,
		maximumFractionDigits: 3
	});
	const countFormat = new Intl.NumberFormat('en-US');
	const examples = [
		{ formula: 'H2O', name: 'Water' },
		{ formula: 'C6H12O6', name: 'Glucose' },
		{ formula: 'Ca(OH)2', name: 'Calcium hydroxide' },
		{ formula: 'CuSO4·5H2O', name: 'Copper sulfate pentahydrate' }
	];

	const isChanged = $derived(
		result !== null && normalizeFormula(formula).replace(/\s+/g, '') !== result.formula
	);
	const effectiveUrl = $derived(page.shallow?.url ?? page.url);

	function compute(value: string): boolean {
		try {
			result = calculateMolarMass(value, masses);
			issue = null;
			error = '';
			notice = `${result.formula}: ${massFormat.format(result.totalMass)} grams per mole, ${result.totalAtoms} atoms in the formula.`;
			return true;
		} catch (cause) {
			result = null;
			issue = cause instanceof FormulaError ? cause : null;
			error =
				cause instanceof Error
					? cause.message
					: 'This formula could not be calculated. Check the element symbols and counts.';
			notice = '';
			return false;
		}
	}

	$effect(() => {
		const fromUrl = readCalculatorView(effectiveUrl.searchParams).formula;
		linkNotice = '';
		if (fromUrl !== lastUrlFormula) {
			lastUrlFormula = fromUrl;
			untrack(() => {
				formula = fromUrl;
				compute(fromUrl);
			});
		}
	});

	async function calculate(event?: SubmitEvent) {
		event?.preventDefault();
		writeViewLink.invalidate();
		const pathname = effectiveUrl.pathname;
		const submittedFormula = formula;
		if (!compute(formula)) {
			await tick();
			if (effectiveUrl.pathname === pathname && formula === submittedFormula && error)
				entry?.focusError(issue);
			return;
		}
		const write = writeViewLink(calculatorUrl(effectiveUrl, result!.formula));
		await tick();
		if (effectiveUrl.pathname === pathname && formula === submittedFormula) summary?.reveal();
		await write;
	}

	async function useExample(value: string) {
		formula = value;
		await calculate();
	}
</script>

<svelte:head>
	<title>Molar mass calculator | Periodicity</title>
	<meta
		name="description"
		content="Calculate the molar mass and elemental composition of a chemical formula. Supports nested parentheses, brackets, and hydrates."
	/>
</svelte:head>

<div class="page-shell pb-16">
	<p class="text-muted" role="status" hidden={!linkNotice}>{linkNotice}</p>
	<header
		class="mb-8 flex items-start justify-between gap-5 max-md:mb-4 max-[441px]:flex-col max-[441px]:gap-4"
	>
		<div>
			<h1 class="page-heading max-md:text-2xl">Molar mass calculator</h1>
			<p class="mt-2.5 text-[15px] leading-[1.6] text-muted max-md:hidden">
				From a chemical formula to every atom’s contribution.
			</p>
		</div>
		<a class="button mt-1 shrink-0 max-md:hidden" href="/"
			><Icon name="table" size={18} /> Periodic table</a
		>
	</header>

	<section
		class="panel grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] overflow-hidden max-xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] max-md:grid-cols-1"
		aria-label="Calculate molar mass"
	>
		<CalculatorForm
			bind:this={entry}
			bind:formula
			{error}
			onsubmit={calculate}
			onedit={writeViewLink.invalidate}
		/>
		<MassResult bind:this={summary} {result} {isChanged} {massFormat} {countFormat} />
		<div class="min-w-0 px-8.5 pt-7 pb-8.5 max-md:p-4.5">
			<span class="mb-3 block text-label text-muted">Try a formula</span>
			<div class="grid grid-cols-2 gap-2.5 max-[441px]:gap-2">
				{#each examples as example}
					<button
						class="flex min-h-19 cursor-pointer flex-col items-start justify-center gap-1.5 rounded-lg border border-border bg-canvas px-4 py-3 text-left text-ink transition-colors hover:border-accent hover:bg-raised data-[active=true]:border-[color-mix(in_srgb,var(--color-accent)_65%,var(--color-border))] data-[active=true]:bg-[color-mix(in_srgb,var(--color-accent)_7%,var(--color-canvas))] motion-reduce:transition-none max-[441px]:min-h-20 max-[441px]:p-3"
						type="button"
						onclick={() => useExample(example.formula)}
						aria-label={`Calculate ${example.name}, ${example.formula}`}
						data-active={result?.formula === example.formula && !isChanged}
					>
						<span
							class="max-w-full font-display text-xl font-medium wrap-anywhere max-[441px]:text-lg"
							aria-hidden="true"><FormulaDisplay formula={example.formula} /></span
						>
						<span class="text-xs leading-normal wrap-anywhere text-muted">{example.name}</span>
					</button>
				{/each}
			</div>
		</div>
	</section>
	<p class="sr-only" role="status">{notice}</p>

	{#if result}
		<CompositionTable {result} {massFormat} {countFormat} />
	{/if}

	<section
		class="mt-9 grid grid-cols-2 gap-16 border-t border-border px-1 pt-7.5 pb-0 max-md:mt-7 max-md:grid-cols-1 max-md:gap-6"
		aria-labelledby="how-it-works-heading"
	>
		<div>
			<h2 class="text-lg font-semibold tracking-[-0.03em]" id="how-it-works-heading">
				How the calculation works
			</h2>
			<p class="mt-3 max-w-[60ch] text-label leading-[1.8] text-muted">
				Multiply each element’s atomic mass by its atom count, then add the contributions. Group
				counts apply to every atom inside the group.
			</p>
		</div>
		<div>
			<span class="mb-2 block text-label text-muted">Molar mass</span><strong
				class="font-display text-[21px] font-medium max-[441px]:text-[19px]"
				>Σ (atomic mass × atom count)</strong
			>
			<p class="mt-3 max-w-[60ch] text-label leading-[1.8] text-muted">
				Values use this atlas’s atomic masses and are rounded only for display. Representative
				isotope masses are used where an element has no stable isotopes.
			</p>
		</div>
	</section>
</div>
