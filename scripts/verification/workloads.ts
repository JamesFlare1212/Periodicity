import {
	elements,
	getPhaseAtTemperature,
	searchElements,
	type Phase,
	type Element
} from '#lib/data/catalog.js';
import { masses } from '#lib/data/masses.js';
import { calculateMolarMass, createMassCalculator } from '#lib/chemistry/formula.js';
import {
	calculateElementSelection,
	createMassSelection
} from '#lib/chemistry/element-selection.js';
import { phaseCursor, phaseIndex } from '../../src/client/phase-index.js';
import { updatePicker } from '#lib/components/compare/picker.js';
import { pointLookup } from '#lib/components/trends/chart-layout.js';
import { scan, referenceMass } from './reference.js';

type Work = (i: number) => number;

function median(samples: number[]) {
	return [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)];
}

function measure(name: string, iterations: number, source: Work, candidate: Work) {
	function batch(work: Work) {
		let sum = 0;
		const start = performance.now();
		for (let i = 0; i < iterations; i++) sum += work(i);
		return { sum, ms: performance.now() - start };
	}
	const before: number[] = [],
		after: number[] = [];
	for (let i = 0; i < 15; i++) {
		const x = batch(i % 2 ? candidate : source);
		const y = batch(i % 2 ? source : candidate);
		if (!Number.isFinite(x.sum) || x.sum !== y.sum)
			throw new Error(name + ' produced different checksums');
		if (i < 4) continue;
		before.push(i % 2 ? y.ms : x.ms);
		after.push(i % 2 ? x.ms : y.ms);
	}
	return { name, iterations, before, after, median: [median(before), median(after)] };
}

function score(counts: Record<Phase, number>, changed: number) {
	return counts.solid + 3 * counts.liquid + 7 * counts.gas + 11 * counts.unknown + 17 * changed;
}

function phaseSweep(sparse: boolean, index?: ReturnType<typeof phaseIndex>) {
	const cursor = sparse ? phaseCursor(elements, 298, index) : null;
	let from = 298;
	let result = 0;
	for (let t = 300; t <= 3200; t += 100) {
		if (cursor) {
			const changed = cursor.change(t);
			result += score(cursor.counts, changed.size);
		} else {
			const counts = { solid: 0, liquid: 0, gas: 0, unknown: 0 };
			let changes = 0;
			for (const e of elements) {
				const phase = getPhaseAtTemperature(e, t);
				counts[phase]++;
				if (phase !== getPhaseAtTemperature(e, from)) changes++;
			}
			result += score(counts, changes);
		}
		from = t;
	}
	return result;
}

function accumulate(cached: boolean, calculate = calculateElementSelection) {
	const stack: Element[] = [];
	const bag = cached ? createMassSelection() : null;
	let result = 0;
	for (let i = 0; i < 128; i++) {
		const atom = elements[i % 3 === 2 ? 7 : 0];
		if (bag) {
			bag.add(atom);
			result += bag.summary().totalMass;
		} else {
			stack.push(atom);
			result += calculate(stack)!.totalMass;
		}
	}
	return result;
}

const numbers = elements.map((x) => x.number);
const steps = [
	[6, 14],
	[6, 14, 1],
	[6, 14, 1, 8],
	[6, 14, 8],
	[6, 14],
	[6, 14, 26],
	[6, 14, 26, 79],
	[6, 14, 79],
	[6, 14]
];

function plan(sparse: boolean) {
	let sum = 0;
	for (let j = 1; j < steps.length; j++) {
		const a = steps[j - 1],
			b = steps[j];
		const cappedA = a.length === 4,
			cappedB = b.length === 4;
		if (sparse) {
			updatePicker(
				a,
				b,
				(item) => {
					sum += item.number;
				},
				(item) => {
					sum += 2 * item.number;
				}
			);
			continue;
		}
		for (const id of numbers) {
			const prev = a.includes(id),
				next = b.includes(id);
			if (prev !== next) sum += id;
			if ((cappedA && !prev) !== (cappedB && !next)) sum += 2 * id;
		}
	}
	return sum;
}

export function run(
	reference = { calculateMolarMass: referenceMass, calculateElementSelection, searchElements }
) {
	const reusable = phaseIndex(elements);
	const xs = Array.from({ length: 4096 }, (_, i) => 1 + (i * 117) / 4095);
	const formulas = ['NaCl', 'C6H12O6', 'K4[Fe(CN)6]', 'Ca(OH)2', 'H2O'];
	const cached = createMassCalculator(masses);
	const lookup = pointLookup(elements);
	const queries = [
		'a',
		'c',
		'ca',
		'al',
		'aluminium',
		'h',
		'noble gas',
		'iron',
		'nonmetal',
		's',
		'zzzz',
		'ca e'
	];
	const normal = (i: number) =>
		reference.calculateMolarMass(formulas[i % formulas.length], masses).totalMass;
	return [
		measure(
			'chart',
			131072,
			(i) => scan(elements, xs[i % xs.length]).number,
			(i) => lookup(xs[i % xs.length]).number
		),
		measure(
			'phase',
			160,
			() => phaseSweep(false),
			() => phaseSweep(true)
		),
		measure(
			'warmPhase',
			160,
			() => phaseSweep(false),
			() => phaseSweep(true, reusable)
		),
		measure(
			'compare',
			2000,
			() => plan(false),
			() => plan(true)
		),
		measure(
			'formula',
			2500,
			normal,
			(i) => calculateMolarMass(formulas[i % formulas.length], masses).totalMass
		),
		measure('indexedFormula', 2500, normal, (i) => cached(formulas[i % formulas.length]).totalMass),
		measure(
			'quick',
			32,
			() => accumulate(false, reference.calculateElementSelection),
			() => accumulate(true)
		),
		measure(
			'suggestions',
			2400,
			(i) => reference.searchElements(queries[i % queries.length]).slice(0, 6).length,
			(i) => searchElements(queries[i % queries.length], 6).length
		)
	];
}
