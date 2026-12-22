import { Fragment } from 'react';
import { formulaGroups, subscriptStyle } from './presentation.js';

export default function FormulaDisplay({
	formula,
	wrapAtoms = false
}: {
	formula: string;
	wrapAtoms?: boolean;
}) {
	return formulaGroups(formula, wrapAtoms).map((group, index) => {
		const atoms = group.map((atom, i) =>
			atom.subscript ? (
				<sub key={i} className={subscriptStyle}>
					{atom.text}
				</sub>
			) : (
				atom.text
			)
		);
		return wrapAtoms ? (
			<span key={index} className="whitespace-nowrap">
				{atoms}
			</span>
		) : (
			<Fragment key={index}>{atoms}</Fragment>
		);
	});
}
