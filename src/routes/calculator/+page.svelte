<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onDestroy, tick, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import FormulaDisplay from '#lib/components/FormulaDisplay.svelte';
	import CalculatorForm from '#lib/components/CalculatorForm.svelte';
	import MassResult from '#lib/components/MassResult.svelte';
	import masses from '#lib/data/masses.generated.json';
	import { calculatorUrl, VIEW_DEFAULTS, readCalculatorView } from '#lib/view-state.js';
	import { createViewLinkWriter } from '#lib/ui/view-link.js';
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
	const atomicMassFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5 });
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

<div class="page-shell calculator-page">
	<p class="text-muted" role="status" hidden={!linkNotice}>{linkNotice}</p>
	<header class="tool-header">
		<div>
			<h1 class="page-heading">Molar mass calculator</h1>
			<p class="text-muted">From a chemical formula to every atom’s contribution.</p>
		</div>
		<a class="button" href="/"><Icon name="table" size={18} /> Periodic table</a>
	</header>

	<section class="calculator-workbench panel" aria-label="Calculate molar mass">
		<CalculatorForm
			bind:this={entry}
			bind:formula
			{error}
			onsubmit={calculate}
			onedit={writeViewLink.invalidate}
		/>
		<MassResult bind:this={summary} {result} {isChanged} {massFormat} {countFormat} />
		<div class="formula-examples">
			<span class="examples-label">Try a formula</span>
			<div class="example-buttons">
				{#each examples as example}
					<button
						type="button"
						onclick={() => useExample(example.formula)}
						aria-label={`Calculate ${example.name}, ${example.formula}`}
						class:active={result?.formula === example.formula && !isChanged}
					>
						<span class="example-formula" aria-hidden="true"
							><FormulaDisplay formula={example.formula} /></span
						>
						<span class="example-name">{example.name}</span>
					</button>
				{/each}
			</div>
		</div>
	</section>
	<p class="sr-only" role="status">{notice}</p>

	{#if result}
		<section class="composition-section" aria-labelledby="composition-heading">
			<div class="composition-heading">
				<h2 id="composition-heading">Elemental composition</h2>
				<p class="text-muted">
					Composition of {result.formula}
				</p>
			</div>
			<div class="composition-panel panel">
				<table class="composition-table">
					<caption class="sr-only"
						>Elemental composition of {result.formula}: atom counts, atomic mass, total mass
						contribution, and percentage by mass</caption
					>
					<thead
						><tr
							><th scope="col">Element</th><th scope="col">Atoms</th><th scope="col"
								>Atomic mass <span>(u)</span></th
							><th scope="col">Contribution <span>(g/mol)</span></th><th scope="col"
								>Mass percentage</th
							></tr
						></thead
					>
					<tbody>
						{#each result.composition as entry (entry.element.symbol)}
							<tr
								style={`--element-color: var(--category-${entry.element.category}); --element-bg: var(--category-${entry.element.category}-bg)`}
							>
								<th scope="row"
									><a class="composition-element" href={`/element/${entry.element.number}/`}
										><span class="composition-symbol">{entry.element.symbol}</span><span
											class="composition-name"
											>{entry.element.name}<span class="element-number"
												>Atomic number {entry.element.number}</span
											></span
										></a
									></th
								>
								<td data-label="Atoms">{countFormat.format(entry.count)}</td>
								<td data-label="Atomic mass (u)"
									>{atomicMassFormat.format(entry.element.atomicMass)}</td
								>
								<td data-label="Contribution (g/mol)">{massFormat.format(entry.mass)}</td>
								<td class="percentage-cell" data-label="Mass percentage"
									><div class="percentage-value">{entry.percentage.toFixed(2)}<span>%</span></div>
									<div class="percentage-track" aria-hidden="true">
										<span style={`width: ${entry.percentage}%`}></span>
									</div></td
								>
							</tr>
						{/each}
					</tbody>
					<tfoot
						><tr
							><th scope="row">Total</th><td data-label="Atoms"
								>{countFormat.format(result.totalAtoms)}</td
							><td class="total-placeholder" aria-label="Atomic masses are not summed">—</td><td
								data-label="Molar mass (g/mol)">{massFormat.format(result.totalMass)}</td
							><td data-label="Mass percentage">100.00%</td></tr
						></tfoot
					>
				</table>
			</div>
		</section>
	{/if}

	<section class="calculation-explainer" aria-labelledby="how-it-works-heading">
		<div>
			<h2 id="how-it-works-heading">How the calculation works</h2>
			<p class="text-muted">
				Multiply each element’s atomic mass by its atom count, then add the contributions. Group
				counts apply to every atom inside the group.
			</p>
		</div>
		<div class="calculation-equation">
			<span>Molar mass</span><strong>Σ (atomic mass × atom count)</strong>
			<p class="text-muted">
				Values use this atlas’s atomic masses and are rounded only for display. Representative
				isotope masses are used where an element has no stable isotopes.
			</p>
		</div>
	</section>
</div>

<style>
	.calculator-page {
		padding-bottom: 64px;
	}
	.tool-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 20px;
		margin-bottom: 32px;
	}
	.tool-header p {
		margin-top: 10px;
		font-size: 15px;
		line-height: 1.6;
	}
	.tool-header > .button {
		flex-shrink: 0;
		margin-top: 4px;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
		letter-spacing: -0.03em;
	}
	.calculator-workbench {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
		overflow: hidden;
	}
	.formula-examples {
		padding: 28px 34px 34px;
		min-width: 0;
	}
	.examples-label {
		display: block;
		margin-bottom: 12px;
		color: var(--muted);
		font-size: 13px;
	}
	.example-buttons {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	.example-buttons button {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 6px;
		min-height: 76px;
		padding: 12px 16px;
		text-align: left;
		color: var(--text);
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 8px;
		cursor: pointer;
		font: inherit;
		transition:
			background var(--motion-fast),
			border-color var(--motion-fast);
	}
	.example-buttons button:hover {
		border-color: var(--accent);
		background: var(--surface-raised);
	}
	.example-buttons button.active {
		border-color: color-mix(in srgb, var(--accent) 65%, var(--border));
		background: color-mix(in srgb, var(--accent) 7%, var(--bg));
	}
	.example-formula {
		overflow-wrap: anywhere;
		max-width: 100%;
		font-family: var(--font-display);
		font-size: 20px;
		font-weight: 500;
	}
	.example-name {
		font-size: 12px;
		color: var(--muted);
		line-height: 1.5;
	}
	.composition-heading p,
	.example-name {
		overflow-wrap: anywhere;
	}
	.composition-section {
		margin-top: 36px;
	}
	.composition-heading {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 18px;
	}
	.composition-heading p {
		font-size: 14px;
		margin: 0;
		min-height: 1.6em;
		line-height: 1.6;
	}
	.composition-panel {
		overflow: hidden;
	}
	.composition-table {
		border-collapse: collapse;
		width: 100%;
		font-size: 14px;
	}
	.composition-table th,
	.composition-table td {
		text-align: left;
		padding: 22px 24px;
		font-variant-numeric: tabular-nums;
	}
	.composition-table thead th {
		background: var(--surface-raised);
		font-size: 13px;
		color: var(--muted);
		font-weight: 400;
		padding-top: 18px;
		padding-bottom: 18px;
	}
	.composition-table thead th span {
		font-size: 11px;
	}
	.composition-table tbody th,
	.composition-table tbody td {
		border-bottom: 1px solid var(--border);
	}
	.composition-table tbody th {
		font-weight: 400;
	}
	.composition-table tbody tr:hover {
		background: var(--surface-raised);
	}
	.composition-element {
		display: flex;
		align-items: center;
		gap: 14px;
		color: var(--text);
		text-decoration: none;
		width: fit-content;
		border-radius: 4px;
	}
	.composition-element:hover .composition-name {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.composition-symbol {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 50px;
		height: 50px;
		flex-shrink: 0;
		font-family: var(--font-display);
		font-size: 24px;
		font-weight: 500;
		border-radius: 8px;
		color: var(--element-color);
		background: var(--element-bg);
		border: 1px solid color-mix(in srgb, var(--element-color) 30%, var(--border));
	}
	.composition-name {
		display: block;
		font-size: 15px;
		line-height: 1.5;
	}
	.element-number {
		display: block;
		font-size: 12px;
		color: var(--muted);
	}
	.percentage-cell {
		width: 23%;
	}
	.percentage-value {
		margin-bottom: 8px;
	}
	.percentage-value > span {
		color: var(--muted);
		margin-left: 2px;
	}
	.percentage-track {
		height: 5px;
		border-radius: 4px;
		background: var(--bg);
		overflow: hidden;
	}
	.percentage-track > span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--element-color);
	}
	.composition-table tfoot {
		background: var(--surface-raised);
	}
	.composition-table tfoot th {
		font-weight: 500;
	}
	.composition-table tfoot td {
		font-weight: 500;
	}
	.total-placeholder {
		color: var(--muted);
	}
	.calculation-explainer {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 64px;
		margin-top: 36px;
		padding: 30px 4px 0;
		border-top: 1px solid var(--border);
	}
	.calculation-explainer h2 {
		font-size: 18px;
	}
	.calculation-explainer p {
		font-size: 13px;
		line-height: 1.8;
		max-width: 60ch;
		margin: 12px 0 0;
	}
	.calculation-equation > span {
		display: block;
		color: var(--muted);
		font-size: 13px;
		margin-bottom: 8px;
	}
	.calculation-equation > strong {
		font-family: var(--font-display);
		font-size: 21px;
		font-weight: 500;
	}

	@media (max-width: 1100px) {
		.calculator-workbench {
			grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		}
		.composition-table th,
		.composition-table td {
			padding-left: 16px;
			padding-right: 16px;
		}
	}
	@media (max-width: 760px) {
		.calculator-workbench {
			grid-template-columns: minmax(0, 1fr);
		}
		.formula-examples {
			padding: 18px;
		}
		.tool-header > .button,
		.tool-header p {
			display: none;
		}
		.tool-header {
			margin-bottom: 16px;
		}
		.page-heading {
			font-size: 24px;
		}
		.composition-heading {
			display: block;
		}
		.composition-heading p {
			margin-top: 8px;
		}
		.composition-table,
		.composition-table tbody,
		.composition-table tfoot {
			display: block;
		}
		.composition-table thead {
			display: none;
		}
		.composition-table tbody tr {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px 20px;
			padding: 20px;
			border-bottom: 1px solid var(--border);
		}
		.composition-table th,
		.composition-table td {
			padding: 0;
		}
		.composition-table tbody th,
		.composition-table tbody td {
			border: 0;
		}
		.composition-table tbody th {
			grid-column: 1 / -1;
		}
		.composition-table td::before {
			content: attr(data-label);
			display: block;
			color: var(--muted);
			font-size: 12px;
			font-weight: 400;
			margin-bottom: 6px;
		}
		.composition-table .percentage-cell {
			width: auto;
		}
		.composition-table tfoot tr {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px 20px;
			padding: 20px;
		}
		.composition-table tfoot th {
			grid-column: 1 / -1;
		}
		.composition-table tfoot .total-placeholder {
			display: none;
		}
		.calculation-explainer {
			grid-template-columns: 1fr;
			gap: 24px;
			margin-top: 28px;
		}
	}
	@media (max-width: 440px) {
		.tool-header {
			flex-direction: column;
			gap: 16px;
		}
		.example-buttons {
			gap: 8px;
		}
		.example-buttons button {
			padding: 12px;
			min-height: 80px;
		}
		.example-formula {
			font-size: 18px;
		}
		.calculation-equation > strong {
			font-size: 19px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.example-buttons button {
			transition: none;
		}
	}
</style>
