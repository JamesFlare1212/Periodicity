import type { Manifest } from 'vite';
import { renderToStaticMarkup } from 'react-dom/server';
import { NavigationFragment } from '#lib/app/fragment.js';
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
	if (route) include(`src/client/pages/${route.name}.ts`);
	return [...assets];
}

export async function navigationFragment(path: string, compact: (html: string) => Promise<string>) {
	const page = await loadPage(new URL(path, 'https://periodicity.example'));
	const body = renderToStaticMarkup(
		<NavigationFragment value={true}>{page.content}</NavigationFragment>
	);
	return {
		title: page.title,
		description: page.description,
		body: await compact(body)
	};
}

export async function prerender(
	template: string,
	path: string,
	preloads: string[] = [],
	version?: string,
	detail?: string
) {
	const page = await loadPage(new URL(path, 'https://periodicity.example'));
	const markup = renderToStaticMarkup(<App page={page} />);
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
				if (version) root.setAttribute('data-views', version);
				root.setInnerContent(markup, { html: true });
				if (detail)
					root.after(
						`<script id="detail-data" type="application/json">${detail.replaceAll('<', '\\u003c')}</script>`,
						{ html: true }
					);
			}
		});
	return rewriter.transform(new Response(template)).text();
}
