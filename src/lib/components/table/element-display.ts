import type { ExploreDisplay } from '#lib/app/view-state.js';
import {
	categoryById,
	formatTrendValue,
	getPhaseAtTemperature,
	getTrendValue,
	normalizeTrendValue,
	ROOM_TEMPERATURE,
	trendById,
	type Element
} from '#lib/data/elements.js';

export interface ElementDisplayPresentation {
	color: string;
	background: string;
	label: string;
	value: string;
	unit: string;
	unknown: boolean;
}

export function getElementDisplay(
	element: Element,
	display: ExploreDisplay,
	temperature = ROOM_TEMPERATURE
): ElementDisplayPresentation {
	if (display === 'families') {
		const category = categoryById[element.category];
		return {
			color: category.color,
			background: category.background,
			label: 'Element family',
			value: category.label,
			unit: '',
			unknown: false
		};
	}

	if (display === 'phase') {
		const { value: phase, label } = phaseReading(element, temperature);
		const color = `var(--color-phase-${phase})`;
		return {
			color,
			background: `color-mix(in srgb, ${color} 12%, var(--color-surface))`,
			label,
			value: phase,
			unit: '',
			unknown: phase === 'unknown'
		};
	}

	const definition = trendById[display];
	const value = getTrendValue(element, display);
	const unknown = value === null;
	const color = 'var(--color-ink)';
	let background = 'var(--color-surface)';
	const intensity = normalizeTrendValue(element, display);
	if (intensity !== null && !(display === 'electronAffinity' && value === 0)) {
		const tint = display === 'electronAffinity' ? definition.color : 'var(--color-accent)';
		background = `color-mix(in srgb, ${tint} ${intensity * 30}%, var(--color-surface))`;
	}
	return {
		color,
		background,
		label: definition.label,
		value: formatTrendValue(element, display),
		unit: unknown ? '' : definition.unit,
		unknown
	};
}

export function phaseReading(element: Element, temperature: number) {
	return {
		value: getPhaseAtTemperature(element, temperature),
		label: `Estimated at ${temperature} K`
	};
}

export function compactMeasurement(value: string) {
	const number = Number(value);
	if (number > 0 && number < 0.01 && value.length > 6)
		return number.toExponential().replace('e-', 'e−');
	return value;
}
