<script lang="ts">
	import {
		elements,
		formatTrendValue,
		getTrendValue,
		trendDefinitions,
		type Element,
		type TrendId
	} from '#lib/data/elements.js';

	interface Props {
		trend?: TrendId;
		active?: number | null;
		items?: Element[];
		compact?: boolean;
		onselect?: (number: number) => void;
	}

	let {
		trend = 'ionizationEnergy',
		active = null,
		items = elements,
		onselect,
		compact = false
	}: Props = $props();
	let clientWidth = $state(0);
	let hoveredNumber = $state<number | null>(null);
	let selectedNumber = $state<number | null>(null);
	let chartItems = $derived([...items].sort((a, b) => a.number - b.number));
	let definition = $derived(trendDefinitions.find((item) => item.id === trend)!);
	let width = $derived(Math.max(290, clientWidth || 840));
	let height = $derived(compact ? 248 : 330);
	let left = $derived(width < 450 ? 47 : 60);
	const right = 15;
	const top = 18;
	const bottom = 38;
	let firstNumber = $derived(chartItems[0]?.number ?? 1);
	let lastNumber = $derived(chartItems.at(-1)?.number ?? 118);
	let selectedElement = $derived(
		chartItems.find((item) => item.number === (hoveredNumber ?? selectedNumber ?? active)) ??
			chartItems[0] ??
			null
	);
	let selectedValue = $derived(selectedElement ? getTrendValue(selectedElement, trend) : null);
	let values = $derived(
		chartItems
			.map((element) => getTrendValue(element, trend))
			.filter((value): value is number => value !== null)
	);
	let minimum = $derived(Math.min(0, ...values));
	let maximum = $derived(Math.max(0, ...values) > minimum ? Math.max(0, ...values) : minimum + 1);
	let range = $derived(maximum - minimum);
	let ticks = $derived(Array.from({ length: 5 }, (_, index) => minimum + (range * index) / 4));
	let xTicks = $derived.by(() => {
		const count = width < 500 ? 4 : 6;
		return [
			...new Set(
				Array.from({ length: count }, (_, index) =>
					Math.round(firstNumber + ((lastNumber - firstNumber) * index) / (count - 1))
				)
			)
		];
	});
	let path = $derived.by(() => {
		let result = '';
		let previousNumber: number | null = null;
		for (const element of chartItems) {
			const value = getTrendValue(element, trend);
			if (value === null) {
				previousNumber = null;
				continue;
			}
			result += `${previousNumber === element.number - 1 ? 'L' : 'M'}${x(element.number).toFixed(2)},${y(value).toFixed(2)} `;
			previousNumber = element.number;
		}
		return result;
	});

	$effect(() => {
		active;
		trend;
		hoveredNumber = null;
		selectedNumber = null;
	});

	$effect(() => {
		if (hoveredNumber !== null && !chartItems.some((item) => item.number === hoveredNumber))
			hoveredNumber = null;
		if (selectedNumber !== null && !chartItems.some((item) => item.number === selectedNumber))
			selectedNumber = null;
	});

	function x(number: number) {
		return (
			left +
			((number - firstNumber) / Math.max(1, lastNumber - firstNumber)) * (width - left - right)
		);
	}

	function y(value: number) {
		return top + (1 - (value - minimum) / range) * (height - top - bottom);
	}

	function tickLabel(value: number) {
		if (value === 0) return '0';
		const magnitude = Math.max(Math.abs(minimum), Math.abs(maximum));
		return new Intl.NumberFormat('en', {
			maximumFractionDigits: magnitude < 0.01 ? 1 : magnitude < 10 ? 2 : 0,
			notation:
				magnitude > 0 && magnitude < 0.01
					? 'scientific'
					: magnitude >= 10000
						? 'compact'
						: 'standard'
		}).format(value);
	}

	function select(number: number) {
		hoveredNumber = null;
		if (onselect) onselect(number);
		else selectedNumber = number;
	}

	function selectFromPointer(event: PointerEvent | MouseEvent) {
		const target = event.currentTarget as SVGRectElement;
		const svg = target.ownerSVGElement;
		if (!svg) return;
		const bounds = svg.getBoundingClientRect();
		const pointerX = ((event.clientX - bounds.left) / bounds.width) * width;
		const atomicNumber =
			firstNumber + ((pointerX - left) / (width - left - right)) * (lastNumber - firstNumber);
		const nearest = chartItems.reduce(
			(best, element) =>
				Math.abs(element.number - atomicNumber) < Math.abs(best.number - atomicNumber)
					? element
					: best,
			chartItems[0]
		);
		if (!nearest) return;
		if (event.type === 'click') select(nearest.number);
		else hoveredNumber = nearest.number;
	}

	function handlePointer(event: PointerEvent) {
		if (event.pointerType === 'mouse' || event.buttons === 1) selectFromPointer(event);
	}

	function handleKey(event: KeyboardEvent) {
		if (!selectedElement) return;
		const index = chartItems.findIndex((element) => element.number === selectedElement.number);
		let next = index;
		if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
			next = Math.min(chartItems.length - 1, index + 1);
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(0, index - 1);
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = chartItems.length - 1;
		else return;
		event.preventDefault();
		if (chartItems[next]) select(chartItems[next].number);
	}
</script>

<div class="trend-chart w-full min-w-0" bind:clientWidth style:--trend-color={definition.color}>
	{#if selectedElement}
		<div
			class={['flex min-h-15.5 items-center justify-between gap-4', !compact && 'mb-3']}
			aria-live="polite"
			aria-atomic="true"
		>
			<a
				class="readout-element inline-flex min-w-0 items-center gap-3 rounded-md text-ink max-[481px]:gap-[9px]"
				href={`/element/${selectedElement.number}/`}
			>
				<span
					class="grid min-h-[45px] w-[43px] shrink-0 place-items-center rounded-md border border-border bg-raised font-display text-[23px] max-[481px]:min-h-10.5 max-[481px]:w-[37px] max-[481px]:text-[21px]"
					>{selectedElement.symbol}</span
				>
				<span
					><strong class={['block font-medium', compact ? 'text-sm' : 'text-[15px]']}
						>{selectedElement.name}</strong
					><small class="block text-xs leading-[1.6] text-muted"
						>Atomic number {selectedElement.number}</small
					></span
				>
			</a>
			<div class="shrink-0 text-right">
				<strong
					class={[
						'font-display font-medium text-(--trend-color) tabular-nums',
						compact ? 'text-[21px]' : 'text-2xl max-[481px]:text-[21px]'
					]}>{formatTrendValue(selectedElement, trend)}</strong
				><small class="block text-xs leading-[1.6] text-muted"
					>{definition.unit || 'Pauling scale'}</small
				>
			</div>
		</div>

		<svg
			class="block overflow-visible"
			viewBox={`0 0 ${width} ${height}`}
			width="100%"
			{height}
			role="group"
			aria-label={`${definition.label} by atomic number`}
		>
			<title>{definition.label} by atomic number</title>
			<g aria-hidden="true">
				{#each ticks as tick}
					<line
						class="stroke-border stroke-1 [stroke-dasharray:3_5]"
						x1={left}
						x2={width - right}
						y1={y(tick)}
						y2={y(tick)}
					/>
					<text
						class="fill-muted font-sans text-2xs tabular-nums"
						x={left - 10}
						y={y(tick) + 4}
						text-anchor="end">{tickLabel(tick)}</text
					>
				{/each}
				{#each xTicks as tick}
					<text
						class="fill-muted font-sans text-2xs tabular-nums"
						x={x(tick)}
						y={height - 16}
						text-anchor={tick === firstNumber ? 'start' : tick === lastNumber ? 'end' : 'middle'}
						>{tick}</text
					>
				{/each}
				<path
					class="trend-path fill-none stroke-(--trend-color) stroke-[1.8] [stroke-linejoin:round]"
					d={path}
				/>
				{#each chartItems as element}
					{@const value = getTrendValue(element, trend)}
					{#if value !== null}
						<circle
							class="data-point fill-(--trend-color)"
							cx={x(element.number)}
							cy={y(value)}
							r={compact ? 2 : 2.6}
						/>
					{/if}
				{/each}
				<line
					class="stroke-muted stroke-1 [stroke-dasharray:4_4]"
					x1={x(selectedElement.number)}
					x2={x(selectedElement.number)}
					y1={top}
					y2={height - bottom}
				/>
				{#if selectedValue !== null}
					<circle
						class="fill-surface stroke-(--trend-color) stroke-[1.4]"
						cx={x(selectedElement.number)}
						cy={y(selectedValue)}
						r="8"
					/>
					<circle
						class="selected-point fill-(--trend-color)"
						cx={x(selectedElement.number)}
						cy={y(selectedValue)}
						r="4"
					/>
				{/if}
			</g>
			<rect
				class="chart-interaction cursor-crosshair touch-pan-y"
				x={left}
				y={top}
				width={width - left - right}
				height={height - top - bottom}
				fill="transparent"
				tabindex="0"
				role="slider"
				aria-label="Explore elements by atomic number"
				aria-valuemin={firstNumber}
				aria-valuemax={lastNumber}
				aria-valuenow={selectedElement.number}
				aria-valuetext={`${selectedElement.name}, atomic number ${selectedElement.number}: ${formatTrendValue(selectedElement, trend)} ${selectedValue === null ? '' : definition.unit}`}
				onpointermove={handlePointer}
				onpointerleave={() => (hoveredNumber = null)}
				onpointercancel={() => (hoveredNumber = null)}
				onclick={selectFromPointer}
				onkeydown={handleKey}
			/>
		</svg>

		<div class="flex justify-between gap-3 text-xs text-muted max-[481px]:text-2xs">
			<span>Atomic number</span><span class="text-right">Gaps indicate unavailable data</span>
		</div>
		{#if !compact}
			<div
				class="mt-5.5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 border-t border-border pt-4.5 max-[481px]:grid-cols-1 max-[481px]:gap-2"
			>
				<label class="text-label text-muted" for={`chart-element-${trend}`}
					>Explore an element</label
				>
				<select
					class="w-full rounded-[7px] bg-raised px-3 py-2 text-sm"
					id={`chart-element-${trend}`}
					value={selectedElement.number}
					onchange={(event) => select(Number(event.currentTarget.value))}
				>
					{#each chartItems as element}<option value={element.number}
							>{element.number}. {element.name} ({element.symbol})</option
						>{/each}
				</select>
				<p class="col-span-full text-xs leading-[1.6] text-muted">
					Use the arrow keys on the chart, or choose an element to see its exact value.
				</p>
			</div>
		{/if}
	{:else}
		<p class="px-4 py-12 text-center text-muted" role="status">No elements to display.</p>
	{/if}
</div>
