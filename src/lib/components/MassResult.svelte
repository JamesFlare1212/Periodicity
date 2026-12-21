<script lang="ts">
	import Icon from './Icon.svelte';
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

<div class="mass-result" class:changed={isChanged}>
	{#if result}
		<div class="result-topline">
			<span>Calculated molar mass</span><span class="result-badge"
				><Icon name="check" size={14} /> {isChanged ? 'Previous result' : 'Calculated'}</span
			>
		</div>
		<div class="result-formula" aria-label={`Formula ${result.formula}`}>
			<FormulaDisplay formula={result.formula} />
		</div>
		<div class="mass-value" bind:this={value}>
			<strong>{massFormat.format(result.totalMass)}</strong><span>g/mol</span>
		</div>
		<div class="formula-totals">
			<span
				><strong>{countFormat.format(result.totalAtoms)}</strong>
				{result.totalAtoms === 1 ? 'atom' : 'atoms'} in the formula</span
			><span
				><strong>{result.composition.length}</strong>
				{result.composition.length === 1 ? 'element' : 'elements'}</span
			>
		</div>
		{#if isChanged}<p class="changed-note">
				Formula changed. Select Calculate to update this result.
			</p>{:else}<p class="result-note">The mass of one mole of this formula’s atoms.</p>{/if}
	{:else}
		<div class="result-empty">
			<Icon name="flask" size={40} />
			<h3>Check your formula</h3>
			<p>Correct the highlighted field or choose an example to calculate its molar mass.</p>
		</div>
	{/if}
</div>

<style>
	.mass-result {
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 34px;
		background: var(--surface-raised);
		border-left: 1px solid var(--border);
		min-width: 0;
	}
	.result-topline {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		color: var(--muted);
		font-size: 13px;
	}
	.result-badge {
		display: flex;
		align-items: center;
		gap: 5px;
		white-space: nowrap;
		color: var(--accent);
		border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
		background: color-mix(in srgb, var(--accent) 8%, transparent);
		padding: 5px 9px;
		border-radius: 20px;
		font-size: 11px;
		min-width: 116px;
		justify-content: center;
	}
	.result-formula {
		color: var(--accent);
		font-family: var(--font-display);
		font-weight: 500;
		font-size: clamp(38px, 4.5vw, 64px);
		line-height: 1.2;
		letter-spacing: -0.04em;
		margin: 42px 0 18px;
		overflow-wrap: anywhere;
	}
	.mass-value {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 10px;
	}
	.mass-value strong {
		font-family: var(--font-display);
		font-size: clamp(36px, 4vw, 55px);
		font-weight: 500;
		line-height: 1.15;
		letter-spacing: -0.055em;
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
		min-width: 0;
	}
	.mass-value > span {
		color: var(--muted);
		font-size: 18px;
	}
	.formula-totals {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 20px;
		padding-top: 24px;
		margin-top: 30px;
		border-top: 1px solid var(--border);
		font-size: 13px;
		color: var(--muted);
	}
	.formula-totals strong {
		color: var(--text);
		font-weight: 500;
	}
	.result-note,
	.changed-note {
		margin: 12px 0 0;
		color: var(--muted);
		font-size: 12px;
		line-height: 1.6;
		min-height: 3.2em;
	}
	.changed-note {
		color: var(--accent);
	}
	.changed .result-badge {
		color: var(--muted);
		border-color: var(--border);
		background: transparent;
	}
	.result-empty {
		text-align: center;
		color: var(--muted);
		padding: 30px 0;
	}
	.result-empty :global(svg) {
		margin: 0 auto 16px;
	}
	.result-empty h3 {
		color: var(--text);
		font-size: 20px;
		font-weight: 500;
		margin: 0;
	}
	.result-empty p {
		max-width: 32ch;
		margin: 12px auto 0;
		line-height: 1.7;
		font-size: 14px;
	}

	.mass-result {
		grid-column: 2;
		grid-row: 1 / 3;
	}
	@media (max-width: 1100px) {
		.mass-result {
			padding: 26px;
		}
		.result-topline {
			flex-wrap: wrap;
		}
	}
	@media (max-width: 760px) {
		.mass-result {
			grid-column: auto;
			grid-row: auto;
			padding: 18px;
			border-left: 0;
			border-top: 1px solid var(--border);
			border-bottom: 1px solid var(--border);
		}
		.result-formula {
			font-size: 30px;
			margin: 14px 0 6px;
		}
		.mass-value strong {
			font-size: clamp(32px, 9vw, 44px);
		}
		.formula-totals {
			margin-top: 12px;
			padding-top: 12px;
		}
		.result-note {
			display: none;
		}
		.result-topline {
			flex-wrap: nowrap;
			font-size: 12px;
		}
		.result-empty {
			padding: 4px 0;
		}
		.result-empty :global(svg) {
			display: none;
		}
	}
</style>
