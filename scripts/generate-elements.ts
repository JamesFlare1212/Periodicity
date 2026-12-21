import { categoryIds } from '#lib/data/types.js';
import records from '#lib/data/reference/element-records.json' with { type: 'json' };
import {
	normalizeElementRecords,
	serializeElements
} from '#lib/data/reference/normalize-elements.js';

const elements = normalizeElementRecords(records);
const properties = [
	'period',
	'group',
	'xpos',
	'ypos',
	'electronConfiguration',
	'shells',
	'phase',
	'meltingPoint',
	'boilingPoint',
	'density',
	'electronegativity',
	'ionizationEnergy',
	'atomicRadius',
	'electronAffinity',
	'molarHeat',
	'bondingType'
] as const;
const catalog = Object.fromEntries(
	properties.map((key) => [key, elements.map((element) => element[key])])
);
const previews = elements.map(({ summary }) =>
	summary
		.split(/(?<=\.)\s+/)
		.slice(0, 2)
		.join(' ')
);
const masses = {
	name: elements.map((element) => element.name),
	symbol: elements.map((element) => element.symbol),
	atomicMass: elements.map((element) => element.atomicMass),
	category: elements.map((element) => categoryIds.indexOf(element.category))
};
const outputs = {
	'catalog.generated.json': JSON.stringify(catalog) + '\n',
	'previews.generated.json': JSON.stringify(previews) + '\n',
	'elements.generated.json': serializeElements(records),
	'masses.generated.json': JSON.stringify(masses) + '\n'
};
const check = process.argv.includes('--check');
const directory = new URL('../src/lib/data/generated/', import.meta.url);
for (const [name, content] of Object.entries(outputs)) {
	const output = Bun.file(new URL(name, directory));
	if (!check) await Bun.write(output, content);
	else if ((await output.text().catch(() => null)) !== content) {
		console.error(name + ' is stale. Run bun run data:generate to regenerate it.');
		process.exitCode = 1;
	}
}
if (!process.exitCode)
	console.log(
		check
			? 'Generated element data is current.'
			: `Generated element, catalog, preview and calculator data (${records.length} elements).`
	);
