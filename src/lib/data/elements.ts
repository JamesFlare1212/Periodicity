import runtimeElements from '#lib/data/generated/elements.generated.json' with { type: 'json' };
import { getElement as lookup, searchElements as search } from './catalog.js';
import type { Element } from './types.js';
export * from './catalog.js';
export type { Element } from './types.js';

export const elements = runtimeElements as Element[];
export function getElement(identifier: number | string) {
	const match = lookup(identifier);
	return match && elements[match.number - 1];
}
export function searchElements(query: string, limit?: number) {
	return search(query, limit).map(({ number }) => elements[number - 1]);
}
