<script lang="ts">
	import type { ExploreDisplay } from '#lib/app/view-state.js';
	import type { Snippet } from 'svelte';
	import { categoryById, type Element } from '#lib/data/elements.js';
	import { getElementDisplay, phaseReading } from './element-display.js';
	import Atom from '#lib/components/configuration/Atom.svelte';
	import ElectronConfiguration from '#lib/components/configuration/ElectronConfiguration.svelte';
	import Icon from '#lib/components/shared/Icon.svelte';
	let {
		element,
		display = 'families',
		temperature = 298.15,
		onconfiguration,
		mobileAdd,
		outside = false,
		onunlock
	}: {
		element: Element;
		display?: ExploreDisplay;
		temperature?: number;
		mobileAdd: Snippet;
		outside?: boolean;
		onunlock?: () => void;
		onconfiguration?: (element: Element, trigger: HTMLButtonElement) => void;
	} = $props();
	let category = $derived(categoryById[element.category]);
	let phase = $derived(phaseReading(element, temperature));
	let presentation = $derived(getElementDisplay(element, display, temperature));
	let description = $derived(
		element.summary
			.split(/(?<=\.)\s+/)
			.slice(0, 2)
			.join(' ')
	);
</script>

<div
	class="preview grid h-full grid-cols-[99px_minmax(0,1fr)_124px] items-center gap-5.5 py-4.5 pr-4.5 pl-2 max-2xl:grid-cols-[99px_minmax(0,1fr)] max-[1201px]:grid-cols-[85px_minmax(0,1fr)] max-[1201px]:gap-4.5 max-[1201px]:py-2 max-lg:relative max-lg:h-auto max-lg:grid-cols-[60px_minmax(0,1fr)] max-lg:gap-x-3 max-lg:gap-y-1.5 max-lg:px-4 max-lg:py-3 max-[361px]:px-2.5"
	style:--element-color={presentation.color}
	style:--element-background={presentation.background}
	style:--family-color={category.color}
>
	<div
		class="flex h-31.5 w-[99px] flex-col self-center rounded-lg border border-(--element-color)/35 bg-(--element-background) px-[11px] py-[9px] text-(--element-color) data-[unknown=true]:border-dashed max-[1201px]:h-28 max-[1201px]:w-[85px] max-lg:row-start-1 max-lg:row-end-3 max-lg:h-auto max-lg:w-15 max-lg:self-start max-lg:px-1.5 max-lg:py-1"
		data-unknown={presentation.unknown}
	>
		<span class="text-label max-lg:text-[10px]">{element.number}</span><span
			class="mt-[5px] mb-2 text-center font-display text-[62px] leading-none font-medium tracking-[-0.06em] max-[1201px]:text-[52px] max-lg:my-px max-lg:text-3xl"
			>{element.symbol}</span
		><span class="text-center text-xs tabular-nums max-lg:text-[10px]">{element.atomicMass} u</span>
	</div>
	<div class="max-lg:contents">
		{#if onunlock}<button
				class="icon-button absolute top-0 right-0 border-0 bg-transparent text-muted hover:bg-raised hover:text-ink max-lg:top-1 max-lg:right-1.5"
				type="button"
				aria-label={`Unlock ${element.name} preview`}
				title="Unlock preview (Esc)"
				onclick={onunlock}><Icon name="close" size={17} /></button
			>{/if}
		<div
			class="preview-name flex flex-wrap items-baseline gap-3 pr-7 max-lg:gap-x-[9px] max-lg:gap-y-0.5 max-lg:pr-8 lg:max-[1181px]:gap-x-[9px] lg:max-[1181px]:gap-y-[3px]"
		>
			<h2
				class="text-[27px] tracking-[-0.04em] max-[1201px]:text-2xl max-lg:text-xl max-lg:wrap-anywhere"
			>
				{element.name}
			</h2>
			<span class="flex items-center gap-[5px] text-2xs text-(--family-color) max-[361px]:hidden"
				><i class="h-[5px] w-[5px] rounded-full bg-current"></i>{category.label}</span
			>
			{#if outside}<span class="text-2xs text-danger">Outside filter</span>{/if}
		</div>
		<p
			class="mt-[9px] line-clamp-2 min-h-[3.1em] overflow-hidden text-xs leading-[1.55] text-muted max-lg:hidden lg:max-[1181px]:line-clamp-1 lg:max-[1181px]:min-h-[1.55em]"
		>
			{description}
		</p>
		<div
			class="preview-properties my-3 flex flex-wrap gap-x-4 gap-y-2.5 text-[10px] text-muted max-[1201px]:gap-x-3 max-[1201px]:gap-y-2.5 max-lg:m-0 max-lg:items-center max-lg:gap-x-3.5 max-lg:gap-y-1.5 lg:max-[1181px]:mx-0 lg:max-[1181px]:my-2 lg:max-[1181px]:gap-x-[9px] lg:max-[1181px]:gap-y-1.5"
		>
			{#if display !== 'families'}
				<span class="active-property flex flex-col gap-[3px] max-lg:gap-0">
					<b
						class="text-xs font-semibold text-ink tabular-nums data-[phase=true]:capitalize"
						data-phase={display === 'phase'}
						>{presentation.value}{#if presentation.unit}
							{' '}<span class="text-[10px] font-normal max-lg:gap-0">{presentation.unit}</span
							>{/if}</b
					>
					{presentation.label}
				</span>
			{/if}
			<span class="flex flex-col gap-[3px] max-lg:hidden max-lg:gap-0"
				><b class="text-xs font-normal text-ink"
					><ElectronConfiguration configuration={element.electronConfiguration} /></b
				>Electron configuration</span
			>
			{#if display !== 'phase'}
				<span class="flex flex-col gap-[3px] max-lg:gap-0"
					><b class="text-xs font-normal text-ink capitalize">{phase.value}</b>{phase.label}</span
				>
			{/if}
		</div>
		<div
			class="preview-actions flex flex-wrap items-center gap-x-3.5 gap-y-0 max-lg:col-span-full max-lg:gap-x-2.5 max-lg:gap-y-1.5 max-[541px]:grid max-[541px]:grid-cols-2"
		>
			{@render mobileAdd()}
			{#if onconfiguration}
				<button
					type="button"
					class="configuration-link min-h-11 rounded-sm border-0 bg-transparent p-0 text-xs text-(--element-color) hover:underline hover:underline-offset-4 max-lg:text-xs max-[541px]:col-span-full max-[541px]:row-start-1 max-[541px]:min-h-11 max-[541px]:text-left"
					onclick={(event) => onconfiguration?.(element, event.currentTarget)}
					aria-haspopup="dialog">Full configuration</button
				>
			{/if}
			<a
				class="details-link inline-flex min-h-11 items-center gap-2 text-xs text-(--element-color) hover:underline hover:underline-offset-4 max-lg:flex-1 max-lg:justify-center max-lg:rounded-lg max-lg:bg-accent max-lg:p-1.5 max-lg:text-center max-lg:font-semibold max-lg:text-on-accent max-[541px]:gap-[3px]"
				href={`/element/${element.number}/`}
				>Explore {element.name.toLowerCase()}<Icon name="arrow-right" size={16} /></a
			>
		</div>
	</div>
	<div class="opacity-75 max-2xl:hidden">
		<Atom {element} compact color={presentation.color} background={presentation.background} />
	</div>
</div>
