import { resolve } from 'node:path';
import { charts, comparisons, temperatures } from './numeric.js';
import { formulas, histories, suggestions } from './chemistry.js';
import { fragments } from './fragments.js';

const baseline = process.argv[2] ? resolve(process.argv[2]) : undefined;
const previousLayout =
	baseline && (await import(baseline + '/src/lib/components/trends/chart-layout.ts')).chartLayout;
const previousFormula =
	baseline && (await import(baseline + '/src/lib/chemistry/formula.ts')).calculateMolarMass;
const previousSearch =
	baseline && (await import(baseline + '/src/lib/data/catalog.ts')).searchElements;
console.log(
	JSON.stringify(
		{
			bun: Bun.version,
			chart: charts(previousLayout),
			compare: comparisons(),
			phase: temperatures(),
			calc: formulas(previousFormula),
			quick: histories(),
			search: suggestions(previousSearch),
			fragments: await fragments(baseline)
		},
		null,
		2
	)
);
