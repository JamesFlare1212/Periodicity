import { build, type Manifest } from 'vite';
import { paths, prerender, preloadsFor } from './prerender.js';

await build({ build: { manifest: 'client-manifest.json' } });
const manifestFile = Bun.file('build/client-manifest.json');
const manifest: Manifest = await manifestFile.json();
await manifestFile.delete();

const template = await Bun.file('build/index.html').text();
for (const path of paths) {
	const html = await prerender(template, path, preloadsFor(manifest, path));
	await Bun.write(`build${path}index.html`, html);
}
await Bun.write('build/404.html', await prerender(template, '/404.html'));
