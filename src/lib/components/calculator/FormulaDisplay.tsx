import { Fragment } from 'react';
import { formulaFragments, normalizeFormula } from '#lib/chemistry/formula.js';

export default function FormulaDisplay({
	formula,
	wrapAtoms = false
}: {
	formula: string;
	wrapAtoms?: boolean;
}) {
	const groups = wrapAtoms
		? (normalizeFormula(formula)
				.replace(/\s+/g, '')
				.match(/[A-Z][a-z]?\d*|[^A-Z]+/g) ?? [])
		: [formula];
	const fragments = (text: string) =>
		formulaFragments(text).map((fragment, index) => (
			<Fragment key={index}>
				{fragment.subscript ? (
					<sub className="relative top-[var(--formula-sub-offset,0.2em)] bottom-auto align-baseline text-[0.65em] leading-0">
						{fragment.text}
					</sub>
				) : (
					fragment.text
				)}
			</Fragment>
		));
	return groups.map((group, index) => (
		<Fragment key={index}>
			{wrapAtoms ? <span className="whitespace-nowrap">{fragments(group)}</span> : fragments(group)}
		</Fragment>
	));
}
