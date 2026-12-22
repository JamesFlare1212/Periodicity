import { createMassSelection } from '#lib/chemistry/element-selection.js';
import type { Element } from '#lib/data/catalog.js';
import { clone, find, text } from './dom.js';
import { showFormula } from './formula.js';

export function createMassPanel(root: HTMLElement, close: () => void) {
	const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3, useGrouping: false });

	const panel = clone(root, 'quick-mass');
	const notice = find(root, '[data-mass-notice]');
	const terms = find(panel, '[role=region]');
	const label = find(panel, '.mass-result [role=region]');
	const selection = createMassSelection();
	function render() {
		const result = selection.summary();
		const atoms = `${result.totalAtoms} ${result.totalAtoms === 1 ? 'atom' : 'atoms'}`;
		text(
			notice,
			`${result.formula}: ${Number(result.totalMass.toFixed(3))} grams per mole, ${atoms}.`
		);
		label.ariaLabel = 'Formula ' + result.formula;
		showFormula(label, result.formula, true);
		text(find(panel, '.mass-value'), format.format(result.totalMass));
		text(find(panel, 'footer p'), atoms + ' · Right-click to add more');
		find<HTMLAnchorElement>(panel, 'footer a').href =
			'/calculator/?formula=' + encodeURIComponent(result.formula);
	}
	find(panel, '[data-undo]').addEventListener('click', () => {
		if (selection.size === 1) return close();
		selection.undo();
		terms.lastElementChild!.remove();
		render();
	});
	find(panel, '[data-close]').addEventListener('click', close);
	function add(item: Element) {
		const term = document.createElement('span');
		term.className = 'inline-block whitespace-nowrap';
		if (selection.size) {
			const plus = document.createElement('span');
			plus.className = 'mx-2';
			plus.textContent = '+';
			term.append(plus);
		}
		term.append(' ' + format.format(item.atomicMass));
		terms.append(term);
		selection.add(item);
		render();
	}
	return { panel, add };
}
