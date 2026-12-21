import { formulaGroups, subscriptStyle } from '#lib/components/calculator/presentation.js';

export function showFormula(target: Element, formula: string, wrapAtoms = false) {
	const content = document.createDocumentFragment();
	for (const group of formulaGroups(formula, wrapAtoms)) {
		const parent = wrapAtoms ? document.createElement('span') : content;
		if (parent instanceof HTMLElement) {
			parent.className = 'whitespace-nowrap';
			content.append(parent);
		}
		for (const atom of group) {
			if (atom.subscript) {
				const sub = document.createElement('sub');
				sub.className = subscriptStyle;
				sub.textContent = atom.text;
				parent.append(sub);
			} else parent.append(atom.text);
		}
	}
	target.replaceChildren(content);
}
