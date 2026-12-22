import { expect, test } from 'bun:test';
import { getPhaseAtTemperature, elements } from '#lib/data/catalog.js';
import { phaseCursor, phaseIndex } from './phase-index.js';

test('a phase cursor handles jumps, tied thresholds, incomplete data and reference temperatures', () => {
	const samples = [
		{ ...elements[0], meltingPoint: 10, boilingPoint: 20 },
		{ ...elements[1], meltingPoint: 10, boilingPoint: 10 },
		{ ...elements[2], meltingPoint: 20, boilingPoint: 10 },
		{ ...elements[3], meltingPoint: null, boilingPoint: null, phase: 'solid' as const }
	];
	const index = phaseIndex(samples);
	expect(index.edges).toBe(6);
	expect([...index.window(10, 19)]).toEqual([]);
	expect(new Set(index.window(20, 9)).size).toBe(3);
	let previous = 0;
	const cursor = phaseCursor(samples, previous, index);
	for (const next of [9, 10, 10, 20, 19, 9, 20, 21, 273.15, 298.15, 298.16, 298.15, 0]) {
		const changed = cursor.change(next);
		const expected = samples.filter(
			(item) => getPhaseAtTemperature(item, previous) !== getPhaseAtTemperature(item, next)
		);
		expect(changed).toEqual(new Set(expected));
		const counts = { solid: 0, liquid: 0, gas: 0, unknown: 0 };
		for (const item of samples) {
			const phase = getPhaseAtTemperature(item, next);
			expect(cursor.states[item.number]).toBe(phase);
			counts[phase]++;
		}
		expect(cursor.counts).toEqual(counts);
		previous = next;
	}
});
