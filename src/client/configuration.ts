import { notation } from './notation.js';
import {
	configurationText,
	getElectronConfiguration,
	orbitalNotation,
	type ConfigurationView,
	type Orbital
} from '#lib/chemistry/electron-configuration.js';
import {
	coreStyle,
	configurationHeadings,
	notationStyle
} from '#lib/components/configuration/notation.js';
import { categoryById, type Element as ChemicalElement } from '#lib/data/catalog.js';
import { find, clone, text } from './dom.js';

function showOrbitals(parent: HTMLElement, items: Orbital[]) {
	for (const item of items) {
		const group = document.createElement('span');
		group.className = coreStyle;
		group.dataset.core = String(item.core);
		group.append(notation(orbitalNotation(item)));
		parent.append(group, ' ');
	}
}

export function connectConfiguration(
	viewer: HTMLElement,
	element: ChemicalElement,
	onChange?: (view: ConfigurationView) => void
) {
	const result = getElectronConfiguration(element);
	const full = result.status === 'available';
	const buttons = viewer.querySelectorAll<HTMLButtonElement>('.view-switch button');
	const copy = find<HTMLButtonElement>(viewer, '.copy-button');
	const label = find(copy, 'span');
	const feedback = find(viewer, '.copy-feedback');
	const content = find(viewer, '[data-notation]');
	let view: ConfigurationView = full ? 'full' : 'short';
	let request: symbol | null = null;

	function copyState(state: 'idle' | 'pending' | 'copied' | 'failed') {
		copy.disabled = state === 'pending' || !configurationText(result, view);
		copy.dataset.copied = String(state === 'copied');
		text(label, state === 'pending' ? 'Copying…' : state === 'copied' ? 'Copied' : 'Copy');
		text(
			feedback,
			state === 'copied'
				? 'Configuration copied.'
				: state === 'failed'
					? 'Copy unavailable. Select the configuration and copy it.'
					: ''
		);
	}
	copy.addEventListener('click', async () => {
		const payload = configurationText(result, view);
		if (request || !payload) return;
		const token = Symbol();
		request = token;
		copyState('pending');
		try {
			await navigator.clipboard.writeText(payload);
			if (request === token && viewer.isConnected) copyState('copied');
		} catch {
			if (request === token && viewer.isConnected) copyState('failed');
		} finally {
			if (request === token) request = null;
		}
	});

	function change(next: ConfigurationView, force = false) {
		const active = full ? next : 'short';
		if (view === active && !force && content.hasChildNodes()) return;
		view = active;
		request = null;
		copyState('idle');
		for (const button of buttons) {
			button.ariaPressed = String(button.value === view);
			button.disabled = !full && button.value !== 'short';
		}
		text(find(viewer, '[data-heading]'), configurationHeadings[view]);
		content.replaceChildren();
		content.className = view === 'shell' ? '' : notationStyle;
		if (!full || view === 'short') content.append(notation(result.short));
		else if (view === 'full') showOrbitals(content, result.orbitals);
		else
			for (const shell of result.shells) {
				const row = clone(viewer, 'shell-row');
				text(find(row, '[data-level]'), 'n = ' + shell.n);
				showOrbitals(find(row, '[data-orbitals]'), shell.orbitals);
				text(find(row, '[data-electrons]'), shell.electrons);
				content.append(row);
			}
		const description = find(viewer, '[data-core-description]');
		if (full && result.coreSymbol) {
			const core = document.createElement('strong');
			core.className = 'font-medium text-ink';
			core.textContent = '[' + result.coreSymbol + ']';
			description.replaceChildren(
				core,
				` represents ${result.coreElectrons} core electrons. ` +
					(view === 'full' ? 'The full view shows them explicitly.' : '')
			);
		} else
			text(
				description,
				full
					? 'All electrons are already written explicitly.'
					: result.reason + ' The original notation is shown.'
			);
		const total = find(viewer, '[data-electron-total]');
		total.hidden = !full;
		if (full) text(find(total, 'strong'), result.totalElectrons);
		text(
			find(total, '[data-order]'),
			view === 'shell' ? 'Shell grouping, not filling order' : 'Orbital order preserved from source'
		);
		find(viewer, '[data-mismatch]').hidden = !full || view !== 'shell' || result.shellsMatch;
	}

	for (const button of buttons)
		button.addEventListener('click', () => {
			change(button.value as ConfigurationView);
			onChange?.(view);
		});
	if (!onChange) {
		viewer.style.setProperty('--configuration-color', categoryById[element.category].color);
		change(view, true);
	}
	return change;
}
