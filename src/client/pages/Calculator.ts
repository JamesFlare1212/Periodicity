import { masses } from '#lib/data/masses.js';
import { calculatorUrl, readCalculatorView, VIEW_DEFAULTS } from '#lib/app/view-state.js';
import {
	FormulaError,
	createMassCalculator,
	normalizeFormula,
	type MolarMassResult
} from '#lib/chemistry/formula.js';
import {
	massFormat,
	countFormat,
	atomicMassFormat,
	calculationNotice
} from '#lib/components/calculator/presentation.js';
import { categoryColors } from '#lib/data/metadata.js';
import { clone, find, text } from '../dom.js';
import { showFormula } from '../formula.js';
import type { PageContext } from '../page.js';

const calculateMass = createMassCalculator(masses);

function updateComposition(section: HTMLElement, result: MolarMassResult) {
	const table = find<HTMLTableElement>(section, 'table');
	const body = table.tBodies[0];
	const { formula, composition, totalAtoms, totalMass } = result;
	text(find(section, '[data-composition-name]'), 'Composition of ' + formula);
	text(
		table.caption!,
		`Elemental composition of ${formula}: atom counts, atomic mass, total mass contribution, and percentage by mass`
	);
	for (const [index, { element, count, mass, percentage }] of composition.entries()) {
		let row = body.rows[index];
		if (!row) {
			row = body.rows[0].cloneNode(true) as HTMLTableRowElement;
			body.append(row);
		}
		const palette = categoryColors(element.category);
		row.style.setProperty('--element-color', palette.color);
		row.style.setProperty('--element-bg', palette.background);
		find<HTMLAnchorElement>(row, 'a').href = `/element/${element.number}/`;
		text(find(row, '[data-symbol]'), element.symbol);
		text(find(row, '[data-name]'), element.name);
		text(find(row, '[data-number]'), 'Atomic number ' + element.number);
		text(row.cells[1], countFormat.format(count));
		text(row.cells[2], atomicMassFormat.format(element.atomicMass));
		text(row.cells[3], massFormat.format(mass));
		text(find(row, '[data-percentage]'), percentage.toFixed(2));
		find(row, '[data-share]').style.setProperty('--share', percentage + '%');
	}
	while (body.rows.length > composition.length) body.deleteRow(-1);
	const total = table.tFoot!.rows[0];
	text(total.cells[1], countFormat.format(totalAtoms));
	text(total.cells[3], massFormat.format(totalMass));
}

export default function connect({ root, url, write }: PageContext) {
	const input = find<HTMLInputElement>(root, '#chemical-formula');
	const summary = find(root, '.mass-result');
	const composition = find(root, '[aria-labelledby="composition-heading"]');
	const notice = find(root, '[data-result-notice]');
	const examples = root.querySelectorAll<HTMLButtonElement>('[data-example]');
	let linked: string = VIEW_DEFAULTS.calculator.formula;
	let calculated: string | null = linked;
	let draft = false;
	function updateDraft(force = false) {
		const changed =
			calculated !== null && normalizeFormula(input.value).replace(/\s+/g, '') !== calculated;
		if (!force && changed === draft) return;
		draft = changed;
		for (const button of examples)
			button.dataset.active = String(!changed && button.dataset.example === calculated);
		const badge = find(summary, '[data-draft]');
		badge.dataset.draft = String(changed);
		text(find(badge, '[data-label]'), changed ? 'Previous result' : 'Calculated');
		find(summary, '[data-edited]').hidden = !changed;
		find(summary, '[data-calculated]').hidden = changed;
	}

	function render(value: string, submitted: boolean) {
		input.value = value;
		let result: MolarMassResult;
		try {
			result = calculateMass(value);
		} catch (cause) {
			calculated = null;
			const error = root.querySelector('#formula-error') ?? clone(root, 'formula-error-template');
			text(
				error,
				cause instanceof Error
					? cause.message
					: 'This formula could not be calculated. Check the element symbols and counts.'
			);
			input.setAttribute('aria-invalid', 'true');
			input.setAttribute('aria-describedby', 'formula-help formula-error');
			if (!error.isConnected) input.form!.append(error);
			if (summary.isConnected) summary.replaceWith(clone(root, 'calculation-error'));
			composition.remove();
			text(notice, '');
			updateDraft(true);
			if (submitted) {
				input.focus();
				if (cause instanceof FormulaError) {
					const start = value.length - value.trimStart().length + cause.position;
					input.setSelectionRange(start, start + cause.length);
				}
			}
			return;
		}
		if (!summary.isConnected) {
			find(root, '.mass-result').replaceWith(summary);
			notice.after(composition);
			find(root, '#formula-error').remove();
			input.removeAttribute('aria-invalid');
			input.setAttribute('aria-describedby', 'formula-help');
		}
		calculated = result.formula;
		const formula = find(summary, '.result-formula');
		formula.ariaLabel = 'Formula ' + result.formula;
		showFormula(formula, result.formula);
		text(find(summary, '.mass-value strong'), massFormat.format(result.totalMass));
		text(find(summary, '[data-atoms]'), countFormat.format(result.totalAtoms));
		text(find(summary, '[data-atom-label]'), result.totalAtoms === 1 ? 'atom' : 'atoms');
		text(find(summary, '[data-elements]'), result.composition.length);
		text(
			find(summary, '[data-element-label]'),
			result.composition.length === 1 ? 'element' : 'elements'
		);
		updateComposition(composition, result);
		text(notice, calculationNotice(result));
		updateDraft(true);
		return result;
	}

	function calculate(value: string) {
		write.invalidate();
		const result = render(value, true);
		if (!result) return;
		void write(calculatorUrl(location, result.formula)).then((saved) => {
			if (!saved || linked === result.formula) return;
			linked = result.formula;
			if (input.value === value) input.value = linked;
		});
		if (matchMedia('(max-width:760px)').matches) {
			const target = find(summary, '.mass-value');
			const rect = target.getBoundingClientRect();
			if (rect.bottom > innerHeight || rect.top < 0) target.scrollIntoView({ block: 'center' });
		}
	}

	function restore(url: URL) {
		const { formula } = readCalculatorView(url.searchParams);
		if (formula !== linked) {
			linked = formula;
			render(formula, false);
		}
	}
	input.addEventListener('input', () => {
		write.invalidate();
		updateDraft();
	});
	input.form!.addEventListener('submit', (event) => {
		event.preventDefault();
		calculate(input.value);
	});
	for (const example of examples)
		example.addEventListener('click', () => calculate(example.dataset.example!));
	restore(url);
	return restore;
}
