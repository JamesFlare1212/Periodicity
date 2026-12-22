import type { ExploreDisplay } from '#lib/app/view-state.js';
import {
	categoryById,
	formatTrendValue,
	getPhaseAtTemperature,
	getTrendValue,
	normalizeTrendValue,
	ROOM_TEMPERATURE,
	trendById,
	type Element,
	type Phase
} from '#lib/data/catalog.js';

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
	temperature = ROOM_TEMPERATURE,
	knownPhase?: Phase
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
		const phase = knownPhase ?? getPhaseAtTemperature(element, temperature);
		const color = `var(--color-phase-${phase})`;
		return {
			color,
			background: `color-mix(in srgb, ${color} 12%, var(--color-surface))`,
			label: phaseLabel(temperature),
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

function phaseLabel(temperature: number) {
	return `Estimated at ${temperature} K`;
}

export function phaseReading(element: Element, temperature: number) {
	return {
		value: getPhaseAtTemperature(element, temperature),
		label: phaseLabel(temperature)
	};
}

export function compactMeasurement(value: string) {
	const number = Number(value);
	if (number > 0 && number < 0.01 && value.length > 6)
		return number.toExponential().replace('e-', 'e−');
	return value;
}

export function tileLabel(
	element: Element,
	display: ExploreDisplay,
	presentation: ElementDisplayPresentation,
	selected: boolean
) {
	const metric =
		display === 'families'
			? `Atomic mass ${element.atomicMass}`
			: display === 'phase'
				? `State: ${presentation.value}`
				: `${presentation.label}: ${presentation.value}${presentation.unit ? ' ' + presentation.unit : ''}`;
	return `${element.number}. ${element.name}, ${element.symbol}. ${metric}. ${selected ? 'View element details' : 'Lock element preview'}. Right-click or Shift+Enter to add to molar mass`;
}

export function pickerLabel(element: Element, chosen: boolean) {
	return `${element.number}. ${element.name}, ${element.symbol}. ${chosen ? 'Remove from comparison' : 'Add to comparison'}`;
}

export function pickerTitle(element: Element, unavailable: boolean) {
	return `${element.name} (${element.symbol})${unavailable ? ' — remove an element to select this one' : ''}`;
}
