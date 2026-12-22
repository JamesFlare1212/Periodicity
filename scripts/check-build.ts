import {
	decodeDetail,
	detailBatchStart,
	detailBatchSize,
	readRows,
	readSeed,
	readView
} from '#lib/app/detail-fragment.js';
import { fragmentPath } from '#lib/app/paths.js';
import { paths } from './prerender.js';

const titles = new Set<string>();
const verified = new Set<string>();
let shared: readonly string[] | undefined;
let version = '';
for (const path of [...paths, '/404.html']) {
	const file = Bun.file(path === '/404.html' ? 'build/404.html' : `build${path}index.html`);
	const descriptions: string[] = [];
	const titlesOnPage: string[] = [];
	const modules = new Set<string>();
	const fonts = new Set<string>();
	let headings = 0;
	let tiles = 0;
	let entry = '';
	let stylesheet = '';
	let revision = '';
	const rewriter = new HTMLRewriter()
		.on('meta[name="description"]', {
			element(meta) {
				descriptions.push(meta.getAttribute('content')?.trim() ?? '');
			}
		})
		.on('head title', {
			element() {
				titlesOnPage.push('');
			},
			text(chunk) {
				titlesOnPage[titlesOnPage.length - 1] += chunk.text;
			}
		})
		.on('#app', {
			element(root) {
				revision = root.getAttribute('data-views') ?? '';
			}
		})
		.on('#app main h1', {
			element() {
				headings++;
			}
		})
		.on('.periodic-grid button[data-element]', {
			element() {
				tiles++;
			}
		})
		.on('script[type="module"]', {
			element(script) {
				entry = script.getAttribute('src') ?? '';
			}
		})
		.on('link[rel="stylesheet"]', {
			element(link) {
				stylesheet = link.getAttribute('href') ?? '';
			}
		})
		.on('link[rel="preload"][as="font"]', {
			element(link) {
				fonts.add(link.getAttribute('href') ?? '');
			}
		})
		.on('link[rel="modulepreload"]', {
			element(link) {
				modules.add(link.getAttribute('href') ?? '');
			}
		});
	await rewriter.transform(new Response(file)).text();
	if (descriptions.length !== 1 || !descriptions[0])
		throw new Error(`${path} needs one non-empty page description.`);
	const [title] = titlesOnPage;
	if (titlesOnPage.length !== 1 || !title?.trim() || titles.has(title))
		throw new Error(`${path} needs one unique title.`);
	titles.add(title);
	if (headings !== 1) throw new Error(`${path} needs one prerendered main heading.`);
	if ((path === '/' || path === '/compare/') && tiles !== 118)
		throw new Error(`${path} has ${tiles} prerendered tiles.`);
	if (!revision || (version && revision !== version))
		throw new Error(`${path} has an inconsistent view revision.`);
	version = revision;
	if (path !== '/404.html') {
		if (!modules.size) throw new Error(`${path} has no route preload.`);
		const data: unknown = await Bun.file('build' + fragmentPath(revision, path)).json();
		let fragment: ReturnType<typeof readView>;
		if (path.startsWith('/element/')) {
			const n = Number(path.split('/')[2]);
			const start = detailBatchStart(n);
			const { frame, rows } = readSeed(data);
			shared ??= frame;
			const inline = (await file.text()).match(
				/<script id="detail-data" type="application\/json">([^<]+)<\/script>/
			)?.[1];
			if (
				!inline ||
				JSON.stringify(JSON.parse(inline)) !== JSON.stringify(data) ||
				JSON.stringify(shared) !== JSON.stringify(frame)
			)
				throw new Error(`Invalid embedded detail for ${path}`);
			const batch = readRows(
				await Bun.file('build' + fragmentPath(revision, `/element/${start}/`, true)).json()
			);
			const expected = [n - 1, n, n + 1].filter((i) => i > 0 && i <= 118);
			if (
				Object.keys(rows).join() !== expected.join() ||
				Object.keys(batch).length !== Math.min(detailBatchSize, 119 - start)
			)
				throw new Error(`Invalid detail coverage for ${path}`);
			for (const i of expected) {
				const neighbor = decodeDetail(frame, rows[i]);
				if (!neighbor.body.includes(`id="element-title" data-number="${i}"`))
					throw new Error(`Incorrect neighbor ${i} in ${path}`);
			}
			fragment = decodeDetail(frame, rows[n]);
			if (JSON.stringify(decodeDetail(shared, batch[n])) !== JSON.stringify(fragment))
				throw new Error('Invalid detail fragments');
		} else fragment = readView(data);
		if (
			fragment.title !== title ||
			fragment.description !== descriptions[0] ||
			!fragment.body.includes('<h1') ||
			fragment.body.includes('<script')
		)
			throw new Error(`${path} has invalid navigation content.`);
	}
	if (fonts.size !== 2) throw new Error(`${path} needs both primary font preloads.`);
	for (const url of [entry, stylesheet, ...modules, ...fonts]) {
		if (verified.has(url)) continue;
		if (!url.startsWith('/_app/') || !(await Bun.file('build' + url).exists()))
			throw new Error(`${path} references a missing asset: ${url}`);
		verified.add(url);
	}
}

console.log(
	`Verified ${paths.length} prerendered pages, navigation fragments, assets and the 404 page.`
);
