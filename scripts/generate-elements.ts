import { readFile, writeFile } from 'node:fs/promises';
import records from '../src/lib/data/element-records.json';
import { normalizeElementRecords, serializeElements } from '../src/lib/data/normalize-elements.js';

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
for (const [name, content] of Object.entries(outputs)) {
	const output = new URL('../src/lib/data/' + name, import.meta.url);
	if (!check) await writeFile(output, content);
	else if ((await readFile(output, 'utf8').catch(() => null)) !== content) {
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
