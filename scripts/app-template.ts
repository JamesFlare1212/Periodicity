import { matchPage } from '../src/lib/app/paths.js';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export async function bootstrap(root: string) {
	const result = await Bun.build({
		entrypoints: [join(root, 'src/lib/app/bootstrap.ts')],
		target: 'browser',
		format: 'iife',
		minify: true
	});
	if (!result.success) throw new AggregateError(result.logs, 'Failed to build the startup script');
	const script = await result.outputs[0].text();
	return script.trim().replaceAll('</script', '<\\/script');
}

export async function renderAppTemplate(html: string, root = process.cwd()) {
	const script = await bootstrap(root);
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
		transformIndexHtml(html, context) {
			return renderAppTemplate(html, context.server?.config.root);
		},
		handleHotUpdate({ file, server }) {
			if (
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
