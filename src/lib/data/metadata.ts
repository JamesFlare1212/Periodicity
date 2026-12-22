import { categoryIds, trendIds, type CategoryId, type TrendId } from './types.js';
export type { TrendId } from './types.js';

export interface Category {
	id: CategoryId;
	label: string;
	color: string;
	background: string;
}

const categoryLabels: Record<CategoryId, string> = {
	'alkali-metal': 'Alkali metals',
	'alkaline-earth-metal': 'Alkaline earth metals',
	'transition-metal': 'Transition metals',
	'post-transition-metal': 'Post-transition metals',
	metalloid: 'Metalloids',
	nonmetal: 'Nonmetals',
	halogen: 'Halogens',
	'noble-gas': 'Noble gases',
	lanthanide: 'Lanthanides',
	actinide: 'Actinides'
};

export function categoryColors(id: string) {
	return {
		color: `var(--color-category-${id})`,
		background: `var(--color-category-${id}-bg)`
	};
}

export const categories: Category[] = categoryIds.map((id) => ({
	id,
	label: categoryLabels[id],
	...categoryColors(id)
}));

export const categoryById = Object.fromEntries(
	categories.map((category) => [category.id, category])
) as Record<CategoryId, Category>;

export function getCategoryLabel(category: string): string {
	return Object.hasOwn(categoryById, category)
		? categoryById[category as CategoryId].label
		: category;
}

export interface TrendDefinition {
	id: TrendId;
	label: string;
	unit: string;
	description: string;
	color: string;
}

const properties: Record<TrendId, Omit<TrendDefinition, 'id'>> = {
	electronegativity: {
		label: 'Electronegativity',
		unit: 'Pauling scale',
		description: 'How strongly an atom attracts electrons in a chemical bond.',
		color: 'var(--color-trend-electronegativity)'
	},
	atomicRadius: {
		label: 'Atomic radius',
		unit: 'pm',
		description: 'The source’s covalent radius, an estimate of atomic size.',
		color: 'var(--color-trend-atomic-radius)'
	},
	ionizationEnergy: {
		label: 'Ionization energy',
		unit: 'kJ/mol',
		description: 'Energy needed to remove the first electron from a gaseous atom.',
		color: 'var(--color-trend-ionization-energy)'
	},
	electronAffinity: {
		label: 'Electron affinity',
		unit: 'kJ/mol',
		description:
			'Energy released when a gaseous atom gains an electron. Higher values mean more energy released.',
		color: 'var(--color-trend-electron-affinity)'
	},
	density: {
		label: 'Density',
		unit: 'g/cm³',
		description: 'Mass per unit volume at the source’s standard conditions.',
		color: 'var(--color-trend-density)'
	},
	meltingPoint: {
		label: 'Melting point',
		unit: 'K',
		description: 'Recorded transition temperature from solid to liquid; some elements sublime.',
		color: 'var(--color-trend-melting-point)'
	},
	atomicMass: {
		label: 'Atomic mass',
		unit: 'u',
		description: 'Standard atomic weight or a representative isotope mass number.',
		color: 'var(--color-trend-atomic-mass)'
	}
};
export const trendDefinitions: TrendDefinition[] = trendIds.map((id) => ({
	id,
	...properties[id]
}));

export const availableTrends = trendDefinitions.filter((trend) => trend.id !== 'atomicMass');

export const trendById = Object.fromEntries(
	trendDefinitions.map((trend) => [trend.id, trend])
) as Record<TrendId, TrendDefinition>;
