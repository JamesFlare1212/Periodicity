import {
	categoryById,
	formatTrendValue,
	getElement,
	type Element,
	type TrendDefinition
} from '#lib/data/catalog.js';
import { find, text } from './dom.js';

type SortKey = 'number' | 'name' | 'value';
const pageSize = 24;

export function connectTrendTable(container: HTMLElement, onSearch: (query: string) => void) {
	const input = find<HTMLInputElement>(container, 'input');
	const table = find<HTMLTableElement>(container, 'table');
	const body = table.tBodies[0];
	const row = body.rows[0];
	const exactLink = find<HTMLAnchorElement>(container, '.exact-match');
	const status = find(container, '[role=status]');
	const headings = container.querySelectorAll<HTMLButtonElement>('[data-sort]');
	const pages = container.querySelectorAll<HTMLButtonElement>('[data-offset]');
	let sortKey: SortKey = 'number';
	let direction = 1;
	let page = 0;
	let matches: Element[] = [];
	let definition: TrendDefinition;

	function refresh() {
		const { id, label, unit } = definition;
		const sorted = [...matches].sort((a, b) => {
			if (sortKey === 'number') return (a.number - b.number) * direction;
			if (sortKey === 'name') return a.name.localeCompare(b.name) * direction;
			const first = a[id],
				second = b[id];
			if (first === null && second === null) return a.number - b.number;
			if (first === null) return 1;
			if (second === null) return -1;
			return (first - second) * direction || a.number - b.number;
		});
		for (const heading of headings) {
			const active = heading.dataset.sort === sortKey;
			heading.parentElement!.ariaSort = active
				? direction === 1
					? 'ascending'
					: 'descending'
				: 'none';
			text(find(heading, '[data-arrow]'), active ? (direction === 1 ? '↑' : '↓') : '↕');
			if (heading.dataset.sort === 'value') {
				heading.ariaLabel = 'Sort by ' + label;
				text(find(heading, 'small'), unit);
			}
		}
		const start = pageSize * page;
		const shown = sorted.slice(start, start + pageSize);
		for (const [i, item] of shown.entries()) {
			let current = body.rows[i];
			if (!current) {
				current = row.cloneNode(true) as HTMLTableRowElement;
				body.append(current);
			}
			const cells = current.cells;
			text(cells[0], item.number);
			const link = find<HTMLAnchorElement>(current, 'a');
			link.href = `/element/${item.number}/`;
			const symbol = link.firstElementChild as HTMLElement;
			const category = categoryById[item.category];
			symbol.style.setProperty('--element-color', category.color);
			symbol.style.setProperty('--element-bg', category.background);
			text(symbol, item.symbol);
			text(link.lastElementChild!, item.name);
			text(cells[2], item.period);
			cells[3].dataset.unavailable = String(item[id] === null);
			text(cells[3], formatTrendValue(item, id));
		}
		while (body.rows.length > shown.length) body.deleteRow(-1);
		status.hidden = shown.length > 0;
		text(
			status,
			status.hidden
				? ''
				: `No elements match “${input.value}”. Try a name, symbol, or atomic number.`
		);
		pages[0].disabled = page === 0;
		pages[1].disabled = start + pageSize >= sorted.length;
		text(
			find(container, '[data-range]'),
			sorted.length
				? `${start + 1}–${start + shown.length} of ${sorted.length} elements`
				: '0 elements'
		);
	}

	input.addEventListener('input', () => onSearch(input.value));
	for (const button of pages)
		button.addEventListener('click', () => {
			page += Number(button.dataset.offset);
			refresh();
		});
	for (const button of headings)
		button.addEventListener('click', () => {
			const key = button.dataset.sort as SortKey;
			direction = sortKey === key ? -direction : key === 'value' ? -1 : 1;
			sortKey = key;
			page = 0;
			refresh();
		});
	return (items: Element[], property: TrendDefinition, period: string) => {
		page = 0;
		matches = items;
		definition = property;
		const exact = getElement(input.value);
		exactLink.hidden = !exact || matches.length < 2 || !matches.includes(exact);
		if (exact && !exactLink.hidden) {
			exactLink.href = `/element/${exact.number}/`;
			text(find(exactLink, '[data-match]'), `Exact match · ${exact.symbol} · ${exact.name}`);
		}
		text(
			table.caption!,
			`${property.label} in ${property.unit} for ${period === 'all' ? 'all periods' : 'period ' + period}. Activate a column heading to sort.`
		);
		refresh();
	};
}
