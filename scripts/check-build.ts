import { elements } from '../src/lib/data/elements.js';

const pages = [
	'',
	'trends/',
	'compare/',
	'calculator/',
	...elements.map(({ number }) => `element/${number}/`)
];
for (const path of pages) {
	const file = Bun.file(`build/${path}index.html`);
	const descriptions: string[] = [];
	const rewriter = new HTMLRewriter().on('meta[name="description"]', {
		element(meta) {
			descriptions.push(meta.getAttribute('content')?.trim() ?? '');
		}
	});
	await rewriter.transform(new Response(file)).text();
	if (descriptions.length !== 1 || !descriptions[0])
		throw new Error(`/${path} needs one non-empty page description.`);
}
console.log(`Verified descriptions on ${pages.length} prerendered pages.`);
