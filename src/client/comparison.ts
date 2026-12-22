import { categoryById, type Element } from '#lib/data/catalog.js';
import {
	comparisonData,
	differingDescription,
	orbitalStyle
} from '#lib/components/compare/properties.js';
import { orbitalNotation } from '#lib/chemistry/electron-configuration.js';
import { notation } from './notation.js';
import { find, text } from './dom.js';

function fit(row: HTMLTableRowElement, count: number) {
	while (row.cells.length > count + 1) row.deleteCell(-1);
	while (row.cells.length < count + 1) row.append(row.cells[1].cloneNode(true));
}

export function updateComparison(panel: HTMLElement, selected: Element[], previous: number[]) {
	const table = find<HTMLTableElement>(panel, 'table');
	const { sections, configurations, differs } = comparisonData(selected);
	const count = selected.length;
	text(
		find(panel, '[data-helper]'),
		count === 1
			? 'Add another element to see how its properties compare.'
			: 'Same properties. Different possibilities.'
	);
	text(table.caption!, 'Properties of ' + selected.map((item) => item.name).join(', '));
	table.dataset.columns = String(count);
	const header = table.tHead!.rows[0];
	const footer = table.tFoot!.rows[0];
	fit(header, count);
	fit(footer, count);
	selected.forEach((item, index) => {
		if (previous[index] === item.number) return;
		const heading = header.cells[index + 1];
		heading.style.setProperty('--element-color', categoryById[item.category].color);
		text(heading.firstElementChild!, item.symbol);
		text(find(heading, '[data-name]'), item.name);
		const link = find<HTMLAnchorElement>(footer.cells[index + 1], 'a');
		link.href = `/element/${item.number}/`;
		text(find(link, 'span'), 'View ' + item.name);
	});
	sections.forEach((section, s) => {
		const body = table.tBodies[s];
		body.rows[0].cells[0].colSpan = count + 1;
		if (body.rows.length < section.rows.length + 1) {
			const template = body.rows[1];
			const rows = section.rows.map((property) => {
				const row = template.cloneNode(true) as HTMLTableRowElement;
				text(row.cells[0], property.label);
				find(row, '[data-full-configuration]').dataset.fullConfiguration = String(
					!!property.format
				);
				return row;
			});
			template.replaceWith(...rows);
		}
		section.rows.forEach((property, r) => {
			const row = body.rows[r + 1];
			fit(row, count);
			selected.forEach((item, index) => {
				if (!property.format && previous[index] === item.number) return;
				const cell = row.cells[index + 1];
				const label = cell.firstElementChild as HTMLElement;
				const value = cell.lastElementChild as HTMLElement;
				label.style.setProperty('--element-color', categoryById[item.category].color);
				text(label, item.symbol);
				const reading = property.value(item);
				cell.dataset.unavailable = String(reading === 'Not available');
				const configuration = property.format && configurations.get(item.number);
				if (!configuration || configuration.status !== 'available') {
					text(value, reading);
					return;
				}
				const reuse = previous[index] === item.number;
				if (!reuse) value.replaceChildren();
				for (const [i, orbital] of configuration.orbitals.entries()) {
					const different = differs(orbital);
					const group = reuse ? (value.children[i] as HTMLElement) : document.createElement('span');
					if (!reuse) {
						group.className = orbitalStyle;
						group.append(notation(orbitalNotation(orbital)));
						value.append(group, ' ');
					}
					if (group.dataset.different === String(different)) continue;
					group.dataset.different = String(different);
					if (different) {
						const hint = document.createElement('span');
						hint.className = 'sr-only';
						hint.textContent = differingDescription;
						group.append(hint);
					} else group.querySelector(':scope > .sr-only')?.remove();
				}
			});
		});
	});
}
