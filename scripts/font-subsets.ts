import dmSans from '@fontsource-variable/dm-sans/unicode.json' with { type: 'json' };
import spaceGrotesk from '@fontsource-variable/space-grotesk/unicode.json' with { type: 'json' };
import type { Plugin } from 'vite';
import subsetFont from 'subset-font';

const options: NonNullable<Parameters<typeof subsetFont>[2]> & { keepFeatures: string[] } = {
	targetFormat: 'woff2',
	preserveNameIds: [0, 13, 14],
	keepFeatures: ['ccmp', 'locl', 'rlig', 'liga', 'clig', 'calt', 'kern', 'tnum', 'mark', 'mkmk']
};

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const punctuation = ' !"#%\'()*+,-./:;=?[]| ³·×–—’“”…↑↓−';
const fonts: Array<{
	name: string;
	family: string;
	ranges: Record<string, string>;
	weight: string;
	characters: Record<string, string>;
}> = [
	{
		name: 'dm-sans',
		ranges: dmSans,
		family: 'DM Sans Variable',
		weight: '100 1000',
		characters: {
			latin: alphabet + punctuation + '°áçèéíóôöü¹²\u0304\u0308',
			'latin-ext': 'ēǵɑəɛɪʃʊʒˈː'
		}
	},
	{
		name: 'space-grotesk',
		ranges: spaceGrotesk,
		family: 'Space Grotesk Variable',
		weight: '300 700',
		characters: { latin: alphabet + ' ()+,-.;[] ·×–—−' }
	}
];

export function splitCoverage(source: string, characters: string) {
	const regular: string[] = [],
		extra: string[] = [];
	const preferred = new Set(Array.from(characters, (c) => c.codePointAt(0)!));
	for (const span of source.split(',')) {
		const [low, high = low] = span
			.slice(2)
			.split('-')
			.map((part) => parseInt(part, 16));
		let start = low;
		for (let code = low; code <= high; code++) {
			const used = preferred.has(code);
			if (code < high && preferred.has(code + 1) === used) continue;
			const range = 'U+' + start.toString(16) + (start === code ? '' : '-' + code.toString(16));
			(used ? regular : extra).push(range);
			start = code + 1;
		}
	}
	return { regular: regular.join(','), extra: extra.join(',') };
}

async function fontRules({ name, family, weight, characters, ranges }: (typeof fonts)[number]) {
	const dir = `node_modules/@fontsource-variable/${name}`;
	const face = (path: string, range: string) =>
		`\n@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url("../../${path}?no-inline") format("woff2");unicode-range:${range}}`;
	let css = '';
	for (const [subset, range] of Object.entries(ranges)) {
		const source = `${dir}/files/${name}-${subset}-wght-normal.woff2`;
		const text = characters[subset] ?? '';
		const { regular, extra } = splitCoverage(range, text);
		if (extra) css += face(source, extra);
		if (!regular) continue;
		const input = Buffer.from(await Bun.file(source).arrayBuffer());
		const path = `node_modules/.periodicity/${name}-${subset}.woff2`;
		const glyphs = subset === 'latin-ext' ? text + 'A' : text;
		const output = await subsetFont(input, glyphs, options);
		await Bun.write(path, output);
		css += face(path, regular);
	}
	return css;
}

export function fontSubsets(): Plugin {
	return {
		name: 'periodicity-font-subsets',
		enforce: 'pre',
		apply: 'build',
		async transform(css, id) {
			if (!id.endsWith('/src/styles/app.css')) return;
			for (const font of fonts) {
				css = css.replace(`@import '@fontsource-variable/${font.name}';`, '');
				css += await fontRules(font);
				this.emitFile({
					type: 'asset',
					fileName: `_app/licenses/${font.name}.txt`,
					source: await Bun.file(`node_modules/@fontsource-variable/${font.name}/LICENSE`).text()
				});
			}
			return css;
		}
	};
}
