import { elements, type Element } from '#lib/data/catalog.js';

export function updatePicker(
	previous: readonly number[],
	next: readonly number[],
	select: (item: Element, chosen: boolean) => void,
	disable: (item: Element, disabled: boolean) => void
) {
	const wasFull = previous.length === 4;
	const full = next.length === 4;
	for (const id of previous) {
		if (next.includes(id)) continue;
		select(elements[id - 1], false);
		if (wasFull && full) disable(elements[id - 1], true);
	}
	for (const id of next) {
		if (previous.includes(id)) continue;
		select(elements[id - 1], true);
		if (wasFull && full) disable(elements[id - 1], false);
	}
	if (wasFull !== full) {
		const capped = full ? next : previous;
		for (const item of elements) {
			if (!capped.includes(item.number)) disable(item, full);
		}
	}
}
