import {
	getPhaseAtTemperature,
	isReferenceTemperature,
	type Element,
	type Phase
} from '#lib/data/catalog.js';

type Edge = { at: number; item: Element };

function upper(edges: Edge[], value: number) {
	let low = 0;
	let high = edges.length;
	while (low < high) {
		const mid = Math.floor((low + high) / 2);
		if (edges[mid].at <= value) low = mid + 1;
		else high = mid;
	}
	return low;
}

export function phaseIndex(items: readonly Element[]) {
	const edges: Edge[] = [];
	for (const item of items) {
		for (const at of [item.meltingPoint, item.boilingPoint]) {
			if (at !== null) edges.push({ at, item });
		}
	}
	edges.sort((a, b) => a.at - b.at);
	function window(a: number, b: number) {
		if (isReferenceTemperature(a) !== isReferenceTemperature(b)) return items;
		const start = upper(edges, Math.min(a, b));
		const end = upper(edges, Math.max(a, b));
		const candidates = new Set<Element>();
		for (let i = start; i < end; i++) candidates.add(edges[i].item);
		return candidates;
	}
	return { window, edges: edges.length };
}

export function phaseCursor(items: readonly Element[], start: number, index = phaseIndex(items)) {
	let current = start;
	const states: Phase[] = [];
	const counts: Record<Phase, number> = { gas: 0, solid: 0, liquid: 0, unknown: 0 };
	for (const item of items) {
		const phase = getPhaseAtTemperature(item, start);
		counts[phase]++;
		states[item.number] = phase;
	}
	function change(temperature: number) {
		const changed = new Set<Element>();
		for (const item of index.window(current, temperature)) {
			const before = states[item.number];
			const after = getPhaseAtTemperature(item, temperature);
			if (before === after) continue;
			counts[before]--;
			counts[after]++;
			states[item.number] = after;
			changed.add(item);
		}
		current = temperature;
		return changed;
	}
	return { change, counts, states };
}
