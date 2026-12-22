import { expect, test } from 'bun:test';
import { summarize, visitOrder, type Sample } from './report.js';

function sample(path: string, load: number, interact: number, baseline = 100): Sample {
	const snapshot = (n: number) => ({
		bytes: n * 10,
		cpuMs: n,
		scriptMs: n / 2,
		compileMs: n / 4,
		heap: baseline + n * 100,
		nodes: n,
		listeners: n
	});
	return {
		path,
		result: {
			blank: { heap: baseline },
			cold: snapshot(load),
			actions: snapshot(interact),
			bytes: (load + interact) * 10
		}
	};
}

test('sums per-page medians and combines costs within each visit before taking the median', () => {
	const summary = summarize([
		sample('/', 1, 13),
		sample('/', 5, 3),
		sample('/', 33, 2),
		sample('/compare/', 2, 18)
	]);
	expect(summary.totals.coldBytes).toBe(70);
	expect(summary.totals.coldCpuMs).toBe(7);
	expect(summary.totals.interactionCpuMs).toBe(21);
	expect(summary.totals.cpuMs).toBe(34);
	expect(summary.totals.jsMs).toBe(25.5);
	expect(summary.totals.journeyBytes).toBe(140);
});
test('subtracts each visit’s own blank heap and interpolates an even number of runs', () => {
	const summary = summarize([sample('/trends/', 2, 5, 500), sample('/trends/', 7, 4, 200)]);
	expect(summary.totals.coldAppHeap).toBe(450);
	expect(summary.totals.coldHeap).toBe(800);
	expect(summary.totals.interactedAppHeap).toBe(450);
	expect(summary.totals.journeyBytes).toBeUndefined();
});

test('each build occupies each execution position twice every six rounds', () => {
	const names = ['base', 'current', 'original'];
	for (let page = 0; page < 5; page++) {
		const orders = Array.from({ length: 6 }, (_, i) => visitOrder(names, i + 1, page));
		expect(new Set(orders.map((o) => o.join())).size).toBe(6);
		for (const name of names)
			for (let i = 0; i < 3; i++) expect(orders.filter((o) => o[i] === name)).toHaveLength(2);
	}
	expect(visitOrder(names.slice(0, 2), 2, 0)).toEqual(['current', 'base']);
});
