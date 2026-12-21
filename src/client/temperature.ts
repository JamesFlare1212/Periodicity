import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
import type { Phase } from '#lib/data/catalog.js';
import { find, text } from './dom.js';

export function connectTemperature(
	root: HTMLElement,
	change: (temperature: number, commit: boolean) => void
) {
	const panel = find(root, '[data-temperature]');
	const range = find<HTMLInputElement>(panel, '#temperature-range');
	const input = find<HTMLInputElement>(panel, '#temperature-value');
	const description = find(panel, '#phase-description');
	const counts = panel.querySelectorAll<HTMLElement>('[data-phase-count]');
	let temperature: number = VIEW_DEFAULTS.explore.temperature;
	let draft: 'input' | 'slider' | null = null;
	function commitRange() {
		if (draft !== 'slider') return;
		draft = null;
		change(temperature, true);
	}
	function commitInput() {
		if (draft !== 'input') return;
		draft = null;
		const value = Number.isFinite(input.valueAsNumber)
			? Math.min(6000, Math.max(0, input.valueAsNumber))
			: temperature;
		input.value = String(value);
		if (value !== temperature) change(value, true);
	}
	range.addEventListener('input', () => {
		const next = Math.round(range.valueAsNumber);
		if (range.valueAsNumber !== next) range.value = String(next);
		draft = 'slider';
		change(next, false);
	});
	range.addEventListener('keydown', (event) => {
		const direction = ['ArrowLeft', 'ArrowDown'].includes(event.key)
			? -1
			: ['ArrowRight', 'ArrowUp'].includes(event.key)
				? 1
				: 0;
		if (!direction) return;
		event.preventDefault();
		draft = null;
		change(Math.min(6000, Math.max(0, Math.round(temperature + direction))), true);
	});
	range.addEventListener('change', commitRange);
	range.addEventListener('pointercancel', commitRange);
	range.addEventListener('blur', commitRange);
	input.addEventListener('input', () => {
		draft = 'input';
		const value = input.valueAsNumber;
		if (Number.isFinite(value) && value >= 0 && value <= 6000) change(value, true);
	});
	input.addEventListener('blur', commitInput);
	input.addEventListener('keydown', (event) => {
		if (event.key === 'Enter') commitInput();
	});
	find(panel, '.temperature-reset').addEventListener('click', () => {
		draft = null;
		change(VIEW_DEFAULTS.explore.temperature, true);
	});
	return (
		value: number,
		active: boolean,
		phases: Record<Phase, number> | null,
		restore = false
	) => {
		if (restore) draft = null;
		temperature = value;
		if (panel.inert === active) {
			panel.inert = !active;
			panel.ariaHidden = String(!active);
		}
		if (range.valueAsNumber !== value || restore) range.value = String(value);
		range.setAttribute('aria-valuetext', value + ' kelvin');
		if (draft !== 'input' && (restore || input.value !== String(value)))
			input.value = String(value);
		text(description, `Estimated at ${value} K under ordinary pressure`);
		if (phases) for (const node of counts) text(node, phases[node.dataset.phaseCount as Phase]);
	};
}
