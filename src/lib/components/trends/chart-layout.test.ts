import { expect, test } from 'bun:test';
import { elements } from '#lib/data/catalog.js';
import { chartLayout, pointLookup } from './chart-layout.js';

test('continuous chart runs choose the earlier point at half steps, including offset periods', () => {
	for (const items of [elements, elements.filter((item) => item.period === 6)]) {
		const point = pointLookup(items);
		for (const [i, item] of items.entries()) {
			expect(point(item.number)).toBe(item);
			if (i + 1 === items.length) continue;
			const half = item.number + 0.5;
			expect(point(half)).toBe(item);
			expect(point(half + half * Number.EPSILON)).toBe(items[i + 1]);
		}
	}
});

test('unsorted, duplicate and sparse inputs preserve strict first-minimum selection', () => {
	for (const numbers of [[6, 8, 7, 9], [6, 7, 7, 9], [7, 11, 13], [26]]) {
		const items = numbers.map((number) => ({ number }));
		const lookup = pointLookup(items);
		for (const target of [1, 6.5, 7, 7.5, 8, 9, 11.2, 118, NaN, Infinity, -Infinity]) {
			expect(lookup(target)).toBe(
				items.reduce((a, b) => (Math.abs(b.number - target) < Math.abs(a.number - target) ? b : a))
			);
		}
	}
});

test('a chart skips missing values and includes zero even with all negative readings', () => {
	for (const [values, expected] of [
		[
			[null, null],
			[0, 1]
		],
		[
			[-5, -2, null],
			[-5, 0]
		],
		[
			[-4, -4],
			[-4, 0]
		],
		[
			[0, 0],
			[0, 1]
		],
		[
			[3, 5],
			[0, 5]
		]
	] as const) {
		const items = values.map((density, i) => ({ ...elements[i], density }));
		const { ticks } = chartLayout(items, 'density', false);
		expect([ticks[0], ticks.at(-1)]).toEqual([...expected]);
	}
});
