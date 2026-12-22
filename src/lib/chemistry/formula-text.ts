const subscriptDigits = '₀₁₂₃₄₅₆₇₈₉';

export function normalizeFormula(formula: string): string {
	return formula.trim().replace(/[₀-₉]/g, (digit) => String(subscriptDigits.indexOf(digit)));
}

export function formulaFragments(input: string): { text: string; subscript: boolean }[] {
	const formula = normalizeFormula(input).replace(/\s+/g, '');
	const fragments: { text: string; subscript: boolean }[] = [];
	const pattern = /\d+|[^\d]+/g;
	for (const match of formula.matchAll(pattern)) {
		const index = match.index ?? 0;
		fragments.push({
			text: match[0],
			subscript: /\d/.test(match[0]) && /[a-zA-Z)\]]/.test(formula[index - 1] ?? '')
		});
	}
	return fragments;
}
