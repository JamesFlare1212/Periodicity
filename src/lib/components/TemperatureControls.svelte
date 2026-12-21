<script lang="ts">
	import { elements, getPhaseAtTemperature } from '#lib/data/elements.js';
	import { VIEW_DEFAULTS } from '#lib/view-state.js';
	import Icon from './Icon.svelte';
	const DEFAULT_TEMPERATURE = VIEW_DEFAULTS.explore.temperature;
	let {
		temperature,
		active,
		onchange
	}: { temperature: number; active: boolean; onchange: (value: number, commit: boolean) => void } =
		$props();
	let draft: number | null = null;
	function commitRange() {
		if (draft === null) return;
		const value = draft;
		draft = null;
		onchange(value, true);
	}
	function commitInput(input: HTMLInputElement) {
		const value = Number.isFinite(input.valueAsNumber)
			? Math.min(6000, Math.max(0, input.valueAsNumber))
			: temperature;
		input.value = String(value);
		if (value !== temperature) onchange(value, true);
	}
	let phaseCounts = $derived(
		elements.reduce(
			(counts, element) => {
				counts[getPhaseAtTemperature(element, temperature)]++;
				return counts;
			},
			{ solid: 0, liquid: 0, gas: 0, unknown: 0 }
		)
	);
</script>

<div class="temperature-panel" class:inactive={!active} inert={!active} aria-hidden={!active}>
	<div class="temperature-control">
		<label for="temperature-range">Temperature</label>
		<input
			id="temperature-range"
			type="range"
			min="0"
			max="6000"
			step="any"
			value={temperature}
			aria-valuetext={`${temperature} kelvin`}
			oninput={(event) => {
				const value = Math.round(event.currentTarget.valueAsNumber);
				draft = value;
				event.currentTarget.value = String(value);
				onchange(value, false);
			}}
			onkeydown={(event) => {
				const direction = ['ArrowLeft', 'ArrowDown'].includes(event.key)
					? -1
					: ['ArrowRight', 'ArrowUp'].includes(event.key)
						? 1
						: 0;
				if (direction) {
					event.preventDefault();
					draft = null;
					onchange(Math.round(temperature + direction), true);
				}
			}}
			onchange={commitRange}
			onpointercancel={commitRange}
			onblur={commitRange}
		/>
		<div class="temperature-value">
			<label class="sr-only" for="temperature-value">Temperature in kelvin</label>
			<input
				id="temperature-value"
				inputmode="decimal"
				onkeydown={(event) => {
					if (event.key === 'Enter') commitInput(event.currentTarget);
				}}
				onblur={(event) => commitInput(event.currentTarget)}
				type="number"
				min="0"
				max="6000"
				step="any"
				value={temperature}
				oninput={(event) => {
					const value = event.currentTarget.valueAsNumber;
					if (Number.isFinite(value) && value >= 0 && value <= 6000) onchange(value, true);
				}}
			/>
			<span aria-hidden="true">K</span>
		</div>
		<button
			type="button"
			class="icon-button temperature-reset"
			aria-label={`Reset temperature to ${DEFAULT_TEMPERATURE} K`}
			title={`Reset temperature to ${DEFAULT_TEMPERATURE} K`}
			onclick={() => onchange(DEFAULT_TEMPERATURE, true)}><Icon name="reset" size={17} /></button
		>
	</div>
	<div class="phase-counts">
		{#each ['solid', 'liquid', 'gas', 'unknown'] as state}<span
				style={`--phase-color:var(--phase-${state})`}
				><i></i>{state} <b>{phaseCounts[state as keyof typeof phaseCounts]}</b></span
			>{/each}
	</div>
	<span class="phase-note" id="phase-description"
		>Estimated at {temperature} K under ordinary pressure</span
	>
</div>

<style>
	.temperature-panel {
		flex: 1;
		min-width: 0;
		margin-left: auto;
		padding: 4px 12px;
		display: grid;
		grid-template-columns: minmax(240px, 1fr) auto;
		gap: 4px 12px;
		align-items: center;
	}
	.temperature-panel.inactive {
		visibility: hidden;
	}
	.temperature-control {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.temperature-control label {
		font-size: 12px;
		white-space: nowrap;
	}
	.temperature-value {
		position: relative;
		flex-shrink: 0;
	}
	.temperature-reset {
		flex-shrink: 0;
		color: var(--text);
	}
	.temperature-value span {
		position: absolute;
		right: 10px;
		top: 50%;
		transform: translateY(-50%);
		color: var(--muted);
		font-size: 12px;
		pointer-events: none;
	}
	.temperature-control input[type='range'] {
		flex: 1;
		width: 120px;
		min-width: 70px;
		max-width: 240px;
		margin: 0;
		padding: 0;
		accent-color: var(--accent);
		border: 0;
	}
	.temperature-control input[type='number'] {
		width: 122px;
		padding-left: 8px;
		padding-right: 28px;
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.temperature-control input[type='number']::-webkit-inner-spin-button {
		opacity: 1;
		cursor: pointer;
	}
	.phase-counts {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 10px;
		font-size: 12px;
	}
	.phase-counts span {
		display: flex;
		gap: 6px;
		align-items: center;
		white-space: nowrap;
		text-transform: capitalize;
		color: var(--phase-color);
	}
	.phase-counts i {
		width: 5px;
		height: 5px;
		background: currentColor;
		border-radius: 50%;
	}
	.phase-counts b {
		font-weight: 400;
		min-width: 3ch;
		font-variant-numeric: tabular-nums;
	}

	.phase-note {
		color: var(--muted);
		font-size: 11px;
		grid-column: 1/-1;
	}
	@media (max-width: 1310px) {
		.temperature-panel {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 1000px) {
		.temperature-panel {
			padding: 0;
			margin: 0;
			grid-column: 1/-1;
		}
		.temperature-panel.inactive {
			display: none;
		}
		.temperature-control input[type='number'] {
			font-size: 16px;
		}
		.phase-counts {
			font-size: 11px;
			gap: 4px 10px;
		}
	}
	@media (max-width: 400px) {
		.temperature-control {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto auto;
			gap: 0 8px;
		}
		.temperature-control label {
			grid-column: 1/-1;
		}
		.temperature-control input[type='range'] {
			width: 100%;
			min-width: 0;
		}
	}
</style>
