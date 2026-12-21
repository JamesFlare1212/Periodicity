import { renderAppTemplate, type InitialPage } from './app-template.js';
import { groupDetails } from './detail-templates.js';
import { prepareStyles } from './compact-styles.js';
import { build, type Manifest } from 'vite';
import { fragmentPath, matchPage } from '#lib/app/paths.js';
import { paths, prerender, preloadsFor, navigationFragment } from './prerender.js';

await build({ build: { manifest: 'client-manifest.json' } });
const manifestFile = Bun.file('build/client-manifest.json');
const manifest: Manifest = await manifestFile.json();
await manifestFile.delete();

const { template, compact } = await prepareStyles(
	manifest,
	await Bun.file('build/index.html').text()
);
const templates = new Map<InitialPage, string>();
for (const path of [...paths, '/404.html']) {
	const page = matchPage(path)?.name ?? 'NotFound';
	if (!templates.has(page))
		templates.set(page, await renderAppTemplate(template, process.cwd(), page));
}
const fragments = new Map<string, string>();
const slots = new Map<string, string>();
const details: { path: string; view: Awaited<ReturnType<typeof navigationFragment>> }[] = [];
for (const path of paths) {
	const view = await navigationFragment(path, compact);
	if (path.startsWith('/element/')) details.push({ path, view });
	else fragments.set(path, JSON.stringify(view));
}
const groups = groupDetails(details.map(({ view }) => view.body));
for (const [i, { path, view }] of details.entries()) {
	const { title, description } = view;
	fragments.set(path, JSON.stringify({ title, description, body: groups[i].seed }));
	slots.set(path, JSON.stringify({ title, description, slots: groups[i].slots }));
}
const version = Bun.hash(JSON.stringify([...templates, ...fragments, ...slots])).toString(36);
for (const [path, value] of slots)
	await Bun.write('build' + fragmentPath(version, path, true), value);
for (const [path, fragment] of fragments) {
	const html = await prerender(
		templates.get(matchPage(path)!.name)!,
		path,
		preloadsFor(manifest, path),
		version
	);
	await Bun.write(`build${path}index.html`, await compact(html));
	await Bun.write('build' + fragmentPath(version, path), fragment);
}
await Bun.write(
	'build/404.html',
	await compact(await prerender(templates.get('NotFound')!, '/404.html', [], version))
);
