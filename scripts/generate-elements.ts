import records from '#lib/data/reference/element-records.json' with { type: 'json' };
import {
	normalizeElementRecords,
	serializeElements
} from '#lib/data/reference/normalize-elements.js';

const masses = normalizeElementRecords(records).map(
	({ number, symbol, name, atomicMass, category }) => ({
		number,
		symbol,
		name,
		atomicMass,
		category
	})
);
const outputs = {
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
			: `Generated element and calculator data (${records.length} elements).`
	);
