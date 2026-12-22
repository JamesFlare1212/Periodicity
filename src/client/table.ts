import {
	pickerLabel,
	pickerTitle,
	tileLabel,
	getElementDisplay
} from '#lib/components/table/element-display.js';
import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
import { elements, type Element as ChemicalElement } from '#lib/data/catalog.js';
import {
	gridStyle,
	scrollStyle,
	tileNameStyle,
	tileStyle
} from '#lib/components/table/table-style.js';
import { getElementNeighbor } from '#lib/components/table/element-navigation.js';
import { isFocusAvailable, restoreFocus } from '#lib/components/shared/focus.js';
import { find, clone, text } from './dom.js';

export function tileAt(target: EventTarget | null) {
	return target instanceof Element
		? target.closest<HTMLButtonElement>('button[data-element]')
		: null;
}

export function tileElement(button: HTMLButtonElement) {
	return elements[Number(button.dataset.element) - 1];
}

function expandTiles(root: HTMLElement, template: HTMLTemplateElement, picker: boolean) {
	const prototype = template.content.firstElementChild as HTMLButtonElement;
	const tiles = document.createDocumentFragment();
	for (const item of elements) {
		const tile = prototype.cloneNode(true) as HTMLButtonElement;
		tile.className = tileStyle(item.category, picker);
		tile.dataset.element = String(item.number);
		tile.style.setProperty('--column', String(item.xpos + 1));
		tile.style.setProperty('--row', String(item.ypos + 1));
		tile.tabIndex = item.number === 1 ? 0 : -1;
		text(tile.children[0], item.number);
		text(tile.children[1], item.symbol);
		text(tile.children[2], item.name);
		tile.children[2].className = tileNameStyle(item.name, picker);
		if (picker) {
			const selected = VIEW_DEFAULTS.compare.elements.includes(item.number);
			tile.ariaPressed = String(selected);
			tile.title = pickerTitle(item, false);
			tile.ariaLabel = pickerLabel(item, selected);
			if (selected) tile.firstElementChild!.after(clone(root, 'selection-mark'));
		} else {
			tile.ariaLabel = tileLabel(item, 'families', getElementDisplay(item, 'families'), false);
			text(tile.children[3], item.atomicMass);
		}
		tiles.append(tile);
	}
	template.replaceWith(tiles);
}

export function connectTable(
	root: HTMLElement,
	signal: AbortSignal,
	select: (item: ChemicalElement) => void
) {
	const grid = find(root, '.periodic-grid');
	const scroll = find(root, '.table-scroll');
	const dock = find(root, '.table-content');
	const picker = !!root.querySelector('.periodic-picker');
	const template = grid.querySelector<HTMLTemplateElement>('#tile-template');
	if (template) expandTiles(root, template, picker);
	const layoutButtons = root.querySelectorAll<HTMLButtonElement>('[data-layout]');
	const narrow = matchMedia('(max-width: 1000px)');
	const tiles = grid.querySelectorAll<HTMLButtonElement>('[data-element]');
	const button = (number: number) => tiles[number - 1];
	const labels = grid.querySelectorAll<HTMLElement>(':scope > :not([data-element])');
	let mobileGrid = true;
	let owner: HTMLButtonElement | null = null;
	let roving = 1;
	let stop = 1;
	let matched = elements;
	let visible = new Set(elements.map((element) => element.number));

	function tabStop() {
		const next = narrow.matches && mobileGrid && !visible.has(roving) ? matched[0].number : roving;
		if (next === stop) return;
		button(stop).tabIndex = -1;
		button(next).tabIndex = 0;
		stop = next;
	}
	function updateLayout() {
		tabStop();
		scroll.tabIndex = narrow.matches && !mobileGrid ? 0 : -1;
	}
	function filter(items: ChemicalElement[]) {
		const next = new Set(items.map((item) => item.number));
		for (const { number } of elements) {
			if (visible.has(number) !== next.has(number))
				button(number).classList.toggle('max-lg:hidden', mobileGrid && !next.has(number));
		}
		visible = next;
		matched = items;
		tabStop();
	}
	narrow.addEventListener('change', updateLayout, { signal });
	for (const control of layoutButtons)
		control.addEventListener('click', () => {
			const next = control.dataset.layout === 'grid';
			if (next === mobileGrid) return;
			mobileGrid = next;
			for (const option of layoutButtons) option.ariaPressed = String(control === option);
			grid.className = gridStyle(picker, mobileGrid);
			scroll.className = scrollStyle(mobileGrid);
			for (const label of labels) label.classList.toggle('max-lg:hidden', mobileGrid);
			for (const { number } of elements)
				if (!visible.has(number)) button(number).classList.toggle('max-lg:hidden', mobileGrid);
			if (picker) find(root, '[data-mobile-table]').dataset.mobileTable = String(!mobileGrid);
			updateLayout();
		});

	function reveal(number: number) {
		requestAnimationFrame(() => {
			const target = button(number);
			if (signal.aborted || !isFocusAvailable(target)) return;
			const rect = target.getBoundingClientRect();
			const bottom =
				narrow.matches && dock.classList.contains('mobile-visible')
					? dock.getBoundingClientRect().top
					: innerHeight;
			if (rect.bottom > bottom - 6 || rect.top < 6)
				target.scrollIntoView({ block: 'center', inline: 'nearest' });
		});
	}
	grid.addEventListener('focusin', (event) => {
		owner = tileAt(event.target);
		if (!owner) return;
		roving = Number(owner.dataset.element);
		tabStop();
		if (!picker && narrow.matches) reveal(roving);
	});
	grid.addEventListener('focusout', (event) => {
		const next = event.relatedTarget;
		if (next instanceof Node && grid.contains(next)) return;
		if (isFocusAvailable(owner) || (next && next !== document.body)) owner = null;
	});
	grid.addEventListener('click', (event) => {
		const tile = tileAt(event.target);
		if (tile && tile.ariaDisabled !== 'true') select(tileElement(tile));
	});
	grid.addEventListener('keydown', (event) => {
		if (
			event.defaultPrevented ||
			!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)
		)
			return;
		const tile = tileAt(event.target);
		if (!tile) return;
		const compact = mobileGrid && narrow.matches;
		const next = getElementNeighbor(compact ? matched : elements, tileElement(tile), event.key, {
			layout: compact ? 'grid' : 'table',
			columns: compact ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 18,
			horizontal: picker ? 'spatial' : 'atomic',
			wholeTable: event.ctrlKey || (!picker && !compact)
		});
		if (next) {
			event.preventDefault();
			button(next.number).focus();
		}
	});
	const observer = new ResizeObserver(() => {
		if (!owner || isFocusAvailable(owner) || !document.hasFocus()) return;
		const active = document.activeElement;
		if (active && active !== document.body && !grid.contains(active)) {
			owner = null;
			return;
		}
		const number = Number(owner.dataset.element);
		const available = mobileGrid && narrow.matches ? matched : elements;
		const nearest = available.reduce((best, item) =>
			Math.abs(item.number - number) < Math.abs(best.number - number) ? item : best
		);
		restoreFocus(button(nearest.number), scroll, { preventScroll: false });
	});
	observer.observe(grid);
	signal.addEventListener('abort', () => observer.disconnect(), { once: true });
	return { grid, dock, button, reveal, filter };
}
