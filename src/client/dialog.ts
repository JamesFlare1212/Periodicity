import { restoreFocus } from '#lib/components/shared/focus.js';
import type { Element } from '#lib/data/catalog.js';
import { connectConfiguration } from './configuration.js';
import { clone, find, text } from './dom.js';

export function openDialog(
	root: HTMLElement,
	item: Element,
	trigger: HTMLElement,
	signal: AbortSignal,
	onClose: () => void
) {
	const dialog = clone<HTMLDialogElement>(root, 'electron-dialog');
	dialog.style.setProperty('--shell-count', String(Math.max(1, item.shells.length)));
	text(find(dialog, 'h2'), item.symbol + ' · ' + item.name);
	find<HTMLAnchorElement>(dialog, 'a').href =
		`/element/${item.number}/?configuration=full#electronic-heading`;
	connectConfiguration(find(dialog, '.configuration-viewer'), item);
	let backdropPressed = false;
	function outside(event: MouseEvent) {
		const rect = dialog.getBoundingClientRect();
		return (
			event.target === dialog &&
			(event.clientX < rect.left ||
				event.clientX > rect.right ||
				event.clientY < rect.top ||
				event.clientY > rect.bottom)
		);
	}
	function close() {
		if (!dialog.isConnected) return;
		signal.removeEventListener('abort', close);
		if (dialog.open) dialog.close();
		dialog.remove();
		onClose();
		if (!signal.aborted) restoreFocus(trigger, root);
	}
	dialog.addEventListener('keydown', (event) => {
		if (event.key !== 'Tab') return;
		const controls = dialog.querySelectorAll<HTMLElement>(
			'button:not(:disabled),a[href],[tabindex="0"]'
		);
		const first = controls[0],
			last = controls[controls.length - 1];
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	});
	dialog.addEventListener('pointerdown', (event) => {
		backdropPressed = event.button === 0 && outside(event);
	});
	dialog.addEventListener('pointercancel', () => {
		backdropPressed = false;
	});
	dialog.addEventListener('click', (event) => {
		const dismiss = backdropPressed && outside(event);
		backdropPressed = false;
		if (dismiss) close();
	});
	dialog.addEventListener('cancel', (event) => {
		event.preventDefault();
		close();
	});
	dialog.addEventListener('close', close);
	find(dialog, '[data-close]').addEventListener('click', close);
	signal.addEventListener('abort', close, { once: true });
	root.append(dialog);
	dialog.showModal();
}
