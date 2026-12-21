export const categoryIds = [
	'alkali-metal',
	'alkaline-earth-metal',
	'transition-metal',
	'post-transition-metal',
	'metalloid',
	'nonmetal',
	'halogen',
	'noble-gas',
	'lanthanide',
	'actinide'
] as const;
export type CategoryId = (typeof categoryIds)[number];
export const trendIds = [
	'electronegativity',
	'atomicRadius',
	'ionizationEnergy',
	'electronAffinity',
	'density',
	'meltingPoint',
	'atomicMass'
] as const;
export type TrendId = (typeof trendIds)[number];

export type Phase = 'solid' | 'liquid' | 'gas' | 'unknown';

export interface Element {
	number: number;
	name: string;
	symbol: string;
	atomicMass: number;
	category: CategoryId;
	period: number;
	group: number | null;
	xpos: number;
	ypos: number;
	summary: string;
	electronConfiguration: string;
	shells: number[];
	phase: Phase;
	meltingPoint: number | null;
	boilingPoint: number | null;
	density: number | null;
	electronegativity: number | null;
	ionizationEnergy: number | null;
	atomicRadius: number | null;
	electronAffinity: number | null;
	vanDerWaalsRadius: number | null;
	discoveredBy: string | null;
	yearDiscovered: string | null;
	source: string;
	appearance: string | null;
	molarHeat: number | null;
	bondingType: string | null;
}
