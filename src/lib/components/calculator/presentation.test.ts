import { expect, test } from 'bun:test';
import { masses } from '#lib/data/masses.js';
import { countFormat, massFormat, atomicMassFormat } from './presentation.js';

test('calculator labels preserve decimal rounding and grouping across the full range of element masses', () => {
	const options = [
		[countFormat, new Intl.NumberFormat('en-US')],
		[atomicMassFormat, new Intl.NumberFormat('en-US', { maximumFractionDigits: 5 })],
		[
			massFormat,
			new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
		]
	] as const;
	const values = [
		...masses.flatMap(({ atomicMass }) => [atomicMass, atomicMass * 3, atomicMass * 500]),
		0,
		0.00001,
		0.000005,
		0.0005,
		1.2345,
		1.23449999,
		74.09200000000001,
		999.9995,
		1000,
		Number.MAX_SAFE_INTEGER
	];
	for (const [actual, expected] of options)
		for (const value of values) expect(actual.format(value)).toBe(expected.format(value));
});
