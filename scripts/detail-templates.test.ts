import { expect, test } from 'bun:test';
import {
	decodeDetail,
	detailBatchSize,
	detailBatchStart,
	type DetailSeed
} from '#lib/app/detail-fragment.js';
import { detailFragments, groupDetails } from './detail-templates.js';

test('any first detail can supply the frame for all the other details', () => {
	const tag = '<div class="repeated-section">';
	const pages = [
		tag + 'H | Hydrogen</div>' + tag + '𝟙</div>',
		tag + 'O "Oxygen" &amp; more</div>' + tag + '𝟠</div>',
		tag + '</div>' + tag + '💧</div>'
	];
	const encoded = groupDetails(pages);
	for (const { frame } of encoded) {
		expect(frame.join('')).toContain(tag);
		for (const [j, { slots }] of encoded.entries()) {
			expect(decodeDetail(frame, { title: '', description: '', slots }).body).toBe(pages[j]);
		}
	}
});

test('empty, identical and disjoint texts are lossless', () => {
	expect(groupDetails([])).toEqual([]);
	for (const pages of [[''], ['one', 'one'], ['first', 'z', '']]) {
		expect(
			groupDetails(pages).map(
				({ frame, slots }) => decodeDetail(frame, { title: '', description: '', slots }).body
			)
		).toEqual(pages);
	}
});

test('malformed frames and mismatched slot counts are rejected', () => {
	const row = { title: '', description: '', slots: [''] };
	for (const input of [undefined, {}, '', [], ['string', 1], ['', null]])
		expect(() => decodeDetail(input, row)).toThrow('Invalid detail fragment');
	expect(() => decodeDetail(['a', 'b'], row)).toThrow('Invalid detail fragment');
	expect(() => decodeDetail(['a'], { ...row, slots: ['first', 'extra'] })).toThrow(
		'Invalid detail fragment'
	);
});

test('seeds cover both neighbors and batches partition the catalog including both edges', () => {
	const views = Array.from({ length: 118 }, (_, i) => ({
		title: 'Element ' + (i + 1),
		description: String(i),
		body: `<h1>Element ${i + 1}</h1>`
	}));
	const parts = detailFragments(views);
	expect(parts.filter((p) => p.batch)).toHaveLength(Math.ceil(views.length / detailBatchSize));
	for (const [index, { seed }] of parts.entries()) {
		const n = index + 1;
		const { frame, rows }: DetailSeed = JSON.parse(seed);
		const ids = [n - 1, n, n + 1].filter((i) => i > 0 && i <= views.length);
		expect(Object.keys(rows).map(Number)).toEqual(ids);
		for (const i of ids) expect(decodeDetail(frame, rows[i])).toEqual(views[i - 1]);
		const start = detailBatchStart(n);
		const batch = JSON.parse(parts[start - 1].batch!);
		expect(decodeDetail(frame, batch[n])).toEqual(views[index]);
		expect(Object.keys(batch).map(Number)).toEqual(
			Array.from(
				{ length: Math.min(detailBatchSize, views.length - start + 1) },
				(_, i) => start + i
			)
		);
	}
});
