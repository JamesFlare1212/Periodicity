<script lang="ts">
	import { onMount } from 'svelte';
	import { restoreFocus } from '#lib/components/shared/focus.js';
	import type { Element } from '#lib/data/elements.js';
	import ElectronConfigurationViewer from './ElectronConfigurationViewer.svelte';
	import Icon from '#lib/components/shared/Icon.svelte';
	let {
		element,
		trigger,
		onclose
	}: { element: Element; trigger?: HTMLButtonElement; onclose: () => void } = $props();
	let dialog: HTMLDialogElement;
	const titleId = $props.id();
	let backdropPressed = false;

	function trapFocus(event: KeyboardEvent) {
		if (event.key !== 'Tab') return;
		const controls = Array.from(
			dialog.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [tabindex="0"]')
		);
		const first = controls[0];
		const last = controls.at(-1);
		if (event.shiftKey && document.activeElement === first && last) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last && first) {
			event.preventDefault();
			first.focus();
		}
	}

	function outside(event: MouseEvent | PointerEvent) {
		const rect = dialog.getBoundingClientRect();
		return (
			event.target === dialog &&
			(event.clientX < rect.left ||
				event.clientX > rect.right ||
				event.clientY < rect.top ||
				event.clientY > rect.bottom)
		);
	}
	onMount(() => {
		const returnTarget = trigger ?? document.activeElement;
		const pathname = location.pathname;
		dialog.showModal();
		return () => {
			if (dialog.open) dialog.close();
			if (location.pathname !== pathname) return;
			restoreFocus(
				returnTarget instanceof HTMLElement ? returnTarget : null,
				document.getElementById('main')
			);
		};
	});
</script>

<dialog
	class="m-auto h-[min(680px,85dvh,calc(432px_+_64px_*_var(--shell-count)))] max-h-[85dvh] w-[min(640px,calc(100%_-_32px))] overflow-hidden overscroll-contain rounded-[14px] border border-border bg-surface p-7 text-ink backdrop:bg-black/65 open:flex open:flex-col max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:w-full max-sm:max-w-full max-sm:rounded-t-2xl max-sm:rounded-b-none max-sm:px-4 max-sm:pt-5 max-sm:pb-[max(20px,env(safe-area-inset-bottom))]"
	bind:this={dialog}
	style:--shell-count={Math.max(1, element.shells?.length ?? 0)}
	aria-labelledby={titleId}
	oncancel={(event) => {
		event.preventDefault();
		onclose();
	}}
	{onclose}
	onkeydown={trapFocus}
	onpointerdown={(event) => (backdropPressed = event.button === 0 && outside(event))}
	onpointercancel={() => (backdropPressed = false)}
	onclick={(event) => {
		const close = backdropPressed && outside(event);
		backdropPressed = false;
		if (close) onclose();
	}}
>
	<div class="mb-6 flex shrink-0 items-center justify-between gap-4">
		<div>
			<h2 class="text-2xl tracking-[-0.5px] max-sm:text-[22px]" id={titleId}>
				{element.symbol} · {element.name}
			</h2>
			<p class="mt-1.5 text-xs text-muted">Electron configuration</p>
		</div>
		<button type="button" class="button shrink-0 bg-transparent text-label" onclick={onclose}
			><Icon name="close" size={16} />Close</button
		>
	</div>
	<ElectronConfigurationViewer {element} contained />
	<a
		class="inline-flex min-h-11 shrink-0 items-center gap-2 self-start text-label text-accent hover:underline hover:underline-offset-4"
		href={`/element/${element.number}/?configuration=full#electronic-heading`}
	>
		Open element page<Icon name="arrow-right" size={16} />
	</a>
</dialog>
