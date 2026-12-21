<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { onMount, tick, type Snippet } from 'svelte';
	import { elements, type Element, type CategoryId } from '#lib/data/elements.js';
	import { getElementNeighbor } from '#lib/ui/element-navigation.js';
	import { isFocusAvailable, restoreFocus } from '#lib/ui/focus.js';
	import Icon from './Icon.svelte';

	let {
		mobileView = 'grid',
		variant = 'explore',
		label,
		tile,
		content,
		mobileContent = false,
		bounded = false,
		matched,
		selectedFamilies = [],
		onfamily
	}: {
		mobileView?: 'grid' | 'table';
		variant?: 'explore' | 'picker';
		label: string;
		tile: Snippet<[Element, number]>;
		content?: Snippet;
		mobileContent?: boolean;
		bounded?: boolean;
		matched?: Set<number>;
		selectedFamilies?: CategoryId[];
		onfamily?: (category: CategoryId) => void;
	} = $props();
	let grid: HTMLDivElement;
	const narrow = new MediaQuery('(max-width: 1000px)');
	let rovingNumber = $state(1);
	let gridMode = $derived(narrow.current && mobileView === 'grid');
	let tabStop = $derived(
		gridMode && matched && !matched.has(rovingNumber)
			? elements.find((item) => matched.has(item.number))?.number
			: rovingNumber
	);
	let dock = $state<HTMLDivElement>();
	// A touch selection can open the dock over the very row that was tapped.
	export async function revealElement(number: number) {
		await tick();
		const target = grid?.querySelector<HTMLButtonElement>('[data-element="' + number + '"]');
		if (!target || !isFocusAvailable(target)) return;
		const rect = target.getBoundingClientRect();
		const bottom =
			narrow.current && mobileContent && dock ? dock.getBoundingClientRect().top : innerHeight;
		if (rect.bottom > bottom - 6 || rect.top < 6)
			target.scrollIntoView({ block: 'center', inline: 'nearest' });
	}

	let focusOwner: HTMLElement | null = null;
	onMount(() => {
		const observer = new ResizeObserver(() => {
			if (!focusOwner || isFocusAvailable(focusOwner) || !document.hasFocus()) return;
			const active = document.activeElement;
			if (active !== document.body && active && !grid.contains(active)) {
				focusOwner = null;
				return;
			}
			const number = Number(focusOwner.dataset.element);
			const available = Array.from(
				grid.querySelectorAll<HTMLButtonElement>('button[data-element]')
			).filter(isFocusAvailable);
			const nearest = available.reduce<HTMLElement | null>(
				(best, item) =>
					!best ||
					Math.abs(Number(item.dataset.element) - number) <
						Math.abs(Number(best.dataset.element) - number)
						? item
						: best,
				null
			);
			restoreFocus(nearest, grid.parentElement, { preventScroll: false });
			if (!nearest) focusOwner = null;
		});
		observer.observe(grid);
		return () => observer.disconnect();
	});
	const series: {
		category: CategoryId;
		label: string;
		range: string;
		row: number;
		labelRow: number;
	}[] = [
		{ category: 'lanthanide', label: 'Lanthanides', range: '57–71', row: 7, labelRow: 10 },
		{ category: 'actinide', label: 'Actinides', range: '89–103', row: 8, labelRow: 11 }
	];

	export function focusElement(number: number) {
		grid?.querySelector<HTMLButtonElement>('[data-element="' + number + '"]')?.focus();
	}
	function navigate(event: KeyboardEvent, element: Element) {
		if (event.defaultPrevented) return;
		const style = getComputedStyle(grid);
		const layout = style.getPropertyValue('--table-layout').trim() === 'grid' ? 'grid' : 'table';
		const candidates =
			layout === 'grid' && matched ? elements.filter((item) => matched.has(item.number)) : elements;
		const next = getElementNeighbor(candidates, element, event.key, {
			layout,
			columns: style.gridTemplateColumns.split(' ').length,
			horizontal: variant === 'explore' ? 'atomic' : 'spatial',
			wholeTable: event.ctrlKey || (variant === 'explore' && layout === 'table')
		});
		if (next) {
			event.preventDefault();
			focusElement(next.number);
		}
	}
</script>

<div class="periodic-table" class:picker={variant === 'picker'}>
	{#if content}
		<div bind:this={dock} class="table-content" class:mobile-visible={mobileContent} class:bounded>
			{@render content()}
		</div>
	{/if}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (The labeled region supports keyboard scrolling.) -->
	<div
		class="table-scroll"
		class:mobile-table={mobileView === 'table'}
		role="region"
		aria-label={label}
		tabindex={narrow.current && mobileView === 'table' ? 0 : -1}
	>
		<div
			class="periodic-grid"
			bind:this={grid}
			onfocusin={(event) => {
				const target = event.target;
				focusOwner = target instanceof HTMLElement && target.dataset.element ? target : null;
				if (focusOwner) {
					rovingNumber = Number(focusOwner.dataset.element);
					if (narrow.current && variant === 'explore') void revealElement(rovingNumber);
				}
			}}
			onfocusout={(event) => {
				const next = event.relatedTarget;
				if (next instanceof Node && grid.contains(next)) return;
				// CSS can blur a hidden tile to body before ResizeObserver runs.
				if (isFocusAvailable(focusOwner) || (next && next !== document.body)) focusOwner = null;
			}}
		>
			{#each Array.from({ length: 18 }, (_, index) => index + 1) as group}
				<span class="group-label" style:grid-column={group + 1} style:grid-row="1">{group}</span>
			{/each}
			{#each Array.from({ length: 7 }, (_, index) => index + 1) as period}
				<span class="period-label" style:grid-row={period + 1}>{period}</span>
			{/each}
			{#each elements as element (element.number)}
				<div
					class="tile-position"
					class:filtered={matched !== undefined && !matched.has(element.number)}
					style:--element-column={element.xpos + 1}
					style:--element-row={element.ypos + 1}
					onkeydown={(event) => navigate(event, element)}
					role="presentation"
				>
					{@render tile(element, tabStop === element.number ? 0 : -1)}
				</div>
			{/each}
			{#each series as family}
				{#if onfamily}
					<button
						class="f-block-placeholder"
						style:grid-row={family.row}
						style:color={'var(--category-' + family.category + ')'}
						onclick={() => onfamily?.(family.category)}
						aria-label={'Filter ' +
							family.label.toLowerCase() +
							', elements ' +
							family.range.replace('–', ' to ')}
						aria-pressed={selectedFamilies.includes(family.category)}
					>
						<span>{family.range}</span><Icon name="chevron-down" size={16} />
					</button>
				{:else}
					<span
						class="f-block-placeholder"
						style:grid-row={family.row}
						style:color={'var(--category-' + family.category + ')'}
					>
						{family.range}<Icon name="chevron-down" size={14} />
					</span>
				{/if}
				<span class="f-block-label" style:grid-row={family.labelRow}>{family.label}</span>
			{/each}
		</div>
	</div>
</div>

<style>
	.periodic-table {
		--cell: clamp(73px, calc(6.1vw - 3px), 83px);
		--table-gap: 5px;
		--label-height: 23px;
		--detached-gap: 13px;
		--tile-width: calc((100% - 14px - 18 * var(--table-gap)) / 18);
		position: relative;
	}
	.picker {
		--cell: clamp(60px, 5vw, 70px);
		--table-gap: 4px;
		--label-height: 20px;
		--detached-gap: 10px;
		--table-min-width: 900px;
	}
	.table-content {
		position: absolute;
		z-index: 1;
		left: calc(14px + 3 * var(--table-gap) + 2 * var(--tile-width));
		top: calc(var(--label-height) + var(--table-gap));
		width: calc(10 * var(--tile-width) + 9 * var(--table-gap));
		height: calc(3 * var(--cell) + 2 * var(--table-gap));
		padding: 1px 12px 6px;
	}
	.picker .table-content {
		align-content: center;
		padding: 16px 24px;
	}
	.table-content.bounded {
		padding: 0;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	.table-scroll {
		overflow-x: auto;
		padding: 5px;
		margin: -5px;
		border-radius: 5px;
	}
	.periodic-grid {
		--table-layout: table;
		display: grid;
		grid-template-columns: 14px repeat(18, minmax(0, 1fr));
		grid-template-rows: var(--label-height) repeat(7, var(--cell)) var(--detached-gap) repeat(
				2,
				var(--cell)
			);
		gap: var(--table-gap);
		min-width: var(--table-min-width, 0px);
	}
	.group-label,
	.period-label {
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--muted);
		font-size: 10px;
		font-variant-numeric: tabular-nums;
	}
	.period-label {
		grid-column: 1;
	}
	.tile-position {
		scroll-margin-block: 8px;
		min-width: 0;
		min-height: 0;
		grid-column: var(--element-column);
		grid-row: var(--element-row);
	}
	.f-block-placeholder {
		grid-column: 4;
		min-width: 0;
		border: 1px dashed var(--border);
		border-radius: 5px;
		background: transparent;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 7px;
		font-size: 10px;
	}
	button.f-block-placeholder:hover {
		border-color: currentColor;
	}
	.f-block-label {
		grid-column: 2 / 4;
		align-self: center;
		justify-self: end;
		padding-right: 10px;
		font-size: 10px;
		color: var(--muted);
	}
	@media (min-width: 1001px) {
		.picker .table-content {
			display: grid;
		}
	}
	@media (max-width: 1000px) {
		.periodic-table {
			--cell: 83px;
			--table-gap: 5px;
		}
		.table-content {
			display: none;
		}
		.table-content.mobile-visible {
			display: block;
			position: fixed;
			z-index: 5;
			left: 0;
			right: 0;
			bottom: 0;
			top: auto;
			width: auto;
			max-height: min(50dvh, 360px);
			overflow: auto;
			overscroll-behavior: contain;
			box-shadow: 0 -6px 24px #0002;
			height: auto;
			padding: 0 0 env(safe-area-inset-bottom);
			margin: 0;
			background: var(--surface);
			border: 1px solid var(--border);
			border-radius: var(--radius) var(--radius) 0 0;
		}
		.periodic-grid {
			--table-layout: grid;
			min-width: 0;
			grid-template-columns: repeat(6, minmax(0, 1fr));
			grid-template-rows: none;
			grid-auto-rows: 91px;
			gap: 7px;
		}
		.tile-position {
			grid-column: auto;
			grid-row: auto;
		}
		.tile-position.filtered,
		.group-label,
		.period-label,
		.f-block-placeholder,
		.f-block-label {
			display: none;
		}
		.mobile-table {
			padding-bottom: 12px;
			scrollbar-color: var(--border) var(--surface);
		}
		.mobile-table .periodic-grid {
			--table-layout: table;
			width: 1120px;
			grid-template-columns: 14px repeat(18, minmax(0, 1fr));
			grid-template-rows: var(--label-height) repeat(7, var(--cell)) var(--detached-gap) repeat(
					2,
					var(--cell)
				);
			gap: var(--table-gap);
		}
		.mobile-table .tile-position {
			grid-column: var(--element-column);
			grid-row: var(--element-row);
		}
		.mobile-table .group-label,
		.mobile-table .period-label,
		.mobile-table .f-block-placeholder {
			display: flex;
		}
		.mobile-table .tile-position.filtered {
			display: block;
		}
		.mobile-table .f-block-label {
			display: block;
		}
	}
	@media (max-width: 600px) {
		.periodic-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
</style>
