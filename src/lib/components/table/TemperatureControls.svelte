<script lang="ts">
	import { elements, getPhaseAtTemperature } from '#lib/data/elements.js';
	import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
	import Icon from '#lib/components/shared/Icon.svelte';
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

<div
	class="ml-auto grid min-w-0 flex-1 grid-cols-[minmax(240px,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-1 aria-hidden:invisible max-[1311px]:grid-cols-1 max-lg:col-span-full max-lg:m-0 max-lg:p-0 max-lg:aria-hidden:hidden"
	inert={!active}
	aria-hidden={!active}
>
	<div
		class="flex min-w-0 items-center gap-2 max-[401px]:grid max-[401px]:grid-cols-[minmax(0,1fr)_auto_auto] max-[401px]:gap-x-2 max-[401px]:gap-y-0"
	>
		<label class="text-xs whitespace-nowrap max-[401px]:col-span-full" for="temperature-range"
			>Temperature</label
		>
		<input
			class="w-30 max-w-60 min-w-17.5 flex-1 border-0 p-0 accent-accent max-[401px]:w-full max-[401px]:min-w-0"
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
		<div class="relative shrink-0">
			<label
				class="sr-only text-xs whitespace-nowrap max-[401px]:col-span-full"
				for="temperature-value">Temperature in kelvin</label
			>
			<input
				class="w-30.5 pr-7 pl-2 text-label tabular-nums max-lg:text-base [&::-webkit-inner-spin-button]:h-[revert] [&::-webkit-inner-spin-button]:cursor-pointer [&::-webkit-inner-spin-button]:opacity-100"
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
			<span
				class="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted"
				aria-hidden="true">K</span
			>
		</div>
		<button
			type="button"
			class="icon-button temperature-reset shrink-0 text-ink"
			aria-label={`Reset temperature to ${DEFAULT_TEMPERATURE} K`}
			title={`Reset temperature to ${DEFAULT_TEMPERATURE} K`}
			onclick={() => onchange(DEFAULT_TEMPERATURE, true)}><Icon name="reset" size={17} /></button
		>
	</div>
	<div
		class="flex flex-wrap gap-x-2.5 gap-y-1 text-xs max-lg:gap-x-2.5 max-lg:gap-y-1 max-lg:text-2xs"
	>
		{#each ['solid', 'liquid', 'gas', 'unknown'] as state}<span
				class="flex items-center gap-1.5 whitespace-nowrap text-(--phase-color) capitalize"
				style:--phase-color={`var(--color-phase-${state})`}
				><i class="h-[5px] w-[5px] rounded-full bg-current"></i>{state}
				<b class="min-w-[3ch] font-normal tabular-nums"
					>{phaseCounts[state as keyof typeof phaseCounts]}</b
				></span
			>{/each}
	</div>
	<span class="col-span-full text-2xs text-muted" id="phase-description"
		>Estimated at {temperature} K under ordinary pressure</span
	>
</div>
