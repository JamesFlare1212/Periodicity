import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderAppTemplate } from './app-template.js';
import { matchPage } from '#lib/app/paths.js';
import { paths, preloadsFor, prerender } from './prerender.js';

const roots: string[] = [];
const shell = await Bun.file('index.html').text();

afterEach(async () => {
	await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function fixture(script: string) {
	const root = await mkdtemp(join(tmpdir(), 'periodicity-template-'));
	roots.push(root);
	const entry = join(root, 'src/lib/app/bootstrap.ts');
	await Bun.write(entry, script);
	return { root, entry };
}

describe('application HTML and startup', () => {
	test('the inline bootstrap runs after theme metadata and before the asynchronous application', async () => {
		const html = await renderAppTemplate(shell);
		expect(html).toMatch(
			/<meta name="theme-color"[^>]+>\s*<script>.+?<\/script>.*?<script [^>]*async[^>]*src="\/src\/client.ts"/s
		);
		expect(html.match(/<script>/g)).toHaveLength(1);
	});
	test('missing theme metadata fails the transform', async () => {
		await expect(renderAppTemplate('<head></head>')).rejects.toThrow('theme metadata is missing');
	});
	test('a failed refresh does not prevent the next build from using the repaired script', async () => {
		const { root, entry } = await fixture('globalThis.fixtureReady = ;');
		await expect(renderAppTemplate(shell, root)).rejects.toThrow();
		await Bun.write(entry, 'globalThis.fixtureReady = true;');
		expect(await renderAppTemplate(shell, root)).toContain('fixtureReady');
	});
	test('the inline script cannot close its own tag prematurely', async () => {
		const { root } = await fixture('globalThis.fixtureValue = "</script><script>bad()";');
		const html = await renderAppTemplate(shell, root);
		expect(html).not.toContain('</script><script>bad()');
		expect(html.match(/<\/script>/g)).toHaveLength(2);
	});
});

describe('static route contract', () => {
	test('all public page paths are unique and match the client router', () => {
		expect(paths).toHaveLength(122);
		expect(new Set(paths).size).toBe(paths.length);
		expect(paths.every(matchPage)).toBe(true);
		expect(matchPage('/element/1/')?.number).toBe(1);
		expect(matchPage('/element/118/')?.number).toBe(118);
	});
	test.each([
		'/element/0/',
		'/element/01/',
		'/element/119/',
		'/element/C/',
		'/elements/2/',
		'/lost/'
	])('rejects invalid routes like %s', async (path) => {
		expect(matchPage(path)).toBeNull();
		expect(await prerender(shell, path)).toContain('<title>404 | Periodicity</title>');
	});
	test('details have independent titles, descriptions and body markup before scripts run', async () => {
		const [iron, gold] = await Promise.all(
			['/element/26/', '/element/79/'].map((path) => prerender(shell, path))
		);
		expect(iron).toContain('<title>Iron (Fe) · Periodicity</title>');
		expect(iron).toContain('content="Explore Iron: atomic number 26,');
		expect(iron).toMatch(/<h1[^>]*>Iron<\/h1>/);
		expect(gold).toContain('<title>Gold (Au) · Periodicity</title>');
		expect(gold).toMatch(/<h1[^>]*>Gold<\/h1>/);
	});
});

test('a calculator preload follows shared imports once and excludes the explorer data', () => {
	const manifest = {
		'src/client/pages/Calculator.ts': {
			file: 'calculator.js',
			imports: ['root', 'shared', 'format']
		},
		'src/client/pages/Explore.ts': { file: 'explore.js', imports: ['data'] },
		root: { file: 'root.js', isEntry: true },
		data: { file: 'data.js' },
		shared: { file: 'shared.js', imports: ['format'] },
		format: { file: 'format.js', imports: ['shared'] }
	};
	expect(preloadsFor(manifest, '/calculator/')).toEqual([
		'calculator.js',
		'shared.js',
		'format.js'
	]);
	expect(preloadsFor(manifest, '/404.html')).toEqual([]);
});
