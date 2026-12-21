import { expect, test } from 'bun:test';
import { compactStyles } from './compact-styles.js';

test('compacts the same Tailwind selectors in static and navigation markup, including templates', async () => {
	const css = String.raw`.py-10{padding-block:2.5rem}.hover\:bg-blue:hover{background:blue}.table-root{display:flex}.data-change{position:relative}.text-ink{color:black}`;
	const { code, compact } = compactStyles(
		new TextEncoder().encode(css),
		'button.className="data-change"',
		new Set(['table-root'])
	);
	const style = new TextDecoder().decode(code);
	const content =
		'<template><button class="text-ink py-10 hover:bg-blue data-change table-root" title="py-10">text-ink</button></template>';
	const body = await compact(content);
	expect(await compact('<main>' + content + '</main>')).toBe('<main>' + body + '</main>');
	expect(body).toMatch(/class="(_\w+ ){3}data-change table-root"/);
	expect(body).toContain('title="py-10">text-ink</button>');
	for (const name of body.match(/class="([^"]+)"/)![1].split(' '))
		expect(style).toContain('.' + name);
	expect(style).not.toContain('hover\\:bg-blue');
});

test('shortens internal Tailwind variables consistently and preserves public names', () => {
	const css =
		'@property --tw-ink{syntax:"*";inherits:false}.a{--_0:1;--tw-ink:red;--tw-public:1;--tile-bg:var(--tw-ink);color:var(--tw-ink)}';
	const style = new TextDecoder().decode(
		compactStyles(new TextEncoder().encode(css), 'style.setProperty("--tw-public",1)').code
	);
	expect(style).not.toContain('--tw-ink');
	expect(style).toContain('@property --_1');
	expect(style).toContain('--_1:red');
	expect(style).toContain('--_0:1');
	expect(style).toContain('--tw-public:1');
	expect(style).toContain('--tile-bg:var(--_1)');
	expect(style).toContain('color:var(--_1)');
});
