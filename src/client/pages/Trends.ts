import {
	elements,
	searchElements,
	getElement,
	trendById,
	formatTrendValue,
	type Element,
	type TrendId
} from '#lib/data/catalog.js';
import { readTrendsView, trendsUrl, VIEW_DEFAULTS } from '#lib/app/view-state.js';
import { connectChart } from '../chart.js';
import { connectTrendTable } from '../trend-table.js';
import { clone, find, text } from '../dom.js';
import type { PageContext } from '../page.js';

export default function connect({ root, url, write, signal }: PageContext) {
	const property = find<HTMLSelectElement>(root, '#mobile-property');
	const period = find<HTMLSelectElement>(root, '#period-filter');
	const chart = find(root, '.trend-chart');
	const panel = find(root, '[aria-labelledby="selected-property"]');
	const extremes = [...root.querySelectorAll<HTMLElement>('[data-extreme]')].map((node) => ({
		node,
		link: find<HTMLAnchorElement>(node, 'a')
	}));
	const updateChart = connectChart(chart, signal, (number) => {
		current.element = number;
		void write(trendsUrl(location, current));
	});
	let current = readTrendsView(url.searchParams);
	let table: HTMLElement | undefined;
	let updateTable: ReturnType<typeof connectTrendTable> | undefined;
	let query = '';

	function values() {
		const definition = trendById[current.property];
		const all = query ? searchElements(query) : elements;
		const items =
			current.period === 'all' ? all : all.filter((item) => item.period === Number(current.period));
		let min: Element | undefined,
			max: Element | undefined,
			count = 0;
		for (const item of items) {
			const value = item[current.property];
			if (value === null) continue;
			count++;
			if (!min || value < min[current.property]!) min = item;
			if (!max || value >= max[current.property]!) max = item;
		}
		text(find(panel, '.data-coverage'), `${count} of ${items.length} values recorded`);
		extremes.forEach(({ node, link }, i) => {
			const item = i === 0 ? min : max;
			if (item) {
				if (!link.isConnected) node.lastElementChild!.replaceWith(link);
				link.href = `/element/${item.number}/`;
				text(find(link, 'strong'), item.name);
				text(find(link, '[data-value]'), formatTrendValue(item, current.property));
				text(find(link, 'small'), definition.unit);
			} else if (link.isConnected) {
				const label = find(link, 'strong').cloneNode(false) as HTMLElement;
				text(label, 'No recorded values');
				link.replaceWith(label);
			}
		});
		if (updateTable) updateTable(items, definition, current.period);
		else updateChart(current.property, current.element, items);
	}

	function render() {
		if (
			current.view === 'table' ||
			(current.period !== 'all' &&
				current.element !== null &&
				getElement(current.element)?.period !== Number(current.period))
		)
			current.element = null;
		const definition = trendById[current.property];
		property.value = current.property;
		period.value = current.period;
		panel.style.setProperty('--property-color', definition.color);
		text(find(panel, '#selected-property'), definition.label);
		for (const button of root.querySelectorAll<HTMLElement>('[data-trend]'))
			button.ariaPressed = String(button.dataset.trend === current.property);
		for (const note of root.querySelectorAll<HTMLElement>('[data-description]'))
			note.ariaHidden = String(note.dataset.description !== current.property);
		for (const button of panel.querySelectorAll<HTMLElement>('[data-view]'))
			button.ariaPressed = String(button.dataset.view === current.view);
		if (current.view === 'table' && !table) {
			table = clone(panel, 'trend-table');
			chart.replaceWith(table);
			updateTable = connectTrendTable(table, (value) => {
				query = value;
				values();
			});
		} else if (current.view === 'chart' && table) {
			query = '';
			table.replaceWith(chart);
			table = undefined;
			updateTable = undefined;
		}
		values();
	}

	function update(patch: Partial<typeof current>) {
		current = { ...current, ...patch };
		render();
		void write(trendsUrl(location, current));
	}
	property.addEventListener('change', () => update({ property: property.value as TrendId }));
	period.addEventListener('change', () => update({ period: period.value }));
	for (const button of root.querySelectorAll<HTMLElement>('[data-trend]'))
		button.addEventListener('click', () => update({ property: button.dataset.trend as TrendId }));
	for (const button of panel.querySelectorAll<HTMLElement>('[data-view]'))
		button.addEventListener('click', () =>
			update({ view: button.dataset.view as typeof current.view })
		);
	const defaults = VIEW_DEFAULTS.trends;
	if (
		current.view === defaults.view &&
		current.property === defaults.property &&
		current.period === defaults.period
	)
		updateChart(current.property, current.element);
	else render();
	return (url: URL) => {
		current = readTrendsView(url.searchParams);
		render();
	};
}
