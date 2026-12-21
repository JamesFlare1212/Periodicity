import type { Element } from '#lib/data/catalog.js';
import { calculateMolarMass, type FormulaElement, type MolarMassResult } from './formula.js';

export function calculateElementSelection(
	selection: readonly FormulaElement[]
): MolarMassResult | null {
	if (selection.length === 0) return null;
	const counts = new Map<string, number>();
	for (const element of selection) {
		counts.set(element.symbol, (counts.get(element.symbol) ?? 0) + 1);
	}
	const formula = Array.from(
		counts,
		([symbol, count]) => `${symbol}${count > 1 ? count : ''}`
	).join('');
	return calculateMolarMass(formula, selection);
}

export function createMassSelection() {
	const entries: Element[] = [];
	const counts = new Map<Element, number>();
	return {
		get size() {
			return entries.length;
		},
		add(item: Element) {
			entries.push(item);
			counts.set(item, (counts.get(item) ?? 0) + 1);
		},
		undo() {
			const last = entries.pop();
			if (!last) return;
			const count = counts.get(last)!;
			if (count === 1) counts.delete(last);
			else counts.set(last, count - 1);
		},
		summary() {
			let formula = '';
			let totalMass = 0;
			for (const [item, count] of counts) {
				formula += item.symbol + (count === 1 ? '' : count);
				totalMass += item.atomicMass * count;
			}
			return { formula, totalMass, totalAtoms: entries.length };
		}
	};
}
