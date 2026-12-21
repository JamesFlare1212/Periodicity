import type { Manifest } from 'vite';
import { renderToString } from 'react-dom/server';
import App from '../src/App.js';
import { sectionPaths, matchPage } from '#lib/app/paths.js';
import { loadPage } from '#lib/app/routes.js';
import { elements } from '#lib/data/elements.js';

export const paths = [...sectionPaths, ...elements.map(({ number }) => `/element/${number}/`)];

export function preloadsFor(manifest: Manifest, path: string) {
	const route = matchPage(path);
	const assets = new Set<string>();
	function include(id: string) {
		const chunk = manifest[id];
		if (!chunk) throw new Error(`Missing client chunk ${id} for ${path}`);
		if (chunk.isEntry || assets.has(chunk.file)) return;
		assets.add(chunk.file);
		for (const dependency of chunk.imports ?? []) include(dependency);
	}
	if (route) include(`src/pages/${route.name}.tsx`);
	return [...assets];
}

export async function prerender(template: string, path: string, preloads: string[] = []) {
	const page = await loadPage(new URL(path, 'https://periodicity.example'));
	const markup = renderToString(<App page={page} />);
	const rewriter = new HTMLRewriter()
		.on('head', {
			element(head) {
				for (const asset of preloads)
					head.append(`<link rel="modulepreload" crossorigin href="/${Bun.escapeHTML(asset)}">`, {
						html: true
					});
				head.append(`<title>${Bun.escapeHTML(page.title)}</title>`, { html: true });
			}
		})
		.on('meta[name="description"]', {
			element(meta) {
				meta.setAttribute('content', page.description);
			}
		})
		.on('#app', {
			element(root) {
				root.setInnerContent(markup, { html: true });
			}
		});
	return rewriter.transform(new Response(template)).text();
}
