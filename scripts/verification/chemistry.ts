import assert from 'node:assert/strict';
import { categories, elements, searchElements, type Element } from '#lib/data/catalog.js';
import { masses } from '#lib/data/masses.js';
import {
	calculateMolarMass,
	createMassCalculator,
	type FormulaElement
} from '#lib/chemistry/formula.js';
import {
	calculateElementSelection,
	createMassSelection
} from '#lib/chemistry/element-selection.js';
import { referenceMass } from './reference.js';

function outcome(run: () => unknown) {
	try {
		return { value: run() };
	} catch (error) {
		if (
			!(error instanceof Error) ||
			error.name !== 'FormulaError' ||
			!('position' in error) ||
			!('length' in error)
		)
			throw error;
		return { error: error.message, position: error.position, length: error.length };
	}
}

export function formulas(reference = referenceMass) {
	const cached = createMassCalculator(masses);
	const index = new Map(masses.map((item) => [item.symbol, item]));
	assert.equal(index.size, 118);
	let checked = 0,
		invalid = 0;
	function check(formula: string, data: FormulaElement[] = masses) {
		const expected = outcome(() => reference(formula, data));
		const actual = outcome(() => calculateMolarMass(formula, data));
		assert.deepEqual(actual, expected, formula);
		if (data === masses)
			assert.deepEqual(
				outcome(() => cached(formula)),
				expected,
				formula
			);
		checked++;
		if (expected.error) invalid++;
	}
	for (const f of [
		' H₂O ',
		'C6H12O6',
		'CH3COOH',
		'2H2O',
		'K4[Fe(CN)6]',
		'CuSO4·5H2O',
		'2[Na(Cl)2]3·H2O',
		'H9007199254740991',
		'H9007199254740992',
		'H9007199254740991H',
		'H9007199254740991O',
		'(H4503599627370496)2',
		'  2Xx42',
		'H'.repeat(4096),
		'H'.repeat(4097),
		...[32, 33].map((n) => '('.repeat(n) + 'H' + ')'.repeat(n))
	])
		check(f);
	for (const a of masses) {
		check(a.symbol);
		for (const b of masses) check(a.symbol + '2' + b.symbol);
	}
	function words(input: string, depth: number) {
		check(input);
		if (depth) for (const c of 'He20()[]· X') words(input + c, depth - 1);
	}
	words('', 4);
	for (const atomicMass of [0, NaN, Infinity, 1.234]) {
		const override = { ...masses[0], atomicMass };
		check('H2O', [...masses, override]);
		check('H2O', [override, ...masses]);
	}
	function reads(run: typeof calculateMolarMass) {
		let visits = 0;
		const counted = masses.map((row) => ({
			...row,
			get symbol() {
				visits++;
				return row.symbol;
			}
		}));
		run('H2O', counted);
		return visits;
	}
	const before = reads(reference);
	const after = reads(calculateMolarMass);
	assert.equal(reads(referenceMass), 2 * masses.length);
	assert.equal(after, masses.length);
	return { checked, invalid, reads: { before, after } };
}

export function histories() {
	assert.equal(new Set(elements.map((x) => x.symbol)).size, elements.length);
	assert(elements.every((x) => /^[A-Z][a-z]?$/.test(x.symbol)));
	let checked = 0;
	function sequence() {
		let fast = createMassSelection();
		const stack: Element[] = [];
		return (action: Element | 'undo' | 'clear') => {
			if (action === 'clear') {
				fast = createMassSelection();
				stack.length = 0;
			} else if (action === 'undo') {
				stack.pop();
				fast.undo();
			} else {
				stack.push(action);
				fast.add(action);
			}
			const expected = calculateElementSelection(stack);
			assert.equal(fast.size, stack.length);
			const { formula, totalMass, totalAtoms } = fast.summary();
			assert.equal(formula, expected?.formula ?? '');
			assert.equal(totalMass, expected?.totalMass ?? 0);
			assert.equal(totalAtoms, expected?.totalAtoms ?? 0);
			checked++;
		};
	}
	const actions = [elements[0], elements[7], elements[10], 'undo', 'clear'] as const;
	const depth = 6;
	for (let n = 0; n < actions.length ** depth; n++) {
		const tick = sequence();
		let p = n;
		for (let i = 0; i < depth; i++) {
			tick(actions[p % actions.length]);
			p = Math.floor(p / actions.length);
		}
	}
	const tick = sequence();
	for (const item of [...elements, ...elements]) tick(item);
	for (let i = 0; i < 2 * elements.length; i++) tick('undo');
	const repeats = 1024;
	for (let i = 0; i < repeats; i++) tick(elements[0]);
	return {
		checked,
		traces: actions.length ** depth,
		depth,
		repeats,
		historyScans: (repeats * (repeats + 1)) / 2,
		updates: repeats
	};
}

export function suggestions(reference = searchElements) {
	const queries = new Set([
		'',
		'   ',
		'0',
		'0026',
		'119',
		'ca e',
		'i',
		'metal transition',
		'!!!',
		'zzzz',
		'constructor',
		'Fe Fe',
		'noble gas'
	]);
	const tokens = [
		...elements.flatMap((item) => [item.name, item.symbol, String(item.number)]),
		...categories.flatMap((c) => [c.label, c.id.replaceAll('-', ' ')]),
		'aluminum',
		'aluminium',
		'sulfur',
		'sulphur',
		'cesium',
		'caesium'
	];
	for (const token of tokens) {
		for (let i = 1; i <= token.length; i++) queries.add(token.slice(0, i));
		queries.add(' ' + token.toUpperCase() + ' ');
	}
	for (const x of 'abcdefghijklmnopqrstuvwxyz')
		for (const y of 'abcdefghijklmnopqrstuvwxyz') queries.add(x + ' ' + y);
	const cases = [0, 1, 6, 118, Infinity];
	for (const query of queries) {
		const expected = reference(query).map((x) => x.number);
		for (const k of cases)
			assert.deepEqual(
				searchElements(query, k).map((x) => x.number),
				expected.slice(0, k),
				query
			);
	}
	return {
		queries: queries.size,
		cases: queries.size * cases.length,
		example: searchElements('a', 6).map((x) => x.number)
	};
}
