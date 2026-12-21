<script lang="ts">
	import { scrollRegion } from '#lib/components/shared/focus.js';
	import { onDestroy } from 'svelte';
	import { categoryById, type Element } from '#lib/data/elements.js';
	import {
		configurationText,
		getElectronConfiguration,
		orbitalNotation,
		type ConfigurationView,
		type Orbital
	} from '#lib/chemistry/electron-configuration.js';
	import ElectronConfiguration from './ElectronConfiguration.svelte';
	import Icon from '#lib/components/shared/Icon.svelte';

	let {
		element,
		view = $bindable<ConfigurationView>('full'),
		contained = false,
		onviewchange
	}: {
		element: Element;
		view?: ConfigurationView;
		contained?: boolean;
		onviewchange?: (view: ConfigurationView) => void;
	} = $props();
	const views: Array<{ id: ConfigurationView; label: string }> = [
		{ id: 'short', label: 'Short' },
		{ id: 'full', label: 'Full' },
		{ id: 'shell', label: 'By shell' }
	];
	let result = $derived(getElectronConfiguration(element));
	let activeView = $derived(result.status === 'available' ? view : 'short');
	let copyText = $derived(configurationText(result, activeView));
	let context = $derived(`${element.number}:${activeView}:${copyText}`);
	let feedback = $state<{ context: string; message: string; success: boolean } | null>(null);
	let pending = $state<string | null>(null);
	let notice = $derived(feedback?.context === context ? feedback : null);
	let copyRevision = 0;
	let lastCopyContext = '';
	function syncCopyContext() {
		if (lastCopyContext === context) return;
		lastCopyContext = context;
		copyRevision++;
		feedback = null;
		pending = null;
	}
	$effect(syncCopyContext);
	onDestroy(() => {
		copyRevision++;
	});

	function setView(next: ConfigurationView) {
		view = next;
		syncCopyContext();
		feedback = null;
		onviewchange?.(next);
	}
	async function copy() {
		syncCopyContext();
		if (!copyText || pending === context) return;
		const requestedContext = context;
		const revision = ++copyRevision;
		pending = requestedContext;
		try {
			await navigator.clipboard.writeText(copyText);
			if (revision !== copyRevision || requestedContext !== context) return;
			feedback = { context: requestedContext, message: 'Configuration copied.', success: true };
		} catch {
			if (revision !== copyRevision || requestedContext !== context) return;
			feedback = {
				context: requestedContext,
				message: 'Copy unavailable. Select the configuration and copy it.',
				success: false
			};
		} finally {
			if (revision === copyRevision && requestedContext === context && pending === requestedContext)
				pending = null;
		}
	}
</script>

{#snippet orbitals(items: Orbital[])}
	{#each items as orbital}
		<span
			data-core={orbital.core}
			class="mr-[0.25em] inline-block whitespace-nowrap data-[core=true]:text-ink"
			><ElectronConfiguration configuration={orbitalNotation(orbital)} /></span
		>{' '}
	{/each}
{/snippet}

<div
	class={[
		'configuration-viewer min-w-0',
		contained &&
			'flex min-h-0 flex-1 flex-col short-screen:[scrollbar-gutter:stable] short-screen:overflow-y-auto'
	]}
	style:--configuration-color={categoryById[element.category].color}
>
	<div
		class={[
			'mb-4.5 flex shrink-0 flex-wrap items-center justify-between gap-3',
			contained && 'short-screen:sticky short-screen:top-0 short-screen:z-1 short-screen:bg-surface'
		]}
	>
		<div
			class="view-switch flex gap-1 rounded-[9px] border border-border bg-canvas p-1"
			role="group"
			aria-label="Electron configuration view"
		>
			{#each views as item}
				<button
					class="min-h-11 rounded-[5px] border border-transparent bg-transparent px-3 py-[5px] text-label text-muted enabled:hover:text-ink aria-pressed:border-border aria-pressed:bg-raised aria-pressed:text-ink"
					type="button"
					aria-pressed={activeView === item.id}
					disabled={result.status === 'unavailable' && item.id !== 'short'}
					onclick={() => setView(item.id)}>{item.label}</button
				>
			{/each}
		</div>
		<button
			type="button"
			class="copy-button button w-28 flex-[0_0_112px] bg-transparent px-3 py-2 text-label"
			onclick={copy}
			disabled={!copyText || pending === context}
		>
			<Icon name={notice?.success ? 'check' : 'copy'} size={16} />
			{pending === context ? 'Copying…' : notice?.success ? 'Copied' : 'Copy'}
		</button>
	</div>
	<div
		class={[
			'rounded-lg bg-raised p-5 max-sm:p-4',
			contained &&
				'min-h-0 flex-1 [scrollbar-gutter:stable] overflow-y-auto overscroll-contain short-screen:flex-none short-screen:[scrollbar-gutter:auto] short-screen:overflow-visible'
		]}
		{...contained ? scrollRegion('Electron configuration details') : {}}
	>
		<p class="mb-3 text-xs text-muted">
			{activeView === 'short'
				? 'Short electron configuration'
				: activeView === 'full'
					? 'Full electron configuration'
					: 'Grouped by principal shell'}
		</p>
		{#if result.status === 'unavailable' || activeView !== 'shell'}
			<div
				class="font-display text-[26px] leading-[1.8] font-medium wrap-anywhere text-(--configuration-color) max-sm:text-[22px]"
			>
				{#if result.status === 'available' && activeView === 'full'}
					{@render orbitals(result.orbitals)}
				{:else}
					<ElectronConfiguration configuration={result.short} />
				{/if}
			</div>
		{:else}
			<div>
				{#each result.shells as shell}
					<div
						class="grid grid-cols-[48px_minmax(0,1fr)_56px] items-baseline gap-2.5 border-b border-border px-0 py-2.5 first:pt-0 last:border-0 last:pb-0 max-sm:grid-cols-[42px_minmax(0,1fr)] max-sm:gap-x-2 max-sm:gap-y-1"
					>
						<span class="text-label text-muted">n = {shell.n}</span>
						<div
							class="font-display text-[21px] leading-[1.8] font-medium wrap-anywhere text-(--configuration-color) max-sm:text-xl"
						>
							{@render orbitals(shell.orbitals)}
						</div>
						<span
							class="text-right text-label tabular-nums max-sm:col-start-2 max-sm:text-left max-sm:text-muted"
							>{shell.electrons} <span aria-hidden="true">e⁻</span><span class="sr-only"
								>electrons</span
							></span
						>
					</div>
				{/each}
			</div>
		{/if}
		<p class="mt-4 text-label leading-[1.7] text-muted">
			{#if result.status === 'unavailable'}
				{result.reason} The original notation is shown.
			{:else if result.coreSymbol}
				<strong class="font-medium text-ink">[{result.coreSymbol}]</strong> represents {result.coreElectrons}
				core electrons.
				{#if activeView === 'full'}
					The full view shows them explicitly.{/if}
			{:else}
				All electrons are already written explicitly.
			{/if}
		</p>
	</div>
	{#if result.status === 'available'}
		<div class="flex shrink-0 flex-wrap justify-between gap-x-3 gap-y-1.5 pt-4 text-xs text-muted">
			<span><strong class="font-medium text-ink">{result.totalElectrons}</strong> electrons</span>
			<span
				>{activeView === 'shell'
					? 'Shell grouping, not filling order'
					: 'Orbital order preserved from source'}</span
			>
		</div>
		{#if activeView === 'shell' && !result.shellsMatch}
			<p class="mt-3 shrink-0 text-xs leading-[1.7] text-muted">
				These shell counts follow the configuration above. The shell diagram uses a different
				reference record.
			</p>
		{/if}
	{/if}
	<p
		class="copy-feedback min-h-[calc(3em_+_8px)] shrink-0 pt-2 text-xs leading-normal text-muted"
		role="status"
		aria-live="polite"
	>
		{notice?.message ?? ''}
	</p>
</div>
