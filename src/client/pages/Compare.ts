import { updatePicker } from '#lib/components/compare/picker.js';
import { compareUrl, readCompareView, VIEW_DEFAULTS } from '#lib/app/view-state.js';
import { categoryById, elements, type Element as ChemicalElement } from '#lib/data/catalog.js';
import { pickerLabel, pickerTitle } from '#lib/components/table/element-display.js';
import { clone, find, text } from '../dom.js';
import { connectSearch } from '../search.js';
import { connectTable } from '../table.js';
import { updateComparison } from '../comparison.js';
import type { PageContext } from '../page.js';

export default function connect({ root, url, write, session, signal }: PageContext) {
	const picker = find(root, '.periodic-picker');
	const notice = find(root, '[data-link-notice]');
	const properties = find(root, '.property-comparison');
	const list = find(root, '.selected-elements');
	const badge = find<HTMLButtonElement>(list, '[data-remove]');
	const empty = clone(list, 'empty-selection');
	const jump = find(root, '.selection-tray a');
	const help = find(root, '.table-help a');
	const clear = find<HTMLButtonElement>(root, '[data-clear]');
	const table = connectTable(root, signal, toggle);
	const search = connectSearch(root, (item) => {
		if (selected.includes(item.number)) text(notice, item.name + ' is already selected.');
		else toggle(item);
	});
	let selected = [...VIEW_DEFAULTS.compare.elements];
	let pending = false;

	function render(next: number[]) {
		const previous = selected;
		selected = session.comparison = next;
		const expand = properties.hasAttribute('data-expand-rows');
		if (!expand && previous.join() === selected.join()) return;
		const full = next.length === 4;
		const items = next.map((n) => elements[n - 1]);
		search.disabled = full;
		clear.disabled = !items.length;
		text(find(root, '[data-count]'), items.length);
		text(
			find(root, '#selection-instructions'),
			full ? 'Remove an element to choose another.' : 'Select an element again to remove it.'
		);
		text(find(jump, 'span'), `View comparison · ${items.length}/4`);
		jump.hidden = help.hidden = !items.length;
		list.replaceChildren(
			...items.map((item) => {
				const button = badge.cloneNode(true) as HTMLButtonElement;
				button.dataset.remove = String(item.number);
				button.ariaLabel = `Remove ${item.name} from comparison`;
				const category = categoryById[item.category];
				button.style.setProperty('--element-color', category.color);
				button.style.setProperty('--element-bg', category.background);
				text(find(button, 'strong'), item.symbol);
				text(find(button, 'span'), item.name);
				return button;
			})
		);
		if (!items.length) list.append(empty);
		updatePicker(
			previous,
			next,
			(item, chosen) => {
				const button = table.button(item.number);
				button.ariaPressed = String(chosen);
				button.ariaLabel = pickerLabel(item, chosen);
				if (chosen) button.firstElementChild!.after(clone(picker, 'selection-mark'));
				else button.querySelector('[data-mark]')?.remove();
			},
			(item, disabled) => {
				const button = table.button(item.number);
				button.ariaDisabled = String(disabled);
				button.title = pickerTitle(item, disabled);
			}
		);
		if (items.length) {
			updateComparison(properties, items, expand ? [] : previous);
			properties.removeAttribute('data-expand-rows');
			if (!properties.isConnected) find(root, '.compare-page').append(properties);
		} else properties.remove();
	}

	async function submit(next: number[], message: string, focus?: number) {
		if (pending) return;
		pending = true;
		picker.ariaBusy = 'true';
		try {
			const url = compareUrl(location, next);
			if (!(await write(url)) || signal.aborted || location.href !== url.href) return;
			render(next);
			text(notice, message);
			if (focus) table.button(focus).focus();
		} finally {
			pending = false;
			picker.ariaBusy = 'false';
		}
	}

	function toggle(item: ChemicalElement, focus?: number) {
		const remove = selected.includes(item.number);
		if (!remove && selected.length >= 4) {
			text(notice, 'Four elements selected. Remove an element to choose another.');
			return;
		}
		const next = remove ? selected.filter((n) => n !== item.number) : [...selected, item.number];
		void submit(
			next,
			`${remove ? 'Removed' : 'Added'} ${item.name}. ${next.length} ${next.length === 1 ? 'element' : 'elements'} selected.`,
			focus
		);
	}

	list.addEventListener('click', (event) => {
		const button =
			event.target instanceof Element ? event.target.closest<HTMLElement>('[data-remove]') : null;
		if (button) {
			const number = Number(button.dataset.remove);
			toggle(elements[number - 1], number);
		}
	});
	clear.addEventListener(
		'click',
		() => void submit([], 'Comparison cleared. Select elements from the periodic table.', 1)
	);
	for (const button of root.querySelectorAll<HTMLElement>('[data-preset]'))
		button.addEventListener('click', () => {
			const next = button.dataset.preset!.split(',').map(Number);
			void submit(next, 'Comparing ' + next.map((n) => elements[n - 1].name).join(', ') + '.');
		});
	function restore(url: URL) {
		render(readCompareView(url.searchParams).elements);
	}
	restore(url);
	return restore;
}
