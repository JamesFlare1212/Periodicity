import { categoryById, searchElements, type Element } from '#lib/data/catalog.js';
import { clone, find, text } from './dom.js';

export function connectSearch(root: HTMLElement, onChoose: (item: Element) => void) {
	const input = find<HTMLInputElement>(root, '#element-search');
	const popup = find(root, '.results');
	const list = find(popup, '[role=listbox]');
	const empty = clone(popup, 'empty-search');
	let results: Element[] = [];
	let index = 0;
	function highlight(next: number) {
		list.children[index]?.setAttribute('aria-selected', 'false');
		index = next;
		const option = list.children[next];
		if (!option || popup.hidden) {
			input.removeAttribute('aria-activedescendant');
			return;
		}
		option.setAttribute('aria-selected', 'true');
		input.setAttribute('aria-activedescendant', option.id);
	}
	function hide() {
		popup.hidden = true;
		empty.remove();
		input.ariaExpanded = 'false';
		input.removeAttribute('aria-activedescendant');
	}
	function clear() {
		input.value = '';
		results = [];
		list.replaceChildren();
		index = 0;
		hide();
	}
	function choose(item: Element) {
		clear();
		onChoose(item);
	}
	function display() {
		if (!input.value.trim()) {
			hide();
			results = [];
			return;
		}
		popup.hidden = false;
		input.ariaExpanded = 'true';
		results = searchElements(input.value, 6);
		if (results.length) empty.remove();
		else popup.append(empty);
		list.replaceChildren(
			...results.map((item, i) => {
				const option = clone<HTMLButtonElement>(popup, 'search-option');
				option.id = input.id + '-' + i;
				option.ariaSelected = 'false';
				text(option.firstElementChild!, item.number);
				const symbol = find(option, 'b');
				text(symbol, item.symbol);
				symbol.style.setProperty('--element-color', categoryById[item.category].color);
				text(find(option, '[data-name]'), item.name);
				option.addEventListener('mousedown', (event) => event.preventDefault());
				option.addEventListener('click', () => choose(item));
				return option;
			})
		);
		highlight(0);
	}
	input.addEventListener('focus', display);
	input.addEventListener('input', display);
	input.addEventListener('blur', hide);
	input.addEventListener('keydown', (event) => {
		if (event.isComposing) return;
		if (event.key === 'Escape' && input.value) {
			event.preventDefault();
			clear();
		} else if (results.length && event.key === 'Enter') {
			event.preventDefault();
			choose(results[index]);
		} else if (results.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
			event.preventDefault();
			highlight((index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
			list.children[index].scrollIntoView({ block: 'nearest' });
		}
	});
	if (input.value) display();
	return input;
}
