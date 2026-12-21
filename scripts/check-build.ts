import { paths } from './prerender.js';

const titles = new Set<string>();
for (const path of [...paths, '/404.html']) {
	const file = Bun.file(path === '/404.html' ? 'build/404.html' : `build${path}index.html`);
	const descriptions: string[] = [];
	const titlesOnPage: string[] = [];
	const modules = new Set<string>();
	let headings = 0;
	let entry = '';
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
		.on('#app main h1', {
			element() {
				headings++;
			}
		})
		.on('script[type="module"]', {
			element(script) {
				entry = script.getAttribute('src') ?? '';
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
	if (path !== '/404.html' && !modules.size) throw new Error(`${path} has no route preload.`);
	for (const url of [entry, ...modules]) {
		if (!url.startsWith('/_app/') || !(await Bun.file(`build${url}`).exists()))
			throw new Error(`${path} references a missing application script: ${url}`);
	}
}

console.log(
	`Verified metadata, content and application scripts for ${paths.length} prerendered pages and the 404 page.`
);
