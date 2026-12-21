<script lang="ts">
	import { categoryById, searchElements, type Element } from '#lib/data/elements.js';
	import Icon from '#lib/components/shared/Icon.svelte';
	let {
		onchoose,
		disabled = false,
		label = 'Find an element'
	}: {
		onchoose: (element: Element) => void;
		disabled?: boolean;
		label?: string;
	} = $props();
	const id = $props.id();
	let query = $state('');
	let index = $state(0);
	let open = $state(false);
	let results = $derived(query.trim() ? searchElements(query).slice(0, 6) : []);
	let expanded = $derived(open && Boolean(query.trim()));
	function choose(element: Element) {
		open = false;
		query = '';
		index = 0;
		onchoose(element);
	}
	function handleKey(event: KeyboardEvent) {
		if (event.isComposing) return;
		if (event.key === 'Escape' && query) {
			event.preventDefault();
			open = false;
			query = '';
			return;
		}
		if (!results.length) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			choose(results[index] ?? results[0]);
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			open = true;
			index = (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
			document.getElementById(id + '-' + index)?.scrollIntoView({ block: 'nearest' });
		}
	}
</script>

<div class="relative max-w-[370px] min-w-0 flex-1 max-lg:max-w-none">
	<label for={id} class="sr-only">{label}</label>
	<Icon
		class="pointer-events-none absolute top-1/2 left-[13px] -translate-y-1/2 text-muted max-[371px]:left-2"
		name="search"
		size={18}
	/>
	<input
		class="h-11.5 w-full min-w-0 pl-[39px] text-sm disabled:opacity-55 max-lg:text-base max-[371px]:pr-[3px] max-[371px]:pl-8"
		{id}
		role="combobox"
		aria-autocomplete="list"
		aria-expanded={expanded}
		aria-controls={id + '-list'}
		aria-activedescendant={expanded && results.length ? id + '-' + index : undefined}
		placeholder="Name, symbol, #"
		type="text"
		{disabled}
		autocomplete="off"
		spellcheck="false"
		bind:value={query}
		oninput={() => {
			open = true;
			index = 0;
		}}
		onfocus={() => (open = true)}
		onblur={() => (open = false)}
		onkeydown={handleKey}
	/>
	<div
		class="results absolute top-[calc(100%_+_6px)] left-0 z-8 max-h-[min(300px,43dvh)] w-[max(100%,min(244px,78vw))] overflow-auto rounded-lg border border-border bg-surface p-1 shadow-[0_10px_26px_#0002]"
		hidden={!expanded}
	>
		<div id={id + '-list'} role="listbox" aria-label="Matching elements">
			{#each results as item, i (item.number)}
				<button
					class="flex min-h-11 w-full items-center gap-2.5 rounded-[5px] border-0 bg-transparent px-2.5 py-2 text-sm hover:bg-raised aria-selected:bg-raised"
					type="button"
					role="option"
					tabindex="-1"
					id={id + '-' + i}
					aria-selected={index === i}
					onmousedown={(event) => event.preventDefault()}
					onclick={() => choose(item)}
				>
					<span class="min-w-[3ch] text-right text-xs text-muted tabular-nums">{item.number}</span
					><b
						class="min-w-[2.5ch] font-display text-lg leading-[normal] font-medium text-(--element-color)"
						style:--element-color={categoryById[item.category].color}>{item.symbol}</b
					>{item.name}
				</button>
			{/each}
		</div>
		{#if expanded && !results.length}<p
				class="flex min-h-11 w-full items-center gap-2.5 rounded-[5px] border-0 bg-transparent px-2.5 py-2 text-xs text-muted"
				role="status"
			>
				No matching elements
			</p>{/if}
	</div>
</div>
