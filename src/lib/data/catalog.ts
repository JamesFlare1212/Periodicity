import { masses } from '#lib/data/masses.js';
import properties from '#lib/data/generated/catalog.generated.json' with { type: 'json' };
import { formatNumber } from './format.js';
import { categories, categoryById, type TrendId } from './metadata.js';
import type { Element as FullElement, Phase } from './types.js';

export type Element = Omit<
	FullElement,
	'source' | 'yearDiscovered' | 'discoveredBy' | 'appearance' | 'summary' | 'vanDerWaalsRadius'
>;
export type { CategoryId, Phase } from './types.js';
export {
	availableTrends,
	categories,
	categoryById,
	getCategoryLabel,
	trendById,
	trendDefinitions,
	type Category,
	type TrendDefinition,
	type TrendId
} from './metadata.js';

export const elements = masses.map((mass, i): Element => ({
	number: mass.number,
	name: mass.name,
	symbol: mass.symbol,
	atomicMass: mass.atomicMass,
	category: mass.category,
	period: properties.period[i],
	group: properties.group[i],
	xpos: properties.xpos[i],
	ypos: properties.ypos[i],
	electronConfiguration: properties.electronConfiguration[i],
	shells: properties.shells[i],
	phase: properties.phase[i] as Phase,
	meltingPoint: properties.meltingPoint[i],
	boilingPoint: properties.boilingPoint[i],
	density: properties.density[i],
	electronegativity: properties.electronegativity[i],
	ionizationEnergy: properties.ionizationEnergy[i],
	atomicRadius: properties.atomicRadius[i],
	electronAffinity: properties.electronAffinity[i],
	molarHeat: properties.molarHeat[i],
	bondingType: properties.bondingType[i]
}));

let byName: Map<string, Element> | undefined;
function nameIndex() {
	const names = new Map<string, Element>();
	for (const element of elements) {
		names.set(element.name.toLowerCase(), element);
		names.set(element.symbol.toLowerCase(), element);
	}
	return names;
}

const nameAliases: Record<string, number> = {
	aluminum: 13,
	aluminium: 13,
	sulphur: 16,
	sulfur: 16,
	cesium: 55,
	caesium: 55
};

export function getElement(identifier: number | string): Element | undefined {
	if (typeof identifier === 'number') return elements[identifier - 1];
	const query = identifier.trim().toLowerCase();
	if (!query) return undefined;
	if (/^\d+$/.test(query)) return elements[Number(query) - 1];
	byName ??= nameIndex();
	return byName.get(query) ?? elements[nameAliases[query] - 1];
}

let index: string[][] | undefined;
function searchIndex() {
	return elements.map((element) => {
		const category = categoryById[element.category];
		const aliases = Object.keys(nameAliases).filter(
			(alias) => nameAliases[alias] === element.number
		);
		const searchable =
			`${element.number} ${element.symbol} ${element.name} ${category.label} ${element.category.replaceAll('-', ' ')} ${aliases.join(' ')}`.toLowerCase();
		return searchable.split(/\s+/);
	});
}

export function searchElements(query: string, limit = Infinity): Element[] {
	if (!(limit >= 1)) return [];
	limit = Math.floor(limit);
	const normalized = query.trim().toLowerCase();
	if (!normalized) return elements.slice(0, limit);
	const family = categories.find(
		(category) =>
			normalized === category.label.toLowerCase() || normalized === category.id.replaceAll('-', ' ')
	);
	const exact = family ? undefined : getElement(normalized);
	const found = exact ? [exact] : [];
	if (found.length === limit) return found;
	const terms = family ? [] : normalized.split(/\s+/);
	if (!family) index ??= searchIndex();
	for (const element of elements) {
		if (element === exact) continue;
		if (family) {
			if (element.category !== family.id) continue;
		} else {
			const words = index![element.number - 1];
			if (!terms.every((term) => words.some((word) => word.startsWith(term)))) continue;
		}
		found.push(element);
		if (found.length === limit) break;
	}
	return found;
}

export const ROOM_TEMPERATURE = 298.15;

export function isReferenceTemperature(kelvin: number) {
	return kelvin === ROOM_TEMPERATURE || kelvin === 273.15;
}

export function getPhaseAtTemperature(element: Element, kelvin: number): Phase {
	if (!Number.isFinite(kelvin) || kelvin < 0) return 'unknown';
	const { meltingPoint, boilingPoint } = element;
	if (boilingPoint !== null && kelvin >= boilingPoint) return 'gas';
	if (meltingPoint !== null && kelvin < meltingPoint) return 'solid';
	if (meltingPoint !== null && boilingPoint !== null && kelvin < boilingPoint) return 'liquid';
	if (isReferenceTemperature(kelvin)) return element.phase;
	return 'unknown';
}

export function getTrendValue(element: Element, trend: TrendId): number | null {
	return element[trend];
}

const trendRanges = new Map<TrendId, { min: number; max: number }>();

export function getTrendRange(trend: TrendId): { min: number; max: number } {
	let range = trendRanges.get(trend);
	if (!range) {
		const values = elements.map((item) => item[trend]).filter((value) => value !== null);
		range = { min: Math.min(...values), max: Math.max(...values) };
		trendRanges.set(trend, range);
	}
	return { ...range };
}

export function normalizeTrendValue(element: Element, trend: TrendId): number | null {
	const value = getTrendValue(element, trend);
	if (value === null) return null;
	const { min, max } = getTrendRange(trend);
	if (max === min) return 0.5;
	const ratio = (value - min) / (max - min);
	return Math.max(0, Math.min(1, ratio));
}

export function formatTrendValue(element: Element, trend: TrendId): string {
	const value = getTrendValue(element, trend);
	if (value !== null && Number.isSafeInteger(value) && !Object.is(value, -0))
		return String(value).replace(/\B(?=(\d{3})+$)/g, ',');
	return formatNumber(value, {
		locale: 'en',
		maximumFractionDigits: value !== null && value < 0.01 && value > 0 ? 7 : 3,
		missing: 'Unknown'
	});
}
