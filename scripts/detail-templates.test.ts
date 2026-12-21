import { expect, test } from 'bun:test';
import { decodeDetail } from '#lib/app/detail-fragment.js';
import { groupDetails } from './detail-templates.js';

test('any first detail can supply the frame for all the other details', () => {
	const tag = '<div class="repeated-section">';
	const pages = [
		tag + 'H | Hydrogen</div>' + tag + '𝟙</div>',
		tag + 'O "Oxygen" &amp; more</div>' + tag + '𝟠</div>',
		tag + '</div>' + tag + '💧</div>'
	];
	const encoded = groupDetails(pages);
	for (const [i, { seed }] of encoded.entries()) {
		const { body, frame } = decodeDetail(JSON.parse(JSON.stringify(seed)));
		expect(body).toBe(pages[i]);
		expect(frame.join('')).toContain(tag);
		for (const [j, { slots }] of encoded.entries()) {
			expect(decodeDetail(JSON.parse(JSON.stringify(slots)), frame).body).toBe(pages[j]);
		}
	}
});

test('empty, identical and disjoint texts are lossless', () => {
	expect(groupDetails([])).toEqual([]);
	for (const pages of [[''], ['one', 'one'], ['first', 'z', '']]) {
		const [first, ...rest] = groupDetails(pages);
		const { body, frame } = decodeDetail(first.seed);
		expect([body, ...rest.map(({ slots }) => decodeDetail(slots, frame).body)]).toEqual(pages);
	}
});

test('malformed seeds and mismatched slot counts are rejected', () => {
	for (const input of [undefined, {}, '', [], ['odd'], ['string', 1], ['', null]])
		expect(() => decodeDetail(input)).toThrow('Invalid detail fragment');
	expect(() => decodeDetail(['first'], ['a', 'b'])).toThrow('Invalid detail fragment');
	expect(() => decodeDetail(['first', 'extra'], ['a'])).toThrow('Invalid detail fragment');
});
