import { transform } from 'lightningcss';
import type { Manifest } from 'vite';

export function compactStyles(source: Uint8Array, scripts: string, components = new Set<string>()) {
	const aliases = new Map<string, string>();
	const variables = new Map<string, string>();
	const reserved = new Set(new TextDecoder().decode(source).match(/--_[a-z0-9]+/g));
	const { code } = transform({
		filename: 'app.css',
		code: source,
		minify: true,
		visitor: {
			DashedIdent(name) {
				if (!name.startsWith('--tw-') || scripts.includes(name)) return;
				let alias = variables.get(name);
				if (!alias) {
					let id = variables.size;
					do alias = '--_' + (id++).toString(36);
					while (reserved.has(alias) || scripts.includes(alias));
					reserved.add(alias);
					variables.set(name, alias);
				}
				return alias;
			},
			Selector(selector) {
				let changed = false;
				for (const component of selector) {
					if (component.type !== 'class') continue;
					const name = component.name;
					if (
						name.length < 5 ||
						!name.includes('-') ||
						components.has(name) ||
						scripts.includes(name)
					)
						continue;
					let alias = aliases.get(name);
					if (!alias) {
						alias = '_' + aliases.size.toString(36);
						aliases.set(name, alias);
					}
					component.name = alias;
					changed = true;
				}
				if (changed) return selector;
			}
		}
	});
	async function compact(html: string) {
		const rewriter = new HTMLRewriter().on('[class]', {
			element(tag) {
				const values = tag.getAttribute('class')!.split(/\s+/);
				const names = values.map(
					(value) => aliases.get(value.replaceAll('&amp;', '&').replaceAll('&#x27;', "'")) ?? value
				);
				tag.setAttribute('class', names.join(' '));
			}
		});
		return rewriter.transform(new Response(html)).text();
	}
	return { code, compact };
}

export async function prepareStyles(manifest: Manifest, html: string) {
	const assets = Object.values(manifest);
	const files = assets.map((chunk) => chunk.file).filter((file) => file.endsWith('.js'));
	const scripts = await Promise.all(files.map((file) => Bun.file('build/' + file).text()));
	const styles = manifest['index.html'].css ?? [];
	const [css] = styles;
	if (styles.length !== 1 || !css || scripts.some((source) => source.includes(css)))
		throw new Error('Expected one stylesheet linked from HTML.');
	const original = Bun.file('build/' + css);
	const components = new Set<string>();
	for (const file of new Bun.Glob('src/styles/*.css').scanSync('.')) {
		const source = await Bun.file(file).text();
		for (const match of source.matchAll(/^\s*(?:@utility\s+|\.)([\w-]+)/gm))
			components.add(match[1]);
	}
	const { code, compact } = compactStyles(await original.bytes(), scripts.join('\n'), components);
	const asset = `_app/assets/app-${Bun.hash(code).toString(36)}.css`;
	await Bun.write('build/' + asset, code);
	await original.delete();
	const fonts = assets.filter(({ file }) =>
		/\/(?:dm-sans|space-grotesk)-latin-[\w-]{8}\.woff2$/.test(file)
	);
	const links = fonts
		.map(
			({ file }) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${file}">`
		)
		.join('');
	const template = html.replace('/' + css, '/' + asset).replace('</head>', links + '</head>');
	return { template, compact };
}
