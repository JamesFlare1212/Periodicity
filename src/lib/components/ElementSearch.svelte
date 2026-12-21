<script lang="ts">
	import { searchElements, type Element } from '#lib/data/elements.js';
	import Icon from './Icon.svelte';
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

<div class="element-search">
	<label for={id} class="sr-only">{label}</label>
	<Icon name="search" size={18} />
	<input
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
	<div class="results" hidden={!expanded}>
		<div id={id + '-list'} role="listbox" aria-label="Matching elements">
			{#each results as item, i (item.number)}
				<button
					type="button"
					role="option"
					tabindex="-1"
					id={id + '-' + i}
					aria-selected={index === i}
					onmousedown={(event) => event.preventDefault()}
					onclick={() => choose(item)}
				>
					<span>{item.number}</span><b style:color={'var(--category-' + item.category + ')'}
						>{item.symbol}</b
					>{item.name}
				</button>
			{/each}
		</div>
		{#if expanded && !results.length}<p role="status">No matching elements</p>{/if}
	</div>
</div>

<style>
	.element-search {
		position: relative;
		min-width: 0;
		flex: 1;
		max-width: 370px;
	}
	.element-search :global(svg) {
		position: absolute;
		left: 13px;
		top: 50%;
		transform: translateY(-50%);
		color: var(--muted);
		pointer-events: none;
	}
	input {
		width: 100%;
		height: 46px;
		min-width: 0;
		padding-left: 39px;
		font-size: 14px;
	}
	input:disabled {
		opacity: 0.55;
	}
	.results {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		width: max(100%, min(244px, 78vw));
		max-height: min(300px, 43dvh);
		overflow: auto;
		z-index: 8;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: 0 10px 26px #0002;
		padding: 4px;
	}
	button,
	p {
		background: transparent;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		min-height: 44px;
		font-size: 14px;
		border: 0;
		width: 100%;
		border-radius: 5px;
	}
	button:hover,
	button[aria-selected='true'] {
		background: var(--surface-raised);
	}
	span,
	p {
		font-size: 12px;
		color: var(--muted);
	}
	span {
		min-width: 3ch;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	b {
		font: 500 18px var(--font-display);
		min-width: 2.5ch;
	}
	@media (max-width: 1000px) {
		.element-search {
			max-width: none;
		}
		input {
			font-size: 16px;
		}
	}
	@media (max-width: 370px) {
		input {
			padding-left: 32px;
			padding-right: 3px;
		}
		.element-search :global(svg) {
			left: 8px;
		}
	}
</style>
