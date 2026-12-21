<script lang="ts">
	import Icon from './Icon.svelte';
	import type { FormulaError } from '#lib/chemistry/formula.js';
	let {
		formula = $bindable(),
		error,
		onsubmit,
		onedit
	}: {
		formula: string;
		error: string;
		onsubmit: (event: SubmitEvent) => void;
		onedit: () => void;
	} = $props();
	let input: HTMLInputElement;
	export function focusError(issue: FormulaError | null) {
		input.focus();
		if (!issue) return;
		// Subscript normalization preserves UTF-16 offsets. The parser trims leading space.
		const start = formula.length - formula.trimStart().length + issue.position;
		input.setSelectionRange(start, start + issue.length);
	}
</script>

<div class="formula-workspace">
	<div class="workbench-intro">
		<span class="flask-mark"><Icon name="flask" size={24} /></span>
		<div>
			<h2 id="formula-heading">Start with a formula</h2>
			<p class="text-muted">Element symbols are case-sensitive.</p>
		</div>
	</div>
	<form class="formula-form" {onsubmit}>
		<label for="chemical-formula">Chemical formula</label>
		<div class="formula-entry">
			<input
				id="chemical-formula"
				name="formula"
				type="text"
				bind:this={input}
				bind:value={formula}
				oninput={onedit}
				aria-invalid={error ? 'true' : undefined}
				aria-describedby={error ? 'formula-help formula-error' : 'formula-help'}
				placeholder="e.g. Ca(OH)2"
				spellcheck="false"
				autocapitalize="off"
				autocomplete="off"
			/>
			<button class="button button-primary" type="submit"
				>Calculate <Icon name="arrow-right" size={18} /></button
			>
		</div>
		<p id="formula-help" class="formula-help text-muted">
			Use Ca(OH)2 for groups or CuSO4·5H2O for hydrates. Counts must be positive whole numbers.
		</p>
		{#if error}<p id="formula-error" class="formula-error" role="alert">{error}</p>{/if}
	</form>
</div>

<style>
	h2 {
		font-size: 20px;
		font-weight: 600;
		letter-spacing: -0.03em;
	}
	.formula-workspace {
		padding: 34px;
	}
	.workbench-intro {
		display: flex;
		align-items: flex-start;
		gap: 16px;
		margin-bottom: 30px;
	}
	.flask-mark {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 48px;
		height: 48px;
		border-radius: 12px;
		background: var(--surface-raised);
		color: var(--accent);
	}
	.workbench-intro p {
		margin: 8px 0 0;
		max-width: 44ch;
		font-size: 14px;
		line-height: 1.6;
	}
	.formula-form label {
		display: block;
		margin-bottom: 10px;
		font-size: 14px;
		font-weight: 500;
	}
	.formula-entry {
		display: flex;
		gap: 10px;
	}
	.formula-entry input {
		width: 100%;
		min-width: 0;
		height: 58px;
		padding: 0 18px;
		color: var(--text);
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 8px;
		font-family: var(--font-display);
		font-size: 24px;
		font-weight: 500;
	}
	.formula-entry input[aria-invalid='true'] {
		border-color: var(--danger, #ee9ca9);
	}
	.formula-entry input::placeholder {
		color: var(--muted);
		font-size: 20px;
		font-weight: 400;
	}
	.formula-entry .button {
		flex-shrink: 0;
		min-height: 58px;
		gap: 10px;
	}
	.formula-help {
		margin: 12px 0 0;
		font-size: 13px;
		line-height: 1.7;
		max-width: 65ch;
	}
	.formula-error {
		color: var(--danger, #ee9ca9);
		font-size: 14px;
		line-height: 1.6;
		margin: 12px 0 0;
	}

	.formula-workspace {
		padding-bottom: 0;
		min-width: 0;
	}
	.formula-error {
		overflow-wrap: anywhere;
	}
	@media (max-width: 1100px) {
		.formula-workspace {
			padding: 26px 26px 0;
		}
		.formula-entry {
			flex-wrap: wrap;
		}
		.formula-entry .button {
			min-height: 48px;
		}
	}
	@media (max-width: 760px) {
		.formula-workspace {
			padding: 18px;
		}
		.workbench-intro {
			display: none;
		}
		.formula-entry {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.formula-entry input {
			font-size: 20px;
			padding: 0 10px;
			height: 48px;
		}
		.formula-entry .button {
			padding-inline: 12px;
		}
		.formula-entry .button :global(svg) {
			display: none;
		}
		.formula-help {
			font-size: 12px;
			line-height: 1.5;
		}
	}
</style>
