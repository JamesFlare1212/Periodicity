import { expect, test } from 'bun:test';
import { splitCoverage } from './font-subsets.js';

test('the primary and fallback ranges form an exact partition, including non-BMP characters', () => {
	const range = 'U+0030-0039,U+0101,U+0304,U+1F600-1F602';
	const subset = splitCoverage(range, '2345679ā😁a');
	expect(subset).toEqual({
		regular: 'U+32-37,U+39,U+101,U+1f601',
		extra: 'U+30-31,U+38,U+304,U+1f600,U+1f602'
	});
});
test('coverage works when a font is entirely in or out of the common character set', () => {
	expect(splitCoverage('U+41-43', '')).toEqual({ regular: '', extra: 'U+41-43' });
	expect(splitCoverage('U+41-43', 'ABCA')).toEqual({ regular: 'U+41-43', extra: '' });
});
