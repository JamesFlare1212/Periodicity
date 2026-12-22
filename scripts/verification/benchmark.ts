import { chromium } from '@playwright/test';
import { resolve } from 'node:path';

async function bundle(file: string) {
	const result = await Bun.build({ entrypoints: [file], target: 'browser', minify: true });
	if (!result.success || result.outputs.length !== 1)
		throw new AggregateError(result.logs, 'Expected one browser bundle for ' + file);
	return (
		'data:text/javascript;base64,' +
		Buffer.from(await result.outputs[0].arrayBuffer()).toString('base64')
	);
}

const baseline = process.argv[2];
const urls = {
	work: await bundle(resolve(import.meta.dir, 'workloads.ts')),
	reference: baseline
		? await Promise.all(
				['chemistry/formula', 'chemistry/element-selection', 'data/catalog'].map((path) =>
					bundle(resolve(baseline, 'src/lib/' + path + '.ts'))
				)
			)
		: undefined
};
const browser = await chromium.launch();
try {
	const page = await browser.newPage();
	const results = await page.evaluate(async ({ work, reference }) => {
		const { run } = (await import(work)) as typeof import('./workloads.js');
		if (!reference) return run();
		const [formula, selection, catalog] = await Promise.all([
			import(reference[0]) as Promise<typeof import('#lib/chemistry/formula.js')>,
			import(reference[1]) as Promise<typeof import('#lib/chemistry/element-selection.js')>,
			import(reference[2]) as Promise<typeof import('#lib/data/catalog.js')>
		]);
		return run({
			calculateMolarMass: formula.calculateMolarMass,
			calculateElementSelection: selection.calculateElementSelection,
			searchElements: catalog.searchElements
		});
	}, urls);
	console.log(
		JSON.stringify(
			{ chromium: browser.version(), reference: baseline ? 'source' : 'local', results },
			null,
			2
		)
	);
} finally {
	await browser.close();
}
