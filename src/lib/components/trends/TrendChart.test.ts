import { describe, expect, test } from 'bun:test';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getElement } from '#lib/data/elements.js';
import TrendChart from './TrendChart.js';

function chart(numbers: number[], extra: ComponentProps<typeof TrendChart> = {}) {
	return renderToStaticMarkup(
		createElement(TrendChart, { items: numbers.map((number) => getElement(number)!), ...extra })
	);
}

describe('chart input invariants', () => {
	test('empty input has no invented element, selected point, or interactive slider', () => {
		const html = chart([]);
		expect(html).toContain('No elements to display.');
		expect(html).not.toContain('/element/1/');
		expect(html).not.toContain('role="slider"');
		expect(html).not.toContain('class="selected-point');
	});

	test('ranked search input is ordered by atomic number without mutating the input', () => {
		const items = [20, 6, 48, 55, 98].map((number) => getElement(number)!);
		const html = renderToStaticMarkup(createElement(TrendChart, { items, active: 6 }));
		expect(items.map((element) => element.number)).toEqual([20, 6, 48, 55, 98]);
		expect(html).toContain('aria-valuemin="6"');
		expect(html).toContain('aria-valuemax="98"');
		const xs = [...html.matchAll(/<circle[^>]*\bcx="([^"]+)"/g)].map((match) => Number(match[1]));
		expect(xs.length).toBeGreaterThan(0);
		for (const x of xs) {
			expect(x).toBeGreaterThanOrEqual(60);
			expect(x).toBeLessThanOrEqual(825);
		}
	});

	test('an all-missing measurement set does not invent zero-valued points', () => {
		const html = chart([2], { trend: 'electronegativity' });
		expect(html).toContain('Unknown');
		expect(html).toContain('aria-valuenow="2"');
		expect(html).not.toContain('class="data-point');
		expect(html).not.toContain('class="selected-point');
		expect(html).not.toMatch(/(?:NaN|Infinity)/);
	});

	test('a measured zero stays a plotted value and a missing measurement breaks the line', () => {
		const zero = chart([1, 2], { trend: 'electronAffinity', active: 2 });
		expect(zero).toContain('class="selected-point');
		expect(zero).not.toContain('Unknown');
		const gap = chart([1, 2, 3], { trend: 'electronegativity' });
		const path = gap.match(/class="trend-path[^>]*\bd="([^"]*)"/)?.[1];
		expect(path).toBeDefined();
		expect(path!.match(/M/g)).toHaveLength(2);
		expect(path).not.toContain('L');
	});

	test('a single element and an active element outside the input keep finite coordinates', () => {
		const html = chart([26], { active: 1 });
		expect(html).toContain('aria-valuenow="26"');
		expect(html).not.toMatch(/(?:NaN|Infinity)/);
	});
});
