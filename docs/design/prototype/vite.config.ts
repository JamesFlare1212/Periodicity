import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	base: './',
	build: {
		modulePreload: false,
		cssCodeSplit: false,
		rolldownOptions: { output: { format: 'iife' } }
	},
	plugins: [
		tailwindcss(),
		{
			name: 'offline-prototype',
			apply: 'build',
			transformIndexHtml(html) {
				const rewriter = new HTMLRewriter()
					.on('script[type="module"][src]', {
						element(script) {
							script.removeAttribute('crossorigin');
							script.removeAttribute('type');
							script.setAttribute('defer', '');
						}
					})
					.on('link[rel="stylesheet"]', {
						element(link) {
							link.removeAttribute('crossorigin');
						}
					});
				return rewriter.transform(new Response(html)).text();
			}
		}
	]
});
