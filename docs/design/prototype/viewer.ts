import { categoryById, elements, getElement, type Element } from '#lib/data/elements.js';
import {
	configurationText,
	getElectronConfiguration,
	type ConfigurationResult,
	type ConfigurationView,
	type ElectronShell,
	type Orbital
} from '#lib/chemistry/electron-configuration.js';

const labels = {
	short: 'Noble-gas shorthand',
	full: 'Full electron configuration',
	shell: 'Grouped by principal shell'
};

function find<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) {
	const node = root.querySelector<T>(selector);
	if (!node) throw new Error(`Missing prototype element ${selector}`);
	return node;
}

function clone(id: string) {
	const template = find<HTMLTemplateElement>(id);
	return template.content.firstElementChild!.cloneNode(true) as HTMLElement;
}

function superscript(value: string | number) {
	const exponent = document.createElement('sup');
	exponent.textContent = String(value);
	return exponent;
}

function showShort(container: HTMLElement, configuration: string) {
	container.replaceChildren();
	for (const part of configuration.split(/(\d[spdf]\d+)/g)) {
		const orbital = part.match(/^(\d[spdf])(\d+)$/);
		if (orbital) {
			const token = document.createElement('span');
			token.className = 'whitespace-nowrap';
			token.append(orbital[1], superscript(orbital[2]));
			container.append(token);
		} else if (part) container.append(part);
	}
}

function showOrbital({ n, subshell, electrons, core }: Orbital) {
	const token = clone('#orbital');
	token.toggleAttribute('data-core', core);
	find('[aria-hidden]', token).append(`${n}${subshell}`, superscript(electrons));
	find('.sr-only', token).textContent = `${n}${subshell}, ${electrons} electrons; `;
	return token;
}

function showShell(shell: ElectronShell) {
	const row = clone('#shell-row');
	find('.shell-number', row).textContent = `n = ${shell.n}`;
	find('.orbitals', row).append(...shell.orbitals.map(showOrbital));
	find('.electron-count', row).textContent = String(shell.electrons);
	return row;
}

function highlight(value: string | number) {
	const label = document.createElement('strong');
	label.className = 'font-medium text-ink';
	label.textContent = String(value);
	return label;
}

function createViewer(container: HTMLElement) {
	container.replaceChildren(find<HTMLTemplateElement>('#viewer-template').content.cloneNode(true));
	const copy = find<HTMLButtonElement>('.copy', container);
	const copyLabel = find('span', copy);
	const feedback = find('.copy-feedback', container);
	const content = find('.content', container);
	const explanation = find('.explanation', container);
	const summary = find('.summary', container);
	const switches = container.querySelectorAll<HTMLButtonElement>('button[data-view]');
	let view: ConfigurationView = 'full';
	let result: ConfigurationResult;
	let revision = 0;

	function render() {
		revision++;
		copy.disabled = !result.short;
		copyLabel.textContent = 'Copy';
		feedback.textContent = '';
		if (result.status === 'unavailable') view = 'short';
		for (const button of switches) {
			button.setAttribute('aria-pressed', String(button.dataset.view === view));
			button.disabled = result.status === 'unavailable' && button.dataset.view !== 'short';
		}
		find('.view-label', container).textContent = labels[view];
		if (result.status === 'available' && view === 'shell') {
			content.replaceChildren(...result.shells.map(showShell));
		} else {
			const line = clone('#configuration-line');
			if (result.status === 'available' && view === 'full')
				line.append(...result.orbitals.map(showOrbital));
			else showShort(line, result.short);
			content.replaceChildren(line);
		}
		if (result.status === 'unavailable') {
			explanation.textContent = result.reason;
			summary.textContent = 'Original reference notation retained.';
			return;
		}
		if (result.coreSymbol) {
			explanation.replaceChildren(
				highlight(`[${result.coreSymbol}]`),
				` represents ${result.coreElectrons} core electrons.`,
				view === 'full' ? ' The full view shows them explicitly.' : ''
			);
		} else explanation.textContent = 'All electrons are already written explicitly.';
		const total = document.createElement('span');
		total.append(highlight(result.totalElectrons), ' electrons');
		const order = document.createElement('span');
		order.textContent =
			view === 'shell'
				? 'Shell grouping, not filling order'
				: 'Orbital order preserved from source';
		summary.replaceChildren(total, order);
	}

	for (const button of switches) {
		button.addEventListener('click', () => {
			view = button.dataset.view as ConfigurationView;
			render();
		});
	}
	async function copyConfiguration() {
		if (copy.disabled) return;
		const started = revision;
		copy.disabled = true;
		try {
			await navigator.clipboard.writeText(configurationText(result, view));
			if (started !== revision) return;
			copyLabel.textContent = 'Copied';
			feedback.textContent = 'Configuration copied.';
		} catch {
			if (started !== revision) return;
			copyLabel.textContent = 'Copy';
			feedback.textContent = 'Copy unavailable. Select the configuration and copy it.';
		} finally {
			if (started === revision) copy.disabled = false;
		}
	}
	copy.addEventListener('click', () => void copyConfiguration());

	return (element: Element, nextView = view) => {
		result = getElectronConfiguration(element);
		view = nextView;
		render();
	};
}

let current = getElement(26)!;
const detail = createViewer(find('#detail-viewer'));
const quick = createViewer(find('#quick-viewer'));
const picker = find<HTMLSelectElement>('#element');
const dialog = find<HTMLDialogElement>('#quick');
const open = find('#open');
const theme = find('#theme');

function update() {
	const category = categoryById[current.category];
	const root = document.documentElement;
	root.style.setProperty('--family', category.color);
	root.style.setProperty('--family-bg', category.background);
	find('#number').textContent = String(current.number);
	find('#symbol').textContent = current.symbol;
	find('#mass').textContent = String(current.atomicMass);
	find('#preview-title').textContent = current.name;
	find('#description').textContent = current.summary.split(/(?<=\.)\s+/)[0];
	showShort(find('#short-preview'), current.electronConfiguration);
	detail(current);
}

for (const { number, symbol, name } of elements) {
	picker.add(new Option(`${number} · ${symbol} · ${name}`, String(number)));
}
picker.value = String(current.number);
picker.addEventListener('change', () => {
	current = getElement(picker.value)!;
	update();
});

open.addEventListener('click', () => {
	find('#dialog-title').textContent = `${current.symbol} · ${current.name}`;
	quick(current, 'full');
	dialog.showModal();
});
find('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
	if (event.target !== dialog) return;
	const rect = dialog.getBoundingClientRect();
	if (
		event.clientX < rect.left ||
		event.clientX > rect.right ||
		event.clientY < rect.top ||
		event.clientY > rect.bottom
	)
		dialog.close();
});
dialog.addEventListener('close', () => open.focus());
theme.addEventListener('click', () => {
	const light = document.documentElement.dataset.theme !== 'light';
	document.documentElement.dataset.theme = light ? 'light' : 'dark';
	theme.textContent = light ? 'Dark mode' : 'Light mode';
	theme.setAttribute('aria-label', `Switch to ${light ? 'dark' : 'light'} appearance`);
});
update();
