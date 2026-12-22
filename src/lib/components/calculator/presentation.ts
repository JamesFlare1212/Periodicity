import type { MolarMassResult } from '#lib/chemistry/formula.js';
import { formulaFragments, normalizeFormula } from '#lib/chemistry/formula-text.js';
function numberFormat(maximumFractionDigits: number, fixed = false) {
	let formatter: Intl.NumberFormat | undefined;
	return {
		format(value: number) {
			if (value > 0 && value < 1000) {
				const rounded = value.toFixed(maximumFractionDigits);
				if (Math.abs(Number(rounded) - value) <= value * Number.EPSILON)
					return fixed ? rounded : String(Number(rounded));
			}
			formatter ??= new Intl.NumberFormat('en-US', {
				minimumFractionDigits: fixed ? maximumFractionDigits : 0,
				maximumFractionDigits
			});
			return formatter.format(value);
		}
	};
}
export const massFormat = numberFormat(3, true);
export const countFormat = numberFormat(3);
export const atomicMassFormat = numberFormat(5);
export const subscriptStyle =
	'relative top-[var(--formula-sub-offset,0.2em)] bottom-auto align-baseline text-[0.65em] leading-0';
export function formulaGroups(formula: string, wrapAtoms = false) {
	const groups = wrapAtoms
		? (normalizeFormula(formula)
				.replace(/\s+/g, '')
				.match(/[A-Z][a-z]?\d*|[^A-Z]+/g) ?? [])
		: [formula];
	return groups.map(formulaFragments);
}
export function calculationNotice(result: MolarMassResult) {
	return `${result.formula}: ${massFormat.format(result.totalMass)} grams per mole, ${result.totalAtoms} atoms in the formula.`;
}
