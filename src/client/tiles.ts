import { phaseIndex, phaseCursor } from './phase-index.js';
import {
	elements,
	getTrendRange,
	trendById,
	type Element,
	type CategoryId
} from '#lib/data/catalog.js';
import {
	compactMeasurement,
	getElementDisplay,
	tileLabel
} from '#lib/components/table/element-display.js';
import { VIEW_DEFAULTS, type ExploreDisplay } from '#lib/app/view-state.js';
import { find, text } from './dom.js';
import type { connectTable } from './table.js';

export interface TableView {
	element: Element | null;
	display: ExploreDisplay;
	families: readonly CategoryId[];
	temperature: number;
}

const missing = [
	'border-dashed',
	'bg-surface',
	'bg-[repeating-linear-gradient(135deg,transparent_0_5px,var(--color-border)_5px_6px)]',
	'text-muted'
];

export function connectTiles(root: HTMLElement, table: ReturnType<typeof connectTable>) {
	const legend = find(root, '.heatmap-legend');
	const families = find<HTMLSelectElement>(root, '#mobile-family');
	const display = find<HTMLSelectElement>(root, '#display');
	const filters = root.querySelectorAll<HTMLElement>('[data-family]');
	const reset = find(root, '[data-reset]');
	let index: ReturnType<typeof phaseIndex> | undefined;
	let cursor: ReturnType<typeof phaseCursor> | undefined;
	let previous: TableView = { ...VIEW_DEFAULTS.explore, element: null };

	function filter(next: TableView) {
		const chosen = next.families;
		const count = chosen.length;
		text(
			families.options[0],
			count ? `${count} ${count === 1 ? 'family' : 'families'} selected` : 'All families'
		);
		for (const option of [...families.options].slice(2)) {
			const label = option.text.replace(/^✓ /, '');
			text(option, (chosen.includes(option.value as CategoryId) ? '✓ ' : '') + label);
		}
		for (const button of filters) {
			const active = chosen.includes(button.dataset.family as CategoryId);
			button.ariaPressed = String(active);
			button.dataset.muted = String(count > 0 && !active);
		}
		families.value = 'summary';
		reset.hidden = !count;
		find(root, '[data-filter-help]').hidden = !!count;
		const matches = count ? elements.filter((item) => chosen.includes(item.category)) : elements;
		table.filter(matches);
	}

	function showScale(mode: ExploreDisplay) {
		display.value = mode;
		legend.hidden = mode === 'phase' || mode === 'families';
		if (mode === 'phase' || mode === 'families') return;
		const trend = trendById[mode];
		const range = getTrendRange(mode);
		text(legend.firstElementChild!, trend.label + ' · ' + trend.unit);
		const scale = find(legend, '[data-scale]');
		scale.style.setProperty(
			'--heatmap-color',
			mode === 'electronAffinity' ? trend.color : 'var(--color-accent)'
		);
		scale.firstChild!.textContent = String(range.min);
		scale.lastChild!.textContent = String(range.max);
	}

	return (next: TableView, restore = false) => {
		const { element, display: mode, temperature, families: chosen } = next;
		const selectionChanged = element !== previous.element;
		const propertyChanged = mode !== previous.display;
		const familyChanged = chosen.join() !== previous.families.join();
		let changed: Set<Element> | undefined;
		if (mode !== 'phase') cursor = undefined;
		else if (!cursor) cursor = phaseCursor(elements, temperature, (index ??= phaseIndex(elements)));
		else if (temperature !== previous.temperature) changed = cursor.change(temperature);
		const counts =
			cursor && (propertyChanged || restore || temperature !== previous.temperature)
				? cursor.counts
				: null;
		if (propertyChanged || (restore && display.value !== mode)) showScale(mode);
		if (familyChanged || (restore && families.value !== 'summary')) filter(next);
		if (!counts && !propertyChanged && !selectionChanged && !familyChanged) {
			previous = next;
			return null;
		}
		function updateTile(item: Element) {
			const selected = item === element;
			const toggled = selectionChanged && (selected || previous.element === item);
			const paint = propertyChanged || changed?.has(item);
			const button = table.button(item.number);
			if (familyChanged || toggled)
				button.classList.toggle(
					'tile-dimmed',
					!!chosen.length && !chosen.includes(item.category) && !selected
				);
			if (!paint && !toggled) return;
			const presentation = getElementDisplay(item, mode, temperature, cursor?.states[item.number]);
			if (toggled) button.ariaPressed = String(selected);
			button.ariaLabel = tileLabel(item, mode, presentation, selected);
			if (!paint) return;
			if (propertyChanged) {
				if (mode === 'phase') button.setAttribute('aria-describedby', 'phase-description');
				else button.removeAttribute('aria-describedby');
			}
			if (mode === 'families') {
				button.style.removeProperty('--tile-color');
				button.style.removeProperty('--tile-bg');
			} else {
				button.style.setProperty('--tile-color', presentation.color);
				button.style.setProperty('--tile-bg', presentation.background);
			}
			const value = button.lastElementChild!;
			for (const cls of missing) button.classList.toggle(cls, presentation.unknown);
			value.classList.toggle('font-semibold', presentation.unknown);
			text(
				value,
				mode === 'families'
					? item.atomicMass
					: mode === 'phase'
						? presentation.value
						: compactMeasurement(presentation.value)
			);
		}
		if (propertyChanged || familyChanged) {
			for (const item of elements) updateTile(item);
		} else {
			if (changed) for (const item of changed) updateTile(item);
			if (selectionChanged) {
				if (previous.element && !changed?.has(previous.element)) updateTile(previous.element);
				if (element && !changed?.has(element)) updateTile(element);
			}
		}
		previous = next;
		return counts;
	};
}
