import columns from './generated/masses.generated.json' with { type: 'json' };
import { categoryIds } from './types.js';

export const masses = columns.name.map((name, i) => ({
	number: i + 1,
	name,
	symbol: columns.symbol[i],
	atomicMass: columns.atomicMass[i],
	category: categoryIds[columns.category[i]]
}));
