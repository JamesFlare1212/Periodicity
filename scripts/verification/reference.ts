import {
	FormulaError,
	normalizeFormula,
	parseFormula,
	type FormulaElement,
	type CompositionEntry
} from '#lib/chemistry/formula.js';
import type { Element } from '#lib/data/catalog.js';

export function scan(items: readonly Element[], target: number) {
	return items.reduce((best, item) =>
		Math.abs(item.number - target) < Math.abs(best.number - target) ? item : best
	);
}

export function referenceMass(input: string, dataset: readonly FormulaElement[]) {
	const atoms = parseFormula(input, dataset);
	const bySymbol = new Map(dataset.map((element) => [element.symbol, element]));
	const composition: CompositionEntry[] = [];
	let totalMass = 0;
	let totalAtoms = 0;
	for (const [symbol, count] of atoms) {
		const element = bySymbol.get(symbol)!;
		if (!Number.isFinite(element.atomicMass) || element.atomicMass <= 0) {
			throw new FormulaError(
				`No atomic mass is available for ${element.name}. Choose a different element.`
			);
		}
		const mass = element.atomicMass * count;
		totalMass += mass;
		totalAtoms += count;
		composition.push({ element, count, mass, percentage: 0 });
	}
	if (!Number.isFinite(totalMass) || !Number.isSafeInteger(totalAtoms)) {
		throw new FormulaError(
			'The formula is too large to calculate reliably. Use smaller atom counts.'
		);
	}
	for (const component of composition) component.percentage = (component.mass / totalMass) * 100;
	return {
		formula: normalizeFormula(input).replace(/\s+/g, ''),
		totalMass,
		totalAtoms,
		composition
	};
}
