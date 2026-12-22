import { matchPage } from '../src/lib/app/paths.js';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export type InitialPage = NonNullable<ReturnType<typeof matchPage>>['name'] | 'NotFound';

export async function bootstrap(root: string, page?: InitialPage) {
	const result = await Bun.build({
		entrypoints: [join(root, 'src/lib/app/bootstrap.ts')],
		target: 'browser',
		format: 'iife',
		define: { __INITIAL_PAGE__: JSON.stringify(page) ?? 'undefined' },
		minify: true
	});
	if (!result.success) throw new AggregateError(result.logs, 'Failed to build the startup script');
	const script = await result.outputs[0].text();
	return script.trim().replaceAll('</script', '<\\/script');
}

export async function renderAppTemplate(html: string, root = process.cwd(), page?: InitialPage) {
	const script = await bootstrap(root, page);
	let inserted = false;
	const template = await new HTMLRewriter()
		.on('meta[name="theme-color"]', {
			element(meta) {
				inserted = true;
				meta.after(`<script>${script}</script>`, { html: true });
			}
		})
		.transform(new Response(html))
		.text();
	if (!inserted) throw new Error('The application theme metadata is missing.');
	return template;
}

export function appTemplatePlugin(): Plugin {
	return {
		name: 'periodicity-app-template',
		async transformIndexHtml(html, context) {
			if (!context.server) return html;
			const template = await renderAppTemplate(html, context.server.config.root);
			const { prerender } = (await context.server.ssrLoadModule(
				'/scripts/prerender.tsx'
			)) as typeof import('./prerender.js');
			return prerender(
				template,
				new URL(context.originalUrl ?? context.path, 'http://localhost').pathname
			);
		},
		handleHotUpdate({ file, server }) {
			if (
				file.endsWith('.tsx') ||
				/\/src\/lib\/(app\/(bootstrap|initial-view|theme|view-state)|data\/metadata)\.ts$/.test(
					file
				)
			) {
				server.ws.send({ type: 'full-reload' });
				return [];
			}
		},
		async configurePreviewServer(server) {
			const missing = await Bun.file('build/404.html').text();
			server.middlewares.use((req, res, next) => {
				const url = new URL(req.url ?? '/', 'http://localhost');
				const path = url.pathname;
				if (!path.endsWith('/') && matchPage(path + '/')) {
					res.writeHead(308, { Location: path + '/' + url.search });
					res.end();
					return;
				}
				if (!matchPage(path) && (path.endsWith('.html') || !/\.[^/]+$/.test(path))) {
					res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
					res.end(missing);
					return;
				}
				next();
			});
		}
	};
}
