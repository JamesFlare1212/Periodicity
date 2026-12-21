import { expect, test } from 'bun:test';
import { updatePicker } from './picker.js';

function changes(previous: number[], next: number[]) {
	const selected: number[] = [],
		disabled: number[] = [];
	updatePicker(
		previous,
		next,
		(item, value) => selected.push(value ? item.number : -item.number),
		(item, value) => disabled.push(value ? item.number : -item.number)
	);
	return { selected, disabled };
}

test('selection changes leave disabled state untouched before the cap', () => {
	expect(changes([6, 14], [6, 14, 1])).toEqual({ selected: [1], disabled: [] });
	expect(changes([6, 14], [14, 6])).toEqual({ selected: [], disabled: [] });
});

test('crossing the four-element cap only disables or enables the unselected buttons', () => {
	const forward = changes([6, 14, 1], [6, 14, 1, 8]);
	expect(forward.selected).toEqual([8]);
	expect(forward.disabled).toHaveLength(114);
	for (const n of [1, 6, 8, 14]) expect(forward.disabled).not.toContain(n);
	const reverse = changes([6, 14, 1, 8], [6, 14, 1]);
	expect(reverse.selected).toEqual([-8]);
	expect(reverse.disabled).toEqual(forward.disabled.map((n) => -n));
});

test('replacing a selection at the cap flips both states for just the changed buttons', () => {
	expect(changes([6, 14, 1, 8], [6, 14, 8, 26])).toEqual({
		selected: [-1, 26],
		disabled: [1, -26]
	});
});
