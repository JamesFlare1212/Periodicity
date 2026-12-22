import { resolve } from 'node:path';
import { charts, comparisons, temperatures } from './numeric.js';
import { formulas, histories, suggestions } from './chemistry.js';
import { fragments } from './fragments.js';

const baseline = process.argv[2] ? resolve(process.argv[2]) : undefined;
async function loadPrevious(root: string) {
	const [layout, formula, catalog] = await Promise.all([
		import(resolve(root, 'src/lib/components/trends/chart-layout.ts')) as Promise<
			typeof import('#lib/components/trends/chart-layout.js')
		>,
		import(resolve(root, 'src/lib/chemistry/formula.ts')) as Promise<
			typeof import('#lib/chemistry/formula.js')
		>,
		import(resolve(root, 'src/lib/data/catalog.ts')) as Promise<
			typeof import('#lib/data/catalog.js')
		>
	]);
	const { chartLayout } = layout;
	const { calculateMolarMass } = formula;
	const { searchElements } = catalog;
	if (
		typeof chartLayout !== 'function' ||
		typeof calculateMolarMass !== 'function' ||
		typeof searchElements !== 'function'
	)
		throw new Error('The baseline is missing an expected verification function');
	return { chartLayout, calculateMolarMass, searchElements };
}

const previous = baseline ? await loadPrevious(baseline) : undefined;
console.log(
	JSON.stringify(
		{
			bun: Bun.version,
			chart: charts(previous?.chartLayout),
			compare: comparisons(),
			phase: temperatures(),
			calc: formulas(previous?.calculateMolarMass),
			quick: histories(),
			search: suggestions(previous?.searchElements),
			fragments: await fragments(baseline)
		},
		null,
		2
	)
);
